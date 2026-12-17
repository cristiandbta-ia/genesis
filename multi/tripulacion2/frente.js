// Tripulación 2 · la vista de frente desde la artillería (la usa sim.js durante cada oleada de meteoros).
// Tripulación 2 · en equipo. Todos van en la misma nave grande y la ven de frente, desde la cabina.
// Cada jugador es un artillero con su propia mira (de su color) que mueve arrastrando el dedo por la pantalla.
// DISPARAR (se mantiene) lanza el arma común: rayos rápidos que pegan donde está tu mira.
// MISIL: pocos y se recargan solos; buscan el meteoro más cercano a tu mira y revientan lo que haya alrededor.
// Los meteoros vienen de lejos, se mueven de lado y crecen al acercarse. Los grandes se parten en medianos y
// los medianos en chicos, que son más rápidos. Cada meteoro que llega a la nave le quita casco.
// Determinista: sin Math.random ni seno ni coseno; todo sale de la semilla.
import { azar } from '../../juegos/motor.js';

export const ANCHO = 360, ALTO = 640, VISTA = 520, CX = 180, CY = 250, F = 150, Z_LLEGA = 0.14, PASOS_MAX = 60 * 60 * 20;
export const CADENCIA = 9, MISILES = 3, RECARGA = 360, VUELO = 22, VEL_MIRA = 16, CELDA = 10, COLS = ANCHO / CELDA, FILAS = VISTA / CELDA;
export const NIVEL_CADA = 1500, LLUVIA_CADA = 1800, LLUVIA = 360;
// Acciones: 1 empieza a disparar, 2 deja de disparar, 3 misil, 100 + celda = mover tu mira a esa celda de 10 px.
export const FUEGO = 1, ALTO_FUEGO = 2, MISIL = 3, MIRA = 100;
export const ACCIONES = [FUEGO, ALTO_FUEGO, MISIL, ...Array.from({ length: COLS * FILAS }, (_, k) => MIRA + k)];
export const controles = () => [
  { etiqueta: 'DISPARAR', accion: FUEGO, soltar: ALTO_FUEGO, principal: true, aria: 'Disparar el arma común (mantén presionado)', fila: 1, ancho: 2 },
  { etiqueta: 'MISIL', accion: MISIL, aria: 'Lanzar un misil a donde apunta tu mira', fila: 1 },
];
// En el teléfono la mira se mueve con un thumbstick abajo a la izquierda y DISPARAR y MISIL van abajo a la derecha,
// translúcidos y sobre la cabina, para que el dedo no tape los meteoros.
export const esMira = (a) => a >= MIRA;
// modo posición: la mira se mueve en proporción a cuánto empujas la palanca y se queda quieta al soltar.
export const palanca = { modo: 'posicion', alcance: 0.45, borde: 0.5, alto: (ALTO - VISTA) / ALTO, mira: (e, j) => e.jug[j] && [e.jug[j].meta[0] / ANCHO, e.jug[j].meta[1] / ALTO] };
// Arrastrar el dedo (o mover el ratón) sobre la pantalla mueve tu mira: x, y van de 0 a 1 sobre el lienzo.
export function apuntar(x, y) {
  const cx = Math.max(0, Math.min(COLS - 1, Math.floor((x * ANCHO) / CELDA)));
  const cy = Math.max(0, Math.min(FILAS - 1, Math.floor((y * ALTO) / CELDA)));
  return MIRA + cy * COLS + cx;
}
// Dónde sale el cañón de cada artillero (abajo, en el borde de la cabina).
export const CANON = [[70, VISTA - 6], [290, VISTA - 6], [130, VISTA - 2], [230, VISTA - 2]];
// 4 = gigante (sale desde el nivel 3, cada vez más seguido) y se parte en 2 grandes.
const TAM = { 4: { rad: 0.1, hp: 12, pts: 8, casco: 7 }, 3: { rad: 0.07, hp: 6, pts: 4, casco: 4 }, 2: { rad: 0.045, hp: 3, pts: 2, casco: 2 }, 1: { rad: 0.028, hp: 1, pts: 1, casco: 1 } };

export const proyectar = (m) => ({ x: CX + (m.x * F) / m.z, y: CY + (m.y * F) / m.z, rad: (m.rad * F) / m.z });

export function crear(semilla, n) {
  const jug = Array.from({ length: n }, (_, j) => ({
    mx: CANON[j % 4][0], my: 200 + (j % 2) * 40, meta: null, fuego: false, arma: (j * 3) % CADENCIA, misiles: MISILES, carga: 0, rotas: 0, misilesUsados: 0,
  }));
  jug.forEach((p) => { p.meta = [p.mx, p.my]; });
  const casco = 30 + 5 * n;
  return { r: azar(semilla), n, zona: 0, paso: 0, casco, cascoMax: casco, jug, rocas: [], rayos: [], misiles: [], chispas: [], sigue: 1, puntos: 0, nivel: 1, lluvia: 0, golpe: 0, fin: false, eventos: [], ultimo: null };
}

// duro: meteoro gris; el arma común no le hace nada, solo los misiles.
function nuevaRoca(e, tam, x, y, z, dx, dy, dz, duro = false) {
  const t = TAM[tam]; const hp = duro ? Math.ceil(t.hp / 2) : t.hp;
  e.rocas.push({ id: e.sigue++, tam, x, y, z, dx, dy, dz, rad: t.rad, hp, max: hp, golpe: 0, duro, forma: Math.floor(e.r() * 1000) });
}
// Zonas: la pantalla se reparte a lo ancho, una zona por artillero (en orden de cañón: izquierda a derecha).
export const ORDEN_ZONA = [0, 2, 3, 1];
export function zonaDe(e, x) { const k = Math.max(0, Math.min(e.n - 1, Math.floor((x / ANCHO) * e.n))); return k; }
export function zonaDeJugador(e, j) { const orden = ORDEN_ZONA.filter((k) => k < e.n); return Math.max(0, orden.indexOf(j)); }

function lanzar(e) {
  const t = e.r();
  // Con el nivel salen más grandes: gigantes desde el nivel 3 (hasta 1 de cada 4).
  const gigante = e.lluvia <= 0 && e.nivel >= 3 && e.r() < Math.min(0.25, (e.nivel - 2) * 0.05);
  const tam = gigante ? 4 : e.lluvia > 0 ? (t < 0.5 ? 1 : 2) : t < 0.3 + Math.min(0.15, e.nivel * 0.02) ? 3 : t < 0.7 ? 2 : 1;
  // Grises (duros, solo con misil): desde el nivel 2, medianos o grandes.
  const duro = e.lluvia <= 0 && e.nivel >= 2 && (tam === 2 || tam === 3) && e.r() < Math.min(0.2, 0.08 + e.nivel * 0.02);
  // Cada meteoro sale en la zona de un artillero, por turnos, y llega a esa misma zona.
  const k = e.zona % e.n; e.zona += 1; const ancho = ANCHO / e.n; const cx = ancho * (k + 0.5);
  const sx = cx + (e.r() - 0.5) * ancho * 0.6; const ax = cx + (e.r() - 0.5) * ancho * 0.6;
  const x = (sx - CX) / F; const y = (e.r() - 0.5) * 0.36;
  const tx = ((ax - CX) * Z_LLEGA) / F; const ty = (e.r() - 0.5) * 0.3;
  const dz = -(0.0028 + 0.00025 * (e.nivel - 1)) * (tam === 1 ? 1.35 : tam === 4 ? 0.7 : tam === 3 ? 0.85 : 1) * (e.lluvia > 0 ? 1.2 : 1);
  const pasos = (1 - Z_LLEGA) / -dz;
  nuevaRoca(e, tam, x, y, 1, (tx - x) / pasos, (ty - y) / pasos, dz, duro);
}

// Romper: suma puntos y, si era grande o mediano, lo parte en pedazos más chicos que se abren.
function romper(e, m, j) {
  const t = TAM[m.tam];
  e.puntos += t.pts; if (j >= 0) e.jug[j].rotas += 1;
  const p = proyectar(m);
  e.eventos.push({ tipo: m.tam >= 3 ? 'grande' : 'boom', j, x: p.x, y: p.y });
  for (let k = 0; k < 4 + m.tam * 3; k += 1) e.chispas.push({ x: p.x, y: p.y, dx: ((k * 7) % 9) - 4, dy: ((k * 5) % 9) - 4, vida: 22 });
  if (m.tam > 1) {
    const piezas = m.tam === 3 ? 3 : 2; // gigante → 2 grandes, grande → 3 medianos, mediano → 2 chicos
    for (let k = 0; k < piezas; k += 1) {
      const lado = (k - (piezas - 1) / 2) * 0.0012 + (e.r() - 0.5) * 0.0006;
      nuevaRoca(e, m.tam - 1, m.x + lado * 8, m.y + (e.r() - 0.5) * 0.02, m.z, m.dx + lado, m.dy + (e.r() - 0.5) * 0.0009, m.dz * (m.tam >= 3 ? 1.1 : 1.3));
    }
  }
}

function danar(e, m, dano, j, misil = false) {
  if (m.hp <= 0) return;
  if (m.duro && !misil) { m.golpe = 2; return; } // el gris solo cae con misiles
  m.hp -= dano; m.golpe = 6;
  if (m.hp <= 0) romper(e, m, j);
}

// La roca más cercana (la que va adelante) que está debajo de un punto de la pantalla.
function bajo(e, x, y, holgura) {
  let mejor = null;
  for (const m of e.rocas) {
    if (m.hp <= 0) continue;
    const p = proyectar(m); const dx = p.x - x; const dy = p.y - y; const al = p.rad + holgura;
    if (dx * dx + dy * dy <= al * al && (!mejor || m.z < mejor.z)) mejor = m;
  }
  return mejor;
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.eventos = []; e.ultimo = null;
  const nivel = 1 + Math.floor(e.paso / NIVEL_CADA);
  if (nivel > e.nivel) { e.nivel = nivel; e.casco = Math.min(e.cascoMax, e.casco + 2); e.eventos.push({ tipo: 'nivel' }); }
  if (e.paso > 0 && e.paso % LLUVIA_CADA === 0) { e.lluvia = LLUVIA; e.eventos.push({ tipo: 'lluvia' }); }
  if (e.lluvia > 0) e.lluvia -= 1;
  if (e.golpe > 0) e.golpe -= 1;
  // Lo que pidió cada artillero.
  for (let j = 0; j < e.n; j += 1) {
    const p = e.jug[j]; const a = acciones[j];
    if (a === FUEGO) p.fuego = true;
    else if (a === ALTO_FUEGO) p.fuego = false;
    else if (a >= MIRA && a < MIRA + COLS * FILAS) { const k = a - MIRA; p.meta = [(k % COLS) * CELDA + CELDA / 2, Math.floor(k / COLS) * CELDA + CELDA / 2]; }
    else if (a === MISIL && p.misiles > 0) {
      const objetivo = bajo(e, p.mx, p.my, 46);
      p.misiles -= 1; p.misilesUsados += 1; if (!p.carga) p.carga = RECARGA;
      const [ox, oy] = CANON[j % 4];
      e.misiles.push({ j, ox, oy, x: ox, y: oy, t: 0, id: objetivo ? objetivo.id : 0, tx: p.mx, ty: p.my });
      e.eventos.push({ tipo: 'misil', j });
    }
  }
  // Miras, recarga de misiles y arma común.
  e.jug.forEach((p, j) => {
    const dx = p.meta[0] - p.mx; const dy = p.meta[1] - p.my;
    p.mx += Math.max(-VEL_MIRA, Math.min(VEL_MIRA, dx)); p.my += Math.max(-VEL_MIRA, Math.min(VEL_MIRA, dy));
    if (p.misiles < MISILES) { p.carga -= 1; if (p.carga <= 0) { p.misiles += 1; p.carga = p.misiles < MISILES ? RECARGA : 0; } }
    if (p.arma > 0) p.arma -= 1;
    if (p.fuego && p.arma === 0) {
      p.arma = CADENCIA;
      const m = bajo(e, p.mx, p.my, 8);
      const [ox, oy] = CANON[j % 4];
      e.rayos.push({ j, ox, oy, x: p.mx, y: p.my, vida: 5, pego: Boolean(m), rebota: Boolean(m && m.duro) });
      if (m) danar(e, m, 1, j);
    }
  });
  // Misiles: vuelan hacia su meteoro (lo siguen si se mueve) y revientan al llegar.
  for (const s of e.misiles) {
    s.t += 1;
    const m = s.id ? e.rocas.find((x) => x.id === s.id && x.hp > 0) : null;
    if (m) { const p = proyectar(m); s.tx = p.x; s.ty = p.y; }
    const f = s.t / VUELO; s.x = s.ox + (s.tx - s.ox) * f; s.y = s.oy + (s.ty - s.oy) * f;
    if (s.t >= VUELO) {
      s.listo = true;
      e.eventos.push({ tipo: 'explota', j: s.j, x: s.tx, y: s.ty });
      for (let k = 0; k < 12; k += 1) e.chispas.push({ x: s.tx, y: s.ty, dx: ((k * 7) % 11) - 5, dy: ((k * 3) % 11) - 5, vida: 26, fuego: true });
      // Primero la onda (2 a lo que esté cerca), luego el golpe directo, que rompe hasta un grande:
      // sus pedazos quedan vivos para que el arma común los termine.
      for (const o of [...e.rocas]) {
        if (o === m || o.hp <= 0) continue;
        const p = proyectar(o); const dx = p.x - s.tx; const dy = p.y - s.ty;
        if (dx * dx + dy * dy < 70 * 70) danar(e, o, 2, s.j, true);
      }
      if (m) danar(e, m, 6, s.j, true);
    }
  }
  // Meteoros nuevos: más seguidos con el nivel, con más artilleros y durante la lluvia.
  const tripulacion = 0.6 + 0.4 * e.n;
  const cada = Math.max(8, Math.round((e.lluvia > 0 ? Math.max(14, 34 - e.nivel * 2) : Math.max(30, 130 - e.nivel * 10)) / tripulacion));
  if (!e.cierre && e.paso >= 90 && e.paso % cada === 0) lanzar(e); // e.cierre: la oleada ya no suelta meteoros
  // Se acercan: los que llegan de frente le pegan a la nave; los que van de lado pasan de largo.
  for (const m of e.rocas) {
    if (m.hp <= 0) continue;
    m.x += m.dx; m.y += m.dy; m.z += m.dz; if (m.golpe > 0) m.golpe -= 1;
    if (m.z > Z_LLEGA) continue;
    const p = proyectar(m); m.hp = 0;
    if (p.x > -20 && p.x < ANCHO + 20 && p.y > -20 && p.y < VISTA + 20) {
      e.casco -= TAM[m.tam].casco; e.golpe = 14; e.eventos.push({ tipo: 'impacto', x: p.x, y: p.y, tam: m.tam });
    } else e.eventos.push({ tipo: 'paso', x: p.x });
  }
  e.rocas = e.rocas.filter((m) => m.hp > 0);
  e.misiles = e.misiles.filter((s) => !s.listo);
  for (const r of e.rayos) r.vida -= 1;
  e.rayos = e.rayos.filter((r) => r.vida > 0);
  for (const s of e.chispas) { s.x += s.dx; s.y += s.dy; s.vida -= 1; }
  e.chispas = e.chispas.filter((s) => s.vida > 0);
  e.ultimo = e.eventos.length ? e.eventos[e.eventos.length - 1].tipo : null;
  e.paso += 1;
  if (e.casco <= 0 || e.paso >= PASOS_MAX) {
    e.casco = Math.max(0, e.casco); e.fin = true;
    e.resultado = `La nave aguantó hasta el nivel ${e.nivel}: ${e.puntos} puntos en equipo.`;
  }
}

export function resumen(e, nombres) {
  const quien = e.jug.map((p, j) => `${nombres[j] || `Jugador ${j + 1}`} ${p.rotas}`).join(' · ');
  return `La nave aguantó hasta el nivel ${e.nivel} con ${e.puntos} puntos en equipo. Meteoros rotos: ${quien}.`;
}

// Bot de práctica: cuida su zona de la pantalla y deja la tuya para ti. Solo te ayuda cuando algo en tu zona
// ya está cerca y va a pegarle a la nave. Reacciona tarde, mueve la mira con calma, falla un poco
// y usa los misiles para los grises, los gigantes y los grandes que ya están cerca.
const VEL_BOT = 22; // px que mueve su mira cada vez que decide (cada 6 pasos): unos 220 px por segundo
const vaAPegar = (q) => q.x > -10 && q.x < ANCHO + 10 && q.y > -10 && q.y < VISTA + 10;
export function bot(e, j) {
  const p = e.jug[j];
  if (!p.fuego) return FUEGO;
  if ((e.paso + j * 2) % 6) return 0;
  const mia = zonaDeJugador(e, j);
  const vistos = e.rocas.filter((m) => m.hp > 0 && m.z < (m.tam === 1 ? 0.5 : 0.85)).map((m) => ({ m, q: proyectar(m) }));
  // Primero lo de su zona; si no hay, lo que ya amenaza en otra zona (cerca y de frente).
  let lista = vistos.filter((x) => zonaDe(e, x.q.x) === mia && x.m.z < 0.8);
  if (!lista.length) lista = vistos.filter((x) => x.m.z < 0.32 && vaAPegar(x.q));
  if (!lista.length) { // nada que hacer: la mira descansa en el centro de su zona
    const cx = (ANCHO / e.n) * (mia + 0.5); return paso(p, cx, VISTA * 0.45);
  }
  lista.sort((a, b) => a.m.z - b.m.z || a.m.id - b.m.id);
  const { m, q } = lista[0];
  const cerca = Math.abs(q.x - p.mx) < q.rad + 20 && Math.abs(q.y - p.my) < q.rad + 20;
  if (p.misiles > 0 && cerca && (m.duro || m.tam === 4 || (m.tam === 3 && m.z < 0.45))) return MISIL;
  if (m.duro && p.misiles === 0) { const cx = (ANCHO / e.n) * (mia + 0.5); return paso(p, cx, VISTA * 0.45); } // sin misiles no gasta tiempo en el gris
  // Error humano: no apunta perfecto.
  const err = ((e.paso >> 3) + j * 5) % 9 - 4;
  return paso(p, q.x + err * 4, q.y + err * 3);
}
function paso(p, x, y) {
  const [mx, my] = p.meta;
  const nx = mx + Math.max(-VEL_BOT, Math.min(VEL_BOT, x - mx)); const ny = my + Math.max(-VEL_BOT, Math.min(VEL_BOT, y - my));
  return apuntar(nx / ANCHO, ny / ALTO);
}
