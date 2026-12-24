// Vitral · en equipo. Juntos arman un vitral: cada quien tiene sus vidrios por llenar (su color y sus figuras)
// y atrapa con su canasta las piezas que le sirven. Lo que no sirve rebota y lo que cae sin atrapar se va flotando:
// no se pierde nada. Las piezas doradas las puede atrapar cualquiera y llenan el vidrio de quien más le falta.
// Al completar el vitral se ilumina y pasan al siguiente; son cinco vitrales y la puntuación premia la rapidez.
// Determinista: sin Math.random ni seno ni coseno; todo sale de la semilla.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, CARRILES = 6, CANASTA_Y = 584, PASOS_MAX = 60 * 60 * 20;
export const VITRAL = { x: 24, y: 58, ancho: 312, alto: 270 };
export const FORMAS = ['estrella', 'luna', 'gota', 'hoja', 'corazon', 'sol'];
export const ESCENAS = [
  { nombre: 'Amanecer', filas: 3, cols: 3 },
  { nombre: 'Jardín', filas: 3, cols: 4 },
  { nombre: 'Mar', filas: 4, cols: 4 },
  { nombre: 'Constelación', filas: 4, cols: 5 },
  { nombre: 'Catedral', filas: 5, cols: 5 },
];
export const CELEBRA = 210;
export const ACCIONES = [1, 2];
export const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);
export const controles = () => [{ etiqueta: '◀', accion: 1, aria: 'Mover a la izquierda' }, { etiqueta: '▶', accion: 2, aria: 'Mover a la derecha' }];

// Centro de cada vidrio dentro del arco del vitral.
export function centroPane(escena, k) {
  const { filas, cols } = ESCENAS[escena]; const f = Math.floor(k / cols), c = k % cols;
  const w = VITRAL.ancho / cols, h = (VITRAL.alto - 40) / filas;
  return { x: VITRAL.x + w * (c + 0.5), y: VITRAL.y + 40 + h * (f + 0.5), w, h };
}

function armar(e) {
  const { filas, cols } = ESCENAS[e.escena]; const total = filas * cols;
  const duenos = Array.from({ length: total }, (_, k) => k % e.n);
  for (let k = total - 1; k > 0; k -= 1) { const i = Math.floor(e.r() * (k + 1)); [duenos[k], duenos[i]] = [duenos[i], duenos[k]]; }
  e.panes = duenos.map((d) => ({ forma: FORMAS[Math.floor(e.r() * FORMAS.length)], dueno: d, lleno: 0 }));
  e.objs = []; e.inicioEscena = e.paso;
}

// En línea (comun/prediccion.js): las canastas de los demás se deslizan de carril en carril en vez de saltar.
export const enLinea = { suaves: (e, yo) => e.carriles.map((_, j) => [e.carriles, j, 'carril']).filter(([, j]) => j !== yo) };

export function crear(semilla, n) {
  const carriles = Array.from({ length: n }, (_, j) => Math.min(CARRILES - 1, j * 2 + (n === 1 ? 2 : 0)));
  const e = { r: azar(semilla), n, paso: 0, carriles, puntos: 0, escena: 0, panes: [], objs: [], piezas: Array(n).fill(0), celebra: 0, inicioEscena: 0, fin: false, eventos: [], ultimo: null };
  armar(e);
  return e;
}

const faltan = (e, j) => e.panes.filter((p) => !p.lleno && p.dueno === j).length;

function llenar(e, k, j, oro) {
  const p = e.panes[k]; p.lleno = e.paso || 1; e.piezas[j] += 1;
  e.puntos += oro ? 15 : 10; e.eventos.push({ tipo: oro ? 'oro' : 'pieza', j, dueno: p.dueno, k, forma: p.forma });
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.eventos = []; e.ultimo = null;
  for (let j = 0; j < e.n; j += 1) { const a = acciones[j]; if (a === 1 || a === 2) e.carriles[j] = Math.max(0, Math.min(CARRILES - 1, e.carriles[j] + (a === 1 ? -1 : 1))); }
  if (e.celebra > 0) {
    e.celebra -= 1;
    if (e.celebra === 0) {
      if (e.escena + 1 >= ESCENAS.length) { e.fin = true; e.resultado = `¡Armaron los ${ESCENAS.length} vitrales! ${e.puntos} puntos en equipo en ${Math.round(e.paso / 60)} s.`; e.paso += 1; return; }
      e.escena += 1; armar(e); e.eventos.push({ tipo: 'escena' });
    }
    for (const o of e.objs) o.y += o.vel;
    e.objs = e.objs.filter((o) => o.y < ALTO + 30);
    e.paso += 1; return;
  }
  const vel = 2 + e.escena * 0.35;
  const cada = Math.max(18, 40 - e.escena * 4 - Math.floor((e.paso - e.inicioEscena) / 1800) * 2);
  if ((e.paso - e.inicioEscena) % cada === 0) {
    const t = e.r(); const c = Math.floor(e.r() * CARRILES);
    const vacios = e.panes.filter((p) => !p.lleno);
    let o;
    if (t < 0.08) o = { oro: true };
    else if (t < 0.7 && vacios.length) { const p = vacios[Math.floor(e.r() * vacios.length)]; o = { forma: p.forma, color: p.dueno }; }
    else o = { forma: FORMAS[Math.floor(e.r() * FORMAS.length)], color: Math.floor(e.r() * e.n) };
    e.objs.push({ ...o, c, y: -20, vel: vel * (o.oro ? 1.15 : 1), giro: Math.floor(e.r() * 8) });
  }
  for (const o of e.objs) {
    o.y += o.vel;
    if (o.listo || o.rebote || o.y < CANASTA_Y - 18 || o.y > CANASTA_Y + 18) continue;
    const aqui = []; e.carriles.forEach((c, j) => { if (c === o.c) aqui.push(j); });
    if (!aqui.length) continue;
    if (o.oro) {
      // Dorada: llena el vidrio de quien más le falta (primero el que la atrapó si empata).
      const j = aqui[0]; let quien = -1; let mas = 0;
      for (let d = 0; d < e.n; d += 1) { const f = faltan(e, d) + (d === j ? 0.5 : 0); if (f > mas && faltan(e, d) > 0) { mas = f; quien = d; } }
      if (quien >= 0) { llenar(e, e.panes.findIndex((p) => !p.lleno && p.dueno === quien), j, true); o.listo = true; }
      else o.rebote = e.paso;
      continue;
    }
    const j = aqui.find((x) => x === o.color);
    const k = j === undefined ? -1 : e.panes.findIndex((p) => !p.lleno && p.dueno === j && p.forma === o.forma);
    if (k >= 0) { llenar(e, k, j, false); o.listo = true; }
    else { o.rebote = e.paso; e.eventos.push({ tipo: 'rebote', j: aqui[0] }); }
  }
  // Lo que no se atrapa se va flotando hacia abajo: sin castigo.
  e.objs = e.objs.filter((o) => !o.listo && o.y < ALTO + 30 && !(o.rebote && e.paso - o.rebote > 40));
  if (e.panes.every((p) => p.lleno)) {
    const segundos = Math.floor((e.paso - e.inicioEscena) / 60);
    const bono = Math.max(0, 120 - segundos) * (e.escena + 1);
    e.puntos += bono; e.celebra = CELEBRA; e.ultimoBono = bono; e.eventos.push({ tipo: 'vitral', bono }); e.completos = [...(e.completos || []), e.paso];
  }
  e.ultimo = e.eventos.length ? e.eventos[e.eventos.length - 1].tipo : null;
  e.paso += 1;
  if (e.paso >= PASOS_MAX) { e.fin = true; e.resultado = `Llegaron al vitral ${e.escena + 1} (${ESCENAS[e.escena].nombre}) con ${e.puntos} puntos en equipo.`; }
}

// Bot de práctica: va hacia la pieza que le sirve más cercana a su canasta.
export function bot(e, j) {
  const sirve = e.objs.filter((o) => !o.rebote && o.y < CANASTA_Y && (o.oro || (o.color === j && e.panes.some((p) => !p.lleno && p.dueno === j && p.forma === o.forma))))
    .sort((a, b) => b.y - a.y)[0];
  if (!sirve || e.paso % 6) return 0;
  return sirve.c < e.carriles[j] ? 1 : sirve.c > e.carriles[j] ? 2 : 0;
}
