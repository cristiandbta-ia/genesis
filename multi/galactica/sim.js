// Galactica · en equipo. Cada jugador pilotea su propia nave en el mismo espacio y entre todos rompen los meteoros.
// Las naves disparan solas; tú te mueves entre 6 carriles y activas tu escudo. Si dos o más naves están en el mismo
// carril, unen sus disparos en un rayo de equipo que pega doble. Los meteoros grandes aguantan muchos golpes:
// conviene juntarse. Abajo va la Galactica, la nave nodriza: cada meteoro que pasa le quita casco. Si una nave se queda sin casco queda averiada; un compañero que se pone en su carril un
// momento la repara. Cada 25 s llega una lluvia de meteoros. La partida acaba cuando la Galactica se queda sin casco
// o todas las naves están averiadas.
// Determinista: sin Math.random ni seno ni coseno; todo sale de la semilla.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, CARRILES = 6, NAVE_Y = 548, PISO_Y = 600, PASOS_MAX = 60 * 60 * 20;
export const CADENCIA = 14, CASCO = 3, REPARA = 90, ESCUDO = 120, CARGA_ESCUDO = 420, LLUVIA_CADA = 1500, LLUVIA = 360;
export const ACCIONES = [1, 2, 4];
export const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);
export const controles = () => [
  { etiqueta: 'ESCUDO', accion: 4, aria: 'Activar tu escudo', fila: 1, ancho: 2 },
  { etiqueta: '◀', accion: 1, aria: 'Mover tu nave a la izquierda', fila: 2 },
  { etiqueta: '▶', accion: 2, aria: 'Mover tu nave a la derecha', fila: 2 },
];

// En línea (comun/prediccion.js): qué se suaviza al dibujar y qué se muestra desde la partida oficial. En la copia que va
// adelante (e.previa = tu número + 1) no se sabe aún si otra nave esquivó o usó su escudo: ese golpe espera (e.duda).
export const enLinea = {
  suaves: (e, yo) => e.naves.filter((_, j) => j !== yo).map((v) => [v, 'x']),
  oficiales: (previa, oficial) => [[previa, 'base', oficial.base]],
};
const ajena = (e, j) => Boolean(e.previa) && j !== e.previa - 1;

export function crear(semilla, n) {
  const naves = Array.from({ length: n }, (_, j) => ({
    c: n === 1 ? 2 : Math.min(CARRILES - 1, Math.round(((j + 0.5) * CARRILES) / n - 0.5)), x: 0, casco: CASCO, escudo: 0, carga: 0, arma: (j * 5) % CADENCIA,
    averiada: false, reparando: 0, rotas: 0, golpe: 0,
  }));
  naves.forEach((v) => { v.x = xCarril(v.c); });
  return { r: azar(semilla), n, paso: 0, base: 6 + 2 * n, baseMax: 6 + 2 * n, naves, balas: [], rocas: [], chispas: [], puntos: 0, nivel: 1, lluvia: 0, fin: false, eventos: [], ultimo: null };
}

function nuevaRoca(e, grande) {
  const t = e.r();
  const hp = grande ? 6 + e.n * 2 + Math.floor(e.nivel / 2) : t < 0.55 ? 1 : t < 0.85 ? 2 : 3;
  const vel = (grande ? 0.9 : 1.3) + e.nivel * 0.15 + (hp === 1 ? 0.4 : 0) + (e.lluvia > 0 ? 0.5 : 0);
  e.rocas.push({ c: Math.floor(e.r() * CARRILES), y: -30, hp, max: hp, vel, golpe: 0, grande: Boolean(grande) });
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.eventos = []; e.ultimo = null;
  e.nivel = 1 + Math.floor(e.paso / 1200);
  // Lluvia de meteoros cada 25 s.
  if (e.paso > 0 && e.paso % LLUVIA_CADA === 0) { e.lluvia = LLUVIA; e.eventos.push({ tipo: 'lluvia' }); }
  if (e.lluvia > 0) e.lluvia -= 1;
  for (let j = 0; j < e.n; j += 1) {
    const v = e.naves[j]; const a = acciones[j];
    if (v.averiada) continue;
    if (a === 1 || a === 2) v.c = Math.max(0, Math.min(CARRILES - 1, v.c + (a === 1 ? -1 : 1)));
    else if (a === 4 && v.carga === 0) { v.escudo = ESCUDO; v.carga = CARGA_ESCUDO; e.eventos.push({ tipo: 'escudo', j }); }
  }
  // Disparo automático; en un carril con varias naves sale un rayo de equipo que pega doble.
  const porCarril = Array(CARRILES).fill(0); e.naves.forEach((v) => { if (!v.averiada) porCarril[v.c] += 1; });
  e.naves.forEach((v, j) => {
    v.x += Math.max(-14, Math.min(14, xCarril(v.c) - v.x));
    if (v.escudo > 0) v.escudo -= 1; if (v.carga > 0) v.carga -= 1; if (v.golpe > 0) v.golpe -= 1;
    if (v.averiada) return;
    if (v.arma > 0) { v.arma -= 1; return; }
    v.arma = CADENCIA;
    const equipo = porCarril[v.c] >= 2;
    e.balas.push({ c: v.c, y: NAVE_Y - 30, j, dano: equipo ? 2 : 1, equipo });
  });
  // Reparar: quedarte en el carril de una nave averiada la arregla.
  e.naves.forEach((v, j) => {
    if (!v.averiada) return;
    const ayuda = e.naves.some((o, k) => k !== j && !o.averiada && o.c === v.c);
    v.reparando = ayuda ? v.reparando + 1 : Math.max(0, v.reparando - 2);
    if (v.reparando >= REPARA) {
      v.averiada = false; v.casco = 2; v.reparando = 0; v.escudo = 90; e.eventos.push({ tipo: 'reparada', j });
      e.naves.forEach((o, k) => { if (k !== j && !o.averiada && o.c === v.c) o.reparos = (o.reparos || 0) + 1; });
    }
  });
  // Meteoros: más seguidos con el nivel, muchos más durante la lluvia, y de vez en cuando uno grande.
  const flota = 0.55 + 0.45 * e.n; // más naves, más meteoros
  const cada = Math.max(6, Math.round((e.lluvia > 0 ? Math.max(9, 20 - e.nivel) : Math.max(16, 62 - e.nivel * 5)) / flota));
  if (e.paso % cada === 0) nuevaRoca(e, false);
  if (e.paso > 300 && e.paso % 900 === 450) nuevaRoca(e, true);
  for (const b of e.balas) b.y -= 11;
  for (const r of e.rocas) { r.y += r.vel; if (r.golpe > 0) r.golpe -= 1; }
  for (const b of e.balas) for (const r of e.rocas) {
    if (r.hp > 0 && !b.gastada && r.c === b.c && Math.abs(r.y - b.y) < 14 + Math.min(r.max, 6) * 4) {
      b.gastada = true; r.hp -= b.dano; r.golpe = 6;
      if (r.hp <= 0) {
        const pts = r.grande ? 25 : r.max * 2 - 1; e.puntos += pts; e.naves[b.j].rotas += 1;
        e.eventos.push({ tipo: r.grande ? 'grande' : 'boom', j: b.j, c: r.c, equipo: b.equipo });
        for (let k = 0; k < (r.grande ? 14 : 6); k += 1) e.chispas.push({ x: xCarril(r.c), y: r.y, dx: (k % 7) - 3, dy: Math.floor(k / 2) % 5 - 3, vida: 24 });
      }
    }
  }
  // Choques: cada roca que llega a la altura de las naves pega a las que estén en su carril.
  for (const r of e.rocas) {
    if (r.hp <= 0 || r.y < NAVE_Y - 26) continue;
    const aqui = r.y <= NAVE_Y + 20 ? e.naves.filter((v) => !v.averiada && v.c === r.c && Math.abs(v.x - xCarril(r.c)) < 30) : [];
    if (e.previa && aqui.length && aqui.every((v) => ajena(e, e.naves.indexOf(v)))) { e.duda = true; r.duda = true; continue; }
    if (!aqui.length) {
      if (r.y < PISO_Y) continue;
      if (r.duda) { r.hp = 0; continue; }
      r.hp = 0; e.base -= r.grande ? 3 : 1; e.eventos.push({ tipo: 'nodriza', c: r.c }); continue;
    }
    r.hp = 0;
    for (const v of aqui) {
      const j = e.naves.indexOf(v);
      if (ajena(e, j)) { e.duda = true; continue; }
      if (v.escudo > 0) { e.puntos += 1; e.eventos.push({ tipo: 'bloqueo', j }); continue; }
      v.casco -= r.grande ? 2 : 1; v.golpe = 20; e.eventos.push({ tipo: 'golpe', j });
      if (v.casco <= 0) { v.casco = 0; v.averiada = true; v.reparando = 0; e.eventos.push({ tipo: 'averiada', j }); }
    }
  }
  e.balas = e.balas.filter((b) => !b.gastada && b.y > -20);
  e.rocas = e.rocas.filter((r) => r.hp > 0);
  for (const s of e.chispas) { s.x += s.dx; s.y += s.dy; s.vida -= 1; }
  e.chispas = e.chispas.filter((s) => s.vida > 0);
  e.ultimo = e.eventos.length ? e.eventos[e.eventos.length - 1].tipo : null;
  e.paso += 1;
  if (e.base <= 0 || e.naves.every((v) => v.averiada) || e.paso >= PASOS_MAX) {
    e.base = Math.max(0, e.base);
    e.fin = true;
    e.resultado = `La flota aguantó hasta el nivel ${e.nivel}: ${e.puntos} puntos en equipo.`;
  }
}

export function resumen(e, nombres, yo) {
  const quien = e.naves.map((v, j) => `${nombres[j] || `Jugador ${j + 1}`} ${v.rotas}`).join(' · ');
  return `La flota aguantó hasta el nivel ${e.nivel} con ${e.puntos} puntos en equipo. Meteoros rotos: ${quien}.`;
}

// Bot de práctica: se va al carril del meteoro más bajo (o a reparar a quien lo necesite) y usa el escudo a tiempo.
export function bot(e, j) {
  const v = e.naves[j]; if (v.averiada || e.paso % 8) return 0;
  const rota = e.naves.find((o, k) => k !== j && o.averiada);
  const peligro = e.rocas.some((r) => r.c === v.c && r.y > NAVE_Y - 90 && r.hp > 1);
  if (peligro && v.carga === 0) return 4;
  let meta = rota ? rota.c : -1;
  const casa = Math.min(CARRILES - 1, Math.floor(((j + 0.5) * CARRILES) / e.n));
  if (meta < 0) {
    // Cada bot cuida su zona, pero todos van a ayudar con los meteoros grandes.
    const grande = e.rocas.find((x) => x.grande && x.y < NAVE_Y - 120);
    const r = grande || e.rocas.filter((x) => x.y < NAVE_Y - 120).sort((a, b) => Math.abs(a.c - casa) - Math.abs(b.c - casa) || b.y - a.y)[0];
    meta = r ? r.c : casa;
  }
  if (peligro) meta = v.c > 0 ? v.c - 1 : v.c + 1;
  return meta < v.c ? 1 : meta > v.c ? 2 : 0;
}
