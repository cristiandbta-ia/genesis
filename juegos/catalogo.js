// Genesis · catálogo de máquinas del salón. Lo leen el salón, las máquinas y el servidor.
// toque: cómo se reparte un toque en la pantalla del juego.
//   'mitades' → izquierda -1, derecha 1 · 'uno' → 1 · 'tercios' → 1, 2, 3
export const JUEGOS = [
  {
    id: 'fichas', nombre: 'Fichas', genero: 'Atrapar', color: '--a1',
    ayuda: 'Muévete entre carriles: atrapa fichas (+1) y estrellas (+5). Tres piedras y se acaba.',
    toque: 'mitades', controles: [{ etiqueta: '◀', accion: -1, aria: 'Mover a la izquierda' }, { etiqueta: '▶', accion: 1, aria: 'Mover a la derecha' }],
  },
  {
    id: 'salto', nombre: 'Salto', genero: 'Corredor', color: '--a2',
    ayuda: 'Toca para saltar; en el aire, toca otra vez para el doble salto. +1 por obstáculo, +3 por moneda. Un golpe y se acaba.',
    toque: 'uno', controles: [{ etiqueta: 'SALTAR', accion: 1, aria: 'Saltar' }],
  },
  {
    id: 'torre', nombre: 'Torre', genero: 'Apilar', color: '--acento',
    ayuda: 'Toca para soltar el bloque. Lo que sobra se cae. +1 por piso, +3 si cae exacto; tres exactos seguidos lo ensanchan.',
    toque: 'uno', controles: [{ etiqueta: 'SOLTAR', accion: 1, aria: 'Soltar el bloque' }],
  },
  {
    id: 'meteoros', nombre: 'Meteoros', genero: 'Disparos', color: '--a3',
    ayuda: 'Tu nave dispara sola: muévela de carril. Meteoro chico +1, mediano +3, grande +5. Tienes 3 escudos; el rayo cian da triple disparo.',
    toque: 'mitades', controles: [{ etiqueta: '◀', accion: -1, aria: 'Mover a la izquierda' }, { etiqueta: '▶', accion: 1, aria: 'Mover a la derecha' }],
  },
  {
    id: 'ritmo', nombre: 'Ritmo', genero: 'Ritmo', color: '--a1',
    ayuda: 'Toca el carril cuando la nota cruce la línea. Exacto +3, bien +1; cada 10 seguidas sube el multiplicador (hasta ×4).',
    toque: 'tercios', controles: [{ etiqueta: 'I', accion: 1, aria: 'Carril izquierdo' }, { etiqueta: 'C', accion: 2, aria: 'Carril del centro' }, { etiqueta: 'D', accion: 3, aria: 'Carril derecho' }],
  },
];

export const juegoPorId = (id) => JUEGOS.find((j) => j.id === id) || null;

// El reto de la moneda dorada cambia de máquina cada día (misma para todos).
export function juegoDelDia(fecha) {
  const dias = Math.floor(Date.parse(`${fecha}T00:00:00Z`) / 86400000);
  return JUEGOS[((dias % JUEGOS.length) + JUEGOS.length) % JUEGOS.length].id;
}

// Lunes de la semana de una fecha AAAA-MM-DD: las marcas de la Gran Tabla son semanales.
export function semanaDe(fecha) {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
