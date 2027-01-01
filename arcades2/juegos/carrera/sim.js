// Carrera · versión 3. Conduces por 5 carriles: atrapas fichas, esquivas obstáculos y tomas poderes.
// Novedades de la v3: los escudos se acumulan (hasta 3) y cada cosa aparece a un ritmo variable, no siempre al mismo instante.
// No se corta por tiempo: cada 20 s sube el nivel, va más rápido y aparece una mecánica nueva.
// Simulación determinista (la usan el navegador y el servidor): sin Math.random, sin seno ni coseno.
import { azar } from '../motor.js';
export const ID = 'carrera', VERSION = 3, ACCIONES = [-1, 1];
export const ANCHO = 360, ALTO = 640, CARRILES = 5, PASOS_POR_SEGUNDO = 60;
export const NIVEL_PASOS = 20 * 60;            // un nivel cada 20 s
export const PASOS_MAX = 60 * 60 * 20;         // tope de seguridad: 20 minutos (la meta final)
export const LINEA_Y = 580, PODER_PASOS = 8 * 60, MAX_ESCUDOS = 3;
export const OBSTACULOS = ['cono', 'auto', 'camion'];
export const PODERES = ['escudo', 'iman', 'doble', 'vida'];

// Qué trae cada nivel (lo muestra el aviso al subir de nivel).
export const NOVEDAD = {
  2: 'Llegan los poderes: escudo, imán y puntos dobles',
  3: 'Autos que cambian de carril: mira la flecha',
  4: 'Camiones que ocupan dos carriles',
  5: 'Aceite en la pista: invierte tus controles 2 s',
  6: 'Filas de fichas y todo más rápido',
  8: 'Obstáculos de dos en dos',
};

export function crear(semilla) {
  return {
    r: azar(semilla), paso: 0, carril: 2, vidas: 3, puntos: 0, objs: [], fin: false, ultimo: null,
    nivel: 1, escudo: 0, prox: 0, ultC: -1, repC: 0, iman: 0, doble: 0, aceite: 0, fichas: 0, aviso: 'nivel', avisoPaso: 0, meta: false,
  };
}

export const velocidad = (e) => Math.min(10.5, 2.4 + (e.nivel - 1) * 0.55 + ((e.paso % NIVEL_PASOS) / NIVEL_PASOS) * 0.4);

function aparecer(e) {
  const n = e.nivel; const r = e.r;
  let c = Math.floor(r() * CARRILES);
  // Que un carril no se repita más de dos veces seguidas.
  if (c === e.ultC && e.repC >= 2) c = (c + 1 + Math.floor(r() * (CARRILES - 1))) % CARRILES;
  e.repC = c === e.ultC ? e.repC + 1 : 1; e.ultC = c;
  const t = r();
  if (n >= 2 && t < 0.07) {
    let p = PODERES[Math.floor(r() * 3)];
    if (e.vidas < 3 && r() < 0.3) p = 'vida';
    e.objs.push({ c, y: -20, tipo: p }); return;
  }
  if (n >= 6 && t < 0.13) { for (let k = 0; k < 4; k += 1) e.objs.push({ c, y: -20 - k * 46, tipo: 'ficha' }); return; }
  if (t < 0.58 - Math.min(0.22, (n - 1) * 0.02)) { e.objs.push({ c, y: -20, tipo: 'ficha' }); return; }
  // Desde el nivel 8, a veces salen dos obstáculos juntos (siempre queda un hueco).
  if (n >= 8 && r() < Math.min(0.45, (n - 7) * 0.06)) { const d = 1 + Math.floor(r() * (CARRILES - 1)); e.objs.push({ c: (c + d) % CARRILES, y: -20, tipo: 'cono' }); }
  const u = r();
  if (n >= 5 && u < 0.12) { e.objs.push({ c, y: -20, tipo: 'aceite' }); return; }
  if (n >= 4 && u < 0.32 && c < CARRILES - 1) { e.objs.push({ c, y: -40, tipo: 'camion' }); return; }
  if (n >= 3 && u < 0.55) {
    let d = r() < 0.5 ? -1 : 1; if (c + d < 0 || c + d >= CARRILES) d = -d;
    e.objs.push({ c, y: -20, tipo: 'auto', hacia: c + d, cambio: 180 + Math.floor(r() * 120) }); return;
  }
  e.objs.push({ c, y: -20, tipo: 'cono' });
}

const ocupa = (o, c) => o.c === c || (o.tipo === 'camion' && o.c + 1 === c);

export function avanzar(e, dir) {
  if (e.fin) return;
  e.ultimo = null;
  if (dir === -1 || dir === 1) {
    const d = e.aceite > 0 ? -dir : dir;
    e.carril = Math.max(0, Math.min(CARRILES - 1, e.carril + d));
  }
  // Subir de nivel: más velocidad, más tráfico y una mecánica nueva.
  const nivel = 1 + Math.floor(e.paso / NIVEL_PASOS);
  if (nivel !== e.nivel) { e.nivel = nivel; e.puntos += 10 * (nivel - 1); e.ultimo = 'nivel'; e.aviso = 'nivel'; e.avisoPaso = e.paso; }

  const vel = velocidad(e);
  const cada = Math.max(12, 44 - (e.nivel - 1) * 4);
  // Ritmo variable: cada aparición llega entre 0.6 y 1.4 veces el intervalo del nivel.
  if (e.paso >= e.prox) { aparecer(e); e.prox = e.paso + Math.max(8, Math.floor(cada * (0.6 + e.r() * 0.8) + 0.5)); }

  for (const o of e.objs) {
    o.y += vel * (OBSTACULOS.includes(o.tipo) ? 1.12 : 1);
    if (o.tipo === 'auto' && o.cambio > 0 && o.y >= o.cambio) { o.c = o.hacia; o.cambio = 0; }
  }
  if (e.iman > 0) e.iman -= 1;
  if (e.doble > 0) e.doble -= 1;
  if (e.aceite > 0) e.aceite -= 1;

  for (const o of e.objs) {
    if (o.tomado || o.y < LINEA_Y - 22 || o.y > LINEA_Y + 22) continue;
    const aqui = ocupa(o, e.carril);
    const conIman = o.tipo === 'ficha' && e.iman > 0 && Math.abs(o.c - e.carril) <= 1;
    if (!aqui && !conIman) continue;
    o.tomado = true;
    if (o.tipo === 'ficha') { e.puntos += e.doble > 0 ? 2 : 1; e.fichas += 1; e.ultimo = 'ficha'; }
    else if (o.tipo === 'escudo') { e.escudo = Math.min(MAX_ESCUDOS, e.escudo + 1); e.ultimo = o.tipo; }
    else if (o.tipo === 'iman') { e.iman = PODER_PASOS; e.ultimo = o.tipo; }
    else if (o.tipo === 'doble') { e.doble = PODER_PASOS; e.ultimo = o.tipo; }
    else if (o.tipo === 'vida') { e.vidas = Math.min(3, e.vidas + 1); e.ultimo = o.tipo; }
    else if (o.tipo === 'aceite') { e.aceite = 120; e.ultimo = 'aceite'; }
    else if (e.escudo > 0) { e.escudo -= 1; e.ultimo = 'salvado'; }
    else { e.vidas -= 1; e.ultimo = 'choque'; }
    if (e.ultimo !== 'ficha') { e.aviso = e.ultimo; e.avisoPaso = e.paso; }
  }
  e.objs = e.objs.filter((o) => !o.tomado && o.y < ALTO + 60);
  e.paso += 1;
  if (e.vidas <= 0) e.fin = true;
  if (e.paso >= PASOS_MAX) { e.fin = true; e.meta = true; }
}
