// Revista de Genesis · configuración editorial (secciones, formatos fijos, escala de calificación y espacios de anuncios).
// Lo marcado como PROPUESTA está a la espera de que Cristian lo confirme.
// NOMBRE es provisional: cambiarlo aquí cambia toda la revista.
export const NOMBRE = 'Revista Retro Neón';
export const LEMA = 'Videojuegos con huella latina';
export const BASE = '/revista';

// Secciones fijas. frecuencia = PROPUESTA (pensada para 1 hora diaria de trabajo editorial).
export const SECCIONES = [
  { id: 'noticias', nombre: 'Noticias', corto: 'Noticias', color: '--a2', frecuencia: '2 por semana (martes y viernes)',
    descripcion: 'Lo que pasa en la industria, con foco en Latinoamérica. Cada nota trae sus fuentes.' },
  { id: 'resenas', nombre: 'Reseñas', corto: 'Reseñas', color: '--a1', frecuencia: '1 cada 2 semanas (lunes)',
    descripcion: 'Análisis de juegos con ficha, calificación del 0 al 10 y para quién es.' },
  { id: 'entrevistas', nombre: 'Entrevistas', corto: 'Entrevistas', color: '--acento', frecuencia: '1 al mes',
    descripcion: 'Conversaciones con quienes hacen juegos en la región. Cierran siempre con «Las cinco de siempre».' },
  { id: 'eventos', nombre: 'Eventos', corto: 'Eventos', color: '--a3', frecuencia: 'Cuando pasan, más una agenda al mes',
    descripcion: 'Cobertura de ferias, premios, game jams y torneos: qué pasó y qué viene.' },
  { id: 'devlog', nombre: 'Devlog', corto: 'Devlog', color: '--a2', frecuencia: '1 por semana (miércoles)',
    descripcion: 'Tutoriales para crear juegos, con prompts en español listos para copiar.' },
  { id: 'mesa', nombre: 'De la mesa a la pantalla', corto: 'Mesa', color: '--a3', frecuencia: '1 al mes',
    descripcion: 'Videojuegos inspirados en juegos de mesa: qué tomaron del tablero y qué cambió en la pantalla.' },
];
export const seccionPorId = (id) => SECCIONES.find((s) => s.id === id) || null;

// Escala de las reseñas: del 0 al 10, de medio en medio punto.
export const ESCALA = [
  { desde: 9, sello: 'Imprescindible', texto: 'Juégalo aunque no sea tu género.' },
  { desde: 7, sello: 'Recomendado', texto: 'Muy bueno en lo que propone, con detalles por pulir.' },
  { desde: 5, sello: 'Con reservas', texto: 'Tiene ideas que valen, pero cuesta recomendarlo a todos.' },
  { desde: 0, sello: 'No recomendado', texto: 'Hoy no compensa tu tiempo.' },
];
export const selloDe = (nota) => ESCALA.find((e) => Number(nota) >= e.desde) || ESCALA[ESCALA.length - 1];
export const CRITERIOS = [
  { id: 'jugabilidad', nombre: 'Jugabilidad' },
  { id: 'arte', nombre: 'Arte y sonido' },
  { id: 'originalidad', nombre: 'Originalidad' },
  { id: 'rejugable', nombre: 'Ganas de volver' },
];
export const EDADES = ['Todo público', '7 años o más', '10 años o más', '13 años o más', '16 años o más', '18 años o más'];
export const COPIAS = ['Comprada por la revista', 'Cedida por el estudio', 'Juego de la casa', 'Gratis para todos'];

// Juegos externos citados: solo su tráiler o demo en YouTube, para apoyarlos con vistas. Sin enlaces a tiendas ni a donde jugarlos.
const VIDEOS = { id: 'videos', nombre: 'Tráilers o demos en YouTube de los juegos citados (uno por renglón: Juego | enlace)', tipo: 'lineas', max: 6 };

// Formato fijo de cada sección: los datos de la ficha. tipo: texto, lineas (una por renglón), nota, select, enlace, casilla.
export const FORMATOS = {
  noticias: [
    { id: 'por_que_importa', nombre: 'Por qué importa', tipo: 'texto', max: 280, obligatorio: true },
    VIDEOS,
  ],
  resenas: [
    { id: 'juego', nombre: 'Juego', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'estudio', nombre: 'Estudio', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'pais', nombre: 'País del estudio', tipo: 'texto', max: 40 },
    { id: 'plataformas', nombre: 'Plataformas', tipo: 'texto', max: 120 },
    { id: 'lanzamiento', nombre: 'Lanzamiento', tipo: 'texto', max: 40 },
    { id: 'precio', nombre: 'Precio', tipo: 'texto', max: 40 },
    { id: 'jugado_en', nombre: 'Lo jugamos en', tipo: 'texto', max: 60, obligatorio: true },
    { id: 'horas', nombre: 'Horas jugadas', tipo: 'texto', max: 20, obligatorio: true },
    { id: 'copia', nombre: 'Copia', tipo: 'select', opciones: COPIAS, obligatorio: true },
    { id: 'edad', nombre: 'Para quién', tipo: 'select', opciones: EDADES, obligatorio: true },
    { id: 'nota', nombre: 'Calificación (0 a 10)', tipo: 'nota', obligatorio: true },
    ...CRITERIOS.map((c) => ({ id: `c_${c.id}`, nombre: c.nombre, tipo: 'nota' })),
    { id: 'veredicto', nombre: 'Veredicto en una frase', tipo: 'texto', max: 160, obligatorio: true },
    { id: 'lo_mejor', nombre: 'Lo mejor', tipo: 'lineas', max: 4, obligatorio: true },
    { id: 'lo_que_falla', nombre: 'Lo que falla', tipo: 'lineas', max: 4, obligatorio: true },
    { id: 'si_te_gusto', nombre: 'Si te gustó…', tipo: 'texto', max: 120 },
    { id: 'jugar', nombre: 'Jugar ahora, solo si es un juego de Genesis (por ejemplo /juegos/ritmo/)', tipo: 'enlace' },
    { id: 'video', nombre: 'Tráiler o demo en YouTube (juegos externos: nunca enlaces a tiendas)', tipo: 'enlace' },
    { id: 'promocion', nombre: 'Juego del programa «Promociona tu juego»', tipo: 'casilla' },
  ],
  entrevistas: [
    { id: 'entrevistado', nombre: 'Persona entrevistada', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'rol', nombre: 'Qué hace', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'estudio', nombre: 'Estudio', tipo: 'texto', max: 80 },
    { id: 'pais', nombre: 'País', tipo: 'texto', max: 40 },
    { id: 'juego', nombre: 'Juego del que hablamos', tipo: 'texto', max: 80 },
    VIDEOS,
    { id: 'medio', nombre: 'Cómo fue', tipo: 'select', opciones: ['En persona', 'Videollamada', 'Por escrito'], obligatorio: true },
    { id: 'aprobada', nombre: 'La persona entrevistada leyó y aprobó el texto final', tipo: 'casilla', obligatorio: true },
  ],
  eventos: [
    VIDEOS,
    { id: 'evento', nombre: 'Evento', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'fecha_evento', nombre: 'Cuándo fue', tipo: 'texto', max: 60, obligatorio: true },
    { id: 'lugar', nombre: 'Dónde', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'sitio', nombre: 'Sitio oficial', tipo: 'enlace' },
    { id: 'destacados', nombre: 'Lo más destacado', tipo: 'lineas', max: 5, obligatorio: true },
    { id: 'proximo', nombre: 'Lo que viene', tipo: 'texto', max: 200 },
  ],
  devlog: [
    { id: 'herramienta', nombre: 'Herramienta', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'nivel', nombre: 'Nivel', tipo: 'select', opciones: ['Primeros pasos', 'Intermedio', 'Avanzado'], obligatorio: true },
    { id: 'tiempo', nombre: 'Tiempo', tipo: 'texto', max: 40, obligatorio: true },
    { id: 'resultado', nombre: 'Al terminar tendrás', tipo: 'texto', max: 160, obligatorio: true },
  ],
  mesa: [
    VIDEOS,
    { id: 'juego_mesa', nombre: 'Juego de mesa', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'videojuego', nombre: 'Videojuego', tipo: 'texto', max: 80, obligatorio: true },
    { id: 'relacion', nombre: 'Relación', tipo: 'select', opciones: ['Adaptación oficial', 'Inspirado en', 'Toma una mecánica'], obligatorio: true },
    { id: 'mecanica', nombre: 'Mecánica que viaja del tablero a la pantalla', tipo: 'texto', max: 160, obligatorio: true },
    { id: 'jugadores', nombre: 'Jugadores', tipo: 'texto', max: 40 },
    { id: 'edad', nombre: 'Para quién', tipo: 'select', opciones: EDADES },
  ],
};

// Espacios de publicidad (PROPUESTA). Hoy solo muestran anuncios de la casa; nunca en cuentas de niño.
// Nunca dentro de la ficha de una reseña ni entre la calificación y el veredicto.
export const ESPACIOS = {
  'portada-patrocinio': { nombre: 'Patrocinio de portada', medida: 'Banner ancho debajo de los destacados' },
  'articulo-medio': { nombre: 'Dentro del artículo, después del tercer párrafo', medida: '300 × 250' },
  'articulo-final': { nombre: 'Al final del artículo', medida: '320 × 100' },
  'seccion-patrocinio': { nombre: 'Patrocinio de una sección', medida: 'Logo y frase arriba de la sección' },
};

// Límites de los artículos.
export const LIMITES = { titulo: [8, 110], entrada: [20, 280], cuerpo: [200, 30000], fuentes: 12 };

// «Promociona tu juego» (PROPUESTA): un colega postula su videojuego externo (Steam, itch.io, consolas, celular) y Genesis
// le da publicidad interna, reseña honesta y videos con el material que el estudio autoriza, invitando a ver su video promocional en YouTube (sin enlaces a tiendas en lo publicado).
export const PROMO = {
  semanas: 4,
  cupos: 2, // juegos promocionados al mismo tiempo
  diasRevision: 7,
  estados: { revision: 'En revisión', aceptada: 'Aceptada', rechazada: 'No aceptada', terminada: 'Terminada' },
  etapas: ['Lanzado', 'Acceso anticipado', 'Demo disponible', 'Próximamente'],
  // Dónde está o estará el juego (se marca aunque aún no salga).
  tiendas: ['Steam', 'itch.io', 'Epic Games Store', 'GOG', 'Navegador (web)', 'Google Play', 'App Store', 'Nintendo eShop', 'PlayStation Store', 'Xbox', 'Otra'],
  maxEnlaces: 4, maxRedes: 6,
  copias: ['Enviaré una clave para la reseña', 'Hay demo o versión gratis pública', 'Por ahora no'],
  pide: ['Reseña', 'Video corto', 'Video de gameplay', 'Publicidad en Genesis', 'Noticia de lanzamiento'],
  paquete: [
    ['Ficha en la vitrina', 'Tu juego en «Juegos promocionados» con botón a tu video promocional en YouTube.'],
    ['Publicidad en Genesis', 'Tu juego rota en los espacios de anuncios de la revista y en la pausa entre partidas del salón, marcado «Promocionado».'],
    ['Reseña honesta', 'Con el formato de la revista y calificación independiente. Si solo hay demo, «Primeras impresiones» sin calificación.'],
    ['Videos', 'Un video corto vertical y uno de gameplay con tu tráiler, tus capturas o lo que jugamos, siempre con crédito y enlace a tu video promocional.'],
    ['Noticia', 'Si lanzas, sales en acceso anticipado o abres demo durante la promoción, lo contamos en Noticias.'],
  ],
  reglas: [
    'La promoción no compra la calificación: la reseña es honesta y puede no ser favorable.',
    'Todo lo promocionado se marca como «Promocionado».',
    'Solo usamos los enlaces y el material que nos das o que tu estudio publica, con crédito. No inventamos reseñas ni opiniones de jugadores.',
    'Puedes corregir datos de la ficha (fecha, precio, plataformas) antes de publicar; la opinión es de la redacción.',
    'No aceptamos juegos con apuestas, contenido sexual explícito ni material que no sea tuyo. Juegos para mayores no se muestran a cuentas de niño.',
    'Por ahora el programa no tiene costo y no aceptamos pagos.',
  ],
};
