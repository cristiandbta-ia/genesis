// Testers: qué hacen durante su semana de prueba. Se registra solo si canjearon un código de tester y aceptaron el aviso (comun/testers.js).
// Tablas y funciones: supabase/testers.sql. Mientras no existan, nada se registra y lo demás funciona igual.
//   POST /api/creadores  { accion: 'tester-reporte', grupo }  → códigos, grupos y el reporte (solo fundadores)
//                        { accion: 'tester-crear', … }        → una tanda de códigos al azar de un solo uso (solo fundadores)
//   POST /api/progreso   { accion: 'rastro', cosas }          → el uso que junta el teléfono del tester (comun/rastro.js)
//                        { accion: 'tester-salir' }           → deja la prueba: ya no se registra nada; conserva su bono
import { randomInt } from 'node:crypto';
import { sb } from './supabase.js';
import { permisosDe } from './permisos.js';
import { cambiar } from './progreso.js';
import { MAX_CODIGOS } from '../../comun/testers.js';

const falta = (e) => e && (e.estado === 404 || /PGRST20[245]|42883|42P01|42703/.test(JSON.stringify(e.detalle || '')));

// Hasta cuándo se registra a esta cuenta, o null.
export async function semanaDeTester(id) {
  try { const [t] = await sb(`testers?select=fin&usuario_id=eq.${id}&salio=is.null&fin=gt.${new Date().toISOString()}&order=fin.desc&limit=1`); return t ? t.fin : null; } catch { return null; }
}
// cosas: [{ t, c, s, n }]. La base vuelve a revisar que su semana siga abierta. Si falla, no detiene nada.
export async function anotar(id, cosas) {
  try { return (await sb('rpc/anotar_tester', { method: 'POST', body: JSON.stringify({ p_usuario: id, p_cosas: cosas }) })) || null; } catch { return null; }
}
// Lo que pasa en el servidor (una partida que terminó, una calificación). El progreso ya dice si es tester: a los demás no les cuesta nada.
export const esTester = (s) => Boolean(s && s.cont && Date.parse(s.cont.tester) > Date.now());
export const anotarSi = (u, s, t, c) => (esTester(s) ? anotar(u.id, [{ t, c, n: 1 }]) : null);

const entero = (x, max) => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(max, Math.round(Number(x)))) : 0);
export async function rastro(u, cosas) {
  const l = (Array.isArray(cosas) ? cosas : []).filter((x) => x && ['seccion', 'juego'].includes(x.t) && /^[a-z0-9-]{1,40}$/.test(x.c)).slice(0, 40).map((x) => ({ t: x.t, c: x.c, s: entero(x.s, 600), n: entero(x.n, 100) }));
  return anotar(u.id, l);
}
export async function salir(u) {
  await sb(`testers?usuario_id=eq.${u.id}&salio=is.null&fin=gt.${new Date().toISOString()}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ salio: new Date().toISOString() }) });
  await cambiar(u, (s) => { delete s.cont.tester; });
}

// Sin letras ni números que se confundan al dictarlos (0 y O, 1, I y L). 31^8 combinaciones: no se adivinan.
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const parte = () => Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
export const codigoAlAzar = () => `TEST-${parte()}-${parte()}`;
const texto = (x, max) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, max);

export async function testers(req, res, u) {
  const b = req.body || {};
  if (!(await permisosDe(u)).fundador) return res.status(403).json({ error: 'Solo los fundadores ven a los testers.' });
  try {
    if (b.accion === 'tester-crear') {
      const grupo = texto(b.grupo, 40); if (!grupo) return res.status(400).json({ error: 'Ponle nombre al grupo.' });
      const apodos = String(b.apodos || '').split('\n').map((x) => texto(x, 40)).filter(Boolean);
      const n = apodos.length || Math.round(Number(b.cuantos) || 0);
      if (!(n >= 1 && n <= MAX_CODIGOS)) return res.status(400).json({ error: `Crea de 1 a ${MAX_CODIGOS} códigos a la vez.` });
      const vence = /^\d{4}-\d{2}-\d{2}$/.test(b.vence || '') ? `${b.vence}T23:59:59-06:00` : null;
      if (vence && !(Date.parse(vence) > Date.now())) return res.status(400).json({ error: 'Esa fecha ya pasó.' });
      const da = { monedas: entero(b.monedas, 500), xp: entero(b.xp, 2000), doradas: entero(b.doradas, 5) };
      const codigos = new Set(); while (codigos.size < n) codigos.add(codigoAlAzar());
      const filas = [...codigos].map((codigo, k) => ({ codigo, tipo: 'tester', grupo, descripcion: apodos[k] || null, ...da, usos_max: 1, vence, creado_por: u.id }));
      await sb('codigos', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(filas) });
      return res.status(200).json({ activo: true, codigos: filas.map((x) => ({ codigo: x.codigo, apodo: x.descripcion })) });
    }
    if (b.accion === 'tester-reporte') {
      const grupo = texto(b.grupo, 40) || null;
      const [codigos, filas] = await Promise.all([
        sb('codigos?select=codigo,grupo,descripcion,monedas,xp,doradas,usos,usos_max,vence,activo,creado&tipo=eq.tester&order=creado.desc&limit=500'),
        sb('rpc/reporte_testers', { method: 'POST', body: JSON.stringify({ p_grupo: grupo }) }),
      ]);
      return res.status(200).json({ activo: true, grupos: [...new Set(codigos.map((x) => x.grupo).filter(Boolean))], codigos: grupo ? codigos.filter((x) => x.grupo === grupo) : codigos, testers: filas });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) {
    if (falta(e)) return res.status(200).json({ activo: true, pendiente: true });
    return res.status(200).json({ activo: false, error: 'No se pudo. Inténtalo de nuevo.' });
  }
}
