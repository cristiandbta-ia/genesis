// Ruta Neón · sonido: el motor de cada auto con sus cambios, viento, llantas, nitro, público y avisos. La música la lleva banda.js.
// El motor del salón llama a sonar(e, contexto) en cada paso de la partida; los menús, a sonarMenu en cada cuadro.
import { toca, cuentaAtras, reengancha, calla, frase, banda, salida, preparaTema } from './banda.js';
import { AJ, NIVEL } from './ajustes.js';
import { AUTOS, MAPAS } from '../datos.js';
import { lugarFinal, cuadros, alcanza } from '../sim.js';

const EQUIPOS = new WeakMap();
function equipo(ctx) {
  let E = EQUIPOS.get(ctx); if (E) return E;
  const G = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; }, F = (t, f, q) => { const n = ctx.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n; };
  const sal = G(1), comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.16; sal.connect(comp); comp.connect(salida(ctx));
  const n = ctx.sampleRate * 2, ruido = ctx.createBuffer(1, n, ctx.sampleRate), d = ruido.getChannelData(0); for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1;
  const osc = (tipo, f) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.start(); return o; }, lazo = () => { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(0, Math.random()); return s; };
  const mot = G(0), motF = F('lowpass', 700, 1.6), o1 = osc('sawtooth', 60), o2 = osc('sawtooth', 60.5), o3 = osc('square', 30), g3 = G(0.6), o4 = osc('triangle', 240), g4 = G(0); o1.connect(motF); o2.connect(motF); o3.connect(g3); g3.connect(motF); o4.connect(g4); g4.connect(mot); motF.connect(mot); mot.connect(sal);
  const viento = G(0), vF = F('bandpass', 500, 0.6); lazo().connect(vF); vF.connect(viento); viento.connect(sal); const chir = G(0), cF = F('bandpass', 1500, 5), c1 = osc('triangle', 820), c2 = osc('sawtooth', 847), cg = G(0.3); lazo().connect(cF); cF.connect(chir); c1.connect(cg); c2.connect(cg); cg.connect(chir); chir.connect(sal);
  const nitro = G(0), nF = F('bandpass', 1400, 0.8); lazo().connect(nF); nF.connect(nitro); nitro.connect(sal); const gente = G(0), gF = F('bandpass', 1000, 0.7), gF2 = F('peaking', 1900, 1); gF2.gain.value = 6; lazo().connect(gF); gF.connect(gF2); gF2.connect(gente); gente.connect(sal); const aire = G(0), aF = F('bandpass', 700, 1.4); lazo().connect(aF); aF.connect(aire); aire.connect(sal);
  E = { ctx, sal, ruido, mot, motF, o1, o2, o3, g3, o4, g4, viento, vF, chir, cF, c1, c2, nitro, nF, gente, gF, aire, aF, vigia: null, G, F, paso: 0, vol: -1 }; EQUIPOS.set(ctx, E); return E;
}
const a = (p, v, t, k = 0.05) => p.setTargetAtTime(v, t, k);
function tono(E, f0, f1, dura, v, tipo = 'square', en = 0) { const { ctx } = E, t = ctx.currentTime + en, o = ctx.createOscillator(), g = E.G(0), lp = E.F('lowpass', 4200, 0.7); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dura); o.connect(lp); lp.connect(g); g.connect(E.sal); o.start(t); o.stop(t + dura + 0.02); }
function soplo(E, f0, f1, dura, v, q = 1, en = 0) { const { ctx } = E, t = ctx.currentTime + en, s = ctx.createBufferSource(), b = E.F('bandpass', f0, q), g = E.G(0); s.buffer = E.ruido; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dura * 0.12); g.gain.exponentialRampToValueAtTime(0.0008, t + dura); s.connect(b); b.connect(g); g.connect(E.sal); s.start(t, Math.random()); s.stop(t + dura + 0.02); }
const golpe = (E, v, en = 0) => { tono(E, 150, 38, 0.32, v, 'sine', en); soplo(E, 900, 200, 0.2, v * 0.7, 0.7, en); };
function metal(E, f, dura, v, en = 0) { for (const [k, q] of [[1, 1], [2.01, 0.45], [2.76, 0.4], [5.4, 0.18]]) tono(E, f * k, f * k * 0.999, dura / Math.sqrt(k), v * q, 'sine', en); } // campana
const arp = (E, i, l, paso, v, d = 0.2) => frase(E.ctx, E.sal, l.map((n, k) => [i, n, k * paso, d, v])); // notas seguidas con un instrumento de la banda
const fanfarria = (E) => frase(E.ctx, E.sal, [[67, 0], [67, 0.13], [67, 0.26], [72, 0.39], [71, 0.78], [72, 0.91], [76, 1.04]].flatMap(([n, en], k) => [['trompeta', n + 5, en, k === 6 ? 1.3 : k === 3 ? 0.36 : 0.1, 0.23], ['trompeta', n + 9, en, k === 6 ? 1.3 : k === 3 ? 0.36 : 0.1, 0.17], ['taiko', null, en, 0, 0.3]]));
const pistola = (E, en) => { for (let k = 0; k < 6; k += 1) tono(E, 190 + k * 8, 150, 0.03, 0.1, 'sawtooth', en + k * 0.026); }; // pistola de llantas

const EFECTO = {
  cambio: (E) => arp(E, 'cristal', [88], 0, 0.34, 0.06), elegir: (E) => arp(E, 'cristal', [81, 88], 0.055, 0.42, 0.14), atras: (E) => arp(E, 'cristal', [81, 74], 0.055, 0.34, 0.1), no: (E) => { tono(E, 160, 120, 0.12, 0.12, 'square'); tono(E, 160, 120, 0.12, 0.12, 'square', 0.15); }, nada: () => {},
  pintura: (E) => { soplo(E, 5200, 3600, 0.26, 0.16, 0.8); arp(E, 'cristal', [84, 91], 0.07, 0.3, 0.12); }, motor: (E) => { tono(E, 60, 190, 0.5, 0.2, 'sawtooth'); tono(E, 90, 300, 0.4, 0.14, 'sawtooth', 0.3); soplo(E, 300, 1300, 0.7, 0.12); }, arranca: (E) => { EFECTO.motor(E); arp(E, 'super', [69, 76, 81], 0.07, 0.34, 0.3); }, cuenta: (E) => arp(E, 'marimba', [93], 0, 0.24, 0.05),
  compra: (E) => { fanfarria(E); golpe(E, 0.22); }, premio: (E) => { arp(E, 'marimba', [72, 76, 79, 84, 88], 0.07, 0.3, 0.2); soplo(E, 700, 3000, 0.5, 0.1); }, casco: (E) => { fanfarria(E); metal(E, 1046, 1.4, 0.06, 1.1); }, caja: (E) => { for (let k = 0; k < 6; k += 1) golpe(E, 0.08 + k * 0.02, k * 0.1); soplo(E, 300, 5200, 0.9, 0.12, 0.8, 0.12); frase(E.ctx, E.sal, [72, 76, 79, 84, 88, 91].map((n, k) => ['cristal', n, 0.95 + k * 0.05, 0.8, 0.34])); golpe(E, 0.24, 0.95); },
  sorteo: (E) => { for (let k = 0; k < 26; k += 1) tono(E, 900 + (k % 3) * 160, 860, 0.03, 0.05, 'square', k * 0.08 * (1 + k * 0.004)); for (const s of [46, 88, 130]) { golpe(E, 0.24, s / 60); frase(E.ctx, E.sal, [['trompeta', 72, s / 60, 0.3, 0.2], ['trompeta', 76, s / 60, 0.3, 0.16], ['trompeta', 79, s / 60, 0.3, 0.16]]); } },
  largada: (E) => { arp(E, 'super', [72, 76, 79, 84], 0.055, 0.42, 0.2); soplo(E, 400, 3200, 0.9, 0.24); golpe(E, 0.3); }, adelanto: (E) => soplo(E, 700, 2300, 0.2, 0.13), alras: (E) => { soplo(E, 900, 3200, 0.24, 0.18); arp(E, 'cristal', [88, 95], 0.05, 0.34, 0.1); }, turbo: (E) => { golpe(E, 0.4); soplo(E, 320, 3600, 1, 0.26); tono(E, 110, 420, 0.5, 0.07, 'sawtooth'); },
  punto: (E, e) => arp(E, 'cristal', [76 + e.pts * 4, 83 + e.pts * 4], 0.05, 0.5, 0.12), resorte: (E, e) => { soplo(E, 260, 2400 + e.resN * 700, 0.42 + e.resN * 0.12, 0.2 + e.resN * 0.05); arp(E, 'super', [69, 76, 81, 88].slice(0, 1 + e.resN), 0.045, 0.4, 0.16); golpe(E, 0.14 + e.resN * 0.08); }, embestida: (E) => { golpe(E, 0.55); soplo(E, 1800, 500, 0.35, 0.34, 0.7); metal(E, 196, 0.4, 0.08); tono(E, 220, 208, 0.4, 0.1, 'sawtooth'); tono(E, 277, 262, 0.4, 0.09, 'sawtooth'); },
  roce: (E) => { soplo(E, 3600, 1900, 0.16, 0.2, 2); tono(E, 190, 80, 0.12, 0.14, 'triangle'); }, choque: (E) => { golpe(E, 0.6); soplo(E, 5200, 1400, 0.6, 0.3, 0.6); soplo(E, 2600, 900, 0.3, 0.24, 2, 0.04); metal(E, 311, 0.5, 0.05, 0.02); },
  aviso_pits: (E) => arp(E, 'marimba', [84, 89, 84, 89], 0.11, 0.5, 0.1), pits: (E) => { arp(E, 'marimba', [77, 84], 0.09, 0.5, 0.1); soplo(E, 1600, 400, 0.5, 0.12); }, reparado: (E) => { pistola(E, 0.05); pistola(E, 0.3); arp(E, 'marimba', [77, 81, 84], 0.09, 0.46, 0.1); }, caja_: (E) => { pistola(E, 0); pistola(E, 0.2); }, seco: (E) => { for (let k = 0; k < 3; k += 1) { tono(E, 96 - k * 14, 44, 0.16, 0.2, 'sawtooth', k * 0.24); soplo(E, 700, 200, 0.14, 0.12, 0.8, k * 0.24); } arp(E, 'trompeta', [64, 60], 0.18, 0.24, 0.16); }, gastado: (E) => arp(E, 'cristal', [79, 74], 0.07, 0.26, 0.1), ultimo: (E) => arp(E, 'marimba', [81, 81, 81], 0.13, 0.5, 0.08),
  listo: (E) => { arp(E, 'super', [72, 76, 79, 84], 0.06, 0.4, 0.16); soplo(E, 400, 2600, 0.7, 0.2); golpe(E, 0.3); },
  vuelta: (E) => arp(E, 'trompeta', [76, 81], 0.12, 0.26, 0.14), ultima: (E) => arp(E, 'trompeta', [76, 76, 81, 85, 88], 0.1, 0.28, 0.12), meta: (E) => { fanfarria(E); golpe(E, 0.3); soplo(E, 900, 1500, 1.6, 0.16, 0.5); }, fin_carrera: (E) => arp(E, 'trompeta', [69, 65, 62, 57], 0.2, 0.34, 0.22), eliminado: (E) => arp(E, 'trompeta', [67, 66, 65, 64], 0.3, 0.4, 0.4),
  tabla: (E) => { soplo(E, 1500, 500, 0.3, 0.1); arp(E, 'marimba', [72, 79], 0.08, 0.4, 0.1); }, general: (E) => { soplo(E, 1500, 500, 0.3, 0.1); arp(E, 'marimba', [74, 81], 0.08, 0.4, 0.1); }, campeon: (E) => fanfarria(E), cierre: (E) => arp(E, 'marimba', [67, 71, 74, 79], 0.12, 0.44, 0.2),
};
// Voz de cada motor: [tono, cuánto cuerpo grave, cuánto silbido, brillo]
const VOZ = { colibri: [1.22, 0.35, 0.1, 1.1], neon: [1, 0.6, 0.06, 1], ocelote: [0.92, 0.75, 0.03, 0.95], jabali: [0.72, 1.2, 0, 0.9], mamut: [0.54, 1.6, 0, 0.8], quetzal: [1.34, 0.4, 0.24, 1.35] };
const CAMBIOS = [0, 6.5, 12, 17.5, 23, 29, 50];
function maquina(E, e) { // motor, viento, chirridos, nitro, rebufo y público según lo que pasa
  const t = E.ctx.currentTime, f = e.fase, ruta = f === 'carrera' || f === 'cuenta' || f === 'llegada', A = AUTOS[e.auto], [tn, gr, si, br] = VOZ[A.id], v = e.vel, danza = f === 'fiesta' && e.faseT > 34 && e.faseT < 212; let m = 0; while (m < 5 && v > CAMBIOS[m + 1]) m += 1; const g = CAMBIOS[m], u = Math.min(1.1, (v - g) / (CAMBIOS[m + 1] - g)), acel = f === 'cuenta' ? 0.25 + 0.5 * Math.max(0, Math.sin(e.faseT * 0.11)) ** 3 : danza ? 0.85 + 0.12 * Math.sin(e.faseT * 0.3) : (0.42 + 0.58 * u) * (e.freno ? 0.82 : 1), hz = (34 + 74 * acel + m * 3) * tn * (e.turboT > 0 ? 1.12 : e.resT > 0 ? 1.08 : 1);
  a(E.o1.frequency, hz, t, 0.04); a(E.o2.frequency, hz * 1.008, t, 0.04); a(E.o3.frequency, hz / 2, t, 0.04); a(E.g3.gain, gr, t); a(E.o4.frequency, hz * 4.02, t, 0.04); a(E.g4.gain, si * acel, t); a(E.motF.frequency, (260 + 900 * acel + (e.turboT > 0 ? 900 : 0)) * br, t); a(E.mot.gain, f === 'carrera' && e.gas <= 0 && !e.pit ? (e.paso % 26 < 11 ? 0.055 : 0.012) : ruta && e.pit !== 2 ? 0.05 : danza ? 0.06 : ruta ? 0.024 : 0, t, 0.08);
  a(E.viento.gain, ruta ? Math.min(0.07, (v / 45) ** 2 * 0.12) + (e.suelo === 2 && v > 4 ? 0.12 : 0) : 0, t, 0.1); a(E.vF.frequency, e.suelo === 2 ? 260 : 420 + v * 16, t, 0.1); const patina = f === 'carrera' && e.pit === 0 && e.suelo === 0 && Math.abs(e.lat) > A.giro * 0.62 && v > A.vmax * 0.6; a(E.chir.gain, danza ? 0.08 : patina ? 0.04 : e.freno && !e.sigue && f === 'carrera' && v > A.vmax * 0.9 ? 0.02 : 0, t, 0.05); a(E.c1.frequency, danza ? 700 + 90 * Math.sin(e.faseT * 0.13) : 820, t);
  a(E.nitro.gain, e.turboT > 0 && f === 'carrera' ? 0.11 : 0, t, 0.08); a(E.nF.frequency, 900 + (e.turboT || 0) * 9, t, 0.1); a(E.aire.gain, f === 'carrera' && e.rebufo > 10 && e.pit === 0 ? 0.03 + 0.03 * Math.min(1, e.pts / A.rebufo + e.carga) : 0, t, 0.12); a(E.aF.frequency, 500 + 520 * (e.pts + e.carga), t, 0.1);
  const fiesta = f === 'fiesta'; a(E.gente.gain, fiesta ? 0.12 + 0.04 * Math.sin(e.faseT * 0.05) : f === 'llegada' ? (e.posFinal <= 3 ? 0.1 : 0.05) : ruta && e.dist % 20000 < 1700 && e.dist > 0 ? 0.05 : 0, t, 0.3); a(E.gF.frequency, 950 + 160 * Math.sin((e.faseT || 0) * 0.021), t, 0.2);
}
const callar = (E) => { const t = E.ctx.currentTime; for (const n of [E.mot, E.viento, E.chir, E.nitro, E.gente, E.aire]) a(n.gain, 0, t, 0.1); };
const efecto = (E, n, e) => { if (AJ.efectos && EFECTO[n]) EFECTO[n](E, e); };
function volumen(E) { const v = NIVEL[AJ.efectos]; if (v !== E.vol) { E.vol = v; a(E.sal.gain, v, E.ctx.currentTime, 0.05); } }

// Qué suena en cada momento de la partida
function musicaDe(e) {
  const f = e.fase, id = MAPAS[e.mapa].id, alto = e.pos <= 3 || e.vuelta === 5; if (f === 'listo') return null; if (f === 'sorteo') return ['menu', { vol: 0.5, solo: 'C' }]; if (f === 'previa') return [id, { vol: 0.72, solo: 'C', corte: 2600 }]; if (f === 'cuenta') return [id, { vol: 0.9 }];
  if (f === 'carrera') return [id, { vol: 0.9, energia: alto ? 2 : 1, final: e.vuelta === 5, corte: e.pit === 1 || e.pit === 2 ? 520 : e.choqueT > 0 ? 900 : 18000 }]; if (f === 'llegada') return [id, { vol: 0.8, energia: 2, final: e.vuelta === 5 }];
  if (f === 'resultado' || f === 'general') return [id, { vol: 0.62, solo: 'C' }]; if (f === 'fiesta') return ['fiesta', { vol: 0.95, energia: 2 }]; return lugarFinal(e) <= 3 ? ['fiesta', { vol: 0.8 }] : ['menu', { vol: 0.6, solo: 'C' }];
}
export function sonar(e, ctx) {
  if (!ctx) return; const E = equipo(ctx), f = e.fase; E.paso += 1; volumen(E); if (e.fin) { calla(ctx, 2); callar(E); return; }
  if (f === 'cuenta' && e.cuentaT >= 178 && E.contada !== e.paso - e.faseT) { E.contada = e.paso - e.faseT; cuentaAtras(ctx, MAPAS[e.mapa].id, e.cuentaT / 60); } if (e.ultimo === 'salida' || (e.ultimo === 'largada' && e.carreraT < 2)) reengancha(ctx);
  const m = musicaDe(e); if (m) toca(ctx, m[0], { ...m[1], vol: (m[1].vol || 1) * NIVEL[AJ.musica] }); if (f === 'sorteo' && e.faseT === 2) for (const k of e.mapas) preparaTema(banda(ctx), MAPAS[k].id); if (f === 'general' && e.ronda === 2) preparaTema(banda(ctx), 'fiesta');
  if (E.paso % 3 === 0) maquina(E, e); if (e.ultimo) efecto(E, e.ultimo === 'caja' ? 'caja_' : e.ultimo === 'cuenta' || e.ultimo === 'salida' || e.ultimo === 'elegir' ? 'nada' : e.ultimo, e);
  const lleno = f === 'carrera' && !e.pit ? Math.ceil(cuadros(e) - 1e-6) : -1; if (lleno > 0 && lleno === E.lleno - 1) efecto(E, lleno === 1 && !alcanza(e) ? 'ultimo' : 'gastado', e); E.lleno = lleno; // se vació un cuadro del tanque
  if (f === 'fiesta') { const q = e.faseT + 20, c = e.faseT > 200 ? 20 : 34; if (q % c === 18) { golpe(E, 0.2); soplo(E, 5200, 2600, 0.5, 0.06, 0.6, 0.05); } if (e.faseT === 240) { golpe(E, 0.4); metal(E, 523, 1.6, 0.09); metal(E, 784, 1.6, 0.07, 0.05); metal(E, 1046, 1.8, 0.06, 0.1); } }
  if ((f === 'resultado' || f === 'general') && e.faseT < 34 && e.faseT % 4 === 0) tono(E, 1200 + e.faseT * 14, 1300 + e.faseT * 14, 0.03, 0.018); if (f === 'general' && e.salen.length && e.faseT >= 74 && e.faseT < 99 && e.faseT % 5 === 4) { golpe(E, 0.22); tono(E, 120, 70, 0.2, 0.1, 'sawtooth'); } if (e.pit === 2 && e.paso % 14 === 0) tono(E, 200 + e.gas * 2.4, 180 + e.gas * 2.4, 0.09, 0.05, 'sine');
  clearTimeout(E.vigia); E.vigia = setTimeout(() => { callar(E); calla(ctx, 0.6); }, 320); // si la partida se detiene, se calla
}
// Menús: tema según la pantalla y los sonidos pedidos por los botones
export function sonarMenu(ctx, tema, pedidos) {
  if (!ctx) return; const E = equipo(ctx); volumen(E); if (tema) toca(ctx, tema === 'cobro' ? 'menu' : tema, { vol: (tema === 'cobro' ? 0.6 : 0.8) * NIVEL[AJ.musica], solo: tema === 'cobro' ? 'B' : null }); else calla(ctx, 0.5); for (const n of pedidos) efecto(E, n, {}); if (!E.listos) { E.listos = true; for (const t of ['garaje', 'menu']) preparaTema(banda(ctx), t); }
  clearTimeout(E.vigia); E.vigia = setTimeout(() => calla(ctx, 0.6), 400); callar(E); E.menu = ctx;
}
export function callarMenu() { /* el vigía la apaga sola al dejar de dibujar el menú */ }
