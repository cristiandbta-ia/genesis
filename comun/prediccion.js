// Genesis · motor en línea sin espera: lo que haces se ve al instante en tu teléfono, seas anfitrión o invitado.
//
// La partida oficial sigue siendo una sola: el anfitrión la corre y manda los toques de todos en cada «tic».
// El invitado lleva dos copias de esa misma partida:
//   oficial: avanza solo con lo que confirma el anfitrión. De aquí salen los puntos, el final y los premios.
//   previa:  va adelante, con tus toques puestos en cuanto los haces. Es la que se dibuja.
// Cada toque viaja con el paso en que lo hiciste y la previa va lo bastante adelante para que llegue a tiempo:
// el anfitrión lo aplica en ese mismo paso y las dos copias coinciden. Si algo no coincide (el otro jugador se movió,
// o tu toque llegó tarde), la previa se vuelve a calcular desde la oficial con tus toques que faltan por confirmar.
// Sin pantalla ni red: comun/multi.js lo conecta, y pruebas/prediccion.test.js lo prueba con redes malas.
export const PPS = 60, CADA_TIC = 5;
export const MAX_ADELANTO = 90;  // pasos que la previa puede ir delante de la oficial (1.5 s); más allá, espera
const ADELANTO_INICIAL = 10;     // mientras no se sabe cuánto tarda la red
const MARGEN = 2.5;              // pasos de sobra para que tu toque llegue a tiempo
const MUESTRAS = 12;
const REENVIAR = 300;            // ms: cada cuánto se repite lo que el anfitrión no ha confirmado o lo que falta
const HISTORIA = 6000;           // tics que guarda el anfitrión para quien perdió alguno (más de 8 minutos)

// Cuántos pasos dar en este cuadro si el reloj va «x» pasos adelante. Cerca de uno, da uno: así una pantalla de 60 cuadros
// por segundo avanza parejo en vez de alternar entre ninguno y dos.
export const pasosDe = (x) => (x < 0.7 ? 0 : x < 2.3 ? 1 : Math.floor(x));

// Copia completa de una partida: respeta objetos compartidos (una nota larga que está en dos listas) y el azar.
export function clonar(o) {
  const vistos = new Map();
  const c = (x) => {
    if (typeof x === 'function') return x.copia ? x.copia() : x;
    if (x === null || typeof x !== 'object') return x;
    const ya = vistos.get(x); if (ya) return ya;
    if (Array.isArray(x)) { const n = x.length; const a = new Array(n); vistos.set(x, a); for (let k = 0; k < n; k += 1) { const v = x[k]; a[k] = v !== null && (typeof v === 'object' || typeof v === 'function') ? c(v) : v; } return a; }
    const b = {}; vistos.set(x, b);
    for (const k in x) { const v = x[k]; b[k] = v !== null && (typeof v === 'object' || typeof v === 'function') ? c(v) : v; }
    return b;
  };
  return c(o);
}

// Lo que se compara cada segundo para saber que todos ven la misma partida.
export const huella = (e) => `${e.puntos ?? ''}|${e.marcador ? e.marcador.join(',') : ''}`;

// Toma de la fila de un jugador lo que toca en este paso (uno por paso). De varias posiciones de mira seguidas vale la última.
// La usan igual el anfitrión y la previa, para que las dos decidan lo mismo.
export function tomar(fila, paso, esMira) {
  if (!fila.length || fila[0].p > paso) return null;
  let x = fila.shift();
  while (esMira && esMira(x.a) && fila.length && fila[0].p <= paso && esMira(fila[0].a)) x = fila.shift();
  return x;
}

// ---------- Anfitrión: corre la partida oficial ----------
// bots[j] es verdadero si al jugador j lo mueve la máquina. enviar(evento, datos) manda a la sala (sin red, null).
export function crearAnfitrion({ sim, semilla, n, bots = [], enviar = null, alPaso = () => {} }) {
  const e = sim.crear(semilla, n); const filas = Array.from({ length: n }, () => []);
  const validas = new Set(sim.ACCIONES);
  const recibido = Array(n).fill(0), hecho = Array(n).fill(0); // último toque recibido y último ya aplicado, por jugador
  let eco = {}; let pendientes = []; const historia = [];
  const paso = () => {
    const acciones = Array(n).fill(0);
    for (let j = 0; j < n; j += 1) {
      if (bots[j]) acciones[j] = sim.bot ? sim.bot(e, j) : 0;
      else { const x = tomar(filas[j], e.paso, sim.esMira); if (x) { acciones[j] = x.a; if (x.s) hecho[j] = x.s; } }
      if (acciones[j]) pendientes.push([e.paso, j, acciones[j]]);
    }
    sim.avanzar(e, acciones); alPaso(e, acciones);
    if (enviar && (e.paso % CADA_TIC === 0 || e.fin)) {
      const t = { n: historia.length, h: e.paso, e: pendientes, k: hecho.slice(), o: eco };
      if (e.paso % PPS === 0 || e.fin) t.c = huella(e);
      if (e.fin) t.f = 1;
      historia.push(t); if (historia.length > HISTORIA) historia[historia.length - 1 - HISTORIA] = null;
      enviar('tic', t); pendientes = []; eco = {};
    }
  };
  return {
    e,
    tocar(j, a) {
      const f = filas[j]; if (!validas.has(a)) return;
      if (sim.esMira && sim.esMira(a)) { filas[j] = f.filter((x) => !sim.esMira(x.a)); filas[j].push({ p: 0, a }); } else if (f.length < 6) f.push({ p: 0, a });
    },
    // Toques de un invitado: d.l = [[número, paso, acción], …] (repite los que aún no ve confirmados) y d.t = su reloj.
    recibir(j, d) {
      if (!(j > 0 && j < n) || !d) return;
      if (Number.isFinite(d.t)) eco[j] = [d.t, e.paso];
      if (!Array.isArray(d.l)) return;
      for (const x of d.l.slice(0, 60)) {
        if (!Array.isArray(x)) continue; const [s, p, a] = x;
        if (!Number.isInteger(s) || !Number.isInteger(p) || s <= recibido[j] || !validas.has(a) || filas[j].length >= 60) continue;
        recibido[j] = s; filas[j].push({ s, a, p: Math.min(p, e.paso + MAX_ADELANTO * 2) });
      }
    },
    // A quien se le perdió un tic se le repiten desde ahí.
    repetir(desde) { return Number.isInteger(desde) && desde >= 0 ? historia.slice(desde, desde + 60).filter(Boolean) : []; },
    avanzar(k) { for (; k > 0 && !e.fin; k -= 1) paso(); },
  };
}

// ---------- Invitado: oficial y previa ----------
// alOficial(e) se llama en cada paso oficial; alPrevio(e) solo la primera vez que la previa llega a un paso (así los
// sonidos no se repiten al corregir); su segundo dato dice cuántos pasos seguidos faltan (para callar al ponerse al día); alCorregir(vieja, nueva) cuando la previa se vuelve a calcular en el mismo paso.
export function crearInvitado({ sim, semilla, n, yo, enviar, alOficial = () => {}, alPrevio = () => {}, alCorregir = () => {}, alDesfase = () => {} }) {
  const oficial = sim.crear(semilla, n); let previa = null;
  const tics = new Map(); let sigue = 0; let ultimoTic = null; // tics recibidos, el que sigue y cuándo llegó el último
  let mios = []; let serie = 0; let hechos = new Map();        // mis toques sin confirmar; los que la previa ya puso, por paso
  let oido = 0; let reloj = null; let previo = null;           // pasos ya sonados; reloj de la previa, en pasos
  const muestras = []; let ultimoEnvio = -1e9, ultimaQueja = -1e9, inicio = null, correcciones = 0;

  const nueva = () => { const v = clonar(oficial); v.previa = yo + 1; v.desde = v.paso; return v; };
  const adelantar = (v, fila, hasta) => {
    while (v.paso < hasta && !v.fin) {
      const x = tomar(fila, v.paso, sim.esMira); const acciones = Array(n).fill(0);
      if (x) { acciones[yo] = x.a; hechos.set(v.paso, x.a); }
      sim.avanzar(v, acciones);
      if (v.paso > oido) { oido = v.paso; alPrevio(v, hasta - v.paso); }
    }
  };
  let fila = []; // mis toques que la previa aún no pone
  const rehacer = (hasta) => {
    const vieja = previa; previa = nueva(); hechos = new Map(); fila = mios.slice();
    adelantar(previa, fila, Math.max(hasta, oficial.paso));
    if (vieja) { correcciones += 1; alCorregir(vieja, previa); }
  };
  previa = nueva();

  const mandar = (ahora) => { ultimoEnvio = ahora; enviar('in', { t: Math.round(ahora), l: mios.slice(0, 60).map((x) => [x.s, x.p, x.a]) }); };
  // Pasa a la oficial todos los tics seguidos que ya llegaron. Devuelve si la previa dejó de coincidir.
  const confirmar = () => {
    let distinta = false; const desde = sigue;
    for (let t = tics.get(sigue); t; t = tics.get(sigue)) {
      tics.delete(sigue); sigue += 1;
      const porPaso = new Map(); for (const [p, j, a] of t.e || []) { if (!porPaso.has(p)) porPaso.set(p, []); porPaso.get(p).push([j, a]); }
      while (oficial.paso < t.h && !oficial.fin) {
        const acciones = Array(n).fill(0); const p = oficial.paso;
        for (const [j, a] of porPaso.get(p) || []) { acciones[j] = a; if (j !== yo) distinta = true; }
        if (acciones[yo] !== (hechos.get(p) || 0)) distinta = true;
        hechos.delete(p);
        sim.avanzar(oficial, acciones); alOficial(oficial, ultimoTic.h - oficial.paso);
      }
      if (t.c !== undefined && t.c !== huella(oficial)) alDesfase();
      const k = (t.k && t.k[yo]) || 0; if (k) mios = mios.filter((x) => x.s > k);
      const o = t.o && t.o[yo]; if (o) { muestras.push(o[1] - (o[0] * PPS) / 1000); if (muestras.length > MUESTRAS) muestras.shift(); }
    }
    // Un toque mío que debía estar en estos pasos y no llegó: se verá en cuanto lo confirme el anfitrión.
    return sigue > desde && (distinta || previa.duda || previa.paso < oficial.paso || mios.some((x) => x.p < oficial.paso));
  };
  // Hasta dónde debe ir la previa ahora: donde va a ir el anfitrión cuando le llegue un toque mandado en este momento.
  const meta = (ahora) => {
    if (!muestras.length) return (ultimoTic === null ? 0 : ultimoTic.h + ((ahora - ultimoTic.t) * PPS) / 1000) + ADELANTO_INICIAL;
    const m = [...muestras].sort((a, b) => b - a);
    return (ahora * PPS) / 1000 + m[m.length > 5 ? 1 : 0] + MARGEN; // una sola muestra rara no cuenta
  };
  return {
    oficial,
    get previa() { return previa; },
    get esperando() { return ultimoTic ? ultimoTic.t : inicio; },
    get correcciones() { return correcciones; },
    get adelanto() { return previa.paso - oficial.paso; },
    // Solo para pruebas: la previa calculada otra vez desde cero. Debe ser igual a la que se lleva (si no tiene dudas).
    fresca() { const h = hechos, o = oido; hechos = new Map(); oido = Infinity; const v = nueva(); adelantar(v, mios.slice(), previa.paso); hechos = h; oido = o; return v; },
    // Tu toque: entra a la previa en el siguiente paso y sale hacia el anfitrión con ese número de paso.
    tocar(a, ahora) {
      if (mios.length >= 60) return;
      const ultimo = mios.length ? mios[mios.length - 1].p : -1;
      const x = { s: serie += 1, p: Math.max(previa.paso, ultimo + 1), a };
      mios.push(x); fila.push(x); mandar(ahora);
    },
    recibir(t, ahora) {
      if (!t || !Number.isInteger(t.n) || t.n < sigue || tics.has(t.n)) return;
      tics.set(t.n, t); if (!ultimoTic || t.h > ultimoTic.h) ultimoTic = { h: t.h, t: ahora };
    },
    // Un cuadro de pantalla: confirma lo que llegó, corrige si hace falta y adelanta la previa.
    cuadro(ahora) {
      if (inicio === null) { inicio = ahora; previo = ahora; reloj = 0; }
      const distinta = confirmar();
      if (oficial.fin) return;
      const dt = Math.min(250, ahora - previo); previo = ahora;
      // El reloj de la previa corre parejo: se acerca a su meta poco a poco, sin tirones ni parar (solo salta si se quedó muy atrás).
      const falta = meta(ahora) - (reloj + (dt * PPS) / 1000);
      if (falta > 45) reloj = meta(ahora);
      else reloj += ((dt * PPS) / 1000) * (1 + Math.max(-0.25, Math.min(0.5, falta * 0.04)));
      reloj = Math.min(reloj, oficial.paso + MAX_ADELANTO);
      if (distinta) rehacer(previa.paso);
      adelantar(previa, fila, previa.paso + pasosDe(reloj - previa.paso));
      // Repite lo que falta por confirmar; al empezar pregunta seguido para medir la red y luego una vez por segundo.
      const cada = mios.length ? REENVIAR : ahora - inicio < 2000 ? 250 : 1000;
      if (ahora - ultimoEnvio >= cada) mandar(ahora);
      // ¿Se perdió un tic? Pide que lo repitan.
      if ((tics.size || (ultimoTic && ahora - ultimoTic.t > 1000)) && ahora - ultimaQueja >= REENVIAR) { ultimaQueja = ahora; enviar('falta', { n: sigue }); }
    },
  };
}

// ---------- Movimiento suave de los demás ----------
// Los toques de los otros llegan con el retraso de la red: su nave aparecería de golpe en otro lugar. Aquí la distancia
// del salto se guarda y se va gastando en unos cuadros. Solo cambia el dibujo. El juego dice qué suavizar con
// enLinea.suaves(e, yo) → [[objeto, propiedad, tipo], …], siempre en el mismo orden; tipo 'carril' = salta de casilla en casilla.
export function crearSuavizador(sim, yo, tope = 160) {
  const lista = (e) => (sim.enLinea && sim.enLinea.suaves ? sim.enLinea.suaves(e, yo) : []);
  let resto = []; let antes = []; const TAU = 55;
  return {
    corregir(vieja, nueva) {
      const a = lista(vieja), b = lista(nueva);
      b.forEach(([o, k, tipo], i) => { if (tipo === 'carril' || !a[i]) return; const d = a[i][0][k] - o[k]; resto[i] = Number.isFinite(d) && Math.abs(d + (resto[i] || 0)) <= tope ? (resto[i] || 0) + d : 0; });
    },
    // Qué dibujar en este cuadro: [[objeto, propiedad, valor], …]
    cuadro(e, dt) {
      const gasto = Math.exp(-dt / TAU); const sal = [];
      lista(e).forEach(([o, k, tipo], i) => {
        const v = o[k]; let r = (resto[i] || 0) * gasto;
        if (tipo === 'carril' && antes[i] !== undefined) r += antes[i] - v;
        antes[i] = v; if (Math.abs(r) < (tipo === 'carril' ? 0.01 : 0.2)) r = 0;
        resto[i] = r; if (r) sal.push([o, k, v + r]);
      });
      return sal;
    },
  };
}
// Dibuja con valores prestados (posiciones suaves, puntos oficiales) y los devuelve a su lugar.
export function prestar(cambios, dibujar) {
  const reales = cambios.map(([o, k, v]) => { const x = [o, k, o[k]]; o[k] = v; return x; });
  try { dibujar(); } finally { for (let i = reales.length - 1; i >= 0; i -= 1) { const [o, k, v] = reales[i]; o[k] = v; } }
}
// Lo que siempre se muestra desde la partida oficial: puntos y marcador, más lo que diga el juego en enLinea.oficiales.
export function oficiales(sim, previa, oficial, yo) {
  const l = [];
  for (const k of ['puntos', 'marcador']) if (previa[k] !== undefined) l.push([previa, k, oficial[k]]);
  l.push([previa, 'fin', oficial.fin]);
  return sim.enLinea && sim.enLinea.oficiales ? l.concat(sim.enLinea.oficiales(previa, oficial, yo)) : l;
}

// ---------- Sonidos sin repetir ----------
// Lo tuyo (y lo que es de todos, como una lluvia) suena en cuanto la previa llega ahí. Lo de los demás suena cuando se
// confirma, y también lo que la previa no vio venir. e.oir le dice al juego de cuál de las dos vueltas se trata.
export function crearOido(sonar, yo) {
  let tocados = []; const VENTANA = 40;
  const lugar = (v) => `${v.tipo}|${v.c ?? v.k ?? v.cuarto ?? ''}`;
  // ¿Ya sonó? El mismo evento o, muy cerca en tiempo y lugar, uno igual que la previa te contó a ti y fue de un compañero.
  const buscar = (v, paso) => {
    const i = tocados.findIndex(([q]) => lugar(q) === lugar(v) && q.j === v.j);
    return i >= 0 ? i : tocados.findIndex(([q, p]) => lugar(q) === lugar(v) && Math.abs(p - paso) <= 12 && Math.abs((q.x ?? 0) - (v.x ?? 0)) < 40);
  };
  const envolver = (e, oir, pasa) => {
    const w = Object.create(e); w.oir = oir; w.eventos = (e.eventos || []).filter(pasa);
    if (e.f && e.f.eventos) { w.f = Object.create(e.f); w.f.oir = oir; w.f.eventos = e.f.eventos.filter(pasa); }
    return w;
  };
  return {
    previo(e) {
      const w = envolver(e, 'previa', (v) => { if (v.j !== undefined && v.j !== yo) return false; tocados.push([v, e.paso]); return true; });
      w.fin = false; sonar(w);
    },
    oficial(e) {
      tocados = tocados.filter((x) => x[1] > e.paso - VENTANA);
      sonar(envolver(e, 'oficial', (v) => { const i = buscar(v, e.paso); if (i < 0) return true; tocados.splice(i, 1); return false; }));
    },
  };
}
