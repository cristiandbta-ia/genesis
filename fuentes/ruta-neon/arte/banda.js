// Persever Z · la banda: toca los temas de musica.js con los instrumentos de sintes.js. Programa las notas un cuarto de segundo antes, así no se corta aunque el dibujo se retrase.
// La música sigue la carrera: arranca justo en el «¡YA!», se apaga por dentro en pits, suma capas si vas adelante y en la última vuelta sube de tono y corre más.
import * as B from './almacen.js';
import { TEMAS, compas, pasoSeg, instrumentosDe } from '../musica.js';
import { muestraCercana } from '../sintes.js';

// [ganancia, grupo: 0 batería, 1 bajo, 2 acordes y arpegios, 3 melodía]. Las ganancias igualan la sonoridad de cada instrumento.
const MEZCLA = { bombo: [0.54, 0], bomboD: [0.5, 0], caja: [1.34, 0], cajaG: [1.36, 0], palma: [1.2, 0], hat: [0.56, 0], hatA: [0.5, 0], plato: [0.29, 0], timbal: [1, 0], conga: [0.76, 0], guiro: [0.56, 0], maraca: [0.43, 0], taiko: [0.5, 0], tacon: [0.73, 0], bajo: [0.56, 1], acido: [0.65, 1], gordo: [0.41, 1], slap: [0.82, 1], guit: [0.36, 2], guitM: [1.47, 2], charango: [1.07, 2], arpa: [1, 2], rhodes: [0.44, 2], piano: [0.57, 2], marimba: [0.82, 2], cristal: [0.27, 2], acordeon: [0.54, 2], super: [0.61, 2], cuerdas: [0.79, 2], coro: [0.95, 2], lead: [0.76, 3], trompeta: [0.95, 3], violin: [0.74, 3], quena: [0.57, 3], zampona: [0.58, 3], flauta: [0.44, 3] };
const NIVEL_BASE = 0.36; // deja aire antes del compresor
const BANDAS = new WeakMap(), SALIDAS = new WeakMap();
// Salida común de música y efectos: un limitador para que juntos nunca saturen el parlante.
export function salida(ctx) { let s = SALIDAS.get(ctx); if (s) return s; s = ctx.createDynamicsCompressor(); s.threshold.value = -5; s.knee.value = 3; s.ratio.value = 20; s.attack.value = 0.001; s.release.value = 0.09; const v = ctx.createGain(); v.gain.value = 0.72; s.connect(v); v.connect(ctx.destination); SALIDAS.set(ctx, s); return s; }
export function banda(ctx) {
  let X = BANDAS.get(ctx); if (X) return X; const G = (v, a) => { const n = ctx.createGain(); n.gain.value = v; if (a) n.connect(a); return n; }, sr = ctx.sampleRate;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -13; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18; const vol = G(0, comp); comp.connect(G(0.62, salida(ctx))); /* el compresor sube solo unos 6 dB: se devuelven a la salida */ const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = 0.8; const hp = ctx.createBiquadFilter(), br = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 46; hp.Q.value = 0.7; br.type = 'highshelf'; br.frequency.value = 4200; br.gain.value = 3.5; lp.connect(hp); hp.connect(br); br.connect(vol);
  // sala: un segundo de ruido que se apaga; eco de corchea con puntillo para la melodía
  const n = Math.floor(sr * 1.15), ir = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c += 1) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i += 1) { const u = i / n; y += ((Math.random() * 2 - 1) - y) * (0.7 - 0.55 * u); d[i] = y * (1 - u) ** 2.6 * 0.5; } } const sala = ctx.createConvolver(); sala.buffer = ir; const vuelve = G(0.5, lp); sala.connect(vuelve);
  const eco = ctx.createDelay(1), re = G(0.32), ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 2600; eco.connect(ef); ef.connect(re); re.connect(eco); ef.connect(G(0.34, lp));
  X = { ctx, sr, G, vol, lp, sala, eco, buf: new Map(), tema: null, canal: null, n: 0, p: 0, t: 0, notas: [], energia: 1, final: false, corre: 1, sube: 0, solo: null, pedidos: new Set() }; BANDAS.set(ctx, X); return X;
}
const clave = (X, i, m) => `S|${i}|${m === null ? 0 : muestraCercana(i, m)}|${X.sr}`;
function pedir(X, lista, urgente) { B.pedir(lista.map(([i, m]) => ({ k: clave(X, i, m), t: 'son', n: i, m: m === null ? 0 : muestraCercana(i, m), sr: X.sr })), urgente); }
export function preparaTema(X, id, urgente = false) { if (X.pedidos.has(id)) return; X.pedidos.add(id); pedir(X, instrumentosDe(TEMAS[id]), urgente); }
function muestra(X, i, m) { const k = clave(X, i, m); let b = X.buf.get(k); if (b) return b; const s = B.listo(k); if (!s) { pedir(X, [[i, m]], true); return null; } b = { a: X.ctx.createBuffer(1, s.d.length, X.sr), base: m === null ? 0 : muestraCercana(i, m) }; b.a.getChannelData(0).set(s.d); X.buf.set(k, b); return b; }
function canalNuevo(X, fuerza) { // un canal por tema: al cambiar, el viejo se apaga entero
  const { ctx, G } = X, sal = G(fuerza, X.lp), g = [G(1, sal), G(1, sal), G(1, sal), G(1, sal)]; g[0].connect(G(0.07, X.sala)); g[2].connect(G(0.2, X.sala)); g[3].connect(G(0.24, X.sala)); g[3].connect(G(0.3, X.eco)); const lados = new Map(); return { sal, g, lado: (k, x) => { if (!x || !ctx.createStereoPanner) return g[k]; const c = `${k}|${x}`; let q = lados.get(c); if (!q) { q = ctx.createStereoPanner(); q.pan.value = x; q.connect(g[k]); lados.set(c, q); } return q; } };
}
function suena(X, i, m, t, dura, v, x, canal) {
  const b = muestra(X, i, m), z = MEZCLA[i]; if (!b) return; const { ctx } = X, s = ctx.createBufferSource(), a = ctx.createGain(), r = m === null ? 1 : 2 ** ((m - b.base) / 12), g = v * z[0]; s.buffer = b.a; s.playbackRate.value = r; s.connect(a); a.connect(canal.lado(z[1], x)); s.start(t); a.gain.setValueAtTime(g, t); const fin = b.a.duration / r; if (dura && dura < fin && m !== null) { a.gain.setValueAtTime(g, t + dura); a.gain.setTargetAtTime(0, t + dura, 0.028); s.stop(t + dura + 0.2); }
  if (i === 'bombo' || i === 'bomboD') { const d = canal.g[2].gain; d.setTargetAtTime(0.64, t, 0.004); d.setTargetAtTime(1, t + 0.05, 0.07); }
}
function empieza(X, id, en, solo = null) { const { ctx } = X, ya = ctx.currentTime; if (X.canal) { const c = X.canal; c.sal.gain.setTargetAtTime(0, Math.max(ya, en - 0.06), 0.05); setTimeout(() => { try { c.sal.disconnect(); } catch (_) { /* ya estaba suelto */ } }, Math.max(0, en - ya) * 1000 + 700); } X.canal = canalNuevo(X, NIVEL_BASE * (TEMAS[id].g || 1)); X.tema = id; X.solo = solo; X.n = 0; X.p = 0; X.t = en; X.notas = []; X.final = false; X.corre = 1; X.sube = 0; preparaTema(X, id, true); const T = TEMAS[id]; X.eco.delayTime.value = Math.min(0.9, pasoSeg(T) * 3); }
const conSolo = (T, s) => (s && T.S[s] ? { ...T, orden: s } : T);
function avanza(X) {
  const { ctx } = X, ya = ctx.currentTime, T = conSolo(TEMAS[X.tema], X.solo), P = T.pasos || 16; if (X.t < ya - 0.12) X.t = ya + 0.05;
  while (X.t < ya + 0.24) {
    if (X.p === 0) { const f = X.pide; if (f !== undefined) { X.final = f; X.corre = f ? 1.06 : 1; X.sube = f ? 1 : 0; X.pide = undefined; } X.notas = compas(T, X.n, X.energia, X.sube); } const seg = pasoSeg(T, X.corre), sw = T.sw && X.p % 2 ? T.sw * seg : 0;
    for (const q of X.notas) if (q.p >= X.p && q.p < X.p + 1) suena(X, q.i, q.m, X.t + (q.p - X.p) * seg + sw, q.l * seg * 0.96, q.v, q.x, X.canal); X.p += 1; X.t += seg; if (X.p >= P) { X.p = 0; X.n += 1; }
  }
}
// Se llama en cada paso o cuadro. o: { vol 0-1, corte (Hz), energia, final, solo (una sola sección, para esperas) }
export function toca(ctx, id, { vol = 1, corte = 18000, energia = 1, final = false, solo = null } = {}) {
  const X = banda(ctx), ya = ctx.currentTime; if (X.tema !== id || (X.solo !== solo && ya > (X.espera || 0))) empieza(X, id, ya + 0.07, solo); X.energia = energia; if (final !== X.final) X.pide = final; if (X.volV !== vol) { X.volV = vol; X.vol.gain.setTargetAtTime(vol, ya, 0.12); } if (X.corteV !== corte) { X.lp.frequency.setTargetAtTime(corte, ya, corte > (X.corteV || 0) ? 0.1 : 0.05); X.corteV = corte; } avanza(X); X.vista = ya;
}
// La cuenta: golpes de tambor en 3, 2, 1, un barrido que sube y el tema que entra exacto con el «¡YA!»
export function cuentaAtras(ctx, id, seg) { const X = banda(ctx), ya = ctx.currentTime, T = TEMAS[id]; empieza(X, id, ya + seg, null); X.espera = ya + seg; const c = X.canal; for (let k = 0; k < Math.round(seg); k += 1) { const t = ya + k * (seg / Math.round(seg)); suena(X, 'taiko', null, t, 0, 0.9, 0, c); suena(X, 'gordo', T.raiz - 24 + (T.raiz > 55 ? 0 : 12), t, 0.8, 0.5, 0, c); } for (let k = 0; k < 12; k += 1) suena(X, 'caja', null, ya + seg - (12 - k) * 0.083, 0, 0.12 + k * 0.045, 0, c); suena(X, 'plato', null, ya + seg, 0, 0.8, 0, c); }
export const reengancha = (ctx) => { const X = banda(ctx), ya = ctx.currentTime; if (X.n === 0 && X.p < 3 && X.t - ya < 0.3 && X.t >= ya - 0.05) return; if (X.n === 0 && X.t > ya + 0.3) empieza(X, X.tema, ya + 0.03); }; // si la partida se atrasó o adelantó, el tema entra de todos modos con el «¡YA!»
export function calla(ctx, seg = 0.4) { const X = BANDAS.get(ctx); if (!X || !X.tema) return; X.vol.gain.setTargetAtTime(0, ctx.currentTime, seg / 3); X.volV = 0; X.tema = null; if (X.canal) { const c = X.canal; X.canal = null; setTimeout(() => { try { c.sal.disconnect(); } catch (_) { /* ya */ } }, seg * 1000 + 600); } }
// Notas sueltas con los mismos instrumentos, para los avisos: [[instrumento, nota, cuándo (s), dura (s), fuerza]]
export function frase(ctx, sal, l) { const X = banda(ctx), t = ctx.currentTime + 0.005; for (const [i, m, en, d, v] of l) { const b = muestra(X, i, m); if (!b) continue; const s = ctx.createBufferSource(), a = ctx.createGain(), r = m === null ? 1 : 2 ** ((m - b.base) / 12); s.buffer = b.a; s.playbackRate.value = r; s.connect(a); a.connect(sal); s.start(t + en); a.gain.setValueAtTime(v * MEZCLA[i][0], t + en); if (d && m !== null) { a.gain.setTargetAtTime(0, t + en + d, 0.04); s.stop(t + en + d + 0.3); } } }
export { TEMAS };
