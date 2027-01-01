// Génesis · progreso de la cuenta: coleccionables (insignias), experiencia y niveles.
// Módulo puro: lo usan el teléfono (invitados) y el servidor (cuentas) con las mismas reglas.

// ---------- Niveles ----------
// Experiencia para pasar del nivel n al n+1: un factor constante (25) y uno incremental, 30 × (1.10^(n−1) − 1),
// que casi no pesa en los primeros niveles y crece en los altos. Con las simulaciones de jugadores:
// nivel 8 ≈ 250 XP (el primer día), nivel 21 ≈ 1 600 XP (2 a 4 semanas jugando seguido),
// nivel 42 ≈ 14 400 XP (unos 6 meses; antes con premios semanales, vistas y roles).
export const CURVA = { constante: 25, incremental: 30, crecimiento: 1.10 };
export const xpParaSubir = (n) => Math.round(CURVA.constante + CURVA.incremental * (Math.pow(CURVA.crecimiento, n - 1) - 1));
export function xpTotal(n) { let t = 0; for (let k = 1; k < n; k += 1) t += xpParaSubir(k); return t; }
export function nivelDe(xp) {
  let n = 1; let resto = Math.max(0, Math.floor(xp || 0));
  while (resto >= xpParaSubir(n)) { resto -= xpParaSubir(n); n += 1; }
  return { nivel: n, dentro: resto, falta: xpParaSubir(n) - resto, paraSubir: xpParaSubir(n) };
}
export const ETAPAS = [
  { desde: 1, hasta: 7, nombre: 'Novato' },
  { desde: 8, hasta: 20, nombre: 'Explorador' },
  { desde: 21, hasta: 42, nombre: 'Coleccionista' },
  { desde: 43, hasta: 9999, nombre: 'Leyenda' },
];
export const etapaDe = (nivel) => ETAPAS.find((e) => nivel >= e.desde && nivel <= e.hasta).nombre;

// ---------- Experiencia ----------
// Las insignias dan más mientras más difíciles: cada escalón vale el doble del anterior.
export const XP_DIFICULTAD = { 1: 10, 2: 25, 3: 50, 4: 100, 5: 200, 6: 400 };
export const XP = {
  moneda: 1,             // por cada moneda gastada (útil en los niveles bajos)
  dorada: 30,            // la moneda dorada vale como 30 monedas
  visita: 1,             // entrar el día; se multiplica por los días de racha
  rachaTope: 10,         // el multiplicador de racha llega hasta ×10
  enLinea: 12,           // cada partida en línea con otras personas
  practica: 6,           // cada partida en línea practicando solo contra la máquina (monto propuesto)
  seguidas5: 15,         // 5 partidas seguidas del mismo juego
  seguidas20: 60,        // 20 partidas seguidas del mismo juego
  tiempo: 5,             // cada 10 minutos activos en una misma partida (regla de Cristian)
  regreso: 3,            // bono pequeño: volver hoy a un juego que jugaste ayer (monto propuesto)
};
// Tiempo activo: 5 XP por cada 10 minutos activos de una misma partida, hasta 3 horas al día.
// Si jugaste ese juego ayer, sus primeros 20 minutos activos de hoy valen el doble.
// Un tramo de más de 20 s sin tocar nada solo cuenta 20 s.
export const TIEMPO = { bloque: 600, topeDia: 3 * 3600, doble: 1200, hueco: 20 };

// ---------- Interruptor de los premios del arcade ----------
// Semanales: apagados desde la semana del 28 de diciembre de 2026 (la del 21 al 27 fue la última con premio).
// Mensuales, por ahora: desde enero de 2027; cada mes se paga una vez, al entrar en el mes siguiente.
// Para volver a los semanales: en SEMANAS_SIN_PREMIO.hasta va el lunes de la última semana sin premio, y en MESES_CON_PREMIO.hasta, el último mes con premio ('2027-03').
// La temporada de la moneda dorada va aparte y no cambia.
export const SEMANAS_SIN_PREMIO = { desde: '2026-12-28', hasta: null };
export const MESES_CON_PREMIO = { desde: '2027-01', hasta: null };
export const semanaConPremio = (semana) => semana < SEMANAS_SIN_PREMIO.desde || Boolean(SEMANAS_SIN_PREMIO.hasta && semana > SEMANAS_SIN_PREMIO.hasta);
export const mesConPremio = (mes) => mes >= MESES_CON_PREMIO.desde && !(MESES_CON_PREMIO.hasta && mes > MESES_CON_PREMIO.hasta);
// Meses como AAAA-MM. sumarMes('2026-12', 1) → '2027-01'.
export function sumarMes(mes, n) { const [a, m] = mes.split('-').map(Number); return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7); }

// Premios por lugar en el top de cada máquina arcade: al cerrar el mes y, cuando están encendidos, al cerrar la semana.
// 11 escalones. Desde el último lugar (210 monedas, 20 XP y 1 moneda dorada) cada escalón sube poco a poco,
// cerca de 20 a 25 % en monedas y XP.
export const ESCALERA_SEMANA = [
  // [hasta el lugar, monedas, xp, doradas]
  [1, 1750, 160, 5],
  [2, 1400, 135, 4],
  [3, 1150, 115, 4],
  [4, 950, 95, 3],
  [5, 780, 75, 3],
  [7, 620, 60, 2],
  [10, 500, 48, 2],
  [15, 400, 38, 2],
  [20, 320, 30, 1],
  [25, 260, 25, 1],
  [30, 210, 20, 1],
];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const nombreDeMes = (mes) => MESES[Number(mes.slice(5, 7)) - 1];
export function premioDeLugar(lugar) {
  const e = ESCALERA_SEMANA.find(([hasta]) => lugar >= 1 && lugar <= hasta);
  return e ? { monedas: e[1], xp: e[2], doradas: e[3] } : null;
}
// Premios al cerrar una temporada de la moneda dorada, por lugar en el top 100 de cada máquina.
// 14 escalones. Monedas: al menos 70 veces la primera tabla. Doradas: 10 o más para todo el top 100.
// XP: baja poco a poco (cerca de 15 % por escalón), no a la mitad.
export const ESCALERA_TEMPORADA = [
  // [hasta el lugar, monedas, xp, doradas]
  [1, 250000, 7500, 60],
  [2, 180000, 6400, 50],
  [3, 130000, 5500, 42],
  [4, 100000, 4800, 36],
  [5, 85000, 4200, 32],
  [10, 70000, 3600, 28],
  [15, 50000, 3100, 24],
  [20, 42000, 2700, 21],
  [25, 35000, 2300, 18],
  [35, 25000, 2000, 16],
  [50, 17500, 1700, 14],
  [65, 12000, 1450, 12],
  [80, 9000, 1250, 11],
  [100, 7000, 1000, 10],
];
export function premioDeTemporada(lugar) {
  const e = ESCALERA_TEMPORADA.find(([hasta]) => lugar >= 1 && lugar <= hasta);
  return e ? { monedas: e[1], xp: e[2], doradas: e[3] } : null;
}
// Vistas de tus partidas doradas: lo que ganas por cada jugador que las ve. La plata cuenta desde esta fecha; las vistas de antes solo dan XP.
export const VISTAS = { xp: 1, monedas: 1, desde: '2026-12-30T04:22:00Z' };
export const vistaConPlata = (v) => Date.parse(v.creado) >= Date.parse(VISTAS.desde);
// Dar Hype a un juego: experiencia que recibes, una sola vez por juego.
export const HYPE = { xp: 5 };
// Libros: lo que gana quien compra, quien lee y quien escribe.
// Lo que Génesis recibe de cada venta entre jugadores: libros, Bazar y participaciones. En la base lo cobran las funciones de supabase/genesis-5.sql.
export const COMISION = 0.05;
// Se dice solo donde alguien pone un precio.
export const LINEA_COMISION = 'Génesis recibe el 5 % de cada venta.';
export const LIBROS = { regalia: 1 - COMISION, xpCompra: 30, xpPrimeraLectura: 10, xpAutorPorLector: 2, famaPorLector: 1 };
// Al aprobar una obra: bono alto para el creador.
export const PUBLICAR = { libro: { xp: 200, monedas: 20, doradas: 1, fama: 10 }, juego: { xp: 300, monedas: 30, doradas: 1, fama: 15 }, arte: { xp: 80, monedas: 10, doradas: 0, fama: 5 } };

// ---------- Roles y títulos ----------
// Rol: lo que más hace cada cuenta, según su avance (se calcula solo). Cada rol tiene su personaje.
export const ROLES = {
  jugador: 'Jugador', competitivo: 'Competitivo', qa: 'Tester', streamer: 'Streamer', creador: 'Creador de contenido', desarrollador: 'Desarrollador',
  escritor: 'Escritor', lector: 'Lector', interesado: 'Interesado', mecenas: 'Mecenas', inversionista: 'Inversionista', coleccionista: 'Coleccionista', espectador: 'Espectador',
  artista: 'Artista gráfico', audio: 'Artista de audio',
};
export const PERSONAJES = {
  jugador: 'Ninja', competitivo: 'Caza demonios', qa: 'Juez', streamer: 'Señor de los Dragones', creador: 'Elfo bardo', desarrollador: 'Mago',
  escritor: 'Árbol sabio', lector: 'Alma elemental', interesado: 'Visionario', mecenas: 'Mercader del desierto', inversionista: 'Criador de bestias', coleccionista: 'Paladín', espectador: 'Vidente',
  artista: 'Pegaso', audio: 'Nigromante',
};
const n = (s, k) => (s.cont && s.cont[k]) || 0;
// Rarezas de los objetos del Bazar y lo que suma al rol de Coleccionista comprar uno (además de los 5 por comprar).
// 7 niveles (16 dic). Antes «especial» y «unica»: se leen como épica y legendaria.
export const RAREZAS = [['comun', 'Común', 0], ['poco-comun', 'Poco común', 5], ['rara', 'Rara', 10], ['epica', 'Épica', 100], ['legendaria', 'Legendaria', 1200], ['mitica', 'Mítica', 12000], ['magnifica', 'Magnífica', 120000]];
export const RAREZA_ANTES = { especial: 'epica', unica: 'legendaria' };
export const rarezaActual = (r) => RAREZA_ANTES[r] || r;
const cuentaRareza = (mapa, k) => (mapa && (Number(mapa[k]) || 0) + (Number(mapa[Object.keys(RAREZA_ANTES).find((x) => RAREZA_ANTES[x] === k)]) || 0)) || 0;
const puntosRarezas = (s) => RAREZAS.reduce((t, [k, , p]) => t + p * cuentaRareza(s.cont && s.cont.rarezas, k), 0);
// Pases de batalla comprados: cuentan como compra para Coleccionista y Mecenas, más su rareza (misma tabla que el Bazar).
const puntosPases = (s) => RAREZAS.reduce((t, [k, , p]) => t + p * cuentaRareza(s.cont && s.cont.pasesRareza, k), 0);
// Compra en el Bazar: cuenta para Coleccionista (5 + su rareza) y para Mecenas (compras).
export function registrarCompraBazar(s, rareza0 = 'comun', fecha = '') {
  const rareza = rarezaActual(rareza0);
  s.cont.comprasBazar = (s.cont.comprasBazar || 0) + 1; s.cont.compras = (s.cont.compras || 0) + 1;
  if (RAREZAS.some(([k]) => k === rareza)) { s.cont.rarezas = s.cont.rarezas || {}; s.cont.rarezas[rareza] = (s.cont.rarezas[rareza] || 0) + 1; }
  return fecha ? otorgar(s, logrosDeRareza(s), fecha) : null;
}
// Objetos conseguidos por rareza (comprados en el Bazar o como coleccionable; después también crafteados).
export const objetosDeRareza = (s, k) => cuentaRareza(s.cont && s.cont.rarezas, k);
// Logros por conseguir objetos de rarezas altas (montos y nombres propuestos por Claude, 16 dic).
export const LOGROS_RAREZA = [['rara', 1, 'obj-rara'], ['epica', 1, 'obj-epica'], ['legendaria', 1, 'obj-legendaria'], ['mitica', 1, 'obj-mitica'], ['mitica', 5, 'obj-mitica-5'], ['magnifica', 1, 'obj-magnifica']];
function logrosDeRareza(s) {
  return LOGROS_RAREZA.filter(([k, cuantos]) => objetosDeRareza(s, k) >= cuantos).map(([, , id]) => id);
}
const insignias = (s) => Object.keys(s.insignias || {}).length;
const largo = (s, k) => ((s.cont && s.cont[k]) || []).length;
// Desarrollador: dirigir proyectos (Mago) o ser parte del equipo de otro (Constructor del reino).
const puntosLider = (s) => 30 * n(s, 'proyectosLider') + 15 * n(s, 'etapasLider') + 60 * n(s, 'juegosPublicados');
const puntosEquipo = (s) => 25 * n(s, 'equipos');
export function puntosDeRoles(s) {
  const l = (s.cont && s.cont.libros) || {};
  return {
    // Jugador: no cuenta jugar mucho, sino jugar en racha: cada 5 partidas seguidas de la misma máquina,
    // cada día que sigue una racha de días seguidos y la mejor racha de días.
    jugador: 5 * n(s, 'seguidas5') + 6 * n(s, 'diasRacha') + 3 * (s.mejorRachaJuego || 0),
    // Competitivo: monedas doradas usadas, lugares en el top semanal y en la temporada.
    competitivo: 4 * (s.doradas || 0) + 15 * n(s, 'premiosSemana') + 50 * n(s, 'premiosTemporada'),
    qa: 5 * n(s, 'qa'), // 5 por cada error que el equipo confirma
    // Streamer: la insignia que da el equipo a quien transmite Génesis.
    streamer: s.insignias && s.insignias['rol-streamer'] ? 100 : 0,
    // Creador de contenido: arte publicado, publicaciones en su perfil, clips y compartir.
    creador: 60 * n(s, 'artePublicado') + 2 * n(s, 'posts') + 3 * n(s, 'clip') + 2 * n(s, 'compartir'),
    desarrollador: puntosLider(s) + puntosEquipo(s),
    // Obras publicadas antes de contar por tipo: hasta dic 2026 solo se habían aprobado libros.
    escritor: 60 * (n(s, 'librosPublicados') + Math.max(0, n(s, 'publicadas') - n(s, 'librosPublicados') - n(s, 'juegosPublicados') - n(s, 'artePublicado'))),
    lector: 15 * (l.comprados || 0) + 5 * (l.terminados || 0),
    // Interesado: sigue proyectos de la Incubadora (cada proyecto cuenta una vez).
    interesado: 3 * largo(s, 'wishProy') + 1 * largo(s, 'likeProy') + 3 * largo(s, 'comentProy'),
    // Mecenas: comprar y vender (participaciones de la Incubadora y el Bazar; vender pesa más) y comprar pases (6 + su rareza).
    mecenas: 12 * n(s, 'ventas') + 6 * n(s, 'compras') + 6 * n(s, 'pases') + puntosPases(s) + 120 * objetosDeRareza(s, 'mitica'),
    // Inversionista: cada Hype dado y, además, cada vez que compra participaciones a otro jugador.
    inversionista: 10 * n(s, 'hypes') + 8 * n(s, 'participaciones'),
    // Coleccionista: 1 por insignia, pero solo desde las 30; 5 por compra en el Bazar o por pase, y extra según la rareza.
    coleccionista: (insignias(s) >= 30 ? insignias(s) : 0) + 5 * n(s, 'comprasBazar') + puntosRarezas(s) + 5 * n(s, 'pases') + puntosPases(s),
    // Espectador: mira la TV de Génesis (2 por repetición vista).
    espectador: 2 * n(s, 'ver-repeticion'),
    // Artista gráfico (Pegaso) y Artista de audio (Nigromante): 25 por cada copia que alguien compra.
    artista: 25 * n(s, 'arteVendidas'),
    audio: 25 * n(s, 'audioVendidas'),
  };
}
// Una obra de arte o audio aprobada (queda a la venta) y una copia vendida: cuentan para el autor.
export function registrarObraEnVenta(s, tipo, fecha) {
  const k = tipo === 'audio' ? 'audio' : 'arte';
  s.cont[`${k}EnVenta`] = (s.cont[`${k}EnVenta`] || 0) + 1;
  return otorgar(s, [`${k}-en-venta`], fecha);
}
export function registrarVentaArte(s, tipo, fecha) {
  const k = tipo === 'audio' ? 'audio' : 'arte';
  const v = (s.cont[`${k}Vendidas`] || 0) + 1; s.cont[`${k}Vendidas`] = v;
  return otorgar(s, [`${k}-venta-1`, ...[10, 50, 100].filter((x) => v >= x).map((x) => `${k}-vendidas-${x}`)], fecha);
}
// ---------- Guía de desarrollo de rol ----------
// Rangos de cada rol por puntos. Llegar a Adepto da la insignia «Senda del …» de ese rol.
export const RANGOS_ROL = [[0, 'Aprendiz'], [25, 'Iniciado'], [100, 'Adepto'], [400, 'Maestro'], [1500, 'Leyenda']];
// Misiones sugeridas: lo que suma puntos a cada rol (mismas reglas que puntosDeRoles). [texto, puntos, cuánto llevas]
const MISIONES_ROL = {
  jugador: (s) => [['Juega 5 partidas seguidas del mismo juego', 5, n(s, 'seguidas5')], ['Entra días seguidos: cada día de racha cuenta', 6, n(s, 'diasRacha')], ['Alarga tu mejor racha de partidas seguidas', 3, s.mejorRachaJuego || 0]],
  competitivo: (s) => [['Usa tu moneda dorada del día en una máquina', 4, s.doradas || 0], ['Termina una semana en el top de una máquina', 15, n(s, 'premiosSemana')], ['Queda en el top de la temporada', 50, n(s, 'premiosTemporada')]],
  qa: (s) => [['Reporta un error en un juego (cuenta cuando el equipo lo confirma)', 5, n(s, 'qa')]],
  streamer: (s) => [['Transmite Génesis en vivo y avisa al equipo para tu logro de Streamer', 100, s.insignias && s.insignias['rol-streamer'] ? 1 : 0]],
  creador: (s) => [['Publica arte que el equipo apruebe', 60, n(s, 'artePublicado')], ['Escribe una publicación en tu perfil', 2, n(s, 'posts')], ['Guarda un clip de una partida', 3, n(s, 'clip')], ['Comparte Génesis', 2, n(s, 'compartir')]],
  desarrollador: (s) => [['Inicia una idea en la Incubadora', 30, n(s, 'proyectosLider')], ['Avanza tu proyecto de etapa', 15, n(s, 'etapasLider')], ['Únete al equipo del proyecto de alguien más', 25, n(s, 'equipos')], ['Publica un juego en Génesis', 60, n(s, 'juegosPublicados')]],
  escritor: (s) => [['Publica un libro desde Creadores', 60, n(s, 'librosPublicados')]],
  lector: (s) => { const l = (s.cont && s.cont.libros) || {}; return [['Compra un libro en la Biblioteca', 15, l.comprados || 0], ['Termina un libro', 5, l.terminados || 0]]; },
  interesado: (s) => [['Agrega un proyecto de la Incubadora a tu wishlist', 3, largo(s, 'wishProy')], ['Comenta en un proyecto', 3, largo(s, 'comentProy')], ['Dale me gusta a un proyecto', 1, largo(s, 'likeProy')]],
  mecenas: (s) => [['Vende en el Bazar o vende participaciones', 12, n(s, 'ventas')], ['Compra en el Bazar o compra participaciones', 6, n(s, 'compras')], ['Compra un pase de batalla (más su rareza)', 6, n(s, 'pases')], ['Consigue un objeto mítico (además de la compra)', 120, objetosDeRareza(s, 'mitica')]],
  inversionista: (s) => [['Da Hype a un proyecto', 10, n(s, 'hypes')], ['Compra participaciones a otro jugador', 8, n(s, 'participaciones')]],
  coleccionista: (s) => [['Junta 30 logros: desde ahí cada una suma 1', 1, insignias(s)], ['Compra un objeto en el Bazar (más su rareza)', 5, n(s, 'comprasBazar')], ['Compra un pase de batalla (más su rareza)', 5, n(s, 'pases')], ['Consigue un objeto épico', 100, objetosDeRareza(s, 'epica')], ['Consigue un objeto legendario', 1200, objetosDeRareza(s, 'legendaria')], ['Consigue un objeto mítico', 12000, objetosDeRareza(s, 'mitica')]],
  espectador: (s) => [['Mira una repetición en Génesis TV', 2, n(s, 'ver-repeticion')]],
  artista: (s) => [['Desde nivel 16: pon a la venta una imagen JPG en Perfil › Creadores', 0, n(s, 'arteEnVenta')], ['Que alguien compre una copia de tu imagen', 25, n(s, 'arteVendidas')]],
  audio: (s) => [['Desde nivel 16: pon a la venta un audio MP3 en Perfil › Creadores', 0, n(s, 'audioEnVenta')], ['Que alguien compre una copia de tu audio', 25, n(s, 'audioVendidas')]],
};
export function rangoDe(puntos) {
  let i = 0; while (i + 1 < RANGOS_ROL.length && puntos >= RANGOS_ROL[i + 1][0]) i += 1;
  const sig = RANGOS_ROL[i + 1] || null;
  return { rango: RANGOS_ROL[i][1], desde: RANGOS_ROL[i][0], siguiente: sig ? sig[1] : null, meta: sig ? sig[0] : null };
}
// Para cada rol: personaje, puntos, rango, cuánto falta y misiones sugeridas.
export function guiaDeRoles(s) {
  const pts = puntosDeRoles(s); const actual = rolDe(s);
  return Object.keys(ROLES).map((r) => ({
    rol: r, nombre: ROLES[r], personaje: r === 'desarrollador' ? personajeDe(r, s) : PERSONAJES[r], puntos: Math.floor(pts[r] || 0), actual: r === actual,
    ...rangoDe(pts[r] || 0), senda: Boolean(s.insignias && s.insignias[`senda-${r}`]),
    misiones: MISIONES_ROL[r](s).map(([texto, puntos, llevas]) => ({ texto, puntos, llevas })),
  }));
}
export function rolDe(s) {
  return Object.entries(puntosDeRoles(s)).reduce((a, b) => (b[1] > a[1] ? b : a), ['jugador', 0])[0];
}
export function personajeDe(rol, s = {}) {
  if (rol === 'desarrollador' && puntosEquipo(s) > puntosLider(s)) return 'Constructor del reino';
  return PERSONAJES[rol] || PERSONAJES.jugador;
}
// Cuenta un proyecto una sola vez (para wishlist, me gusta y comentarios).
export function sumarProyecto(s, clave, proyecto) {
  const lista = s.cont[clave] = Array.isArray(s.cont[clave]) ? s.cont[clave] : [];
  if (!lista.includes(proyecto) && lista.length < 500) lista.push(proyecto);
}
// Títulos que da un fundador.
export const TITULOS = { fundador: 'Fundador', asociado: 'Asociado', interno: 'Interno', pro: 'PRO', colega: 'Colega', administrador: 'Administrador' };
// Élite (C, B, A, S) llega sola jugando y se muestra junto al título.
export function etiquetaDe(titulo, elite) { return [TITULOS[titulo], elite && `Élite ${elite}`].filter(Boolean).join(' · '); }

// Intereses que un jugador puede marcar en su perfil público (lista fija, sin texto libre).
export const INTERESES = [['escritura', 'Escribir'], ['desarrollo', 'Hacer juegos'], ['streaming', 'Streaming'], ['arte', 'Arte'], ['musica', 'Música'], ['pruebas', 'Probar juegos'], ['competir', 'Competir'], ['coleccionar', 'Coleccionar'], ['lectura', 'Leer'], ['apoyar', 'Apoyar proyectos']];

// ---------- Catálogo ----------
// grupo: jugar (por jugar), desempeno, rol, coleccion. dificultad: 1 (muy fácil) a 6 (legendaria).
// pronto: depende de una parte de Génesis que aún no existe (se ve bloqueada). otorga: 'equipo' = la da el equipo.
const ARCADE = [['salto', 'Salto'], ['carrera', 'Carrera'], ['torre', 'Torre'], ['meteoros', 'Meteoros'], ['ritmo', 'Ritmo']];
const EN_LINEA = [['galactica', 'Galactica'], ['tripulacion2', 'Tripulación 2'], ['vitral', 'Vitral'], ['banda', 'Banda'], ['expedicion', 'Expedición'], ['rebote', 'Rebote'], ['frente', 'Frente a frente'], ['ajedrez', 'Ajedrez contrarreloj'], ['querencia', 'Querencia']];
export const JUEGOS_ARCADE = ARCADE.map(([id]) => id);
export const JUEGOS_EN_LINEA = EN_LINEA.map(([id]) => id);
// Juegos en línea que dan XP aunque no tengan logros propios (pruebas de mecánica, como La nave).
export const JUEGOS_CON_XP_EN_LINEA = [...JUEGOS_EN_LINEA, 'nave'];
const PRIMERA = { carrera: 'Piloto novato', salto: 'Primer salto', torre: 'Primer bloque', meteoros: 'Primer disparo', ritmo: 'Primer compás', galactica: 'Despegue', tripulacion2: 'Primer artillero', vitral: 'Primer vidrio', banda: 'Primer ensayo', expedicion: 'Primer paso', rebote: 'Primer saque', frente: 'Primer duelo', ajedrez: 'Primer jaque', querencia: 'Primera siembra' };
// Metas de puntaje: [bronce, plata, oro] y qué se mide.
export const METAS = {
  carrera: { mide: 'nivel', texto: 'nivel', valores: [5, 10, 15] },
  salto: { mide: 'puntos', texto: 'puntos', valores: [30, 60, 100] },
  torre: { mide: 'puntos', texto: 'puntos', valores: [30, 60, 100] },
  meteoros: { mide: 'oleada', texto: 'oleada', valores: [3, 5, 8] },
  ritmo: { mide: 'seccion', texto: 'sección', valores: [4, 8, 14] },
};

const c = (id, nombre, como, grupo, dificultad, extra = {}) => ({ id, nombre, como, grupo, dificultad, xp: XP_DIFICULTAD[dificultad], ...extra });
export const COLECCIONABLES = [
  // ---- Por jugar ----
  c('primera', 'Bienvenida', 'Juega tu primera partida.', 'jugar', 1),
  c('primera-moneda', 'Primera ficha', 'Gasta tu primera plata.', 'jugar', 1),
  c('dorada', 'Toque dorado', 'Usa tu primera moneda dorada.', 'jugar', 1),
  c('ver-repeticion', 'Mira y aprende', 'Ve tu primera repetición.', 'jugar', 1),
  c('clip', 'Director', 'Guarda tu primer clip para reels.', 'jugar', 1),
  c('cuenta', 'Con nombre propio', 'Crea tu cuenta.', 'jugar', 1),
  c('nombre', 'Este soy yo', 'Elige tu nombre visible.', 'jugar', 1),
  c('abrir-tabla', 'Curioso', 'Abre la Gran Tabla.', 'jugar', 1),
  ...[...ARCADE, ...EN_LINEA].map(([id, nombre]) => c(`jugar-${id}`, PRIMERA[id], `Juega ${nombre} por primera vez.`, 'jugar', 1)),
  ...[[2, 1], [3, 1], [4, 2], [5, 2], [7, 2], [10, 3], [14, 3], [21, 4], [30, 4], [60, 5]].map(([d, k]) => c(`racha-${d}`, { 2: 'Dos días', 3: 'Tres días', 4: 'Cuatro días', 5: 'Cinco días', 7: 'Una semana', 10: 'Diez días', 14: 'Dos semanas', 21: 'Tres semanas', 30: 'Un mes', 60: 'Dos meses' }[d], `Juega ${d} días seguidos.`, 'jugar', k, { racha: d })),
  ...[[10, 1, 'Calentando'], [25, 1, 'En forma'], [50, 2, 'Habitual'], [100, 2, 'Centenario'], [250, 3, 'Veterano'], [500, 4, 'Incansable'], [1000, 5, 'Mil partidas'], [2500, 6, 'Leyenda del salón']].map(([n, k, nombre]) => c(`partidas-${n}`, nombre, `Juega ${n} partidas.`, 'jugar', k, { partidas: n })),
  ...ARCADE.flatMap(([id, nombre]) => [c(`fan-${id}`, `Fan de ${nombre}`, `Juega 10 partidas de ${nombre}.`, 'jugar', 1), c(`experto-${id}`, `Experto en ${nombre}`, `Juega 50 partidas de ${nombre}.`, 'jugar', 2)]),
  ...[[5, 2, 'Cinco doradas'], [10, 2, 'Diez doradas'], [25, 3, 'Veinticinco doradas'], [50, 4, 'Cincuenta doradas']].map(([n, k, nombre]) => c(`doradas-${n}`, nombre, `Usa ${n} monedas doradas.`, 'jugar', k)),
  c('semana-dorada', 'Semana dorada', 'Usa tu moneda dorada 7 días seguidos.', 'jugar', 3),
  c('dorada-todas', 'En todas partes', 'Usa una moneda dorada en cada una de las 5 máquinas.', 'jugar', 2),
  c('libro-abrir', 'Lector', 'Abre un libro de la Biblioteca.', 'jugar', 1),
  c('libro-terminar', 'Fin del cuento', 'Termina un libro.', 'jugar', 2),
  c('libros-5', 'Biblioteca', 'Termina 5 libros.', 'jugar', 3),
  c('tienda', 'Primera compra', 'Compra algo en la Tienda.', 'jugar', 1),
  c('ver-10', 'Espectador', 'Ve 10 repeticiones.', 'jugar', 1),
  c('tv-vivo', 'En vivo', 'Ve una partida en vivo en Génesis TV.', 'jugar', 1, { pronto: true }),
  c('tv-30', 'Maratón de TV', 'Ve 30 minutos de Génesis TV.', 'jugar', 2, { pronto: true }),
  c('compartir', 'Compartido', 'Comparte una repetición.', 'jugar', 1),
  c('codigo', 'Código secreto', 'Canjea tu primer código promocional.', 'jugar', 1),
  c('clips-5', 'Productor', 'Descarga 5 clips.', 'jugar', 2),
  c('comunidad', 'Vecino', 'Visita Comunidad.', 'jugar', 1),
  c('vitrina', 'Mi vitrina', 'Abre tus Logros.', 'jugar', 1),
  c('personal', 'Récord personal', 'Mira tu sección Personal en la Gran Tabla.', 'jugar', 1),
  c('arcade-todo', 'Arcade completo', 'Juega las 5 máquinas al menos una vez.', 'jugar', 2),
  c('linea-todo', 'En línea completo', 'Juega los 7 juegos en línea.', 'jugar', 3),
  c('todo-genesis', 'Todo Génesis', 'Juega los 12 juegos.', 'jugar', 3),
  c('equipo', 'Trabajo en equipo', 'Juega una partida en equipo con otras personas.', 'jugar', 1),
  c('cuarteto', 'Cuarteto', 'Juega en equipo con 4 personas.', 'jugar', 2),
  c('anfitrion', 'Anfitrión', 'Crea una sala y empieza la partida con alguien más.', 'jugar', 1),
  c('invitado', 'Invitado', 'Entra a una sala con código.', 'jugar', 1),
  c('revancha', 'Revancha', 'Juega una revancha en 1 vs 1.', 'jugar', 1),
  c('madrugador', 'Madrugador', 'Juega antes de las 7 de la mañana.', 'jugar', 1),
  c('buho', 'Búho', 'Juega después de las 11 de la noche.', 'jugar', 1),
  c('fin-semana', 'Fin de semana', 'Juega sábado y domingo de la misma semana.', 'jugar', 1),
  c('lunes', 'Lunes de juego', 'Juega un lunes.', 'jugar', 1),
  c('variedad', 'Variedad', 'Juega 3 juegos distintos en un día.', 'jugar', 1),
  c('tarde', 'Tarde de arcade', 'Juega 5 partidas en un día.', 'jugar', 1),
  c('maraton', 'Maratón', 'Juega 20 partidas en un día.', 'jugar', 3),
  c('sin-monedas', 'Sin plata', 'Gasta toda tu plata.', 'jugar', 2),
  c('duelo', 'Primer duelo ganado', 'Gana tu primer 1 vs 1.', 'jugar', 1),
  // ---- Desempeño ----
  ...ARCADE.flatMap(([id, nombre]) => ['bronce', 'plata', 'oro'].map((m, k) => c(`${id}-${m}`, `${nombre} de ${m}`, `Llega a ${METAS[id].texto} ${METAS[id].valores[k]} en ${nombre}.`, 'desempeno', k + 2, { meta: [id, k] }))),
  c('ritmo-50', 'Racha de 50', 'Haz 50 notas seguidas en Ritmo.', 'desempeno', 3),
  c('ritmo-100', 'Racha de 100', 'Haz 100 notas seguidas en Ritmo.', 'desempeno', 4),
  c('ritmo-largas', 'Pulmón de acero', 'Completa 20 notas largas en una partida de Ritmo.', 'desempeno', 3),
  c('meteoros-bomba', 'Bomba a tiempo', 'Rompe 5 meteoros con una sola bomba.', 'desempeno', 3),
  c('meteoros-mil', 'Puntería', 'Haz 1 000 puntos en Meteoros.', 'desempeno', 3),
  c('carrera-fichas', 'Recolector', 'Junta 60 fichas en una partida de Carrera.', 'desempeno', 3),
  c('torre-exactos', 'Equilibrista', 'Pon 15 pisos exactos en una partida de Torre.', 'desempeno', 3),
  c('banda-primero', 'Primera fila', 'Queda primero en el top de Banda con 4 jugadores.', 'desempeno', 3),
  c('galactica-reparar', 'Mecánico de flota', 'Repara 3 naves de tus compañeros en Galactica.', 'desempeno', 3),
  c('vitral-catedral', 'Catedral', 'Completa los 5 vitrales en Vitral.', 'desempeno', 4),
  c('duelo-perfecto', 'Imbatible', 'Gana un duelo 5 a 0.', 'desempeno', 4),
  c('podio', 'Podio', 'Queda en el top 3 semanal de una máquina.', 'desempeno', 4),
  c('top-semanal', 'Del top semanal', 'Cierra una semana dentro del top 30 de una máquina.', 'desempeno', 3),
  c('record-semana', 'Récord a vencer', 'Supera el puntaje máximo de la semana pasada en una máquina.', 'desempeno', 4),
  ...[[10, 3], [5, 4], [3, 5], [1, 6]].map(([n, k]) => c(`historico-${n}`, n === 1 ? 'Número 1 histórico' : `Top ${n} histórico`, `Cierra el mes en el top ${n === 1 ? 1 : n} de siempre de una máquina.`, 'desempeno', k, { top: n })),
  ...[[100, 3], [10, 4], [5, 5], [3, 5], [1, 6]].map(([n, k]) => c(`temporada-${n}`, n === 1 ? 'Campeón de temporada' : `Top ${n} de temporada`, `Cierra la temporada en el top ${n} de una máquina.`, 'desempeno', k, { temporada: n })),
  c('galactica-10', 'Flota de élite', 'Lleguen al nivel 10 en Galactica.', 'desempeno', 3),
  c('vitral-rapido', 'Vidrieros', 'Completen 3 vitrales en menos de 2 minutos.', 'desempeno', 3),
  c('banda-10', 'Gira mundial', 'Lleguen a la sección 10 en Banda.', 'desempeno', 3),
  c('expedicion-1000', 'Mil metros', 'Recorran 1 000 metros en Expedición.', 'desempeno', 3),
  c('rebote-5', 'Rey del rebote', 'Gana 5 duelos de Rebote.', 'desempeno', 3),
  c('frente-5', 'As del espacio', 'Gana 5 duelos de Frente a frente.', 'desempeno', 3),
  // ---- Roles ----
  c('rol-jugador', 'Jugador', 'Juega 100 partidas y alcanza una racha de 7 días.', 'rol', 4),
  c('rol-tester', 'Tester', 'Reporta 3 errores o sugerencias.', 'rol', 4, { otorga: 'equipo' }),
  c('rol-lector', 'Lector', 'Termina 3 libros.', 'rol', 4),
  c('rol-comprador', 'Comprador', 'Haz 3 compras en la Tienda.', 'rol', 4, { pronto: true }),
  c('rol-escritor', 'Escritor', 'Publica una historia o libro en Génesis.', 'rol', 5, { otorga: 'equipo' }),
  c('rol-desarrollador', 'Desarrollador', 'Aporta un juego, nivel o arte que entre a Génesis.', 'rol', 5, { otorga: 'equipo' }),
  c('rol-influencer', 'Influencer', 'Que 5 amigos que invitaste jueguen al menos una partida.', 'rol', 4, { pronto: true }),
  c('rol-profesional', 'Profesional', 'Consigue el oro en las 5 máquinas.', 'rol', 6),
  c('rol-famoso', 'Famoso', 'Que tu partida salga 5 veces como destacada del día.', 'rol', 5, { pronto: true }),
  c('rol-streamer', 'Streamer', 'Transmite Génesis en vivo.', 'rol', 5, { otorga: 'equipo' }),
  // Arte y audio a la venta (desde nivel 16).
  ...[['arte', 'imagen', 'Pincel'], ['audio', 'audio', 'Eco']].flatMap(([k, cosa, nombre]) => [
    c(`${k}-en-venta`, `${nombre} en vitrina`, `Pon a la venta tu primer ${cosa} (desde nivel 16).`, 'rol', 3),
    c(`${k}-venta-1`, k === 'arte' ? 'Primera imagen vendida' : 'Primer audio vendido', `Que alguien compre una copia de tu ${cosa}.`, 'rol', 3),
    ...[[10, 4, 'bronce'], [50, 5, 'plata'], [100, 6, 'oro']].map(([v, d, metal]) => c(`${k}-vendidas-${v}`, `${nombre} de ${metal}`, `Vende ${v} copias de tus ${cosa === 'imagen' ? 'imágenes' : 'audios'}.`, 'rol', d)),
  ]),
  // Senda de cada rol: llegar a rango Adepto (100 puntos) en ese rol. Se revisa al jugar o al entrar.
  ...Object.keys(ROLES).map((r) => c(`senda-${r}`, `Senda del ${r === 'desarrollador' ? 'Mago' : PERSONAJES[r]}`, `Llega a rango Adepto (100 puntos) como ${ROLES[r]}.`, 'rol', 4, { senda: r })),
  // ---- Coleccionistas y apoyo ----
  ...[[10, 2, 'Coleccionista'], [25, 3, 'Coleccionista de plata'], [50, 4, 'Coleccionista de oro'], [100, 5, 'Gran coleccionista'], [125, 6, 'Coleccionista legendario']].map(([n, k, nombre]) => c(`coleccion-${n}`, nombre, `Consigue ${n} logros.`, 'coleccion', k, { cuenta: n })),
  c('apoyo-libro', 'Mecenas lector', 'Compra un libro.', 'coleccion', 3),
  c('apoyo-objeto', 'Mecenas de estilo', 'Compra un objeto o aspecto.', 'coleccion', 3, { pronto: true }),
  c('apoyo-juego', 'Mecenas del arcade', 'Compra un juego exclusivo.', 'coleccion', 3, { pronto: true }),
  c('apoyo-sprite', 'Mecenas artista', 'Compra un sprite.', 'coleccion', 3, { pronto: true }),
  c('apoyo-temporada', 'Mecenas de temporada', 'Compra un objeto de temporada.', 'coleccion', 3, { pronto: true }),
  // Objetos de rarezas altas: por conseguirlos (comprados, coleccionables o crafteados).
  c('obj-rara', 'Hallazgo raro', 'Consigue tu primer objeto raro.', 'coleccion', 3),
  c('obj-epica', 'Hallazgo épico', 'Consigue tu primer objeto épico.', 'coleccion', 4),
  c('obj-legendaria', 'Hallazgo legendario', 'Consigue tu primer objeto legendario.', 'coleccion', 5),
  c('obj-mitica', 'Mito en tu bolsa', 'Consigue tu primer objeto mítico.', 'coleccion', 6),
  c('obj-mitica-5', 'Guardián de mitos', 'Consigue 5 objetos míticos.', 'coleccion', 6),
  c('obj-magnifica', 'Hallazgo magnífico', 'Consigue tu primer objeto magnífico.', 'coleccion', 6),
  // Pases de batalla: una insignia por rareza de pase (por ahora solo existe el común).
  ...[['comun', 'Común', 2], ['poco-comun', 'Poco común', 3], ['rara', 'Raro', 4], ['epica', 'Épico', 5], ['legendaria', 'Legendario', 6], ['mitica', 'Mítico', 6], ['magnifica', 'Magnífico', 6]].map(([id, nombre, k]) => c(`pase-${id}`, `Pase ${nombre.toLowerCase()}`, `Completa las 5 misiones de un pase de batalla ${nombre.toLowerCase()}.`, 'coleccion', k, id === 'comun' ? {} : { pronto: true })),
];

// ---------- Pases de batalla ----------
// Se compran en la Tienda con 1 moneda dorada. Cada pase trae 5 misiones de juegos: cada misión paga poco
// (monedas que van al banco y XP) y al completar las 5 se gana la insignia del pase.
// Por ahora solo existe el Pase de batalla común. Montos propuestos, Cristian los puede cambiar.
export const PASE_PREMIO = { monedas: 2, xp: 10 };
export const PASES = {
  comun: {
    nombre: 'Pase de batalla común', rareza: 'comun', precio: 1, insignia: 'pase-comun',
    misiones: [
      { id: 'arcade-3', texto: 'Juega 3 partidas en las máquinas', meta: 3, tipo: 'arcade' },
      { id: 'salto-30', texto: 'Haz 30 puntos en Salto', meta: 1, juego: 'salto', mide: 'puntos', valor: 30 },
      { id: 'meteoros-3', texto: 'Llega a la oleada 3 en Meteoros', meta: 1, juego: 'meteoros', mide: 'oleada', valor: 3 },
      { id: 'ritmo-4', texto: 'Llega a la sección 4 en Ritmo', meta: 1, juego: 'ritmo', mide: 'seccion', valor: 4 },
      { id: 'linea-1', texto: 'Juega una partida de equipo o 1 vs 1', meta: 1, tipo: 'enlinea' },
    ],
  },
};
export const RAREZAS_PASE = [['comun', 'Común'], ['poco-comun', 'Poco común'], ['rara', 'Raro'], ['epica', 'Épico'], ['legendaria', 'Legendario'], ['mitica', 'Mítico'], ['magnifica', 'Magnífico']];
// ¿Se puede comprar un pase? Uno a la vez: el siguiente cuando terminas el que tienes.
export function puedeComprarPase(s, tipo) {
  if (!PASES[tipo]) return 'Ese pase todavía no existe.';
  if (s.pase && !s.pase.completo) return 'Ya tienes un pase en curso. Termina sus misiones para comprar otro.';
  return null;
}
export function comprarPase(s, tipo, fecha) {
  s.pase = { tipo, comprado: fecha, avance: {}, hechas: [], completo: null };
  s.cont.pases = (s.cont.pases || 0) + 1;
  s.cont.pasesRareza = { ...(s.cont.pasesRareza || {}), [tipo]: ((s.cont.pasesRareza || {})[tipo] || 0) + 1 };
  return otorgar(s, ['tienda'], fecha);
}
// Lo que se muestra del pase en la Tienda, el Perfil y el Salón.
export function vistaPase(s) {
  if (!s.pase || !PASES[s.pase.tipo]) return null;
  const P = PASES[s.pase.tipo];
  return {
    tipo: s.pase.tipo, nombre: P.nombre, comprado: s.pase.comprado, completo: s.pase.completo, premio: PASE_PREMIO,
    misiones: P.misiones.map((m) => ({ id: m.id, texto: m.texto, meta: m.meta, avance: Math.min(m.meta, s.pase.avance[m.id] || 0), hecha: s.pase.hechas.includes(m.id) })),
  };
}
// Una partida que cuenta para las misiones del pase. Devuelve las monedas ganadas (el servidor las suma al banco).
function avanzarPase(s, { tipo, juego, e }, fecha, nuevas, detalle) {
  const pase = s.pase; if (!pase || pase.completo || !PASES[pase.tipo]) return 0;
  const P = PASES[pase.tipo]; let monedas = 0;
  for (const m of P.misiones) {
    if (pase.hechas.includes(m.id)) continue;
    let suma = 0;
    if (m.tipo && m.tipo === tipo) suma = 1;
    if (m.juego && m.juego === juego && e && (e[m.mide] || 0) + (m.mide === 'seccion' ? 1 : 0) >= m.valor) suma = 1;
    if (!suma) continue;
    pase.avance[m.id] = Math.min(m.meta, (pase.avance[m.id] || 0) + suma);
    if (pase.avance[m.id] >= m.meta) {
      pase.hechas.push(m.id); s.xp += PASE_PREMIO.xp; monedas += PASE_PREMIO.monedas;
      detalle.push([`Misión del pase: ${m.texto}`, PASE_PREMIO.xp], [`+${PASE_PREMIO.monedas} de plata del pase`, 0]);
    }
  }
  if (pase.hechas.length === P.misiones.length) { pase.completo = fecha; ganar(s, [P.insignia], fecha, nuevas); detalle.push([`¡Completaste el ${P.nombre}!`, 0]); }
  return monedas;
}
export const GRUPOS = [['jugar', 'Por jugar'], ['desempeno', 'Desempeño'], ['rol', 'Roles'], ['coleccion', 'Coleccionistas y apoyo']];
export const porId = Object.fromEntries(COLECCIONABLES.map((x) => [x.id, x]));
// Insignias de actividad que el teléfono puede avisar (valen poco; el resto lo decide el servidor con la partida).
export const ACTIVIDADES = ['ver-repeticion', 'ver-10', 'clip', 'clips-5', 'compartir', 'comunidad', 'vitrina', 'personal', 'abrir-tabla', 'nombre'];

// ---------- Estado ----------
export const estadoVacio = () => ({
  xp: 0, insignias: {}, partidas: 0, porJuego: {}, monedas: 0, doradas: 0, doradaJuegos: [], doradaRacha: 0, ultimaDorada: '',
  rachaJuego: 0, mejorRachaJuego: 0, ultimoDiaJuego: '', dia: { fecha: '', partidas: 0, juegos: [] }, semanaDias: { semana: '', dias: [] },
  seguidas: { juego: '', n: 0 }, rachaVisita: 0, mejorRachaVisita: 0, ultimaVisita: '', cont: {}, enLinea: { partidas: 0, juegos: [], duelos: {} },
});
const ayer = (fecha) => { const d = new Date(`${fecha}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
// Protectores de racha (se compran en la Tienda por 5 de plata): cada uno cubre un día que no entraste.
// Un mismo día cubierto sirve para la racha de visitas y la de juego. Se usan solos, al volver.
export const PROTECTOR = { precio: 5, max: 5 };
function seSalva(s, ultimo, fecha) {
  if (!ultimo || ultimo >= fecha) return false;
  const faltan = []; let d = ayer(fecha);
  while (d > ultimo && faltan.length <= PROTECTOR.max) { faltan.push(d); d = ayer(d); }
  if (d > ultimo) return false; // más días de los que se pueden cubrir
  s.protegidos = (s.protegidos || []).filter((x) => x >= ultimo);
  const nuevos = faltan.filter((x) => !s.protegidos.includes(x));
  if (nuevos.length > (s.protectores || 0)) return false;
  s.protectores = (s.protectores || 0) - nuevos.length; s.protegidos.push(...nuevos);
  if (nuevos.length) { s.cont.protectoresUsados = (s.cont.protectoresUsados || 0) + nuevos.length; }
  return true;
}
export function comprarProtector(s) {
  if ((s.protectores || 0) >= PROTECTOR.max) return `Ya tienes ${PROTECTOR.max} protectores, el máximo.`;
  s.protectores = (s.protectores || 0) + 1; return null;
}
const diaSemana = (fecha) => new Date(`${fecha}T12:00:00Z`).getUTCDay(); // 0 domingo … 6 sábado
const lunesDe = (fecha) => { const d = new Date(`${fecha}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

// Da las insignias cuya condición ya se cumple. Devuelve las nuevas (con su XP ya sumada al estado).
function ganar(s, ids, fecha, nuevas) {
  for (const id of ids) {
    const b = porId[id]; if (!b || s.insignias[id] || b.pronto) continue;
    s.insignias[id] = fecha; s.xp += b.xp; nuevas.push(b);
  }
}
function revisarGenerales(s, fecha, nuevas) {
  const ids = [];
  for (const b of COLECCIONABLES) {
    if (b.racha && s.mejorRachaJuego >= b.racha) ids.push(b.id);
    if (b.partidas && s.partidas >= b.partidas) ids.push(b.id);
  }
  for (const [id] of ARCADE) {
    const p = (s.porJuego[id] || {}).partidas || 0;
    if (p >= 10) ids.push(`fan-${id}`); if (p >= 50) ids.push(`experto-${id}`);
  }
  for (const n of [5, 10, 25, 50]) if (s.doradas >= n) ids.push(`doradas-${n}`);
  if (s.doradaRacha >= 7) ids.push('semana-dorada');
  if (JUEGOS_ARCADE.every((j) => s.doradaJuegos.includes(j))) ids.push('dorada-todas');
  const jugados = Object.keys(s.porJuego).filter((j) => s.porJuego[j].partidas > 0);
  if (JUEGOS_ARCADE.every((j) => jugados.includes(j))) ids.push('arcade-todo');
  if (JUEGOS_EN_LINEA.filter((j) => !JUEGOS_LARGOS.includes(j)).every((j) => s.enLinea.juegos.includes(j))) ids.push('linea-todo'); // Querencia es de 1 jugador
  if ([...JUEGOS_ARCADE, ...JUEGOS_EN_LINEA].every((j) => jugados.includes(j) || s.enLinea.juegos.includes(j))) ids.push('todo-genesis');
  if (s.partidas >= 100 && s.mejorRachaJuego >= 7) ids.push('rol-jugador');
  if (JUEGOS_ARCADE.every((j) => s.insignias[`${j}-oro`])) ids.push('rol-profesional');
  ids.push(...logrosDeRareza(s));
  ganar(s, ids, fecha, nuevas);
  // Sendas de rol: rango Adepto en cada rol.
  const pts = puntosDeRoles(s);
  ganar(s, Object.keys(pts).filter((r) => pts[r] >= RANGOS_ROL[2][0]).map((r) => `senda-${r}`), fecha, nuevas);
  // Coleccionistas: se revisan al final, con lo recién ganado.
  const total = () => Object.keys(s.insignias).filter((id) => porId[id] && !porId[id].cuenta).length;
  ganar(s, COLECCIONABLES.filter((b) => b.cuenta && total() >= b.cuenta).map((b) => b.id), fecha, nuevas);
}

// Un día con partida: racha de días seguidos, partidas del día, fines de semana y horarios.
function tocarDia(s, fecha, hora, juego, nuevas) {
  const ids = [];
  if (s.ultimoDiaJuego !== fecha) {
    s.rachaJuego = s.ultimoDiaJuego === ayer(fecha) || seSalva(s, s.ultimoDiaJuego, fecha) ? s.rachaJuego + 1 : 1;
    s.mejorRachaJuego = Math.max(s.mejorRachaJuego, s.rachaJuego); s.ultimoDiaJuego = fecha;
    if (s.rachaJuego >= 2) s.cont.diasRacha = (s.cont.diasRacha || 0) + 1; // para el rol de Jugador
  }
  if (s.dia.fecha !== fecha) s.dia = { fecha, partidas: 0, juegos: [] };
  s.dia.partidas += 1; if (!s.dia.juegos.includes(juego)) s.dia.juegos.push(juego);
  if (s.dia.juegos.length >= 3) ids.push('variedad'); if (s.dia.partidas >= 5) ids.push('tarde'); if (s.dia.partidas >= 20) ids.push('maraton');
  const sem = lunesDe(fecha); if (s.semanaDias.semana !== sem) s.semanaDias = { semana: sem, dias: [] };
  const ds = diaSemana(fecha); if (!s.semanaDias.dias.includes(ds)) s.semanaDias.dias.push(ds);
  if (s.semanaDias.dias.includes(6) && s.semanaDias.dias.includes(0)) ids.push('fin-semana');
  if (ds === 1) ids.push('lunes');
  if (hora !== undefined && hora < 7) ids.push('madrugador'); if (hora !== undefined && hora >= 23) ids.push('buho');
  ganar(s, ids, fecha, nuevas);
}

// Partida de una máquina arcade (ya verificada). e = estado final del juego. modo: 'libre' o 'reto'.
// Devuelve { xp, insignias, detalle } con lo ganado en esta partida.
// Últimos juegos jugados (el más reciente primero, sin repetir), para encontrarlos rápido en el Salón.
export const MAX_ULTIMOS = 6;
export function anotarUltimo(s, juego) { s.ultimos = [juego, ...(Array.isArray(s.ultimos) ? s.ultimos : []).filter((x) => x !== juego)].slice(0, MAX_ULTIMOS); }

// Segundos activos de una partida a partir de sus toques ([paso, accion]) y sus pasos totales.
export function segundosActivos(entradas, pasos, pps = 60) {
  const tope = TIEMPO.hueco * pps; let t = 0; let previo = 0;
  for (const x of Array.isArray(entradas) ? entradas : []) { const p = Array.isArray(x) ? x[0] : x; if (!Number.isFinite(p) || p < previo) continue; t += Math.min(p - previo, tope); previo = p; }
  if (Number.isFinite(pasos) && pasos > previo) t += Math.min(pasos - previo, tope);
  return Math.floor(t / pps);
}

// Comunes a todos los juegos: partidas seguidas del mismo juego, regreso al día siguiente y tiempo activo.
// Juegos largos de 1 jugador (como Querencia): mandan su tiempo por tramos de la misma partida, no por partidas.
// Sus tramos no cuentan como partidas seguidas ni dan XP de práctica, y los minutos sobrantes pasan al tramo siguiente.
export const JUEGOS_LARGOS = ['querencia'];
function seguidasRegresoYTiempo(s, juego, fecha, segundos, detalle, largo = false) {
  const pj = s.porJuego[juego];
  // Partidas seguidas del mismo juego.
  if (!largo) s.seguidas = s.seguidas && s.seguidas.juego === juego ? { juego, n: s.seguidas.n + 1 } : { juego, n: 1 };
  if (s.seguidas.n % 5 === 0) s.cont.seguidas5 = (s.cont.seguidas5 || 0) + 1; // para el rol de Jugador
  if (s.seguidas.n === 5) { s.xp += XP.seguidas5; detalle.push(['5 partidas seguidas', XP.seguidas5]); }
  if (s.seguidas.n === 20) { s.xp += XP.seguidas20; detalle.push(['20 partidas seguidas', XP.seguidas20]); }
  // Regreso: la primera partida de hoy en un juego que jugaste ayer.
  if (pj.ultimoDia !== fecha) {
    pj.regreso = pj.ultimoDia === ayer(fecha); pj.ultimoDia = fecha; pj.segHoy = 0;
    if (pj.regreso) { s.xp += XP.regreso; detalle.push(['Volviste a este juego', XP.regreso]); }
  }
  // Tiempo activo de esta partida.
  if (!s.tiempoDia || s.tiempoDia.fecha !== fecha) s.tiempoDia = { fecha, segundos: 0 };
  const usable = Math.max(0, Math.min(Math.floor(Number(segundos) || 0), TIEMPO.topeDia - s.tiempoDia.segundos));
  let xp = 0; let dobles = 0; const resto = largo ? (pj.resto || 0) : 0;
  for (let k = 0; k < Math.floor((resto + usable) / TIEMPO.bloque); k += 1) {
    const doble = pj.regreso && (pj.segHoy || 0) - resto + k * TIEMPO.bloque < TIEMPO.doble;
    xp += XP.tiempo * (doble ? 2 : 1); if (doble) dobles += 1;
  }
  if (largo) pj.resto = (resto + usable) % TIEMPO.bloque;
  pj.segHoy = (pj.segHoy || 0) + usable; pj.segundos = (pj.segundos || 0) + usable; s.tiempoDia.segundos += usable;
  if (xp) { s.xp += xp; detalle.push([`${Math.floor((largo ? resto + usable : usable) / 60)} min activos${dobles ? ' · doble por volver' : ''}`, xp]); }
}

export function registrarPartida(s, { juego, e, modo, fecha, hora, sinMonedas, entradas }) {
  anotarUltimo(s, juego);
  const xp0 = s.xp; const nuevas = []; const detalle = [];
  s.partidas += 1; const pj = s.porJuego[juego] = s.porJuego[juego] || { partidas: 0, mejor: 0 };
  pj.partidas += 1; pj.mejor = Math.max(pj.mejor, e.puntos || 0);
  if (modo === 'reto') {
    s.doradas += 1; s.xp += XP.dorada; detalle.push(['Moneda dorada', XP.dorada]);
    if (!s.doradaJuegos.includes(juego)) s.doradaJuegos.push(juego);
    s.doradaRacha = s.ultimaDorada === ayer(fecha) ? s.doradaRacha + 1 : s.ultimaDorada === fecha ? s.doradaRacha : 1; s.ultimaDorada = fecha;
  } else { s.monedas += 1; s.xp += XP.moneda; detalle.push(['Moneda', XP.moneda]); }
  seguidasRegresoYTiempo(s, juego, fecha, segundosActivos(entradas, e.paso), detalle);
  const ids = ['primera', `jugar-${juego}`, modo === 'reto' ? 'dorada' : 'primera-moneda'];
  if (sinMonedas) ids.push('sin-monedas');
  const meta = METAS[juego];
  if (meta) ['bronce', 'plata', 'oro'].forEach((m, k) => { if ((e[meta.mide] || 0) + (meta.mide === 'seccion' ? 1 : 0) >= meta.valores[k]) ids.push(`${juego}-${m}`); });
  if (juego === 'ritmo') { if (e.mejorCombo >= 50) ids.push('ritmo-50'); if (e.mejorCombo >= 100) ids.push('ritmo-100'); if ((e.largas || 0) >= 20) ids.push('ritmo-largas'); }
  if (juego === 'meteoros') { if (e.mejorBomba >= 5) ids.push('meteoros-bomba'); if (e.puntos >= 1000) ids.push('meteoros-mil'); }
  if (juego === 'carrera' && (e.fichas || 0) >= 60) ids.push('carrera-fichas');
  if (juego === 'torre' && (e.exactos || 0) >= 15) ids.push('torre-exactos');
  ganar(s, ids, fecha, nuevas);
  const monedas = avanzarPase(s, { tipo: 'arcade', juego, e }, fecha, nuevas, detalle);
  tocarDia(s, fecha, hora, juego, nuevas);
  revisarGenerales(s, fecha, nuevas);
  return { xp: s.xp - xp0, insignias: nuevas, detalle, monedas };
}

// Partida en línea (equipo o 1 vs 1). datos: { juego, personas, anfitrion, codigo, revancha, gane, marcador, e }.
export function registrarEnLinea(s, { juego, personas, anfitrion, invitado, revancha, gane, perfecto, logros = [], segundos = 0, fecha, hora }) {
  anotarUltimo(s, juego);
  const xp0 = s.xp; const nuevas = []; const detalle = [];
  const largo = JUEGOS_LARGOS.includes(juego);
  const pj = s.porJuego[juego] = s.porJuego[juego] || { partidas: 0, mejor: 0 };
  if (!largo || pj.ultimoDia !== fecha) { pj.partidas += 1; s.partidas += 1; } // un juego largo cuenta una partida al día
  seguidasRegresoYTiempo(s, juego, fecha, segundos, detalle, largo);
  const ids = [`jugar-${juego}`, 'primera'];
  if (personas >= 2) {
    s.enLinea.partidas += 1; s.xp += XP.enLinea; detalle.push(['Partida en línea', XP.enLinea]);
    if (!s.enLinea.juegos.includes(juego)) s.enLinea.juegos.push(juego);
    ids.push(gane !== undefined ? (gane ? 'duelo' : null) : 'equipo');
    if (personas >= 4) ids.push('cuarteto'); if (anfitrion) ids.push('anfitrion'); if (invitado) ids.push('invitado'); if (revancha) ids.push('revancha');
    if (gane) { s.enLinea.duelos[juego] = (s.enLinea.duelos[juego] || 0) + 1; if (s.enLinea.duelos[juego] >= 5) ids.push(`${juego}-5`); if (perfecto) ids.push('duelo-perfecto'); }
    for (const l of logros) if (['banda-primero', 'galactica-reparar', 'galactica-10', 'vitral-catedral', 'vitral-rapido', 'banda-10', 'expedicion-1000'].includes(l)) ids.push(l);
  } else if (!largo) { s.xp += XP.practica; detalle.push(['Práctica contra la máquina', XP.practica]); }
  ganar(s, ids.filter(Boolean), fecha, nuevas);
  const monedas = avanzarPase(s, { tipo: 'enlinea', juego }, fecha, nuevas, detalle);
  tocarDia(s, fecha, hora, juego, nuevas);
  revisarGenerales(s, fecha, nuevas);
  return { xp: s.xp - xp0, insignias: nuevas, detalle, monedas };
}

// Entrar a Génesis en el día: XP mínima que se multiplica por los días de racha.
export function registrarVisita(s, fecha) {
  if (s.ultimaVisita === fecha) return { xp: 0, insignias: [], detalle: [], racha: s.rachaVisita };
  s.rachaVisita = s.ultimaVisita === ayer(fecha) || seSalva(s, s.ultimaVisita, fecha) ? s.rachaVisita + 1 : 1; s.ultimaVisita = fecha;
  s.mejorRachaVisita = Math.max(s.mejorRachaVisita, s.rachaVisita);
  const xp = XP.visita * Math.min(XP.rachaTope, s.rachaVisita); s.xp += xp;
  return { xp, insignias: [], detalle: [[s.rachaVisita > 1 ? `Visita · racha de ${s.rachaVisita} días` : 'Visita del día', xp]], racha: s.rachaVisita };
}

// Actividad del salón (ver repeticiones, clips, compartir…). Solo las de ACTIVIDADES.
export function registrarActividad(s, que, fecha) {
  const nuevas = []; const xp0 = s.xp; const ids = [];
  s.cont[que] = (s.cont[que] || 0) + 1;
  if (que === 'ver-repeticion') { ids.push('ver-repeticion'); if (s.cont[que] >= 10) ids.push('ver-10'); }
  else if (que === 'clip') { ids.push('clip'); if (s.cont[que] >= 5) ids.push('clips-5'); }
  else if (ACTIVIDADES.includes(que)) ids.push(que);
  ganar(s, ids, fecha, nuevas); revisarGenerales(s, fecha, nuevas);
  return { xp: s.xp - xp0, insignias: nuevas, detalle: [] };
}

// Insignias que da el servidor o el equipo (Gran Tabla, roles). Devuelve lo nuevo.
export function otorgar(s, ids, fecha) { const xp0 = s.xp; const nuevas = []; ganar(s, ids, fecha, nuevas); revisarGenerales(s, fecha, nuevas); return { xp: s.xp - xp0, insignias: nuevas, detalle: [] }; }

// Libros: comprar, leer por primera vez y terminar (el servidor llama una sola vez por libro y cuenta).
export function registrarLibro(s, que, fecha) {
  const xp0 = s.xp; const nuevas = []; const detalle = []; const ids = [];
  const l = s.cont.libros = s.cont.libros || { comprados: 0, terminados: 0 };
  if (que === 'compra') { l.comprados += 1; s.xp += LIBROS.xpCompra; detalle.push(['Compraste un libro', LIBROS.xpCompra]); ids.push('apoyo-libro'); }
  if (que === 'leer') { s.xp += LIBROS.xpPrimeraLectura; detalle.push(['Primera lectura', LIBROS.xpPrimeraLectura]); ids.push('libro-abrir'); }
  if (que === 'terminar') { l.terminados += 1; ids.push('libro-terminar'); if (l.terminados >= 3) ids.push('rol-lector'); if (l.terminados >= 5) ids.push('libros-5'); }
  ganar(s, ids, fecha, nuevas); revisarGenerales(s, fecha, nuevas);
  return { xp: s.xp - xp0, insignias: nuevas, detalle };
}
// Semana cerrada en el top de una máquina: cuenta para el rol Competitivo y el logro «Del top semanal». La XP del lugar, solo si esa semana tiene premio.
export function registrarPremioSemana(s, { juego, lugar, fecha, premio = true }) {
  const p = premioDeLugar(lugar); if (!p) return { xp: 0, insignias: [], detalle: [] };
  const xp0 = s.xp; const nuevas = [];
  const nombre = (ARCADE.find(([id]) => id === juego) || [juego, juego])[1];
  if (premio) s.xp += p.xp;
  s.cont.premiosSemana = (s.cont.premiosSemana || 0) + 1; // para el rol Competitivo
  ganar(s, ['top-semanal'], fecha, nuevas); revisarGenerales(s, fecha, nuevas);
  return { xp: s.xp - xp0, insignias: nuevas, detalle: premio ? [[`${lugar}º lugar de la semana en ${nombre}`, p.xp]] : [] };
}
// Premio del mes cerrado por un lugar en una máquina: XP (la plata y las doradas las suma el servidor).
export function registrarPremioMes(s, { juego, lugar, mes }) {
  const p = premioDeLugar(lugar); if (!p) return { xp: 0, insignias: [], detalle: [] };
  const nombre = (ARCADE.find(([id]) => id === juego) || [juego, juego])[1];
  s.xp += p.xp;
  return { xp: p.xp, insignias: [], detalle: [[`${lugar}º lugar de ${nombreDeMes(mes)} en ${nombre}`, p.xp]] };
}

// Premio de temporada de una máquina: XP e insignias de temporada (las monedas las suma el servidor).
export function registrarPremioTemporada(s, { juego, lugar, nombreTemporada, fecha }) {
  const p = premioDeTemporada(lugar); if (!p) return { xp: 0, insignias: [], detalle: [] };
  const xp0 = s.xp; const nuevas = [];
  const nombre = (ARCADE.find(([id]) => id === juego) || [juego, juego])[1];
  s.xp += p.xp; s.cont.premiosTemporada = (s.cont.premiosTemporada || 0) + 1; // para el rol Competitivo
  ganar(s, [100, 10, 5, 3, 1].filter((n) => lugar <= n).map((n) => `temporada-${n}`), fecha, nuevas); revisarGenerales(s, fecha, nuevas);
  return { xp: s.xp - xp0, insignias: nuevas, detalle: [[`${lugar}º en ${nombre} · ${nombreTemporada}`, p.xp]] };
}

// Corrección de dic 2026: las insignias del top histórico se daban al entrar a la tabla; ahora se dan al cerrar el mes.
// Quita las que se dieron antes (con su XP) y las de coleccionista que ya no alcanzan. Corre una sola vez por estado.
export function corregirHistoricas(s) {
  if (s.cont.historicasCorregidas) return false;
  s.cont.historicasCorregidas = true;
  let cambio = false;
  const quitar = (id) => { if (!s.insignias[id]) return; delete s.insignias[id]; s.xp = Math.max(0, s.xp - porId[id].xp); cambio = true; };
  for (const b of COLECCIONABLES) if (b.top || b.temporada) quitar(b.id);
  const total = Object.keys(s.insignias).filter((id) => porId[id] && !porId[id].cuenta).length;
  for (const b of COLECCIONABLES) if (b.cuenta && total < b.cuenta) quitar(b.id);
  return cambio;
}

// Une el progreso de un invitado con el de su cuenta al entrar (solo lo que no tiene trampa posible de valor alto).
export function unir(cuenta, invitado, fecha) {
  const seguras = Object.keys(invitado.insignias || {}).filter((id) => porId[id] && porId[id].grupo === 'jugar' && porId[id].dificultad <= 2);
  return otorgar(cuenta, seguras, fecha);
}
