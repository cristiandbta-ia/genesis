// Tripulación 2 · La nave: dibujo desde arriba con el techo quitado (como la prueba de concepto).
// Solo dibuja: lo que pasa en la partida lo decide sim.js. Aquí sí se puede usar seno y coseno.
import { ANCHO, ALTO, CUARTOS, LISTA, PASILLO_X, PASILLO, TORRETAS, urgente } from './sim.js';
import { brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { musica } from '../../comun/musica.js';

const COLOR = ['#FF3DCB', '#2EE6E6', '#7CFF4F', '#FF8A1F'];
const ESTRELLAS = Array.from({ length: 90 }, (_, k) => ({ x: (k * 97) % ANCHO, y: (k * 53) % ALTO, v: 0.6 + (k % 3) * 0.9 }));
const QUE = { piloto: 'Avanza ×2 y esquiva', radar: 'Ve los meteoros a tiempo', comedor: 'Recupera tu aguante', electrico: 'Recarga la energía', trajes: 'Tapa las fugas', artilleria: 'Las torretas disparan', mecanico: 'Enfría el reactor' };
// Lo que dice dentro de cada cuarto (corto, para que quepa en el teléfono).
const CORTO = { radar: 'VE METEOROS', comedor: 'DESCANSA', electrico: 'DA ENERGÍA', trajes: 'TAPA FUGAS', mecanico: 'ENFRÍA EL REACTOR' };
const TITULO = { piloto: 'PUENTE', radar: 'RADAR', comedor: 'COMEDOR', electrico: 'ELÉCTRICO', trajes: 'TRAJES', artilleria: 'ARTILLERÍA', mecanico: 'REACTOR' };
// Puerta de cada cuarto hacia el pasillo (los demás cuartos los cruza el pasillo).
const PUERTA = { radar: 'der', electrico: 'der', comedor: 'izq', trajes: 'izq' };
// Restos que flotan cuando falla la gravedad.
const RESTOS = Array.from({ length: 14 }, (_, k) => ({ x: 70 + ((k * 61) % 220), y: 120 + ((k * 83) % 420), f: k * 0.7, c: ['#8FD3FF', '#FFD84A', '#C59BFF', '#7CFF4F'][k % 4] }));
const CASCO_PUNTOS = [[180, 58], [262, 92], [312, 270], [342, 380], [330, 500], [288, 584], [72, 584], [30, 500], [18, 380], [48, 270], [98, 92]];

function barra(g, C, f, x, y, w, nombre, valor, color, alerta, t) {
  texto(g, C, f, nombre, x, y, alerta && (t >> 3) % 2 ? '#FF5A3D' : C.suave, 10, 'left');
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y + 13, w, 7);
  const v = Math.max(0, Math.min(100, valor));
  if (!alerta) brillo(g, color, 6);
  g.fillStyle = alerta ? '#FF5A3D' : color; g.fillRect(x, y + 13, (w * v) / 100, 7); sinBrillo(g);
}

// Íconos de cada estación, dibujados con líneas (miden unos 12).
function icono(g, k, x, y, color, t, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 1.6; g.beginPath();
  if (k === 'piloto') { g.arc(0, 0, 6, 0, 7); g.moveTo(-6, 0); g.lineTo(6, 0); g.moveTo(0, 0); g.lineTo(0, 6); g.stroke(); }
  else if (k === 'radar') { g.arc(0, 0, 6, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 3, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t / 12) * 6, Math.sin(t / 12) * 6); g.stroke(); }
  else if (k === 'comedor') { g.arc(0, 1, 5, 0, Math.PI); g.lineTo(-5, 1); g.stroke(); g.beginPath(); g.moveTo(-2, -2); g.lineTo(-2, -6); g.moveTo(2, -2); g.lineTo(2, -6); g.stroke(); }
  else if (k === 'electrico') { g.moveTo(2, -7); g.lineTo(-4, 1); g.lineTo(0, 1); g.lineTo(-2, 7); g.lineTo(4, -1); g.lineTo(0, -1); g.closePath(); g.fill(); }
  else if (k === 'trajes') { g.arc(0, -1, 6, 0, 7); g.stroke(); g.beginPath(); g.rect(-3.5, -3, 7, 4); g.stroke(); g.beginPath(); g.moveTo(-5, 5); g.lineTo(-6, 7); g.moveTo(5, 5); g.lineTo(6, 7); g.stroke(); }
  else if (k === 'artilleria') { g.arc(0, 0, 5, 0, 7); g.moveTo(-8, 0); g.lineTo(-3, 0); g.moveTo(3, 0); g.lineTo(8, 0); g.moveTo(0, -8); g.lineTo(0, -3); g.moveTo(0, 3); g.lineTo(0, 8); g.stroke(); }
  else if (k === 'mecanico') { g.arc(0, 0, 6, 0, 7); g.stroke(); for (let a = 0; a < 3; a += 1) { const r = t / 10 + (a * Math.PI * 2) / 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(r) * 5, Math.sin(r) * 5); g.stroke(); } }
  g.restore();
}

function flecha(g, x, y, ang, color) {
  g.save(); g.translate(x, y); g.rotate(ang); brillo(g, color, 10); g.fillStyle = color;
  g.beginPath(); g.moveTo(10, 0); g.lineTo(-4, -7); g.lineTo(-1, 0); g.lineTo(-4, 7); g.closePath(); g.fill(); sinBrillo(g); g.restore();
}

// Lo que muestra el anillo mientras operas (0 a 1), o null para un giro.
function progreso(e, k, p) {
  if (e.fuegos[k]) return 1 - e.fuegos[k] / 90;
  if (k === 'electrico') return e.energia / 100;
  if (k === 'mecanico') return 1 - e.calor / 100;
  if (k === 'comedor') return p.aguante / 100;
  if (k === 'trajes') return e.fuga > 0 ? 1 - e.fuga / 150 : e.oxigeno / 100;
  return null;
}

// Tutorial de tres pasos en la primera partida de este teléfono.
const CLAVE = 'genesis-nave-tutorial';
let tuto = null;
function visto() { try { return localStorage.getItem(CLAVE) === '1'; } catch (_) { return true; } }
function guardar() { try { localStorage.setItem(CLAVE, '1'); } catch (_) {} }
function tutorial(e, p) {
  if (e.paso <= 2 && (!tuto || tuto.inicio !== e.r)) tuto = visto() ? null : { inicio: e.r, paso: 1, desde: [p.x, p.y], hasta: 0 };
  if (!tuto) return null;
  if (tuto.paso === 1 && Math.abs(p.x - tuto.desde[0]) + Math.abs(p.y - tuto.desde[1]) > 40) tuto.paso = 2;
  if (tuto.paso === 2 && p.hizo + p.reparo > 90) { tuto.paso = 3; tuto.hasta = e.paso + 420; }
  if (tuto.paso === 3 && e.paso > tuto.hasta) { guardar(); tuto = null; return null; }
  return [
    ['1 DE 3 · CAMINA', 'Mueve el control redondo o toca otro cuarto'],
    ['2 DE 3 · OPERA', 'Párate en un cuarto y mantén USAR'],
    ['3 DE 3 · LO QUE URGE', 'Sigue la flecha: fuego, fugas, calor, energía'],
  ][tuto.paso - 1];
}

export function dibujar(g, e, C, f, yo = 0, nombres = []) {
  const t = e.paso; const yoP = e.jug[yo];
  // Espacio: las estrellas pasan más rápido con piloto; rojo durante la lluvia.
  g.fillStyle = e.lluvia > 0 ? '#16050F' : '#05030D'; g.fillRect(0, 0, ANCHO, ALTO);
  for (const s of ESTRELLAS) { const y = (s.y + t * s.v * (e.activos.piloto ? 2 : 1)) % ALTO; const veloz = s.v > 1.5 && e.activos.piloto; g.fillStyle = s.v > 1.5 ? '#F3EAFF' : '#5A4A80'; g.fillRect(s.x, y, 1.5, veloz ? 5 : 1.5); }
  g.save();
  // El golpe de un meteoro sacude la nave.
  if (e.golpe > 0) g.translate(Math.sin(t * 2.3) * e.golpe * 0.35, Math.cos(t * 1.7) * e.golpe * 0.25);
  // Motores: llamas que crecen con piloto.
  const largo = (e.activos.piloto ? 34 : 18) + ((t >> 1) % 4) * 3;
  for (const mx of [120, 240]) {
    const gr = g.createLinearGradient(0, 584, 0, 584 + largo); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.3, '#2EE6E6'); gr.addColorStop(1, 'rgba(46,230,230,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(mx - 14, 584); g.lineTo(mx, 584 + largo); g.lineTo(mx + 14, 584); g.closePath(); g.fill();
  }
  // Casco con placas y brillo violeta.
  g.beginPath(); CASCO_PUNTOS.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  const fondo = g.createLinearGradient(0, 60, 0, 590); fondo.addColorStop(0, '#241A42'); fondo.addColorStop(1, '#150F28');
  g.fillStyle = fondo; g.fill();
  brillo(g, e.golpe ? '#FF5A3D' : '#9B6BFF', 14); g.strokeStyle = e.golpe ? '#FF5A3D' : '#8A63D2'; g.lineWidth = 3; g.stroke(); sinBrillo(g);
  g.strokeStyle = 'rgba(155,107,255,.12)'; g.lineWidth = 1;
  for (let y = 120; y < 580; y += 46) { g.beginPath(); g.moveTo(40, y); g.lineTo(320, y); g.stroke(); }
  // Pasillo central con luces que corren.
  g.fillStyle = '#120C20'; g.fillRect(PASILLO_X - 14, PASILLO[0], 28, PASILLO[1] - PASILLO[0]);
  g.fillStyle = 'rgba(46,230,230,.22)'; for (let y = PASILLO[0] + 6; y < PASILLO[1]; y += 18) g.fillRect(PASILLO_X - 1, y + ((t >> 1) % 18), 2, 6);
  // Grietas de los meteoros que pegaron.
  for (const m of e.marcas || []) {
    g.globalAlpha = Math.min(1, m.vida / 90); brillo(g, '#FF8A1F', 8); g.strokeStyle = '#FFB36B'; g.lineWidth = 1.5; g.beginPath();
    for (let k = 0; k < 4 + m.tam * 2; k += 1) { const a = k * 1.7 + m.x; g.moveTo(m.x, m.y); g.lineTo(m.x + Math.cos(a) * (6 + m.tam * 5), m.y + Math.sin(a) * (6 + m.tam * 5)); }
    g.stroke(); sinBrillo(g); g.globalAlpha = 1;
  }
  const meta = yoP ? (e.urgente ? e.urgente(e, yo) : urgente(e, yo)) : null;
  // Cuartos: piso con baldosas, puerta al pasillo, consola con su ícono; se iluminan cuando alguien los opera.
  for (const k of LISTA) {
    const c = CUARTOS[k]; const activo = e.activos[k]; const fuego = e.fuegos[k];
    g.fillStyle = fuego ? ((t >> 3) % 2 ? '#3A1216' : '#2A0C10') : activo ? '#2C2150' : '#1E1738'; g.fillRect(c.x, c.y, c.w, c.h);
    g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 1;
    for (let x = c.x + 12; x < c.x + c.w; x += 12) { g.beginPath(); g.moveTo(x, c.y); g.lineTo(x, c.y + c.h); g.stroke(); }
    for (let y = c.y + 12; y < c.y + c.h; y += 12) { g.beginPath(); g.moveTo(c.x, y); g.lineTo(c.x + c.w, y); g.stroke(); }
    if (activo) { g.fillStyle = c.color; g.globalAlpha = 0.07 + 0.04 * ((t >> 4) % 2); g.fillRect(c.x, c.y, c.w, c.h); g.globalAlpha = 1; }
    const marcado = meta === k && (!yoP || yoP.cuarto !== k);
    g.strokeStyle = fuego ? '#FF5A3D' : c.color; g.globalAlpha = activo || fuego || marcado ? 1 : 0.5; g.lineWidth = marcado ? 3 : 2;
    if (activo || marcado) brillo(g, marcado ? '#FFFFFF' : c.color, marcado ? 8 + ((t >> 3) % 2) * 8 : 10);
    g.strokeRect(c.x, c.y, c.w, c.h); sinBrillo(g); g.globalAlpha = 1;
    // Puerta hacia el pasillo.
    const lado = PUERTA[k]; const py = c.y + c.h / 2;
    if (lado) { const px = lado === 'der' ? c.x + c.w : c.x; g.fillStyle = '#120C20'; g.fillRect(px - 2, py - 10, 4, 20); g.fillStyle = c.color; g.fillRect(px - 2, py - 11, 4, 2); g.fillRect(px - 2, py + 9, 4, 2); }
    else { g.fillStyle = '#120C20'; if (k !== 'piloto') g.fillRect(PASILLO_X - 12, c.y - 2, 24, 4); g.fillRect(PASILLO_X - 12, c.y + c.h - 2, 24, 4); }
    // Nombre con su ícono, arriba a la izquierda.
    icono(g, k, c.x + 11, c.y + 11, fuego ? '#FF5A3D' : c.color, t, 0.85);
    texto(g, C, f, TITULO[k], c.x + 21, c.y + 6, fuego ? '#FF5A3D' : c.color, 10, 'left');
    // Consola: tablero con pantalla del color del cuarto, a la derecha de donde se para el tripulante.
    const [sx, sy] = c.estacion; const cx = sx + 14; const cy = sy - 9;
    g.fillStyle = '#0C0818'; g.fillRect(cx, cy, 18, 18); g.strokeStyle = activo ? c.color : 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.strokeRect(cx, cy, 18, 18);
    if (activo) brillo(g, c.color, 8);
    icono(g, k, cx + 9, cy + 9, activo ? c.color : 'rgba(243,234,255,.35)', t, 0.6); sinBrillo(g);
    g.fillStyle = (t >> 4) % 2 && activo ? '#7CFF4F' : '#3A2D5C'; g.fillRect(cx + 2, cy + 20, 3, 2); g.fillStyle = (t >> 5) % 2 ? '#FF3DCB' : '#3A2D5C'; g.fillRect(cx + 8, cy + 20, 3, 2);
    if (fuego) {
      // Llamas y humo; la barra verde es lo que ya se apagó.
      for (let q = 0; q < 4; q += 1) {
        const fx = c.x + 14 + q * ((c.w - 28) / 3); const fy = c.y + c.h - 12; const h = 9 + ((t + q * 5) % 8);
        brillo(g, '#FF5A3D', 10); g.fillStyle = (t + q * 5) % 10 < 5 ? '#FF8A1F' : '#FFD84A';
        g.beginPath(); g.moveTo(fx - 6, fy + 8); g.quadraticCurveTo(fx - 4, fy - h / 2, fx, fy - h); g.quadraticCurveTo(fx + 4, fy - h / 2, fx + 6, fy + 8); g.closePath(); g.fill(); sinBrillo(g);
        const hy = (t * 0.6 + q * 13) % 34; g.globalAlpha = 0.35 * (1 - hy / 34); g.fillStyle = '#B9AFC9'; g.beginPath(); g.arc(fx + Math.sin((t + q * 9) / 9) * 4, fy - 10 - hy, 4 + hy / 6, 0, 7); g.fill(); g.globalAlpha = 1;
      }
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(c.x + 8, c.y + c.h - 5, c.w - 16, 4); g.fillStyle = '#7CFF4F'; g.fillRect(c.x + 8, c.y + c.h - 5, ((c.w - 16) * (90 - fuego)) / 90, 4);
      texto(g, C, f, '¡FUEGO! MANTÉN USAR', c.x + c.w / 2, c.y + 22, '#FFD84A', 9);
    } else if (CORTO[k]) texto(g, C, f, CORTO[k], c.x + c.w / 2, c.y + c.h - 14, 'rgba(243,234,255,.6)', 9);
  }
  // Fuga de oxígeno: chorro de aire que sale por el casco.
  if (e.fuga > 0 && e.fugaEn) {
    const [fx, fy] = e.fugaEn; const sale = fx < ANCHO / 2 ? -1 : 1;
    for (let q = 0; q < 10; q += 1) { const d = (t * 1.6 + q * 9) % 60; g.globalAlpha = 0.7 * (1 - d / 60); g.fillStyle = '#CDEBFF'; g.beginPath(); g.arc(fx + sale * d, fy + Math.sin(q * 1.3 + t / 7) * d * 0.25, 1.5 + d / 18, 0, 7); g.fill(); }
    g.globalAlpha = 1; brillo(g, '#8FD3FF', 12); g.strokeStyle = (t >> 3) % 2 ? '#8FD3FF' : '#FFFFFF'; g.lineWidth = 2; g.beginPath(); g.arc(fx, fy, 7, 0, 7); g.stroke(); sinBrillo(g);
    texto(g, C, f, 'FUGA', fx, fy - 22, '#8FD3FF', 9);
  }
  // Falla de gravedad: cosas sueltas flotando.
  if (e.gravedad > 0) {
    for (const r of RESTOS) { const x = r.x + Math.sin(t / 40 + r.f) * 14; const y = r.y + Math.cos(t / 33 + r.f) * 12; g.save(); g.translate(x, y); g.rotate(t / 50 + r.f); g.fillStyle = r.c; g.globalAlpha = 0.75; g.fillRect(-3, -2, 6, 4); g.restore(); }
    g.globalAlpha = 1;
  }
  // Torretas: giran hacia su último disparo.
  TORRETAS.forEach(([x, y], k) => {
    const listo = e.activos.artilleria && e.energia > 0; const r = e.rayos.find((q) => q.ox === x && q.oy === y);
    const ang = r ? Math.atan2(r.y - y, r.x - x) : -Math.PI / 2 + (k % 2 ? 0.4 : -0.4);
    g.fillStyle = '#2A2048'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill();
    g.strokeStyle = listo ? '#FF3DCB' : '#4A3A70'; g.lineWidth = 2; g.stroke();
    g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = listo ? '#FF3DCB' : '#4A3A70'; g.fillRect(2, -2, 12, 4); g.restore();
  });
  // Meteoros (sin radar se ven tenues hasta que están cerca).
  const radar = e.activos.radar && e.energia > 0;
  for (const m of e.meteoros) {
    const cerca = m.y > 40 && m.x > 20 && m.x < ANCHO - 20; const r = 7 + m.tam * 4;
    g.globalAlpha = radar ? 1 : cerca ? 0.85 : 0.25;
    g.strokeStyle = 'rgba(255,138,31,.35)'; g.lineWidth = r; g.lineCap = 'round'; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - m.dx * 8, m.y - m.dy * 8); g.stroke(); g.lineCap = 'butt';
    brillo(g, '#FF5A3D', 8); g.fillStyle = m.golpe ? '#FFFFFF' : m.tam === 2 ? '#B0583A' : '#8A6A5A';
    g.beginPath(); for (let k = 0; k < 8; k += 1) { const a = (k * Math.PI) / 4 + m.id; const rr = r * (0.8 + ((m.id + k) % 3) * 0.12); g.lineTo(m.x + Math.cos(a) * rr, m.y + Math.sin(a) * rr); } g.closePath(); g.fill(); sinBrillo(g);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(m.x - r * 0.25, m.y - r * 0.2, r * 0.28, 0, 7); g.fill();
    if (radar) { g.strokeStyle = '#7CFF4F'; g.lineWidth = 1; const q = r + 5; g.beginPath(); g.moveTo(m.x - q, m.y - q + 5); g.lineTo(m.x - q, m.y - q); g.lineTo(m.x - q + 5, m.y - q); g.moveTo(m.x + q - 5, m.y + q); g.lineTo(m.x + q, m.y + q); g.lineTo(m.x + q, m.y + q - 5); g.stroke(); }
    g.globalAlpha = 1;
  }
  for (const r of e.rayos) { g.globalAlpha = r.vida / 6; brillo(g, '#FF3DCB', 12); g.strokeStyle = '#FFB3EC'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(r.ox, r.oy); g.lineTo(r.x, r.y); g.stroke(); sinBrillo(g); }
  g.globalAlpha = 1;
  for (const s of e.chispas) { g.globalAlpha = s.vida / 20; g.fillStyle = s.vida > 10 ? '#FFD84A' : '#FF8A1F'; g.fillRect(s.x - 2, s.y - 2, 4, 4); }
  g.globalAlpha = 1;
  // Tripulantes: un círculo de su color con visor; el tuyo con borde blanco y su destino marcado.
  e.jug.forEach((p, j) => {
    const col = COLOR[j % 4]; const mio = j === yo;
    const flota = e.gravedad > 0 ? Math.sin(t / 14 + j) * 3 : 0; const x = p.x; const y = p.y + flota;
    if (mio && (Math.abs(p.meta[0] - p.x) > 3 || Math.abs(p.meta[1] - p.y) > 3)) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([3, 4]); g.beginPath(); g.arc(p.meta[0], p.meta[1], 8, 0, 7); g.stroke(); g.setLineDash([]); }
    // Anillo que se llena mientras opera la estación.
    if (p.usar && CUARTOS[p.cuarto]) {
      const v = progreso(e, p.cuarto, p); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.stroke();
      brillo(g, col, 8); g.strokeStyle = e.fuegos[p.cuarto] ? '#7CFF4F' : CUARTOS[p.cuarto].color; g.beginPath();
      if (v === null) g.arc(x, y, 14, t / 8, t / 8 + 1.6); else g.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, Math.min(1, v)));
      g.stroke(); sinBrillo(g);
    }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(p.x, p.y + 8, 7, 2.5, 0, 0, 7); g.fill();
    brillo(g, col, mio ? 12 : 6); g.fillStyle = col; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); sinBrillo(g);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - 4, y - 3, 8, 3); // visor del casco
    if (mio) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.stroke(); }
    const etiqueta = mio ? 'TÚ' : (nombres[j] || `J${j + 1}`).slice(0, 7);
    texto(g, C, f, p.aguante < 20 ? `${etiqueta} · cansado` : etiqueta, x, y + 15, p.aguante < 20 ? '#FFD84A' : mio ? '#FFFFFF' : col, 9);
  });
  // Flecha hacia lo que más urge, si no estás ahí.
  if (yoP && meta && yoP.cuarto !== meta) {
    const [tx, ty] = CUARTOS[meta].estacion; const ang = Math.atan2(ty - yoP.y, tx - yoP.x); const d = 24 + ((t >> 2) % 6);
    flecha(g, yoP.x + Math.cos(ang) * d, yoP.y + Math.sin(ang) * d, ang, '#FFFFFF');
  }
  g.restore();
  if (e.golpe > 0) { g.fillStyle = `rgba(255,60,40,${(e.golpe / 14) * 0.25})`; g.fillRect(0, 0, ANCHO, ALTO); }
  if (e.gravedad > 0) { g.fillStyle = 'rgba(155,107,255,.06)'; g.fillRect(0, 0, ANCHO, ALTO); }
  // Medidores de la nave arriba.
  g.fillStyle = 'rgba(5,3,13,.88)'; g.fillRect(0, 0, ANCHO, 54);
  barra(g, C, f, 10, 5, 78, 'CASCO', e.casco, '#7CFF4F', e.casco < 30, t);
  barra(g, C, f, 96, 5, 78, 'ENERGÍA', e.energia, '#FFD84A', e.energia < 20, t);
  barra(g, C, f, 182, 5, 78, 'OXÍGENO', e.oxigeno, '#8FD3FF', e.oxigeno < 30, t);
  barra(g, C, f, 268, 5, 82, 'CALOR', e.calor, '#FF8A1F', e.calor > 80, t);
  texto(g, C, f, `${e.puntos} PTS`, 10, 34, C.acento, 13, 'left');
  texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO - 10, 34, C.a2, 12, 'right');
  const aviso = (e.avisoNave && e.avisoNave(e, yo)) || (e.lluvia > 0 ? '¡LLUVIA DE METEOROS!' : e.fuga > 0 ? '¡FUGA! · A TRAJES' : e.gravedad > 0 ? 'SIN GRAVEDAD · más lentos' : e.calor > 85 ? '¡REACTOR CALIENTE!' : e.energia <= 0 ? 'SIN ENERGÍA' : e.casco < 30 ? '¡CASCO CRÍTICO!' : '');
  if (aviso) texto(g, C, f, aviso, ANCHO / 2, 34, (t >> 3) % 2 ? '#FF5A3D' : '#FFD84A', 12);
  // Primera partida: tutorial de 3 pasos en la barra de abajo; después, solo un recordatorio al inicio.
  const paso = yoP && t > 0 && !e.fin ? tutorial(e, yoP) : null;
  if (paso) {
    g.fillStyle = 'rgba(5,3,13,.94)'; g.fillRect(0, ALTO - 48, ANCHO, 48); g.fillStyle = C.a2; g.fillRect(0, ALTO - 48, ANCHO, 2);
    texto(g, C, f, paso[0], ANCHO / 2, ALTO - 41, C.a2, 11); texto(g, C, f, paso[1], ANCHO / 2, ALTO - 24, '#FFFFFF', 10);
  } else if (t > 0 && t < 300) {
    texto(g, C, f, 'Camina y mantén USAR en cada cuarto', ANCHO / 2, 60, '#FFFFFF', 10);
  }
  // Tu tripulante abajo: dónde estás y qué hace ese cuarto.
  if (yoP && !paso) {
    g.fillStyle = 'rgba(5,3,13,.88)'; g.fillRect(0, ALTO - 48, ANCHO, 48);
    barra(g, C, f, 10, ALTO - 42, 100, 'TU AGUANTE', yoP.aguante, '#C59BFF', yoP.aguante < 20, t);
    const c = CUARTOS[yoP.cuarto];
    const accion = c ? (e.fuegos[yoP.cuarto] ? (yoP.usar ? 'apagando' : 'mantén USAR') : yoP.usar ? 'operando' : 'mantén USAR') : '';
    texto(g, C, f, c ? `${TITULO[yoP.cuarto]} · ${accion}` : 'PASILLO', 122, ALTO - 42, c ? c.color : C.suave, 11, 'left');
    texto(g, C, f, c ? (e.fuegos[yoP.cuarto] ? 'Apaga el fuego para que funcione' : (e.queCuarto && e.queCuarto(e, yo, yoP.cuarto)) || QUE[yoP.cuarto]) : meta ? `Ve a ${TITULO[meta]}: sigue la flecha` : 'Toca un cuarto o usa el control', 122, ALTO - 25, C.tinta, 10, 'left');
  }
  // Fin: la nave se apaga.
  if (e.fin) {
    g.fillStyle = 'rgba(5,3,13,.72)'; g.fillRect(0, 0, ANCHO, ALTO);
    brillo(g, '#FF5A3D', 16); texto(g, C, f, e.casco <= 0 ? 'NAVE DESTRUIDA' : 'VIAJE COMPLETO', ANCHO / 2, 250, '#FF5A3D', 22); sinBrillo(g);
    texto(g, C, f, `${e.puntos} PUNTOS · NIVEL ${e.nivel}`, ANCHO / 2, 288, '#FFFFFF', 14);
    const s = Math.floor(t / 60); texto(g, C, f, `Aguantaron ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, ANCHO / 2, 310, C.a2, 12);
  }
}

// Sonido: pulso de fondo; golpe al recibir meteoros, taiko al romperlos, alarma en los eventos,
// un toque cuando empiezas a operar y aviso cuando el casco está crítico.
const PULSO = 36;
let antes = { usar: false, cuarto: null };
export function sonar(e, audio, yo = 0) {
  const M = musica(audio); if (!M) return;
  const paso = e.paso - 1; const numero = Math.floor(paso / PULSO);
  if (e.oir !== 'oficial' && paso >= 0 && paso % PULSO === 0) {
    M.pulso(numero, 100, Math.min(3, e.nivel - 1 + (e.lluvia > 0 ? 1 : 0)), e.lluvia > 0);
    if (e.casco < 30 && numero % 2 === 0) M.efecto('fallo', numero);
  }
  const p = e.jug[yo];
  if (p && e.oir !== 'oficial') {
    if (p.usar && CUARTOS[p.cuarto] && (!antes.usar || antes.cuarto !== p.cuarto)) M.efecto('larga', numero, (p.x - ANCHO / 2) / ANCHO);
    antes = { usar: p.usar, cuarto: p.cuarto };
  }
  for (const ev of e.eventos || []) {
    const pan = ev.x !== undefined ? Math.max(-1, Math.min(1, (ev.x - ANCHO / 2) / (ANCHO / 2))) * 0.6 : 0;
    if (ev.tipo === 'boom') M.nota('taiko', 2, numero, 'bien', pan);
    else if (ev.tipo === 'impacto') M.efecto(ev.tam === 2 ? 'cortada' : 'fallo', numero, pan);
    else if (ev.tipo === 'esquiva') M.efecto('larga', numero, pan);
    else if (ev.tipo === 'lluvia' || ev.tipo === 'fuga' || ev.tipo === 'gravedad' || ev.tipo === 'fuego') M.efecto('seccion', numero);
    else if (ev.tipo === 'reparado' || ev.tipo === 'fuga-tapada') M.efecto('estrella', numero);
    else if (ev.tipo === 'nivel') M.efecto('nivel', numero);
  }
  if (e.fin) M.efecto('fin', numero);
}
