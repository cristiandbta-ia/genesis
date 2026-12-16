// Ruta Neón · dibujo y sonido. Solo navegador; no cambia la partida.
// Ruta en pseudo-3D: cada línea de pantalla es una franja de la ruta; la curva sale de los datos del mapa.
import { ANCHO, ALTO, xCarril } from './sim.js';
import { MAPAS, AUTOS, curvaEn } from './datos.js';
import { fondo, brillo, sinBrillo, puntos, cuadros, texto } from '../pantalla.js';
import { musica } from '../../comun/musica.js';

const HOR = 230, BASE_J = 0.82; // horizonte y profundidad del auto del jugador (0 lejos, 1 cerca)
const yDe = (t) => HOR + t * (ALTO - HOR);
const anchoDe = (t) => 10 + 380 * t; // media ruta en pantalla

// Auto visto de atrás: cuerpo, cabina, luces y llantas. Todo con rectángulos, arte propio.
function carro(g, x, y, w, color, luz) {
  const h = w * 0.55;
  g.fillStyle = '#12082a'; g.fillRect(x - w * 0.5, y - h * 0.22, w * 0.18, h * 0.3); g.fillRect(x + w * 0.32, y - h * 0.22, w * 0.18, h * 0.3);
  g.fillStyle = color; g.fillRect(x - w * 0.45, y - h * 0.7, w * 0.9, h * 0.6);
  g.fillStyle = '#12082a'; g.fillRect(x - w * 0.3, y - h, w * 0.6, h * 0.34);
  g.fillStyle = luz; g.fillRect(x - w * 0.42, y - h * 0.55, w * 0.16, h * 0.14); g.fillRect(x + w * 0.26, y - h * 0.55, w * 0.16, h * 0.14);
}

export function dibujar(g, e, C, f) {
  const M = MAPAS[e.mapa], A = AUTOS[e.auto];
  fondo(g, C);
  // Sol y montañas
  brillo(g, M.sol, 24); g.fillStyle = M.sol; g.fillRect(ANCHO / 2 - 40, HOR - 70, 80, 70); sinBrillo(g);
  g.fillStyle = C.fondo; for (let i = 0; i < 6; i += 1) g.fillRect(ANCHO / 2 - 40, HOR - 66 + i * 12, 80, 2 + i);
  g.fillStyle = M.pasto[0]; g.fillRect(0, HOR - 14, ANCHO, 14);

  const camX = e.x * 0.55;
  const cAhora = curvaEn(M, e.dist), cLejos = curvaEn(M, e.dist + 3500), mezcla = (cAhora + cLejos) / 2;
  const franjaL = 90, fase = Math.floor(e.dist / 60);
  const centros = []; // para ubicar los autos
  for (let y = ALTO; y > HOR; y -= 3) {
    const t = (y - HOR) / (ALTO - HOR);
    const prof = Math.floor(1800 / Math.max(0.03, t) / franjaL) + fase, par = prof % 2;
    const ancho = anchoDe(t);
    const cx = ANCHO / 2 - (camX / 1000) * ancho + (1 - t) * (1 - t) * mezcla * 2.2;
    centros.push([y, cx, t]);
    g.fillStyle = M.pasto[par]; g.fillRect(0, y, ANCHO, 3);
    g.fillStyle = par ? C.a1 : C.tinta; g.fillRect(cx - ancho - ancho * 0.07, y, ancho * 0.07, 3); g.fillRect(cx + ancho, y, ancho * 0.07, 3);
    g.fillStyle = M.ruta[par]; g.fillRect(cx - ancho, y, ancho * 2, 3);
    if (par) { g.fillStyle = C.a2; g.fillRect(cx - ancho * 0.3 - 1, y, 2, 3); g.fillRect(cx + ancho * 0.3 - 1, y, 2, 3); }
  }
  const proyecta = (lat, t) => {
    const ancho = anchoDe(t);
    return ANCHO / 2 - (camX / 1000) * ancho + (1 - t) * (1 - t) * mezcla * 2.2 + (lat / 1000) * ancho;
  };

  // Rivales: de lejos a cerca
  const lejos = [...e.rivales].sort((p, q) => q.z - p.z);
  for (const q of lejos) {
    const dz = q.z - e.dist;
    if (dz > 6000 || dz < -400) continue;
    const t = dz >= 0 ? BASE_J / (1 + dz / 380) : Math.min(1.04, BASE_J + -dz / 1500);
    const w = anchoDe(t) * 0.5;
    carro(g, proyecta(xCarril(q.c), t), yDe(t), w, q.estado === 2 ? '#7a7a7a' : C.a3, '#FF3333');
  }

  // Jugador (parpadea después de un choque)
  if (e.inv === 0 || Math.floor(e.paso / 4) % 2 === 0) {
    brillo(g, A.color, e.turboT > 0 ? 26 : 10);
    carro(g, proyecta(e.x, BASE_J), yDe(BASE_J), anchoDe(BASE_J) * 0.5, A.color, e.turboT > 0 ? C.a3 : '#FF3333');
    sinBrillo(g);
  }

  // Marcador
  puntos(g, C, f, e.puntos);
  cuadros(g, C.a1, e.vidas);
  texto(g, C, f, `${M.nombre} · ${A.nombre}`, ANCHO / 2, 46, C.suave, 11);
  g.fillStyle = C.linea; g.fillRect(14, 70, 100, 8);
  g.fillStyle = e.turbo >= 100 ? C.a3 : C.a2; g.fillRect(14, 70, e.turboT > 0 ? (100 * e.turboT) / 150 : e.turbo, 8);
  texto(g, C, f, e.turbo >= 100 && e.turboT === 0 ? '¡TURBO!' : 'TURBO', 14, 82, e.turbo >= 100 ? C.a3 : C.suave, 11, 'left');
  texto(g, C, f, `${Math.floor(e.vel * 4)} km/h`, ANCHO - 14, 60, C.tinta, 12, 'right');
}

// Sonido con el motor de Genesis (comun/musica.js).
export function sonar(e, audio) {
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const paso = e.paso - 1; const PULSO = 30; const numero = Math.floor(paso / PULSO);
  if (paso % PULSO === 0) M.pulso(numero, 120, Math.min(3, Math.floor(e.vel / 14)), e.turboT > 0);
  if (e.ultimo === 'adelanto') M.nota('koto', e.carril * 2, numero, 'bien', (e.carril - 1) * 0.35);
  else if (e.ultimo === 'turbo') M.efecto('moneda', numero);
  else if (e.ultimo === 'choque') M.efecto('fallo', numero);
  else if (e.ultimo === 'fin') M.efecto('fin', numero);
}
