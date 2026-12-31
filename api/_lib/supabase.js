// Acceso a Supabase por su API REST, solo desde funciones del servidor.
// Las claves viven en las variables de entorno de Vercel (integración de Supabase).
const url = () => process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const clave = () => process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const clavePublica = () => process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
export const hayBaseDeDatos = () => Boolean(url() && clave());
export const hayCuentas = () => Boolean(url() && clave() && clavePublica());

class ErrorSupabase extends Error { constructor(estado, detalle) { super(`Supabase ${estado}`); this.estado = estado; this.detalle = detalle; } }

async function pedir(ruta, opciones, cabeceras) {
  const r = await fetch(`${url()}${ruta}`, { ...opciones, headers: { 'Content-Type': 'application/json', ...cabeceras, ...(opciones.headers || {}) } });
  const texto = await r.text();
  let cuerpo = null; try { cuerpo = texto ? JSON.parse(texto) : null; } catch { cuerpo = texto; }
  if (!r.ok) throw new ErrorSupabase(r.status, cuerpo);
  return cuerpo;
}

// Base de datos con la llave del servidor (se salta las reglas de acceso: solo para el servidor).
export const sb = (ruta, opciones = {}) => pedir(`/rest/v1/${ruta}`, opciones, { apikey: clave(), Authorization: `Bearer ${clave()}` });

// Mientras la base no tenga la columna «version» (cambio pendiente de aplicar), se lee y se escribe sin ella.
const faltaVersion = (e) => e && e.estado === 400 && JSON.stringify(e.detalle || '').includes('version');
export async function sbConVersion(ruta, opciones = {}) {
  try { return await sb(ruta, opciones); }
  catch (e) {
    if (!faltaVersion(e)) throw e;
    const sinRuta = ruta.replace(/,version(?=[&,]|$)/g, '');
    if (!opciones.body) return sb(sinRuta, opciones);
    const cuerpo = JSON.parse(opciones.body); delete cuerpo.version;
    return sb(sinRuta, { ...opciones, body: JSON.stringify(cuerpo) });
  }
}
// En la base, Carrera también puede aparecer con su nombre viejo (Fichas).
export const filtroJuego = (juego) => (juego === 'carrera' ? 'juego=in.(carrera,fichas)' : `juego=eq.${juego}`);

// Cuentas (Supabase Auth).
export const authAdmin = (ruta, opciones = {}) => pedir(`/auth/v1/${ruta}`, opciones, { apikey: clave(), Authorization: `Bearer ${clave()}` });
export const authPublico = (ruta, opciones = {}) => pedir(`/auth/v1/${ruta}`, opciones, { apikey: clavePublica() });

// Lee el usuario de la cabecera «Authorization: Bearer …». Devuelve null si no hay sesión válida.
export async function usuarioDe(req) {
  const h = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (!m || !hayCuentas()) return null;
  try { return await pedir('/auth/v1/user', { method: 'GET' }, { apikey: clavePublica(), Authorization: `Bearer ${m[1]}` }); }
  catch { return null; }
}

// Almacén de archivos (Supabase Storage) con la llave del servidor.
export const almacen = (ruta, opciones = {}) => pedir(`/storage/v1/${ruta}`, opciones, { apikey: clave(), Authorization: `Bearer ${clave()}` });
export const urlAlmacen = (ruta) => `${url()}/storage/v1${ruta}`;
// Enlace temporal para leer un archivo privado (1 hora).
export async function enlaceLectura(bucket, ruta, segundos = 3600) {
  const r = await almacen(`object/sign/${bucket}/${ruta}`, { method: 'POST', body: JSON.stringify({ expiresIn: segundos }) });
  return urlAlmacen(r.signedURL || r.signedUrl);
}
// Enlace para que el teléfono suba un archivo directo al almacén (sin pasar por el servidor).
export async function enlaceSubida(bucket, ruta) {
  const r = await almacen(`object/upload/sign/${bucket}/${ruta}`, { method: 'POST', body: '{}' });
  return urlAlmacen(r.url);
}
// Archivos de un almacén privado, a través del servidor (nunca con un enlace).
export const subirArchivo = (bucket, ruta, datos, tipo) => almacen(`object/${bucket}/${ruta}`, { method: 'POST', body: datos, headers: { 'Content-Type': tipo, 'x-upsert': 'true' } });
export const borrarArchivos = (bucket, rutas) => almacen(`object/${bucket}`, { method: 'DELETE', body: JSON.stringify({ prefixes: rutas }) });
export async function bajarArchivo(bucket, ruta) {
  const r = await fetch(urlAlmacen(`/object/${bucket}/${ruta}`), { headers: { apikey: clave(), Authorization: `Bearer ${clave()}` } });
  if (!r.ok) throw new ErrorSupabase(r.status, null);
  return Buffer.from(await r.arrayBuffer());
}
