// Las armas de Génesis: un solo lugar con los datos de todas. Lo usan el servidor (qué armas tiene una cuenta) y las páginas.
// Un arma se gana con Logros y no se guarda aparte: se calcula de los que la cuenta ya tiene, así se entrega una sola vez y no se puede
// inventar, repetir ni vender. En la cuenta solo viven cuál lleva puesta (s.vitrina.arma) y su nivel (s.armas[id].nivel).
// Para agregar una: su entrada aquí, su dibujo plano en comun/armas-dibujo.js y su modelo 3D en comun/perfil3d/arma.js, con el mismo id.
import { RAREZAS } from './progreso.js';

export const NIVEL_MAX = 5;
export const ARMAS = [
  {
    id: 'espada-astral', nombre: 'Espada Astral', tipo: 'espada', rareza: 'epica', historia: 'Forjada con la luz de tres máquinas del salón.',
    logros: ['carrera-plata', 'salto-plata', 'torre-plata', 'meteoros-plata', 'ritmo-plata'], cuantos: 3, como: 'Gana plata en 3 de las 5 máquinas.',
  },
];
export const armaPorId = (id) => ARMAS.find((a) => a.id === id) || null;
export const nombreRareza = (id) => (RAREZAS.find(([k]) => k === id) || ['', ''])[1];

const lleva = (s, a) => a.logros.filter((l) => s && s.insignias && s.insignias[l]).length;
const nivelDe = (s, id) => Math.max(1, Math.min(NIVEL_MAX, Math.floor(Number(s && s.armas && s.armas[id] && s.armas[id].nivel)) || 1));
// Las armas de una cuenta, listas para mostrarse. «icono» es para páginas abiertas desde antes, que no conocen los dibujos.
export const armasDe = (s) => ARMAS.filter((a) => lleva(s, a) >= a.cuantos).map((a) => ({ id: a.id, nombre: a.nombre, icono: '⚔️', rareza: a.rareza, nivel: nivelDe(s, a.id), descripcion: a.historia }));
// La siguiente que puede ganar y cuánto lleva, o null si ya las tiene todas.
export function armaSiguiente(s) {
  const a = ARMAS.find((x) => lleva(s, x) < x.cuantos);
  return a ? { id: a.id, nombre: a.nombre, como: a.como, llevas: lleva(s, a), de: a.cuantos } : null;
}
