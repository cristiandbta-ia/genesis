// Ruta Neón · datos de pistas, autos y pilotos. Solo números y nombres: agregar una pista, un auto o un piloto no toca las reglas.
// Pista: tramos [largo, curva]. La curva va de -60 (izquierda) a 60 (derecha) y empuja al auto hacia afuera.
// Auto: vmax (velocidad tope), acel (aceleración por paso), giro (velocidad de lado con el volante a tope), agarre (qué tan rápido responde).
// Barreras: a cada lado hay bordillo, tierra y una barrera (guardarraíl, baranda del puente, muro o roca); quien la golpea, choca.
export const MAPAS = [
// pits: lista de [entrada, caja, salida] en la recta que sigue a la curva 3 (la meta está en 0). Se entra por la derecha.
// zonas: [desde (fracción de la vuelta), escenario]. El dibujo arma cada escenario.
  { id: 'costa', nombre: 'COSTA', lema: 'MALECÓN, PLAYA Y PUERTO', nivel: 1,
    tramos: [[2600, 0], [2400, 26], [1400, 0], [2400, -34], [1600, 0], [2600, 30], [3600, 0], [1800, -22], [1600, 18]],
    zonas: [[0, 'malecon'], [0.2, 'playa'], [0.44, 'puente'], [0.63, 'puerto'], [0.86, 'barrio']], vueltas: 5, pits: [[13500, 14800, 16100]] },
  { id: 'montana', nombre: 'MONTAÑA', lema: 'BOSQUE, CAÑÓN Y AGAVES', nivel: 3,
    tramos: [[2200, 0], [2200, 44], [1800, -50], [2200, 40], [3800, 0], [2200, -42], [900, 0], [2200, 52], [1400, -30], [1100, 0]],
    zonas: [[0, 'bosque'], [0.42, 'mirador'], [0.62, 'canon'], [0.82, 'agaves']], vueltas: 5, pits: [[8900, 10200, 11500]] },
  { id: 'noche', nombre: 'NOCHE', lema: 'LA CIUDAD ENCENDIDA', nivel: 2,
    tramos: [[2800, 0], [2200, -32], [1500, 0], [2400, 42], [1300, 0], [2200, -30], [3800, 0], [1500, 34], [1000, 0], [1300, -26]],
    zonas: [[0, 'avenida'], [0.3, 'centro'], [0.6, 'autopista'], [0.8, 'puentenoche']], vueltas: 5, pits: [[12900, 14200, 15500]] },
];
export const AUTOS = [
  { id: 'ligero', nombre: 'LIGERO', vmax: 24, acel: 0.5, giro: 23, agarre: 0.17, color: 0, lema: 'ÁGIL Y FIRME', barras: [6, 10, 10] },
  { id: 'neon', nombre: 'NEÓN', vmax: 27, acel: 0.38, giro: 19, agarre: 0.12, color: 1, lema: 'EQUILIBRADO', barras: [8, 8, 7] },
  { id: 'pesado', nombre: 'PESADO', vmax: 30, acel: 0.28, giro: 17, agarre: 0.1, color: 2, lema: 'RÁPIDO Y BRAVO', barras: [10, 5, 5] },
];
export const COLORES = 6; // pinturas para elegir en el garaje (los colores viven en el dibujo)
export const CAMPEONATO = [0, 1, 2]; // las 3 carreras: Costa, Montaña y Noche

// Los 29 rivales. nivel (0 a 1): qué tan rápido corre; cada carrera lo mueve un poco el azar.
export const PILOTOS = [
  ['VALERIA', 'COL', 0.98], ['EL RAYO', 'MEX', 0.95], ['MATEO', 'ARG', 0.92], ['CAMILA', 'CHL', 0.89], ['GALLO', 'PRI', 0.86],
  ['XIMENA', 'PER', 0.83], ['BETO', 'BRA', 0.8], ['LUPITA', 'MEX', 0.77], ['NACHO', 'URY', 0.74], ['RENATA', 'BRA', 0.71],
  ['CHUCHO', 'MEX', 0.68], ['CATA', 'COL', 0.65], ['PIBE', 'ARG', 0.62], ['SOFÍA', 'CRI', 0.59], ['TITO', 'DOM', 0.56],
  ['LUNA', 'VEN', 0.53], ['MEMO', 'SLV', 0.5], ['ABRIL', 'GTM', 0.47], ['PANCHO', 'CUB', 0.44], ['JULIA', 'ECU', 0.41],
  ['RAMIRO', 'BOL', 0.38], ['INÉS', 'PAN', 0.35], ['CHEMA', 'HND', 0.32], ['FLOR', 'PRY', 0.29], ['TATO', 'PRI', 0.26],
  ['ALMA', 'NIC', 0.23], ['QUIQUE', 'CHL', 0.2], ['NINA', 'PER', 0.17], ['OSO', 'MEX', 0.14],
].map(([nombre, pais, nivel]) => ({ nombre, pais, nivel }));

const modL = (d, L) => ((d % L) + L) % L;
export const largoMapa = (m) => { if (!m.largo) m.largo = m.tramos.reduce((s, t) => s + t[0], 0); return m.largo; };
// Curva de la pista en la distancia d (la pista se repite).
export function curvaEn(m, d) {
  let r = modL(d, largoMapa(m));
  for (const [largo, curva] of m.tramos) { if (r < largo) return curva; r -= largo; }
  return 0;
}
// Escenario en la distancia d según las zonas de la pista.
export function zonaEn(m, d) {
  const f = modL(d, largoMapa(m)) / largoMapa(m); let z = m.zonas[0][1];
  for (const [desde, nombre] of m.zonas) if (f >= desde) z = nombre;
  return z;
}

// Dónde está la barrera de cada escenario (distancia al centro de la ruta; el bordillo termina en 1120).
export const BARRERA = { malecon: 1500, playa: 1560, puente: 1240, puerto: 1560, barrio: 1480, bosque: 1620, mirador: 1480, canon: 1480, agaves: 1640, avenida: 1480, centro: 1440, autopista: 1560, puentenoche: 1240 };
export const PIT_IN = 1190, PIT_ANCHO = 960; // carril de pits: de la orilla exterior del bordillo hacia afuera
// Forma del carril de pits en la distancia d (0 fuera, 1 completo): se abre y se cierra en 900 de largo.
export function formaPits(m, d) {
  const f = modL(d, largoMapa(m));
  const sv = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
  for (const [ent, , sal] of m.pits) if (f > ent && f < sal) return sv((f - ent) / 900) * (1 - sv((f - (sal - 900)) / 900));
  return 0;
}
// Pits en la distancia d (el de esa parte de la vuelta) o null.
export function pitsEn(m, d) {
  const f = modL(d, largoMapa(m));
  for (const p of m.pits) if (f > p[0] - 3200 && f < p[2] + 900) return p;
  return null;
}
// Barrera del lado (-1 izquierda, 1 derecha) en la distancia d. Entre un escenario y otro se acerca o se aleja poco a poco (nunca de golpe).
// A la derecha, el muro de pits la reemplaza donde hay carril de pits. Se calcula una vez por pista, cada 50 de distancia.
const PASO_B = 50;
function tablaBarrera(m) {
  const n = Math.round(largoMapa(m) / PASO_B), base = [], izq = new Float64Array(n + 1), der = new Float64Array(n + 1);
  for (let i = 0; i < n; i += 1) base.push(BARRERA[zonaEn(m, i * PASO_B)]);
  for (let i = 0; i <= n; i += 1) {
    let s = 0; for (let k = -10; k <= 10; k += 1) s += base[modL(i + k, n)];
    izq[i] = s / 21; der[i] = Math.max(s / 21, PIT_IN + PIT_ANCHO * formaPits(m, i * PASO_B));
  }
  m.barI = izq; m.barD = der;
}
export function barrera(m, d, lado) {
  if (!m.barI) tablaBarrera(m);
  const f = modL(d, largoMapa(m)) / PASO_B, i = Math.floor(f), t = lado > 0 ? m.barD : m.barI;
  return t[i] + (t[Math.min(t.length - 1, i + 1)] - t[i]) * (f - i);
}
// Dónde empieza la curva número n (1, 2, 3…) de la vuelta: ahí va el aviso de gasolina de la curva 3.
export function inicioCurva(m, n) {
  let d = 0, k = 0;
  for (const [largo, curva] of m.tramos) { if (curva) { k += 1; if (k === n) return d; } d += largo; }
  return 0;
}
