// Datos públicos para que el navegador abra las salas en línea (Supabase Realtime).
// La clave pública (anon) está hecha para vivir en el navegador; las reglas de acceso protegen las tablas.
export default function handler(req, res) {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const clave = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  res.setHeader('Cache-Control', 's-maxage=300');
  if (!url || !clave) return res.status(503).json({ error: 'Las salas en línea no están disponibles ahora.' });
  return res.status(200).json({ url, clave });
}
