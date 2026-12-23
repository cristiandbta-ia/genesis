// Ruta Neón · sonido: motor con cambios, viento, chirrido de llantas, nitro, público y efectos, todo hecho con osciladores y ruido (sin archivos).
// La música es el motor de audio de los videos (musica.js). El motor del salón llama a sonar(e, contexto) en cada paso de la partida.
import { tocar, apagar, destello, VARIANTE_DE_MAPA } from '../musica.js';
import { AUTOS } from '../datos.js';

const EQUIPOS = new WeakMap();
function equipo(ctx) {
  let E = EQUIPOS.get(ctx); if (E) return E;
  const G = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; }, F = (t, f, q) => { const n = ctx.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n; };
  const sal = G(1.3), comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.16; sal.connect(comp); comp.connect(ctx.destination);
  const n = ctx.sampleRate * 2, ruido = ctx.createBuffer(1, n, ctx.sampleRate), d = ruido.getChannelData(0); for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1;
  const osc = (tipo, f) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.start(); return o; }, lazo = () => { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(0, Math.random()); return s; };
  const mot = G(0), motF = F('lowpass', 700, 1.6), o1 = osc('sawtooth', 60), o2 = osc('sawtooth', 60.5), o3 = osc('square', 30), g3 = G(0.6); o1.connect(motF); o2.connect(motF); o3.connect(g3); g3.connect(motF); motF.connect(mot); mot.connect(sal);
  const viento = G(0), vF = F('bandpass', 500, 0.6); lazo().connect(vF); vF.connect(viento); viento.connect(sal); const chir = G(0), cF = F('bandpass', 1500, 5), c1 = osc('triangle', 820), c2 = osc('sawtooth', 847), cg = G(0.3); lazo().connect(cF); cF.connect(chir); c1.connect(cg); c2.connect(cg); cg.connect(chir); chir.connect(sal);
  const nitro = G(0), nF = F('bandpass', 1400, 0.8); lazo().connect(nF); nF.connect(nitro); nitro.connect(sal); const gente = G(0), gF = F('bandpass', 1000, 0.7), gF2 = F('peaking', 1900, 1); gF2.gain.value = 6; lazo().connect(gF); gF.connect(gF2); gF2.connect(gente); gente.connect(sal);
  E = { ctx, sal, ruido, mot, motF, o1, o2, o3, viento, vF, chir, cF, c1, c2, nitro, nF, gente, gF, vigia: null, G, F, marcha: 0, paso: 0 }; EQUIPOS.set(ctx, E); return E;
}
const a = (p, v, t, k = 0.05) => p.setTargetAtTime(v, t, k);
function tono(E, f0, f1, dura, v, tipo = 'square', en = 0) { const { ctx } = E, t = ctx.currentTime + en, o = ctx.createOscillator(), g = E.G(0), lp = E.F('lowpass', 4200, 0.7); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dura); o.connect(g); g.connect(lp); lp.connect(E.sal); o.start(t); o.stop(t + dura + 0.02); }
function soplo(E, f0, f1, dura, v, q = 1, en = 0) { const { ctx } = E, t = ctx.currentTime + en, s = ctx.createBufferSource(), b = E.F('bandpass', f0, q), g = E.G(0); s.buffer = E.ruido; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dura * 0.12); g.gain.exponentialRampToValueAtTime(0.0008, t + dura); s.connect(b); b.connect(g); g.connect(E.sal); s.start(t, Math.random()); s.stop(t + dura + 0.02); }
const golpe = (E, v, en = 0) => { tono(E, 150, 38, 0.32, v, 'sine', en); soplo(E, 900, 200, 0.2, v * 0.7, 0.7, en); };
function metal(E, f, dura, v, en = 0) { for (const [k, q] of [[1, 1], [2.01, 0.45], [2.76, 0.4], [5.4, 0.18]]) tono(E, f * k, f * k * 0.999, dura / Math.sqrt(k), v * q, 'sine', en); } // campana
const NOTA = (n) => 440 * 2 ** ((n - 69) / 12), arpegio = (E, l, paso, v, tipo = 'square', dura = 0.16) => l.forEach((n, k) => tono(E, NOTA(n), NOTA(n), dura, v, tipo, k * paso));
function fanfarria(E) { [[67, 0], [67, 0.14], [67, 0.28], [72, 0.42], [71, 0.84], [72, 0.98], [76, 1.12]].forEach(([n, en], k) => { for (const c of [0, 4, 7]) for (const s of [-1, 1]) tono(E, NOTA(n + c) * (1 + s * 0.003), NOTA(n + c), k === 6 ? 1.5 : k === 3 ? 0.42 : 0.16, 0.034, 'sawtooth', en); golpe(E, 0.2, en); }); }

const EFECTO = {
  cambio: (E) => tono(E, 620, 860, 0.06, 0.07), elegir: (E) => arpegio(E, [76, 83], 0.07, 0.07), atras: (E) => tono(E, 520, 320, 0.1, 0.06), pintura: (E) => { soplo(E, 5200, 3600, 0.22, 0.12, 0.8); tono(E, 980, 1240, 0.08, 0.03); },
  cuenta: (E) => tono(E, 440, 440, 0.17, 0.12), salida: (E) => { tono(E, 880, 880, 0.55, 0.13); soplo(E, 500, 1800, 0.6, 0.12); }, largada: (E) => { arpegio(E, [72, 76, 79, 84], 0.06, 0.08); soplo(E, 400, 3200, 0.9, 0.24); golpe(E, 0.3); },
  adelanto: (E) => soplo(E, 700, 2300, 0.2, 0.13), alras: (E) => { soplo(E, 900, 3200, 0.24, 0.18); arpegio(E, [84, 91], 0.05, 0.045); }, rebufo: (E) => soplo(E, 260, 900, 0.5, 0.1), turbo: (E) => { golpe(E, 0.4); soplo(E, 320, 3600, 1, 0.26); tono(E, 110, 420, 0.5, 0.07, 'sawtooth'); },
  roce: (E) => { soplo(E, 3600, 1900, 0.16, 0.2, 2); tono(E, 190, 80, 0.12, 0.14, 'triangle'); }, choque: (E) => { golpe(E, 0.6); soplo(E, 5200, 1400, 0.6, 0.3, 0.6); soplo(E, 2600, 900, 0.3, 0.24, 2, 0.04); metal(E, 311, 0.5, 0.05, 0.02); },
  aviso_pits: (E) => arpegio(E, [79, 84, 79, 84], 0.11, 0.07), pits: (E) => arpegio(E, [72, 79], 0.09, 0.07), reparado: (E) => { for (let k = 0; k < 9; k += 1) tono(E, 170 + (k % 3) * 26, 120, 0.035, 0.12, 'sawtooth', 0.1 + k * 0.045 + (k > 4 ? 0.14 : 0)); arpegio(E, [76, 81, 88], 0.08, 0.06); }, listo: (E) => { arpegio(E, [72, 76, 79, 84], 0.07, 0.07); soplo(E, 400, 1900, 0.5, 0.14); },
  vuelta: (E) => arpegio(E, [76, 79, 84], 0.09, 0.075), ultima: (E) => arpegio(E, [76, 76, 79, 84, 88], 0.1, 0.09), meta: (E) => { arpegio(E, [72, 76, 79, 84, 79, 84, 88], 0.1, 0.09); golpe(E, 0.3); }, fin_carrera: (E) => arpegio(E, [67, 63, 60, 55], 0.17, 0.08, 'triangle', 0.3),
  tabla: (E) => { soplo(E, 1500, 500, 0.3, 0.1); arpegio(E, [72, 79], 0.08, 0.05); }, general: (E) => { soplo(E, 1500, 500, 0.3, 0.1); arpegio(E, [74, 81], 0.08, 0.05); }, campeon: (E) => fanfarria(E), cierre: (E) => arpegio(E, [67, 71, 74, 79], 0.13, 0.07, 'triangle', 0.4),
};
const CAMBIOS = [0, 6.5, 12, 17.5, 23, 29, 50];
function maquina(E, e) { // motor, viento, chirridos, nitro y público según lo que pasa
  const t = E.ctx.currentTime, f = e.fase, ruta = f === 'carrera' || f === 'cuenta' || f === 'llegada', A = AUTOS[e.auto], v = e.vel, danza = f === 'fiesta' && e.faseT > 34 && e.faseT < 212; let m = 0; while (m < 5 && v > CAMBIOS[m + 1]) m += 1; const g = CAMBIOS[m], u = Math.min(1.1, (v - g) / (CAMBIOS[m + 1] - g)), acel = f === 'cuenta' ? 0.25 + 0.5 * Math.max(0, Math.sin(e.faseT * 0.11)) ** 3 : danza ? 0.85 + 0.12 * Math.sin(e.faseT * 0.3) : 0.42 + 0.58 * u, hz = (34 + 74 * acel + m * 3) * (A.id === 'pesado' ? 0.82 : A.id === 'ligero' ? 1.16 : 1) * (e.turboT > 0 ? 1.12 : 1);
  a(E.o1.frequency, hz, t, 0.04); a(E.o2.frequency, hz * 1.008, t, 0.04); a(E.o3.frequency, hz / 2, t, 0.04); a(E.motF.frequency, 260 + 900 * acel + (e.turboT > 0 ? 900 : 0), t); a(E.mot.gain, ruta && e.pit !== 2 ? 0.056 : danza ? 0.07 : ruta ? 0.026 : 0, t, 0.08);
  a(E.viento.gain, ruta ? Math.min(0.07, (v / 45) ** 2 * 0.12) + (e.suelo === 2 && v > 4 ? 0.12 : 0) : 0, t, 0.1); a(E.vF.frequency, e.suelo === 2 ? 260 : 420 + v * 16, t, 0.1); const patina = f === 'carrera' && e.pit === 0 && e.suelo === 0 && Math.abs(e.lat) > A.giro * 0.62 && v > A.vmax * 0.6; a(E.chir.gain, danza ? 0.085 : patina ? 0.04 : 0, t, 0.05); a(E.c1.frequency, danza ? 700 + 90 * Math.sin(e.faseT * 0.13) : 820, t);
  a(E.nitro.gain, e.turboT > 0 && f === 'carrera' ? 0.11 : 0, t, 0.08); a(E.nF.frequency, 900 + (e.turboT || 0) * 9, t, 0.1); const fiesta = f === 'fiesta' || f === 'cierre'; a(E.gente.gain, fiesta ? 0.12 + 0.04 * Math.sin(e.faseT * 0.05) : f === 'llegada' ? (e.posFinal <= 3 ? 0.1 : 0.05) : ruta && e.dist % 20000 < 1700 && e.dist > 0 ? 0.05 : 0, t, 0.3); a(E.gF.frequency, 950 + 160 * Math.sin((e.faseT || 0) * 0.021), t, 0.2);
}
const callar = (E) => { const t = E.ctx.currentTime; for (const n of [E.mot, E.viento, E.chir, E.nitro, E.gente]) a(n.gain, 0, t, 0.1); };

export function sonar(e, ctx) {
  if (!ctx) return; const E = equipo(ctx), f = e.fase, v = f === 'fiesta' ? 'vice_v' : VARIANTE_DE_MAPA[f === 'menu' || f === 'ayuda' || f === 'pista' ? (f === 'pista' ? e.foco : 0) : e.mapa] || 'vice'; E.paso += 1;
  if (e.fin) { apagar(ctx, 2.5); callar(E); return; }
  tocar(ctx, v, { menu: 0.75, ayuda: 0.55, pista: 0.75, auto: 0.75, previa: 0.8, cuenta: 0.55, llegada: 0.9, resultado: 0.7, general: 0.7, fiesta: 1, cierre: 0.8 }[f] || (e.pit === 2 ? 0.45 : 0.64));
  if (E.paso % 3 === 0) maquina(E, e); if (e.ultimo && EFECTO[e.ultimo]) { EFECTO[e.ultimo](E); if (e.ultimo === 'adelanto' || e.ultimo === 'alras') destello(ctx, v, e.racha % 4); }
  if (f === 'fiesta') { const q = e.faseT + 20, c = e.faseT > 200 ? 20 : 34; if (q % c === 18) { golpe(E, 0.22); soplo(E, 5200, 2600, 0.5, 0.07, 0.6, 0.05); } if (e.faseT === 240) { golpe(E, 0.4); metal(E, 523, 1.6, 0.09); metal(E, 784, 1.6, 0.07, 0.05); metal(E, 1046, 1.8, 0.06, 0.1); } }
  if ((f === 'resultado' || f === 'general') && e.faseT < 40 && e.faseT % 4 === 0) tono(E, 1200 + e.faseT * 14, 1300 + e.faseT * 14, 0.03, 0.018); if (e.pit === 2 && e.paso % 14 === 0) tono(E, 240 + Math.random() * 60, 160, 0.09, 0.03, 'sine');
  clearTimeout(E.vigia); E.vigia = setTimeout(() => callar(E), 260); // si la partida se detiene, se calla
}
