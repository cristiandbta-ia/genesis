import { ANCHO, ALTO, CARRILES, CANASTA_Y, VITRAL, ESCENAS, CELEBRA, xCarril, centroPane } from './sim.js';
import { brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { musica } from '../../comun/musica.js';

// Colores de vidrio: uno por jugador, translúcidos, con el oro para las piezas doradas.
const VIDRIO = ['#FF3DCB', '#2EE6E6', '#7CFF4F', '#FF8A1F'];
const ORO = '#FFD84A';
const PLOMO = '#0B0614';

// Figuras de los vidrios (dibujo simple con trazos, centradas en x, y con radio r).
export function figura(g, forma, x, y, r) {
  g.beginPath();
  if (forma === 'estrella') {
    [[0, -1], [0.29, -0.4], [0.95, -0.31], [0.47, 0.15], [0.59, 0.81], [0, 0.5], [-0.59, 0.81], [-0.47, 0.15], [-0.95, -0.31], [-0.29, -0.4]]
      .forEach(([a, b], k) => (k ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r)));
    g.closePath();
  } else if (forma === 'luna') {
    g.arc(x, y, r, Math.PI * 0.35, Math.PI * 1.65); g.arc(x + r * 0.45, y, r * 0.78, Math.PI * 1.55, Math.PI * 0.45, true); g.closePath();
  } else if (forma === 'gota') {
    g.moveTo(x, y - r); g.quadraticCurveTo(x + r * 0.95, y + r * 0.1, x, y + r); g.quadraticCurveTo(x - r * 0.95, y + r * 0.1, x, y - r);
  } else if (forma === 'hoja') {
    g.moveTo(x - r * 0.8, y + r * 0.8); g.quadraticCurveTo(x - r * 0.9, y - r * 0.9, x + r * 0.85, y - r * 0.85); g.quadraticCurveTo(x + r * 0.9, y + r * 0.9, x - r * 0.8, y + r * 0.8);
  } else if (forma === 'corazon') {
    g.moveTo(x, y + r * 0.85); g.bezierCurveTo(x - r * 1.3, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.3, y - r * 0.1, x, y + r * 0.85);
  } else {
    g.arc(x, y, r * 0.55, 0, 7);
    for (let k = 0; k < 8; k += 1) { const a = (k * Math.PI) / 4; g.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); g.lineTo(x + Math.cos(a + 0.2) * r, y + Math.sin(a + 0.2) * r); g.lineTo(x + Math.cos(a - 0.2) * r, y + Math.sin(a - 0.2) * r); }
  }
}

function arco(g) {
  const { x, y, ancho, alto } = VITRAL; const r = ancho / 2;
  g.beginPath(); g.moveTo(x, y + alto); g.lineTo(x, y + r * 0.55); g.quadraticCurveTo(x, y, x + r, y - 6); g.quadraticCurveTo(x + ancho, y, x + ancho, y + r * 0.55); g.lineTo(x + ancho, y + alto); g.closePath();
}

export function dibujar(g, e, C, f, yo = 0, nombres = []) {
  const t = e.paso;
  // Fondo: nave de piedra en penumbra, con la luz que entra por el vitral según cuánto se ha llenado.
  const llenos = e.panes.filter((p) => p.lleno).length; const avance = llenos / e.panes.length;
  const cielo = g.createLinearGradient(0, 0, 0, ALTO); cielo.addColorStop(0, '#140A24'); cielo.addColorStop(1, '#07040D');
  g.fillStyle = cielo; g.fillRect(0, 0, ANCHO, ALTO);
  g.globalAlpha = 0.08 + avance * 0.22;
  e.panes.forEach((p, k) => {
    if (!p.lleno) return; const c = centroPane(e.escena, k);
    const rayo = g.createLinearGradient(0, c.y, 0, ALTO); rayo.addColorStop(0, VIDRIO[p.dueno]); rayo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rayo; g.beginPath(); g.moveTo(c.x - c.w / 2, c.y); g.lineTo(c.x + c.w / 2, c.y); g.lineTo(c.x + c.w * 0.9, ALTO); g.lineTo(c.x - c.w * 0.3, ALTO); g.closePath(); g.fill();
  });
  g.globalAlpha = 1;
  // El vitral: marco de piedra, vidrios con plomo y figuras.
  g.save(); arco(g); g.fillStyle = '#1C1030'; g.fill(); g.clip();
  e.panes.forEach((p, k) => {
    const c = centroPane(e.escena, k); const col = VIDRIO[p.dueno]; const mio = p.dueno === yo;
    if (p.lleno) {
      const hace = t - p.lleno; const pulso = hace < 30 ? 1 - hace / 30 : 0;
      g.globalAlpha = 0.62 + pulso * 0.38; g.fillStyle = col; g.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h); g.globalAlpha = 1;
      const luz = g.createRadialGradient(c.x, c.y, 2, c.x, c.y, c.w * 0.7); luz.addColorStop(0, 'rgba(255,255,255,.55)'); luz.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = luz; g.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      brillo(g, '#FFFFFF', 8 + pulso * 20); g.fillStyle = 'rgba(255,255,255,.85)'; figura(g, p.forma, c.x, c.y, Math.min(c.w, c.h) * 0.3); g.fill(); sinBrillo(g);
    } else {
      g.fillStyle = mio ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.025)'; g.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      g.strokeStyle = col; g.globalAlpha = mio ? 0.95 : 0.35; g.lineWidth = mio ? 2.5 : 1.5; g.setLineDash(mio ? [] : [4, 4]);
      figura(g, p.forma, c.x, c.y, Math.min(c.w, c.h) * 0.3); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    g.strokeStyle = PLOMO; g.lineWidth = 4; g.strokeRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
  });
  // Rosetón de arriba: se enciende con el avance.
  const { x, y, ancho } = VITRAL; const ro = { x: x + ancho / 2, y: y + 22 };
  g.globalAlpha = 0.3 + avance * 0.7; brillo(g, ORO, 6 + avance * 24); g.fillStyle = ORO; figura(g, 'sol', ro.x, ro.y, 16); g.fill(); sinBrillo(g); g.globalAlpha = 1;
  g.restore();
  arco(g); g.strokeStyle = '#3A2A55'; g.lineWidth = 8; g.stroke(); g.strokeStyle = PLOMO; g.lineWidth = 3; g.stroke();
  texto(g, C, f, `${ESCENAS[e.escena].nombre.toUpperCase()} · ${e.escena + 1}/${ESCENAS.length}`, ANCHO / 2, 12, C.suave, 13);
  texto(g, C, f, String(e.puntos), 12, 10, C.acento, 18, 'left');
  // Lo que te falta: tus figuras pendientes.
  const mias = e.panes.filter((p) => !p.lleno && p.dueno === yo);
  texto(g, C, f, mias.length ? `Te faltan ${mias.length}` : '¡Tu parte está lista! Atrapa doradas', ANCHO / 2, VITRAL.y + VITRAL.alto + 10, mias.length ? VIDRIO[yo] : ORO, 13);
  // Piezas que caen: vidrio con figura; las que no sirven rebotan y se desvanecen.
  for (const o of e.objs) {
    const ox = xCarril(o.c) + (o.rebote ? (t - o.rebote) * 1.5 * (o.c < 3 ? -1 : 1) : 0);
    const oy = o.rebote ? CANASTA_Y - 20 - (t - o.rebote) * 1.2 : o.y;
    g.globalAlpha = o.rebote ? Math.max(0, 1 - (t - o.rebote) / 40) : 1;
    const col = o.oro ? ORO : VIDRIO[o.color]; const sirve = o.oro || o.color === yo;
    brillo(g, col, sirve ? 14 : 4);
    g.fillStyle = col; g.globalAlpha *= sirve ? 0.9 : 0.45;
    g.beginPath(); g.moveTo(ox, oy - 17); g.lineTo(ox + 15, oy - 4); g.lineTo(ox + 9, oy + 15); g.lineTo(ox - 10, oy + 14); g.lineTo(ox - 15, oy - 5); g.closePath(); g.fill();
    sinBrillo(g); g.globalAlpha = o.rebote ? Math.max(0, 1 - (t - o.rebote) / 40) : 1;
    g.fillStyle = 'rgba(255,255,255,.9)'; figura(g, o.oro ? 'sol' : o.forma, ox, oy, 8); g.fill();
    g.globalAlpha = 1;
  }
  // Canastas: un marco de plomo del color de cada quien.
  const usados = {};
  e.carriles.forEach((c, j) => {
    const k = usados[Math.round(c)] = (usados[Math.round(c)] || 0) + 1; const cx = xCarril(c), cy = CANASTA_Y + (k - 1) * 9;
    brillo(g, VIDRIO[j], j === yo ? 18 : 6); g.strokeStyle = VIDRIO[j]; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx - 24, cy - 14); g.lineTo(cx - 18, cy + 8); g.lineTo(cx + 18, cy + 8); g.lineTo(cx + 24, cy - 14); g.stroke(); sinBrillo(g);
    if (j === yo) texto(g, C, f, nombres[j] ? 'TÚ' : 'TÚ', cx, cy + 12, C.tinta, 10);
  });
  // Celebración al completar un vitral.
  if (e.celebra > 0) {
    const hace = CELEBRA - e.celebra;
    g.globalAlpha = Math.min(1, hace / 30) * 0.35; g.fillStyle = '#FFF6D8'; g.fillRect(0, 0, ANCHO, ALTO); g.globalAlpha = 1;
    texto(g, C, f, `¡${ESCENAS[e.escena].nombre.toUpperCase()} COMPLETO!`, ANCHO / 2, 370, ORO, 20);
    if (e.ultimoBono) texto(g, C, f, `Bono por rapidez +${e.ultimoBono}`, ANCHO / 2, 400, C.tinta, 14);
  }
  if (t < 200) {
    texto(g, C, f, 'Atrapa los vidrios de tu color', ANCHO / 2, 380, VIDRIO[yo], 16);
    texto(g, C, f, 'con las figuras que te faltan', ANCHO / 2, 402, VIDRIO[yo], 16);
    texto(g, C, f, 'Si se te escapa uno, no pasa nada', ANCHO / 2, 432, C.suave, 13);
    texto(g, C, f, 'Las doradas llenan el vidrio de quien más le falta', ANCHO / 2, 452, ORO, 12);
  }
}

// Música: un vitral tranquilo. El acompañamiento crece con el avance y cada vidrio que se llena
// suena con el instrumento de su dueño; el vitral completo trae campana y acorde.
const INSTRUMENTO = ['koto', 'shaku', 'bajo', 'taiko'];
const PULSO = 42; // pasos por pulso (unos 86 por minuto)
export function sonar(e, audio, yo = 0) {
  const M = musica(audio); if (!M) return;
  const paso = e.paso - 1; const numero = Math.floor(paso / PULSO);
  const avance = e.panes.filter((p) => p.lleno).length / e.panes.length;
  if (e.oir !== 'oficial' && paso >= 0 && paso % PULSO === 0) M.pulso(numero, 3600 / PULSO, Math.min(3, Math.floor(avance * 3.2)), false);
  for (const ev of e.eventos || []) {
    const pan = ev.k !== undefined ? (centroPane(e.escena, ev.k).x / ANCHO - 0.5) * 1.2 : 0;
    if (ev.tipo === 'pieza') M.nota(INSTRUMENTO[ev.dueno % 4], 1 + (ev.k % 4), numero, ev.j === yo ? 'exacto' : 'bien', pan);
    else if (ev.tipo === 'oro') { M.efecto('moneda', numero, pan); M.nota(INSTRUMENTO[ev.dueno % 4], 3, numero, 'exacto', pan); }
    else if (ev.tipo === 'rebote' && ev.j === yo) M.efecto('fallo', numero, 0);
    else if (ev.tipo === 'vitral') M.efecto('estrella', numero, 0);
    else if (ev.tipo === 'escena') M.efecto('seccion', numero, 0);
  }
  if (e.fin) M.efecto('fin', numero);
}
