// Genesis · motor de música. Viene del motor de sonido de Aldea Shinobi (v12): todo sintetizado en el teléfono,
// sin archivos. Koto (cuerda pulsada Karplus-Strong), shakuhachi (tono + soplo), taiko, shime, hyoshigi,
// campana y rin por modos resonantes; sala de madera, valle y eco de ida y vuelta; compresor y limitador.
// Los juegos de ritmo le piden: un pulso del acompañamiento, la nota de un acierto, una nota larga y efectos.
// Todo sale afinado sobre la progresión del momento (Re · La · Si menor · Sol), así cualquier acierto suena bien.

const SRB = 48000, TAU = 2 * Math.PI, R = Math.random, rr = (a, b) => a + R() * (b - a);
const S = (s) => Math.floor(s * SRB);
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Progresión de 4 acordes (uno por compás): notas MIDI de cada acorde, de grave a agudo.
export const ACORDES = [
  { raiz: 50, tonos: [62, 66, 69, 74, 78] },   // Re
  { raiz: 45, tonos: [61, 64, 69, 73, 76] },   // La
  { raiz: 47, tonos: [62, 66, 71, 74, 78] },   // Si menor
  { raiz: 43, tonos: [62, 67, 71, 74, 79] },   // Sol
];
export const acordeDe = (pulso) => ACORDES[Math.floor(Math.max(0, pulso) / 4) % ACORDES.length];

// ---------- banco de muestras (se genera una sola vez) ----------
function mkBuf(ch, n) {
  try { return new AudioBuffer({ numberOfChannels: ch, length: n, sampleRate: SRB }); }
  catch (_) { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; return new C(1, 1, SRB).createBuffer(ch, n, SRB); }
}
function aBuf(d) { const b = mkBuf(1, d.length); b.getChannelData(0).set(d); return b; }
function norm(d, pk) { let m = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > m) m = a; } if (m > 0) { const k = pk / m; for (let i = 0; i < d.length; i++) d[i] *= k; } return d; }
function bq(x, type, f, q) {
  const w = TAU * f / SRB, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q); let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const xi = x[i], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y; }
  return x;
}
// Modos resonantes (campanas, maderas, parches); gl = caída de afinación del parche.
function modos(d, lista, gl) {
  const n = d.length;
  for (const [f0, a0, t60, beat] of lista) {
    const partes = beat ? [[f0 - beat / 2, a0 * 0.55], [f0 + beat / 2, a0 * 0.45]] : [[f0, a0]];
    for (const [f, a] of partes) {
      if (f >= SRB * 0.45) continue; const k = Math.exp(-6.9 / (t60 * SRB)); let amp = a;
      if (gl) { let ph = R() * TAU; for (let i = 0; i < n; i++) { const ff = f * (1 + gl.k * Math.exp(-i / (gl.tau * SRB))); ph += TAU * ff / SRB; d[i] += amp * Math.sin(ph); amp *= k; if (amp < 1e-6) break; } }
      else { const w = TAU * f / SRB, c2 = 2 * Math.cos(w), ph = R() * TAU; let s0 = Math.sin(ph), s1 = Math.sin(ph + w); for (let i = 0; i < n; i++) { d[i] += amp * s0; const s2 = c2 * s1 - s0; s0 = s1; s1 = s2; amp *= k; if (amp < 1e-6) break; } }
    }
  }
  return d;
}
function rafaga(d, st, len, amp, filtros, pw) {
  const n = Math.min(len, d.length - st); if (n <= 0) return; const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = R() * 2 - 1;
  if (filtros) filtros.forEach(([ty, f, q]) => bq(x, ty, f, q)); norm(x, 1); for (let i = 0; i < n; i++) d[st + i] += amp * x[i] * Math.pow(1 - i / n, pw || 2);
}
function taikoArr(f0, len, dec, glk, clickF) {
  const d = new Float32Array(S(len));
  modos(d, [[f0, 1, dec], [f0 * 1.59, 0.42, dec * 0.45], [f0 * 2.14, 0.3, dec * 0.32], [f0 * 2.3, 0.22, dec * 0.26], [f0 * 2.65, 0.15, dec * 0.21], [f0 * 2.92, 0.1, dec * 0.18]], { k: glk, tau: 0.045 });
  rafaga(d, 0, S(0.009), 0.55, [['lp', clickF || 2500, 0.7]], 2); rafaga(d, 0, S(0.025), 0.2, [['bp', 900, 1]], 2); return d;
}
// Koto: cuerda pulsada (Karplus-Strong), afinada exacta con la velocidad de reproducción.
function ksNota(f) {
  const T60 = Math.max(0.9, Math.min(2.6, 2.1 * Math.sqrt(300 / f))), N = Math.max(2, Math.floor(SRB / f - 0.5)), n = S(T60 + 0.25), d = new Float32Array(n), line = new Float32Array(N);
  let lp = 0; for (let i = 0; i < N; i++) { lp += 0.72 * ((R() * 2 - 1) - lp); line[i] = lp; }
  const P = Math.max(1, Math.floor(N * 0.18)), ex = Float32Array.from(line); for (let i = 0; i < N; i++) line[i] = ex[i] - 0.8 * ex[(i + P) % N];
  let m = 0; for (let i = 0; i < N; i++) m += line[i]; m /= N; for (let i = 0; i < N; i++) line[i] -= m;
  const rho = Math.pow(0.001, 1 / (f * T60)); let p = 0;
  for (let i = 0; i < n; i++) { const nx = p + 1 === N ? 0 : p + 1, o = line[p]; d[i] = o; line[p] = rho * 0.5 * (o + line[nx]); p = nx; }
  norm(d, 0.8); rafaga(d, 0, S(0.003), 0.22, [['hp', 3000, 0.7]], 1); const fa = S(0.08); for (let i = 0; i < fa; i++) d[n - 1 - i] *= i / fa;
  return { buf: aBuf(d), rate: f / (SRB / (N + 0.5)) };
}
function ruidoBuf(tipo) {
  const n = S(2.5), b = mkBuf(1, n), d = b.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0, s = 0;
  for (let i = 0; i < n; i++) { const w = R() * 2 - 1; let v = w; if (tipo === 'p') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; v = b0 + b1 + b2 + w * 0.1848; } d[i] = v; s += v * v; }
  const k = 0.25 / Math.sqrt(s / n); for (let i = 0; i < n; i++) d[i] *= k; return b;
}
let BANK = null; const KOTO = new Map();
function banco() {
  if (BANK) return BANK;
  BANK = { NW: ruidoBuf('w'), NP: ruidoBuf('p') };
  let d = new Float32Array(S(0.3)); modos(d, [[1180, 1, 0.09], [2640, 0.6, 0.06], [4100, 0.35, 0.045], [5900, 0.2, 0.03]]); rafaga(d, 0, S(0.002), 0.8, [['hp', 2000, 0.7]], 1); BANK.hyoshigi = aBuf(norm(d, 0.9));
  d = new Float32Array(S(0.35)); modos(d, [[820, 1, 0.13], [2130, 0.35, 0.07], [3600, 0.14, 0.04]]); rafaga(d, 0, S(0.002), 0.5, [['hp', 1500, 0.7]], 1); BANK.moku = aBuf(norm(d, 0.9));
  BANK.taiko = aBuf(norm(taikoArr(61, 1.8, 1.4, 0.2), 0.9)); BANK.taiko2 = aBuf(norm(taikoArr(67, 1.6, 1.2, 0.22), 0.9));
  const sh = taikoArr(290, 0.45, 0.25, 0.08, 5000); rafaga(sh, 0, S(0.006), 0.5, [['bp', 3000, 1]], 2); BANK.shime = aBuf(norm(sh, 0.9));
  const f = 659.26; d = new Float32Array(S(3)); modos(d, [[f, 1, 3.4, 1.3], [f * 2.71, 0.5, 2.2, 2.2], [f * 5.12, 0.28, 1.2, 3.1], [f * 8.18, 0.14, 0.7, 4]]); rafaga(d, 0, S(0.004), 0.25, [['lp', 3500, 0.7]], 3); BANK.rin = aBuf(norm(d, 0.85));
  const c = 1318.5; d = new Float32Array(S(1.2)); modos(d, [[c, 1, 0.9, 2], [c * 2.76, 0.42, 0.5, 3], [c * 5.4, 0.2, 0.3], [c * 8.93, 0.08, 0.15]]); rafaga(d, 0, S(0.0015), 0.2, [['hp', 5000, 0.7]], 1); BANK.campana = aBuf(norm(d, 0.85));
  return BANK;
}
function kotoBuf(f) { const k = Math.round(f * 100); let x = KOTO.get(k); if (!x) { x = ksNota(f); KOTO.set(k, x); } return x; }

// ---------- mezcla y voces ----------
// Una mezcla por contexto de audio (la máquina y las salas crean el suyo con el primer toque).
const MEZCLAS = new WeakMap();
export function musica(ctx) {
  if (!ctx) return null;
  let M = MEZCLAS.get(ctx); if (M) return M;
  banco();
  const G = (v) => { const n = ctx.createGain(); n.gain.value = v == null ? 1 : v; return n; };
  const F = (type, f, q, gain) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q != null) n.Q.value = q; if (gain != null) n.gain.value = gain; return n; };
  function impulso(sec, pre, t60, k0, k1) {
    const sr = ctx.sampleRate, n = Math.floor(sr * sec), b = ctx.createBuffer(1, n, sr), dec = 6.9 / t60, p0 = Math.floor(pre * sr), d = b.getChannelData(0); let lp = 0;
    for (let i = p0; i < n; i++) { const t = (i - p0) / sr, k = k0 + (k1 - k0) * Math.min(1, t / t60); lp += k * ((R() * 2 - 1) - lp); d[i] = lp * Math.exp(-t * dec) * Math.min(1, t / 0.003); }
    return b;
  }
  const mix = G(1.35), hp = F('highpass', 28, 0.7), comp = ctx.createDynamicsCompressor(), lim = ctx.createDynamicsCompressor(), fin = G(0.9);
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 2.5; comp.attack.value = 0.004; comp.release.value = 0.25;
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
  mix.connect(hp); hp.connect(comp); comp.connect(lim); lim.connect(fin); fin.connect(ctx.destination);
  const musBus = G(0.55); { const lpM = F('lowpass', 6000, 0.6); musBus.connect(lpM); lpM.connect(mix); }   // acompañamiento
  const jugBus = G(0.95); jugBus.connect(mix);                                                            // lo que tocan los jugadores
  const rS = ctx.createConvolver(); rS.buffer = impulso(0.8, 0.008, 0.65, 0.55, 0.12); const sendS = G(1), rSo = G(0.32); sendS.connect(rS); rS.connect(rSo); rSo.connect(mix);   // sala de madera
  const rL = ctx.createConvolver(); rL.buffer = impulso(2.4, 0.03, 2.1, 0.5, 0.1); const sendL = G(1), rLo = G(0.4); sendL.connect(rL); rL.connect(rLo); rLo.connect(mix);      // valle
  function salida(node, o) {
    let n = node;
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); n.connect(p); n = p; }
    n.connect(o.bus || jugBus);
    if (o.rs) { const s = G(o.rs); n.connect(s); s.connect(sendS); }
    if (o.rl) { const s = G(o.rl); n.connect(s); s.connect(sendL); }
    return n;
  }
  function smp(nombre, t, o) {
    const s = ctx.createBufferSource(); s.buffer = BANK[nombre]; s.playbackRate.value = (o.rate || 1) * rr(0.988, 1.012);
    let n = s; if (o.lp) { const f = F('lowpass', o.lp, 0.7); n.connect(f); n = f; }
    const e = G(o.v * rr(0.9, 1.06)); n.connect(e); s.start(Math.max(t, ctx.currentTime)); return salida(e, o);
  }
  function koto(t, f, o) {
    const k = kotoBuf(f), s = ctx.createBufferSource(); s.buffer = k.buf; s.playbackRate.value = k.rate;
    const h = F('highpass', 60, 0.7), b1 = F('peaking', 230, 1, 3), b2 = F('peaking', 2600, 0.9, 2), v = o.v == null ? 0.3 : o.v, e = G(v);
    s.connect(h); h.connect(b1); b1.connect(b2); b2.connect(e); s.start(Math.max(t, ctx.currentTime));
    if (o.dur) { e.gain.setValueAtTime(v, t + o.dur); e.gain.linearRampToValueAtTime(0, t + o.dur + 0.08); s.stop(t + o.dur + 0.1); }
    return salida(e, { pan: o.pan, bus: o.bus, rs: o.rs == null ? 0.12 : o.rs, rl: o.rl == null ? 0.2 : o.rl });
  }
  function ruido(t, d) { const s = ctx.createBufferSource(); s.buffer = BANK.NW; s.loop = true; s.start(t, R() * 2); s.stop(t + d + 0.1); return s; }
  // Shakuhachi: tono con armónicos + soplo afinado; devuelve con qué cortarla si sueltan antes.
  function shaku(t, f, d, o) {
    const v = o.v || 0.2, A = Math.min(0.1, d * 0.22), out = G(1), lp = F('lowpass', 7000, 0.5); out.connect(lp); salida(lp, { pan: o.pan, bus: o.bus, rl: 0.4, rs: 0.1 });
    const amp = G(0); amp.connect(out); const fuentes = [];
    [[1, 1], [2, 0.32], [3, 0.14], [4, 0.06]].forEach(([m, a]) => { const os = ctx.createOscillator(); os.frequency.value = f * m; const g = G(a); os.connect(g); g.connect(amp); os.start(t); os.stop(t + d + 0.15); fuentes.push(os);
      if (o.bend) { os.detune.setValueAtTime(o.bend * 100, t); os.detune.setTargetAtTime(0, t + 0.03, 0.06); } });
    const ns = ruido(t, d + 0.1), b1 = F('bandpass', f, 16), hpf = F('highpass', 3000, 0.7), g1 = G(4), g3 = G(0.15), br = G(0);
    ns.connect(b1); b1.connect(g1); g1.connect(br); ns.connect(hpf); hpf.connect(g3); g3.connect(br); br.connect(out); fuentes.push(ns);
    amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(v * 0.6, t + A); amp.gain.linearRampToValueAtTime(v, t + d * 0.5); amp.gain.linearRampToValueAtTime(v * 0.75, t + Math.max(A + 0.01, d - 0.1)); amp.gain.linearRampToValueAtTime(0, t + d);
    br.gain.setValueAtTime(0, t); br.gain.linearRampToValueAtTime(v * 0.5, t + 0.04); br.gain.linearRampToValueAtTime(v * 0.18, t + 0.2); br.gain.linearRampToValueAtTime(0, t + d);
    return { cortar(tc) { out.gain.cancelScheduledValues(tc); out.gain.setValueAtTime(out.gain.value, tc); out.gain.linearRampToValueAtTime(0, tc + 0.08); } };
  }
  function tono(t, f, d, v, tipo, o) {
    const os = ctx.createOscillator(); os.type = tipo || 'sine'; os.frequency.value = f; const e = G(0);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + 0.004); e.gain.setTargetAtTime(0, t + 0.01, Math.max(0.005, d / 4));
    os.connect(e); os.start(t); os.stop(t + d + 0.05); return salida(e, o || {});
  }
  // Colchón: el acorde del compás, suave, con filtro que respira.
  function colchon(t, d, acorde, v) {
    const out = G(0), lpf = F('lowpass', 520, 0.6), s = G(0.25); lpf.connect(out); out.connect(musBus); out.connect(s); s.connect(sendL);
    [[hz(acorde.raiz), 'sine', 0.07], [hz(acorde.tonos[0] - 12), 'triangle', 0.03], [hz(acorde.tonos[1] - 12), 'sawtooth', 0.012], [hz(acorde.tonos[2] - 12), 'triangle', 0.02]].forEach(([f, ty, vv]) => {
      const o = ctx.createOscillator(); o.type = ty; o.frequency.value = f; o.detune.value = rr(-4, 4); const g = G(vv); o.connect(g); g.connect(lpf); o.start(t); o.stop(t + d + 0.1); });
    lpf.frequency.setValueAtTime(380, t); lpf.frequency.linearRampToValueAtTime(800, t + d * 0.5); lpf.frequency.linearRampToValueAtTime(380, t + d);
    const a = Math.min(0.4, d / 4); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(v, t + a); out.gain.setValueAtTime(v, t + d - a); out.gain.linearRampToValueAtTime(0, t + d);
  }
  const ahora = () => (M.reloj ? M.reloj() : ctx.currentTime + 0.03);
  const voces = new Map(); // notas largas que suenan: clave → cortar()

  M = {
    ctx,
    volumen(v) { mix.gain.value = v; },
    // Un pulso del acompañamiento. nivel 0..3 (sube con la partida); bpm para el largo del colchón.
    pulso(numero, bpm, nivel, doble) {
      const t = ahora(), beat = 60 / bpm, b = numero % 16, ac = acordeDe(numero);
      if (numero % 4 === 0) { colchon(t, beat * 4 + 0.3, ac, [0.6, 0.55, 0.5, 0.45][nivel] || 0.45); koto(t, hz(ac.raiz), { v: 0.32, bus: musBus, rl: 0.1 }); }
      if (nivel >= 1 && numero % 4 === 2) koto(t, hz(ac.raiz + 7), { v: 0.22, bus: musBus, rl: 0.1 });
      if (b % 4 === 0) smp('taiko', t, { v: nivel ? 0.55 : 0.3, bus: musBus, rs: 0.12, rl: 0.18, lp: nivel ? 0 : 1200 });
      if (nivel >= 1 && b % 4 === 2) smp('taiko2', t, { v: 0.3, bus: musBus, rs: 0.12 });
      if (nivel >= 1 && b % 2 === 1) smp('shime', t, { v: 0.18, bus: musBus, rs: 0.1 });
      if (nivel >= 2) smp('shime', t + beat / 2, { v: 0.09 + (doble ? 0.06 : 0), bus: musBus });
      if (nivel >= 3 && b % 4 === 3) smp('taiko2', t + beat / 2, { v: 0.24, bus: musBus });
      if (b === 15) smp('hyoshigi', t + beat / 2, { v: 0.25, bus: musBus, rs: 0.2 });
      if (doble && b % 2 === 0) smp('rin', t, { v: 0.05, bus: musBus, rl: 0.2 });
    },
    // Nota de un acierto. instrumento: koto, shaku, taiko, bajo. voz: carril (0 grave … 4 agudo). calidad: 'exacto', 'bien' o 'tomada'.
    nota(instrumento, voz, pulso, calidad, pan = 0) {
      const t = ahora(), ac = acordeDe(pulso), m = ac.tonos[Math.max(0, Math.min(ac.tonos.length - 1, voz))];
      const v = calidad === 'exacto' ? 1 : calidad === 'bien' ? 0.8 : 0.65;
      if (instrumento === 'taiko') { smp(['taiko', 'taiko2', 'shime', 'hyoshigi', 'moku'][voz] || 'shime', t, { v: [0.8, 0.6, 0.45, 0.4, 0.45][voz] * v, pan, rs: 0.14, rl: 0.15 }); return; }
      if (instrumento === 'bajo') { koto(t, hz(ac.raiz + [0, 7, 12, 14, 19][voz]), { v: 0.5 * v, pan, rl: 0.08, rs: 0.1 }); return; }
      if (instrumento === 'shaku') { shaku(t, hz(m), 0.32, { v: 0.22 * v, pan, bend: calidad === 'exacto' ? 0 : -1 }); return; }
      koto(t, hz(m), { v: 0.36 * v, pan });
      if (calidad === 'exacto') koto(t + 0.03, hz(m + 12), { v: 0.12, pan: -pan });
    },
    // Nota larga: suena mientras la sostienen; si la sueltan antes se corta.
    larga(clave, instrumento, voz, pulso, segundos, pan = 0) {
      const t = ahora(), ac = acordeDe(pulso), m = ac.tonos[Math.max(0, Math.min(ac.tonos.length - 1, voz))];
      const f = instrumento === 'bajo' ? hz(ac.raiz + [0, 7, 12, 14, 19][voz]) : hz(m);
      if (instrumento === 'taiko') { smp('taiko', t, { v: 0.7, pan, rl: 0.3 }); const rol = []; for (let k = 0.12; k < segundos; k += 0.12) rol.push(k); rol.forEach((k, i) => smp('shime', t + k, { v: 0.12 + 0.15 * i / rol.length, pan })); return; }
      voces.set(clave, shaku(t, f, segundos + 0.1, { v: instrumento === 'shaku' ? 0.26 : 0.2, pan }));
      if (instrumento !== 'shaku') koto(t, f, { v: 0.3, pan });
    },
    cortar(clave) { const x = voces.get(clave); if (x) { x.cortar(ctx.currentTime); voces.delete(clave); } },
    terminar(clave) { voces.delete(clave); },
    efecto(nombre, pulso, pan = 0) {
      const t = ahora(), ac = acordeDe(pulso);
      if (nombre === 'moneda') { const f1 = 2637; tono(t, f1, 0.11, 0.16, 'sine', { pan, rs: 0.2 }); tono(t + 0.05, f1 * 1.26, 0.13, 0.16, 'sine', { pan, rs: 0.2 }); tono(t + 0.12, f1 * 1.5, 0.2, 0.14, 'sine', { pan, rs: 0.25, rl: 0.2 }); }
      else if (nombre === 'estrella') { smp('campana', t, { v: 0.45, pan, rl: 0.35 }); smp('rin', t + 0.05, { v: 0.3, pan: -pan, rl: 0.4 }); ac.tonos.forEach((m, i) => koto(t + 0.04 * i, hz(m + 12), { v: 0.14, pan: -0.4 + 0.2 * i })); }
      else if (nombre === 'larga') koto(t, hz(ac.tonos[4] + 12), { v: 0.15, pan, rl: 0.3 });
      else if (nombre === 'fallo') koto(t, hz(ac.raiz), { v: 0.14, pan, dur: 0.06, rl: 0 });
      else if (nombre === 'cortada') koto(t, hz(ac.raiz + 1), { v: 0.12, pan, dur: 0.08, rl: 0 });
      else if (nombre === 'seccion') { smp('hyoshigi', t, { v: 0.4, rs: 0.3 }); smp('hyoshigi', t + 0.11, { v: 0.32, rate: 1.05, rs: 0.3 }); smp('rin', t + 0.2, { v: 0.3, rl: 0.3 }); }
      else if (nombre === 'nivel') { [0, 2, 4, 7, 9].forEach((k, i) => koto(t + 0.06 * i, hz(ac.tonos[k % ac.tonos.length] + 12 + (k >= ac.tonos.length ? 12 : 0)), { v: 0.17, pan: -0.4 + 0.2 * i, rl: 0.25 })); smp('campana', t + 0.32, { v: 0.5, rl: 0.45 }); smp('rin', t + 0.38, { v: 0.35, rl: 0.5 }); smp('taiko', t, { v: 0.5, rl: 0.3 }); }
      else if (nombre === 'fin') { smp('taiko', t, { v: 0.8, rl: 0.4 }); smp('rin', t + 0.1, { v: 0.4, rl: 0.5 }); }
    },
  };
  MEZCLAS.set(ctx, M);
  return M;
}
