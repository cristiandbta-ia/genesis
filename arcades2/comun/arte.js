// Miniatura de cada juego. Se dibujan con herramientas/miniaturas.mjs; un juego puede traer la suya en `miniatura`.
export const miniaturaDe = (j) => j.miniatura || `/cristiandbta-ia/genesis/revision-portada/arcades2/comun/img/juegos/${j.id}.png`;

// La miniatura lista para poner en una tarjeta (el nombre va aparte, por eso no lleva texto alterno).
export function portadaJuego(j, clase = 'portada') {
  const i = document.createElement('img');
  Object.assign(i, { className: clase, src: miniaturaDe(j), alt: '', width: 640, height: 480, loading: 'lazy', decoding: 'async' });
  return i;
}
