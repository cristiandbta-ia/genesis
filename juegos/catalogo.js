// Genesis · catálogo de máquinas del salón. Lo leen el salón, las máquinas y el servidor.
// toque: cómo se reparte un toque en la pantalla del juego.
//   'mitades' → izquierda -1, derecha 1 · 'uno' → 1 · 'tablero' → carril y franja tocados (Ritmo)
// version: versión actual de las reglas. Las repeticiones guardan su versión y se ven con las reglas
// con que se jugaron (juegos/<id>/v1/). rankeable: entra a la Gran Tabla y admite la moneda dorada.
export const JUEGOS = [
  {"id": "ruta-neon", "nombre": "Ruta Neón", "genero": "Carreras", "color": "--a1", "version": 1, "rankeable": false, "ayuda": "Carrera de 8 autos. Conduce con la palanca: las curvas te empujan afuera y la barrera choca. Rebasa para cargar el nitro; dañado, entra a pits por la derecha. Tu lugar da los puntos.", "toque": "mitades", "controles": [{"etiqueta": "◀", "accion": -1, "aria": "Mover a la izquierda", "soltar": 110}, {"etiqueta": "NITRO", "accion": 2, "aria": "Nitro", "palanca": true}, {"etiqueta": "▶", "accion": 1, "aria": "Mover a la derecha", "soltar": 110}], "palanca": {"niveles": 8, "centro": 110, "curva": 1.9}},
  {
    id: 'carrera', nombre: 'Carrera', genero: 'Carreras', color: '--a1', version: 2, rankeable: true, sinLimite: true,
    ayuda: 'Cambia de carril: atrapa fichas (+1) y esquiva obstáculos. Poderes: escudo, imán y ×2. Cada 20 s sube el nivel y llega algo nuevo. Tres choques y se acaba.',
    toque: 'mitades', controles: [{ etiqueta: '◀', accion: -1, aria: 'Mover a la izquierda' }, { etiqueta: '▶', accion: 1, aria: 'Mover a la derecha' }],
  },
  {
    id: 'salto', nombre: 'Salto', genero: 'Corredor', color: '--a2', version: 1, rankeable: true,
    ayuda: 'Toca para saltar; en el aire, toca otra vez para el doble salto. +1 por obstáculo, +3 por moneda. Un golpe y se acaba.',
    toque: 'uno', controles: [{ etiqueta: 'SALTAR', accion: 1, aria: 'Saltar' }],
  },
  {
    id: 'torre', nombre: 'Torre', genero: 'Apilar', color: '--acento', version: 1, rankeable: true,
    ayuda: 'Toca para soltar el bloque. Lo que sobra se cae. +1 por piso, +3 si cae exacto; tres exactos seguidos lo ensanchan.',
    toque: 'uno', controles: [{ etiqueta: 'SOLTAR', accion: 1, aria: 'Soltar el bloque' }],
  },
  {
    id: 'meteoros', nombre: 'Meteoros', genero: 'Disparos', color: '--a3', version: 2, rankeable: true, sinLimite: true,
    ayuda: 'Tu nave dispara sola: muévela de carril. Guarda bombas (hasta 3) y úsalas en la lluvia de meteoros. El triple disparo llega al empezar cada lluvia. 3 escudos.',
    toque: 'mitades', controles: [{ etiqueta: '◀', accion: -1, aria: 'Mover a la izquierda' }, { etiqueta: 'BOMBA', accion: 2, aria: 'Usar bomba' }, { etiqueta: '▶', accion: 1, aria: 'Mover a la derecha' }],
  },
  {
    id: 'ritmo', nombre: 'Ritmo', genero: 'Ritmo', color: '--a1', version: 3, rankeable: true, sinLimite: true,
    ayuda: 'Toca las notas en la línea (exacto +3, bien +1) o directo mientras bajan (+1). Las largas: tócalas en la línea y mantén presionado. Monedas +5 y la estrella da ×2 por 10 s. La canción sigue y se acelera; si se te escapan notas baja tu energía.',
    toque: 'tablero', controles: [{ etiqueta: 'I', accion: 43, soltar: 49, aria: 'Carril izquierdo' }, { etiqueta: 'C', accion: 44, soltar: 50, aria: 'Carril del centro' }, { etiqueta: 'D', accion: 45, soltar: 51, aria: 'Carril derecho' }],
  },
];

// Fichas pasó a llamarse Carrera: los enlaces y repeticiones viejas siguen funcionando.
export const ALIAS = { fichas: 'carrera' };
export const idActual = (id) => ALIAS[id] || id;
export const juegoPorId = (id) => JUEGOS.find((j) => j.id === idActual(id)) || null;
export const RANKEABLES = JUEGOS.filter((j) => j.rankeable);

// Lunes de la semana de una fecha AAAA-MM-DD: las marcas de la Gran Tabla son semanales.
export function semanaDe(fecha) {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
