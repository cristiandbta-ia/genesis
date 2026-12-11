// TEMPORAL: prueba de punta a punta contra Supabase en la vista previa (máquinas nuevas, marcas, reto,
// Gran Tabla y repeticiones del servidor) y luego borra todo lo que creó.
import cuenta from '../cuenta.js';
import iniciar from '../partida/iniciar.js';
import enviar from '../partida/enviar.js';
import tabla from '../tabla.js';
import repeticion from '../repeticion.js';
import { simular } from '../../juegos/motor.js';
import { SIMS } from '../_lib/juegos.js';
import { sb, authAdmin } from '../_lib/supabase.js';

const llamar = async (fn, req) => {
  const r = { code: 200, body: null, setHeader() {} };
  r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; };
  await fn({ headers: {}, query: {}, ...req }, r); return { code: r.code, body: r.body };
};
// Busca movimientos que den puntos en esta semilla (prueba simple: varios intentos al azar con semilla fija).
function jugarBien(juego, semilla, minimo = 1) {
  const sim = SIMS[juego]; let mejor = null; let r = 7;
  const azar = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  for (let k = 0; k < 30; k += 1) {
    const e = sim.crear(semilla); const ent = [];
    while (!e.fin) { let a = 0; if (azar() < 0.08) a = sim.ACCIONES[Math.floor(azar() * sim.ACCIONES.length)]; if (a) ent.push([e.paso, a]); sim.avanzar(e, a); }
    if (!mejor || e.puntos > mejor.puntos) mejor = { entradas: ent, puntos: e.puntos };
    if (mejor.puntos >= minimo + k) break;
  }
  return mejor;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.VERCEL_ENV !== 'preview') return res.status(404).json({ error: 'No disponible' });
  const pasos = []; let id = null;
  const nota = (nombre, ok, extra) => pasos.push({ nombre, ok: Boolean(ok), ...(extra ? { extra } : {}) });
  const correo = `claude.prueba.${Date.now()}@prueba.invalid`; const nombre = 'PruebaClaude2';
  try {
    const c = await llamar(cuenta, { method: 'POST', query: { accion: 'crear' }, body: { nombre, correo, clave: 'clave-de-prueba-123' } });
    nota('crear cuenta', c.code === 200 && c.body.sesion, { code: c.code, error: c.body.error });
    if (c.code !== 200) throw new Error('sin cuenta');
    const auth = { authorization: `Bearer ${c.body.sesion.access_token}` };
    id = (await sb(`perfiles?select=id&nombre_visible=eq.${nombre}`))[0]?.id;

    // Partidas libres en cada máquina: la marca de la semana entra a la Gran Tabla.
    for (const juego of Object.keys(SIMS)) {
      const a = await llamar(iniciar, { method: 'POST', headers: auth, body: { juego, modo: 'libre' } });
      const j = jugarBien(juego, a.body.semilla, 3);
      const v = await llamar(enviar, { method: 'POST', headers: auth, body: { token: a.body.token, entradas: j.entradas, puntos: j.puntos } });
      nota(`${juego}: marca guardada`, v.body.valido && v.body.guardado && v.body.mejora, { puntos: j.puntos, r: v.body });
      const t = await llamar(tabla, { method: 'GET', query: { juego } });
      const fila = t.body.filas && t.body.filas.find((f) => f.nombre_visible === nombre);
      nota(`${juego}: aparece en la Gran Tabla de la semana`, t.body.activa && fila && fila.puntos === j.puntos, t.body);
      if (fila) {
        const rp = await llamar(repeticion, { method: 'GET', query: { de: 'marcas', id: String(fila.id) } });
        const igual = rp.code === 200 && rp.body.juego === juego && Number(rp.body.semilla) === a.body.semilla && simular(SIMS[juego], Number(rp.body.semilla), rp.body.entradas).puntos === j.puntos;
        nota(`${juego}: la repetición del servidor da los mismos puntos`, igual, { code: rp.code });
      }
    }
    // Una partida peor no reemplaza la marca.
    const b = await llamar(iniciar, { method: 'POST', headers: auth, body: { juego: 'torre', modo: 'libre' } });
    const peor = await llamar(enviar, { method: 'POST', headers: auth, body: { token: b.body.token, entradas: [], puntos: simular(SIMS.torre, b.body.semilla, []).puntos } });
    nota('marca peor no reemplaza', peor.body.valido && peor.body.mejora === false && peor.body.anterior > 0, peor.body);
    // Invitado: válido pero no guarda.
    const gi = await llamar(iniciar, { method: 'POST', body: { juego: 'salto', modo: 'libre' } });
    const gv = await llamar(enviar, { method: 'POST', body: { token: gi.body.token, entradas: [], puntos: simular(SIMS.salto, gi.body.semilla, []).puntos } });
    nota('invitado validado sin guardar', gv.body.valido && gv.body.aviso === 'invitado', gv.body);

    // Reto del día con cuenta.
    const r1 = await llamar(iniciar, { method: 'POST', headers: auth, body: { juego: 'fichas', modo: 'reto' } });
    const jr = jugarBien(r1.body.juego, r1.body.semilla, 3);
    const e1 = await llamar(enviar, { method: 'POST', headers: auth, body: { token: r1.body.token, entradas: jr.entradas, puntos: jr.puntos } });
    nota(`reto (${r1.body.juego}) guardado`, e1.body.valido && e1.body.guardado, e1.body);
    const tr = await llamar(tabla, { method: 'GET' });
    const fr = tr.body.filas && tr.body.filas.find((f) => f.nombre_visible === nombre);
    nota('aparece en la Gran Tabla del reto', tr.body.activa && tr.body.juego === r1.body.juego && fr && fr.puntos === jr.puntos, tr.body);
    if (fr) { const rp = await llamar(repeticion, { method: 'GET', query: { de: 'retos', id: String(fr.id) } }); nota('repetición del reto', rp.code === 200 && rp.body.puntos === jr.puntos, { code: rp.code }); }
    const r2 = await llamar(iniciar, { method: 'POST', headers: auth, body: { modo: 'reto' } });
    nota('segundo reto del día bloqueado', r2.code === 409, { code: r2.code });
    const inflado = await llamar(enviar, { method: 'POST', headers: auth, body: { token: r1.body.token, entradas: jr.entradas, puntos: jr.puntos + 99 } });
    nota('puntaje inflado rechazado', inflado.body.valido === false);
  } catch (err) {
    nota('error', false, String(err.message || err));
  } finally {
    try {
      if (id) { await sb(`retos?usuario_id=eq.${id}`, { method: 'DELETE' }); await sb(`marcas?usuario_id=eq.${id}`, { method: 'DELETE' }); await authAdmin(`admin/users/${id}`, { method: 'DELETE' }); }
      const resto = await sb(`perfiles?select=id&nombre_visible=eq.${nombre}`);
      const marcas = id ? await sb(`marcas?select=id&usuario_id=eq.${id}`) : [];
      nota('limpieza', !resto.length && !marcas.length);
    } catch (e) { nota('limpieza', false, String(e.message || e)); }
  }
  return res.status(200).json({ todo_bien: pasos.every((p) => p.ok), pasos });
}
