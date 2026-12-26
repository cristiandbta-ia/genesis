import { musica } from '../../../comun/musica.js';
import { ANCHO, ALTO, SUELO, JX, JW, JH } from './sim.js';
import { brillo, sinBrillo, puntos, cuadros } from '../../pantalla.js';
import { lamina, figura, trama, estrellas, disco, correr, moneda, relieve } from '../../texturas.js';

// Cielo con luna, dos filas de edificios y la calle: cada capa corre a su velocidad.
const cielo = () => lamina('salto:cielo', ANCHO, SUELO, (c, w, h) => { trama(c, w, 0, h, ['#12092A', '#1F1240', '#3A1F66', '#6A2A80']); estrellas(c, 70, w, 340, 11); disco(c, 284, 110, 34, '#D9C8F5'); disco(c, 274, 102, 8, '#B9A2E6'); disco(c, 296, 122, 6, '#B9A2E6'); });
function edificios(clave, alto, base, orilla, ventana) {
  return lamina(clave, 360, alto, (c, w, h) => {
    let x = 0; for (const [an, al, antena] of [[52, 0.62, 0], [38, 0.9, 1], [60, 0.48, 0], [44, 0.78, 0], [34, 1, 1], [58, 0.56, 0], [42, 0.84, 0], [32, 0.44, 0]]) {
      const y = Math.round(h * (1 - al * 0.92) / 2) * 2; c.fillStyle = base; c.fillRect(x, y, an - 2, h - y); c.fillStyle = orilla; c.fillRect(x, y, an - 2, 2); c.fillRect(x, y, 2, h - y); if (antena) c.fillRect(x + an / 2, y - 12, 2, 12);
      for (let j = y + 10; j < h - 6; j += 14) for (let i = x + 8; i < x + an - 10; i += 10) if ((i * 7 + j * 3 + an) % 5 < 2) { c.fillStyle = (i + j) % 3 ? orilla : ventana; c.fillRect(i, j, 4, 6); }
      x += an;
    }
  });
}
const calle = (C) => lamina('salto:calle', 80, ALTO - SUELO, (c, w, h) => { c.fillStyle = C.carrilB; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(11,5,24,.35)'; c.fillRect(0, 12, w, 2); c.fillRect(38, 0, 2, 12); c.fillRect(78, 0, 2, 12); c.fillRect(0, h - 40, w, 40); for (let k = 0; k < 40; k += 1) { c.fillStyle = k % 2 ? 'rgba(11,5,24,.4)' : 'rgba(185,162,230,.14)'; c.fillRect(((k * 13) % 40) * 2, 16 + ((k * 29) % 40) * 2, 2, 2); } c.fillStyle = C.linea; c.fillRect(0, 24, 40, 3); });

// Corredor de 14 × 20 píxeles (el doble en pantalla): dos pasos de carrera y uno en el aire.
const CUERPO = ['....cccccccc..', '...cccccccccc.', '...cchhhhhhhh.', '...cchhhwwhhh.', '...cchhhhhhhh.', '...cccccccccc.', 'mm..mmmmmmm...', '.mmmmmmmmmm...', '....tttttt....', '...ttttttttt..', '..ttttttttttt.', '..tt.tttt.....', '....tttttt....', '....dddddd....'];
const PIES = [['...ddd.dddd...', '..ddd....ddd..', '.ddd......ddd.', '.dd........dd.', 'ooo........ooo', 'oo.........oo.'], ['....ddddd.....', '.....dddd.....', '....dddd......', '..dddd.dd.....', '..oo...ooo....', '.......oooo...'], ['...ddddddddd..', '..ddd....dddd.', '.ddd......ooo.', '.oo.......oo..', '.oo...........', '..............']];
const AVE = [['a...........a', 'aaa.......aaa', '.aaaa...aaaa.', '..aaaaaaaaa..', 'nnaawaaaaaa..', '..aaaaaaaaaaa', '....aaaaa....'], ['.............', '.............', '...aaaaaaa...', '..aaaaaaaaa..', 'nnaawaaaaaaaa', '.aaaaaaaaaa..', 'aaa.aaa.aaa..']];

export function dibujar(g, e, C, f) {
  g.drawImage(cielo(), 0, 0);
  correr(g, edificios('salto:lejos', 260, '#24144A', '#3D2470', '#7A55B5'), e.dist * 0.1, SUELO - 260);
  correr(g, edificios('salto:cerca', 170, '#160C2E', '#2B5F80', '#FFD84A'), e.dist * 0.25, SUELO - 170);
  correr(g, calle(C), e.dist, SUELO);
  brillo(g, C.a2, 12); g.fillStyle = C.a2; g.fillRect(0, SUELO, ANCHO, 3); sinBrillo(g);
  for (const m of e.monedas) {
    if (m.escudo) { // escudo para recoger
      brillo(g, C.a2, 14); g.strokeStyle = C.a2; g.lineWidth = 3; g.beginPath(); g.arc(m.x, m.y, 13, 0, 7); g.stroke(); g.fillStyle = C.a2;
      g.fillRect(m.x - 6, m.y - 7, 12, 8); g.beginPath(); g.moveTo(m.x - 6, m.y + 1); g.lineTo(m.x, m.y + 7); g.lineTo(m.x + 6, m.y + 1); g.fill(); sinBrillo(g); continue;
    }
    const r = m.valor === 1 ? 6 : 9; // las monedas guía son más chicas
    if (m.guia === 'salta' || m.guia === 'doble') { g.strokeStyle = C.tinta; g.lineWidth = 2; g.beginPath(); g.arc(m.x, m.y, r + 5, 0, 7); g.stroke(); } // aquí se toca
    moneda(g, m.x, m.y, r, C.acento);
  }
  for (const o of e.obs) {
    if (o.roto) continue; // lo rompió un escudo
    const y = SUELO - o.alto - o.h;
    if (o.tipo === 'ave') { const k = Math.floor(e.paso / 9) % 2; figura(g, `ave:${k}`, AVE[k], { a: C.a3, w: '#0B0518', n: '#FFD84A' }, o.x + o.w / 2, y + o.h / 2, { luz: C.a3, k: Math.max(2, Math.round(o.w / 13)) }); continue; }
    const color = o.tipo === 'bloque' ? C.a3 : C.a1;
    brillo(g, color); g.fillStyle = color; g.fillRect(o.x, y, o.w, o.h); sinBrillo(g); relieve(g, o.x, y, o.w, o.h);
    // Tablas de la caja: un marco hundido por cada tramo.
    const n = Math.max(1, Math.round(o.h / 32)), t = o.h / n;
    for (let k = 0; k < n; k += 1) { g.fillStyle = 'rgba(11,5,24,.6)'; g.fillRect(o.x + 5, y + k * t + 5, o.w - 10, t - 10); g.fillStyle = color; g.fillRect(o.x + 8, y + k * t + 8, o.w - 16, t - 16); }
  }
  // Corredor
  const y = e.y - JH; const golpe = e.ultimo === 'golpe';
  // Un anillo por escudo guardado; parpadea mientras es intocable tras un golpe.
  if (e.escudos && !(e.intocable && e.paso % 8 < 4)) { brillo(g, C.a2, 12); g.strokeStyle = C.a2; g.lineWidth = 2; for (let k = 0; k < e.escudos; k += 1) { g.beginPath(); g.arc(JX + JW / 2, y + JH / 2, 28 + k * 6, 0, 7); g.stroke(); } sinBrillo(g); }
  const pie = e.y < SUELO ? 2 : Math.floor(e.paso / 6) % 2;
  figura(g, `corredor:${pie}:${golpe}`, [...CUERPO, ...PIES[pie]], golpe ? { c: C.tinta, h: C.tinta, w: C.tinta, m: C.tinta, t: C.tinta, d: C.tinta, o: C.tinta } : { c: C.a2, h: '#123048', w: '#FFFFFF', m: C.a1, t: C.tinta, d: C.linea, o: C.a3 }, JX + JW / 2, y + JH / 2, { luz: C.a2 });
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
    case 'escudo': M.efecto('estrella', st.pulso, 0.1); break;
    case 'salvado': M.nota('taiko', 1, st.pulso, 'bien', 0); M.efecto('cortada', st.pulso); break;
    default:
  }
  if (e.fin) M.efecto('fin', st.pulso);
}
