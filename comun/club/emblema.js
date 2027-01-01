// Emblema de un clan: un escudo, su dibujo y dos colores. Todo se elige de estas listas: no se suben imágenes.
// Se guarda como cuatro números, así que el orden de las listas no se cambia. Lo usan la página, el club en 3D y el servidor.
export const ESCUDOS = [
  ['Clásico', 'M50 6 88 16V50Q88 78 50 95Q12 78 12 50V16Z'],
  ['Redondo', 'M50 6A44 44 0 1 1 50 94A44 44 0 1 1 50 6Z'],
  ['Rombo', 'M50 4 94 50 50 96 6 50Z'],
  ['Hexágono', 'M50 5 90 27V73L50 95 10 73V27Z'],
  ['Estandarte', 'M14 8H86V76L68 92 50 78 32 92 14 76Z'],
  ['Sol', 'M50 3 61 17 77 10 79 28 96 32 87 48 97 63 81 69 80 87 63 82 50 97 37 82 20 87 19 69 3 63 13 48 4 32 21 28 23 10 39 17Z'],
];
export const DIBUJOS = [
  ['Jaguar', 'M28 34 36 26 43 33H57L64 26 72 34 69 53 60 68 50 74 40 68 31 53ZM39 46A4 4 0 1 0 39 54A4 4 0 1 0 39 46ZM61 46A4 4 0 1 0 61 54A4 4 0 1 0 61 46ZM45 58 50 64 55 58Z'],
  ['Rayo', 'M56 20 30 54H46L42 80 70 44H53Z'],
  ['Montaña', 'M20 70 42 30 54 50 62 40 80 70ZM35 48 42 36 48 46 42 52Z'],
  ['Corona', 'M26 68V36L39 50 50 28 61 50 74 36V68ZM26 73H74V78H26Z'],
  ['Colibrí', 'M22 40 44 44 36 22 58 42Q64 34 72 38L84 40 73 45Q72 58 58 64L40 80 46 62 34 54Z'],
  ['Estrella', 'M50 20 58 41 80 42 63 56 69 78 50 65 31 78 37 56 20 42 42 41Z'],
  ['Serpiente', 'M30 76V68H58V60H34V38H62V30H44V22H70V46H42V52H66V76ZM62 24V28H66V24Z'],
  ['Llama', 'M50 18Q74 42 68 60Q62 78 50 78Q38 78 32 62Q30 50 40 42Q42 52 48 52Q54 40 50 18ZM50 58Q58 64 55 71Q50 76 45 71Q42 64 50 58Z'],
  ['Control', 'M32 36H68Q80 36 82 54Q82 68 74 68Q68 68 64 60H36Q32 68 26 68Q18 68 18 54Q20 36 32 36ZM34 42V46H30V50H34V54H38V50H42V46H38V42ZM64 43A3 3 0 1 0 64 49A3 3 0 1 0 64 43ZM58 48A3 3 0 1 0 58 54A3 3 0 1 0 58 48Z'],
  ['Luna', 'M60 20A31 31 0 1 0 78 62A26 26 0 0 1 60 20Z'],
];
// Colores con buen contraste entre sí, tomados de la paleta de Génesis (sin neones).
export const COLORES_CLAN = ['#FF8463', '#63D4AA', '#F0CF8E', '#7A55B5', '#3B6FA8', '#C94B5B', '#2B7A66', '#241645', '#F3EAFF', '#D98A2B'];
const TOPES = { escudo: ESCUDOS.length, dibujo: DIBUJOS.length, fondo: COLORES_CLAN.length, tinta: COLORES_CLAN.length };
/** Solo números de las listas; dos colores iguales no se verían, así que se cambia el del dibujo. */
export function normalizarEmblema(e, semilla = '') {
  let h = 7; for (const c of String(semilla)) h = (h * 31 + c.charCodeAt(0)) % 100003;
  const base = { escudo: h % ESCUDOS.length, dibujo: (h >> 3) % DIBUJOS.length, fondo: (h >> 5) % 7, tinta: 8 }; const r = {};
  for (const [k, n] of Object.entries(TOPES)) r[k] = e && Number.isInteger(e[k]) && e[k] >= 0 && e[k] < n ? e[k] : base[k];
  if (r.tinta === r.fondo) r.tinta = r.fondo === 8 ? 7 : 8;
  return r;
}
export function emblemaSVG(e, { lado = 64, titulo = '' } = {}) {
  const x = normalizarEmblema(e); const f = COLORES_CLAN[x.fondo]; const t = COLORES_CLAN[x.tinta];
  return `<svg class="emblema" viewBox="0 0 100 100" width="${lado}" height="${lado}" ${titulo ? `role="img" aria-label="${titulo.replace(/[<>"&]/g, '')}"` : 'aria-hidden="true"'}><path d="${ESCUDOS[x.escudo][1]}" fill="${f}" stroke="#170A2C" stroke-width="5" stroke-linejoin="round"/><path d="${ESCUDOS[x.escudo][1]}" transform="translate(50 50) scale(.84) translate(-50 -50)" fill="none" stroke="${t}" stroke-width="3" stroke-linejoin="round"/><path d="${DIBUJOS[x.dibujo][1]}" transform="translate(50 50) scale(${x.escudo === 2 ? .7 : .84}) translate(-50 -50)" fill="${t}" fill-rule="evenodd"/></svg>`;
}
