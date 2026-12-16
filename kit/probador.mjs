// Genesis · probador de reglas para una máquina arcade.
// Uso: node kit/probador.mjs juegos/<id>   (o la carpeta de cualquier juego con sim.js y dibujo.js)
// Revisa que el juego cumple lo que el salón necesita: repetición idéntica, partida corta, formato vertical,
// controles registrados, solo arte propio y que el servidor pueda validarlo. Sale con código 1 si algo falla.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, basename } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PESO_MAX = 500 * 1024; // propuesta: 500 KB por juego, sin contar lo común
const AYUDA_MAX = 200; // propuesta: textos cortos, lo que un jugador necesita
const PROHIBIDO_SIM = [
  [/Math\.random/, 'usa Math.random: el azar debe salir de azar(semilla)'],
  [/Math\.(sin|cos|tan|asin|acos|atan2?|sinh|cosh|tanh|exp|expm1|log\w*|pow|cbrt|hypot)\b/, 'usa funciones de Math que cambian entre teléfonos (seno, coseno, potencias, logaritmos)'],
  [/\bDate\b|performance\.now/, 'usa la hora: la partida debe depender solo de la semilla y los toques'],
  [/\b(fetch|XMLHttpRequest|localStorage|sessionStorage|document|window)\b/, 'toca la red o el navegador: la simulación también corre en el servidor'],
];
const MATH_OK = ['floor', 'ceil', 'min', 'max', 'abs', 'round', 'trunc', 'sign'];
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

function pesoDe(dir) {
  let n = 0;
  for (const x of readdirSync(dir)) { const p = join(dir, x); const s = statSync(p); n += s.isDirectory() ? pesoDe(p) : s.size; }
  return n;
}

// Contexto 2D de mentira: acepta cualquier dibujo para revisar que dibujar() no falla.
function lienzoFalso() {
  const nada = () => undefined;
  return new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : ['createLinearGradient', 'createRadialGradient', 'createPattern'].includes(k) ? () => ({ addColorStop: nada }) : nada), set: () => true });
}
const COLORES = { fondo: '#2A1A4A', carrilA: '#33215a', carrilB: '#2f1e52', linea: '#5B3A8C', a1: '#FF3DCB', a2: '#2EE6E6', a3: '#FF8A1F', acento: '#7CFF4F', tinta: '#F3EAFF', suave: '#b9a6d9' };

export async function probar(rutaJuego, opciones = {}) {
  const dir = resolve(RAIZ, rutaJuego);
  const res = [];
  const ok = (texto) => res.push({ estado: 'ok', texto });
  const falla = (texto) => res.push({ estado: 'falla', texto });
  const aviso = (texto) => res.push({ estado: 'aviso', texto });
  const fin = () => ({ ok: !res.some((r) => r.estado === 'falla'), juego: basename(dir), resultados: res });

  for (const f of ['sim.js', 'dibujo.js']) if (!existsSync(join(dir, f))) falla(`falta ${f}`);
  if (res.length) return fin();
  if (!opciones.plantilla && !existsSync(join(dir, 'index.html'))) aviso('falta index.html (el comando «nuevo» del kit lo crea)');

  // 1. Reglas escritas en sim.js
  const fuente = sinComentarios(readFileSync(join(dir, 'sim.js'), 'utf8'));
  let limpio = true;
  for (const [re, porque] of PROHIBIDO_SIM) if (re.test(fuente)) { falla(`sim.js ${porque}`); limpio = false; }
  const otras = [...new Set([...fuente.matchAll(/Math\.(\w+)/g)].map((m) => m[1]))].filter((m) => !MATH_OK.includes(m) && !PROHIBIDO_SIM.some(([re]) => re.test(`Math.${m}`)));
  if (otras.length) aviso(`sim.js usa Math.${otras.join(', Math.')}: confirma que da lo mismo en todos los teléfonos`);
  const importes = [...fuente.matchAll(/import[^'"]*['"]([^'"]+)['"]/g)].map((m) => m[1]).filter((p) => p !== '../motor.js' && !p.startsWith('./'));
  if (importes.length) falla(`sim.js importa ${importes.join(', ')}: solo puede usar ../motor.js y sus propios archivos`);
  if (limpio && !importes.length) ok('sim.js sin azar ni hora externos, sin seno ni coseno y sin red');

  // 2. Exportaciones
  let sim;
  try { sim = await import(pathToFileURL(join(dir, 'sim.js')).href); } catch (err) { falla(`sim.js no carga: ${err.message}`); return fin(); }
  const faltan = ['ID', 'ACCIONES', 'ANCHO', 'ALTO', 'PASOS_POR_SEGUNDO', 'PASOS_MAX', 'crear', 'avanzar'].filter((k) => sim[k] === undefined);
  if (faltan.length) { falla(`sim.js no exporta ${faltan.join(', ')}`); return fin(); }
  ok('sim.js exporta ID, ACCIONES, tamaño, pasos, crear y avanzar');
  if (!opciones.plantilla && sim.ID !== basename(dir)) falla(`ID «${sim.ID}» no coincide con la carpeta «${basename(dir)}»`);
  if (!/^[a-z][a-z0-9-]{1,23}$/.test(sim.ID)) falla('ID: minúsculas, números y guiones, de 2 a 24 letras, sin acentos');
  if (!Array.isArray(sim.ACCIONES) || !sim.ACCIONES.length || sim.ACCIONES.some((a) => !Number.isInteger(a) || a === 0)) falla('ACCIONES debe ser una lista de enteros distintos de 0 (0 es «no hizo nada»)');
  if (sim.ANCHO !== 360 || sim.ALTO !== 640) falla(`la pantalla debe ser vertical de 360×640 (es ${sim.ANCHO}×${sim.ALTO})`); else ok('pantalla vertical de 360×640');
  if (sim.PASOS_POR_SEGUNDO !== 60) falla('PASOS_POR_SEGUNDO debe ser 60');

  // 3. Estado inicial
  const e0 = sim.crear(1);
  if (e0.paso !== 0 || e0.puntos !== 0 || e0.fin !== false) falla('crear() debe empezar con paso 0, puntos 0 y fin false');
  else ok('estado inicial con paso, puntos y fin');

  // 4. Repetición idéntica cuadro a cuadro, desde el inicio y desde los últimos 30 s
  const { simular, entradasValidas, foto } = await import(pathToFileURL(join(RAIZ, 'juegos/motor.js')).href);
  let r = 99; const azarPrueba = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  let duracion = 0, conPuntos = 0, error = null;
  for (let k = 0; k < 40 && !error; k += 1) {
    const semilla = 1 + k * 7919; const e = sim.crear(semilla); const ent = []; const fotos = [];
    while (!e.fin && e.paso < sim.PASOS_MAX + 10) {
      let a = 0; if (azarPrueba() < 0.06) a = sim.ACCIONES[Math.floor(azarPrueba() * sim.ACCIONES.length)];
      if (a) ent.push([e.paso, a]);
      sim.avanzar(e, a); fotos.push(foto(e));
    }
    if (!e.fin) { error = 'la partida no termina al llegar a PASOS_MAX'; break; }
    duracion = Math.max(duracion, e.paso); if (e.puntos > 0) conPuntos += 1;
    if (!Number.isFinite(e.puntos) || !Number.isInteger(e.puntos)) { error = 'los puntos deben ser enteros'; break; }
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
  if (error) falla(`repetición: ${error}`); else ok('repetición idéntica cuadro a cuadro en 40 partidas (también los últimos 30 s)');

  // 5. Duración y puntos
  const info = opciones.info;
  const sinLimite = Boolean(info && info.sinLimite);
  if (duracion > sim.PASOS_MAX) falla('una partida duró más que PASOS_MAX');
  if (!sinLimite && sim.PASOS_MAX > 90 * 60) falla('partida corta: 90 s como máximo (o marca sinLimite en el catálogo)');
  else if (sinLimite && sim.PASOS_MAX > 20 * 60 * 60) falla('sin límite tiene tope de 20 min');
  else ok(`duración: ${Math.round(sim.PASOS_MAX / 60)} s como máximo`);
  if (conPuntos < 10) falla(`casi nunca da puntos (${conPuntos} de 40 partidas con toques al azar)`); else ok(`da puntos (${conPuntos} de 40 partidas con toques al azar)`);

  // 6. Trampas que el servidor debe rechazar
  const a0 = sim.ACCIONES[0];
  const trampas = [[[[5, a0], [5, a0]]], [[[5, 99]]], [[[sim.PASOS_MAX, a0]]], ['x']];
  if (trampas.some(([t]) => entradasValidas(t, sim))) falla('acepta entradas tramposas'); else ok('rechaza entradas tramposas (pasos repetidos, acciones inventadas, fuera de la partida)');

  // 7. Dibujo y sonido
  try {
    const d = await import(pathToFileURL(join(dir, 'dibujo.js')).href);
    if (typeof d.dibujar !== 'function') falla('dibujo.js no exporta dibujar(g, e, C, f)');
    else {
      const e = sim.crear(7); const g = lienzoFalso();
      for (let p = 0; p < 600 && !e.fin; p += 1) { sim.avanzar(e, p % 37 === 0 ? sim.ACCIONES[p % sim.ACCIONES.length] : 0); if (p % 20 === 0) d.dibujar(g, e, COLORES, 'monospace'); }
      d.dibujar(g, e, COLORES, 'monospace');
      ok('dibujar() funciona durante la partida');
    }
    if (d.sonar) { d.sonar(sim.crear(1), null); ok('trae sonido (sonar)'); } else aviso('sin sonido: puedes usar comun/musica.js como la plantilla');
  } catch (err) { falla(`dibujo.js falla: ${err.message}`); }
  const textoDibujo = readFileSync(join(dir, 'dibujo.js'), 'utf8');
  if (/https?:\/\//.test(sinComentarios(textoDibujo)) || /https?:\/\//.test(fuente)) falla('carga cosas de internet: solo arte propio, dentro de la carpeta del juego');
  else ok('sin arte ni recursos de internet');

  // 8. Peso
  const peso = pesoDe(dir);
  if (peso > PESO_MAX) falla(`pesa ${Math.round(peso / 1024)} KB; el límite propuesto es ${PESO_MAX / 1024} KB`); else ok(`pesa ${Math.round(peso / 1024)} KB`);

  // 9. Catálogo y servidor
  if (info) {
    if (info.controles?.some((c) => !sim.ACCIONES.includes(c.accion) || (c.soltar && !sim.ACCIONES.includes(c.soltar)))) falla('un control usa una acción que sim.js no tiene');
    if (!['mitades', 'uno', 'tablero'].includes(info.toque)) falla('toque debe ser mitades, uno o tablero');
    if (!info.ayuda || info.ayuda.length > AYUDA_MAX) aviso(`la ayuda debe ser corta (hasta ${AYUDA_MAX} letras; tiene ${info.ayuda ? info.ayuda.length : 0})`);
    if (!res.some((x) => x.estado === 'falla' && /control|toque/.test(x.texto))) ok('catálogo: controles y toque correctos');
  }
  if (!opciones.plantilla && !info?.registrado) aviso('no está en juegos/catalogo.js: agrégalo para que aparezca en el salón');
  if (!opciones.plantilla) {
    const servidor = readFileSync(join(RAIZ, 'api/_lib/juegos.js'), 'utf8');
    if (!servidor.includes(`juegos/${sim.ID}/sim.js`)) aviso('no está en api/_lib/juegos.js: sin eso el servidor no valida sus partidas ni la moneda dorada');
  }
  return fin();
}

// La entrada del catálogo; si aún no está, la copia que dejó «nuevo» en juegos/<id>/catalogo.json.
export async function infoDe(id) {
  const { JUEGOS } = await import(pathToFileURL(join(RAIZ, 'juegos/catalogo.js')).href);
  const j = JUEGOS.find((x) => x.id === id);
  if (j) return { ...j, registrado: true };
  const copia = join(RAIZ, 'juegos', id, 'catalogo.json');
  return existsSync(copia) ? { ...JSON.parse(readFileSync(copia, 'utf8')), registrado: false } : null;
}

export function informe(r) {
  const marca = { ok: '✓', falla: '✗', aviso: '!' };
  return [`Probador de Genesis · ${r.juego}`, ...r.resultados.map((x) => `${marca[x.estado]} ${x.texto}`), r.ok ? 'Listo: cumple las reglas.' : 'Hay que arreglar lo marcado con ✗.'].join('\n');
}

// Desde la línea de comandos
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ruta = process.argv[2];
  if (!ruta) { console.log('Uso: node kit/probador.mjs juegos/<id>'); process.exit(2); }
  const plantilla = resolve(RAIZ, ruta) === resolve(RAIZ, 'kit/plantilla');
  const info = plantilla ? JSON.parse(readFileSync(join(RAIZ, 'kit/plantilla/catalogo.json'), 'utf8')) : await infoDe(basename(resolve(RAIZ, ruta)));
  const r = await probar(ruta, { info, plantilla });
  console.log(informe(r));
  process.exit(r.ok ? 0 : 1);
}
