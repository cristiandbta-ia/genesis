// Altas y entradas de cuentas: un correo, una cuenta; nombres sin repetir; freno a los intentos seguidos; y lo que cada quien acepta.
// Las tablas y funciones están en supabase/cuentas.sql. Mientras no existan, el correo y el nombre se revisan leyendo las cuentas
// (sin protección si dos altas llegan en el mismo instante), no hay freno y las comunicaciones por correo salen como «pendiente».
import { sb, authAdmin } from './supabase.js';
import { huella } from './firma.js';

const falta = (e) => Boolean(e) && (e.estado === 404 || /PGRST20[245]|42883|42P01/.test(JSON.stringify(e.detalle || '')));

// A qué buzón llega un correo: sin mayúsculas ni «+etiqueta»; en Gmail tampoco cuentan los puntos. Igual que buzon_de en la base.
export function buzonDe(correo) {
  const [todo, dominio = ''] = String(correo || '').trim().toLowerCase().split('@');
  const usuario = todo.split('+')[0] || todo;
  return ['gmail.com', 'googlemail.com'].includes(dominio) ? `${usuario.replace(/\./g, '') || usuario}@gmail.com` : `${usuario}@${dominio}`;
}
// En una búsqueda por nombre, «_», «%» y «*» valen por cualquier letra: se marcan para que cuenten como lo que son.
export const literal = (x) => encodeURIComponent(String(x).replace(/[\\%_]/g, '\\$&').replace(/\*/g, ''));

// El nombre como se guarda: sin espacios de más y con los acentos en una sola forma (cada teclado los manda distinto).
export const nombreLimpio = (x) => String(x || '').normalize('NFC').replace(/\s+/g, ' ').trim();
// El correo de la cuenta con ese nombre de jugador, sin importar mayúsculas. Solo para entrar: no se le devuelve a nadie.
export async function correoDe(nombre) {
  const [p] = await sb(`perfiles?select=id&nombre_visible=ilike.${literal(nombre)}&limit=1`);
  if (!p) return null;
  const u = await authAdmin(`admin/users/${p.id}`, { method: 'GET' });
  return (u && u.email) || null;
}

const PAGINA = 1000;
async function correoTomado(correo) {
  const mio = buzonDe(correo);
  for (let p = 1; p <= 50; p += 1) {
    const { users = [] } = await authAdmin(`admin/users?page=${p}&per_page=${PAGINA}`, { method: 'GET' });
    if (users.some((x) => x.email && buzonDe(x.email) === mio)) return true;
    if (users.length < PAGINA) return false;
  }
  return false;
}
// ¿Se puede crear esta cuenta? 'ok', 'correo' (ya hay una con ese buzón) o 'nombre' (ya lo usa otro jugador).
export async function altaLibre(correo, nombre) {
  try { return await sb('rpc/alta_libre', { method: 'POST', body: JSON.stringify({ p_correo: correo, p_nombre: nombre }) }); }
  catch (e) { if (!falta(e)) throw e; }
  if (await correoTomado(correo)) return 'correo';
  return (await sb(`perfiles?select=id&nombre_visible=ilike.${literal(nombre)}&limit=1`)).length ? 'nombre' : 'ok';
}
// Crea el perfil y sus monedas. Con la base al día va en un solo paso y vuelve a revisar correo y nombre, por si otra alta llegó a la vez.
export async function crearPerfil(id, correo, nombre, terminos) {
  try { return await sb('rpc/crear_perfil', { method: 'POST', body: JSON.stringify({ p_usuario: id, p_correo: correo, p_nombre: nombre, p_terminos: terminos }) }); }
  catch (e) { if (!falta(e)) throw e; }
  await sb('perfiles', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id, tipo: 'adulto', nombre_visible: nombre }) });
  await sb('monedas', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: id }) });
  return 'ok';
}

// ---------- Freno a los intentos seguidos ----------
// Se cuentan por conexión y, al entrar, también por nombre desde esa conexión. Los nombres son públicos: si a uno le llegan muchos
// intentos de todas partes, cada conexión tiene menos oportunidades con él, pero nunca cero. Así nadie deja a otra persona fuera de su cuenta.
export const TOPES = { crear: [10, 3600], entrar: [60, 900], entrarNombre: [10, 900], entrarPocas: [3, 900], nombreTotal: [40, 900] }; // [veces, segundos]
const ipDe = (req) => { const h = (req && req.headers) || {}; return String(h['x-real-ip'] || h['x-forwarded-for'] || '').split(',')[0].trim(); };
export async function cabe(req, accion, nombre = '') {
  const ip = ipDe(req); if (!ip) return true;
  const uno = async (cual, dato) => {
    const [tope, segundos] = TOPES[cual];
    try { return (await sb('rpc/frenar', { method: 'POST', body: JSON.stringify({ p_clave: `${cual}:${huella(`freno:${dato}`)}`, p_tope: tope, p_segundos: segundos }) })) !== false; }
    catch { return true; } // sin la tabla o sin base, no se frena a nadie
  };
  if (!(await uno(accion, ip))) return false;
  if (accion !== 'entrar') return true;
  const quien = nombre.toLowerCase();
  const [aqui, tranquilo] = [await uno('entrarNombre', `${ip}|${quien}`), await uno('nombreTotal', quien)];
  return aqui && (tranquilo || uno('entrarPocas', `${ip}|${quien}`));
}

// ---------- Comunicaciones oficiales por correo ----------
// { si, version, fecha } de lo último que eligió esta cuenta; { pendiente: true } si la tabla aún no existe.
export async function correosDe(id) {
  try {
    const [x] = await sb(`aceptaciones?select=si,version,creado&usuario_id=eq.${id}&que=eq.correos&order=id.desc&limit=1`);
    return x ? { si: x.si, version: x.version, fecha: x.creado } : { si: false };
  } catch (e) { if (falta(e)) return { si: false, pendiente: true }; throw e; }
}
export async function elegirCorreos(id, si, version) {
  const antes = await correosDe(id);
  if (antes.pendiente || (antes.si === si && (!si || antes.version === version))) return antes; // sin cambio no se suma otro renglón
  await sb('aceptaciones', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: id, que: 'correos', si, version }) });
  return correosDe(id);
}
