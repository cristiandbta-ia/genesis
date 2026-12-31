// Cifras de cada juego: cuántas personas distintas lo jugaron en los últimos 12 meses (con o sin cuenta) y cuántas cuentas le dieron Hype.
// La tabla y sus funciones están en supabase/jugadores.sql. Mientras no existan, solo se cuentan las cuentas, con lo que ya guarda su progreso.
import { sb } from './supabase.js';
import { huella } from './firma.js';
import { JUEGOS, idActual } from '../../juegos/catalogo.js';
import { MULTI } from '../../multi/catalogo.js';

const IDS = new Set([...JUEGOS, ...MULTI].map((j) => j.id));
export const esJuego = (id) => typeof id === 'string' && IDS.has(id);
const CODIGO = /^v[0-9a-z]{4,20}$/; // el código al azar del teléfono (genesis.visitante)
const falta = (e) => e && (e.estado === 404 || /PGRST202|42883|42P01/.test(JSON.stringify(e.detalle || '')));

// Alguien empezó una partida. Sin juego: solo pasa a la cuenta lo que ese teléfono jugó como invitado. Devuelve si quedó anotado.
export async function anotarJugador(u, juego, codigo) {
  const invitado = CODIGO.test(String(codigo || '')) ? huella(`jugador:${codigo}`) : null;
  if ((juego && !esJuego(juego)) || (!u && (!juego || !invitado))) return false;
  try { return (await sb('rpc/anotar_jugador', { method: 'POST', body: JSON.stringify({ p_juego: juego || null, p_invitado: invitado, p_usuario: u ? u.id : null }) })) === 'ok'; }
  catch { return false; }
}

const PAGINA = 1000;
async function desdeProgreso() {
  const jug = {}; const hype = {}; const suma = (t, k) => { if (esJuego(k)) t[k] = (t[k] || 0) + 1; };
  for (let i = 0; i < 20; i += 1) {
    const filas = await sb(`progreso?select=p:estado->porJuego,a:estado->cont->hypeSalon,b:estado->cont->hypeJuegos&order=usuario_id.asc&limit=${PAGINA}&offset=${i * PAGINA}`);
    for (const f of filas) {
      for (const k of new Set(Object.entries(f.p || {}).filter(([, v]) => v && v.partidas > 0).map(([x]) => idActual(x)))) suma(jug, k);
      for (const k of new Set([...Object.keys(f.a || {}), ...Object.keys(f.b || {})])) suma(hype, k);
    }
    if (filas.length < PAGINA) break;
  }
  return { jug, hype };
}
// Cuántas personas juegan cada juego ahora: su última señal tiene menos de 3 minutos (la página avisa cada 2). Cada una cuenta solo en el más reciente.
// Una sola señal no basta: quien se suma por partidas de antes también la manda, sin estar jugando.
const AHORA = 3 * 60e3;
async function jugandoAhora() {
  const filas = await sb(`jugadores_juego?select=juego,persona,primera,ultima&ultima=gt.${new Date(Date.now() - AHORA).toISOString()}&order=ultima.desc&limit=1000`);
  const vistas = new Set(); const t = {};
  for (const f of filas) if (esJuego(f.juego) && !vistas.has(f.persona) && Date.parse(f.ultima) - Date.parse(f.primera) > 5000) { vistas.add(f.persona); t[f.juego] = (t[f.juego] || 0) + 1; }
  return t;
}
// { juegos: { salto: { jugadores, hype, ahora } }, invitadosDesde }: «invitadosDesde» es la fecha desde la que también se cuenta a quien juega sin cuenta.
export async function cifrasDeJuegos() {
  const ahora = await jugandoAhora().catch(() => ({}));
  let jug = {}; let hype = {}; let invitadosDesde = null;
  try {
    const [filas, [primera]] = await Promise.all([sb('rpc/cifras_juegos', { method: 'POST', body: '{}' }), sb('jugadores_juego?select=primera&usuario_id=is.null&order=primera.asc&limit=1')]);
    for (const f of filas) if (esJuego(f.juego)) { jug[f.juego] = Number(f.jugadores); hype[f.juego] = Number(f.hype); }
    invitadosDesde = primera ? primera.primera : null;
  } catch (e) { if (!falta(e)) throw e; ({ jug, hype } = await desdeProgreso()); }
  return { juegos: Object.fromEntries([...IDS].map((id) => [id, { jugadores: jug[id] || 0, hype: hype[id] || 0, ahora: ahora[id] || 0 }])), invitadosDesde };
}
