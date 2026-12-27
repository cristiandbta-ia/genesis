// Persever Z · reglas. Campeonato de 3 carreras al azar entre las 6 pistas (o carrera rápida), tablas de posiciones y celebración.
// Carrera: 5 vueltas. Parrilla de filas de 2 que sale de a dos durante la cuenta, tú al final; los rivales nunca van tres a la par.
// Campeonato: 30, 25 y 20 autos. El 1.º se lleva 30 puntos y cada lugar de atrás, uno menos, igual en las tres carreras. Después de la 1.ª y la 2.ª salen los 5 con menos
// puntos; si eres uno de ellos, ahí termina. Empates: va antes quien llegó mejor en la última carrera; si llegaron juntos, quien salió más atrás; si no, al azar.
// Rivales: cada uno tiene su carácter (datos.js) y cada carrera se sortea su día. Tres ases son los favoritos y salen siempre 5.º, 10.º y 19.º, pero también tienen carreras malas;
// en las suyas, los inconstantes y los promedio a la alta pelean el podio. La Copa Leyenda tiene sus propios pilotos.
// Gasolina: el tanque son 4 cuadros y un cuadro rinde justo una vuelta con un nitro (la vuelta gasta 0.92 y cada nitro 0.08). Pegado atrás de otro gastas 10 % menos. Son 5 vueltas:
// ni ahorrando todo el camino alcanza para todas (4 / 0.828 + la reserva = 4.93). Una sola parada basta; los rivales también paran. Al quedarte seco avanzas despacio un 10 % de vuelta más.
// Versiones: esta es la 4. La 1 está congelada en v1/. La 3 son estas mismas reglas con el MAMUT de antes (autosDe) y la 2, además, con los rivales de antes (caracterDe y pilotosDe):
// crear(semilla, 3) y crear(semilla, 2), que es lo que usan v3/ y v2/. Si algo más cambia, pruebas/ruta-neon.test.js avisa que las partidas viejas ya no se repiten igual.
// Reglas de Genesis: todo el azar sale de azar(semilla); solo sumas, restas, multiplicaciones, divisiones y Math.floor/ceil/min/max/abs;
// una acción como máximo por paso; 0 es «no hizo nada».
// Acciones: 102…118 = posición del volante (110 al centro), como la manda la palanca; -1 y 1 = volante casi a tope (botones, teclas y mitades; al soltar mandan 110);
// 2 = nitro (en la cuenta, arrancar; en pits, salir); 3 = pisar el freno, 4 = soltarlo; 138 = seguir; 200…209 = cifras de la preparación.
// Preparación: el menú, la pista, el auto y sus adornos se eligen antes de pagar la moneda y entran como las primeras 22 cifras de la partida
// (modo, copa, auto, pista y 9 adornos de 2 cifras). Así la repetición sale idéntica y el servidor sabe con qué auto corriste.
// Conducir: el volante da velocidad de lado con inercia; las curvas empujan hacia afuera. Afuera del asfalto hay bordillo
// (frena un poco), tierra (frena mucho) y una barrera: llegar fuerte es choque, rozarla es raspón.
import { azar } from '../motor.js';
import { MAPAS, AUTOS, COPAS, CARRERAS, ELIMINA, PILOTOS, ASES, autosDe, caracterDe, pilotosDe, curvaEn, largoMapa, barrera, formaPits, pitsEn, PIT_IN } from './datos.js';

export const VOLANTE = 110, NIVELES = 8, NITRO = 2, FRENO = 3, SUELTA = 4, SEGUIR = 138, CIFRA = 200;
export const ID = 'ruta-neon', ACCIONES = [-1, 1, NITRO, FRENO, SUELTA, SEGUIR];
for (let k = -NIVELES; k <= NIVELES; k += 1) ACCIONES.push(VOLANTE + k);
for (let k = 0; k < 10; k += 1) ACCIONES.push(CIFRA + k);
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 60 * 10; // vertical; tope de 10 min (un campeonato dura unos 4)

// Tiempos de cada pantalla (en pasos). Las que esperan un toque siguen solas si no llega.
export const PREVIA_PASOS = 60 * 4, CUENTA_PASOS = 60 * 3, CARRERA_PASOS = 60 * 110, LLEGADA_PASOS = 60 * 3;
export const SORTEO_PASOS = 60 * 4, TABLA_PASOS = 60 * 8, FIESTA_PASOS = 60 * 14, CIERRE_PASOS = 60 * 9;
export const ESPERA_TOQUE = { sorteo: 150, previa: 40, llegada: 84, resultado: 44, general: 96, fiesta: 300, cierre: 90 }; // antes de esto no se puede saltar

export const RIVALES = PILOTOS.length, JUGADOR = RIVALES; // 30 autos en la primera carrera; tu número en las tablas es el 29
// Puntos por lugar: 30, 29, 28… con 30, 25 o 20 autos (el último de la segunda se lleva 6 y el de la tercera, 11). TABLA_1: los de la versión 1, para dibujar sus repeticiones.
const TABLA_1 = [100, 85, 72, 62, 54, 48, 43, 39, 35, 32, 29, 26, 24, 22, 20, 18, 16, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
export const puntosDe = (e, lugar) => (e.v === 1 ? TABLA_1[lugar - 1] : RIVALES + 2 - lugar);
// El nitro se llena rebasando; el monster, también restregando. CARGA_RECTA: por paso, en recta y con el auto derecho (un cuarto por vuelta si vas derecho en todas): sirve para completar lo que falta.
export const CARGA_REBASE = 18, CARGA_RAS = 8, CARGA_RACHA = 4, CARGA_EMBISTE = 17, CARGA_RECTA = 0.06;
export const NITRO_PASOS = 150; // nitro 2.5 s
// Arranque: hay que tocar cuando la aguja está en el verde, desde VERDE[0] pasos antes del «¡YA!» hasta VERDE[1] después. Sales con ARRANQUE_VEL de tu velocidad y durante
// ARRANQUE_PASOS aceleras el triple y corres un poco más. No toca el nitro: son dos cosas distintas.
export const VERDE = [14, 16], ARRANQUE_VEL = 0.45, ARRANQUE_PASOS = 80, ARRANQUE_FUERZA = 0.22;
// CUADROS del tanque; GAS_NITRO: la parte de un cuadro que se lleva cada nitro (la vuelta gasta el resto); RESERVA: cuánto avanza ya seco, en vueltas; LENTO: a qué parte de su velocidad
// AHORRO: cuánta menos gasolina gasta la vuelta mientras cargas rebufo o frenas para seguir pegado atrás de otro.
export const CUADROS = 4, GAS_NITRO = 0.08, RESERVA = 0.1, LENTO = 0.35, FRENA_SECO = 0.35, AHORRO = 0.1;
export const xCarril = (c) => (c - 1) * 560; // carriles de los rivales; la ruta va de -1000 a 1000
export const RACHA_PASOS = 150; // rebases seguidos: cada uno antes de 2.5 s del anterior suma a la racha

// Rebufo: detrás de otro auto te jala (8 % más de velocidad) y guardas puntos, hasta los que aguante tu auto (1, 2 o 3).
// Son un resorte: se sueltan solos cuando te haces a un lado para rebasar al que ibas siguiendo. Soltar el freno no los gasta.
export const REBUFO_CERCA = 70, REBUFO_LEJOS = 950, REBUFO_ANCHO = 260, REBUFO_JALA = 0.08, PUNTO_CERCA = 1 / 34, PUNTO_LEJOS = 1 / 66;
export const RESORTE_PASOS = [0, 60, 96, 138], RESORTE_FUERZA = [0, 0.2, 0.29, 0.38], CARGA_RESORTE = 6, GUARDA_PASOS = 150; // cuánto dura y empuja con 1, 2 y 3 puntos; nitro que da cada punto; cuánto aguantan los puntos sin seguir a nadie
// Freno: ligero, siempre igual. Solo, baja al 86 %. Con un auto adelante, iguala su velocidad y se queda pegado atrás sin chocarlo.
export const FRENO_LIGERO = 0.86, FRENO_HUECO = 175, FRENO_VE = 1700, FRENO_ANCHO = 390;

// Pits estilo Fórmula 1: entras rápido, arreglo inmediato, y la gasolina corre hasta que tú decides salir.
export const PIT_VIA = 1410, PIT_X = 1860, PIT_VEL = 21; // por donde se circula, dónde están los cajones y a qué velocidad se va
const CAJONES = [-440, -220, 220, 440], ORILLARSE = 560, PIT_LADO = 22; // cajones de los rivales (el tuyo es el de en medio), desde dónde se orillan al suyo y qué tan rápido
export const PARADA_MIN = 26, GAS_RITMO = 0.55, GAS_PARA_PITS = 75; // cambio de llantas (0.4 s), gasolina por paso (un cuadro en 0.75 s, llenar todo en 3 s) y desde cuándo te reciben: con un cuadro gastado
// Entrar pide intención: hay que cruzar todo el bordillo (x > PIT_CRUZA) y sostenerse ahí PIT_CONFIRMA pasos. Rebasar por la orilla no te mete.
export const PIT_CRUZA = 1130, PIT_CONFIRMA = 9, PIT_BOCA = [-150, 1750], AVISO_PITS = 7000; // la boca, contada desde la entrada; el aviso sale unos 4 s antes
export const bocaPits = (P, f) => f > P[0] + PIT_BOCA[0] && f < P[0] + PIT_BOCA[1];

export const MEDIO_AUTO = 215; // medio ancho del auto: la barrera se toca con el costado
export const COSTADO = 440; // dos autos a la par se rozan a menos de esto (cada uno mide 480 con espejos)
const INVULNERABLE = 90, SALIENDO = 110, TECLA = 6, EMPUJE_CURVA = 140, CHOQUE_FUERTE = 11, REPARO_PASOS = 50;
// en los primeros SALIENDO pasos (1.8 s) alcanzar a alguien es solo un empujón: todos van saliendo. Botones y teclas giran 6 de 8;
// la curva empuja vel × curva / 140; alcanzar a otro con 11 o más de diferencia es choque, con menos es empujón
const hacia = (x, meta, paso) => x + Math.max(-paso, Math.min(paso, meta - x));
const cruzo = (antes, ahora, punto, L) => Math.floor((antes - punto) / L) < Math.floor((ahora - punto) / L);
const esVolante = (a) => a >= VOLANTE - NIVELES && a <= VOLANTE + NIVELES;
const modL = (d, L) => ((d % L) + L) % L;

// La gasolina medida en cuadros. Un cuadro es una vuelta con un nitro, así que se compara directo con las vueltas que faltan. (e.v === 1: al dibujar repeticiones de la versión 1.)
export const cuadros = (e) => (e.gas * (e.v === 1 ? 4.2 : CUADROS)) / 100;
export const vueltasQueFaltan = (e) => MAPAS[e.mapa].vueltas - e.dist / largoMapa(MAPAS[e.mapa]);
export const alcanza = (e) => cuadros(e) >= vueltasQueFaltan(e) * (e.v === 1 ? 1 : 1 - GAS_NITRO); // ¿llegas a la meta con lo que hay, sin gastar nitro?
const recibenEnPits = (e) => e.vidas < 3 || e.gas < (e.v === 1 ? 70 : GAS_PARA_PITS);
// ¿Conviene avisar de los pits? Con el auto dañado (menos en la última vuelta) o si la gasolina no llega a la meta. Si ya cargaste lo que falta, no molesta más.
export const pidePits = (e) => e.fase === 'carrera' && e.pit === 0 && recibenEnPits(e) && ((e.vidas < 3 && e.vuelta < MAPAS[e.mapa].vueltas) || (e.vuelta > 1 && !alcanza(e)));

export const ADORNOS = 9, CIFRAS = 4 + ADORNOS * 2, PREPARA_PASOS = 90; // cifras de la preparación; sin ellas, a los 1.5 s empieza con lo de siempre
const DE_CARRERA = () => ({ cuentaT: 0, carreraT: 0, vol: 0, lat: 0, suelo: 0, carril: 1, x: 0, vel: 0, dist: -700, vidas: 3, gas: 100, seco: 0, turbo: 0, turboT: 0, inv: 0, freno: 0, adel: 0, racha: 0, rachaT: 0, largada: 0, arranqueT: 0, ahorra: 0, recta: 0,
  rebufo: 0, pts: 0, carga: 0, presa: -1, sinPresa: 0, resT: 0, resN: 0, sigue: 0, posFinal: 0, motivo: null, vuelta: 1, vueltaT: 0, mejorV: 0,
  pit: 0, pitT: 0, pitCaja: 0, pitSal: 0, pitCruce: 0, repT: 0, roceT: 0, roceLado: 0, choqueT: 0, choqueLado: 0 });
export function crear(semilla, v = 4) {
  return { v, r: azar(semilla), paso: 0, puntos: 0, fin: false, ultimo: null, fase: 'listo', faseT: 0, cifras: [],
    modo: 0, copa: 0, ronda: 0, mapas: [0, 1, 2], mapa: 0, auto: 0, look: new Array(ADORNOS).fill(0), // modo 0 = campeonato, 1 = carrera rápida
    ...DE_CARRERA(), rivales: [], pos: RIVALES + 1,
    forma: [], vivos: PILOTOS.map((_, k) => k), fuera: [], // rivales que siguen en el campeonato y eliminados, del peor al mejor
    orden: [], gral: new Array(RIVALES + 1).fill(0), ordenG: [], ordenAntes: [], salen: [], lugares: [], tiempos: [], inicios: [], finales: [],
    rebases: 0, rebufos: 0, embestidas: 0, campeon: false, eliminado: false };
}
export const autosEnPista = (e) => e.vivos.length + 1;
// Las 22 acciones con que empieza la partida: qué se corre, con qué auto y cómo se ve.
export function preparacion({ modo = 0, copa = 0, auto = 0, mapa = 0, look = [] } = {}) {
  const c = [modo, copa, auto, mapa]; for (let k = 0; k < ADORNOS; k += 1) { const n = look[k] || 0; c.push(Math.floor(n / 10), n % 10); }
  return c.map((n) => CIFRA + n);
}

function ir(e, fase) { e.fase = fase; e.faseT = 0; e.vol = 0; }

// ---------- preparación: lee las cifras y arranca
function preparar(e, a) {
  if (a >= CIFRA && a < CIFRA + 10 && e.cifras.length < CIFRAS) e.cifras.push(a - CIFRA);
  if (e.cifras.length < CIFRAS && e.faseT < PREPARA_PASOS) return;
  const c = e.cifras;
  if (c.length >= 4) { e.modo = c[0] % 2; e.copa = c[1] % COPAS.length; e.auto = c[2] % AUTOS.length; e.mapa = c[3] % MAPAS.length; }
  for (let k = 0; k < ADORNOS && c.length >= 6 + k * 2; k += 1) e.look[k] = c[4 + k * 2] * 10 + c[5 + k * 2];
  // sorteo: 3 pistas distintas de las 6
  const bolsa = MAPAS.map((_, k) => k), sale = [];
  while (sale.length < CARRERAS) sale.push(bolsa.splice(Math.floor(e.r() * bolsa.length), 1)[0]);
  e.mapas = e.modo === 0 ? sale : [e.mapa]; e.forma = PILOTOS.slice(0, ASES).map(() => (e.r() - 0.5) * (e.v === 2 ? RACHA : 0.06)); // cada campeonato, unos ases llegan mejor que otros
  if (e.modo === 0) { ir(e, 'sorteo'); e.ultimo = 'sorteo'; } else { empezarCarrera(e); e.ultimo = 'elegir'; }
}

// Volante: la palanca manda su posición; botones y teclas, casi a tope. El freno queda pisado hasta que se suelta.
function leerControles(e, a) {
  if (esVolante(a)) e.vol = a - VOLANTE;
  else if (a === -1) e.vol = -TECLA;
  else if (a === 1) e.vol = TECLA;
  else if (a === FRENO) e.freno = 1;
  else if (a === SUELTA) e.freno = 0;
}

function empezarCarrera(e) { // deja la parrilla lista y muestra la presentación de la carrera
  e.mapa = e.mapas[e.ronda]; Object.assign(e, DE_CARRERA(), { pos: autosEnPista(e) });
  parrilla(e); ir(e, 'previa');
}

// Pantallas que se saltan con un toque: sorteo, presentación, tablas, celebración y cierre.
const seguir = (e, a, tope) => e.faseT >= tope || ((a === NITRO || a === SEGUIR) && e.faseT > ESPERA_TOQUE[e.fase]);

// Parrilla: filas de 2, en escalón, detrás de la meta. Tú sales último. Salen de a dos: la primera fila arranca al empezar la cuenta
// y cada fila 0.2 s después; tú, con el «¡YA!». Así el pelotón se estira y el carril del centro queda libre para rebasar.
// Cada carrera se sortea cómo viene hoy cada rival, según su carácter; por eso sale más adelante o más atrás. Los ases salen siempre de su lugar.
// La velocidad de nadie depende de tu auto. Cada uno para en pits en la vuelta 2, 3 o 4.
export const ENTRE_FILAS = 300, ESCALON = 120, SALE_CADA = 12, filasDe = (n) => Math.ceil(n / 2);
export const RITMO = [18.4, 25.6], SORPRESA = 0.16, RACHA = 0.2; // velocidad de un rival en su peor y en su mejor día; cuánto mueve el azar los lugares de salida
function parrilla(e) {
  const T = caracterDe(e), hoy = e.vivos.map((k) => { const C = T[PILOTOS[k].es], h = Math.floor(e.r() * C.dias.length), D = C.dias[h], dia = D[0] + (D[1] - D[0]) * e.r() + ((e.v === 2 ? PILOTOS[k].extra : PILOTOS[k].mas) || 0) + (e.forma[k] || 0); return { k, dia, fino: h < (C.fino || 0) ? 1 : 0, sale: PILOTOS[k].sale || 0, n: dia + (e.r() - 0.5) * SORPRESA }; });
  const orden = hoy.filter((o) => !o.sale).sort((a, b) => b.n - a.n || a.k - b.k); for (const o of hoy.filter((q) => q.sale).sort((a, b) => a.sale - b.sale)) orden.splice(o.sale - 1, 0, o); // los ases, a su lugar
  const ultima = filasDe(orden.length + 1) - 1, copa = COPAS[e.copa].ritmo;
  e.rivales = orden.map((o, i) => {
    const fila = Math.floor(i / 2), c = i % 2 ? 2 : 0;
    return { k: o.k, z: -300 - fila * ENTRE_FILAS - (c === 2 ? ESCALON : 0), c, x: xCarril(c), vel: 0, v: (RITMO[0] + (RITMO[1] - RITMO[0]) * o.dia) * copa, estado: 0, t: 0, roce: 0, lado: 0, delante: 1, nit: 0,
      fino: o.fino, salio: i + 1, suerte: e.r(), espera: fila === ultima ? CUENTA_PASOS : SALE_CADA * (fila + 1), plan: 2 + Math.floor(e.r() * 3), pit: 0, pitT: 0, caja: 0, sal: 0 };
  });
  e.dist = -300 - ultima * ENTRE_FILAS - ESCALON; e.x = xCarril(2);
}

function choque(e, lado) {
  e.vel = Math.floor(e.vel / 3); e.vidas -= 1; e.inv = INVULNERABLE; e.choqueT = 40; e.choqueLado = lado; e.racha = 0; e.resT = 0; e.ultimo = 'choque';
}
function raspon(e, lado, frena = 85) { // rozar de costado a otro auto frena poco; la barrera o alcanzar a alguien, más
  e.vel = (e.vel * frena) / 100; e.roceT = 24; e.roceLado = lado; if (e.ultimo !== 'choque') e.ultimo = 'roce';
}

// Rivales: aceleran a su ritmo; si alguien más lento les estorba en su carril, cambian a uno libre o frenan detrás.
// No se ponen tres a la par: no cambian a un carril si eso tapa los tres; siempre queda uno para rebasar. Solo un fino (un as, o un inconstante en su buen día) se mete por el centro
// aunque los otros dos vayan llenos, y pasa de largo.
// Los que van libres a veces usan nitro; el que acabas de rebasar, más. El que choca se va a la orilla, echa humo un rato y vuelve a correr.
// Pique: con qué ganas usan nitro los rápidos y los finos (por paso) si los acabas de rebasar, hasta qué ventaja, y cuánto los jala tu rebufo.
export const PICA = [0.0026, 0.008, 2600, 1.06];
const tapa = [0, 0, 0], ocupa = [0, 0, 0], justo = [0, 0, 0], pega = [0, 0, 0]; // carriles con alguien: cerca o adelante · en el tramo · donde cabría un as · al lado mismo
function moverRivales(e, M) {
  const L = largoMapa(M), R = e.rivales, n = R.length, copa = COPAS[e.copa].ritmo, acel = 0.34 * copa, T = caracterDe(e), P0 = pilotosDe(e);
  for (let i = 0; i < n; i += 1) {
    const q = R[i], C = T[P0[q.k].es];
    if (q.espera > 0) { q.espera -= 1; continue; } // en la parrilla, esperando su turno
    // pits de los rivales: entran en su vuelta, se detienen en su caja (cada uno un poco corrido) y salen
    if (q.pit === 0 && q.estado === 0) {
      const P = pitsEn(M, q.z);
      if (P && Math.floor(Math.max(0, q.z) / L) + 1 === q.plan && cruzo(q.z - q.vel, q.z, P[0] + 500, L)) {
        const base = q.z - modL(q.z, L); q.pit = 1; q.nit = 0; q.caja = base + P[1] + CAJONES[q.k % 4]; q.sal = base + P[2];
      }
    }
    if (q.pit) {
      if (q.pit === 1) { q.vel = Math.min(PIT_VEL, q.vel, Math.max(0, (q.caja - q.z) / 9) + 2); if (q.z >= q.caja - 4) { q.pit = 2; q.pitT = 58 + Math.floor(e.r() * C.para); q.vel = 0; } }
      else if (q.pit === 2) { q.vel = 0; q.pitT -= 1; if (q.pitT <= 0) q.pit = 3; }
      else { q.vel = Math.min(q.vel + acel * 2.4, PIT_VEL); if (q.z >= q.sal) { q.pit = 0; q.c = 2; } }
      q.x = hacia(q.x, q.pit === 3 && q.z > q.sal - 1250 ? xCarril(2) : q.pit !== 3 && q.z > q.caja - ORILLARSE ? PIT_X : PIT_VIA, PIT_LADO);
      q.z += q.vel;
      continue;
    }
    if (q.estado) { // 2: chocado · 3: un monster lo sacó de la ruta
      q.t -= 1; q.vel = Math.max(q.estado === 3 ? 9 : 5, q.vel - (q.estado === 3 ? 0.6 : 0.4));
      q.x = hacia(q.x, q.lado * Math.min(1300, barrera(M, q.z, q.lado) - 260), q.estado === 3 ? 24 : 14);
      if (q.t <= 0) { q.estado = 0; q.c = q.lado > 0 ? 2 : 0; }
      q.z += q.vel;
      continue;
    }
    // mira a los demás una sola vez: quién le estorba, qué carriles están tapados y si van tres a la par
    let estorbo = 1e9, velEstorbo = 0, pares = 0, carrilA = 9, distintos = 0, atras = 1, velPar = 1e9; const as = q.fino;
    for (let c = 0; c < 3; c += 1) { tapa[c] = 0; ocupa[c] = 0; justo[c] = 0; pega[c] = 0; }
    for (let j = -1; j < n; j += 1) {
      const yo = j < 0, o = yo ? e : R[j];
      if (j === i || o.pit !== 0) continue;
      const dz = (yo ? e.dist : o.z) - q.z; if (dz > 900 || dz < -700) continue;
      for (let c = 0; c < 3; c += 1) if (Math.abs(o.x - xCarril(c)) < 420) {
        if (dz < 700) ocupa[c] = 1;
        if (dz > -350) tapa[c] = 1;
        if (dz > -260 && dz < 560) justo[c] = 1;
        if (dz > -330 && dz < 220) pega[c] = 1;
        if (c === q.c && dz > 0 && dz < estorbo && o.vel < q.vel + 2) { estorbo = dz; velEstorbo = o.vel; }
      }
      if (!yo && dz > -520 && dz < 520 && Math.abs(o.x - q.x) > 300) {
        const co = Math.floor(o.x / 560 + 0.5); pares += 1; if (carrilA === 9) carrilA = co; else if (co !== carrilA) distintos = 1;
        if (dz < 0) atras = 0;
        velPar = Math.min(velPar, o.vel);
      }
    }
    const libre = (c) => (as ? !justo[c] : !tapa[c] && !((c === 0 || ocupa[0]) && (c === 1 || ocupa[1]) && (c === 2 || ocupa[2])));
    const onda = modL(e.carreraT + q.k * 97, C.cada) / C.cada, ritmo = 1 + C.vaiven * (4 * Math.abs(onda - 0.5) - 1); // cada quien aprieta y afloja; el inconstante, mucho más
    let tope = q.v * ritmo * (q.nit > 0 ? 1.16 : as && pares ? 1.08 : as && e.dist - q.z > 200 && e.dist - q.z < 950 && Math.abs(e.x - q.x) < 260 ? PICA[3] : 1); // el fino también usa tu rebufo
    if (q.nit > 0) q.nit -= 1;
    if (estorbo < 900) {
      let nuevo = -1;
      if (q.c === 1) { if (libre(0)) nuevo = 0; else if (libre(2)) nuevo = 2; else if (!pega[0] && !as) nuevo = 0; else if (!pega[2] && !as) nuevo = 2; } else if (libre(1) && (as || q.v > velEstorbo + 1.2)) nuevo = 1; // por el centro solo pasa quien de verdad va más rápido
      if (nuevo >= 0) q.c = nuevo; else { tope = Math.min(tope, velEstorbo); q.nit = 0; }
    } else {
      if (as && q.c === 1) q.c = !tapa[0] ? 0 : !tapa[2] ? 2 : 1; // el as rebasa por el centro, rápido, y vuelve a la orilla: el centro queda libre
      const ventaja = e.dist - q.z, s = e.r(), pica = ventaja < 0 ? 0 : as && ventaja < PICA[2] ? PICA[1] : q.v > 22 * copa && ventaja < 1100 ? PICA[0] : 0; // si los acabas de rebasar, contestan con nitro; los finos, mucho más
      if (q.c === 1 && s < 0.04) { const c = s < 0.02 ? 0 : 2; if (!pega[c]) q.c = c; } // el que va por el centro busca la orilla
      else if (s < 0.0006 && libre(1)) q.c = 1;
      else if (s > 0.05 && s < 0.0508 + pica && q.nit === 0 && q.z > 0) q.nit = 80;
      else if (s > 1 - C.falla && q.z > 0 && Math.abs(q.z - e.dist) > 1500) { q.estado = 2; q.t = 170; q.lado = q.x > 0 ? 1 : -1; } // muy de vez en cuando alguien se despista
    }
    if (pares >= 2 && distintos && atras && !as) { tope = Math.min(tope, velPar - 2); if (q.c === 1) q.c = !pega[0] ? 0 : !pega[2] ? 2 : 1; } // si igual quedaron tres a la par, el de más atrás afloja y deja libre el centro
    q.vel = q.vel < tope ? Math.min(tope, q.vel + acel * (q.nit > 0 ? 2 : 1)) : Math.max(tope, q.vel - 1);
    q.x = hacia(q.x, xCarril(q.c), 16);
    q.z += q.vel;
  }
}

// Fin de la carrera: llegaste, se acabó el tiempo (cuenta el lugar en que ibas) o abandonaste por quedarte sin vidas
// o sin gasolina (último lugar: nadie gana sin cargar gasolina). La posición queda fija y los autos siguen solos.
// Con el orden de llegada se reparten los puntos y se ordena la tabla general. Después de la 1.ª y la 2.ª salen los últimos 5 de la general.
function llegar(e, motivo) {
  ir(e, 'llegada'); e.motivo = motivo; e.posFinal = motivo === 'vidas' || motivo === 'gasolina' ? autosEnPista(e) : e.pos; e.turboT = 0; e.resT = 0; e.pts = 0; e.freno = 0;
  const orden = [...e.rivales].sort((a, b) => b.z - a.z || b.salio - a.salio || a.suerte - b.suerte).map((q) => q.k); // si dos llegan juntos: antes quien salió más atrás; si no, al azar
  orden.splice(e.posFinal - 1, 0, JUGADOR);
  e.orden = orden; e.ordenAntes = e.ordenG; e.lugares = [...e.lugares, e.posFinal]; e.tiempos = [...e.tiempos, motivo === 'meta' ? e.carreraT : 0]; e.rebases += e.adel;
  orden.forEach((k, i) => { e.gral[k] += puntosDe(e, i + 1); });
  e.ordenG = [...orden].sort((a, b) => e.gral[b] - e.gral[a] || orden.indexOf(a) - orden.indexOf(b)); // empate en puntos: va antes quien llegó mejor en esta carrera
  e.salen = [];
  if (e.modo === 0 && e.ronda < CARRERAS - 1) {
    e.salen = e.ordenG.slice(-ELIMINA); e.fuera = [...e.fuera, ...[...e.salen].reverse()];
    e.vivos = e.vivos.filter((k) => !e.salen.includes(k)); e.eliminado = e.salen.includes(JUGADOR);
  }
  e.puntos = e.gral[JUGADOR]; e.ultimo = motivo === 'meta' ? 'meta' : 'fin_carrera';
}
// Tu lugar en el campeonato (1 = campeón), también si quedaste eliminado; en carrera rápida, el de la carrera.
export function lugarFinal(e) { const i = e.ordenG.indexOf(JUGADOR); return e.modo === 0 ? i + 1 : e.posFinal; }

function terminar(e) { e.fin = true; e.ultimo = 'fin'; }

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null; e.faseT += 1;
  const f = e.fase;
  if (f === 'listo') preparar(e, a);
  else if (f === 'sorteo') { if (seguir(e, a, SORTEO_PASOS)) { empezarCarrera(e); e.ultimo = 'elegir'; } }
  else if (f === 'previa') { if (seguir(e, a, PREVIA_PASOS)) { ir(e, 'cuenta'); e.cuentaT = CUENTA_PASOS; e.inicios = [...e.inicios, e.paso]; e.ultimo = 'cuenta'; } }
  else if (f === 'cuenta') {
    leerControles(e, a); e.cuentaT -= 1;
    if (a === NITRO && !e.largada) e.largada = e.cuentaT <= VERDE[0] ? 1 : 2; // 1: en el verde · 2: antes de tiempo (sales normal)
    if (e.cuentaT <= 0) { const v = e.vol; ir(e, 'carrera'); e.vol = v; correr(e, 0); if (e.ultimo !== 'largada') e.ultimo = 'salida'; }
    else { if (e.cuentaT % 60 === 0) e.ultimo = 'cuenta'; moverRivales(e, MAPAS[e.mapa]); } // las filas de adelante ya van saliendo
  } else if (f === 'carrera') correr(e, a);
  else if (f === 'llegada') { correr(e, 0); if (seguir(e, a, LLEGADA_PASOS)) { ir(e, 'resultado'); e.finales = [...e.finales, e.paso]; e.ultimo = 'tabla'; } }
  else if (f === 'resultado') {
    if (seguir(e, a, TABLA_PASOS)) {
      if (e.modo === 0) { ir(e, 'general'); e.ultimo = 'general'; }
      else if (e.posFinal === 1) { ir(e, 'fiesta'); e.campeon = true; e.ultimo = 'campeon'; }
      else terminar(e);
    }
  } else if (f === 'general') {
    if (seguir(e, a, TABLA_PASOS)) {
      if (e.eliminado) { ir(e, 'cierre'); e.ultimo = 'eliminado'; }
      else if (e.ronda < CARRERAS - 1) { e.ronda += 1; empezarCarrera(e); e.ultimo = 'elegir'; }
      else if (e.ordenG[0] === JUGADOR) { ir(e, 'fiesta'); e.campeon = true; e.ultimo = 'campeon'; }
      else { ir(e, 'cierre'); e.ultimo = 'cierre'; }
    }
  } else if (seguir(e, a, f === 'fiesta' ? FIESTA_PASOS : CIERRE_PASOS)) terminar(e);
  e.paso += 1;
  if (e.paso >= PASOS_MAX) terminar(e);
}

// A quién sigue el freno: el auto más cercano adelante en tu mismo camino.
export function alFrente(e) {
  let b = null, d = FRENO_VE; for (const q of e.rivales) { const dz = q.z - e.dist; if (dz > 55 && dz < d && q.pit === 0 && q.estado === 0 && Math.abs(q.x - e.x) < FRENO_ANCHO) { d = dz; b = q; } }
  return b;
}

// Un paso de carrera (o de la llegada, cuando el auto ya va solo).
function correr(e, a) {
  const enCarrera = e.fase === 'carrera', A = autosDe(e)[e.auto], M = MAPAS[e.mapa], L = largoMapa(M);
  if (enCarrera) leerControles(e, a); else e.vol = 0;
  if (enCarrera && e.carreraT < VERDE[1] && a === NITRO && !e.largada) e.largada = 1;
  if (e.largada === 1 && enCarrera && e.carreraT <= VERDE[1]) { e.largada = 3; e.vel = Math.max(e.vel, A.vmax * ARRANQUE_VEL); e.arranqueT = ARRANQUE_PASOS; e.ultimo = 'largada'; }
  if (enCarrera && e.pit === 0 && a === NITRO && e.turbo >= 100 && e.turboT === 0 && e.gas > 0) { e.turboT = NITRO_PASOS; e.turbo = 0; e.ultimo = 'turbo'; }

  // Suelo bajo el auto: 0 asfalto (también el carril de pits), 1 bordillo, 2 tierra.
  const ax = Math.abs(e.x), enCarrilPits = e.x > PIT_IN && formaPits(M, e.dist) > 0.3;
  e.suelo = enCarrilPits || ax <= 1000 ? 0 : ax <= 1120 ? 1 : 2;

  // Velocidad: tope del auto; más con nitro, resorte o rebufo; menos con daño, en bordillo o tierra, o en pits; en la llegada, a paseo.
  let tope = A.vmax * ((e.turboT > 0 ? 1.5 : 1) + (e.resT > 0 ? RESORTE_FUERZA[e.resN] * (e.turboT > 0 ? 0.35 : 1) : 0) + (e.rebufo > 12 ? REBUFO_JALA : 0) + (e.arranqueT > 0 ? ARRANQUE_FUERZA : 0)), baja = 0.8;
  if (e.vidas < 3) tope = (tope * (e.vidas === 2 ? 9 : 8)) / 10;
  if (e.pit === 0 && e.suelo === 1) tope *= 0.85;
  if (e.pit === 0 && e.suelo === 2) { tope *= 0.5; baja = 1.2; }
  if (e.pit === 0 && enCarrilPits) tope = Math.min(tope, PIT_VEL); // limitador del carril de pits
  e.sigue = 0;
  if (enCarrera && e.freno && e.pit === 0) {
    const q = alFrente(e);
    if (q) { const v = q.vel + (q.z - e.dist - FRENO_HUECO) * 0.05; if (v < tope) { tope = Math.max(4, v); baja = 4; } e.sigue = 1; }
    else if (e.resT === 0) { tope = Math.min(tope, A.vmax * (e.turboT > 0 ? 1.5 : 1) * FRENO_LIGERO); baja = 0.5; }
  }
  if (e.pit === 1) { tope = Math.min(PIT_VEL, (e.pitCaja - e.dist) / 9 + 2); baja = 3; }
  if (e.pit === 3) tope = PIT_VEL;
  if (!enCarrera) tope = e.motivo === 'vidas' || e.motivo === 'gasolina' ? 0 : A.vmax * 0.6;
  if (e.gas <= 0 && e.pit === 0) { // sin gasolina: avanza despacio con lo último del tanque (alcanza a llegar a unos pits o a una meta cercanos) y se va deteniendo
    const lento = A.vmax * LENTO; if (e.vel <= lento + 1 && RESERVA * L - e.seco <= (e.vel * e.vel) / (2 * FRENA_SECO)) e.seco = L; // se acaba también la reserva: a frenar, para quedar en el 10 %
    if (e.seco >= L) { tope = 0; baja = FRENA_SECO; } else tope = Math.min(tope, lento);
  }
  if (e.pit === 2) e.vel = 0;
  else if (e.vel < tope) e.vel = Math.min(tope, e.vel + (e.turboT > 0 || e.resT > 0 || e.arranqueT > 0 || e.pit === 3 ? A.acel * 3 : A.acel));
  else e.vel = Math.max(tope, e.vel - baja);

  // Lateral
  if (!enCarrera && e.pit === 0) { e.lat = 0; e.x = hacia(e.x, Math.max(-560, Math.min(560, e.x)), 10); }
  else if (e.pit === 0) {
    // el volante pide una velocidad de lado; el agarre la alcanza poco a poco (menos en tierra); la curva empuja hacia afuera
    const responde = 0.35 + (0.65 * Math.min(1, e.vel / A.vmax));
    const meta = (e.vol / NIVELES) * A.giro * responde * (e.suelo === 2 ? 0.7 : 1);
    e.lat += (meta - e.lat) * (e.suelo === 2 ? A.agarre / 2 : A.agarre);
    const empuje = (curvaEn(M, e.dist) * e.vel) / EMPUJE_CURVA, paso = e.lat - empuje;
    e.x += paso;
    // barreras: llegar fuerte es choque; rozarla, raspón. El auto rebota hacia adentro.
    const der = barrera(M, e.dist, 1) - MEDIO_AUTO, izq = -(barrera(M, e.dist, -1) - MEDIO_AUTO);
    if (e.x > der || e.x < izq) {
      const lado = e.x > der ? 1 : -1;
      e.x = lado > 0 ? der - 30 : izq + 30;
      if (Math.abs(paso) >= 10 && e.inv === 0) choque(e, lado);
      else if (e.roceT === 0) raspon(e, lado);
      e.lat = -lado * Math.max(3, Math.abs(e.lat) * 0.4);
    }
  } else {
    e.lat = 0;
    const meta = e.pit === 3 && e.dist > e.pitSal - 1250 ? xCarril(2) : e.pit !== 3 && e.dist > e.pitCaja - ORILLARSE ? PIT_X : PIT_VIA;
    e.x = hacia(e.x, meta, PIT_LADO);
  }
  e.carril = e.x < -280 ? 0 : e.x > 280 ? 2 : 1;
  const antes = e.dist;
  e.dist += e.vel;
  // gasolina: la vuelta gasta por distancia, contada desde la línea de meta (lo que hay de tu lugar en la parrilla a la línea es gratis), y cada nitro su parte fija
  if (enCarrera && e.pit === 0) {
    if (e.gas > 0) {
      const gasta = (Math.min(e.vel, Math.max(0, e.dist)) * (1 - GAS_NITRO) * (e.ahorra ? 1 - AHORRO : 1)) / L + (e.turboT > 0 ? (GAS_NITRO * A.nitro[1]) / NITRO_PASOS : 0);
      e.gas = Math.max(0, e.gas - (gasta * 100) / CUADROS);
      if (e.gas <= 0) { e.seco = 0; e.turboT = 0; e.resT = 0; e.ultimo = 'seco'; }
    } else e.seco += e.vel;
  }

  // Pits: si ya gastaste un cuadro o el auto está dañado y cruzas el bordillo en la boca de pits. El arreglo es inmediato y la gasolina corre
  // hasta que tocas NITRO (o se llena). Con el tanque casi lleno y sin daño, el carril de pits es solo un desvío.
  if (e.repT > 0) e.repT -= 1;
  const P = pitsEn(M, e.dist), f = modL(e.dist, L), necesita = recibenEnPits(e);
  if (enCarrera && e.pit === 0 && pidePits(e) && !e.ultimo && M.pits.some((q) => cruzo(antes, e.dist, q[0] - AVISO_PITS, L))) e.ultimo = 'aviso_pits';
  if (enCarrera && e.pit === 0) {
    if (necesita && P && bocaPits(P, f) && e.x > PIT_CRUZA && e.vol >= -2) e.pitCruce += e.x > PIT_CRUZA + 170 ? 3 : 1; else e.pitCruce = Math.max(0, e.pitCruce - 2);
    if (e.pitCruce >= PIT_CONFIRMA) {
      const base = e.dist - f; e.pit = 1; e.pitCruce = 0; e.rebufo = 0; e.pts = 0; e.carga = 0; e.resT = 0; e.turboT = 0; e.freno = 0; e.pitCaja = base + P[1]; e.pitSal = base + P[2]; e.ultimo = 'pits';
      if (e.vidas < 3) { e.vidas = 3; e.repT = REPARO_PASOS; e.ultimo = 'reparado'; }
    }
  } else if (e.pit === 1 && e.dist >= e.pitCaja - 6) { e.pit = 2; e.vel = 0; e.pitT = 0; e.ultimo = 'caja'; }
  else if (e.pit === 2) {
    e.pitT += 1; e.gas = Math.min(100, e.gas + GAS_RITMO);
    if (e.pitT >= PARADA_MIN && (a === NITRO || e.gas >= 100 || !enCarrera)) { e.pit = 3; e.vel = 5; e.ultimo = 'listo'; }
  } else if (e.pit === 3 && e.dist >= e.pitSal - 200 && Math.abs(e.x - xCarril(2)) < 60) { e.pit = 0; e.vol = 0; e.inv = Math.max(e.inv, 40); }

  // Rivales, roces, choques, rebufo y rebases
  moverRivales(e, M);
  let guia = null, dGuia = REBUFO_LEJOS, delante = 0;
  if (e.rachaT > 0) { e.rachaT -= 1; if (e.rachaT === 0) e.racha = 0; }
  for (const q of e.rivales) {
    const dz = q.z - e.dist, lat = Math.abs(e.x - q.x), lado = q.x > e.x ? 1 : -1;
    const junto = dz < 60 && dz > -60, yaJunto = Math.abs(dz - (q.vel - e.vel)) < 60; // ¿ya estaban a la par el paso anterior?
    if (enCarrera && e.pit === 0 && q.pit === 0 && junto) {
      if (q.estado === 0 && !yaJunto && lat < 330) {
        if (Math.abs(e.vel - q.vel) >= CHOQUE_FUERTE && e.inv === 0 && e.carreraT > SALIENDO) { // alcance fuerte (con nitro, por ejemplo): choque de los dos
          q.estado = 2; q.t = 150; q.lado = -lado; q.vel = Math.floor((q.vel * 6) / 10); choque(e, lado);
        } else { // alcance suave: empujón, quedas detrás y frenas
          if (dz > 0) { e.dist = q.z - 61; e.vel = Math.min(e.vel, q.vel * 0.9); } else { q.z = e.dist - 61; q.vel = Math.min(q.vel, e.vel * 0.9); }
          if (e.roceT === 0) raspon(e, lado);
        }
      } else if (q.estado === 0 && lat < COSTADO) {
        if (A.embiste) { // monster: restriega, lo saca de la ruta, carga nitro y sigue igual de rápido
          if (q.roce === 0) { q.roce = 1; q.estado = 3; q.t = 95; q.lado = lado; q.nit = 0; e.embestidas += 1; e.roceT = 24; e.roceLado = lado; if (e.turboT === 0) e.turbo = Math.min(100, e.turbo + CARGA_EMBISTE * A.nitro[0]); e.ultimo = 'embestida'; }
        } else { // costado con costado: se empujan y saltan chispas
          e.x = q.x - lado * COSTADO; e.lat = -lado * 4;
          if (q.roce === 0) { q.roce = 1; raspon(e, lado, 93); }
        }
      } else if (q.estado === 2 && lat < 360 && e.inv === 0) choque(e, lado); // el auto chocado también estorba
    }
    if (dz < -200 || dz > 200) q.roce = 0; // al separarse se pueden volver a rozar
    if (dz > REBUFO_CERCA && dz < dGuia && lat < REBUFO_ANCHO && q.estado === 0 && q.pit === 0) { guia = q; dGuia = dz; }
    const va = q.z > e.dist ? 1 : 0; delante += va;
    if (enCarrera && q.delante && !va) { // rebase: carga nitro; más si fue al ras o en racha
      const ras = e.pit === 0 && q.pit === 0 && q.roce === 0 && lat < 660;
      e.adel += 1;
      if (q.pit === 0) { e.racha += 1; e.rachaT = RACHA_PASOS; }
      e.turbo = Math.min(100, e.turbo + (CARGA_REBASE + (ras ? CARGA_RAS : 0) + (e.racha > 1 ? CARGA_RACHA * Math.min(4, e.racha - 1) : 0)) * A.nitro[0]);
      if (!e.ultimo) e.ultimo = ras ? 'alras' : 'adelanto';
    }
    q.delante = va;
  }
  rebufo(e, A, enCarrera ? guia : null, dGuia);
  // en recta, con el volante quieto y el auto derecho, el nitro se carga solo, muy despacio
  e.recta = enCarrera && e.pit === 0 && e.suelo === 0 && e.vol === 0 && Math.abs(e.lat) < 1.5 && curvaEn(M, e.dist) === 0 && e.vel > A.vmax * 0.6 && e.turboT === 0 && e.turbo < 100 && e.gas > 0 ? 1 : 0;
  if (e.recta) e.turbo = Math.min(100, e.turbo + CARGA_RECTA * A.nitro[0]);
  if (e.arranqueT > 0) e.arranqueT -= 1;
  if (e.turboT > 0) e.turboT -= 1;
  if (e.resT > 0) e.resT -= 1;
  if (e.inv > 0) e.inv -= 1;
  if (e.roceT > 0) e.roceT -= 1;
  if (e.choqueT > 0) e.choqueT -= 1;

  if (enCarrera) {
    e.carreraT += 1; e.vueltaT += 1;
    e.pos = 1 + delante;
    e.puntos = e.gral[JUGADOR] + puntosDe(e, e.pos);
    const vuelta = Math.min(M.vueltas, Math.floor(Math.max(0, e.dist) / L) + 1);
    if (vuelta > e.vuelta || e.dist >= M.vueltas * L) { if (!e.mejorV || e.vueltaT < e.mejorV) e.mejorV = e.vueltaT; e.vueltaT = 0; }
    if (vuelta > e.vuelta) { e.vuelta = vuelta; if (!e.ultimo) e.ultimo = vuelta === M.vueltas ? 'ultima' : 'vuelta'; }
    if (e.dist >= M.vueltas * L) llegar(e, 'meta');
    else if (e.vidas <= 0) llegar(e, 'vidas');
    else if (e.gas <= 0 && e.vel <= 0.01 && e.pit === 0 && e.seco >= L) llegar(e, 'gasolina');
    else if (e.carreraT >= CARRERA_PASOS) llegar(e, 'tiempo');
  }
}

// Rebufo: carga puntos detrás de otro auto y los suelta al hacerte a un lado para rebasarlo. Mientras cargas, o frenas para seguir pegado atrás, la vuelta gasta menos (e.ahorra).
function rebufo(e, A, guia, d) {
  const va = e.pit === 0 && e.suelo === 0 && e.choqueT === 0; e.ahorra = guia && va && (e.sigue || (e.resT === 0 && e.pts < A.rebufo)) ? 1 : 0;
  if (guia && va) {
    e.rebufo = Math.min(50, e.rebufo + 1); e.presa = guia.k; e.sinPresa = 0; if (e.turboT === 0) e.turbo = Math.min(100, e.turbo + 0.1 * A.nitro[0]);
    if (e.resT === 0 && e.pts < A.rebufo) { e.carga += d < 430 ? PUNTO_CERCA : PUNTO_LEJOS; if (e.carga >= 1) { e.pts += 1; e.carga = 0; if (!e.ultimo) e.ultimo = 'punto'; } }
    return;
  }
  e.rebufo = Math.max(0, e.rebufo - 2); e.sinPresa += 1;
  const q = e.presa >= 0 ? e.rivales.find((o) => o.k === e.presa) : null;
  if (q && e.pts > 0 && va && q.pit === 0 && q.estado === 0) {
    const dz = q.z - e.dist, lat = Math.abs(q.x - e.x);
    if (dz > -80 && dz < 700 && lat >= 320 && lat < 1300) { // ¡resorte!
      e.resN = e.pts; e.resT = RESORTE_PASOS[e.pts]; e.vel += 1.2 * e.pts; if (e.turboT === 0) e.turbo = Math.min(100, e.turbo + CARGA_RESORTE * e.pts * A.nitro[0]); e.pts = 0; e.carga = 0; e.presa = -1; e.rebufos += 1; e.ultimo = 'resorte'; return;
    }
  }
  if (e.sinPresa > GUARDA_PASOS) { e.carga = 0; if (e.pts > 0 && e.sinPresa % 60 === 0) e.pts -= 1; } else if (e.sinPresa > 20) e.carga = Math.max(0, e.carga - 0.02);
}
