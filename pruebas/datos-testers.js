// Tres testers inventados, con la forma que responde reporte_testers (supabase/testers.sql).
const D = 864e5;
const u = (t, c, min, n = 1) => ({ t, c, s: Math.round(min * 60), n });
export const EJEMPLO = (ahora) => { const en = (ms) => new Date(ahora - ms).toISOString(); return [
  { id: 1, usuario: 'ejemplo', nombre: 'Tester A', codigo: 'TEST-EJEM-PLOA', grupo: 'Ejemplo', apodo: 'Apodo A', inicio: en(7.5 * D), fin: en(0.5 * D), salio: null, dias: { 1: 2900, 2: 1500, 3: 2400, 5: 1900, 6: 900, 7: 2100 },
    uso: [u('juego', 'querencia', 88, 7), u('juego', 'salto', 42, 9), u('juego', 'ritmo', 21, 3), u('seccion', 'salon', 18, 22), u('seccion', 'perfil-cuenta', 12, 8), u('seccion', 'tabla', 9, 11), u('seccion', 'mercado-biblioteca', 5, 2), u('partida', 'salto', 0, 31), u('partida', 'ritmo', 0, 6), u('accion', 'estrellas', 0, 1)],
    ultimo: { t: 'juego', c: 'querencia', en: en(0.8 * D) }, errores: [{ donde: 'ritmo', texto: 'Las notas largas se cortan si toco otra al mismo tiempo.', estado: 'nuevo', valido: null, creado: en(4 * D) }], hype: ['mazmorras', 'querencia'], hypeProyectos: 0 },
  { id: 2, usuario: 'ejemplo', nombre: 'Tester B', codigo: 'TEST-EJEM-PLOB', grupo: 'Ejemplo', apodo: 'Apodo B', inicio: en(4.3 * D), fin: en(-2.7 * D), salio: null, dias: { 1: 700, 2: 240 },
    uso: [u('juego', 'ajedrez', 7, 2), u('seccion', 'salon', 4, 6), u('seccion', 'portada', 3, 2), u('juego', 'torre', 1.5, 1)], ultimo: { t: 'juego', c: 'ajedrez', en: en(3.1 * D) }, errores: [], hype: [], hypeProyectos: 0 },
  { id: 3, usuario: 'ejemplo', nombre: 'Tester C', codigo: 'TEST-EJEM-PLOC', grupo: 'Ejemplo', apodo: null, inicio: en(2.2 * D), fin: en(-4.8 * D), salio: null, dias: { 1: 1800, 2: 2600, 3: 600 },
    uso: [u('juego', 'descerebrados', 46, 4), u('juego', 'salto', 14, 3), u('seccion', 'salon', 11, 9), u('seccion', 'tv', 9, 3), u('seccion', 'mercado-tienda', 3, 2), u('partida', 'salto', 0, 9)],
    ultimo: { t: 'seccion', c: 'tv', en: en(0.1 * D) }, errores: [{ donde: 'tv', texto: 'El video se queda en negro al girar el teléfono.', estado: 'revisado', valido: true, creado: en(1 * D) }], hype: ['mazmorras'], hypeProyectos: 0 },
]; };
