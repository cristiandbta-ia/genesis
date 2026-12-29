#!/usr/bin/env node
// Génesis · programa de comandos del kit privado para desarrolladores.
// Uso (desde la raíz del repositorio):
//   node kit/genesis-kit.mjs guia                              muestra la guía
//   node kit/genesis-kit.mjs nuevo <id> "<Nombre>" [Género]    crea juegos/<id>/ desde la plantilla y lo registra
//   node kit/genesis-kit.mjs registrar <id>                    lo agrega al catálogo y al servidor (si aún no está)
//   node kit/genesis-kit.mjs probar <id> [--json]              revisa la compatibilidad con el salón
//   node kit/genesis-kit.mjs simular <id> [--partidas 50] [--traza <semilla>] [--json]   calibra con el piloto
//   node kit/genesis-kit.mjs ficha <id>                        arma la ficha para «Iniciar una idea» en la Incubadora
// No publica nada, no usa la red y no toca la base de datos.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { probar, informe, infoDe, VERSION_KIT, registroServidor } from './probador.mjs';
import { simularJuego, informeSimulacion } from './simulador.mjs';

export const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const KIT = join(RAIZ, 'kit');
const CATALOGO = join(RAIZ, 'juegos/catalogo.js');
const SERVIDOR = join(RAIZ, 'api/_lib/juegos.js');
// Géneros que acepta la Incubadora (api/incubadora.js).
export const GENEROS = ['Arcade', 'Acción', 'Aventura', 'Plataformas', 'Puzzle', 'Ritmo', 'Estrategia', 'Deportes', 'Carreras', 'RPG', 'Simulación', 'Narrativo', 'Multijugador', 'Otro'];

export const guia = () => readFileSync(join(KIT, 'GUIA.md'), 'utf8');
const variable = (id) => id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const clave = (id) => (/^[a-z][a-z0-9]*$/.test(id) ? id : `'${id}'`);
export const idValido = (id) => /^[a-z][a-z0-9-]{1,23}$/.test(id || '');

// La página de la máquina: copia la de la primera máquina sencilla del catálogo (así lleva la barra del salón de hoy)
// y le cambia el id y el nombre. Si no se puede, usa kit/plantilla/index.html.
async function paginaPara(id, nombre) {
  try {
    const { JUEGOS } = await import(pathToFileURL(CATALOGO).href);
    const m = JUEGOS.find((x) => !x.propia && !x.nitido); const html = readFileSync(join(RAIZ, 'juegos', m.id, 'index.html'), 'utf8');
    if (!html.includes(`data-juego="${m.id}"`)) throw new Error('página distinta');
    return html.split(`data-juego="${m.id}"`).join(`data-juego="${id}"`).split(m.nombre.toUpperCase()).join(nombre.toUpperCase()).split(m.nombre).join(nombre);
  } catch {
    return readFileSync(join(KIT, 'plantilla/index.html'), 'utf8').replace(/__ID__/g, id).replace(/__NOMBRE_MAYUS__/g, nombre.toUpperCase()).replace(/__NOMBRE__/g, nombre);
  }
}

// Registra el juego en juegos/catalogo.js y en api/_lib/juegos.js, y lo comprueba leyéndolos de nuevo.
export async function registrar(id) {
  if (!idValido(id)) throw new Error('id no válido.');
  const carpeta = join(RAIZ, 'juegos', id);
  if (!existsSync(join(carpeta, 'sim.js'))) throw new Error(`No existe juegos/${id}/sim.js.`);
  const copia = join(carpeta, 'catalogo.json');
  const info = await infoDe(id);
  const cambios = [];
  if (!info?.registrado) {
    if (!existsSync(copia)) throw new Error(`Falta juegos/${id}/catalogo.json con la entrada del catálogo (la crea «nuevo»).`);
    const entrada = JSON.parse(readFileSync(copia, 'utf8'));
    if (entrada.id !== id) throw new Error('El id de catalogo.json no coincide con la carpeta.');
    const texto = readFileSync(CATALOGO, 'utf8');
    const ini = texto.indexOf('export const JUEGOS = ['); const cierre = texto.indexOf('\n];', ini);
    if (ini < 0 || cierre < 0) throw new Error('No encontré la lista JUEGOS en juegos/catalogo.js; regístralo a mano.');
    writeFileSync(CATALOGO, `${texto.slice(0, cierre)}\n  ${JSON.stringify(entrada)},${texto.slice(cierre)}`);
    cambios.push('juegos/catalogo.js');
  }
  const version = (info?.version) || JSON.parse(existsSync(copia) ? readFileSync(copia, 'utf8') : '{}').version || 1;
  const srv = await registroServidor(id, version);
  if (!srv.enSims) {
    if (version !== 1) throw new Error(`La versión es ${version}: registra sus versiones viejas en api/_lib/juegos.js a mano.`);
    const v = variable(id); let t = readFileSync(SERVIDOR, 'utf8');
    const importes = [...t.matchAll(/^import \* as .+;$/gm)]; const ult = importes[importes.length - 1];
    const sims = /export const SIMS = \{([^}]*)\};/; const vers = /(const VERSIONES = \{.*) \};$/m;
    if (!ult || !sims.test(t) || !vers.test(t)) throw new Error('No reconocí api/_lib/juegos.js; regístralo a mano.');
    t = `${t.slice(0, ult.index + ult[0].length)}\nimport * as ${v} from '../../juegos/${id}/sim.js';${t.slice(ult.index + ult[0].length)}`;
    t = t.replace(sims, (_, x) => `export const SIMS = {${x.trimEnd()}, ${clave(id) === id && id === v ? v : `${clave(id)}: ${v}`} };`);
    t = t.replace(vers, (_, x) => `${x}, ${clave(id)}: { 1: ${v} } };`);
    writeFileSync(SERVIDOR, t);
    cambios.push('api/_lib/juegos.js');
  }
  // Comprobar leyendo de nuevo (en un proceso aparte, para no usar lo que ya cargó este).
  const { execFileSync } = await import('node:child_process');
  const prueba = `import(${JSON.stringify(pathToFileURL(SERVIDOR).href)}).then((s)=>{const j=s.JUEGOS.find((x)=>x.id===${JSON.stringify(id)});if(!j||!s.SIMS[${JSON.stringify(id)}]||!s.simDe(${JSON.stringify(id)},j.version||1))process.exit(1)})`;
  try { execFileSync(process.execPath, ['-e', prueba], { stdio: 'ignore' }); } catch { throw new Error('Escribí el registro pero no se lee bien: revisa juegos/catalogo.js y api/_lib/juegos.js.'); }
  if (cambios.length && existsSync(copia)) rmSync(copia); // el catálogo ya es la fuente
  return { id, cambios, ya: !cambios.length };
}

export async function nuevo(id, nombre, genero = 'Arcade', { sinRegistrar = false } = {}) {
  if (!idValido(id)) throw new Error('El id va en minúsculas, con números o guiones, de 2 a 24 letras y sin acentos. Ej.: esquiva-neon');
  if (!nombre || nombre.length > 24) throw new Error('Ponle un nombre corto al juego (hasta 24 letras).');
  if (!GENEROS.includes(genero)) throw new Error(`Género: uno de ${GENEROS.join(', ')}.`);
  const destino = join(RAIZ, 'juegos', id);
  if (existsSync(destino)) throw new Error(`Ya existe juegos/${id}. Elige otro id.`);
  const { JUEGOS } = await import(pathToFileURL(CATALOGO).href);
  if (JUEGOS.some((j) => j.id === id)) throw new Error(`Ya hay un juego con el id ${id} en el catálogo.`);
  mkdirSync(destino, { recursive: true });
  const sim = readFileSync(join(KIT, 'plantilla/sim.js'), 'utf8').replace("export const ID = 'plantilla'", `export const ID = '${id}'`);
  writeFileSync(join(destino, 'sim.js'), sim);
  for (const f of ['dibujo.js', 'piloto.js']) writeFileSync(join(destino, f), readFileSync(join(KIT, 'plantilla', f), 'utf8'));
  writeFileSync(join(destino, 'index.html'), await paginaPara(id, nombre));
  const entrada = { ...JSON.parse(readFileSync(join(KIT, 'plantilla/catalogo.json'), 'utf8')), id, nombre, genero, kit: VERSION_KIT };
  writeFileSync(join(destino, 'catalogo.json'), `${JSON.stringify(entrada, null, 2)}\n`);
  const reg = sinRegistrar ? null : await registrar(id);
  return { carpeta: `juegos/${id}`, archivos: ['sim.js', 'dibujo.js', 'piloto.js', 'index.html', ...(reg ? [] : ['catalogo.json'])], registrado: Boolean(reg), entrada };
}

export async function probarJuego(objetivo) {
  const ruta = objetivo.includes('/') ? objetivo : `juegos/${objetivo}`;
  const plantilla = resolve(RAIZ, ruta) === join(KIT, 'plantilla');
  const id = ruta.split('/').filter(Boolean).pop();
  const info = plantilla ? JSON.parse(readFileSync(join(KIT, 'plantilla/catalogo.json'), 'utf8')) : await infoDe(id);
  return probar(ruta, { info, plantilla });
}

export const simular = (objetivo, op = {}) => simularJuego(objetivo.includes('/') ? objetivo : `juegos/${objetivo}`, op);

// Ficha para el formulario «Iniciar una idea» (Incubadora). Se llena a mano en Génesis: el kit no la envía.
export async function ficha(id, extra = {}) {
  const info = await infoDe(id);
  const genero = extra.genero || info?.genero;
  return {
    nombre: extra.nombre || info?.nombre || id,
    frase: extra.frase || '(la idea en una frase: de 10 a 160 letras)',
    comoSeJuega: extra.comoSeJuega || info?.ayuda || '(cómo se juega: de 10 a 1500 letras)',
    genero: GENEROS.includes(genero) ? genero : `(elige uno: ${GENEROS.join(', ')})`,
    inspiracion: extra.inspiracion || '(ninguna, un juego de Génesis o el nombre de un juego externo)',
    dondeSePublica: extra.dondeSePublica || 'genesis',
    buscoEquipo: extra.buscoEquipo || false,
    roles: extra.roles || '',
    nota: 'Pégala en Génesis › Incubadora › Iniciar una idea, con tu cuenta. El kit no envía nada.',
  };
}

const AYUDA = `Kit de desarrolladores de Génesis (privado)
  guia                                   muestra la guía de trabajo
  nuevo <id> "<Nombre>" [Género] [--sin-registrar]   crea juegos/<id>/ desde la plantilla y lo registra
  registrar <id>                         lo agrega al catálogo y al servidor
  probar <id | ruta> [--json]            revisa la compatibilidad con el salón
  simular <id | ruta> [--partidas N] [--traza <semilla>] [--json]   juega muchas partidas con piloto.js
  ficha <id>                             arma la ficha para «Iniciar una idea» en la Incubadora`;

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2);
  const json = args.includes('--json');
  const valor = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const libres = args.filter((x, i) => !x.startsWith('--') && !['--partidas', '--traza'].includes(args[i - 1]));
  try {
    if (cmd === 'guia') console.log(guia());
    else if (cmd === 'nuevo') {
      const r = await nuevo(libres[0], libres[1], libres[2], { sinRegistrar: args.includes('--sin-registrar') });
      console.log(json ? JSON.stringify(r, null, 2) : `Listo: ${r.carpeta}/ con ${r.archivos.join(', ')}.${r.registrado ? ' Quedó registrado en el catálogo y en el servidor.' : ' Falta registrarlo: registrar ' + libres[0]}\nSiguiente: probar ${libres[0]} y simular ${libres[0]}.`);
    } else if (cmd === 'registrar') { if (!libres[0]) throw new Error('Dime qué juego: registrar <id>'); const r = await registrar(libres[0]); console.log(json ? JSON.stringify(r) : r.ya ? 'Ya estaba registrado en los dos.' : `Registrado en ${r.cambios.join(' y ')}.`); }
    else if (cmd === 'probar') { if (!libres[0]) throw new Error('Dime qué juego: probar <id>'); const r = await probarJuego(libres[0]); console.log(json ? JSON.stringify(r, null, 2) : informe(r)); process.exit(r.ok ? 0 : 1); }
    else if (cmd === 'simular') { if (!libres[0]) throw new Error('Dime qué juego: simular <id>'); const r = await simular(libres[0], { partidas: valor('--partidas'), traza: valor('--traza') ? Number(valor('--traza')) : null }); console.log(json ? JSON.stringify(r, null, 2) : informeSimulacion(r)); process.exit(r.ok ? 0 : 1); }
    else if (cmd === 'ficha') { if (!libres[0]) throw new Error('Dime qué juego: ficha <id>'); console.log(JSON.stringify(await ficha(libres[0]), null, 2)); }
    else console.log(AYUDA);
  } catch (err) { console.error(json ? JSON.stringify({ ok: false, error: err.message }) : err.message); process.exit(1); }
}
