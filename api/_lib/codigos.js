// Canjear un código. Lo que se cobra y se aparta va en un solo paso en la base (canjear_codigo, supabase/testers.sql): dos canjes a la vez
// no pasan del límite de usos y, si algo falla, no queda un código gastado sin su bono. La XP se suma después en el progreso y cada código
// queda anotado ahí (cont.canjes): si esa parte falla, volver a canjearlo entrega solo lo que faltó.
import { sb } from './supabase.js';
import { cambiar, SIN_CAMBIO } from './progreso.js';
import { leerMonedas } from './monedas.js';
import { otorgar } from '../../comun/progreso.js';
import { DIAS } from '../../comun/testers.js';

const INTENTOS = 15; // fallidos al día
const NO = {
  no_existe: 'Ese código no existe.', vencido: 'Ese código ya venció.', agotado: 'Ese código ya se agotó.', repetido: 'Ya canjeaste este código.',
  sin_creador: 'Este código da diamantes, que son de creadores. Date de alta en Perfil › Creadores y canjéalo de nuevo.',
  nino: 'Las cuentas de niño no participan en la semana de prueba.', ya_tester: 'Ya estás en tu semana de prueba. Guarda este código para cuando termine.',
};
// Devuelve { estado, cuerpo } para responder tal cual, o { hecho } con lo que ganó.
export async function canjear(u, b, fecha) {
  const codigo = String(b.codigo || '').toUpperCase().replace(/\s+/g, '');
  const fallos = (s) => (s.cont.codigoFecha === fecha ? s.cont.codigoFallos || 0 : 0);
  const no = (estado, error) => ({ estado, cuerpo: { error } });
  // El intento se aparta antes de probar el código: muchos a la vez tampoco pasan del tope. Si el código era bueno, se devuelve.
  const aparte = await cambiar(u, (s) => { if (fallos(s) >= INTENTOS) return SIN_CAMBIO; s.cont.codigoFallos = fallos(s) + 1; s.cont.codigoFecha = fecha; return null; });
  if (aparte.r === SIN_CAMBIO) return no(429, 'Demasiados intentos hoy. Vuelve a intentar mañana.');
  if (!/^[A-Z0-9-]{4,24}$/.test(codigo)) return no(400, NO.no_existe);
  const devolver = (s) => { if (s.cont.codigoFecha === fecha) s.cont.codigoFallos = Math.max(0, fallos(s) - 1); };
  let c;
  try { await leerMonedas(u); /* deja lista su fila de monedas */ c = await sb('rpc/canjear_codigo', { method: 'POST', body: JSON.stringify({ p_codigo: codigo, p_usuario: u.id, p_acepto: b.acepto === true }) }); }
  catch (e) { await cambiar(u, devolver); throw e; }
  if (c.estado === 'no_existe') return no(400, NO.no_existe);
  if (c.estado === 'aviso') { await cambiar(u, devolver); return { estado: 200, cuerpo: { activo: true, aviso: true, dias: DIAS, monedas: c.monedas, xp: c.xp, doradas: c.doradas } }; }
  const repetido = c.estado === 'repetido';
  if (c.estado !== 'ok' && !(repetido && c.xp !== null)) { await cambiar(u, devolver); return no(400, NO[c.estado] || NO.no_existe); }
  const hecho = await cambiar(u, (s) => {
    devolver(s);
    if ((s.cont.canjes || {})[codigo]) return repetido ? null : { xp: 0, insignias: [], detalle: [] }; // otro teléfono suyo lo entregó primero
    s.cont.canjes = { ...(s.cont.canjes || {}), [codigo]: fecha };
    if (c.fin && Date.parse(c.fin) > Date.now()) s.cont.tester = c.fin;
    s.xp += c.xp; const r = otorgar(s, ['codigo'], fecha); r.xp += c.xp;
    r.detalle = [[`Código ${codigo}`, c.xp], ...(c.monedas ? [[`+${c.monedas} de plata`, 0]] : []), ...(c.doradas ? [[`+${c.doradas} ${c.doradas === 1 ? 'moneda dorada extra' : 'monedas doradas extra'}`, 0]] : []), ...(c.diamantes ? [[`+${c.diamantes} ${c.diamantes === 1 ? 'diamante' : 'diamantes'} en Creadores`, 0]] : [])];
    return r;
  });
  if (!hecho.r) return no(400, NO.repetido); // ya tenía todo
  return { hecho, tester: hecho.s.cont.tester || null };
}
