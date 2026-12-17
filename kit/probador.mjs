// Genesis · probador de compatibilidad para una máquina del salón.
// Uso: node kit/probador.mjs juegos/<id> [--json]
// Revisa lo que el salón y el servidor necesitan para correr el juego, cobrar la moneda y validar el puntaje.
// No revisa estilo: colores, música y arte son libres. Sale con código 1 si falla una regla obligatoria.
// Cada resultado lleva un código estable (para agentes) y el estado de su regla:
//   obligatoria → ✗ si no se cumple · recomendada → ! · propuesta → ! (aún no la deciden los fundadores) · opcional → solo informa
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, basename } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const VERSION_KIT = 2;
const PESO_MAX = 500 * 1024; // propuesta: 500 KB por juego, sin contar lo común
const AYUDA_MAX = 200; // propuesta: textos cortos, lo que un jugador necesita
const PROHIBIDO_SIM = [
  ['SIM_AZAR', /Math\.random/, 'usa Math.random: el azar debe salir de azar(semilla) para que el servidor repita la partida'],
  ['SIM_MATH', /Math\.(sin|cos|tan|asin|acos|atan2?|sinh|cosh|tanh|exp|expm1|log\w*|pow|cbrt|hypot)\b/, 'usa funciones de Math que pueden dar distinto entre teléfonos y servidor (seno, coseno, potencias, logaritmos)'],
  ['SIM_HORA', /\bDate\b|performance\.now/, 'usa la hora: la partida debe depender solo de la semilla y los toques'],
  ['SIM_NAVEGADOR', /\b(fetch|XMLHttpRequest|localStorage|sessionStorage|document|window)\b/, 'toca la red o el navegador: la simulación también corre en el servidor'],
];
const MATH_OK = ['floor', 'ceil', 'min', 'max', 'abs', 'round', 'trunc', 'sign'];
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

function pesoDe(dir) {
  let n = 0;
  for (const x of readdirSync(dir)) { const p = join(dir, x); const s = statSync(p); n += s.isDirectory() ? pesoDe(p) : s.size; }
  return n;
}

// Contexto 2D de mentira: revisa que dibujar() no falla (no ve los pixeles).
function lienzoFalso() {
  const nada = () => undefined;
  return new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : ['createLinearGradient', 'createRadialGradient', 'createPattern'].includes(k) ? () => ({ addColorStop: nada }) : nada), set: () => true });
}
const COLORES = { fondo: '#2A1A4A', carrilA: '#33215a', carrilB: '#2f1e52', linea: '#5B3A8C', a1: '#FF3DCB', a2: '#2EE6E6', a3: '#FF8A1F', acento: '#7CFF4F', tinta: '#F3EAFF', suave: '#b9a6d9' };

// Lo que el servidor tiene registrado (api/_lib/juegos.js) para un juego.
export async function registroServidor(id, version = 1) {
  const s = await import(pathToFileURL(join(RAIZ, 'api/_lib/juegos.js')).href);
  const faltan = [];
  for (let v = 1; v <= version; v += 1) if (!s.simDe(id, v)) faltan.push(v);
  return { enSims: Boolean(s.SIMS[id]), faltanVersiones: faltan, actualCoincide: Boolean(s.SIMS[id]) && s.SIMS[id] === s.simDe(id, version) };
}

export async function probar(rutaJuego, opciones = {}) {
  const dir = resolve(RAIZ, rutaJuego);
  const res = [];
  const poner = (estado, codigo, regla, texto) => res.push({ estado, codigo, regla, texto });
  // Una regla que no se cumple: falla si es obligatoria; aviso si es recomendada o propuesta.
  const incumple = (codigo, regla, texto) => poner(regla === 'obligatoria' ? 'falla' : regla === 'opcional' ? 'info' : 'aviso', codigo, regla, texto);
  const ok = (codigo, regla, texto) => poner('ok', codigo, regla, texto);
  const fin = () => ({ ok: !res.some((r) => r.estado === 'falla'), juego: basename(dir), versionKit: VERSION_KIT, resultados: res });

  for (const f of ['sim.js', 'dibujo.js']) if (!existsSync(join(dir, f))) incumple('ARCHIVO_FALTA', 'obligatoria', `falta ${f}`);
  if (res.length) return fin();
  if (!opciones.plantilla && !existsSync(join(dir, 'index.html'))) incumple('PAGINA_FALTA', 'obligatoria', 'falta index.html (el comando «nuevo» del kit lo crea)');

  // 1. La simulación debe dar lo mismo en el teléfono y en el servidor.
  const fuente = sinComentarios(readFileSync(join(dir, 'sim.js'), 'utf8'));
  let limpio = true;
  for (const [codigo, re, porque] of PROHIBIDO_SIM) if (re.test(fuente)) { incumple(codigo, 'obligatoria', `sim.js ${porque}`); limpio = false; }
  const otras = [...new Set([...fuente.matchAll(/Math\.(\w+)/g)].map((m) => m[1]))].filter((m) => !MATH_OK.includes(m) && !PROHIBIDO_SIM.some(([, re]) => re.test(`Math.${m}`)));
  if (otras.length) incumple('SIM_MATH_REVISAR', 'recomendada', `sim.js usa Math.${otras.join(', Math.')}: confirma que da lo mismo en todos los teléfonos`);
  const importes = [...fuente.matchAll(/import[^'"]*['"]([^'"]+)['"]/g)].map((m) => m[1]).filter((p) => p !== '../motor.js' && !p.startsWith('./'));
  if (importes.length) incumple('SIM_IMPORTE', 'obligatoria', `sim.js importa ${importes.join(', ')}: solo puede usar ../motor.js y sus propios archivos (el servidor los empaqueta)`);
  if (limpio && !importes.length) ok('SIM_LIMPIA', 'obligatoria', 'sim.js sin azar ni hora externos, sin seno ni coseno y sin red');

  // 2. Exportaciones que usan el salón y el servidor
  let sim;
  try { sim = await import(pathToFileURL(join(dir, 'sim.js')).href); } catch (err) { incumple('SIM_NO_CARGA', 'obligatoria', `sim.js no carga: ${err.message}`); return fin(); }
  const faltan = ['ID', 'ACCIONES', 'ANCHO', 'ALTO', 'PASOS_POR_SEGUNDO', 'PASOS_MAX', 'crear', 'avanzar'].filter((k) => sim[k] === undefined);
  if (faltan.length) { incumple('EXPORTA_FALTA', 'obligatoria', `sim.js no exporta ${faltan.join(', ')}`); return fin(); }
  ok('EXPORTA', 'obligatoria', 'sim.js exporta ID, ACCIONES, tamaño, pasos, crear y avanzar');
  if (!opciones.plantilla && sim.ID !== basename(dir)) incumple('ID_CARPETA', 'obligatoria', `ID «${sim.ID}» no coincide con la carpeta «${basename(dir)}»`);
  if (!/^[a-z][a-z0-9-]{1,23}$/.test(sim.ID)) incumple('ID_FORMATO', 'obligatoria', 'ID: minúsculas, números y guiones, de 2 a 24 letras, sin acentos');
  if (!Array.isArray(sim.ACCIONES) || !sim.ACCIONES.length || sim.ACCIONES.some((a) => !Number.isInteger(a) || a === 0) || new Set(sim.ACCIONES).size !== sim.ACCIONES.length) {
    incumple('ACCIONES_FORMATO', 'obligatoria', 'ACCIONES debe ser una lista de enteros distintos, sin el 0 (0 es «no hizo nada»). Un control con niveles lista cada nivel');
  }
  if (sim.ANCHO !== 360 || sim.ALTO !== 640) incumple('PANTALLA', 'obligatoria', `el lienzo del salón es de 360×640 (el juego dice ${sim.ANCHO}×${sim.ALTO})`); else ok('PANTALLA', 'obligatoria', 'lienzo de 360×640, el del salón');
  if (sim.PASOS_POR_SEGUNDO !== 60) incumple('PASOS_POR_SEGUNDO', 'obligatoria', 'PASOS_POR_SEGUNDO debe ser 60 (el motor del salón avanza 60 pasos por segundo)');

  // 3. Estado inicial
  const e0 = sim.crear(1);
  if (e0.paso !== 0 || e0.puntos !== 0 || e0.fin !== false) incumple('ESTADO_INICIAL', 'obligatoria', 'crear() debe empezar con paso 0, puntos 0 y fin false');
  else ok('ESTADO_INICIAL', 'obligatoria', 'estado inicial con paso, puntos y fin');

  // 4. Repetición idéntica cuadro a cuadro: así el servidor valida el puntaje y la Gran Tabla guarda repeticiones.
  const { simular, entradasValidas, foto } = await import(pathToFileURL(join(RAIZ, 'juegos/motor.js')).href);
  let r = 99; const azarPrueba = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  let duracion = 0, conPuntos = 0, error = null, codigoError = 'REPETICION';
  for (let k = 0; k < 40 && !error; k += 1) {
    const semilla = 1 + k * 7919; const e = sim.crear(semilla); const ent = []; const fotos = [];
    while (!e.fin && e.paso < sim.PASOS_MAX + 10) {
      let a = 0; if (azarPrueba() < 0.06) a = sim.ACCIONES[Math.floor(azarPrueba() * sim.ACCIONES.length)];
      if (a) ent.push([e.paso, a]);
      sim.avanzar(e, a); fotos.push(foto(e));
    }
    if (!e.fin) { error = 'la partida no termina al llegar a PASOS_MAX'; codigoError = 'NO_TERMINA'; break; }
    duracion = Math.max(duracion, e.paso); if (e.puntos > 0) conPuntos += 1;
    if (!Number.isFinite(e.puntos) || !Number.isInteger(e.puntos)) { error = 'los puntos deben ser enteros'; codigoError = 'PUNTOS_ENTEROS'; break; }
    if (!entradasValidas(ent, sim)) { error = 'el motor rechaza sus propias entradas'; break; }
    const guardada = JSON.parse(JSON.stringify({ s: semilla, e: ent }));
    for (const inicio of [0, Math.max(0, e.paso - 30 * 60)]) {
      const x = simular(sim, guardada.s, guardada.e, inicio);
      let i = guardada.e.findIndex((y) => y[0] >= inicio); if (i < 0) i = guardada.e.length;
      while (!x.fin) {
        let a = 0; if (i < guardada.e.length && guardada.e[i][0] === x.paso) { a = guardada.e[i][1]; i += 1; }
        sim.avanzar(x, a);
        if (fotos[x.paso - 1] !== foto(x)) { error = `la repetición se separa de la partida (semilla ${semilla}, paso ${x.paso})`; break; }
      }
      if (!error && x.puntos !== e.puntos) error = 'la repetición termina con otros puntos';
      if (error) break;
    }
  }
  if (error) incumple(codigoError, 'obligatoria', `repetición: ${error}`); else ok('REPETICION', 'obligatoria', 'el servidor puede repetir la partida idéntica (40 partidas, también los últimos 30 s)');

  // 5. Duración y puntos
  const info = opciones.info;
  const sinLimite = Boolean(info && info.sinLimite);
  if (duracion > sim.PASOS_MAX) incumple('DURACION', 'obligatoria', 'una partida duró más que PASOS_MAX');
  if (sim.PASOS_MAX > 20 * 60 * 60) incumple('DURACION', 'obligatoria', 'tope de 20 min por partida: el servidor repite cada partida para validarla');
  else if (!sinLimite && sim.PASOS_MAX > 90 * 60) incumple('DURACION_CORTA', 'recomendada', 'el salón es de partidas cortas: 90 s contando menús y cuenta regresiva, o marca sinLimite en el catálogo');
  else ok('DURACION', 'obligatoria', `duración: ${Math.round(sim.PASOS_MAX / 60)} s como máximo`);
  if (conPuntos < 10) incumple('PUNTOS_AZAR', 'recomendada', `casi nunca da puntos (${conPuntos} de 40 partidas con toques al azar); revísalo con «simular»`); else ok('PUNTOS_AZAR', 'recomendada', `da puntos (${conPuntos} de 40 partidas con toques al azar)`);

  // 6. Trampas que el servidor debe rechazar
  const a0 = sim.ACCIONES[0];
  const inventada = Math.max(...sim.ACCIONES.map(Math.abs)) + 1000;
  const trampas = [[[5, a0], [5, a0]], [[5, inventada]], [[sim.PASOS_MAX, a0]], 'x'];
  if (trampas.some((t) => entradasValidas(t, sim))) incumple('TRAMPAS', 'obligatoria', 'acepta entradas tramposas'); else ok('TRAMPAS', 'obligatoria', 'rechaza entradas tramposas (pasos repetidos, acciones inventadas, fuera de la partida)');

  // 7. Dibujo y sonido (el estilo es libre; solo se revisa que no falle)
  try {
    const d = await import(pathToFileURL(join(dir, 'dibujo.js')).href);
    if (typeof d.dibujar !== 'function') incumple('DIBUJO_FALTA', 'obligatoria', 'dibujo.js no exporta dibujar(g, e, C, f)');
    else {
      const e = sim.crear(7); const g = lienzoFalso();
      for (let p = 0; p < 600 && !e.fin; p += 1) { sim.avanzar(e, p % 37 === 0 ? sim.ACCIONES[p % sim.ACCIONES.length] : 0); if (p % 20 === 0) d.dibujar(g, e, COLORES, 'monospace'); }
      d.dibujar(g, e, COLORES, 'monospace');
      ok('DIBUJO', 'obligatoria', 'dibujar() no falla durante la partida (no revisa cómo se ve)');
    }
    if (d.sonar) { d.sonar(sim.crear(1), null); ok('SONIDO', 'opcional', 'trae sonido (sonar)'); } else incumple('SONIDO', 'opcional', 'sin sonido (es opcional)');
  } catch (err) { incumple('DIBUJO_FALLA', 'obligatoria', `dibujo.js falla: ${err.message}`); }
  const textoDibujo = readFileSync(join(dir, 'dibujo.js'), 'utf8');
  if (/https?:\/\//.test(sinComentarios(textoDibujo)) || /https?:\/\//.test(fuente)) incumple('INTERNET', 'recomendada', 'carga cosas de internet: mejor dentro de la carpeta del juego, para que funcione igual siempre');
  else ok('INTERNET', 'recomendada', 'todo vive dentro de la carpeta del juego');

  // 8. Peso
  const peso = pesoDe(dir);
  if (peso > PESO_MAX) incumple('PESO', 'propuesta', `pesa ${Math.round(peso / 1024)} KB; el límite propuesto es ${PESO_MAX / 1024} KB`); else ok('PESO', 'propuesta', `pesa ${Math.round(peso / 1024)} KB`);

  // 9. Catálogo
  if (info) {
    if (info.controles?.some((c) => !sim.ACCIONES.includes(c.accion) || (c.soltar && !sim.ACCIONES.includes(c.soltar)))) incumple('CONTROLES', 'obligatoria', 'un control usa una acción que sim.js no tiene en ACCIONES');
    else ok('CONTROLES', 'obligatoria', 'cada control usa una acción de ACCIONES');
    if (!['mitades', 'uno', 'tablero'].includes(info.toque)) incumple('TOQUE', 'obligatoria', 'toque debe ser mitades, uno o tablero (los que entiende el salón)');
    if (!info.ayuda || info.ayuda.length > AYUDA_MAX) incumple('AYUDA', 'propuesta', `la ayuda debe ser corta (hasta ${AYUDA_MAX} letras; tiene ${info.ayuda ? info.ayuda.length : 0})`);
    if (info.kit && info.kit !== VERSION_KIT) incumple('VERSION_KIT', 'recomendada', `se hizo con el kit ${info.kit} y este es el ${VERSION_KIT}: revisa la guía por reglas nuevas`);
  }

  // 10. Registro en el catálogo y en el servidor: los dos o ninguno, y con las mismas versiones.
  if (!opciones.plantilla) {
    const enCatalogo = Boolean(info?.registrado);
    const srv = await registroServidor(sim.ID, info?.version || 1);
    if (!enCatalogo && !srv.enSims) incumple('SIN_REGISTRO', 'recomendada', 'no está registrado: corre «registrar» para que aparezca en el salón y el servidor valide sus partidas');
    else if (enCatalogo !== srv.enSims) incumple('REGISTRO_DISPAREJO', 'obligatoria', `está en ${enCatalogo ? 'juegos/catalogo.js' : 'api/_lib/juegos.js'} pero no en ${enCatalogo ? 'api/_lib/juegos.js' : 'juegos/catalogo.js'}`);
    else if (srv.faltanVersiones.length || !srv.actualCoincide) incumple('REGISTRO_VERSION', 'obligatoria', `el catálogo dice versión ${info.version || 1} y el servidor no tiene ${srv.faltanVersiones.length ? `la versión ${srv.faltanVersiones.join(', ')}` : 'la actual en SIMS'}`);
    else ok('REGISTRO', 'obligatoria', `registrado en el catálogo y en el servidor (versión ${info.version || 1})`);
  }
  return fin();
}

// La entrada del catálogo; si aún no está, la copia que dejó «nuevo» en juegos/<id>/catalogo.json.
export async function infoDe(id) {
  const { JUEGOS } = await import(`${pathToFileURL(join(RAIZ, 'juegos/catalogo.js')).href}?t=${Date.now()}`);
  const j = JUEGOS.find((x) => x.id === id);
  if (j) return { ...j, registrado: true };
  const copia = join(RAIZ, 'juegos', id, 'catalogo.json');
  return existsSync(copia) ? { ...JSON.parse(readFileSync(copia, 'utf8')), registrado: false } : null;
}

export function informe(r) {
  const marca = { ok: '✓', falla: '✗', aviso: '!', info: '·' };
  return [`Probador de Genesis · ${r.juego} · kit ${r.versionKit}`, ...r.resultados.map((x) => `${marca[x.estado]} [${x.regla}] ${x.texto}`), r.ok ? 'Listo: es compatible con el salón.' : 'Hay que arreglar lo marcado con ✗.'].join('\n');
}

// Desde la línea de comandos
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ruta = process.argv.slice(2).find((x) => !x.startsWith('--'));
  if (!ruta) { console.log('Uso: node kit/probador.mjs juegos/<id> [--json]'); process.exit(2); }
  const plantilla = resolve(RAIZ, ruta) === resolve(RAIZ, 'kit/plantilla');
  const info = plantilla ? JSON.parse(readFileSync(join(RAIZ, 'kit/plantilla/catalogo.json'), 'utf8')) : await infoDe(basename(resolve(RAIZ, ruta)));
  const r = await probar(ruta, { info, plantilla });
  console.log(process.argv.includes('--json') ? JSON.stringify(r, null, 2) : informe(r));
  process.exit(r.ok ? 0 : 1);
}
