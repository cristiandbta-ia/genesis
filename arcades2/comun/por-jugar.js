// Lo que rendirá un juego por jugarlo (pedido de Cris, 30 dic 2026): 1 de plata por partida, que se parte en
// 80 % creador, 15 % la comunidad (quienes dieron Hype antes del lanzamiento, en partes iguales) y 5 % Génesis.
// AÚN NO SE COBRA NI SE VE: falta guardar las partidas pagadas. Con «visible» en true, sale en Perfil › Creadores.
export const POR_JUGAR = { visible: false, precio: 1, creador: 80, hype: 15, genesis: 5 };
// La plata de cada Hype de la Incubadora no se reparte: queda para la publicidad de ese juego (pedido de Cris, 30 dic 2026).
// No hace falta guardarla aparte: es una por Hype y el Hype no se quita.
export const PRECIO_HYPE = 1;
export const paraPublicidad = (hypes) => Number(hypes || 0) * PRECIO_HYPE;
const r4 = (n) => Math.round(n * 1e4) / 1e4;
// Lo que sobra al redondear es del creador: las tres partes siempre suman lo cobrado.
export function repartoPorJugar(partidas) {
  const cobrado = r4(Number(partidas || 0) * POR_JUGAR.precio); const hype = r4(cobrado * POR_JUGAR.hype / 100); const genesis = r4(cobrado * POR_JUGAR.genesis / 100);
  return { cobrado, creador: r4(cobrado - hype - genesis), hype, genesis };
}
