// Acceso al servidor de Supabase por su API REST, solo desde funciones del servidor.
// Las claves viven en las variables de entorno de Vercel (integración de Supabase).
const url = () => process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const clave = () => process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const hayBaseDeDatos = () => Boolean(url() && clave());

export async function sb(ruta, opciones = {}) {
  const r = await fetch(`${url()}/rest/v1/${ruta}`, {
    ...opciones,
    headers: { apikey: clave(), Authorization: `Bearer ${clave()}`, 'Content-Type': 'application/json', ...(opciones.headers || {}) },
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  const texto = await r.text();
  return texto ? JSON.parse(texto) : null;
}
