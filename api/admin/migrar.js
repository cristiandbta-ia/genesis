// TEMPORAL: aplica supabase/esquema.sql en la base de datos. Solo corre en vistas previas
// (protegidas por Vercel) y se borra en cuanto el esquema quede aplicado.
import { readFileSync } from 'node:fs';
import pg from 'pg';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.VERCEL_ENV !== 'preview') return res.status(404).json({ error: 'No disponible' });
  const cadena = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!cadena) return res.status(503).json({ error: 'Sin base de datos' });
  const sql = readFileSync(new URL('../../supabase/esquema.sql', import.meta.url), 'utf8');
  const u = new URL(cadena); u.searchParams.delete('sslmode'); u.searchParams.delete('supa');
  const cliente = new pg.Client({ connectionString: u.toString(), ssl: { rejectUnauthorized: false } });
  try {
    await cliente.connect();
    await cliente.query(sql);
    const t = await cliente.query("select table_name from information_schema.tables where table_schema = 'public' order by 1");
    return res.status(200).json({ ok: true, tablas: t.rows.map((x) => x.table_name) });
  } catch (err) {
    return res.status(500).json({ ok: false, error: String(err.message || err) });
  } finally { try { await cliente.end(); } catch {} }
}
