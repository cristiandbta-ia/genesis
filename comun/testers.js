// Semana de prueba de los testers: lo que se les avisa, cómo se llama cada lugar y las cuentas del reporte.
// Lo usan el teléfono (canje, reporte de Equipo) y el servidor. Las tablas están en supabase/testers.sql.
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

export const DIAS = 7; // la semana la cuenta la base desde el canje (testers.fin)
// Bonificación que aparece puesta al crear códigos; el fundador la cambia ahí mismo.
export const BONO = { monedas: 150, xp: 0, doradas: 1 };
export const MAX_CODIGOS = 50; // por tanda
// Lo que el tester lee al poner su código. AVISO dice qué se guarda: va siempre antes de canjear, y si cambia lo que se registra, cambia aquí también.
export const BIENVENIDA = {
  titulo: '¡Te damos la bienvenida a Génesis!',
  texto: 'Nos complace que seas de los primeros en probar nuestros juegos.',
  monedas: 'Tienes monedas adicionales para que explores más de todo lo que Génesis te puede ofrecer:',
  escucha: 'Estaremos atentos a escuchar cómo te ha parecido la experiencia.',
  buzon: 'Escríbenos en Buzón principal', // enlaza al Buzón de cartas
};
export const AVISO = {
  corto: `Durante tus primeros ${DIAS} días guardamos tu actividad en Génesis para mejorarla.`,
  detalle: 'Guardamos con tu cuenta cuándo entras, cuánto tiempo, qué secciones y juegos abres, tus partidas, tu Hype, tus calificaciones y los errores que reportes. Solo lo ven los fundadores. No guardamos tus publicaciones, tu ubicación ni otros sitios. Puedes salir cuando quieras y conservas tus monedas.',
};

const LUGARES = {
  portada: 'Portada', salon: 'Salón', tabla: 'Gran Tabla', tv: 'TV', reportar: 'Reportar un error', buzon: 'Buzón de cartas', incubadora: 'Incubadora',
  'mercado-biblioteca': 'Biblioteca', 'mercado-tienda': 'Tienda', 'mercado-bazar': 'Bazar', 'mercado-pieza': 'Bazar › Producto', 'mercado-juegos': 'Mercado › Juegos', lector: 'Leyendo un libro',
  'perfil-cuenta': 'Perfil', 'perfil-libros': 'Perfil › Libros', 'perfil-tv': 'Perfil › TV', 'perfil-coleccionables': 'Logros', 'perfil-creadores': 'Creadores', 'perfil-apoyos': 'Perfil › Apoyos', 'perfil-comunidad': 'Comunidad', 'perfil-equipo': 'Equipo',
  revista: 'Revista', 'otro-perfil': 'Perfil de otro jugador', mesa: 'Juegos de mesa', otra: 'Otra página',
};
const TODOS = [...JUEGOS, ...MULTI];
export const nombreDe = (c) => LUGARES[c] || (TODOS.find((j) => j.id === c) || {}).nombre || c;
// Juegos que avisan cada partida terminada. En los demás (Querencia, Descerebrados, Mazmorras) solo se sabe el tiempo.
const SIN_PARTIDAS = ['querencia'];
export const cuentaPartidas = (id) => { const j = TODOS.find((x) => x.id === id); return Boolean(j) && !j.sinRegistro && !SIN_PARTIDAS.includes(id); };

export function duracion(seg) {
  const m = Math.round((Number(seg) || 0) / 60); if (!seg) return '0 min'; if (m < 1) return 'menos de 1 min';
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
}

const DIA = 864e5;
// Un renglón del reporte de la base → lo que se muestra de ese tester.
export function resumen(f, ahora = Date.now()) {
  const inicio = Date.parse(f.inicio); const corte = Math.min(Date.parse(f.fin), f.salio ? Date.parse(f.salio) : Infinity);
  const termino = corte <= ahora; const dia = Math.max(1, Math.min(DIAS, Math.floor((Math.min(ahora, corte - 1) - inicio) / DIA) + 1));
  const dias = Array.from({ length: DIAS }, (_, k) => { const s = Number((f.dias || {})[k + 1]); return { dia: k + 1, segundos: s || 0, entro: Object.hasOwn(f.dias || {}, k + 1), llego: k + 1 <= dia }; });
  const de = (t) => (f.uso || []).filter((x) => x.t === t).map((x) => ({ c: x.c, segundos: Number(x.s) || 0, veces: Number(x.n) || 0 }));
  const partidas = de('partida'); const partidasDe = (c) => (partidas.find((x) => x.c === c) || { veces: 0 }).veces;
  const juegos = de('juego').map((j) => ({ ...j, partidas: cuentaPartidas(j.c) ? partidasDe(j.c) : null }));
  for (const p of partidas) if (!juegos.some((j) => j.c === p.c)) juegos.push({ c: p.c, segundos: 0, veces: 0, partidas: p.veces });
  const accion = (c) => de('accion').filter((x) => x.c === c).reduce((t, x) => t + x.veces, 0);
  return {
    ...f, dia, termino, dias, diasActivos: dias.filter((d) => d.entro).length, segundos: dias.reduce((t, d) => t + d.segundos, 0),
    secciones: de('seccion'), juegos, partidas: partidas.reduce((t, x) => t + x.veces, 0),
    // Abrió el juego y no terminó ninguna partida: ahí puede estar un problema.
    sinTerminar: juegos.filter((j) => j.partidas === 0).map((j) => j.c),
    errores: f.errores || [], hype: f.hype || [], hypes: (f.hype || []).length + (Number(f.hypeProyectos) || 0), calificaciones: accion('estrellas'),
    ultimo: f.ultimo || null, sinVolver: !termino && (!f.ultimo || ahora - Date.parse(f.ultimo.en) > 2 * DIA),
  };
}
// Lo mismo, sumado de todo el grupo.
export function grupo(lista) {
  const n = lista.length; const media = (f) => (n ? lista.reduce((t, x) => t + f(x), 0) / n : 0);
  const junta = (campo) => {
    const t = {};
    for (const x of lista) for (const y of x[campo]) { const z = t[y.c] || (t[y.c] = { c: y.c, testers: 0, segundos: 0, partidas: cuentaPartidas(y.c) ? 0 : null }); z.testers += 1; z.segundos += y.segundos; if (z.partidas !== null) z.partidas += y.partidas || 0; }
    return Object.values(t).sort((a, b) => b.testers - a.testers || b.segundos - a.segundos);
  };
  const juegos = junta('juegos'); const ultimos = {};
  for (const x of lista) if (x.ultimo && (x.termino || x.sinVolver)) ultimos[x.ultimo.c] = (ultimos[x.ultimo.c] || 0) + 1;
  return {
    n, terminaron: lista.filter((x) => x.termino).length, diasActivos: media((x) => x.diasActivos), segundos: media((x) => x.segundos), partidas: lista.reduce((t, x) => t + x.partidas, 0),
    // De quienes ya llegaron a ese día, cuántos entraron.
    porDia: Array.from({ length: DIAS }, (_, k) => { const l = lista.filter((x) => x.dias[k].llego); return { dia: k + 1, llegaron: l.length, entraron: l.filter((x) => x.dias[k].entro).length }; }),
    secciones: junta('secciones'), juegos, sinAbrir: TODOS.filter((j) => !j.prueba && !juegos.some((y) => y.c === j.id)).map((j) => j.id),
    sinTerminar: Object.entries(lista.flatMap((x) => x.sinTerminar).reduce((t, c) => ({ ...t, [c]: (t[c] || 0) + 1 }), {})).map(([c, testers]) => ({ c, testers })).sort((a, b) => b.testers - a.testers),
    ultimos: Object.entries(ultimos).map(([c, testers]) => ({ c, testers })).sort((a, b) => b.testers - a.testers),
    errores: lista.reduce((t, x) => t + x.errores.length, 0), hypes: lista.reduce((t, x) => t + x.hypes, 0), calificaciones: lista.reduce((t, x) => t + x.calificaciones, 0),
  };
}
