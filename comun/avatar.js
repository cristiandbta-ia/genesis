// Motor de avatares de Génesis: un jugador de medio cuerpo (cabeza, cuello y torso).
// Aquí están sus piezas, sus paletas y lo que se guarda; el dibujo de cada pieza está en avatar-dibujo.js.
// El orden de las listas no se cambia: las cuentas guardan el número de cada pieza.
// La configuración es un objeto chico de números (índices) que se guarda en la cuenta;
// sin configuración, el avatar sale de la cuenta (siempre el mismo para la misma persona).

import { dibujarAvatar } from './avatar-dibujo.js';

export const PIELES = ['#FFE0C7', '#F5C9A6', '#E8B48C', '#D39B72', '#B97A56', '#9A6240', '#7A4A2E', '#5A3520'];
export const COLORES_PELO = ['#1A1230', '#4A2C1A', '#8A5A2B', '#E8C46A', '#F2F2F2', '#C0392B', '#FF3DCB', '#2EE6E6', '#7CFF4F', '#9B6BFF'];
export const COLORES = ['#7A55B5', '#3B2A6E', '#FF3DCB', '#2EE6E6', '#7CFF4F', '#FFD84A', '#FF8A1F', '#E74C3C', '#2C3E50', '#F3EAFF'];
// La túnica y el amuleto traen sus propios colores: el número guardado (ropaColor, cuelloColor) se lee en estas listas.
export const TELAS = [['violeta', '#7A55B5'], ['índigo', '#4B3A8E'], ['magenta', '#C9379F'], ['azul mar', '#2394A6'], ['verde', '#3E9B52'], ['dorada', '#C99A2E'], ['naranja', '#D0692A'], ['roja', '#B53C3C'], ['azul noche', '#3A5570'], ['marfil', '#CFC3E6']];
export const GEMAS = [['de jade', '#63D4AA'], ['de rubí', '#FF6B7F'], ['solar', '#FFD84A']];
export const TUNICA = 6; export const AMULETO = 6; // su lugar en ROPAS y en CUELLOS
const PROPIAS = { ropa: { [TUNICA]: TELAS }, cuello: { [AMULETO]: GEMAS } };

export const CARAS = ['Alegre', 'Feliz', 'Guiño', 'Brillante', 'Decidido', 'Con lentes', 'Estrella', 'Gatuno', 'Tranquilo', 'Travieso'];
export const CABELLOS = ['Corto', 'Largo', 'Coleta', 'Mohicano', 'Rizado', 'Rapado', 'Flequillo', 'Chongo'];
export const SOMBREROS = ['Ninguno', 'Audífonos', 'Gorra', 'Gorra al revés', 'Gorro de lana', 'Sombrero de mago', 'Banda ninja', 'Corona', 'Orejas de gato'];
export const CUELLOS = ['Ninguno', 'Bufanda', 'Collar', 'Moño', 'Pañoleta', 'Cadena', 'Amuleto'];
export const ROPAS = ['Sudadera', 'Playera', 'Chamarra', 'Kimono', 'Armadura', 'Overol', 'Túnica'];

// Las partes del editor: nombre, clave del estilo, lista de estilos, clave del color y su paleta.
export const PARTES = [
  { id: 'piel', nombre: 'Tono de piel', color: 'piel', paleta: PIELES },
  { id: 'cara', nombre: 'Cara', estilo: 'cara', estilos: CARAS },
  { id: 'cabello', nombre: 'Cabello', estilo: 'cabello', estilos: CABELLOS, color: 'cabelloColor', paleta: COLORES_PELO },
  { id: 'sombrero', nombre: 'Sombrero', estilo: 'sombrero', estilos: SOMBREROS, color: 'sombreroColor', paleta: COLORES },
  { id: 'cuello', nombre: 'Cuello', estilo: 'cuello', estilos: CUELLOS, color: 'cuelloColor', paleta: COLORES },
  { id: 'ropa', nombre: 'Ropa', estilo: 'ropa', estilos: ROPAS, color: 'ropaColor', paleta: COLORES },
  { id: 'luz', nombre: 'Brillo', color: 'luz', paleta: COLORES },
];
// Los colores con nombre de la pieza puesta (túnica, amuleto), o null si usa la paleta de siempre.
export const propiosDe = (id, cfg) => PROPIAS[id]?.[cfg[id]] || null;
export const paletaDe = (parte, cfg) => { const l = propiosDe(parte.id, cfg); return l ? l.map(([, c]) => c) : parte.paleta; };
const TOPES = { piel: PIELES.length, cara: CARAS.length, cabello: CABELLOS.length, cabelloColor: COLORES_PELO.length, sombrero: SOMBREROS.length, sombreroColor: COLORES.length, cuello: CUELLOS.length, cuelloColor: COLORES.length, ropa: ROPAS.length, ropaColor: COLORES.length, luz: COLORES.length };

function semilla(id) { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; }
// El avatar de siempre de una cuenta que no ha elegido el suyo.
export function avatarInicial(id) {
  const h = semilla(id);
  return { piel: (h >> 7) % 4 + 1, cara: 0, cabello: 0, cabelloColor: [6, 7, 8, 5, 9, 3][h % 6], sombrero: 1, sombreroColor: [2, 3, 4, 5][(h >> 5) % 4], cuello: 0, cuelloColor: 3, ropa: 0, ropaColor: [0, 1, 0, 8][(h >> 3) % 4], luz: [2, 3, 4, 5, 6][(h >> 5) % 5] };
}
// Deja solo números válidos (lo que manda un teléfono se revisa así en el servidor).
export function normalizar(cfg, id = '') {
  const base = avatarInicial(id); const out = {};
  for (const [k, tope] of Object.entries(TOPES)) {
    const v = cfg && Number.isInteger(cfg[k]) ? cfg[k] : base[k];
    out[k] = Math.max(0, Math.min(tope - 1, v));
  }
  if (out.cuello === AMULETO) out.cuelloColor = Math.min(out.cuelloColor, GEMAS.length - 1);
  return out;
}
export function alAzar(azar = Math.random) {
  const out = {}; for (const [k, tope] of Object.entries(TOPES)) out[k] = Math.floor(azar() * tope); return normalizar(out);
}
// Los colores de un avatar ya revisado, en hexadecimal: los usan el dibujo plano y el personaje en 3D.
export function coloresDe(c) {
  const de = (id, k) => { const l = propiosDe(id, c); return l ? l[c[k]][1] : COLORES[c[k]]; };
  return { piel: PIELES[c.piel], pelo: COLORES_PELO[c.cabelloColor], sombrero: COLORES[c.sombreroColor], cuello: de('cuello', 'cuelloColor'), ropa: de('ropa', 'ropaColor'), luz: COLORES[c.luz] };
}

// Dibuja el avatar completo. cfg: la configuración (o null para el de la cuenta). id: la cuenta.
export function avatarSVG(cfg, id = '') {
  const c = normalizar(cfg, id);
  return dibujarAvatar(c, coloresDe(c));
}
