import { ANCHO, ALTO, VISTA, CX, CY, MISILES, RECARGA, CANON, proyectar } from './frente.js';
import { brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { musica } from '../../comun/musica.js';

const COLOR = ['#FF3DCB', '#2EE6E6', '#7CFF4F', '#FF8A1F'];
const TONO = { 4: ['#6A1F3A', '#FF3D6E'], 3: ['#8A3A2A', '#FF5A3D'], 2: ['#6B4A3A', '#FF8A1F'], 1: ['#5A4E6A', '#C59BFF'] };

// Estrellas que salen del centro: da la sensación de ir hacia adelante.
const ESTRELLAS = Array.from({ length: 70 }, (_, k) => { const a = (k * 2.39996) % (Math.PI * 2); return { cx: Math.cos(a), cy: Math.sin(a), v: 0.6 + (k % 5) * 0.25, d0: (k * 53) % 300 }; });

// Los grises (duros) solo caen con misiles: piedra metálica con vetas claras.
const DURO = ['#6E7280', '#D7DCE6'];
function roca(g, m, f = 'monospace') {
  const p = proyectar(m); const [base, borde] = m.duro ? DURO : TONO[m.tam];
  if (p.rad < 1) return;
  g.save(); g.translate(p.x, p.y);
  brillo(g, borde, Math.min(18, 4 + p.rad / 4));
  g.fillStyle = m.golpe ? '#FFFFFF' : base;
  g.beginPath();
  const puntas = 7 + m.tam * 2;
  for (let k = 0; k < puntas; k += 1) {
    const a = (k / puntas) * Math.PI * 2 + (m.forma % 7) * 0.3 + m.z * 3 * (m.forma % 2 ? 1 : -1);
    const rr = p.rad * (0.78 + (((k * 37 + m.forma) % 9) / 30));
    (k ? g.lineTo : g.moveTo).call(g, Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath(); g.fill(); sinBrillo(g);
  // Cráteres y luz desde arriba a la izquierda para que se vean de piedra.
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(p.rad * 0.28, p.rad * 0.22, p.rad * 0.22, 0, 7); g.arc(-p.rad * 0.3, p.rad * 0.3, p.rad * 0.13, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(-p.rad * 0.3, -p.rad * 0.3, p.rad * 0.3, 0, 7); g.fill();
  if (m.duro && p.rad > 6) { g.strokeStyle = 'rgba(230,236,248,.55)'; g.lineWidth = Math.max(1, p.rad / 14); g.beginPath(); g.moveTo(-p.rad * 0.5, -p.rad * 0.1); g.lineTo(p.rad * 0.1, p.rad * 0.15); g.lineTo(p.rad * 0.45, -p.rad * 0.25); g.stroke(); }
  if (m.duro && p.rad > 14) texto(g, null, f, 'MISIL', 0, -p.rad - 8, '#D7DCE6', 9);
  if (m.max > 1 && m.hp < m.max && p.rad > 8) { const w = Math.min(60, p.rad * 1.6); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(-w / 2, p.rad + 5, w, 4); g.fillStyle = borde; g.fillRect(-w / 2, p.rad + 5, (w * m.hp) / m.max, 4); }
  g.restore();
}

function mira(g, p, j, mia, nombre, C, f) {
  const col = COLOR[j % 4]; const t = mia ? 16 : 12;
  brillo(g, col, mia ? 14 : 8); g.strokeStyle = col; g.lineWidth = mia ? 2.5 : 1.8;
  g.beginPath(); g.arc(p.mx, p.my, t, 0, 7); g.stroke();
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(p.mx + a * (t - 5), p.my + b * (t - 5)); g.lineTo(p.mx + a * (t + 6), p.my + b * (t + 6)); g.stroke(); }
  g.fillStyle = col; g.fillRect(p.mx - 1.5, p.my - 1.5, 3, 3); sinBrillo(g);
  if (p.fuego) { g.globalAlpha = 0.35; g.beginPath(); g.arc(p.mx, p.my, t + 4, 0, 7); g.stroke(); g.globalAlpha = 1; }
  texto(g, C, f, mia ? 'TÚ' : nombre.slice(0, 6), p.mx, p.my - t - 12, mia ? '#FFFFFF' : col, 10);
}

export function dibujar(g, e, C, f, yo = 0, nombres = []) {
  const t = e.paso;
  // Espacio de frente.
  const cielo = g.createRadialGradient(CX, CY, 10, CX, CY, 420); cielo.addColorStop(0, e.lluvia > 0 ? '#2A0A14' : '#160A2C'); cielo.addColorStop(1, '#03020A');
  g.fillStyle = cielo; g.fillRect(0, 0, ANCHO, ALTO);
  for (const s of ESTRELLAS) {
    const d = (s.d0 + t * s.v * (e.lluvia > 0 ? 2.2 : 1.4)) % 300; const k = (d * d) / 300;
    const x = CX + s.cx * k; const y = CY + s.cy * k; const tam = 0.6 + d / 120;
    g.fillStyle = d > 200 ? '#F3EAFF' : d > 100 ? '#9A86C8' : '#4A3A70'; g.fillRect(x, y, tam, tam);
  }
  // Meteoros, de los lejanos a los cercanos.
  for (const m of [...e.rocas].sort((a, b) => b.z - a.z)) roca(g, m, f);
  // Rayos del arma común (del cañón de cada artillero a su mira).
  for (const r of e.rayos) {
    const col = COLOR[r.j % 4]; g.globalAlpha = r.vida / 5; brillo(g, col, 12); g.strokeStyle = col; g.lineWidth = r.pego ? 3 : 2;
    g.beginPath(); g.moveTo(r.ox, r.oy); g.lineTo(r.x, r.y); g.stroke(); sinBrillo(g);
    if (r.pego) { g.fillStyle = r.rebota ? '#9AA0AE' : '#FFFFFF'; g.beginPath(); g.arc(r.x, r.y, r.rebota ? 3 : 4, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
  // Misiles con su estela.
  for (const s of e.misiles) {
    const col = COLOR[s.j % 4]; g.strokeStyle = 'rgba(255,216,74,.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(s.ox, s.oy); g.lineTo(s.x, s.y); g.stroke();
    brillo(g, '#FFD84A', 14); g.fillStyle = col; g.beginPath(); g.arc(s.x, s.y, 5, 0, 7); g.fill(); sinBrillo(g);
  }
  for (const s of e.chispas) { g.globalAlpha = s.vida / 26; g.fillStyle = s.fuego ? (s.vida > 14 ? '#FFF1A8' : '#FF5A3D') : s.vida > 12 ? '#FFD84A' : '#FF8A1F'; g.fillRect(s.x - 2, s.y - 2, s.fuego ? 5 : 4, s.fuego ? 5 : 4); }
  g.globalAlpha = 1;
  // Miras de todos (la tuya al final, encima).
  e.jug.forEach((p, j) => { if (j !== yo && !p.fuera) mira(g, p, j, false, nombres[j] || `J${j + 1}`, C, f); }); // fuera: sigue en la nave
  if (e.jug[yo]) mira(g, e.jug[yo], yo, true, '', C, f);
  // Golpe a la nave: la cabina se pone roja un momento.
  if (e.golpe > 0) { g.fillStyle = `rgba(255,60,40,${(e.golpe / 14) * 0.35})`; g.fillRect(0, 0, ANCHO, VISTA); }
  // Marco de la cabina: postes del vidrio y tablero abajo.
  g.fillStyle = '#1A1230';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(26, 0); g.lineTo(10, VISTA - 40); g.lineTo(0, VISTA); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(ANCHO, 0); g.lineTo(ANCHO - 26, 0); g.lineTo(ANCHO - 10, VISTA - 40); g.lineTo(ANCHO, VISTA); g.closePath(); g.fill();
  g.fillRect(0, 0, ANCHO, 8);
  g.fillStyle = '#241A40'; g.beginPath(); g.moveTo(0, VISTA); g.lineTo(40, VISTA - 18); g.lineTo(ANCHO - 40, VISTA - 18); g.lineTo(ANCHO, VISTA); g.lineTo(ANCHO, ALTO); g.lineTo(0, ALTO); g.closePath(); g.fill();
  const dano = 1 - e.casco / e.cascoMax;
  brillo(g, dano > 0.6 ? '#FF5A3D' : C.a2, 10); g.fillStyle = dano > 0.6 ? '#FF5A3D' : C.a2; g.fillRect(40, VISTA - 19, ANCHO - 80, 2); sinBrillo(g);
  // Cañones de cada artillero.
  e.jug.forEach((p, j) => { const [x, y] = CANON[j % 4]; g.fillStyle = COLOR[j % 4]; g.fillRect(x - 6, y - 4, 12, 8); g.fillStyle = '#0B0614'; g.fillRect(x - 2, y - 10, 4, 8); });
  // Casco de la nave.
  texto(g, C, f, 'CASCO', 20, VISTA + 14, C.suave, 10, 'left');
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(70, VISTA + 9, ANCHO - 90, 8);
  g.fillStyle = dano > 0.6 ? ((t >> 3) % 2 ? '#FF5A3D' : '#FFD84A') : C.acento; g.fillRect(70, VISTA + 9, ((ANCHO - 90) * e.casco) / e.cascoMax, 8);
  // Cada artillero: su nombre, sus misiles y su recarga.
  const ancho = (ANCHO - 20) / Math.max(1, e.n);
  e.jug.forEach((p, j) => {
    const x = 10 + ancho * j + ancho / 2; const col = COLOR[j % 4];
    texto(g, C, f, j === yo ? 'TÚ' : (nombres[j] || `J${j + 1}`).slice(0, 7), x, VISTA + 40, j === yo ? '#FFFFFF' : col, 10);
    for (let k = 0; k < MISILES; k += 1) { g.fillStyle = k < p.misiles ? col : 'rgba(255,255,255,.15)'; g.fillRect(x - 17 + k * 13, VISTA + 54, 8, 14); }
    if (p.misiles < MISILES) { g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x - 17, VISTA + 74, 34, 3); g.fillStyle = col; g.fillRect(x - 17, VISTA + 74, 34 * (1 - p.carga / RECARGA), 3); }
    texto(g, C, f, String(p.rotas), x, VISTA + 92, C.suave, 10);
  });
  // Marcador.
  texto(g, C, f, String(e.puntos), 34, 22, C.acento, 18, 'left');
  texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO - 34, 22, C.a2, 13, 'right');
  if (e.lluvia > 0) texto(g, C, f, '¡LLUVIA DE METEOROS!', CX, 52, (t >> 3) % 2 ? '#FF5A3D' : '#FFD84A', 15);
  if (t < 300 && !e.sinAyuda) {
    texto(g, C, f, 'Apunta con el control redondo', CX, 380, C.tinta, 13);
    texto(g, C, f, 'Mantén DISPARAR · MISIL revienta', CX, 402, '#FFFFFF', 13);
    texto(g, C, f, 'Los grandes se parten: no dejes pedazos', CX, 424, C.a2, 13);
  }
}

// Sonido: acompañamiento que sube con el nivel; taiko al romper, efecto al lanzar misiles y al recibir golpes.
const PULSO = 30;
export function sonar(e, audio, yo = 0) {
  const M = musica(audio); if (!M) return;
  const paso = e.paso - 1; const numero = Math.floor(paso / PULSO);
  if (e.oir !== 'oficial' && paso >= 0 && paso % PULSO === 0) M.pulso(numero, 120, Math.min(3, e.nivel - 1 + (e.lluvia > 0 ? 1 : 0)), e.lluvia > 0);
  for (const ev of e.eventos || []) {
    const pan = ev.x !== undefined ? Math.max(-1, Math.min(1, (ev.x - CX) / CX)) * 0.6 : 0;
    if (ev.tipo === 'boom') M.nota('taiko', 2, numero, ev.j === yo ? 'exacto' : 'bien', pan);
    else if (ev.tipo === 'grande' || ev.tipo === 'explota') { M.nota('taiko', 0, numero, 'exacto', pan); if (ev.tipo === 'grande') M.efecto('estrella', numero, pan); }
    else if (ev.tipo === 'misil' && ev.j === yo) M.efecto('moneda', numero);
    else if (ev.tipo === 'lluvia') M.efecto('seccion', numero);
    else if (ev.tipo === 'nivel') M.efecto('larga', numero);
    else if (ev.tipo === 'impacto') M.efecto(ev.tam >= 3 ? 'cortada' : 'fallo', numero, pan);
  }
  if (e.fin) M.efecto('fin', numero);
}
