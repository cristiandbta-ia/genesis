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

// Descerebrados y Mazmorras Maker empezaron a avisar el 30 dic 2026, pero guardan en el teléfono las partidas que ya se jugaron ahí.
// Si dicen que hubo alguna, esa persona se cuenta la próxima vez que abre Génesis. Sin esa prueba no se suma a nadie.
const YA_JUGO = {
  descerebrados: ['descerebrados.v1', (h) => h.batallas > 0],
  mazmorras: ['mazmorras-maker-1', (h) => h.descensos > 0 || h.bajas > 0],
};
let pedidas = null;
export async function contarDeAntes() {
  let nuevos = false;
  for (const [juego, [clave, jugoAntes]] of Object.entries(YA_JUGO)) {
    const g = guardado.leer(clave, null); const h = g && g.hoja;
    if (h && jugoAntes(h) && !guardado.leer(CLAVE, {})[juego]) { await jugo(juego); nuevos = true; }
  }
  if (nuevos) pedidas = null; // la tarjeta vuelve a pedir su cifra
  return nuevos;
}

// ---------- Cifras del Salón ----------
export const cifras = () => pedidas || (pedidas = fetch('/api/tabla?tipo=juegos').then((r) => r.json()).then((j) => (j && j.activa ? j : null)).catch(() => null));
const n = (x) => Number(x).toLocaleString('es-MX');
// Con palabras y en pasado: el ícono de una persona se leía como «gente conectada ahora», y «jugadores» ya dice en la tarjeta cuántos caben.
const yaJugaron = (x) => (x === 1 ? 'ya jugó' : 'ya jugaron');
const RAYO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 2.500 5 13.500h6l-1 8 9-11.500h-6.200Z"/></svg>';
// «12 ya jugaron  ⚡ 3»: personas de 12 meses y Hype. Sin datos, no sale nada.
export function nodoCifras(c) {
  if (!c || (!c.jugadores && !c.hype)) return null;
  const caja = document.createElement('span'); caja.className = 'cifras-juego'; caja.setAttribute('role', 'text');
  const partes = []; const dato = (v, texto) => { const s = document.createElement('span'); const b = document.createElement('b'); b.textContent = n(v); s.append(b); s.title = texto; caja.append(s); partes.push(texto); return s; };
  const OPC = new URLSearchParams(location.search).get('op');
  const IC = { control: '<svg viewBox="0 0 24 24"><path d="M7.500 7h9a5 5 0 0 1 4.900 4l1 5a2.600 2.600 0 0 1-4.600 2l-1.800-2.500H8L6.200 18a2.600 2.600 0 0 1-4.600-2l1-5a5 5 0 0 1 4.900-4Z"/><path d="M8 9.700v3.600M6.200 11.500h3.600M15 10.300h.01M17.300 12.600h.01"/></svg>', grupo: '<svg viewBox="0 0 24 24"><circle cx="8.500" cy="8" r="3.700"/><path d="M2 19.500c0-3.800 2.800-6 6.500-6s6.500 2.200 6.500 6"/><path d="M19 7v7M15.500 10.500h7"/></svg>', bandera: '<svg viewBox="0 0 24 24"><path d="M5 21.500V3.500M5 4.500h13.500l-3 4.200 3 4.300H5"/></svg>' };
  if (OPC && IC[OPC] && c.jugadores) { dato(c.jugadores, 'x').insertAdjacentHTML('afterbegin', IC[OPC]); }
  else if (c.jugadores) dato(c.jugadores, `${n(c.jugadores)} ${yaJugaron(c.jugadores)}`).append(yaJugaron(c.jugadores));
  if (c.hype) dato(c.hype, `${n(c.hype)} Hype`).insertAdjacentHTML('afterbegin', RAYO);
  caja.setAttribute('aria-label', partes.join(', ')); return caja;
}
export const NOTA_CIFRAS = 'Personas que ya jugaron cada juego en los últimos 12 meses.';
