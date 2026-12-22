// Ruta Neón · reglas. Menú (carrera y auto), cuenta regresiva, carrera de 30 autos a 5 vueltas y llegada.
// Parrilla de 15 filas de 2: salen de a dos durante la cuenta, tú al final; los rivales nunca van tres a la par.
// Volante, nitro, roces, choques, tierra, barreras, gasolina y pits. Al final cuenta la posición y los puntos que vale.
// Gasolina: un tanque alcanza para 4.2 vueltas (el nitro gasta más): llegas bien a la penúltima, pero las 5 no. Una sola parada basta; los rivales también paran.
// El menú es parte de la partida: elegir y confirmar se guarda como acciones, así la repetición sale idéntica.
// Reglas de Genesis: todo el azar sale de azar(semilla); solo sumas, restas, multiplicaciones, divisiones y Math.floor/min/max/abs;
// una acción como máximo por paso; 0 es «no hizo nada».
// Acciones: 102…118 = posición del volante (110 al centro, 102 todo a la izquierda, 118 todo a la derecha), como la manda la palanca;
// -1 y 1 = volante casi a tope (botones, teclas y mitades de la pantalla; al soltar mandan 110); 2 = nitro.
// Conducir: el volante da velocidad de lado con inercia; las curvas empujan hacia afuera. Afuera del asfalto hay bordillo
// (frena un poco), tierra (frena mucho) y una barrera: llegar fuerte es choque, rozarla es raspón.
import { azar } from '../motor.js';
import { MAPAS, AUTOS, curvaEn, largoMapa, barrera, formaPits, pitsEn, PIT_IN } from './datos.js';

export const VOLANTE = 110, NIVELES = 8;
export const ID = 'ruta-neon', ACCIONES = [-1, 1, 2];
for (let k = -NIVELES; k <= NIVELES; k += 1) ACCIONES.push(VOLANTE + k);
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 90; // vertical, 90 s como máximo
// Menú: cada pantalla elige sola a los 5 s. Luego 3 s de cuenta, 72 s de carrera como máximo y 5 s de llegada (90 s en total).
export const MENU_PASOS = 60 * 5, CUENTA_PASOS = 60 * 3, CARRERA_PASOS = 60 * 72, LLEGADA_PASOS = 60 * 5;
export const RIVALES = 29; // 30 autos en la carrera
// puntos por posición: 1.º … 30.º
export const TABLA = [100, 85, 72, 62, 54, 48, 43, 39, 35, 32, 29, 26, 24, 22, 20, 18, 16, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
export const TANQUE_VUELTAS = 4.2, NITRO_GASTA = 1.5, CARGA_REBASE = 20; // el nitro se llena con 5 rebases
export const xCarril = (c) => (c - 1) * 560; // carriles de los rivales; la ruta va de -1000 a 1000
export const PIT_X = 1700; // centro del carril de pits, a la derecha de la ruta
export const NITRO_PASOS = 150; // nitro 2.5 s
// Parada en pits: 0.8 s fijos, más lo que tarde en llenar el tanque y en reparar cada golpe.
export const PARADA_BASE = 50, PARADA_GAS = 1, GAS_PARA_PITS = 70, GAS_BAJA = 35; // el arreglo es inmediato al tocar pits; la parada solo llena el tanque
export const PIT_TOCA = 800, PIT_ANTES = 600, REPARO_PASOS = 50; // se entra al tocar la orilla derecha de la ruta; la boca se abre 600 antes de la entrada
// Entrar a pits: si necesitas gasolina o arreglo y tocas la orilla derecha (x > PIT_TOCA) en cualquier punto de la boca, entras.
// Quien va derecho por el carril derecho (x = 560) no se mete sin querer.
export const AVISO_PITS = 7000; // a esta distancia de la entrada aparece el aviso de pits (unos 4 s)
export const MEDIO_AUTO = 215; // medio ancho del auto: la barrera se toca con el costado
const INVULNERABLE = 90, TECLA = 6, EMPUJE_CURVA = 140, CHOQUE_FUERTE = 11;
// botones y teclas giran 6 de 8; la curva empuja vel × curva / 140; alcanzar a otro con 11 o más de diferencia es choque, con menos es empujón
const hacia = (x, meta, paso) => x + Math.max(-paso, Math.min(paso, meta - x));
const cruzo = (antes, ahora, punto, L) => Math.floor((antes - punto) / L) < Math.floor((ahora - punto) / L);
const esVolante = (a) => a >= VOLANTE - NIVELES && a <= VOLANTE + NIVELES;
const signo = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
const modL = (d, L) => ((d % L) + L) % L;

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, puntos: 0, fin: false, ultimo: null, fase: 'mapa', menuT: 0, cuentaT: 0, carreraT: 0, llegadaT: 0, mapa: 0, auto: 0,
    vol: 0, lat: 0, suelo: 0, carril: 1, x: 0, vel: 0, dist: -700, vidas: 3, gas: 100, turbo: 0, turboT: 0, inv: 0, adel: 0, rivales: [], pitTotal: 0, repT: 0,
    pos: RIVALES + 1, posFinal: 0, motivo: null, vuelta: 1,
    pit: 0, pitT: 0, pitCaja: 0, pitSal: 0, roceT: 0, roceLado: 0, choqueT: 0, choqueLado: 0 };
}

// Volante: la palanca manda su posición; botones y teclas, casi a tope.
function leerVolante(e, a) {
  if (esVolante(a)) e.vol = a - VOLANTE;
  else if (a === -1) e.vol = -TECLA;
  else if (a === 1) e.vol = TECLA;
}

// Parrilla: 15 filas de 2, en escalón, detrás de la meta. Tú sales último, a la derecha de la última fila.
// Salen de a dos: la primera fila arranca al empezar la cuenta y cada fila 0.2 s después; tú y tu vecino, con el «¡YA!».
// Así el pelotón se estira y el carril del centro queda libre para rebasar. Cada rival para en pits en la vuelta 2 o 3.
export const FILAS = 15, ENTRE_FILAS = 300, ESCALON = 120, SALE_CADA = 12;
export const RITMO_ATRAS = 0.7, RITMO_ADELANTE = 0.98; // velocidad de los rivales: de la última fila a la primera
function parrilla(e) {
  const A = AUTOS[e.auto], ultima = FILAS - 1; let k = 0;
  for (let fila = 0; fila < FILAS; fila += 1) for (const c of [0, 2]) {
    if (fila === ultima && c === 2) continue; // tu lugar
    const ritmo = RITMO_ATRAS + ((RITMO_ADELANTE - RITMO_ATRAS) * (ultima - fila)) / ultima + e.r() * 0.03;
    e.rivales.push({ z: -300 - fila * ENTRE_FILAS - (c === 2 ? ESCALON : 0), c, x: xCarril(c), vel: 0, v: A.vmax * ritmo, estado: 0, t: 0, k, roce: 0, lado: 0, delante: true,
      espera: fila === ultima ? CUENTA_PASOS : SALE_CADA * (fila + 1), plan: 2 + Math.floor(e.r() * 2), pit: 0, pitT: 0, caja: 0, sal: 0 });
    k += 1;
  }
  e.dist = -300 - ultima * ENTRE_FILAS - ESCALON; e.x = xCarril(2);
}

// Menú y cuenta regresiva. Devuelve true mientras la carrera no ha empezado.
function antesDeCorrer(e, a) {
  if (e.fase === 'mapa' || e.fase === 'auto') {
    const clave = e.fase, n = clave === 'mapa' ? MAPAS.length : AUTOS.length, antes = e.vol;
    leerVolante(e, a);
    // cambia de opción al empujar la palanca más de la mitad (o con botones y teclas)
    const empuje = Math.abs(e.vol) >= 4 && (Math.abs(antes) < 4 || signo(antes) !== signo(e.vol)) ? signo(e.vol) : 0;
    if (empuje) { e[clave] = (e[clave] + empuje + n) % n; e.ultimo = 'cambio'; }
    e.menuT += 1; // el tiempo de cada pantalla no se reinicia: la partida nunca pasa de 90 s
    if (a === 2 || e.menuT >= MENU_PASOS) {
      e.menuT = 0; e.ultimo = 'elegir';
      if (clave === 'mapa') e.fase = 'auto';
      else { e.fase = 'cuenta'; e.cuentaT = CUENTA_PASOS; parrilla(e); }
    }
    return true;
  }
  if (e.fase === 'cuenta') {
    leerVolante(e, a);
    e.cuentaT -= 1;
    if (e.cuentaT <= 0) { e.fase = 'carrera'; e.ultimo = 'salida'; return false; }
    if (e.cuentaT % 60 === 0) e.ultimo = 'cuenta';
    moverRivales(e, MAPAS[e.mapa]); // las filas de adelante ya van saliendo
    return true;
  }
  return false;
}

function choque(e, lado) {
  e.vel = Math.floor(e.vel / 3); e.vidas -= 1; e.inv = INVULNERABLE; e.choqueT = 40; e.choqueLado = lado; e.ultimo = 'choque';
}
function raspon(e, lado) {
  e.vel = (e.vel * 85) / 100; e.roceT = 24; e.roceLado = lado; if (e.ultimo !== 'choque') e.ultimo = 'roce';
}

// Rivales: aceleran a su ritmo; si alguien más lento les estorba en su carril, cambian a uno libre o frenan detrás.
// Nunca se ponen tres a la par: no cambian a un carril si eso tapa los tres; siempre queda uno para rebasar.
// El que choca se va a la orilla, echa humo un rato y vuelve a correr.
function moverRivales(e, M) {
  const A = AUTOS[e.auto], L = largoMapa(M), todos = [...e.rivales.filter((q) => q.pit === 0), { z: e.dist, x: e.x, vel: e.vel, jugador: true }];
  const ocupa = (q, c) => todos.some((o) => o !== q && Math.abs(o.x - xCarril(c)) < 420 && Math.abs(o.z - q.z) < 700);
  const libre = (q, c) => !todos.some((o) => o !== q && Math.abs(o.x - xCarril(c)) < 420 && o.z - q.z > -350 && o.z - q.z < 900)
    && ![0, 1, 2].every((d) => d === c || ocupa(q, d));
  for (const q of e.rivales) {
    if (q.espera > 0) { q.espera -= 1; continue; } // en la parrilla, esperando su turno
    // pits de los rivales: entran en su vuelta, se detienen en su caja (cada uno un poco corrido) y salen
    const P = pitsEn(M, q.z);
    if (q.pit === 0 && q.estado === 0 && P && Math.floor(Math.max(0, q.z) / L) + 1 === q.plan && cruzo(q.z - q.vel, q.z, P[0], L)) {
      const base = q.z - modL(q.z, L); q.pit = 1; q.caja = base + P[1] + ((q.k % 5) - 2) * 220; q.sal = base + P[2];
    }
    if (q.pit) {
      if (q.pit === 1) { q.vel = Math.min(q.vel + 0.4, Math.floor((A.vmax * 45) / 100), Math.max(0, (q.caja - q.z) / 14) + 1); if (q.z >= q.caja - 4) { q.pit = 2; q.pitT = 90 + Math.floor(e.r() * 60); q.vel = 0; } }
      else if (q.pit === 2) { q.vel = 0; q.pitT -= 1; if (q.pitT <= 0) q.pit = 3; }
      else { q.vel = Math.min(q.vel + A.acel, Math.floor((A.vmax * 6) / 10)); if (q.z >= q.sal) { q.pit = 0; q.c = 2; } }
      q.x = hacia(q.x, q.pit === 3 && q.z > q.sal - 1400 ? xCarril(2) : PIT_X, 14);
      q.z += q.vel;
      continue;
    }
    if (q.estado === 2) {
      q.t -= 1; q.vel = Math.max(5, q.vel - 0.4);
      q.x = hacia(q.x, q.lado * Math.min(1300, barrera(M, q.z, q.lado) - 300), 14);
      if (q.t <= 0) { q.estado = 0; q.c = q.lado > 0 ? 2 : 0; }
    } else {
      let tope = q.v;
      const estorbo = todos.find((o) => o !== q && o.z - q.z > 0 && o.z - q.z < 900 && Math.abs(o.x - xCarril(q.c)) < 420 && o.vel < q.vel + 2);
      if (estorbo) {
        const opciones = q.c === 1 ? [0, 2] : [1];
        const nuevo = opciones.find((c) => libre(q, c));
        if (nuevo !== undefined) q.c = nuevo;
        else tope = Math.min(tope, estorbo.vel);
      } else if (e.r() < 0.002) { const c = q.c === 1 ? (e.r() < 0.5 ? 0 : 2) : 1; if (libre(q, c)) q.c = c; }
      // si igual quedaron tres a la par, el de más atrás afloja y abre el hueco
      const par = todos.filter((o) => o !== q && !o.jugador && Math.abs(o.z - q.z) < 520 && Math.abs(o.x - q.x) > 300);
      if (par.length >= 2 && new Set(par.map((o) => Math.round(o.x / 560))).size >= 2 && par.every((o) => o.z >= q.z)) tope = Math.min(tope, Math.min(...par.map((o) => o.vel)) - 2);
      q.vel = q.vel < tope ? Math.min(tope, q.vel + A.acel * 0.8) : Math.max(tope, q.vel - 1);
      q.x = hacia(q.x, xCarril(q.c), 16);
    }
    q.z += q.vel;
  }
}

// Fin de la carrera: llegaste, se acabó el tiempo (cuenta el lugar en que ibas) o abandonaste por quedarte sin vidas
// o sin gasolina (último lugar: nadie gana sin cargar gasolina). La posición queda fija y los autos siguen solos 5 s.
function llegar(e, motivo) {
  e.fase = 'llegada'; e.motivo = motivo; e.posFinal = motivo === 'vidas' || motivo === 'gasolina' ? RIVALES + 1 : e.pos; e.llegadaT = LLEGADA_PASOS; e.turboT = 0;
  e.puntos = TABLA[e.posFinal - 1]; e.ultimo = motivo === 'meta' ? 'meta' : 'fin_carrera';
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (antesDeCorrer(e, a)) { e.paso += 1; if (e.paso >= PASOS_MAX) { e.fin = true; e.ultimo = 'fin'; } return; }
  const salida = e.ultimo === 'salida', enCarrera = e.fase === 'carrera';
  const A = AUTOS[e.auto], M = MAPAS[e.mapa], L = largoMapa(M);
  if (enCarrera && !salida) leerVolante(e, a);
  if (!enCarrera) e.vol = 0; // en la llegada el auto va solo
  if (enCarrera && e.pit === 0 && a === 2 && e.turbo >= 100 && e.turboT === 0 && e.gas > 0) { e.turboT = NITRO_PASOS; e.turbo = 0; e.ultimo = 'turbo'; }

  // Suelo bajo el auto: 0 asfalto (también el carril de pits), 1 bordillo, 2 tierra.
  const ax = Math.abs(e.x), enCarrilPits = e.x > PIT_IN && formaPits(M, e.dist) > 0.3;
  e.suelo = enCarrilPits || ax <= 1000 ? 0 : ax <= 1120 ? 1 : 2;

  // Velocidad: tope del auto; más con nitro; menos con daño, en bordillo o tierra, o en pits; en la llegada, a paseo.
  let tope = e.turboT > 0 ? Math.floor((A.vmax * 3) / 2) : A.vmax;
  if (e.vidas < 3) tope = Math.floor((tope * (e.vidas === 2 ? 9 : 8)) / 10);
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
    const meta = e.pit === 3 && e.dist > e.pitSal - 1400 ? xCarril(2) : PIT_X;
    e.x = hacia(e.x, meta, 14);
  }
  e.carril = e.x < -280 ? 0 : e.x > 280 ? 2 : 1;
  const antes = e.dist;
  e.dist += e.vel;
  // gasolina: se gasta con la distancia (el nitro gasta más); el tanque lleno alcanza para TANQUE_VUELTAS vueltas
  if (enCarrera && e.pit === 0) e.gas = Math.max(0, e.gas - (e.vel * (e.turboT > 0 ? NITRO_GASTA : 1) * 100) / (TANQUE_VUELTAS * L));

  // Pits: si falta gasolina o el auto está dañado, al pasar la entrada pegado a la derecha o al meterte al carril de pits.
  // Se detiene, llena el tanque, repara los golpes y sale. Con el tanque casi lleno y sin daño, el carril de pits es solo un desvío lento.
  if (e.repT > 0) e.repT -= 1;
  const P = pitsEn(M, e.dist), f = modL(e.dist, L), necesita = e.vidas < 3 || e.gas < GAS_PARA_PITS;
  if (enCarrera && e.pit === 0 && necesita && M.pits.some((q) => cruzo(antes, e.dist, q[0] - AVISO_PITS, L)) && !e.ultimo) e.ultimo = 'aviso_pits';
  if (enCarrera && e.pit === 0 && necesita && P && f > P[0] - PIT_ANTES && f < P[1] - 900 && (e.x > PIT_TOCA || (e.x > 380 && e.vol > 0 && f > P[0]) || e.x > PIT_IN - 60)) {
    const base = e.dist - f; e.pit = 1; e.pitCaja = base + P[1]; e.pitSal = base + P[2]; e.ultimo = 'pits';
    if (e.vidas < 3) { e.vidas = 3; e.repT = REPARO_PASOS; e.ultimo = 'reparado'; } // el arreglo es inmediato
  } else if (e.pit === 1 && e.dist >= e.pitCaja - 4) {
    e.pit = 2; e.vel = 0; e.pitTotal = PARADA_BASE + Math.ceil((100 - e.gas) * PARADA_GAS); e.pitT = e.pitTotal;
  } else if (e.pit === 2) {
    e.pitT -= 1; e.gas = Math.min(100, e.gas + 100 / Math.max(1, e.pitTotal - 10)); // el tanque se llena durante la parada
    if (e.pitT <= 0) { e.pit = 3; e.gas = 100; e.vidas = 3; e.ultimo = 'listo'; }
  }
  else if (e.pit === 3 && e.dist >= e.pitSal && Math.abs(e.x - xCarril(2)) < 40) { e.pit = 0; e.vol = 0; }

  // Rivales, roces, choques y rebases
  moverRivales(e, M);
  for (const q of e.rivales) {
    const dz = q.z - e.dist, lat = Math.abs(e.x - q.x), lado = q.x > e.x ? 1 : -1;
    const junto = dz < 60 && dz > -60, yaJunto = Math.abs(dz - (q.vel - e.vel)) < 60; // ¿ya estaban a la par el paso anterior?
    if (enCarrera && e.pit === 0 && q.pit === 0 && junto) {
      if (q.estado === 0 && !yaJunto && lat < 330) {
        if (Math.abs(e.vel - q.vel) >= CHOQUE_FUERTE && e.inv === 0) { // alcance fuerte (con nitro, por ejemplo): choque de los dos
          q.estado = 2; q.t = 150; q.lado = -lado; q.vel = Math.floor((q.vel * 6) / 10); choque(e, lado);
        } else { // alcance suave: empujón, quedas detrás y frenas
          if (dz > 0) { e.dist = q.z - 61; e.vel = Math.min(e.vel, q.vel * 0.9); } else { q.z = e.dist - 61; q.vel = Math.min(q.vel, e.vel * 0.9); }
          if (e.roceT === 0) raspon(e, lado);
        }
      } else if (q.estado === 0 && lat < 470) { // costado con costado: se empujan y saltan chispas
        e.x = q.x - lado * 470; e.lat = -lado * 4;
        if (q.roce === 0) { q.roce = 1; raspon(e, lado); }
      } else if (q.estado === 2 && lat < 360 && e.inv === 0) choque(e, lado); // el auto chocado también estorba
    }
    if (dz < -200 || dz > 200) q.roce = 0; // al separarse se pueden volver a rozar
    const delante = q.z > e.dist;
    if (enCarrera && q.delante && !delante) { e.adel += 1; e.turbo = Math.min(100, e.turbo + CARGA_REBASE); if (!e.ultimo) e.ultimo = 'adelanto'; }
    q.delante = delante;
  }
  if (e.turboT > 0) e.turboT -= 1;
  if (e.inv > 0) e.inv -= 1;
  if (e.roceT > 0) e.roceT -= 1;
  if (e.choqueT > 0) e.choqueT -= 1;

  e.paso += 1;
  if (enCarrera) {
    e.carreraT += 1;
    e.pos = 1 + e.rivales.filter((q) => q.z > e.dist).length;
    e.puntos = TABLA[e.pos - 1];
    const vuelta = Math.min(M.vueltas, Math.floor(Math.max(0, e.dist) / L) + 1);
    if (vuelta > e.vuelta) { e.vuelta = vuelta; if (!e.ultimo) e.ultimo = vuelta === M.vueltas ? 'ultima' : 'vuelta'; }
    if (e.dist >= M.vueltas * L) llegar(e, 'meta');
    else if (e.vidas <= 0) llegar(e, 'vidas');
    else if (e.gas <= 0 && e.vel <= 0.01 && e.pit === 0) llegar(e, 'gasolina');
    else if (e.carreraT >= CARRERA_PASOS) llegar(e, 'tiempo');
  } else {
    e.llegadaT -= 1;
    if (e.llegadaT <= 0) { e.fin = true; e.ultimo = 'fin'; }
  }
  if (e.paso >= PASOS_MAX) { e.fin = true; e.ultimo = 'fin'; }
}
