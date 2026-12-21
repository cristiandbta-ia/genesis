import { musica } from '../../../comun/musica.js';
import { ANCHO, ALTO, SUELO, JX, JW, JH } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros } from '../../pantalla.js';

export function dibujar(g, e, C, f) {
  fondo(g, C);
  // Ciudad de neón al fondo: se mueve más lento que el suelo.
  const lejos = (e.dist * 0.25) % 90;
  g.fillStyle = C.carrilA;
  for (let k = -1; k < 6; k += 1) { const x = k * 90 - lejos; const h = 80 + ((k + Math.floor(e.dist / 360)) % 3 + 3) % 3 * 40; g.fillRect(x, SUELO - h - 40, 60, h + 40); }
  g.fillStyle = C.carrilB; g.fillRect(0, SUELO, ANCHO, ALTO - SUELO);
  brillo(g, C.a2, 12); g.fillStyle = C.a2; g.fillRect(0, SUELO, ANCHO, 3); sinBrillo(g);
  g.fillStyle = C.linea; const raya = e.dist % 40; for (let x = -raya; x < ANCHO; x += 40) g.fillRect(x, SUELO + 24, 20, 3);
  for (const m of e.monedas) { brillo(g, C.acento); g.fillStyle = C.acento; g.beginPath(); g.arc(m.x, m.y, 9, 0, 7); g.fill(); g.fillStyle = C.fondo; g.fillRect(m.x - 2, m.y - 5, 4, 10); sinBrillo(g); }
  for (const o of e.obs) {
    const y = SUELO - o.alto - o.h;
    const color = o.tipo === 'ave' || o.tipo === 'bloque' ? C.a3 : C.a1;
    brillo(g, color); g.fillStyle = color; g.fillRect(o.x, y, o.w, o.h);
    g.fillStyle = C.fondo;
    if (o.tipo === 'ave') { g.fillRect(o.x + 4, y + 8, o.w - 8, 4); g.fillRect(o.x + o.w - 9, y + 3, 4, 4); }
    else g.fillRect(o.x + 5, y + 5, o.w - 10, o.h - 10);
    sinBrillo(g);
  }
  // Corredor
  const y = e.y - JH; const golpe = e.ultimo === 'golpe';
  brillo(g, C.a2, 14);
  g.fillStyle = golpe ? C.tinta : C.a2; g.fillRect(JX, y + 8, JW, JH - 14);
  g.fillStyle = C.tinta; g.fillRect(JX + 6, y, JW - 10, 12);
  g.fillStyle = C.fondo; g.fillRect(JX + JW - 10, y + 3, 4, 4);
  const piernas = e.y < SUELO ? 0 : Math.floor(e.paso / 6) % 2;
  g.fillStyle = C.a1; g.fillRect(JX + 3 + piernas * 4, e.y - 6, 7, 6); g.fillRect(JX + JW - 10 - piernas * 4, e.y - 6, 7, 6);
  sinBrillo(g);
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, Math.max(0, e.vidas));
}

// Música con el motor de Genesis: el acompañamiento acelera con la carrera y cada salto suena afinado con el acorde.
const estados = new WeakMap();
export function sonar(e, audio) {
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const paso = e.paso - 1; // sonar se llama después de avanzar
  let st = estados.get(e); if (!st) { st = { pulso: 0, siguiente: 0 }; estados.set(e, st); }
  const tramo = Math.floor(paso / 1200); // cada 20 s sube la intensidad
  const largo = Math.max(16, 24 - tramo * 2);
  if (paso >= st.siguiente) { M.pulso(st.pulso, 3600 / largo, Math.min(3, tramo), false); st.pulso += 1; st.siguiente = paso + largo; }
  switch (e.ultimo) {
    case 'salto': M.nota('koto', 1, st.pulso, 'bien', -0.2); break;
    case 'doble': M.nota('koto', 3, st.pulso, 'exacto', 0.2); break;
    case 'moneda': M.efecto('moneda', st.pulso, 0.1); break;
    case 'golpe': M.nota('taiko', 0, st.pulso, 'exacto', 0); break;
    default:
  }
  if (e.fin) M.efecto('fin', st.pulso);
}
