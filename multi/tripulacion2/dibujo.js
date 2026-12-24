// Tripulación 2: cada quien ve su lugar. En la nave, la vista desde arriba (../nave/dibujo.js) con la alerta;
// en los cañones, la vista de frente (frente-dibujo.js) con la oleada y las zonas sin artillero.
import * as Nave from '../nave/dibujo.js';
import * as Frente from './frente-dibujo.js';
import { VISTA } from './frente.js';
import { ANCHO, vista, enCanones } from './sim.js';
import { brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { musica } from '../../comun/musica.js';

const segundos = (pasos) => Math.max(0, Math.ceil(pasos / 60));

export function dibujar(g, e, C, f, yo = 0, nombres = []) {
  const t = e.paso;
  if (e.vista && vista(e, yo) === 'frente' && !e.fin) {
    Frente.dibujar(g, e.f, C, f, yo, nombres);
    // Zonas sin artillero: su artillero sigue en la nave y lo que entre por ahí pega.
    const ancho = ANCHO / e.n;
    for (let j = 0; j < e.n; j += 1) {
      if (vista(e, j) === 'frente') continue;
      const k = [0, 2, 3, 1].filter((x) => x < e.n).indexOf(j); const x = ancho * Math.max(0, k);
      g.fillStyle = 'rgba(255,90,61,.07)'; g.fillRect(x, 30, ancho, VISTA - 60);
      g.strokeStyle = 'rgba(255,90,61,.35)'; g.setLineDash([4, 6]); g.strokeRect(x + 2, 30, ancho - 4, VISTA - 60); g.setLineDash([]);
      texto(g, C, f, 'SIN ARTILLERO', x + ancho / 2, VISTA - 48, 'rgba(255,138,100,.8)', 9);
    }
    // La oleada arriba.
    const quedan = e.fase === 'alerta' ? `PREPÁRATE · ${segundos(e.finAlerta - t)} s` : e.f.cierre ? 'ÚLTIMOS METEOROS' : `OLEADA ${e.oleada} · ${segundos(e.finOleada - t)} s`;
    texto(g, C, f, quedan, ANCHO / 2, 40, e.fase === 'alerta' ? '#FFD84A' : C.tinta, 11);
    if (e.energia <= 0) { brillo(g, '#FF5A3D', 10); texto(g, C, f, 'SIN ENERGÍA · LOS CAÑONES NO DISPARAN', ANCHO / 2, 70, (t >> 3) % 2 ? '#FF5A3D' : '#FFD84A', 11); sinBrillo(g); }
    const fuegos = Object.keys(e.fuegos || {}).length;
    if (fuegos) texto(g, C, f, `${fuegos === 1 ? 'Hay 1 incendio' : `Hay ${fuegos} incendios`} en la nave`, ANCHO / 2, 90, '#FF8A1F', 10);
    return;
  }
  Nave.dibujar(g, e, C, f, yo, nombres);
  if (e.fin || !e.vista) return;
  // Alerta: banda roja que parpadea con la cuenta atrás y a dónde ir.
  if (e.fase === 'alerta' || (e.fase === 'oleada' && vista(e, yo) === 'nave')) {
    const rojo = (t >> 3) % 2;
    g.fillStyle = rojo ? 'rgba(120,10,20,.85)' : 'rgba(80,6,14,.85)'; g.fillRect(0, 56, ANCHO, 40);
    brillo(g, '#FF5A3D', 10);
    texto(g, C, f, e.fase === 'alerta' ? `¡ALERTA DE METEOROS! · ${segundos(e.finAlerta - t)} s` : `OLEADA ${e.oleada} · ${enCanones(e)} DE ${e.n} EN LOS CAÑONES`, ANCHO / 2, 60, '#FFD84A', 12);
    sinBrillo(g);
    texto(g, C, f, 'Corre a la ARTILLERÍA y mantén USAR', ANCHO / 2, 78, '#FFFFFF', 10);
  }
}

// Sonido: el de la vista donde estás, más la sirena de la alerta para todos.
export function sonar(e, audio, yo = 0) {
  if (e.vista && vista(e, yo) === 'frente') Frente.sonar(e.f, audio, yo); else Nave.sonar(e, audio, yo);
  const M = musica(audio); if (!M) return;
  const numero = Math.floor(e.paso / 30);
  for (const ev of e.eventos || []) {
    if (ev.tipo === 'alerta' || ev.tipo === 'oleada') M.efecto('seccion', numero);
    else if (ev.tipo === 'oleada-fin') M.efecto('estrella', numero);
    else if (ev.tipo === 'a-los-canones' && ev.j === yo) M.efecto('larga', numero);
  }
  if (e.oir !== 'oficial' && e.fase === 'alerta' && e.paso % 40 === 0) M.efecto('fallo', numero);
}
