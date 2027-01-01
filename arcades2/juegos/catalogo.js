// Génesis · catálogo de máquinas del salón. Lo leen el salón, las máquinas y el servidor.
// toque: cómo se reparte un toque en la pantalla del juego.
//   'mitades' → izquierda -1, derecha 1 · 'uno' → 1 · 'tablero' → carril y franja tocados (Ritmo)
// version: versión actual de las reglas. Las repeticiones guardan su versión y se ven con las reglas
// con que se jugaron (juegos/<id>/v1/). nitido: el lienzo va al doble de pixeles. rankeable: entra a la Gran Tabla y admite la moneda dorada.
// El orden de esta lista es el que se ve en todo el sitio: Salto va primero.
export const JUEGOS = [
  {
    id: 'salto', nombre: 'Salto', genero: 'Corredor', lema: 'Seis mundos y un solo dedo', color: '--a2', version: 6, rankeable: true, sinLimite: true, nitido: true,
    ayuda: 'Toca para saltar; otra vez en el aire, doble salto. Borde rojo: esquívalo. Borde dorado: písalo.',
    toque: 'uno', controles: [{ etiqueta: 'SALTAR', accion: 1, aria: 'Saltar' }],
  },
  {"id": "ruta-neon", "nombre": "Persever Z", "genero": "Carreras", "lema": "Rebasa a 30 autos y gana la copa", "propia": true, "color": "--a1", "version": 4, "rankeable": false, "sinLimite": true, "ayuda": "Tres carreras al azar, 30 autos y una copa. Pégate atrás para juntar rebufo y ahorrar gasolina, rebasa para cargar el nitro y para en pits. Gana neones, compra autos y vístelos en tu garaje.", "miniatura": "/cristiandbta-ia/genesis/revision-portada/arcades2/comun/img/juegos/ruta-neon.jpg", "toque": "mitades", "controles": [{"etiqueta": "◀", "accion": -1, "aria": "Mover a la izquierda", "soltar": 110}, {"etiqueta": "FRENO", "accion": 3, "aria": "Freno ligero: iguala la velocidad del auto de adelante", "soltar": 4, "palanca": "izquierda", "teclas": ["ArrowDown", "s", "S"]}, {"etiqueta": "NITRO", "accion": 2, "aria": "Nitro; en la cuenta, arrancar; en pits, salir", "palanca": true}, {"etiqueta": "▶", "accion": 1, "aria": "Mover a la derecha", "soltar": 110}], "palanca": {"niveles": 8, "centro": 110, "curva": 1.9}, "toqueHasta": 0.68, "kit": 2},
  {
    id: 'carrera', nombre: 'Carrera', genero: 'Velocidad', lema: 'Esquiva y junta fichas', color: '--a1', version: 3, rankeable: true, sinLimite: true,
    ayuda: 'Junta fichas y esquiva todo lo demás. Al tercer choque se acaba.',
    toque: 'mitades', controles: [{ etiqueta: '◀', accion: -1, aria: 'Mover a la izquierda' }, { etiqueta: '▶', accion: 1, aria: 'Mover a la derecha' }],
  },
  {
    id: 'torre', nombre: 'Torre', genero: 'Puntería', lema: 'Apila lo más alto que puedas', color: '--acento', version: 2, rankeable: true,
    ayuda: 'Toca para soltar el bloque justo encima del anterior. Tres exactos seguidos lo hacen más ancho.',
    toque: 'uno', controles: [{ etiqueta: 'SOLTAR', accion: 1, aria: 'Soltar el bloque' }],
  },
  {
    id: 'meteoros', nombre: 'Meteoros', genero: 'Disparos', lema: 'Defiende tu nave', color: '--a3', version: 2, rankeable: true, sinLimite: true,
    ayuda: 'Tu nave dispara sola: tú muévela. Guarda las bombas para la lluvia de meteoros.', acostado: true,
    toque: 'mitades', controles: [{ etiqueta: '◀', accion: -1, aria: 'Mover a la izquierda' }, { etiqueta: 'BOMBA', accion: 2, aria: 'Usar bomba' }, { etiqueta: '▶', accion: 1, aria: 'Mover a la derecha' }],
  },
  {
    id: 'ritmo', nombre: 'Ritmo', genero: 'Música', lema: 'Sigue la canción', color: '--a1', version: 4, rankeable: true, sinLimite: true,
    ayuda: 'Toca cada nota cuando llegue a la línea. En las largas, mantén presionado. Si se te escapan, pierdes energía.',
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

// ---------- Meses (hora de Ciudad de México, UTC−6 todo el año) ----------
// Cuándo empieza un mes AAAA-MM y a qué mes pertenece un momento.
export const inicioDeMes = (mes) => `${mes}-01T06:00:00Z`;
export const mesDeMomento = (t) => new Date(Date.parse(t) - 6 * 36e5).toISOString().slice(0, 7);
// La semana de una fecha, ¿cruza de un mes a otro? Devuelve el día 1 que cae adentro (nunca es lunes) o null.
// Con esa clave se guarda la segunda marca de esa semana (api/partida/enviar.js).
export function cruceDeMes(fecha) {
  const lunes = semanaDe(fecha); const d = new Date(`${lunes}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 6);
  const dia1 = `${d.toISOString().slice(0, 7)}-01`;
  return dia1 > lunes ? dia1 : null;
}
// Con qué fecha se anota en «premios_semana» el premio de un mes: su día 1, o el 2 si el 1 es lunes, para no chocar con el de una semana.
export const claveDeMes = (mes) => (semanaDe(`${mes}-01`) === `${mes}-01` ? `${mes}-02` : `${mes}-01`);
