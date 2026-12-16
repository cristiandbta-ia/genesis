// Arte de cada máquina (lo que se ve en su pantallita) y portadas para el perfil gamer.
export const ARTE = {
  fichas: '<circle cx="32" cy="34" r="9" fill="var(--a1)"/><rect x="29" y="29" width="6" height="10" fill="var(--pantalla)"/><rect x="18" y="44" width="28" height="6" fill="var(--a2)"/>',
  salto: '<rect x="18" y="30" width="8" height="12" fill="var(--a2)"/><rect x="36" y="38" width="8" height="12" fill="var(--a1)"/><rect x="12" y="50" width="40" height="2" fill="var(--a2)"/>',
  torre: '<rect x="20" y="44" width="24" height="6" fill="var(--a1)"/><rect x="22" y="37" width="20" height="6" fill="var(--a2)"/><rect x="24" y="30" width="16" height="6" fill="var(--acento)"/><rect x="26" y="24" width="14" height="5" fill="var(--a3)"/>',
  meteoros: '<rect x="36" y="26" width="10" height="10" fill="var(--a3)"/><rect x="30" y="38" width="2" height="6" fill="var(--acento)"/><path d="M31 40 L39 52 L23 52 Z" fill="var(--a1)"/>',
  carrera: '<rect x="20" y="22" width="2" height="34" fill="var(--linea)"/><rect x="42" y="22" width="2" height="34" fill="var(--linea)"/><circle cx="32" cy="28" r="5" fill="var(--a1)"/><rect x="24" y="42" width="16" height="10" fill="var(--a2)"/><rect x="26" y="38" width="12" height="4" fill="var(--a1)"/>',
  galactica: '<path d="M22 22 L30 40 L14 40 Z" fill="var(--a1)"/><path d="M42 18 L50 36 L34 36 Z" fill="var(--a2)"/><rect x="10" y="48" width="44" height="6" rx="2" fill="var(--acento)"/>',
  tripulacion2: '<circle cx="32" cy="30" r="12" fill="var(--a3)"/><circle cx="46" cy="20" r="5" fill="var(--a3)"/><circle cx="32" cy="30" r="7" fill="none" stroke="var(--a1)" stroke-width="2"/><rect x="31" y="20" width="2" height="20" fill="var(--a1)"/><rect x="22" y="29" width="20" height="2" fill="var(--a1)"/><path d="M8 58 L20 46 L44 46 L56 58 Z" fill="var(--a2)"/>',
  vitral: '<path d="M14 54V28q0-16 18-16t18 16v26z" fill="none" stroke="var(--a2)" stroke-width="3"/><rect x="18" y="30" width="12" height="10" fill="var(--a1)"/><rect x="34" y="30" width="12" height="10" fill="var(--a2)"/><rect x="18" y="42" width="12" height="10" fill="var(--acento)"/><rect x="34" y="42" width="12" height="10" fill="var(--a3)"/>',
  banda: '<rect x="14" y="26" width="8" height="4" fill="var(--a1)"/><rect x="24" y="34" width="8" height="4" fill="var(--a2)"/><rect x="34" y="28" width="8" height="4" fill="var(--acento)"/><rect x="44" y="38" width="6" height="4" fill="var(--a3)"/><rect x="12" y="48" width="40" height="2" fill="var(--tinta)"/>',
  expedicion: '<rect x="18" y="34" width="8" height="16" fill="var(--tinta)"/><rect x="36" y="42" width="8" height="8" fill="var(--a3)"/><rect x="12" y="50" width="40" height="2" fill="var(--a2)"/>',
  rebote: '<rect x="22" y="22" width="20" height="3" fill="var(--a2)"/><rect x="22" y="51" width="20" height="3" fill="var(--a1)"/><rect x="34" y="34" width="5" height="5" fill="var(--tinta)"/>',
  frente: '<path d="M32 22 L38 32 L26 32 Z" fill="var(--a2)"/><path d="M32 54 L38 44 L26 44 Z" fill="var(--a1)"/><rect x="18" y="36" width="12" height="4" fill="var(--a3)"/>',
  ritmo: '<rect x="16" y="28" width="10" height="4" fill="var(--a1)"/><rect x="28" y="36" width="10" height="4" fill="var(--a2)"/><rect x="40" y="30" width="10" height="4" fill="var(--acento)"/><rect x="14" y="46" width="38" height="2" fill="var(--tinta)"/>',
};

// Portada de un juego: la pantalla de su máquina en grande, con el color de la máquina como marco.
export function portadaJuego(j) {
  return `<svg viewBox="8 16 48 44" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="8" y="16" width="48" height="44" fill="var(${j.color || '--a1'})"/><rect x="12" y="20" width="40" height="36" fill="var(--pantalla)"/>${ARTE[j.id] || ''}</svg>`;
}
