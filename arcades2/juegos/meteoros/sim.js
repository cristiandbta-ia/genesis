// Meteoros · versión 2. La nave dispara sola; tú la mueves de carril y decides cuándo usar la bomba.
// Oleadas: 18 s de calma y 7 s de lluvia de meteoros. Cada oleada es más difícil y trae meteoros nuevos.
// Poderes: la bomba se guarda (hasta 3) y se usa con el botón; el triple disparo y la reparación
// se activan al tomarlos y aparecen justo cuando sirven: al empezar la lluvia y después de perder un escudo.
import { azar } from '../motor.js';
export const ID = 'meteoros', VERSION = 2, ACCIONES = [-1, 1, 2];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 60 * 20;
export const CARRILES = 6, NAVE_Y = 560, PISO_Y = 620;
export const CALMA = 18 * 60, LLUVIA = 7 * 60, OLEADA = CALMA + LLUVIA, MAX_BOMBAS = 3, TRIPLE_PASOS = 6 * 60;
export const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);
const VALOR = [0, 1, 3, 5];

export const NOVEDAD = {
  2: 'Meteoros que zigzaguean entre carriles',
  3: 'Los grandes se parten en dos al romperse',
  4: 'Cometas rápidos: muévete a tiempo',
};

export function crear(semilla) {
  const r = azar(semilla);
  return {
    r, paso: 0, carril: 2, x: xCarril(2), escudos: 3, puntos: 0, balas: [], rocas: [], bonos: [],
    triple: 0, bombas: 1, flash: 0, mejorBomba: 0, oleada: 1, lluvia: false, bombaEn: 200 + Math.floor(r() * 700),
    aviso: 'oleada', avisoPaso: 0, fin: false, ultimo: null,
  };
}

const roca = (e, c, hp, extra = {}) => e.rocas.push({ c, y: -30, hp, max: hp, vel: 1.4 + e.oleada * 0.25 + (hp === 1 ? 0.5 : 0), golpe: 0, t: 0, ...extra });

function aparecer(e) {
  const r = e.r; const c = Math.floor(r() * CARRILES); const t = r();
  const hp = t < 0.55 ? 1 : t < 0.85 ? 2 : 3;
  const u = r();
  if (e.oleada >= 4 && u < 0.12) { roca(e, c, 1, { cometa: true, vel: 4.2 + e.oleada * 0.2 }); return; }
  if (e.oleada >= 2 && u < 0.3) { roca(e, c, hp, { zig: r() < 0.5 ? -1 : 1, giro: 50 + Math.floor(r() * 30) }); return; }
  roca(e, c, hp, { parte: e.oleada >= 3 && hp === 3 });
}

function explotar(e, r) {
  e.puntos += VALOR[r.max]; e.ultimo = 'boom';
  if (r.parte) for (const d of [-1, 1]) { const c = r.c + d; if (c >= 0 && c < CARRILES) e.rocas.push({ c, y: r.y, hp: 1, max: 1, vel: r.vel + 0.6, golpe: 0, t: 0 }); }
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (a === -1 || a === 1) e.carril = Math.max(0, Math.min(CARRILES - 1, e.carril + a));
  e.x += Math.max(-14, Math.min(14, xCarril(e.carril) - e.x));

  // Bomba guardada: limpia todo lo que hay en pantalla.
  if (a === 2 && e.bombas > 0) {
    e.bombas -= 1; e.flash = 24; e.ultimo = 'bomba'; e.aviso = 'bomba'; e.avisoPaso = e.paso;
    let rotas = 0;
    for (const r of e.rocas) if (r.hp > 0 && r.y > -20) { r.hp = 0; e.puntos += VALOR[r.max]; rotas += 1; }
    e.mejorBomba = Math.max(e.mejorBomba, rotas);
  }
  if (e.flash > 0) e.flash -= 1;

  // Oleadas: calma y luego lluvia. La lluvia trae triple disparo al empezar.
  const oleada = 1 + Math.floor(e.paso / OLEADA);
  if (oleada !== e.oleada) { e.oleada = oleada; e.puntos += 10 * (oleada - 1); e.aviso = 'oleada'; e.avisoPaso = e.paso; e.bombaEn = e.paso + 200 + Math.floor(e.r() * 700); }
  const lluvia = e.paso % OLEADA >= CALMA;
  if (lluvia && !e.lluvia) { e.aviso = 'lluvia'; e.avisoPaso = e.paso; e.bonos.push({ c: e.carril, y: -20, tipo: 'triple' }); }
  e.lluvia = lluvia;
  if (e.paso === e.bombaEn) e.bonos.push({ c: Math.floor(e.r() * CARRILES), y: -20, tipo: 'bomba' });

  if (e.paso % 10 === 0) {
    const carriles = e.triple > 0 ? [e.carril - 1, e.carril, e.carril + 1] : [e.carril];
    for (const c of carriles) if (c >= 0 && c < CARRILES) e.balas.push({ c, y: NAVE_Y - 24 });
  }
  if (e.triple > 0) e.triple -= 1;

  const base = Math.max(18, 58 - (e.oleada - 1) * 5);
  const cada = lluvia ? Math.max(8, Math.floor(base / 3)) : base;
  if (e.paso % cada === 0) aparecer(e);

  for (const b of e.balas) b.y -= 10;
  for (const r of e.rocas) {
    r.y += r.vel; r.t += 1; if (r.golpe > 0) r.golpe -= 1;
    if (r.zig && r.t % r.giro === 0) { let c = r.c + r.zig; if (c < 0 || c >= CARRILES) { r.zig = -r.zig; c = r.c + r.zig; } r.c = c; }
  }
  for (const b of e.balas) {
    for (const r of e.rocas) {
      if (r.hp > 0 && r.c === b.c && Math.abs(r.y - b.y) < 12 + r.max * 5) {
        b.gastada = true; r.hp -= 1; r.golpe = 6;
        if (r.hp === 0) explotar(e, r);
        break;
      }
    }
  }
  let perdio = false;
  for (const r of e.rocas) {
    if (r.hp <= 0) continue;
    if (r.c === e.carril && r.y >= NAVE_Y - 26 && r.y <= NAVE_Y + 18) { r.hp = 0; e.escudos -= 1; e.ultimo = 'choque'; perdio = true; }
    else if (r.y > PISO_Y) { r.hp = 0; e.escudos -= 1; e.ultimo = 'piso'; perdio = true; }
  }
  // Reparación en el momento justo: tras perder un escudo, a veces baja una llave.
  if (perdio && e.escudos > 0 && e.escudos < 3 && e.r() < 0.5) e.bonos.push({ c: Math.floor(e.r() * CARRILES), y: -20, tipo: 'reparar' });
  for (const b of e.bonos) {
    b.y += 2.4;
    if (b.c === e.carril && b.y >= NAVE_Y - 26 && b.y <= NAVE_Y + 18) {
      b.tomado = true; e.ultimo = b.tipo; e.aviso = b.tipo; e.avisoPaso = e.paso;
      if (b.tipo === 'triple') e.triple = TRIPLE_PASOS;
      else if (b.tipo === 'reparar') e.escudos = Math.min(3, e.escudos + 1);
      else e.bombas = Math.min(MAX_BOMBAS, e.bombas + 1);
    }
  }
  e.balas = e.balas.filter((b) => !b.gastada && b.y > -20);
  e.rocas = e.rocas.filter((r) => r.hp > 0);
  e.bonos = e.bonos.filter((b) => !b.tomado && b.y < ALTO + 20);
  e.paso += 1;
  if (e.escudos <= 0 || e.paso >= PASOS_MAX) e.fin = true;
}
