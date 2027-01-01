// Renombre de una guild: qué tan bien juega junta, sin importar su tamaño. PROPUESTA, sin aprobar: los montos se cambian aquí.
// Se mide cada semana y siempre por persona activa, así que una guild de 4 puede tener mejor casa que una de 50.
export const PARTES = [
  { id: 'juntos', nombre: 'Jugar juntos', texto: '10 partidas en grupo por persona', tope: 40 },
  { id: 'constancia', nombre: 'Constancia', texto: 'Días de la semana con 3 personas o más', tope: 35 },
  { id: 'bienvenida', nombre: 'Buena bienvenida', texto: 'Que quienes entran se queden', tope: 15 },
  { id: 'caceria', nombre: 'Cacería', texto: 'Completa la cacería de la semana', tope: 10 },
];
export const NIVELES = [
  { nivel: 1, desde: 0, casa: 'Casa de barrio con macetas' },
  { nivel: 2, desde: 25, casa: 'Toldo, faroles y bugambilias' },
  { nivel: 3, desde: 45, casa: 'Segundo piso con balcón' },
  { nivel: 4, desde: 65, casa: 'Mirador con cúpula de azulejo' },
  { nivel: 5, desde: 85, casa: 'Cúpula dorada y estrellas' },
];
const entre = (x, a, b) => Math.max(a, Math.min(b, Number(x) || 0));
/** semana: { activas, partidas, dias, entraron, siguen, caceria } → puntos por parte, renombre (0 a 100) y nivel de la casa. */
export function renombreDe(s = {}) {
  const n = Math.max(3, entre(s.activas, 0, 50)); // con menos de 3 personas se divide entre 3: hace falta grupo
  const partes = {
    juntos: Math.round(entre((s.partidas || 0) / n, 0, 10) * 4),
    constancia: Math.round(entre(s.dias, 0, 7) * 5),
    bienvenida: s.entraron > 0 ? Math.round(entre(s.siguen / s.entraron, 0, 1) * 15) : 0,
    caceria: s.caceria ? 10 : 0,
  };
  const renombre = Object.values(partes).reduce((a, b) => a + b, 0);
  return { partes, renombre, nivel: NIVELES.filter((x) => renombre >= x.desde).pop().nivel };
}
export const siguiente = (renombre) => NIVELES.find((x) => x.desde > renombre) || null;
