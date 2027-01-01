// Salto · dibujo. Todo se pinta en un lienzo de 360 × 640 pixeles parejos y se amplía al final; los números van nítidos encima.
import { musica } from '../../comun/musica.js';
import { ANCHO, ALTO, JX, JW, META_PASOS, ENTRA_PASOS, FRENESI, crear, avanzar, velocidad, avance, nivelEn } from './sim.js';
import { MUNDOS, mundoDe, CIERRE } from './mundos.js';
import { azarEn, halo, limite, suave } from './arte/pincel.js';
import { heroe, POSES, AX, AY } from './arte/heroe.js';
import { monstruo, MONSTRUOS, colorDe } from './arte/monstruos.js';
import { camino, isla, adornos, mundoListo, pedir, listo, sinTaller } from './arte/suelo.js';
import { fichaQ, gemaQ, escudoQ, portal, logo } from './arte/objetos.js';

const PISO_Y = 468, TAU = Math.PI * 2, CX = JX + JW / 2;
let lona = null, b = null;
function abrir() { if (!lona) { lona = document.createElement('canvas'); lona.width = ANCHO; lona.height = ALTO; b = lona.getContext('2d', { alpha: false }) || lona.getContext('2d'); b.imageSmoothingEnabled = false; } return b; }
const HALOS = {}; const luzDe = (r, c) => HALOS[r + c] || (HALOS[r + c] = halo(r, c));
function brilla(x, y, r, c, a = 1) { b.globalCompositeOperation = 'lighter'; b.globalAlpha = a; b.drawImage(luzDe(r, c), Math.round(x - r), Math.round(y - r)); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; }

// ---------- Fondo ----------
function fondo(m, X, cam) {
  b.drawImage(m.cielo, 0, 0);
  for (const a of m.capas) {
    const y = Math.round(a.y + cam * a.px * 0.55), w = a.q.width; let x = -Math.floor((X * a.px) % w); for (; x < ANCHO; x += w) b.drawImage(a.q, x, y);
    if (y + a.q.height < ALTO) { b.fillStyle = a.fin; b.fillRect(0, y + a.q.height, ANCHO, ALTO); }
  }
}
// Lava, agua, nubes o la calle, al fondo de cada hueco (a la misma profundidad bajo el camino).
function abajo(e, m, X, Y, t) {
  const a = m.abajo, w = a.q.width, S = e.segs;
  for (let i = 0; i < S.length; i += 1) {
    if (!S[i].hueco) continue; let j = i, h = S[i].a; while (j + 1 < S.length && S[j + 1].hueco) { j += 1; h = Math.min(h, S[j].a); }
    const x0 = Math.max(0, Math.floor(S[i].x) - X - 2), x1 = Math.min(ANCHO, Math.ceil(S[j].x + S[j].w) - X + 2); i = j; if (x1 <= x0) continue;
    const y = Y(h + a.z) + Math.round(Math.sin(t / 26) * 1.6); b.save(); b.beginPath(); b.rect(x0, y - 4, x1 - x0, ALTO); b.clip();
    for (let x = -Math.floor((X * a.px + t * 0.35) % w); x < ANCHO; x += w) b.drawImage(a.q, x, y); b.fillStyle = a.fin; b.fillRect(x0, y + a.q.height, x1 - x0, ALTO); b.restore();
    if (a.brilla) for (let x = x0; x < x1; x += 60) brilla(x + 30, y + 10, 70, a.brilla, 0.45);
  }
}
// ---------- Clima ----------
const CLIMA = {
  lluvia(t, X) { b.fillStyle = 'rgba(150,190,255,.34)'; for (let i = 0; i < 26; i += 1) { const v = 9 + azarEn(i, 1) * 5, y = (azarEn(i, 2) * 700 + t * v) % 700 - 30, x = (((azarEn(i, 3) * 460 - t * 2.4 - X * 0.6) % 460) + 460) % 460 - 40; b.fillRect(Math.round(x), Math.round(y), 1, 9); } },
  hojas(t, X) { for (let i = 0; i < 12; i += 1) { const y = (azarEn(i, 2) * 660 + t * (0.7 + azarEn(i, 1))) % 660 - 10, x = (((azarEn(i, 3) * 420 - X * 0.9 + Math.sin(t / 30 + i) * 14) % 420) + 420) % 420 - 30; b.fillStyle = ['#d0ff8a', '#7ade5c', '#ffe06a'][i % 3]; const k = Math.floor(t / 7 + i) % 3; b.fillRect(Math.round(x), Math.round(y), k ? 3 : 2, k === 1 ? 1 : 2); } },
  motas(t, X) { for (let i = 0; i < 18; i += 1) { const y = 640 - ((azarEn(i, 2) * 640 + t * (0.3 + azarEn(i, 1) * 0.6)) % 640), x = (((azarEn(i, 3) * 420 - X * 0.7 + Math.sin(t / 40 + i * 2) * 18) % 420) + 420) % 420 - 30, a = Math.sin(t / 18 + i * 1.7); if (a < -0.2) continue; b.fillStyle = i % 3 ? '#7af4f0' : '#ff9ae0'; b.fillRect(Math.round(x), Math.round(y), a > 0.6 ? 2 : 1, a > 0.6 ? 2 : 1); } },
  arena(t, X) { b.fillStyle = 'rgba(255,226,160,.5)'; for (let i = 0; i < 24; i += 1) { const x = (((azarEn(i, 3) * 460 - t * (3 + azarEn(i, 1) * 4) - X) % 460) + 460) % 460 - 40, y = 180 + azarEn(i, 2) * 430 + Math.sin(t / 24 + i) * 8; b.fillRect(Math.round(x), Math.round(y), 3 + Math.floor(azarEn(i, 4) * 8), 1); } },
  brasas(t, X) { for (let i = 0; i < 26; i += 1) { const y = 640 - ((azarEn(i, 2) * 660 + t * (0.9 + azarEn(i, 1) * 1.5)) % 660), x = (((azarEn(i, 3) * 420 - X * 0.8 + Math.sin(t / 22 + i * 3) * 12) % 420) + 420) % 420 - 30; b.fillStyle = ['#ffe04a', '#ff8a1a', '#e03a10'][Math.floor(t / 9 + i) % 3]; const q = i % 5 ? 1 : 2; b.fillRect(Math.round(x), Math.round(y), q, q); } },
  confeti(t, X) { for (let i = 0; i < 24; i += 1) { const y = (azarEn(i, 2) * 660 + t * (0.8 + azarEn(i, 1))) % 660 - 10, x = (((azarEn(i, 3) * 420 - X * 0.7 + Math.sin(t / 26 + i) * 16) % 420) + 420) % 420 - 30; b.fillStyle = ['#ff4a9a', '#2ac8b8', '#ffc83a', '#8a5ae8', '#ffffff'][i % 5]; const k = Math.floor(t / 6 + i) % 4; b.fillRect(Math.round(x), Math.round(y), k % 2 ? 1 : 3, k > 1 ? 1 : 3); } },
};

// Sprites por adelantado, uno por cuadro: en la portada y mientras cambias de mundo, nunca a media carrera.
const PENDIENTES = []; const anotados = new Set();
function encargar(id) { if (anotados.has(id)) return; anotados.add(id); for (const t of Object.keys(MONSTRUOS[id])) PENDIENTES.push(() => monstruo(id, t, t === 'colgante' ? 110 : 0)); if (id !== 'cueva' && !MONSTRUOS[id].colgante) PENDIENTES.push(() => monstruo(id, 'colgante', 110)); PENDIENTES.push(() => portal(id)); }
for (const p of Object.keys(POSES)) for (let k = 0; k < POSES[p].length; k += 1) PENDIENTES.push(() => heroe(p, k));
const forja = () => { const f = PENDIENTES.shift(); if (f) f(); };

// ---------- Escena ----------
const ALZA = 168; // en la portada la escena sube: el corredor queda arriba del texto
function escena(e, f, pasoVivo) {
  abrir(); const M = mundoDe(e.mundo), m = mundoListo(M.id), quieto = e.fase === 'cae' || e.fin, t = e.paso + (quieto ? 0 : f), vel = velocidad(e), dist = e.dist + (quieto ? 0 : vel * f);
  // Al cruzar la meta la cámara se detiene poco a poco y el corredor entra solo a la puerta.
  const d0 = e.meta - CX, pasada = e.fase === 'meta' ? Math.max(0, dist - d0) : 0, X = Math.round(e.fase === 'meta' ? d0 + 74 * (1 - Math.exp(-pasada / 74)) : dist);
  const z = e.z + (e.piso || e.fin ? 0 : e.vz * f), alto = Math.max(0, z - e.cam - 310), cam = e.cam + alto, sacude = e.fase === 'cae' && e.tf < 12 ? Math.round(Math.sin(e.tf * 2.4) * (12 - e.tf) * 0.5) : 0;
  const base = Math.round(cam), Y = (h) => PISO_Y - Math.round(h) + base + sacude, enX = (x) => Math.round(x) - X;
  fondo(m, X, cam); b.drawImage(veloDe(M.id), 0, Math.min(330, Y(nivelEn(e, X + 200)) - 190), ANCHO, 640); abajo(e, m, X, Y, t);
  camino(b, e, m, X, Y);
  adornos(e, m, X, (q, x, h) => b.drawImage(q, x - X, Y(h) - q.height + 1));
  // Lámparas de los túneles
  const T = m.E.tunel; for (const [x0, x1] of e.bocas) for (let i = Math.ceil((Math.max(x0 + 16, X - 80)) / T.cada); i * T.cada < Math.min(x1 - 16, X + 440); i += 1) {
    const x = i * T.cada, y = Y(nivelEn(e, x) + 172 - 1 - (T.baja || 0)), q = m.lamparas[Math.floor(t / 6 + i) % m.lamparas.length]; b.drawImage(q, enX(x) - 16, y); b.globalCompositeOperation = 'lighter'; b.globalAlpha = 0.42 + 0.06 * Math.sin(t / 9 + i * 2); b.drawImage(m.halo, enX(x) - 70, y - 58); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
  }
  for (const p of e.plats) { const x = enX(p.x); if (x < ANCHO + 10 && x + p.w > -10) b.drawImage(isla(e, m, p), x, Y(p.h) - 10); }
  const px = enX(e.meta + 200), hayPuerta = px < ANCHO + 80 && px > -90, sig = MUNDOS[(e.mundo + 1) % MUNDOS.length];
  if (hayPuerta) { const q = portal(sig.id), yy = Y(nivelEn(e, e.meta + 200)); b.drawImage(q.fondo[Math.floor(t / 5) % q.fondo.length], px - 50, yy - 118); brilla(px, yy - 52, 70, q.luz, 0.55 + 0.12 * Math.sin(t / 8)); }
  // Monedas
  for (const o of e.monedas) {
    const x = enX(o.x), y = Y(o.z) + Math.round(Math.sin(t / 14 + o.x / 40) * 1.4); if (x < -20 || x > ANCHO + 20 || o.tomada) continue;
    if (o.escudo) { brilla(x, y, 26, '#2ee6e6', 0.7); b.drawImage(escudoQ(), x - 13, y - 14); continue; }
    if (o.valor > 1) { brilla(x, y, 20, '#ff5ac8', 0.6); const q = gemaQ(Math.floor(t / 7) % 4); b.drawImage(q, x - 10, y - 10); continue; }
    if (o.guia === 'salta' || o.guia === 'doble') flechas(b, x, y - 13 + Math.round(Math.sin(t / 7) * 1.4), o.guia === 'doble' ? 2 : 1);
    b.drawImage(fichaQ(Math.floor(t / 6 + o.x / 50) % 6), x - 8, y - 8);
  }
  // Resplandor detrás de cada habitante: late en su color, para ubicarlos de reojo
  for (const o of e.obs) {
    if (o.roto || o.tipo === 'resorte') continue; const x = enX(o.x + o.w / 2); if (x < -60 || x > ANCHO + 60) continue; const y = Y(o.tipo === 'colgante' ? o.z + 14 : o.z + o.h / 2);
    b.globalAlpha = 0.8 + 0.2 * Math.sin(t / 5); for (let i = 0; i < 2; i += 1) b.drawImage(luzDe(60, colorDe(o.tipo)), x - 60, Math.round(y) - 60); b.globalAlpha = 1;
  }
  // Habitantes
  for (const o of e.obs) {
    if (o.roto === 'escudo') continue; const x = enX(o.x + o.w / 2); if (x < -40 || x > ANCHO + 40) continue;
    const q = monstruo(M.id, o.tipo, o.tipo === 'colgante' ? Math.round(o.h) : 0), n = q.q.length, y = o.tipo === 'colgante' ? Y(o.z + o.h) : o.tipo === 'volador' || o.tipo === 'rasante' ? Y(o.z - 7 + Math.sin(t / 12 + o.n) * 2) : Y(o.z);
    if (o.roto === 'pisado') { const k = e.paso - o.uso; if (k > 26) continue; b.save(); b.translate(x, Y(o.z) + 1); b.scale(1.25, k < 8 ? 0.35 : 0.3); b.globalAlpha = k > 16 ? (k % 4 < 2 ? 0.25 : 0.8) : 1; b.drawImage(q.q[0], -q.ax, -q.ay); b.restore(); continue; }
    if (o.tipo === 'resorte') { const k = o.uso ? e.paso - o.uso : 99; b.drawImage(q.q[k < 6 ? 1 : k < 14 ? 2 : 0], x - q.ax, y - q.ay); continue; }
    if (o.tipo === 'colgante') { b.drawImage(q.q[0], x - q.ax, y - 6); continue; }
    const lento = o.tipo === 'rodante' ? 3 : o.tipo === 'andante' ? 5 : 4; b.drawImage(q.q[Math.floor(t / lento + o.n) % n], x - q.ax, y - q.ay + (o.tipo === 'andante' || o.tipo === 'rodante' || o.tipo === 'bajo' || o.tipo === 'alto' ? 2 : 0));
  }
  // Corredor
  const hx = CX + (e.fase === 'meta' ? Math.round(dist - X) : 0), hy = Y(z), dentro = e.fase === 'meta' && hx > px - 4, blanco = e.fase === 'cae' && e.tf < 5;
  if (!dentro && !(e.intocable > 0 && e.fase !== 'cae' && e.paso % 6 < 2)) {
    let q; if (e.fase === 'cae') q = heroe('cae2', 0, blanco); else if (e.piso || (e.aire < 5 && e.vz <= 0)) q = heroe('corre', Math.floor(dist / 11.5)); else if (e.saltos === 2 && e.vz > -5) q = heroe('gira', Math.floor(t / 2.6)); else q = heroe(e.vz > 0 ? 'sube' : 'cae', Math.floor(t / 5));
    const luzJ = e.bocas.some(([a, c]) => dist + CX > a - 30 && dist + CX < c + 30); if (luzJ) brilla(hx + 6, hy - 22, 70, '#7ab8ff', 0.4);
    const turbo = enCierre(e); if (turbo > 0) for (let i = 3; i > 0; i -= 1) { b.globalAlpha = turbo * (0.44 - i * 0.11); b.drawImage(q, hx - AX - i * Math.round(vel * 1.5), hy - AY + 2); } b.globalAlpha = 1;
    b.drawImage(q, hx - AX, hy - AY + 2);
    if (e.escudos && e.fase !== 'cae') for (let k = 0; k < e.escudos; k += 1) { const a = t / 13 + (k * TAU) / e.escudos, ex = hx + Math.cos(a) * 27, ey = hy - 23 + Math.sin(a) * 9; b.fillStyle = '#0c4a68'; b.fillRect(Math.round(ex) - 3, Math.round(ey) - 3, 7, 7); b.fillStyle = '#2ee6e6'; b.fillRect(Math.round(ex) - 2, Math.round(ey) - 2, 5, 5); b.fillStyle = '#e8ffff'; b.fillRect(Math.round(ex) - 2, Math.round(ey) - 2, 2, 2); }
  }
  if (hayPuerta) { const q = portal(sig.id); b.drawImage(q.frente, px - 50, Y(nivelEn(e, e.meta + 200)) - 118); }
  sucesos(e, t, X, Y);
  CLIMA[m.E.clima](t, X); cierre(e, t, X); if (pasoVivo) avisos(e, X, Y, vel);
  // Cortinilla redonda entre mundos
  let r = -1, ix = hx, iy = hy - 22; if (e.fase === 'meta') { const k = (e.tf + f - 44) / 26; if (k > 0) r = Math.max(0, 1 - suave(limite(k))) * 460; ix = px; iy = Y(nivelEn(e, e.meta)) - 40; } else if (e.fase === 'entra' && !e.sinCortina) { const k = (e.tf + f) / 34; if (k < 1) r = suave(limite(k)) * 560; }
  if (r >= 0) { b.fillStyle = '#0b0518'; b.beginPath(); b.rect(0, 0, ANCHO, ALTO + ALZA); b.arc(ix, iy, Math.max(0.1, r), 0, TAU, true); b.fill('evenodd'); }
  if (e.fase === 'cae' && e.tf < 4) { b.fillStyle = 'rgba(255,255,255,.55)'; b.fillRect(0, 0, ANCHO, ALTO); }
  // El mundo que sigue se pinta en el taller mientras corres.
  if (pasoVivo && e.t > 30) pedir(sig.id);
}
// Neblina suave detrás de lo que importa: baja el contraste del fondo justo a la altura del camino.
const VELOS = {};
function veloDe(id) {
  if (VELOS[id]) return VELOS[id]; const c = document.createElement('canvas'); c.width = 8; c.height = 260; const g = c.getContext('2d'), [r, v, a, f] = { barrio: [46, 24, 100, 0.8], selva: [120, 190, 160, 0.7], cueva: [20, 20, 78, 0.74], dunas: [236, 150, 104, 0.66], volcan: [74, 18, 36, 0.76], cielo: [226, 214, 250, 0.78] }[id];
  for (let y = 0; y < 260; y += 1) { g.fillStyle = `rgba(${r},${v},${a},${(f * suave(limite(y / 150))).toFixed(3)})`; g.fillRect(0, y, 8, 1); } VELOS[id] = c; return c;
}
// En el cierre: rayas de velocidad, orillas encendidas y estela del corredor.
const enCierre = (e) => (e.fase === 'corre' ? limite((avance(e) - CIERRE) / 0.08) : 0);
function cierre(e, t, X) {
  const k = enCierre(e); if (k <= 0) return;
  for (let i = 0; i < 26; i += 1) { const u = azarEn(i, 5), y = i % 2 ? 60 + u * 330 : 486 + u * 150, v = 14 + azarEn(i, 6) * 14, w = 50 + azarEn(i, 7) * 110, x = 420 - ((azarEn(i, 8) * 640 + t * v) % 640); b.fillStyle = `rgba(255,255,255,${(0.16 + azarEn(i, 9) * 0.3) * k})`; b.fillRect(Math.round(x), Math.round(y), Math.round(w), i % 3 ? 1 : 2); }
  const p = Math.floor(t / 6) % 2; for (let i = 0; i < 6; i += 1) { b.fillStyle = `rgba(255,${110 + i * 24},26,${(0.7 - i * 0.11) * k})`; const g = i * (2 + p); b.fillRect(0, g, ANCHO, 2 + p); b.fillRect(0, ALTO - g - 2 - p, ANCHO, 2 + p); b.fillRect(g, 0, 2 + p, ALTO); b.fillRect(ANCHO - g - 2 - p, 0, 2 + p, ALTO); }
}
// Con velocidad, un aviso en la orilla dice qué viene antes de que se vea.
function avisos(e, X, Y, vel) {
  if (vel < 7 || e.fase !== 'corre') return; const hasta = X + ANCHO + 8 + vel * 17; let puesto = -99;
  for (const o of e.obs) { if (o.tipo === 'resorte' || o.roto || o.x < X + ANCHO + 4 || o.x > hasta || o.x - puesto < 40) continue; puesto = o.x; const c = colorDe(o.tipo), y = Y(o.z + (o.tipo === 'colgante' ? 24 : Math.min(o.h, 40) / 2)), p = e.paso % 8 < 4 ? 1 : 0; b.fillStyle = '#120a26'; b.fillRect(332 - p, y - 13, 24, 26); b.fillStyle = c; b.fillRect(334 - p, y - 11, 20, 22); b.fillStyle = c === '#ff2f4e' ? '#ffffff' : '#120a26'; b.fillRect(342 - p, y - 8, 4, 9); b.fillRect(342 - p, y + 4, 4, 4); }
}
function sucesos(e, t, X, Y) {
  for (const s of e.sucesos) {
    const k = t - s.p; if (k < 0 || k > 44) continue; const x = Math.round(s.x) - X, y = Y(s.z), u = k / 44;
    if (s.tipo === 'salto' || s.tipo === 'cae') { b.fillStyle = 'rgba(255,255,255,.75)'; if (k < 16) for (let i = 0; i < 7; i += 1) { const a = azarEn(i, s.p) - 0.5, q = Math.max(1, Math.round(4 - k / 5)); b.fillRect(Math.round(x + a * (14 + k * 2.4)), Math.round(y - 2 - azarEn(i, s.p, 2) * k * 0.6), q, q); } }
    else if (s.tipo === 'doble') { if (k < 14) { b.strokeStyle = `rgba(122,246,246,${1 - k / 14})`; b.lineWidth = 2; b.beginPath(); b.ellipse(x, y + 2, 8 + k * 1.6, 3 + k * 0.5, 0, 0, TAU); b.stroke(); } }
    else if (s.tipo === 'moneda') { if (k < 14) for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; b.fillStyle = s.n > 1 ? '#ff9be4' : '#fff0a0'; b.fillRect(Math.round(x + Math.cos(a) * (4 + k)), Math.round(y + Math.sin(a) * (4 + k)), 2, 2); } }
    else { const c = { pisoton: '#ffe04a', salvado: '#2ee6e6', golpe: '#ff5a7a', escudo: '#7af6f6', meta: '#7cff4f' }[s.tipo] || '#ffffff'; b.fillStyle = c; if (k < 24) for (let i = 0; i < 12; i += 1) { const a = (i / 12) * TAU + s.p, v = (1.4 + azarEn(i, s.p) * 1.8) * k; b.fillRect(Math.round(x + Math.cos(a) * v), Math.round(y - 6 + Math.sin(a) * v + k * k * 0.03), 3, 3); } }
    if (s.n >= 3 && s.n !== 25) { b.font = '12px Silkscreen, monospace'; b.textAlign = 'center'; b.fillStyle = '#120a26'; b.fillText(`+${s.n}`, x + 1, y - 17 - u * 22); b.fillStyle = s.n > 3 ? '#ff9be4' : '#ffe04a'; b.fillText(`+${s.n}`, x, y - 18 - u * 22); b.textAlign = 'left'; }
  }
}
function ampliar(g) { g.imageSmoothingEnabled = false; g.drawImage(lona, 0, 0, ANCHO, ALTO); g.imageSmoothingEnabled = true; }

// ---------- Números y letreros (nítidos) ----------
// Guía de salto: flecha verde hacia arriba (dos si toca doble salto). Sin anillo, para que no se confunda con los bordes de los obstáculos.
function flechas(g, x, y, n) {
  for (let k = 0; k < n; k += 1) for (const [borde, color] of [[1, '#120a26'], [0, '#7cff4f']]) {
    g.fillStyle = color; for (let i = 0; i < 8; i += 1) { const yy = y - k * 9 - 8 + i; g.fillRect(x - i - 1 - borde, yy - borde, 3 + borde * 2, 3 + borde * 2); g.fillRect(x + i - 1 - borde, yy - borde, 3 + borde * 2, 3 + borde * 2); }
  }
}
function letra(g, f, t, x, y, tam, color, al = 'left', borde = 4) { g.font = `${tam}px ${f}`; g.textAlign = al; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = borde; g.strokeStyle = '#120a26'; if (borde) g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); g.textAlign = 'left'; }
function tablero(g, e, C, f) {
  letra(g, f, String(e.puntos), 14, 12, 24, '#eaff8a');
  if (e.paso >= FRENESI) letra(g, f, 'FRENESÍ', 180, 38, 13, e.paso % 20 < 10 ? '#ff3dcb' : '#ffe04a', 'center', 4);
  // Avance del mundo: del corredor a la puerta.
  const x = 122, w = 116, y = 24, k = avance(e); g.fillStyle = '#120a26'; g.fillRect(x - 3, y - 4, w + 6, 9); g.fillStyle = 'rgba(255,255,255,.32)'; g.fillRect(x, y - 1, w, 3); g.fillStyle = '#ff7a1a'; g.fillRect(x + w * CIERRE, y - 1, w * (1 - CIERRE), 3); g.fillStyle = k > CIERRE ? '#ffe04a' : C.a2 || '#2ee6e6'; g.fillRect(x, y - 1, w * k, 3); // en naranja, dónde empieza la recta final
  g.fillStyle = '#120a26'; g.fillRect(x + w * k - 5, y - 6, 11, 12); g.fillStyle = C.a1 || '#ff3dcb'; g.fillRect(x + w * k - 3, y - 4, 7, 8);
  g.fillStyle = '#120a26'; g.fillRect(x + w - 1, y - 14, 4, 20); g.fillRect(x + w, y - 14, 13, 10); g.fillStyle = '#ffffff'; g.fillRect(x + w, y - 13, 2, 18); g.fillStyle = '#7cff4f'; g.fillRect(x + w + 2, y - 12, 9, 6);
  for (let i = 0; i < e.escudos; i += 1) g.drawImage(escudoQ(), 296 - i * 22, 11, 21, 22);
  const B = pausa.boton; g.fillStyle = 'rgba(18,10,38,.72)'; g.beginPath(); g.arc(B.x + 17, B.y + 17, 14, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(B.x + 12, B.y + 10.5, 3.6, 13); g.fillRect(B.x + 18.6, B.y + 10.5, 3.6, 13);
}
function cartel(g, e, C, f) {
  const k = e.fase === 'entra' ? e.tf : ENTRA_PASOS + e.t - ENTRA_PASOS; if (e.fase !== 'entra' && (e.fase !== 'corre' || e.t > 150)) { return; }
  const ap = suave(limite((k - 8) / 14)), sale = suave(limite((e.t - 118) / 24)), a = ap * (1 - sale); if (a <= 0) return; const M = mundoDe(e.mundo), v = Math.floor(e.mundo / MUNDOS.length);
  g.save(); g.globalAlpha = a; g.translate((1 - ap) * -60 + sale * 60, 0); g.fillStyle = 'rgba(18,10,38,.72)'; g.fillRect(-80, 158, 520, 92); g.fillStyle = C.a2 || '#2ee6e6'; g.fillRect(-80, 158, 520, 2); g.fillRect(-80, 248, 520, 2);
  letra(g, f, `MUNDO ${(e.mundo % MUNDOS.length) + 1}${v ? ` · VUELTA ${v + 1}` : ''}`, 180, 168, 13, '#7af6f6', 'center', 0); let tam = 27; g.font = `${tam}px ${f}`; while (g.measureText(M.nombre).width > 330 && tam > 14) { tam -= 1; g.font = `${tam}px ${f}`; } letra(g, f, M.nombre, 180, 186, tam, '#ffffff', 'center', 0);
  g.font = '15px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffe08a'; g.fillText(M.lema, 180, 223); g.restore(); g.textAlign = 'left';
}
function rectaFinal(g, e, f) {
  if (e.fase !== 'corre') return; const k = (avance(e) - CIERRE) / 0.16; if (k <= 0 || k >= 1) return; const a = suave(limite(k * 6)) * (1 - suave(limite((k - 0.8) * 5)));
  g.save(); g.globalAlpha = a; g.translate((1 - suave(limite(k * 6))) * 90 - suave(limite((k - 0.8) * 5)) * 90, 0); letra(g, f, '¡RECTA FINAL!', 180, 72, 34, e.paso % 16 < 8 ? '#ffe04a' : '#ffffff', 'center', 9); g.restore();
}
function logrado(g, e, f) { if (e.fase !== 'meta' || e.tf < 4 || e.tf > 62) return; const k = suave(limite((e.tf - 4) / 10)); g.save(); g.translate(180, 190); g.scale(0.6 + k * 0.4, 0.6 + k * 0.4); g.globalAlpha = k; letra(g, f, '¡META!', 0, -30, 40, '#7cff4f', 'center', 8); letra(g, f, `+${e.paso < FRENESI ? 25 : 50 + 25 * Math.floor(e.mundo / MUNDOS.length)}`, 0, 18, 20, '#ffffff', 'center', 6); g.restore(); }
// Aviso de que empieza el frenesí (a los 20 minutos): un destello una sola vez.
function frenesi(g, e, f) { if (e.paso < FRENESI || e.paso > FRENESI + 96) return; const u = (e.paso - FRENESI) / 96, k = suave(limite(u * 4)) * (1 - suave(limite((u - 0.6) / 0.4))); if (k <= 0) return; g.save(); g.globalAlpha = k; letra(g, f, '¡FRENESÍ!', 180, 120, 42, e.paso % 8 < 4 ? '#ff3dcb' : '#ffe04a', 'center', 9); g.restore(); }

export function dibujar(g, e, C, fuente, f = 0) {
  if (e.fase === 'entra' || e.fase === 'meta') { encargar(mundoDe(e.mundo).id); encargar(mundoDe(e.mundo + 1).id); forja(); }
  escena(e, f, true); ampliar(g); tablero(g, e, C, fuente); cartel(g, e, C, fuente); rectaFinal(g, e, fuente); frenesi(g, e, fuente); logrado(g, e, fuente);
}

// Texto del final: hasta dónde llegaste.
export function resumen(e) { const v = Math.floor(e.mundo / MUNDOS.length); return `${e.completo ? '¡Llegaste al final! ' : ''}Mundo ${(e.mundo % MUNDOS.length) + 1}${v ? `, vuelta ${v + 1}` : ''}`; }

// ---------- Pausa: al tocar el botón o al salir de la página ----------
export const pausa = {
  boton: { x: 322, y: 5, w: 38, h: 40 },
  zonas: () => [{ x: 70, y: 330, w: 220, h: 64, accion: 'seguir' }], tocar() {},
  dibujar(g, e, ms, cuenta) {
    escena(e, 0, false); ampliar(g); g.fillStyle = 'rgba(11,5,24,.66)'; g.fillRect(0, 0, ANCHO, ALTO); const f = 'Silkscreen, monospace';
    if (cuenta) { letra(g, f, String(cuenta), 180, 250, 90, '#7cff4f', 'center', 8); return; }
    letra(g, f, 'PAUSA', 180, 236, 42, '#ffffff', 'center', 6); const p = 1 + Math.sin(ms / 260) * 0.02; g.save(); g.translate(180, 362); g.scale(p, p); g.fillStyle = '#ff3dcb'; g.fillRect(-110, -32, 220, 64); g.fillStyle = '#ffffff'; g.fillRect(-110, -32, 220, 3); g.fillStyle = 'rgba(18,10,38,.4)'; g.fillRect(-110, 28, 220, 4); letra(g, f, 'SEGUIR', 0, -13, 24, '#ffffff', 'center', 0); g.restore();
  },
};

// ---------- Portada: el corredor recorre los mundos solo, detrás del botón Jugar ----------
let P = null, esperando = 0;
export function portada(g, C, fuente, ahora) {
  if (!P && !listo(MUNDOS[0].id) && !sinTaller()) { // el primer mundo se pinta en el taller; mientras, el logo sobre la noche
    pedir(MUNDOS[0].id); forja(); esperando = esperando || ahora;
    if (ahora - esperando < 6000) { const c = g.createLinearGradient(0, 0, 0, ALTO); c.addColorStop(0, '#120a2e'); c.addColorStop(1, '#5b2a8c'); g.fillStyle = c; g.fillRect(0, 0, ANCHO, ALTO); g.imageSmoothingEnabled = false; g.drawImage(logo(), 180 - Math.round(logo().width / 2), 22); g.imageSmoothingEnabled = true; return; }
  }
  if (!P || ahora - P.ahora > 1500) { P = { n: P ? P.n : 0, e: null, ahora, resto: 0 }; }
  const nuevo = () => { const e = crear(77 + P.n * 13); e.mundo = P.n % MUNDOS.length; if (!P.e) e.sinCortina = true; P.e = arranque(e); };
  if (!P.e) nuevo();
  P.resto += Math.min(60, ahora - P.ahora) / (1000 / 60); P.ahora = ahora;
  while (P.resto >= 1) { P.resto -= 1; const e = P.e, cx = e.dist + CX, v = velocidad(e); e.intocable = 3; e.escudos = 0; let a = 0; for (const m of e.monedas) if ((m.guia === 'salta' || m.guia === 'doble') && !m.uso && m.x - cx < v * 0.6) { m.uso = true; if (cx - m.x < 20) a = 1; } avanzar(e, a); if (e.t > 520 && listo(MUNDOS[(P.n + 1) % MUNDOS.length].id)) { P.n += 1; nuevo(); } else if (e.fase === 'cae' || e.fase === 'meta') nuevo(); }
  for (const w of MUNDOS) { encargar(w.id); } pedir(MUNDOS[(P.n + 1) % MUNDOS.length].id); forja();
  P.e.intocable = 0; abrir(); b.save(); b.translate(0, -ALZA); escena(P.e, P.resto, false); b.restore(); b.drawImage(logo(), 180 - Math.round(logo().width / 2), 22 + Math.round(Math.sin(ahora / 700) * 3)); ampliar(g);
}
// Entra al mundo que toque sin pasar por los anteriores (solo para la portada).
function arranque(e) { const n = e.mundo; e.mundo = Math.max(0, n - 1); if (n > 0) { e.fase = 'meta'; e.tf = META_PASOS - 1; avanzar(e, 0); } return e; }

// ---------- Música con el motor de Génesis: en cada mundo el ritmo vuelve a empezar y acelera contigo ----------
const estados = new WeakMap(); const VOZ = { barrio: 'bajo', selva: 'shaku', cueva: 'koto', dunas: 'koto', volcan: 'taiko', cielo: 'koto' };
export function sonar(e, audio) {
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const paso = e.paso - 1; let st = estados.get(e); if (!st) { st = { pulso: 0, siguiente: 0 }; estados.set(e, st); }
  const k = avance(e), id = mundoDe(e.mundo).id, largo = Math.max(13, Math.round(23 - k * 5 - (k > CIERRE ? 3 : 0) - Math.floor(e.mundo / MUNDOS.length) * 2));
  if (paso >= st.siguiente && e.fase !== 'cae') { M.pulso(st.pulso, 3600 / largo, Math.min(3, Math.floor(k * 3) + (e.mundo ? 1 : 0)), id === 'cueva' || id === 'cielo'); st.pulso += 1; st.siguiente = paso + largo; }
  switch (e.ultimo) {
    case 'salto': M.nota(VOZ[id], 1, st.pulso, 'bien', -0.2); break;
    case 'doble': M.nota(VOZ[id], 3, st.pulso, 'exacto', 0.2); break;
    case 'rebote': M.nota('shaku', 4, st.pulso, 'exacto', 0); M.efecto('larga', st.pulso); break;
    case 'moneda': M.efecto('moneda', st.pulso, 0.1); break;
    case 'gema': M.efecto('moneda', st.pulso, 0.1); M.efecto('larga', st.pulso); break;
    case 'pisoton': M.nota('taiko', 1, st.pulso, 'exacto', 0); M.nota('koto', 4, st.pulso, 'bien', 0.1); break;
    case 'escudo': M.efecto('estrella', st.pulso, 0.1); break;
    case 'salvado': M.nota('taiko', 1, st.pulso, 'bien', 0); M.efecto('cortada', st.pulso); break;
    case 'meta': M.efecto('nivel', st.pulso); break;
    case 'mundo': M.efecto('seccion', st.pulso); st.siguiente = paso + 20; break;
    case 'pared': case 'monstruo': case 'hueco': M.nota('taiko', 0, st.pulso, 'exacto', 0); M.efecto('fin', st.pulso); break;
    default:
  }
}
