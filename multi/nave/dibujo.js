// Tripulación 2 · La nave: dibujo desde arriba con el techo quitado (como la prueba de concepto).
import { ANCHO, ALTO, CUARTOS, LISTA, PASILLO_X, PASILLO, TORRETAS } from './sim.js';
import { brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { musica } from '../../comun/musica.js';

const COLOR = ['#FF3DCB', '#2EE6E6', '#7CFF4F', '#FF8A1F'];
const ESTRELLAS = Array.from({ length: 90 }, (_, k) => ({ x: (k * 97) % ANCHO, y: (k * 53) % ALTO, v: 0.6 + (k % 3) * 0.9 }));
const QUE = { piloto: 'Avanza ×2 · esquiva', radar: 'Ve meteoros a tiempo', comedor: 'Recupera aguante', electrico: 'Recarga energía', trajes: 'Tapa fugas', artilleria: 'Dispara', mecanico: 'Enfría el reactor' };

function barra(g, C, f, x, y, w, nombre, valor, color, alerta) {
  texto(g, C, f, nombre, x, y, C.suave, 9, 'left');
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y + 12, w, 6);
  g.fillStyle = alerta ? '#FF5A3D' : color; g.fillRect(x, y + 12, (w * Math.max(0, Math.min(100, valor))) / 100, 6);
}

export function dibujar(g, e, C, f, yo = 0, nombres = []) {
  const t = e.paso;
  // Espacio: las estrellas pasan más rápido con piloto.
  g.fillStyle = e.lluvia > 0 ? '#14060E' : '#05030D'; g.fillRect(0, 0, ANCHO, ALTO);
  for (const s of ESTRELLAS) { const y = (s.y + t * s.v * (e.activos.piloto ? 2 : 1)) % ALTO; g.fillStyle = s.v > 1.5 ? '#F3EAFF' : '#5A4A80'; g.fillRect(s.x, y, 1.5, 1.5); }
  // Casco de la nave.
  g.fillStyle = '#1C1433'; g.strokeStyle = e.golpe ? '#FF5A3D' : '#7A55B5'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(180, 58); g.lineTo(262, 92); g.lineTo(312, 270); g.lineTo(342, 380); g.lineTo(330, 500); g.lineTo(288, 584); g.lineTo(72, 584); g.lineTo(30, 500); g.lineTo(18, 380); g.lineTo(48, 270); g.lineTo(98, 92); g.closePath(); g.fill(); g.stroke();
  // Pasillo central.
  g.fillStyle = '#161026'; g.fillRect(PASILLO_X - 14, PASILLO[0], 28, PASILLO[1] - PASILLO[0]);
  g.fillStyle = 'rgba(46,230,230,.18)'; for (let y = PASILLO[0] + 6; y < PASILLO[1]; y += 18) g.fillRect(PASILLO_X - 1, y + ((t >> 1) % 18), 2, 6);
  // Cuartos: se iluminan cuando alguien los opera; los incendiados parpadean en rojo.
  for (const k of LISTA) {
    const c = CUARTOS[k]; const activo = e.activos[k]; const fuego = e.fuegos[k];
    g.fillStyle = fuego ? ((t >> 3) % 2 ? '#4A1414' : '#2A0C10') : activo ? '#2E2350' : '#221A3C';
    g.fillRect(c.x, c.y, c.w, c.h);
    g.strokeStyle = fuego ? '#FF5A3D' : c.color; g.globalAlpha = activo || fuego ? 1 : 0.45; g.lineWidth = 2;
    if (activo) brillo(g, c.color, 10);
    g.strokeRect(c.x, c.y, c.w, c.h); sinBrillo(g); g.globalAlpha = 1;
    texto(g, C, f, c.nombre, c.x + c.w / 2, c.y + 4, fuego ? '#FF5A3D' : c.color, 9);
    // Estación (consola).
    const [sx, sy] = c.estacion; g.fillStyle = activo ? c.color : 'rgba(255,255,255,.18)'; g.fillRect(sx - 9, sy + 8, 18, 6);
    if (fuego) {
      for (let q = 0; q < 3; q += 1) { const fx = c.x + 16 + q * ((c.w - 32) / 2); const fy = c.y + c.h - 14; g.fillStyle = (t + q * 5) % 10 < 5 ? '#FF8A1F' : '#FFD84A'; g.beginPath(); g.moveTo(fx - 5, fy + 8); g.lineTo(fx, fy - 6 - ((t + q * 3) % 6)); g.lineTo(fx + 5, fy + 8); g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(c.x + 8, c.y + c.h - 4, c.w - 16, 3); g.fillStyle = '#7CFF4F'; g.fillRect(c.x + 8, c.y + c.h - 4, ((c.w - 16) * (90 - fuego)) / 90, 3);
    } else texto(g, C, f, QUE[k], c.x + c.w / 2, c.y + c.h - 13, 'rgba(243,234,255,.55)', 8);
  }
  // Torretas.
  for (const [x, y] of TORRETAS) { g.fillStyle = e.activos.artilleria && e.energia > 0 ? '#FF3DCB' : '#4A3A70'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  // Meteoros (sin radar se ven tenues hasta que están cerca).
  for (const m of e.meteoros) {
    const cerca = m.y > 40 && m.x > 20 && m.x < ANCHO - 20;
    g.globalAlpha = e.activos.radar && e.energia > 0 ? 1 : cerca ? 0.85 : 0.25;
    brillo(g, '#FF5A3D', 8); g.fillStyle = m.golpe ? '#FFFFFF' : m.tam === 2 ? '#B0583A' : '#8A6A5A';
    g.beginPath(); g.arc(m.x, m.y, 7 + m.tam * 4, 0, 7); g.fill(); sinBrillo(g);
    if (e.activos.radar && e.energia > 0) { g.strokeStyle = '#7CFF4F'; g.lineWidth = 1; g.strokeRect(m.x - 12 - m.tam * 3, m.y - 12 - m.tam * 3, 24 + m.tam * 6, 24 + m.tam * 6); }
    g.globalAlpha = 1;
  }
  for (const r of e.rayos) { g.globalAlpha = r.vida / 6; brillo(g, '#FF3DCB', 10); g.strokeStyle = '#FF3DCB'; g.lineWidth = 2; g.beginPath(); g.moveTo(r.ox, r.oy); g.lineTo(r.x, r.y); g.stroke(); sinBrillo(g); }
  g.globalAlpha = 1;
  for (const s of e.chispas) { g.globalAlpha = s.vida / 20; g.fillStyle = s.vida > 10 ? '#FFD84A' : '#FF8A1F'; g.fillRect(s.x - 2, s.y - 2, 4, 4); }
  g.globalAlpha = 1;
  // Tripulantes: un círculo de su color; el tuyo con borde blanco y su destino marcado.
  e.jug.forEach((p, j) => {
    const col = COLOR[j % 4]; const mio = j === yo;
    if (mio && (Math.abs(p.meta[0] - p.x) > 3 || Math.abs(p.meta[1] - p.y) > 3)) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([3, 4]); g.beginPath(); g.arc(p.meta[0], p.meta[1], 8, 0, 7); g.stroke(); g.setLineDash([]); }
    if (p.usar && CUARTOS[p.cuarto]) { g.globalAlpha = 0.35 + 0.25 * ((t >> 3) % 2); g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.fill(); g.globalAlpha = 1; }
    brillo(g, col, mio ? 12 : 6); g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, 8, 0, 7); g.fill(); sinBrillo(g);
    if (mio) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 9.5, 0, 7); g.stroke(); }
    if (p.aguante < 20) texto(g, C, f, 'cansado', p.x, p.y + 11, '#FFD84A', 8);
    texto(g, C, f, mio ? 'TÚ' : (nombres[j] || `J${j + 1}`).slice(0, 6), p.x, p.y - 20, mio ? '#FFFFFF' : col, 9);
  });
  if (e.golpe > 0) { g.fillStyle = `rgba(255,60,40,${(e.golpe / 14) * 0.25})`; g.fillRect(0, 0, ANCHO, ALTO); }
  // Medidores de la nave arriba y tu aguante abajo.
  g.fillStyle = 'rgba(5,3,13,.82)'; g.fillRect(0, 0, ANCHO, 52);
  barra(g, C, f, 10, 6, 78, 'CASCO', e.casco, '#7CFF4F', e.casco < 30);
  barra(g, C, f, 96, 6, 78, 'ENERGÍA', e.energia, '#FFD84A', e.energia < 20);
  barra(g, C, f, 182, 6, 78, 'OXÍGENO', e.oxigeno, '#8FD3FF', e.oxigeno < 30);
  barra(g, C, f, 268, 6, 82, 'CALOR', e.calor, '#FF8A1F', e.calor > 80);
  texto(g, C, f, `${e.puntos} PTS`, 10, 32, C.acento, 12, 'left');
  texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO - 10, 32, C.a2, 11, 'right');
  const aviso = e.lluvia > 0 ? '¡LLUVIA DE METEOROS!' : e.fuga > 0 ? '¡FUGA DE OXÍGENO! · A TRAJES' : e.gravedad > 0 ? 'FALLA DE GRAVEDAD · todos más lentos' : e.calor > 85 ? '¡EL REACTOR SE CALIENTA!' : e.energia <= 0 ? 'SIN ENERGÍA · al ELÉCTRICO' : '';
  if (aviso) texto(g, C, f, aviso, ANCHO / 2, 32, (t >> 3) % 2 ? '#FF5A3D' : '#FFD84A', 11);
  const p = e.jug[yo];
  if (p) {
    g.fillStyle = 'rgba(5,3,13,.82)'; g.fillRect(0, ALTO - 44, ANCHO, 44);
    barra(g, C, f, 10, ALTO - 38, 110, 'TU AGUANTE', p.aguante, '#C59BFF', p.aguante < 20);
    const c = CUARTOS[p.cuarto];
    texto(g, C, f, c ? `${c.nombre}${p.usar ? ' · usando' : ' · mantén USAR'}` : 'PASILLO', 130, ALTO - 34, c ? c.color : C.suave, 10, 'left');
    texto(g, C, f, c ? QUE[p.cuarto] : 'Toca un cuarto o usa el thumbstick', 130, ALTO - 19, C.suave, 9, 'left');
  }
  if (t < 360) {
    texto(g, C, f, 'Camina con el thumbstick o tocando un cuarto', ANCHO / 2, 64, '#FFFFFF', 11);
    texto(g, C, f, 'Mantén USAR para operar el cuarto', ANCHO / 2, 78, C.a2, 11);
  }
}

// Sonido: pulso de fondo; golpe al recibir meteoros, taiko al romperlos, alarma en los eventos.
const PULSO = 36;
export function sonar(e, audio) {
  const M = musica(audio); if (!M) return;
  const paso = e.paso - 1; const numero = Math.floor(paso / PULSO);
  if (paso >= 0 && paso % PULSO === 0) M.pulso(numero, 100, Math.min(3, e.nivel - 1 + (e.lluvia > 0 ? 1 : 0)), e.lluvia > 0);
  for (const ev of e.eventos || []) {
    const pan = ev.x !== undefined ? Math.max(-1, Math.min(1, (ev.x - ANCHO / 2) / (ANCHO / 2))) * 0.6 : 0;
    if (ev.tipo === 'boom') M.nota('taiko', 2, numero, 'bien', pan);
    else if (ev.tipo === 'impacto') M.efecto(ev.tam === 2 ? 'cortada' : 'fallo', numero, pan);
    else if (ev.tipo === 'esquiva') M.efecto('larga', numero, pan);
    else if (ev.tipo === 'lluvia' || ev.tipo === 'fuga' || ev.tipo === 'gravedad' || ev.tipo === 'fuego') M.efecto('seccion', numero);
    else if (ev.tipo === 'reparado' || ev.tipo === 'fuga-tapada') M.efecto('estrella', numero);
    else if (ev.tipo === 'nivel') M.efecto('larga', numero);
  }
  if (e.fin) M.efecto('fin', numero);
}
