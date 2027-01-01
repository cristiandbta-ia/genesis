// Génesis · juegos en línea: 5 en equipo (cooperativos) y 3 de 1 vs 1.
// Se juegan en salas: quien crea la sala es el anfitrión, comparte el código y los demás entran desde su teléfono.
// Todos corren la misma simulación con la misma semilla; el anfitrión ordena los toques de cada jugador.
export const MULTI = [
  { id: 'galactica', nombre: 'Galactica', tipo: 'equipo', min: 1, max: 4, genero: 'Naves', lema: 'Protejan la nave nodriza', color: '--a2', practicaConBanda: true,
    ayuda: 'Tu nave dispara sola: muévete y usa tu escudo. Júntense en un carril para romper los meteoros grandes o reparar a un compañero.' },
  { id: 'tripulacion2', nombre: 'Tripulación 2', tipo: 'equipo', min: 1, max: 4, genero: 'Artilleros en equipo', color: '--a3', miniatura: '/cristiandbta-ia/genesis/revision-portada/arcades2/comun/img/juegos/galactica.png', practicaConBanda: true, prueba: true, // en pausa (16 dic): fuera del Salón hasta retomarla
    ayuda: 'Apunta con el control redondo y mantén DISPARAR. Guarda los misiles para los meteoros grandes.' },
  // Prueba de mecánica: no sale en el Salón, se entra desde el mapa de la G.
  { id: 'nave', nombre: 'Tripulación 2 · La nave', tipo: 'equipo', min: 1, max: 4, genero: 'Prueba de mecánica', color: '--a2', miniatura: '/cristiandbta-ia/genesis/revision-portada/arcades2/comun/img/juegos/galactica.png', prueba: true, practicaConBanda: true,
    ayuda: 'Muévete por la nave y mantén USAR en cada cuarto. Apaguen incendios, tapen fugas y enfríen el reactor.' },
  { id: 'vitral', nombre: 'Vitral', tipo: 'equipo', min: 1, max: 4, genero: 'Rompecabezas', lema: 'Armen un vitral juntos', color: '--a1',
    ayuda: 'Atrapa los vidrios de tu color con la figura que te falta. Entre más rápido terminen los 5 vitrales, más puntos.' },
  { id: 'banda', nombre: 'Banda', tipo: 'equipo', min: 1, max: 4, genero: 'Música', lema: 'Cada quien un instrumento', color: '--acento', practicaConBanda: true,
    ayuda: 'Toca cada nota cuando llegue a la línea; en las largas, mantén presionado. Aguanta hasta el final de la canción.' },
  { id: 'expedicion', nombre: 'Expedición', tipo: 'equipo', min: 1, max: 4, genero: 'Aventura', lema: 'Un explorador, varios controles', color: '--a3',
    ayuda: 'Entre todos controlan a Kai: saltar, agacharse, disparar y escudo. Haz tu parte a tiempo.' },
  // Página propia con sus salas por código (hasta 4). En línea es gratis; costoLetal: 1 moneda por la competencia letal contra bots.
  // sinRegistro: no guarda repetición, puntaje ni experiencia. Su código se trae comprimido de su propio repositorio.
  { id: 'descerebrados', nombre: 'Descerebrados', tipo: 'equipo', min: 1, max: 4, genero: 'Artillería por turnos', lema: 'Apunta, dispara y rompe la tierra', color: '--a3', propia: true, costoLetal: 1, sinRegistro: true, miniatura: '/cristiandbta-ia/genesis/revision-portada/arcades2/comun/img/juegos/descerebrados.jpg',
    ayuda: 'Cuatro animales soldado y 9 armas. Juega contra bots, abre una sala para 4 o compite en el campeonato letal de 7 batallas.' },
  // Página propia en 3D (Three.js), con sus salas por código: no usa el motor de multi.js.
  { id: 'ajedrez', nombre: 'Ajedrez contrarreloj', tipo: 'duelo', min: 2, max: 2, genero: 'Estrategia', lema: '30 segundos por jugada', color: '--a3', propia: true,
    ayuda: 'Ajedrez clásico en 3D. Tienes 30 segundos por jugada.' },
  // Juego propio para una persona, con su página en 3D (Three.js): da experiencia por el tiempo que juegas.
  { id: 'querencia', nombre: 'Querencia', tipo: 'solo', min: 1, max: 1, genero: 'Granja', lema: 'Haz crecer tu granja junto al mar', color: '--a2', propia: true, miniatura: '/multi/querencia/img/miniatura.webp',
    ayuda: 'Siembra, cría animales, hornea y vende. Cumple pedidos y concursa con tus calabazas.' },
  // Juego propio para una persona, con el taller para armar mazmorras. Un solo archivo, armado en su repositorio privado: no se edita aquí.
  // sinRegistro: el avance se guarda en el teléfono; no cobra ni da puntaje o experiencia.
  // pronto: sale en «Muy pronto» con «Jugar demo» y «Dar Hype».
  // comunidad: se publica por la Incubadora. Al lanzarse ahí pasa solo a «Juegos de la comunidad» y se avisa a quienes dieron Hype.
  { id: 'mazmorras', nombre: 'Mazmorras Maker', tipo: 'solo', min: 1, max: 1, genero: 'Mazmorras', lema: 'Baja, junta espadas y vence a El Carnicero', color: '--a1', propia: true, sinRegistro: true, pronto: true, comunidad: true, miniatura: '/cristiandbta-ia/genesis/revision-portada/arcades2/comun/img/juegos/mazmorras.jpg',
    ayuda: 'Pelea contra cientos de esbirros con tu espada y tu lobo. También puedes armar tus propias mazmorras.' },
  { id: 'rebote', nombre: 'Rebote', tipo: 'duelo', min: 2, max: 2, genero: 'Reflejos', lema: 'Que no se te pase la pelota', color: '--a1',
    ayuda: 'Mantén ◀ o ▶ para mover tu paleta. Muévela al pegarle y sale con efecto. Gana quien llegue a 5.' },
  { id: 'frente', nombre: 'Frente a frente', tipo: 'duelo', min: 2, max: 2, genero: 'Duelo', lema: 'Esquiva, apunta y dispara', color: '--a2',
    ayuda: 'Cúbrete tras los asteroides y dispara. Gana quien acierte 5 veces.' },
];
export const multiPorId = (id) => MULTI.find((j) => j.id === id) || null;
// El juego del catálogo que abre un enlace de la Incubadora (https://…/multi/mazmorras/), o null si vive en otro lado.
const SITIO = 'genesis-ebon-nine.vercel.app';
export function juegoDeEnlace(enlace) {
  let u; try { u = new URL(enlace); } catch { return null; }
  const m = u.protocol === 'https:' && u.hostname === SITIO && /^\/multi\/([a-z0-9-]+)\/?$/.exec(u.pathname);
  return (m && MULTI.find((j) => j.id === m[1] && j.comunidad)) || null;
}
// Colores de los jugadores (variables de la paleta).
export const COLORES = ['--a1', '--a2', '--acento', '--a3'];
