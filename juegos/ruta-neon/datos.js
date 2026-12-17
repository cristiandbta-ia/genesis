// Ruta Neón · datos de mapas y autos. Solo números: agregar un mapa o un auto no toca las reglas.
// Mapa: tramos [largo, curva]. La curva va de -60 (izquierda) a 60 (derecha) y empuja al auto hacia afuera.
// Auto: vmax (velocidad tope), acel (aceleración por paso), giro (velocidad de lado con el volante a tope), agarre (qué tan rápido responde).
// Barreras: a cada lado hay bordillo, tierra y una barrera (guardarraíl, baranda del puente o muro de pits); quien la golpea, choca.
export const MAPAS = [
// pits: lista de [entrada, caja, salida] en la recta que sigue a la curva 3 (la meta está en 0). Se entra por la derecha.
// vueltas: largo de la carrera. Las vueltas son cortas (unos 11 s) para que 5 quepan en los 90 s de una partida.
// zonas: [desde (fracción de la vuelta), escenario]. El dibujo arma cada escenario (torres, puerto, puente, barrio, sierra).
  { id: 'costa', nombre: 'COSTA', tramos: [[2000, 0], [2000, 28], [1400, 0], [2000, -34], [1200, 0], [2200, 24], [3000, 0], [1700, -26]],
    zonas: [[0, 'torres'], [0.26, 'puerto'], [0.55, 'puente'], [0.76, 'barrio']], cielo: 'atardecer', vueltas: 5, pits: [[11000, 12300, 13600]] },
  { id: 'montana', nombre: 'MONTAÑA', tramos: [[1800, 0], [2000, 48], [1600, -52], [2000, 40], [3000, 0], [2000, -44], [1600, 56], [1500, -30]],
    zonas: [[0, 'sierra'], [0.5, 'desierto']], cielo: 'amanecer', vueltas: 5, pits: [[7600, 8900, 10200]] },
  { id: 'noche', nombre: 'NOCHE', tramos: [[2200, 0], [2000, -30], [1400, 0], [2200, 40], [1200, 0], [2000, -28], [3000, 0], [1500, 30]],
    zonas: [[0, 'torres'], [0.38, 'barrio'], [0.68, 'puente']], cielo: 'noche', vueltas: 5, pits: [[11200, 12500, 13800]] },
];
export const AUTOS = [
  { id: 'ligero', nombre: 'LIGERO', vmax: 24, acel: 0.5, giro: 23, agarre: 0.17, color: '#2EE6E6', lema: 'ÁGIL Y FIRME' },
  { id: 'neon', nombre: 'NEÓN', vmax: 27, acel: 0.38, giro: 19, agarre: 0.12, color: '#FFD23C', lema: 'EQUILIBRADO' },
  { id: 'pesado', nombre: 'PESADO', vmax: 30, acel: 0.28, giro: 17, agarre: 0.1, color: '#FF3C96', lema: 'RÁPIDO, DIFÍCIL DE DOMAR' },
];
export const largoMapa = (m) => m.tramos.reduce((s, t) => s + t[0], 0);
// Curva del mapa en la distancia d (el mapa se repite).
export function curvaEn(m, d) {
  let r = d % largoMapa(m);
  for (const [largo, curva] of m.tramos) { if (r < largo) return curva; r -= largo; }
  return 0;
}
// Escenario en la distancia d según las zonas del mapa.
export function zonaEn(m, d) {
  const f = (d % largoMapa(m)) / largoMapa(m); let z = m.zonas[0][1];
  for (const [desde, nombre] of m.zonas) if (f >= desde) z = nombre;
  return z;
}
// Rumbo acumulado (para que el sol y la ciudad se muevan en las curvas).
export function rumboEn(m, d) {
  const L = largoMapa(m); let r = d % L, s = Math.floor(d / L) * m.tramos.reduce((a, t) => a + t[0] * t[1], 0);
  for (const [largo, curva] of m.tramos) { const k = Math.min(largo, r); s += k * curva; r -= k; if (r <= 0) break; }
  return s;
}

// Dónde está la barrera de cada escenario (distancia al centro de la ruta; el bordillo termina en 1120).
export const BARRERA = { torres: 1600, puerto: 1600, puente: 1150, barrio: 1600, sierra: 1700, desierto: 1700 };
export const PIT_IN = 1190, PIT_ANCHO = 960; // carril de pits: de la orilla exterior del bordillo hacia afuera
// Forma del carril de pits en la distancia d (0 fuera, 1 completo): se abre y se cierra en 900 de largo.
export function formaPits(m, d) {
  const L = largoMapa(m), f = ((d % L) + L) % L;
  const sv = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
  for (const [ent, , sal] of m.pits) if (f > ent && f < sal) return sv((f - ent) / 900) * (1 - sv((f - (sal - 900)) / 900));
  return 0;
}
// Pits en la distancia d (el de esa parte de la vuelta) o null.
export function pitsEn(m, d) {
  const L = largoMapa(m), f = ((d % L) + L) % L;
  for (const p of m.pits) if (f > p[0] - 3200 && f < p[2] + 900) return p;
  return null;
}
// Barrera del lado (-1 izquierda, 1 derecha) en la distancia d. A la derecha, el muro de pits la reemplaza donde hay carril de pits.
export function barrera(m, d, lado) {
  const b = BARRERA[zonaEn(m, d)];
  return lado > 0 ? Math.max(b, PIT_IN + PIT_ANCHO * formaPits(m, d)) : b;
}
// Dónde empieza la curva número n (1, 2, 3…) de la vuelta: ahí va el aviso de gasolina de la curva 3.
export function inicioCurva(m, n) {
  let d = 0, k = 0;
  for (const [largo, curva] of m.tramos) { if (curva) { k += 1; if (k === n) return d; } d += largo; }
  return 0;
}
