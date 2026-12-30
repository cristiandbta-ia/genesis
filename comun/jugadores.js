// Jugadores por juego: avisa que empezó una partida, con o sin cuenta, para contar a cada persona una sola vez en 12 meses.
// Sin cuenta se usa el código al azar que ya guarda este teléfono; no se manda nada más. Al público solo le llega el total.
import { cuenta, guardado, fechaLocal } from './genesis.js';

const CLAVE = 'genesis.conto'; // { salto: { d: '2026-12-30', c: 1 } }: último día avisado; c = con cuenta
export function codigoDelTelefono() {
  let v = guardado.leer('genesis.visitante', '');
  if (!v) { v = `v${Math.floor(Math.random() * 1e12).toString(36).padStart(5, '0')}`; guardado.escribir('genesis.visitante', v); }
  return v;
}
async function mandar(cuerpo) {
  try { const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: 'jugo', ...cuerpo }) }); const j = await r.json(); return Boolean(j && j.ok); } catch (_) { return false; }
}
export async function jugo(juego) {
  const l = guardado.leer(CLAVE, {}); const a = l[juego]; const hoy = fechaLocal(); const con = Boolean(cuenta.actual());
  if (a && (con ? a.c && a.d === hoy : a.c || a.d === hoy)) return; // ya se contó hoy, o en este teléfono ya jugó con su cuenta
  if (await mandar({ juego, equipo: codigoDelTelefono() })) guardado.escribir(CLAVE, { ...guardado.leer(CLAVE, {}), [juego]: { d: hoy, c: con ? 1 : 0 } });
}
// Al entrar a la cuenta: lo jugado antes como invitado en este teléfono ya es de la cuenta y no se cuenta doble.
export async function juntarConCuenta() {
  if (!cuenta.actual() || !await mandar({ equipo: codigoDelTelefono() })) return;
  const l = guardado.leer(CLAVE, {}); for (const k of Object.keys(l)) l[k].c = 1; guardado.escribir(CLAVE, l);
}

// ---------- Cifras del Salón ----------
let pedidas = null;
export const cifras = () => pedidas || (pedidas = fetch('/api/tabla?tipo=juegos').then((r) => r.json()).then((j) => (j && j.activa ? j : null)).catch(() => null));
const n = (x) => Number(x).toLocaleString('es-MX');
export const textoJugadores = (x) => `${n(x)} ${x === 1 ? 'jugador' : 'jugadores'}`;
const PERSONA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.500" r="4.200"/><path d="M4 20.500c0-4.300 3.400-7 8-7s8 2.700 8 7"/></svg>';
const RAYO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 2.500 5 13.500h6l-1 8 9-11.500h-6.200Z"/></svg>';
// «👤 12  ⚡ 3»: jugadores de 12 meses y Hype. Sin datos, no sale nada.
export function nodoCifras(c) {
  if (!c || (!c.jugadores && !c.hype)) return null;
  const caja = document.createElement('span'); caja.className = 'cifras-juego'; caja.setAttribute('role', 'text');
  const partes = [];
  for (const [v, icono, t] of [[c.jugadores, PERSONA, textoJugadores(c.jugadores)], [c.hype, RAYO, `${n(c.hype)} Hype`]]) if (v) { const s = document.createElement('span'); s.innerHTML = icono; const b = document.createElement('b'); b.textContent = n(v); s.append(b); s.title = t; caja.append(s); partes.push(t); }
  caja.setAttribute('aria-label', partes.join(', ')); return caja;
}
export const notaCifras = (d) => {
  const desde = d && d.invitadosDesde ? new Date(d.invitadosDesde).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : null;
  return `Jugadores distintos en los últimos 12 meses. ${desde ? `Quienes juegan sin cuenta se suman desde el ${desde}.` : 'Por ahora solo cuentan quienes tienen cuenta.'}`;
};
