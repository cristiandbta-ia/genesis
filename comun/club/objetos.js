// El catálogo de objetos con que una guild decora su fachada y su club. PRECIOS Y RAREZAS SON PROPUESTA, sin aprobar: se cambian aquí.
// donde: 'fachada' | 'club' | 'ambos'. va: 'piso' | 'pared' | 'techo' (cuelga) | 'azotea'. r: cuánto estorba al caminar (0: se pisa).
export const OBJETOS = [
  /* ---------- Por fuera ---------- */
  { id: 'macetero', nombre: 'Maceta de barrio', donde: 'ambos', va: 'piso', rareza: 'comun', precio: 10, r: .34 },
  { id: 'huacal', nombre: 'Huacal de frutas', donde: 'ambos', va: 'piso', rareza: 'comun', precio: 15, r: .4 },
  { id: 'banco', nombre: 'Banca de madera', donde: 'ambos', va: 'piso', rareza: 'comun', precio: 20, r: .55 },
  { id: 'jardinera', nombre: 'Jardinera de pared', donde: 'fachada', va: 'pared', rareza: 'comun', precio: 15, r: .5 },
  { id: 'farol-papel', nombre: 'Farol de papel', donde: 'ambos', va: 'techo', rareza: 'comun', precio: 20, r: 0 },
  { id: 'pizarron', nombre: 'Pizarrón de la calle', donde: 'fachada', va: 'piso', rareza: 'comun', precio: 20, r: .3 },
  { id: 'bici', nombre: 'Bici con flores', donde: 'fachada', va: 'piso', rareza: 'poco-comun', precio: 40, r: .7 },
  { id: 'gato', nombre: 'Gato dormilón', donde: 'ambos', va: 'piso', rareza: 'poco-comun', precio: 45, r: .32 },
  { id: 'sombrilla', nombre: 'Mesita con sombrilla', donde: 'fachada', va: 'piso', rareza: 'poco-comun', precio: 50, r: .6 },
  { id: 'veleta', nombre: 'Veleta de gallo', donde: 'fachada', va: 'azotea', rareza: 'poco-comun', precio: 45, r: .4 },
  { id: 'estrella', nombre: 'Estrella de siete picos', donde: 'ambos', va: 'techo', rareza: 'rara', precio: 80, r: 0 },
  { id: 'luna', nombre: 'Letrero de luna', donde: 'ambos', va: 'pared', rareza: 'rara', precio: 75, r: .5 },
  { id: 'telescopio', nombre: 'Telescopio', donde: 'ambos', va: 'azotea', piso: true, rareza: 'rara', precio: 90, r: .4 },
  { id: 'fuente', nombre: 'Fuente de talavera', donde: 'ambos', va: 'piso', rareza: 'epica', precio: 180, r: .8 },
  { id: 'globo', nombre: 'Globo de papel', donde: 'fachada', va: 'azotea', rareza: 'legendaria', precio: 400, r: .8 },
  /* ---------- Por dentro ---------- */
  { id: 'tapete', nombre: 'Tapete de estrella', donde: 'club', va: 'piso', rareza: 'comun', precio: 20, r: 0, ancho: 1.7 },
  { id: 'cojines', nombre: 'Montón de cojines', donde: 'club', va: 'piso', rareza: 'comun', precio: 15, r: .4 },
  { id: 'lampara', nombre: 'Lámpara de pie', donde: 'club', va: 'piso', rareza: 'comun', precio: 25, r: .26 },
  { id: 'sillon', nombre: 'Sillón de sala', donde: 'club', va: 'piso', rareza: 'poco-comun', precio: 45, r: .85 },
  { id: 'mesita', nombre: 'Mesa con café', donde: 'club', va: 'piso', rareza: 'poco-comun', precio: 35, r: .6 },
  { id: 'cuadro', nombre: 'Cuadro de volcán', donde: 'club', va: 'pared', rareza: 'comun', precio: 25, r: .6 },
  { id: 'reloj', nombre: 'Reloj de cucú', donde: 'club', va: 'pared', rareza: 'poco-comun', precio: 50, r: .45 },
  { id: 'librero', nombre: 'Librero lleno', donde: 'club', va: 'piso', rareza: 'poco-comun', precio: 60, r: .7 },
  { id: 'tocadiscos', nombre: 'Tocadiscos', donde: 'club', va: 'piso', rareza: 'rara', precio: 85, r: .45 },
  { id: 'pecera', nombre: 'Pecera grande', donde: 'club', va: 'piso', rareza: 'rara', precio: 95, r: .7 },
  { id: 'hamaca', nombre: 'Hamaca de colores', donde: 'club', va: 'piso', rareza: 'rara', precio: 90, r: .8 },
  { id: 'candil', nombre: 'Candil de vidrio', donde: 'club', va: 'techo', rareza: 'epica', precio: 160, r: 0 },
  { id: 'globo-terraqueo', nombre: 'Globo de mundos', donde: 'club', va: 'piso', rareza: 'epica', precio: 150, r: .5 },
  { id: 'nook', nombre: 'Book nook de barrio', donde: 'club', va: 'piso', rareza: 'epica', precio: 200, r: .55 },
  { id: 'arbol', nombre: 'Árbol de luz', donde: 'club', va: 'piso', rareza: 'legendaria', precio: 450, r: .6 },
  { id: 'portalito', nombre: 'Portal de bolsillo', donde: 'club', va: 'piso', rareza: 'mitica', precio: 1200, r: .75 },
];
export const objeto = (id) => OBJETOS.find((o) => o.id === id) || null;
export const RAREZA = { comun: ['Común', '#C9BDE0'], 'poco-comun': ['Poco común', '#63D4AA'], rara: ['Rara', '#7FB6E8'], epica: ['Épica', '#C79BF0'], legendaria: ['Legendaria', '#F2B85A'], mitica: ['Mítica', '#FF9C7E'], magnifica: ['Magnífica', '#FFE9B0'] };
/** Cuántas piezas caben en cada lado. */
export const TOPE = { fachada: 12, club: 30 };
