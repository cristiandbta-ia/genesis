// Ruta Neón · música. Es la misma música synthwave del motor de video de Genesis (audio.py, music_vice), hecha con Web Audio:
// pads de sierras desafinadas, bajo sincopado, arpegio y melodía FM con eco (corchea con puntillo), bombo, caja con cola y platillos.
// Progresiones originales del motor de video. Una variante por mapa; cambia al empezar el siguiente compás.
// Solo navegador: no toca la partida. Se programa un poco adelante en cada paso y se apaga sola si dejan de llamarla.

const VARIANTES = {
  // Gmaj9 - Em9 - Cmaj9 - D6/9, cálida (Costa)
  vice: { bpm: 96, acordes: [[55, 59, 62, 66, 69], [52, 55, 59, 62, 66], [52, 55, 59, 62, 64], [54, 57, 59, 62, 64]], raices: [43, 40, 48, 50],
    melodia: [[[0, 74, 1.5], [1.5, 71, 0.5], [2, 69, 1], [3, 71, 1]], [[0, 67, 1.5], [1.5, 71, 0.5], [2, 74, 2]],
      [[0, 76, 1.5], [1.5, 74, 0.5], [2, 71, 1], [3, 67, 1]], [[0, 69, 1], [1, 71, 1], [2, 74, 1.5], [3.5, 78, 0.5]]],
    bajo: [[0, 0.75, 0], [1, 0.4, 12], [1.5, 0.45, 0], [2, 0.75, 0], [2.5, 0.4, 0], [3.5, 0.45, 12]], bombo: [0, 2, 2.5], caja: [1, 3], arpegio: [0, 2, 3, 4, 3, 2, 1, 2] },
  // Dmaj9 - Bm9 - Gmaj9 - A9sus4, más lenta y abierta (Montaña)
  vice_c: { bpm: 88, acordes: [[50, 54, 57, 61, 64], [47, 50, 54, 57, 61], [43, 47, 50, 54, 57], [45, 50, 52, 55, 59]], raices: [38, 35, 43, 45],
    melodia: [[[0, 78, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 73, 1]], [[0, 71, 1.5], [1.5, 73, 0.5], [2, 74, 2]],
      [[0, 79, 1.5], [1.5, 78, 0.5], [2, 74, 1], [3, 71, 1]], [[0, 76, 1], [1, 73, 1], [2, 69, 1.5], [3.5, 71, 0.5]]],
    bajo: [[0, 1.5, 0], [1.5, 0.5, 12], [2, 1.5, 0], [3.5, 0.5, 0]], bombo: [0, 2.5], caja: [1, 3], arpegio: [0, 2, 4, 2, 0, 2, 4, 3] },
  // Fm9 - Dbmaj9 - Abmaj9 - Eb6/9, más oscura y marcada (Noche)
  vice_d: { bpm: 112, acordes: [[53, 56, 60, 63, 67], [49, 53, 56, 60, 63], [56, 60, 63, 67, 70], [51, 55, 58, 60, 65]], raices: [41, 37, 44, 39],
    melodia: [[[0, 80, 1.5], [1.5, 77, 0.5], [2, 75, 1], [3, 72, 1]], [[0, 77, 1.5], [1.5, 73, 0.5], [2, 72, 2]],
      [[0, 84, 1], [1, 80, 1], [2, 79, 1.5], [3.5, 77, 0.5]], [[0, 75, 1.5], [1.5, 77, 0.5], [2, 79, 1], [3, 75, 1]]],
    bajo: [[0, 0.5, 0], [0.75, 0.4, 0], [1.5, 0.45, 12], [2, 0.5, 0], [2.75, 0.4, 0], [3, 0.45, 12], [3.5, 0.4, 0]], bombo: [0, 1.5, 2], caja: [1, 3], arpegio: [0, 2, 4, 3, 2, 3, 1, 2] },
  // Cmaj9 - G6 - Am9 - Fmaj9, brillante y rápida (celebración del campeón)
  vice_v: { bpm: 126, acordes: [[60, 64, 67, 71, 74], [55, 59, 62, 64, 71], [57, 60, 64, 67, 71], [53, 57, 60, 64, 67]], raices: [36, 43, 45, 41],
    melodia: [[[0, 79, 0.75], [0.75, 84, 0.75], [1.5, 88, 1], [2.5, 86, 0.5], [3, 84, 1]], [[0, 83, 0.75], [0.75, 86, 0.75], [1.5, 91, 1.5], [3, 86, 1]],
      [[0, 84, 0.75], [0.75, 88, 0.75], [1.5, 91, 1], [2.5, 88, 0.5], [3, 84, 1]], [[0, 81, 1], [1, 84, 1], [2, 86, 0.5], [2.5, 88, 1.5]]],
    bajo: [[0, 0.45, 0], [0.5, 0.45, 12], [1, 0.45, 0], [1.5, 0.45, 12], [2, 0.45, 0], [2.5, 0.45, 12], [3, 0.45, 0], [3.5, 0.45, 12]], bombo: [0, 1, 2, 3], caja: [1, 3], arpegio: [0, 2, 4, 2, 1, 3, 4, 3] },
};
export const VARIANTE_DE_MAPA = ['vice', 'vice_c', 'vice_d'];
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const ADELANTE = 0.3; // segundos que se programan por adelantado
const NIVEL = 0.5; // la música queda unos 6 dB abajo para que los efectos del juego se oigan encima

// ---------- mezcla (una por contexto de audio)
const MEZCLAS = new WeakMap();
function mezcla(ctx) {
  let S = MEZCLAS.get(ctx); if (S) return S;
  const G = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };
  const F = (tipo, f, q) => { const n = ctx.createBiquadFilter(); n.type = tipo; n.frequency.value = f; if (q != null) n.Q.value = q; return n; };
  const salida = G(0), hp = F('highpass', 40, 0.7), lp = F('lowpass', 8000, 0.7), comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
  salida.connect(hp); hp.connect(lp); lp.connect(comp); comp.connect(ctx.destination);
  const pad = G(0.55), padLp = F('lowpass', 1500, 0.7); pad.connect(padLp); padLp.connect(salida);
  const bajo = G(0.85), bajoLp = F('lowpass', 700, 0.7); bajo.connect(bajoLp); bajoLp.connect(salida);
  const teclas = G(0.8), melodia = G(1), bateria = G(0.7); teclas.connect(salida); melodia.connect(salida); bateria.connect(salida);
  // eco de teclas y melodía: corchea con puntillo, 3 repeticiones que se apagan (0.38)
  const eco = ctx.createDelay(2), vuelta = G(0.38), ecoSal = G(1); eco.connect(vuelta); vuelta.connect(eco); eco.connect(ecoSal); ecoSal.connect(salida);
  teclas.connect(eco); melodia.connect(eco);
  const n = ctx.sampleRate, ruido = ctx.createBuffer(1, n, n), d = ruido.getChannelData(0); for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1;
  S = { ctx, salida, pad, bajo, teclas, melodia, bateria, eco, ruido, prox: 0, compas: 0, vigia: null, apagada: true, volumen: 0.9 };
  MEZCLAS.set(ctx, S);
  return S;
}

// ---------- instrumentos
function envolvente(g, t, pico, ataque, largo, liberar) {
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pico, t + ataque);
  g.gain.setValueAtTime(pico, t + Math.max(ataque, largo - liberar)); g.gain.linearRampToValueAtTime(0, t + largo);
}
// Tecla FM: portadora + moduladora con índice que decae (como fm() de audio.py)
function fm(S, bus, f, t, largo, indice, razon, decae, volumen) {
  const { ctx } = S, port = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), amp = ctx.createGain();
  port.frequency.value = f; mod.frequency.value = f * razon;
  mg.gain.setValueAtTime(indice * f * razon, t); mg.gain.setTargetAtTime(0, t, 1 / decae);
  mod.connect(mg); mg.connect(port.frequency); port.connect(amp); amp.connect(bus);
  const fin = Math.max(0.06, largo), resto = volumen * Math.exp(-1.2 * Math.max(0, fin - 0.05));
  amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(volumen, t + 0.004);
  amp.gain.exponentialRampToValueAtTime(Math.max(1e-4, resto), t + Math.max(0.01, fin - 0.05)); amp.gain.linearRampToValueAtTime(0, t + fin);
  port.start(t); mod.start(t); port.stop(t + fin + 0.02); mod.stop(t + fin + 0.02);
}
function bombo(S, t, v) {
  const { ctx } = S, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(135, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
  o.connect(g); g.connect(S.bateria); o.start(t); o.stop(t + 0.3);
}
function ruido(S, t, largo, filtro, f, q, v, decae) {
  const { ctx } = S, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = S.ruido; b.type = filtro; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t, 1 / decae);
  s.connect(b); b.connect(g); g.connect(S.bateria); s.start(t, Math.random() * 0.5); s.stop(t + largo);
}
function caja(S, t, v) { // ruido con cola tipo «gated reverb» y cuerpo afinado
  ruido(S, t, 0.34, 'bandpass', 3500, 0.6, v * 0.9 * 2.2, 13);
  const { ctx } = S, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle';
  o.frequency.setValueAtTime(340, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.2);
  g.gain.setValueAtTime(v * 0.6, t); g.gain.setTargetAtTime(0, t, 1 / 22); o.connect(g); g.connect(S.bateria); o.start(t); o.stop(t + 0.3);
}
const platillo = (S, t, v, abierto) => ruido(S, t, abierto ? 0.22 : 0.06, 'highpass', 7000, 0.7, v * 1.6, abierto ? 14 : 90);

// Un compás completo de la variante V empezando en t.
function compas(S, V, t, b) {
  const { ctx } = S, pulso = 60 / V.bpm, largo = 4 * pulso, acorde = V.acordes[b % 4], raiz = V.raices[b % 4];
  // pad: 5 notas × 3 sierras desafinadas, ataque lento
  const gp = ctx.createGain(); envolvente(gp, t, 0.05, 0.5, largo * 1.08, 0.35); gp.connect(S.pad);
  for (const m of acorde) for (const cents of [-9, 0, 9]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(m); o.detune.value = cents;
    o.connect(gp); o.start(t); o.stop(t + largo * 1.08 + 0.02);
  }
  // bajo sincopado: sierra + seno
  for (const [pos, dura, oct] of V.bajo) {
    const t0 = t + pos * pulso, d = dura * pulso, f = midi(raiz + oct), g = ctx.createGain(); envolvente(g, t0, 0.5, 0.005, d, 0.06); g.connect(S.bajo);
    for (const [tipo, v] of [['sawtooth', 0.8], ['sine', 0.5]]) { const o = ctx.createOscillator(), gv = ctx.createGain(); o.type = tipo; o.frequency.value = f; gv.gain.value = v; o.connect(gv); gv.connect(g); o.start(t0); o.stop(t0 + d + 0.02); }
  }
  // arpegio de teclas en corcheas
  for (let k = 0; k < 8; k += 1) fm(S, S.teclas, midi(acorde[V.arpegio[k]] + 12), t + (k * pulso) / 2, pulso * 0.5, 1.6, 1, 4, 0.1);
  // melodía desde el segundo compás
  if (b >= 1) for (const [pos, m, dura] of V.melodia[b % 4]) fm(S, S.melodia, midi(m), t + pos * pulso, dura * pulso, 2.4, 2, 2.2, 0.16);
  // batería
  for (const pos of V.bombo) bombo(S, t + pos * pulso, 0.9);
  for (const pos of V.caja) caja(S, t + pos * pulso, 0.55);
  for (let k = 0; k < 8; k += 1) platillo(S, t + (k * pulso) / 2, k % 2 ? 0.18 : 0.12, k === 7);
  if (b % 4 === 3) for (let k = 0; k < 4; k += 1) caja(S, t + 3.5 * pulso + (k * pulso) / 8, 0.22 + 0.08 * k); // redoble al cerrar la frase
}

// Llamar en cada paso del juego. variante: 'vice' | 'vice_c' | 'vice_d' | 'vice_v'. volumen: 0 a 1 (baja en pits, sube en la llegada).
export function tocar(ctx, variante, volumen = 0.9) {
  if (!ctx) return null;
  const S = mezcla(ctx), V = VARIANTES[variante] || VARIANTES.vice, ahora = ctx.currentTime;
  if (S.apagada) { S.apagada = false; S.prox = ahora + 0.05; S.compas = 0; S.salida.gain.cancelScheduledValues(ahora); S.salida.gain.setValueAtTime(S.salida.gain.value, ahora); S.salida.gain.linearRampToValueAtTime(volumen * NIVEL, ahora + 1); }
  else if (Math.abs(volumen - S.volumen) > 0.01) S.salida.gain.setTargetAtTime(volumen * NIVEL, ahora, 0.3);
  S.volumen = volumen;
  S.eco.delayTime.value = 0.75 * (60 / V.bpm);
  if (S.prox < ahora) S.prox = ahora + 0.02; // si se atrasó (pestaña en pausa), retoma sin amontonar compases
  while (S.prox < ahora + ADELANTE) { compas(S, V, S.prox, S.compas); S.prox += 4 * (60 / V.bpm); S.compas += 1; }
  // si dejan de llamar (fin de la partida, pausa), se apaga sola
  clearTimeout(S.vigia); S.vigia = setTimeout(() => apagar(ctx), 450);
  return S;
}
export function apagar(ctx, segundos = 1.2) {
  const S = ctx && MEZCLAS.get(ctx); if (!S || S.apagada) return;
  const ahora = ctx.currentTime; S.apagada = true; clearTimeout(S.vigia);
  S.salida.gain.cancelScheduledValues(ahora); S.salida.gain.setValueAtTime(S.salida.gain.value, ahora); S.salida.gain.linearRampToValueAtTime(0, ahora + segundos);
}
// Tecla brillante (un tono del acorde que suena) para rebases y elecciones del menú.
export function destello(ctx, variante, alto = 0) {
  const S = ctx && MEZCLAS.get(ctx); if (!S || S.apagada) return;
  const V = VARIANTES[variante] || VARIANTES.vice, acorde = V.acordes[(S.compas + 3) % 4];
  fm(S, S.teclas, midi(acorde[(2 + alto) % acorde.length] + 24), ctx.currentTime + 0.01, 0.35, 1.2, 3, 5, 0.12);
}
