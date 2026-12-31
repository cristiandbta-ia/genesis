// Génesis en computadora (y tableta acostada): en pantallas anchas carga la Plaza, el menú lateral y la columna «En vivo».
// Los teléfonos solo leen estas líneas: lo demás vive en comun/pc/ y su hoja de estilos lleva la misma medida.
export const ANCHA = '(min-width:1024px) and (min-height:520px)';
if (typeof window !== 'undefined' && window.matchMedia) {
  const m = window.matchMedia(ANCHA); let lista = false;
  const armar = () => { if (m.matches && !lista) { lista = true; import('./pc/pc.js').then((x) => x.armar(m)).catch(() => { lista = false; }); } };
  if (m.addEventListener) m.addEventListener('change', armar);
  armar();
}
