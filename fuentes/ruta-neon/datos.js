// Persever Z · datos de pistas, autos, copas y pilotos. Solo números y nombres: agregar una pista, un auto o un piloto no toca las reglas.
// Pista: tramos [largo, curva]. La curva va de -60 (izquierda) a 60 (derecha) y empuja al auto hacia afuera. Todas miden 20000 y son de dificultad media.
// pits: lista de [entrada, caja, salida] en la recta que sigue a la curva 3 (la meta está en 0). El carril se abre por la derecha.
// zonas: [desde (fracción de la vuelta), escenario]. El dibujo arma cada escenario.
// Barreras: a cada lado hay bordillo, tierra y una barrera (guardarraíl, baranda, muro o roca); quien la golpea, choca.
export const VUELTAS = 5;
export const MAPAS = [
  { id: 'costa', nombre: 'COSTA', lema: 'MALECÓN, PLAYA Y PUERTO',
    tramos: [[2600, 0], [2400, 29], [1300, 0], [2400, -37], [1400, 0], [2600, 33], [4300, 0], [1600, -29], [1400, 25]],
    zonas: [[0, 'malecon'], [0.2, 'playa'], [0.44, 'puente'], [0.63, 'puerto'], [0.86, 'barrio']], pits: [[12900, 15300, 16800]] },
  { id: 'montana', nombre: 'MONTAÑA', lema: 'BOSQUE, CAÑÓN Y AGAVES',
    tramos: [[2200, 0], [2200, 32], [1800, -38], [2200, 32], [4300, 0], [2000, -33], [900, 0], [2000, 38], [1400, -26], [1000, 0]],
    zonas: [[0, 'bosque'], [0.42, 'mirador'], [0.635, 'canon'], [0.82, 'agaves']], pits: [[8600, 11000, 12500]] },
  { id: 'noche', nombre: 'NOCHE', lema: 'LA CIUDAD ENCENDIDA',
    tramos: [[2600, 0], [2200, -34], [1300, 0], [2400, 38], [1200, 0], [2200, -32], [4300, 0], [1500, 36], [1000, 0], [1300, -30]],
    zonas: [[0, 'avenida'], [0.3, 'centro'], [0.6, 'autopista'], [0.81, 'puentenoche']], pits: [[12100, 14500, 16000]] },
  { id: 'salar', nombre: 'SALAR', lema: 'EL ESPEJO DEL CIELO',
    tramos: [[2800, 0], [3000, 28], [1000, 0], [2800, -34], [1000, 0], [2400, 36], [4300, 0], [1500, -36], [1200, 28]],
    zonas: [[0, 'salar'], [0.22, 'isla'], [0.42, 'laguna'], [0.62, 'trenes'], [0.875, 'espejo']], pits: [[13200, 15600, 17100]] },
  { id: 'volcan', nombre: 'VOLCÁN', lema: 'CENIZA, LAVA Y FUEGO',
    tramos: [[2200, 0], [2000, -36], [900, 0], [1800, 39], [800, 0], [2000, -35], [4300, 0], [1600, 30], [1500, -35], [1400, 31], [1500, 0]],
    zonas: [[0, 'ceniza'], [0.22, 'lava'], [0.47, 'basalto'], [0.7, 'crater'], [0.88, 'ceniza']], pits: [[9900, 12300, 13800]] },
  { id: 'feria', nombre: 'FERIA', lema: 'CEMPASÚCHIL Y ALEBRIJES',
    tramos: [[2400, 0], [2200, 33], [1000, 0], [2200, -37], [1100, 0], [2400, 34], [4300, 0], [1400, -32], [1400, 31], [1600, 0]],
    zonas: [[0, 'cempasuchil'], [0.24, 'pueblo'], [0.45, 'velas'], [0.56, 'feria'], [0.8, 'alebrijes']], pits: [[11500, 13900, 15400]] },
];
for (const m of MAPAS) m.vueltas = VUELTAS;

// Autos. puntos: velocidad (100 = 24 por paso; junta velocidad y aceleración). rebufo: cuántos puntos guarda. giro y agarre: manejo.
// nitro: [cuánto carga, cuánta gasolina gasta]; 1 es lo normal. embiste: al restregar de lado saca al otro de la ruta, carga nitro y no pierde velocidad.
export const AUTOS = [
  { id: 'colibri', cuerpo: 'ligero', nombre: 'COLIBRÍ', puntos: 100, rebufo: 1, giro: 21, agarre: 0.155, manejo: 5, color: 0, lema: 'LIVIANO Y FÁCIL DE LLEVAR' },
  { id: 'neon', cuerpo: 'neon', nombre: 'NEÓN', puntos: 100, rebufo: 2, giro: 20, agarre: 0.135, manejo: 4, color: 1, lema: 'EL CLÁSICO DE LA RUTA' },
  { id: 'ocelote', cuerpo: 'sedan', nombre: 'OCELOTE', puntos: 102, rebufo: 2, giro: 20.5, agarre: 0.145, manejo: 4, color: 6, lema: 'DE LA CALLE A LA PISTA' },
  { id: 'jabali', cuerpo: 'pesado', nombre: 'JABALÍ', puntos: 105, rebufo: 2, giro: 20, agarre: 0.13, manejo: 3, color: 3, lema: 'PURO MÚSCULO' },
  { id: 'mamut', cuerpo: 'monster', nombre: 'MAMUT', puntos: 124, rebufo: 3, giro: 20, agarre: 0.13, manejo: 3, color: 7, embiste: true, lema: 'MONSTER: EMBISTE Y CARGA NITRO' },
  { id: 'quetzal', cuerpo: 'veloz', nombre: 'QUETZAL', puntos: 130, rebufo: 3, giro: 22, agarre: 0.15, manejo: 5, color: 11, nitro: [1.5, 0.4], lema: 'EL MÁS VELOZ DE TODOS' },
];
const medir = (a) => { a.vmax = (a.puntos * 24) / 100; a.acel = (a.puntos * 42) / 10000; a.nitro = a.nitro || [1, 1]; return a; };
AUTOS.forEach(medir);
// Los autos hasta la versión 3 de las reglas: el MAMUT era más lento y guardaba 2 puntos. Las versiones 1, 2 y 3 corren con estos para que sus partidas se repitan igual.
export const AUTOS_3 = AUTOS.map((a) => (a.id === 'mamut' ? medir({ ...a, puntos: 115, rebufo: 2 }) : a));
export const autosDe = (e) => (e.v > 3 ? AUTOS : AUTOS_3); // con qué autos se corre esta partida

// Copas: ritmo de los rivales. Lo que paga cada una está en garaje.js (ESCALERAS).
export const COPAS = [
  { id: 'neon', nombre: 'COPA NEÓN', ritmo: 1 },
  { id: 'leyenda', nombre: 'COPA LEYENDA', ritmo: 1.2 },
];
export const CARRERAS = 3, ELIMINA = 5; // carreras por campeonato y cuántos salen después de cada una

// Carácter de los rivales. dias: rangos de ritmo (0 a 1); en cada carrera toca uno al azar: el que tiene tres, a veces brilla, a veces cumple y a veces no da una.
// fino: en cuántos de sus días, contando desde el primero, sabe rebasar entre el tráfico y contesta cuando lo rebasas. vaiven y cada: cuánto aprieta y afloja dentro de la carrera, y cada
// cuántos pasos. falla: qué tan seguido se despista solo. para: cuánto puede alargarse su parada en pits (pasos).
const CARACTER_2 = { // versión 2 de las reglas
  as: { fino: 1, dias: [[0.95, 1.05]], vaiven: 0.01, cada: 600, falla: 0, para: 14 },
  inconstante: { fino: 1, dias: [[0.84, 1], [0.2, 0.5], [0.45, 0.8]], vaiven: 0.045, cada: 1500, falla: 0.00003, para: 56 },
  alto: { dias: [[0.6, 0.86]], vaiven: 0.018, cada: 600, falla: 0.000008, para: 56 },
  bajo: { dias: [[0.34, 0.6]], vaiven: 0.018, cada: 600, falla: 0.00001, para: 56 },
  malo: { dias: [[0.02, 0.22]], vaiven: 0.018, cada: 600, falla: 0.00003, para: 56 },
};
// Versión 3 (25-dic-2026): los ases también tienen carreras malas, y los promedio a la alta, de vez en cuando, una carrera de podio.
const CARACTER_3 = { ...CARACTER_2,
  as: { fino: 4, dias: [[1.07, 1.17], [1.07, 1.17], [1.07, 1.17], [0.9, 1], [0.68, 0.86]], vaiven: 0.01, cada: 600, falla: 0, para: 40 }, // 3 de cada 5 días, muy bien; uno regular y uno malo
  inconstante: { ...CARACTER_2.inconstante, dias: [[0.95, 1.1], [0.2, 0.55], [0.55, 0.82]] },
  alto: { ...CARACTER_2.alto, fino: 1, dias: [[0.95, 1.06], [0.6, 0.86], [0.6, 0.86], [0.6, 0.86], [0.6, 0.86], [0.6, 0.86]] }, // 1 de cada 6 carreras, la de su vida
};
export const caracterDe = (e) => (e.v === 2 ? CARACTER_2 : CARACTER_3);
// Los 29 rivales, por carácter: 3 ases, 6 inconstantes, 7 promedio a la alta, 7 a la baja y 6 siempre malos. Los ases salen siempre del mismo lugar (sale) y, para que los tres
// peleen la copa, el que sale más atrás corre un poco más (mas; en la versión 2, extra). nivel: lo usa la versión 1 de las reglas.
export const ASES = 3; const ES = (k) => (k < ASES ? 'as' : k < 9 ? 'inconstante' : k < 16 ? 'alto' : k < 23 ? 'bajo' : 'malo'), DEL_AS = [[5, -0.055, -0.1], [10, -0.01, 0.01], [19, 0.12, 0.125]];
const lista = (l) => l.map(([nombre, pais, nivel], k) => ({ nombre, pais, nivel, es: ES(k), ...(k < ASES ? { sale: DEL_AS[k][0], extra: DEL_AS[k][1], mas: DEL_AS[k][2] } : {}) }));
export const PILOTOS = lista([
  ['VALERIA', 'COL', 0.98], ['EL RAYO', 'MEX', 0.95], ['MATEO', 'ARG', 0.92], ['CAMILA', 'CHL', 0.89], ['GALLO', 'PRI', 0.86],
  ['XIMENA', 'PER', 0.83], ['BETO', 'BRA', 0.8], ['LUPITA', 'MEX', 0.77], ['NACHO', 'URY', 0.74], ['RENATA', 'BRA', 0.71],
  ['CHUCHO', 'MEX', 0.68], ['CATA', 'COL', 0.65], ['PIBE', 'ARG', 0.62], ['SOFÍA', 'CRI', 0.59], ['TITO', 'DOM', 0.56],
  ['LUNA', 'VEN', 0.53], ['MEMO', 'SLV', 0.5], ['ABRIL', 'GTM', 0.47], ['PANCHO', 'CUB', 0.44], ['JULIA', 'ECU', 0.41],
  ['RAMIRO', 'BOL', 0.38], ['INÉS', 'PAN', 0.35], ['CHEMA', 'HND', 0.32], ['FLOR', 'PRY', 0.29], ['TATO', 'PRI', 0.26],
  ['ALMA', 'NIC', 0.23], ['QUIQUE', 'CHL', 0.2], ['NINA', 'PER', 0.17], ['OSO', 'MEX', 0.14],
]);
// La Copa Leyenda es internacional: otros 29, con el mismo reparto de caracteres y ninguna bandera de la copa normal. 16 son de América y 13 del resto del mundo.
export const LEYENDAS = lista([
  ['DAKOTA', 'USA'], ['KENJI', 'JPN'], ['ZION', 'JAM'], ['CHIARA', 'ITA'], ['OLIVIER', 'CAN'],
  ['MARISE', 'HTI'], ['KEON', 'TTO'], ['GRETA', 'DEU'], ['ANIKA', 'GUY'], ['POPPY', 'GBR'],
  ['SHANI', 'BRB'], ['AINARA', 'ESP'], ['DEVON', 'BHS'], ['BASTIEN', 'FRA'], ['ELÍAS', 'SUR'],
  ['HANA', 'KOR'], ['TYRELL', 'ATG'], ['AINO', 'FIN'], ['KIRA', 'BLZ'], ['JOOST', 'NLD'],
  ['CURTIS', 'LCA'], ['AMARA', 'NGA'], ['YOUSSEF', 'MAR'], ['DESMOND', 'GRD'], ['RUBY', 'AUS'],
  ['CELIA', 'DMA'], ['ARJUN', 'IND'], ['WINSTON', 'VCT'], ['JADE', 'KNA'],
]);
export const pilotosDe = (e) => (e.copa && e.v > 2 ? LEYENDAS : PILOTOS); // quiénes corren en esta partida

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
export const BARRERA = { malecon: 1500, playa: 1560, puente: 1240, puerto: 1560, barrio: 1480, bosque: 1620, mirador: 1480, canon: 1480, agaves: 1640, avenida: 1480, centro: 1440, autopista: 1560, puentenoche: 1240,
  salar: 1640, isla: 1540, laguna: 1400, trenes: 1560, espejo: 1640, ceniza: 1580, lava: 1360, basalto: 1540, crater: 1480, cempasuchil: 1560, pueblo: 1460, velas: 1480, feria: 1560, alebrijes: 1540 };
export const PIT_IN = 1190, PIT_ANCHO = 960, PIT_ABRE = 900; // carril de pits: de la orilla exterior del bordillo hacia afuera; se abre y se cierra en 900 de largo
// Forma del carril de pits en la distancia d (0 fuera, 1 completo).
export function formaPits(m, d) {
  const f = modL(d, largoMapa(m));
  const sv = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
  for (const [ent, , sal] of m.pits) if (f > ent && f < sal) return sv((f - ent) / PIT_ABRE) * (1 - sv((f - (sal - PIT_ABRE)) / PIT_ABRE));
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
