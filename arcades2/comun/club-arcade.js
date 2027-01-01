// El club arcade: las máquinas de la Gran Tabla a la mano dentro de cada una, para pasar de una a otra sin volver al Salón.
// En teléfono es una tira con sus portadas, abajo del juego. En computadora se tocan en la casa del fondo (estilos en maquina.css).
// La casa es una foto hecha con el motor 3D de las guilds (herramientas/club-arcade.md): se ve igual en cualquier equipo y no le quita fuerza al juego.
import { RANKEABLES } from '../juegos/catalogo.js';
import { portadaJuego } from './arte.js';

// Dónde quedó cada máquina en la foto, en % de su ancho y alto: izquierda, arriba, derecha y abajo. Si cambia la foto, cambian estos números.
export const EN_LA_FOTO = { salto: [5.2, 42.6, 15.8, 75.2], carrera: [16.5, 41.8, 25.8, 72.2], torre: [26, 41.2, 34.4, 70.1], meteoros: [65.6, 41.2, 74, 70.1], ritmo: [74.2, 41.8, 83.5, 72.2] };

export function ponerClub(id, { despues }) {
  if (!RANKEABLES.some((j) => j.id === id)) return null;
  const nav = document.createElement('nav'); nav.className = 'club-maquinas'; nav.setAttribute('aria-label', 'Cambiar de arcade');
  for (const j of RANKEABLES) {
    const a = document.createElement('a'); a.className = 'club-maquina'; a.href = `/cristiandbta-ia/genesis/revision-portada/arcades2/juegos/${j.id}/index.html`; a.dataset.maquina = j.id;
    if (j.id === id) a.setAttribute('aria-current', 'page');
    const [x0, y0, x1, y1] = EN_LA_FOTO[j.id] || [0, 0, 0, 0];
    for (const [k, v] of [['--x', x0], ['--y', y0], ['--w', x1 - x0], ['--h', y1 - y0]]) a.style.setProperty(k, `${v.toFixed(1)}%`);
    const nombre = document.createElement('span'); nombre.className = 'club-nombre'; nombre.textContent = j.nombre;
    a.append(portadaJuego(j, 'club-portada'), nombre); nav.append(a);
  }
  despues.after(nav);
  // Dentro de otra página (un marco) el fondo lo pone quien la abre.
  let sola = true; try { sola = window.top === window.self; } catch (_) { sola = false; }
  if (sola) document.body.classList.add('club');
  return { jugando(si) { nav.inert = si; document.body.classList.toggle('en-partida', si); } };
}
