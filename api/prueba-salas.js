// TEMPORAL: prueba las salas contra Supabase Realtime de verdad (dos conexiones, mensajes de ida y vuelta). Se quita después.
import { conectar } from '../comun/tiempo-real.js';
export default async function handler(req, res) {
  const cfg = { url: process.env.SUPABASE_URL, clave: process.env.SUPABASE_ANON_KEY };
  const tema = `genesis-prueba-${Date.now()}`;
  const recibidos = { a: [], b: [] };
  const t0 = Date.now();
  try {
    const a = await conectar(tema, (ev, d) => recibidos.a.push([ev, d, Date.now() - t0]), null, cfg);
    const b = await conectar(tema, (ev, d) => recibidos.b.push([ev, d, Date.now() - t0]), null, cfg);
    const unido = Date.now() - t0;
    b.enviar('hola', { id: 'b' });
    for (let k = 0; k < 20; k += 1) { a.enviar('tic', { n: k, h: k * 5 }); await new Promise((r) => setTimeout(r, 80)); }
    await new Promise((r) => setTimeout(r, 1500));
    a.cerrar(); b.cerrar();
    const orden = recibidos.b.filter((x) => x[0] === 'tic').map((x) => x[1].n);
    return res.status(200).json({ unido_ms: unido, a_recibio: recibidos.a.length, b_recibio_tics: orden.length, en_orden: orden.every((n, i) => n === i), primero_ms: recibidos.b[0] && recibidos.b[0][2], ejemplo: recibidos.a[0] });
  } catch (e) { return res.status(500).json({ error: String(e && e.message || e), recibidos }); }
}
