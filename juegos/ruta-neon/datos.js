// Ruta Neón · datos de mapas y autos. Solo números: agregar un mapa o un auto no toca las reglas.
// Mapa: tramos [largo, curva]. La curva va de -60 (izquierda) a 60 (derecha) y empuja al auto hacia afuera.
// Auto: vmax (velocidad tope), acel (aceleración por paso), agarre (qué tan rápido cambia de carril).
export const MAPAS = [
  { id: 'costa', nombre: 'COSTA', tramos: [[6000, 0], [5000, 28], [4000, 0], [5000, -34], [3000, 0], [6000, 22], [4000, -22]], pasto: ['#2f1e52', '#33215a'], ruta: ['#4a2f7a', '#523584'], sol: '#FF3DCB' },
  { id: 'montana', nombre: 'MONTAÑA', tramos: [[3000, 0], [3500, 48], [2500, -52], [3000, 36], [2500, 0], [3500, -44], [2500, 56], [3000, -30]], pasto: ['#1d2a4a', '#213052'], ruta: ['#3a3f7a', '#434886'], sol: '#FF8A1F' },
];
export const AUTOS = [
  { id: 'ligero', nombre: 'LIGERO', vmax: 34, acel: 0.7, agarre: 78, color: '#2EE6E6' },
  { id: 'pesado', nombre: 'PESADO', vmax: 42, acel: 0.38, agarre: 52, color: '#FF3DCB' },
];
export const largoMapa = (m) => m.tramos.reduce((s, t) => s + t[0], 0);
// Curva del mapa en la distancia d (el mapa se repite).
export function curvaEn(m, d) {
  let r = d % largoMapa(m);
  for (const [largo, curva] of m.tramos) { if (r < largo) return curva; r -= largo; }
  return 0;
}
