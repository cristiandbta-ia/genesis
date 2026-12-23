// Ruta Neón · reglas. Menú, campeonato de 3 carreras (o carrera rápida), tablas de posiciones y celebración.
// Cada carrera: 30 autos y 5 vueltas. Parrilla de 15 filas de 2 que sale de a dos durante la cuenta, tú al final;
// los rivales nunca van tres a la par. Volante, nitro, rebufo, roces, choques, tierra, barreras, gasolina y pits.
// Gasolina: un tanque alcanza para 4.2 vueltas (el nitro gasta más): llegas bien a la penúltima, pero las 5 no. Una sola parada basta; los rivales también paran.
// Los menús son parte de la partida: elegir y confirmar se guarda como acciones, así la repetición sale idéntica.
// Reglas de Genesis: todo el azar sale de azar(semilla); solo sumas, restas, multiplicaciones, divisiones y Math.floor/ceil/min/max/abs;
// una acción como máximo por paso; 0 es «no hizo nada».
// Acciones: 102…118 = posición del volante (110 al centro, 102 todo a la izquierda, 118 todo a la derecha), como la manda la palanca;
// -1 y 1 = volante casi a tope (botones, teclas y mitades de la pantalla; al soltar mandan 110); 2 = nitro, y en los menús, elegir;
// 120…131 = tocar la opción 0…11 de un menú; 138 = seguir; 139 = volver.
// Conducir: el volante da velocidad de lado con inercia; las curvas empujan hacia afuera. Afuera del asfalto hay bordillo
// (frena un poco), tierra (frena mucho) y una barrera: llegar fuerte es choque, rozarla es raspón.
import { azar } from '../motor.js';
import { MAPAS, AUTOS, COLORES, CAMPEONATO, PILOTOS, curvaEn, largoMapa, barrera, formaPits, pitsEn, PIT_IN } from './datos.js';

export const VOLANTE = 110, NIVELES = 8, TOCA = 120, SEGUIR = 138, ATRAS = 139;
export const ID = 'ruta-neon', ACCIONES = [-1, 1, 2];
for (let k = -NIVELES; k <= NIVELES; k += 1) ACCIONES.push(VOLANTE + k);
for (let k = 0; k < 12; k += 1) ACCIONES.push(TOCA + k);
ACCIONES.push(SEGUIR, ATRAS);
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 60 * 10; // vertical; tope de 10 min (un campeonato dura unos 5)

// Tiempos de cada pantalla (en pasos). Las que esperan un toque siguen solas si no llega.
export const MENU_QUIETO = 60 * 25, MENU_TOTAL = 60 * 90; // sin tocar nada, el menú elige solo; todo el menú, 90 s como máximo
export const PREVIA_PASOS = 60 * 5, CUENTA_PASOS = 60 * 3, CARRERA_PASOS = 60 * 110, LLEGADA_PASOS = 60 * 4;
export const TABLA_PASOS = 60 * 15, FIESTA_PASOS = 60 * 16, CIERRE_PASOS = 60 * 12;
export const ESPERA_TOQUE = { menu: 12, ayuda: 12, pista: 12, auto: 12, previa: 45, llegada: 100, resultado: 50, general: 110, fiesta: 300, cierre: 90 }; // antes de esto no se puede saltar

export const RIVALES = PILOTOS.length, JUGADOR = RIVALES; // 30 autos en la carrera; tu número en las tablas es el 29
// puntos por posición: 1.º … 30.º
export const TABLA = [100, 85, 72, 62, 54, 48, 43, 39, 35, 32, 29, 26, 24, 22, 20, 18, 16, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
export const TANQUE_VUELTAS = 4.2, NITRO_GASTA = 1.5, CARGA_REBASE = 18, CARGA_RAS = 8, CARGA_RACHA = 4; // el nitro se llena rebasando
export const xCarril = (c) => (c - 1) * 560; // carriles de los rivales; la ruta va de -1000 a 1000
export const PIT_VIA = 1410, PIT_X = 1860; // carril de pits: por donde se circula y donde están los cajones (pegados a los talleres)
const CAJONES = [-440, -220, 220, 440], ORILLARSE = 420; // cajones de los rivales (el tuyo es el de en medio) y desde dónde se orillan al suyo
export const NITRO_PASOS = 150; // nitro 2.5 s
// Rebufo: ir pegado detrás de otro auto da más velocidad y carga nitro (sirve para tomar impulso y rebasar).
export const REBUFO_CERCA = 110, REBUFO_LEJOS = 1000, REBUFO_ANCHO = 250, REBUFO_LLENO = 50, REBUFO_EMPUJE = 0.09;
export const RACHA_PASOS = 150; // rebases seguidos: cada uno antes de 2.5 s del anterior suma a la racha
// Parada en pits: 0.8 s fijos, más lo que tarde en llenar el tanque. El arreglo es inmediato al tocar pits.
export const PARADA_BASE = 50, PARADA_GAS = 1, GAS_PARA_PITS = 70, GAS_BAJA = 35;
export const PIT_TOCA = 800, PIT_ANTES = 600, REPARO_PASOS = 50; // se entra al tocar la orilla derecha de la ruta; la boca se abre 600 antes de la entrada
// Entrar a pits: si necesitas gasolina o arreglo y tocas la orilla derecha (x > PIT_TOCA) en cualquier punto de la boca, entras.
// Quien va derecho por el carril derecho (x = 560) no se mete sin querer.
export const AVISO_PITS = 7000; // a esta distancia de la entrada aparece el aviso de pits (unos 4 s)
export const MEDIO_AUTO = 215; // medio ancho del auto: la barrera se toca con el costado
export const COSTADO = 440; // dos autos a la par se rozan a menos de esto (cada uno mide 480 con espejos)
const INVULNERABLE = 90, ARRANQUE = 110, TECLA = 6, EMPUJE_CURVA = 140, CHOQUE_FUERTE = 11;
// en los primeros ARRANQUE pasos (1.8 s) alcanzar a alguien es solo un empujón: todos van saliendo. Botones y teclas giran 6 de 8; la curva empuja vel × curva / 140; alcanzar a otro con 11 o más de diferencia es choque, con menos es empujón
const hacia = (x, meta, paso) => x + Math.max(-paso, Math.min(paso, meta - x));
const cruzo = (antes, ahora, punto, L) => Math.floor((antes - punto) / L) < Math.floor((ahora - punto) / L);
const esVolante = (a) => a >= VOLANTE - NIVELES && a <= VOLANTE + NIVELES;
const signo = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
const modL = (d, L) => ((d % L) + L) % L;

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, puntos: 0, fin: false, ultimo: null, fase: 'menu', faseT: 0, menuT: 0, quieto: 0, foco: 0,
    modo: 0, ronda: 0, mapa: 0, auto: 1, color: 1, // modo 0 = campeonato, 1 = carrera rápida
    cuentaT: 0, carreraT: 0, vol: 0, lat: 0, suelo: 0, carril: 1, x: 0, vel: 0, dist: -700, vidas: 3, gas: 100, turbo: 0, turboT: 0, inv: 0,
    adel: 0, racha: 0, rachaT: 0, rebufo: 0, largada: 0, rivales: [], pitTotal: 0, repT: 0, pos: RIVALES + 1, posFinal: 0, motivo: null, vuelta: 1,
    pit: 0, pitT: 0, pitCaja: 0, pitSal: 0, roceT: 0, roceLado: 0, choqueT: 0, choqueLado: 0,
    orden: [], gral: new Array(RIVALES + 1).fill(0), ordenG: [], ordenAntes: [], lugares: [], rebases: 0, campeon: false };
}

// ---------- menús y pantallas entre carreras
function ir(e, fase) {
  e.fase = fase; e.faseT = 0; e.quieto = 0; e.vol = 0;
  if (fase === 'menu') e.foco = e.modo;
  if (fase === 'pista') e.foco = e.mapa;
  if (fase === 'auto') e.foco = e.auto;
}

// Volante: la palanca manda su posición; botones y teclas, casi a tope.
function leerVolante(e, a) {
  if (esVolante(a)) e.vol = a - VOLANTE;
  else if (a === -1) e.vol = -TECLA;
  else if (a === 1) e.vol = TECLA;
}

function empezarCarrera(e) { // deja la parrilla lista y muestra la presentación de la carrera
  if (e.modo === 0) e.mapa = CAMPEONATO[e.ronda];
  Object.assign(e, { carreraT: 0, vol: 0, lat: 0, suelo: 0, vel: 0, vidas: 3, gas: 100, turbo: 0, turboT: 0, inv: 0, adel: 0, racha: 0, rachaT: 0, rebufo: 0, largada: 0,
    pitTotal: 0, repT: 0, pos: RIVALES + 1, posFinal: 0, motivo: null, vuelta: 1, pit: 0, pitT: 0, roceT: 0, choqueT: 0 });
  parrilla(e); ir(e, 'previa');
}

function menus(e, a) {
  const antes = e.vol; leerVolante(e, a);
  const listo = e.faseT > ESPERA_TOQUE[e.fase];
  // mueve la opción al empujar la palanca más de la mitad (o con botones y teclas)
  const empuje = Math.abs(e.vol) >= 4 && (Math.abs(antes) < 4 || signo(antes) !== signo(e.vol)) ? signo(e.vol) : 0;
  if (a === -1 || a === 1 || a === VOLANTE) e.vol = 0;
  e.menuT += 1; e.quieto = a ? 0 : e.quieto + 1;
  const solo = e.quieto >= MENU_QUIETO || (e.menuT >= MENU_TOTAL && e.faseT > 60);
  const toca = a >= TOCA && a < TOCA + 12 && listo ? a - TOCA : -1;
  let elige = (a === 2 && listo) || solo;
  if (e.fase === 'menu') {
    if (empuje) { e.foco = (e.foco + empuje + 3) % 3; e.ultimo = 'cambio'; }
    if (toca >= 0 && toca < 3) { e.foco = toca; elige = true; }
    if (!elige) return;
    if (solo && e.foco === 2) e.foco = 0;
    if (e.foco === 2) { ir(e, 'ayuda'); e.ultimo = 'elegir'; return; }
    e.modo = e.foco; ir(e, e.modo === 0 ? 'auto' : 'pista'); e.ultimo = 'elegir';
  } else if (e.fase === 'ayuda') {
    if (elige || toca >= 0 || (listo && (a === ATRAS || a === SEGUIR))) { ir(e, 'menu'); e.ultimo = 'atras'; }
  } else if (e.fase === 'pista') {
    if (empuje) { e.foco = (e.foco + empuje + MAPAS.length) % MAPAS.length; e.ultimo = 'cambio'; }
    if (toca >= 0 && toca < MAPAS.length) { e.foco = toca; elige = true; }
    if (a === ATRAS && listo) { ir(e, 'menu'); e.ultimo = 'atras'; return; }
    if (elige) { e.mapa = e.foco; ir(e, 'auto'); e.ultimo = 'elegir'; }
  } else { // garaje: 0-2 autos, 3-8 pinturas, 9 ¡listo!
    if (empuje) { e.foco = (e.foco + empuje + AUTOS.length) % AUTOS.length; e.auto = e.foco; e.color = AUTOS[e.auto].color; e.ultimo = 'cambio'; }
    if (toca >= 0 && toca < AUTOS.length && toca !== e.auto) { e.auto = toca; e.foco = toca; e.color = AUTOS[toca].color; e.ultimo = 'cambio'; }
    if (toca >= 3 && toca < 3 + COLORES) { e.color = toca - 3; e.ultimo = 'pintura'; }
    if (a === ATRAS && listo) { ir(e, e.modo === 0 ? 'menu' : 'pista'); e.ultimo = 'atras'; return; }
    if (elige || toca === 9) { e.ronda = 0; empezarCarrera(e); e.ultimo = 'elegir'; }
  }
}

// Pantallas que se saltan con un toque: presentación, tablas, celebración y cierre.
function seguir(e, a, tope) {
  const toque = a === 2 || a === SEGUIR || (a >= TOCA && a < TOCA + 12);
  return e.faseT >= tope || (toque && e.faseT > ESPERA_TOQUE[e.fase]);
}

// Parrilla: 15 filas de 2, en escalón, detrás de la meta. Tú sales último, a la derecha de la última fila.
// Salen de a dos: la primera fila arranca al empezar la cuenta y cada fila 0.2 s después; tú y tu vecino, con el «¡YA!».
// Así el pelotón se estira y el carril del centro queda libre para rebasar. Los más rápidos salen adelante; cada carrera el azar los mueve.
// Cada rival para en pits en la vuelta 2, 3 o 4.
export const FILAS = 15, ENTRE_FILAS = 300, ESCALON = 120, SALE_CADA = 12;
export const RITMO_ATRAS = 0.75, RITMO_ADELANTE = 1.0, SORPRESA = 0.7; // velocidad de los rivales, de la última fila a la primera; cuánto mueve el azar a cada piloto
function parrilla(e) {
  const A = AUTOS[e.auto], ultima = FILAS - 1, orden = PILOTOS.map((p, k) => ({ k, n: p.nivel + (e.r() - 0.5) * SORPRESA })).sort((a, b) => b.n - a.n || a.k - b.k);
  e.rivales = [];
  let i = 0;
  for (let fila = 0; fila < FILAS; fila += 1) for (const c of [0, 2]) {
    if (fila === ultima && c === 2) continue; // tu lugar
    const ritmo = RITMO_ATRAS + ((RITMO_ADELANTE - RITMO_ATRAS) * (ultima - fila)) / ultima + e.r() * 0.03;
    e.rivales.push({ k: orden[i].k, z: -300 - fila * ENTRE_FILAS - (c === 2 ? ESCALON : 0), c, x: xCarril(c), vel: 0, v: A.vmax * ritmo, estado: 0, t: 0, roce: 0, lado: 0, delante: 1, nit: 0,
      espera: fila === ultima ? CUENTA_PASOS : SALE_CADA * (fila + 1), plan: 2 + Math.floor(e.r() * 3), pit: 0, pitT: 0, caja: 0, sal: 0 });
    i += 1;
  }
  e.dist = -300 - ultima * ENTRE_FILAS - ESCALON; e.x = xCarril(2);
}

function choque(e, lado) {
  e.vel = Math.floor(e.vel / 3); e.vidas -= 1; e.inv = INVULNERABLE; e.choqueT = 40; e.choqueLado = lado; e.racha = 0; e.ultimo = 'choque';
}
function raspon(e, lado, frena = 85) { // rozar de costado a otro auto frena poco; la barrera o alcanzar a alguien, más
  e.vel = (e.vel * frena) / 100; e.roceT = 24; e.roceLado = lado; if (e.ultimo !== 'choque') e.ultimo = 'roce';
}

// Rivales: aceleran a su ritmo; si alguien más lento les estorba en su carril, cambian a uno libre o frenan detrás.
// Nunca se ponen tres a la par: no cambian a un carril si eso tapa los tres; siempre queda uno para rebasar.
// Los que van libres a veces usan nitro. El que choca se va a la orilla, echa humo un rato y vuelve a correr.
const tapa = [0, 0, 0], ocupa = [0, 0, 0];
function moverRivales(e, M) {
  const A = AUTOS[e.auto], L = largoMapa(M), R = e.rivales, n = R.length;
  for (let i = 0; i < n; i += 1) {
    const q = R[i];
    if (q.espera > 0) { q.espera -= 1; continue; } // en la parrilla, esperando su turno
    // pits de los rivales: entran en su vuelta, se detienen en su caja (cada uno un poco corrido) y salen
    if (q.pit === 0 && q.estado === 0) {
      const P = pitsEn(M, q.z);
      if (P && Math.floor(Math.max(0, q.z) / L) + 1 === q.plan && cruzo(q.z - q.vel, q.z, P[0], L)) {
        const base = q.z - modL(q.z, L); q.pit = 1; q.nit = 0; q.caja = base + P[1] + CAJONES[q.k % 4]; q.sal = base + P[2];
      }
    }
    if (q.pit) {
      if (q.pit === 1) { q.vel = Math.min(q.vel + 0.4, Math.floor((A.vmax * 45) / 100), Math.max(0, (q.caja - q.z) / 14) + 1); if (q.z >= q.caja - 4) { q.pit = 2; q.pitT = 90 + Math.floor(e.r() * 60); q.vel = 0; } }
      else if (q.pit === 2) { q.vel = 0; q.pitT -= 1; if (q.pitT <= 0) q.pit = 3; }
      else { q.vel = Math.min(q.vel + A.acel, Math.floor((A.vmax * 6) / 10)); if (q.z >= q.sal) { q.pit = 0; q.c = 2; } }
      q.x = hacia(q.x, q.pit === 3 && q.z > q.sal - 1400 ? xCarril(2) : q.pit !== 3 && q.z > q.caja - ORILLARSE ? PIT_X : PIT_VIA, 14);
      q.z += q.vel;
      continue;
    }
    if (q.estado === 2) {
      q.t -= 1; q.vel = Math.max(5, q.vel - 0.4);
      q.x = hacia(q.x, q.lado * Math.min(1300, barrera(M, q.z, q.lado) - 300), 14);
      if (q.t <= 0) { q.estado = 0; q.c = q.lado > 0 ? 2 : 0; }
      q.z += q.vel;
      continue;
    }
    // mira a los demás una sola vez: quién le estorba, qué carriles están tapados y si van tres a la par
    let estorbo = 1e9, velEstorbo = 0, pares = 0, carrilA = 9, distintos = 0, atras = 1, velPar = 1e9;
    tapa[0] = 0; tapa[1] = 0; tapa[2] = 0; ocupa[0] = 0; ocupa[1] = 0; ocupa[2] = 0;
    for (let j = -1; j < n; j += 1) {
      const yo = j < 0, o = yo ? e : R[j];
      if (j === i || o.pit !== 0) continue;
      const dz = (yo ? e.dist : o.z) - q.z; if (dz > 900 || dz < -700) continue;
      for (let c = 0; c < 3; c += 1) if (Math.abs(o.x - xCarril(c)) < 420) {
        if (dz < 700) ocupa[c] = 1;
        if (dz > -350) tapa[c] = 1;
        if (c === q.c && dz > 0 && dz < estorbo && o.vel < q.vel + 2) { estorbo = dz; velEstorbo = o.vel; }
      }
      if (!yo && dz > -520 && dz < 520 && Math.abs(o.x - q.x) > 300) {
        const co = Math.floor(o.x / 560 + 0.5); pares += 1; if (carrilA === 9) carrilA = co; else if (co !== carrilA) distintos = 1;
        if (dz < 0) atras = 0;
        velPar = Math.min(velPar, o.vel);
      }
    }
    const libre = (c) => !tapa[c] && !((c === 0 || ocupa[0]) && (c === 1 || ocupa[1]) && (c === 2 || ocupa[2]));
    const onda = modL(e.carreraT + q.k * 97, 600) / 600, ritmo = 1 + 0.018 * (4 * Math.abs(onda - 0.5) - 1); // cada quien aprieta y afloja un poco
    let tope = q.v * ritmo * (q.nit > 0 ? 1.16 : 1);
    if (q.nit > 0) q.nit -= 1;
    if (estorbo < 900) {
      let nuevo = -1;
      if (q.c === 1) { if (libre(0)) nuevo = 0; else if (libre(2)) nuevo = 2; } else if (libre(1)) nuevo = 1;
      if (nuevo >= 0) q.c = nuevo; else { tope = Math.min(tope, velEstorbo); q.nit = 0; }
    } else {
      const s = e.r();
      if (s < 0.002) { const c = q.c === 1 ? (s < 0.001 ? 0 : 2) : 1; if (libre(c)) q.c = c; }
      else if (s < 0.0028 && q.nit === 0 && q.z > 0) q.nit = 80;
      else if (s > 0.999988 && q.z > 0 && Math.abs(q.z - e.dist) > 1500) { q.estado = 2; q.t = 170; q.lado = q.x > 0 ? 1 : -1; } // muy de vez en cuando alguien se despista
    }
    if (pares >= 2 && distintos && atras) tope = Math.min(tope, velPar - 2); // si igual quedaron tres a la par, el de más atrás afloja y abre el hueco
    q.vel = q.vel < tope ? Math.min(tope, q.vel + A.acel * (q.nit > 0 ? 1.6 : 0.8)) : Math.max(tope, q.vel - 1);
    q.x = hacia(q.x, xCarril(q.c), 16);
    q.z += q.vel;
  }
}

// Fin de la carrera: llegaste, se acabó el tiempo (cuenta el lugar en que ibas) o abandonaste por quedarte sin vidas
// o sin gasolina (último lugar: nadie gana sin cargar gasolina). La posición queda fija y los autos siguen solos.
// Con el orden de llegada se reparten los puntos de los 30 y se ordena la tabla general.
function llegar(e, motivo) {
  ir(e, 'llegada'); e.motivo = motivo; e.posFinal = motivo === 'vidas' || motivo === 'gasolina' ? RIVALES + 1 : e.pos; e.turboT = 0;
  const orden = [...e.rivales].sort((a, b) => b.z - a.z || a.k - b.k).map((q) => q.k);
  orden.splice(e.posFinal - 1, 0, JUGADOR);
  e.orden = orden; e.ordenAntes = e.ordenG; e.lugares = [...e.lugares, e.posFinal]; e.rebases += e.adel;
  orden.forEach((k, i) => { e.gral[k] += TABLA[i]; });
  e.ordenG = [...orden].sort((a, b) => e.gral[b] - e.gral[a] || orden.indexOf(a) - orden.indexOf(b)); // empate: va antes quien llegó mejor en la última
  e.puntos = e.gral[JUGADOR]; e.ultimo = motivo === 'meta' ? 'meta' : 'fin_carrera';
}

function terminar(e) { e.fin = true; e.ultimo = 'fin'; }

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null; e.faseT += 1;
  const f = e.fase;
  if (f === 'menu' || f === 'ayuda' || f === 'pista' || f === 'auto') menus(e, a);
  else if (f === 'previa') { if (seguir(e, a, PREVIA_PASOS)) { ir(e, 'cuenta'); e.cuentaT = CUENTA_PASOS; e.ultimo = 'cuenta'; } }
  else if (f === 'cuenta') {
    leerVolante(e, a); e.cuentaT -= 1;
    if (a === 2 && !e.largada) e.largada = e.cuentaT <= 14 ? 1 : 2; // salida perfecta: tocar NITRO justo antes del «¡YA!»
    if (e.cuentaT <= 0) { const v = e.vol; ir(e, 'carrera'); e.vol = v; correr(e, 0); if (e.ultimo !== 'largada') e.ultimo = 'salida'; }
    else { if (e.cuentaT % 60 === 0) e.ultimo = 'cuenta'; moverRivales(e, MAPAS[e.mapa]); } // las filas de adelante ya van saliendo
  } else if (f === 'carrera') correr(e, a);
  else if (f === 'llegada') { correr(e, 0); if (seguir(e, a, LLEGADA_PASOS)) { ir(e, 'resultado'); e.ultimo = 'tabla'; } }
  else if (f === 'resultado') {
    if (seguir(e, a, TABLA_PASOS)) {
      if (e.modo === 0) { ir(e, 'general'); e.ultimo = 'general'; }
      else if (e.posFinal === 1) { ir(e, 'fiesta'); e.campeon = true; e.ultimo = 'campeon'; }
      else terminar(e);
    }
  } else if (f === 'general') {
    if (seguir(e, a, TABLA_PASOS)) {
      if (e.ronda < CAMPEONATO.length - 1) { e.ronda += 1; empezarCarrera(e); e.ultimo = 'elegir'; }
      else if (e.ordenG[0] === JUGADOR) { ir(e, 'fiesta'); e.campeon = true; e.ultimo = 'campeon'; }
      else { ir(e, 'cierre'); e.ultimo = 'cierre'; }
    }
  } else if (seguir(e, a, f === 'fiesta' ? FIESTA_PASOS : CIERRE_PASOS)) terminar(e);
  e.paso += 1;
  if (e.paso >= PASOS_MAX) terminar(e);
}

// Un paso de carrera (o de la llegada, cuando el auto ya va solo).
function correr(e, a) {
  const enCarrera = e.fase === 'carrera', A = AUTOS[e.auto], M = MAPAS[e.mapa], L = largoMapa(M);
  if (enCarrera) leerVolante(e, a); else e.vol = 0;
  if (enCarrera && e.carreraT < 16 && a === 2 && !e.largada) e.largada = 1;
  if (e.largada === 1 && enCarrera && e.carreraT < 17) { e.largada = 3; e.vel = Math.max(e.vel, A.vmax * 0.45); e.turbo = Math.min(100, e.turbo + 36); e.ultimo = 'largada'; }
  if (enCarrera && e.pit === 0 && a === 2 && e.turbo >= 100 && e.turboT === 0 && e.gas > 0) { e.turboT = NITRO_PASOS; e.turbo = 0; e.ultimo = 'turbo'; }

  // Suelo bajo el auto: 0 asfalto (también el carril de pits), 1 bordillo, 2 tierra.
  const ax = Math.abs(e.x), enCarrilPits = e.x > PIT_IN && formaPits(M, e.dist) > 0.3;
  e.suelo = enCarrilPits || ax <= 1000 ? 0 : ax <= 1120 ? 1 : 2;

  // Velocidad: tope del auto; más con nitro o rebufo; menos con daño, en bordillo o tierra, o en pits; en la llegada, a paseo.
  let tope = e.turboT > 0 ? Math.floor((A.vmax * 3) / 2) : A.vmax;
  if (e.vidas < 3) tope = Math.floor((tope * (e.vidas === 2 ? 9 : 8)) / 10);
  if (e.rebufo > 15) tope += (A.vmax * REBUFO_EMPUJE * e.rebufo) / REBUFO_LLENO;
  if (e.pit === 0 && e.suelo === 1) tope = Math.floor((tope * 85) / 100);
  if (e.pit === 0 && e.suelo === 2) tope = Math.floor(tope / 2);
  if (e.pit === 0 && enCarrilPits) tope = Math.min(tope, Math.floor((A.vmax * 45) / 100)); // limitador del carril de pits
  if (e.pit === 1) tope = Math.min(Math.floor((A.vmax * 45) / 100), Math.floor((e.pitCaja - e.dist) / 14) + 2);
  if (e.pit === 3) tope = Math.floor((A.vmax * 6) / 10);
  if (!enCarrera) tope = e.motivo === 'vidas' || e.motivo === 'gasolina' ? 0 : Math.floor((A.vmax * 6) / 10);
  if (e.gas <= 0 && e.pit === 0) tope = 0; // sin gasolina el auto se va deteniendo
  if (e.pit === 2) e.vel = 0;
  else if (e.vel < tope) e.vel = Math.min(tope, e.vel + (e.turboT > 0 ? A.acel * 3 : A.acel));
  else e.vel = Math.max(tope, e.vel - (e.suelo === 2 ? 1.2 : e.gas <= 0 ? 0.35 : 0.8));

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
    const meta = e.pit === 3 && e.dist > e.pitSal - 1400 ? xCarril(2) : e.pit !== 3 && e.dist > e.pitCaja - ORILLARSE ? PIT_X : PIT_VIA;
    e.x = hacia(e.x, meta, 14);
  }
  e.carril = e.x < -280 ? 0 : e.x > 280 ? 2 : 1;
  const antes = e.dist;
  e.dist += e.vel;
  // gasolina: se gasta con la distancia (el nitro gasta más); el tanque lleno alcanza para TANQUE_VUELTAS vueltas
  if (enCarrera && e.pit === 0) e.gas = Math.max(0, e.gas - (e.vel * (e.turboT > 0 ? NITRO_GASTA : 1) * 100) / (TANQUE_VUELTAS * L));

  // Pits: si falta gasolina o el auto está dañado, al tocar la orilla derecha en la boca de pits. El arreglo es inmediato;
  // luego se detiene, llena el tanque y sale. Con el tanque casi lleno y sin daño, el carril de pits es solo un desvío lento.
  if (e.repT > 0) e.repT -= 1;
  const P = pitsEn(M, e.dist), f = modL(e.dist, L), necesita = e.vidas < 3 || e.gas < GAS_PARA_PITS;
  if (enCarrera && e.pit === 0 && necesita && !e.ultimo && M.pits.some((q) => cruzo(antes, e.dist, q[0] - AVISO_PITS, L))) e.ultimo = 'aviso_pits';
  if (enCarrera && e.pit === 0 && necesita && P && f > P[0] - PIT_ANTES && f < P[1] - 900 && (e.x > PIT_TOCA || (e.x > 380 && e.vol > 0 && f > P[0]) || e.x > PIT_IN - 60)) {
    const base = e.dist - f; e.pit = 1; e.rebufo = 0; e.pitCaja = base + P[1]; e.pitSal = base + P[2]; e.ultimo = 'pits';
    if (e.vidas < 3) { e.vidas = 3; e.repT = REPARO_PASOS; e.ultimo = 'reparado'; } // el arreglo es inmediato
  } else if (e.pit === 1 && e.dist >= e.pitCaja - 4) {
    e.pit = 2; e.vel = 0; e.pitTotal = PARADA_BASE + Math.ceil((100 - e.gas) * PARADA_GAS); e.pitT = e.pitTotal;
  } else if (e.pit === 2) {
    e.pitT -= 1; e.gas = Math.min(100, e.gas + 100 / Math.max(1, e.pitTotal - 10)); // el tanque se llena durante la parada
    if (e.pitT <= 0) { e.pit = 3; e.gas = 100; e.vidas = 3; e.ultimo = 'listo'; }
  } else if (e.pit === 3 && e.dist >= e.pitSal && Math.abs(e.x - xCarril(2)) < 40) { e.pit = 0; e.vol = 0; }

  // Rivales, roces, choques, rebufo y rebases
  moverRivales(e, M);
  let detras = false, delante = 0;
  if (e.rachaT > 0) { e.rachaT -= 1; if (e.rachaT === 0) e.racha = 0; }
  for (const q of e.rivales) {
    const dz = q.z - e.dist, lat = Math.abs(e.x - q.x), lado = q.x > e.x ? 1 : -1;
    const junto = dz < 60 && dz > -60, yaJunto = Math.abs(dz - (q.vel - e.vel)) < 60; // ¿ya estaban a la par el paso anterior?
    if (enCarrera && e.pit === 0 && q.pit === 0 && junto) {
      if (q.estado === 0 && !yaJunto && lat < 330) {
        if (Math.abs(e.vel - q.vel) >= CHOQUE_FUERTE && e.inv === 0 && e.carreraT > ARRANQUE) { // alcance fuerte (con nitro, por ejemplo): choque de los dos
          q.estado = 2; q.t = 150; q.lado = -lado; q.vel = Math.floor((q.vel * 6) / 10); choque(e, lado);
        } else { // alcance suave: empujón, quedas detrás y frenas
          if (dz > 0) { e.dist = q.z - 61; e.vel = Math.min(e.vel, q.vel * 0.9); } else { q.z = e.dist - 61; q.vel = Math.min(q.vel, e.vel * 0.9); }
          if (e.roceT === 0) raspon(e, lado);
        }
      } else if (q.estado === 0 && lat < COSTADO) { // costado con costado: se empujan y saltan chispas
        e.x = q.x - lado * COSTADO; e.lat = -lado * 4;
        if (q.roce === 0) { q.roce = 1; raspon(e, lado, 93); }
      } else if (q.estado === 2 && lat < 360 && e.inv === 0) choque(e, lado); // el auto chocado también estorba
    }
    if (dz < -200 || dz > 200) q.roce = 0; // al separarse se pueden volver a rozar
    if (dz > REBUFO_CERCA && dz < REBUFO_LEJOS && lat < REBUFO_ANCHO && q.estado === 0 && q.pit === 0) detras = true;
    const va = q.z > e.dist ? 1 : 0; delante += va;
    if (enCarrera && q.delante && !va) { // rebase: carga nitro; más si fue al ras o en racha
      const ras = e.pit === 0 && q.pit === 0 && q.roce === 0 && lat < 660;
      e.adel += 1;
      if (q.pit === 0) { e.racha += 1; e.rachaT = RACHA_PASOS; }
      e.turbo = Math.min(100, e.turbo + CARGA_REBASE + (ras ? CARGA_RAS : 0) + (e.racha > 1 ? CARGA_RACHA * Math.min(4, e.racha - 1) : 0));
      if (!e.ultimo) e.ultimo = ras ? 'alras' : 'adelanto';
    }
    q.delante = va;
  }
  if (enCarrera && e.pit === 0 && detras && e.suelo === 0 && e.vel > A.vmax * 0.6) {
    e.rebufo = Math.min(REBUFO_LLENO, e.rebufo + 1); if (e.turboT === 0) e.turbo = Math.min(100, e.turbo + 0.1);
    if (e.rebufo === 16 && !e.ultimo) e.ultimo = 'rebufo';
  } else e.rebufo = Math.max(0, e.rebufo - 1);
  if (e.turboT > 0) e.turboT -= 1;
  if (e.inv > 0) e.inv -= 1;
  if (e.roceT > 0) e.roceT -= 1;
  if (e.choqueT > 0) e.choqueT -= 1;

  if (enCarrera) {
    e.carreraT += 1;
    e.pos = 1 + delante;
    e.puntos = e.gral[JUGADOR] + TABLA[e.pos - 1];
    const vuelta = Math.min(M.vueltas, Math.floor(Math.max(0, e.dist) / L) + 1);
    if (vuelta > e.vuelta) { e.vuelta = vuelta; if (!e.ultimo) e.ultimo = vuelta === M.vueltas ? 'ultima' : 'vuelta'; }
    if (e.dist >= M.vueltas * L) llegar(e, 'meta');
    else if (e.vidas <= 0) llegar(e, 'vidas');
    else if (e.gas <= 0 && e.vel <= 0.01 && e.pit === 0) llegar(e, 'gasolina');
    else if (e.carreraT >= CARRERA_PASOS) llegar(e, 'tiempo');
  }
}
