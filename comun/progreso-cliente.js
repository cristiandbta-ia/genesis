// Génesis · progreso en el teléfono: con cuenta lo guarda el servidor; sin cuenta, este teléfono (y pasa a la cuenta al entrar).
// También dibuja los premios al terminar una partida: experiencia, nivel e insignias nuevas.
import { guardado, cuenta, fechaLocal } from './genesis.js';
import { avisarProgreso } from './avisos.js';
import { estadoVacio, nivelDe, etapaDe, registrarPartida, registrarEnLinea, registrarVisita, registrarActividad, otorgar, porId } from './progreso.js';

const CLAVE = 'genesis.progreso';
const POR_UNIR = 'genesis.por-unir'; // lo ganado sin cuenta, ya apartado para la cuenta que entró (genesis.js)
// Insignias de la versión anterior (se guardaban en 'genesis.logros') → nuevas.
const ANTERIORES = { primera: 'primera', dorada: 'dorada', 'carrera-5': 'carrera-bronce', 'carrera-10': 'carrera-plata', 'meteoros-3': 'meteoros-bronce', 'meteoros-bomba': 'meteoros-bomba', 'torre-30': 'torre-bronce', equipo: 'equipo', duelo: 'duelo' };
export function local() {
  let s = guardado.leer(CLAVE, null);
  if (!s) {
    s = estadoVacio();
    const viejas = Object.keys(guardado.leer('genesis.logros', {})).map((id) => ANTERIORES[id]).filter(Boolean);
    if (viejas.length) otorgar(s, viejas, fechaLocal());
    guardado.escribir(CLAVE, s);
  }
  return { ...estadoVacio(), ...s };
}
const guardarLocal = (s) => guardado.escribir(CLAVE, s);
const resumen = (s, r, xp0) => ({ xp: r.xp, detalle: r.detalle, insignias: r.insignias, antes: nivelDe(xp0), ahora: nivelDe(s.xp), total: s.xp, delTelefono: true });

async function servidor(cuerpo) {
  const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) });
  const j = await r.json(); return j && j.activo && !j.sinCuenta ? j : null;
}
const conCuenta = () => Boolean(cuenta.actual());

// Partida arcade sin cuenta (con cuenta la cuenta el servidor al validar la partida).
export function partidaLocal(juego, e, modo, sinMonedas, entradas) {
  const s = local(); const xp0 = s.xp; const d = new Date();
  const r = registrarPartida(s, { juego, e, modo, fecha: fechaLocal(d), hora: d.getHours(), sinMonedas, entradas });
  guardarLocal(s); return resumen(s, r, xp0);
}
export async function enLinea(datos) {
  if (conCuenta()) { try { const j = await servidor({ accion: 'enlinea', datos }); if (j) return j; } catch (_) {} }
  const s = local(); const xp0 = s.xp; const d = new Date();
  const r = registrarEnLinea(s, { ...datos, fecha: fechaLocal(d), hora: d.getHours() }); guardarLocal(s); return resumen(s, r, xp0);
}
async function actividadSola(que) {
  if (conCuenta()) { try { const j = await servidor({ accion: 'actividad', que }); if (j) return j; } catch (_) {} }
  const s = local(); const xp0 = s.xp; const r = registrarActividad(s, que, fechaLocal()); guardarLocal(s); return resumen(s, r, xp0);
}
// Fuera de una partida, lo ganado se avisa arriba de la pantalla (experiencia, insignias y nivel).
export async function actividad(que) { const r = await actividadSola(que); avisarProgreso(r); return r; }
// Una vez al día: la visita da XP según la racha.
async function visitaSola() {
  const hoy = fechaLocal(); if (guardado.leer('genesis.visita-dia', '') === hoy) return null;
  guardado.escribir('genesis.visita-dia', hoy);
  if (conCuenta()) { try { const j = await servidor({ accion: 'visita' }); if (j) return j; } catch (_) {} }
  const s = local(); const xp0 = s.xp; const r = registrarVisita(s, hoy); guardarLocal(s); return resumen(s, r, xp0);
}
export async function visitaDelDia() { const r = await visitaSola(); avisarProgreso(r); return r; }
// Al entrar a la cuenta: lo ganado sin cuenta pasa a la cuenta (una vez).
// Los niveles que ya tenía aquí sin cuenta ya los vio: solo se festeja lo que suba de ahí.
export async function unirAlEntrar() {
  const invitado = guardado.leer(POR_UNIR, null) || local();
  let r = null; try { r = await servidor({ accion: 'unir', invitado }); } catch (_) {}
  if (r) guardado.escribir(POR_UNIR, null); // ya pasó; sin señal, se queda esperando en su cuenta
  if (r && r.antes && r.xp > 0) { const n = nivelDe(invitado.xp || 0); r.yaVisto = true; if (n.nivel > r.antes.nivel) r.antes = n; }
  avisarProgreso(r); return r;
}
// Avisa a la cuenta que ya vio su nivel de ahora, para no festejarlo otra vez en otro dispositivo.
export async function guardarNivelVisto() {
  try { await fetch('/api/progreso', { method: 'POST', keepalive: true, headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: 'nivel-visto' }) }); } catch (_) {}
}
export async function leer() {
  if (conCuenta()) {
    try { const r = await fetch('/api/progreso', { headers: await cuenta.cabeceras() }); const j = await r.json(); if (j.activo && !j.sinCuenta) return { ...j, deCuenta: true }; } catch (_) {}
  }
  const s = local(); const n = nivelDe(s.xp);
  return { xp: s.xp, ...n, etapa: etapaDe(n.nivel), insignias: s.insignias, racha: s.rachaVisita, rachaJuego: s.rachaJuego, porJuego: s.porJuego, ultimos: s.ultimos || [], deCuenta: false };
}

// ---------- Hype del Salón ----------
// Juegos a los que diste Hype: es gratis. Con cuenta se guarda en ella, entra a tu wishlist y da experiencia una vez por juego;
// sin cuenta, se queda en este teléfono y pasa a la cuenta al entrar.
const CLAVE_HYPE = 'genesis.hype';
export const hypeLocal = () => { const l = guardado.leer(CLAVE_HYPE, []); return Array.isArray(l) ? l : []; };
const guardarHypeLocal = (juego, dar) => guardado.escribir(CLAVE_HYPE, [...new Set([...hypeLocal().filter((x) => x !== juego), ...(dar ? [juego] : [])])]);
// { salon: los de «Muy pronto», todos }
export async function hypes() {
  const mios = hypeLocal(); if (!conCuenta()) return { salon: mios, todos: mios };
  let r = null; try { r = await leer(); } catch (_) {}
  if (!r || !r.deCuenta) return { salon: mios, todos: mios };
  let salon = r.hype || []; let otros = r.hypeJuegos || []; const faltan = [];
  for (const id of mios) if (!salon.includes(id) && !otros.includes(id)) { const x = await darHype(id); if (x) { salon = x.hype; otros = x.hypeJuegos; } else faltan.push(id); }
  guardado.escribir(CLAVE_HYPE, faltan);
  return { salon, todos: [...new Set([...salon, ...otros])] };
}
// Da (o quita) tu Hype. Devuelve null si no se pudo, o { deCuenta, xp, hype, hypeJuegos }.
export async function darHype(juego, dar = true) {
  if (conCuenta()) { try { const r = await servidor({ accion: 'hype', juego, dar }); if (!r || !r.ok) return null; if (r.xp) avisarProgreso(r); return { ...r, deCuenta: true }; } catch (_) { return null; } }
  guardarHypeLocal(juego, dar); return hypeLocal().includes(juego) === dar ? { deCuenta: false, xp: 0 } : null;
}
// Cierra el aviso de «ya salió completo» sin quitar tu Hype.
export async function cerrarAvisoHype(juego) {
  if (conCuenta()) { try { const r = await servidor({ accion: 'hype', juego, cerrar: true }); return Boolean(r && r.ok); } catch (_) { return false; } }
  guardarHypeLocal(juego, false); return true;
}
export function gustoVisto(juego) { if (conCuenta()) servidor({ accion: 'gusto-visto', juego }).catch(() => {}); }

// ---------- Premios al terminar ----------
const el = (tag, props = {}, hijos = []) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos); return n; };
export const COLOR_DIFICULTAD = { 1: 'var(--suave)', 2: '#2EE6E6', 3: 'var(--acento)', 4: '#FF3DCB', 5: '#FF8A1F', 6: '#FFD84A' };
export function medalla(b, ganada = true) {
  const m = el('span', { className: `medalla${ganada ? '' : ' bloqueada'}` });
  m.style.setProperty('--color', COLOR_DIFICULTAD[b.dificultad] || 'var(--suave)');
  m.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="3"/><path d="M20 8l3.5 7.2 7.9 1.1-5.7 5.6 1.3 7.9L20 26.1l-7 3.7 1.3-7.9-5.7-5.6 7.9-1.1z" fill="currentColor"/></svg>';
  return m;
}
// r = { xp, detalle, insignias, antes, ahora }. Dibuja el resumen con animación: XP que cuenta, barra de nivel e insignias.
export function mostrarPremios(contenedor, r) {
  if (!contenedor || !r || (!r.xp && !(r.insignias || []).length)) return;
  const viejo = contenedor.querySelector('.premios'); if (viejo) viejo.remove();
  const caja = el('div', { className: 'premios' }); caja.setAttribute('aria-live', 'polite');
  const cifra = el('span', { className: 'xp-cifra', textContent: '+0 XP' });
  const etiqueta = el('span', { className: 'xp-nivel', textContent: `Nivel ${r.antes.nivel}` });
  const barra = el('span', { className: 'xp-barra' }, [el('span', { className: 'xp-relleno' })]);
  caja.append(el('div', { className: 'xp-fila' }, [etiqueta, cifra]), barra);
  if ((r.detalle || []).length) caja.append(el('p', { className: 'xp-detalle', textContent: r.detalle.map(([t, v]) => `${t} +${v}`).join(' · ') }));
  const lista = el('div', { className: 'premios-insignias' }); caja.append(lista);
  contenedor.append(caja);
  const relleno = barra.firstChild; const pct = (n) => `${Math.round((100 * n.dentro) / n.paraSubir)}%`;
  relleno.style.width = pct(r.antes);
  // Cuenta la XP y llena la barra; si sube de nivel, la barra se completa y vuelve a empezar.
  let k = 0; const pasos = 24;
  const tic = setInterval(() => {
    k += 1; cifra.textContent = `+${Math.round((r.xp * k) / pasos)} XP`;
    if (k >= pasos) {
      clearInterval(tic);
      if (r.ahora.nivel > r.antes.nivel) { relleno.style.width = '100%'; setTimeout(() => { etiqueta.textContent = `¡Nivel ${r.ahora.nivel}!`; etiqueta.classList.add('subio'); relleno.style.transition = 'none'; relleno.style.width = '0%'; requestAnimationFrame(() => { relleno.style.transition = ''; relleno.style.width = pct(r.ahora); }); }, 450); }
      else relleno.style.width = pct(r.ahora);
    }
  }, 30);
  (r.insignias || []).forEach((b, i) => {
    const fila = el('div', { className: 'premio' }, [medalla(b), el('span', { className: 'premio-texto' }, [el('strong', { textContent: b.nombre }), el('small', { textContent: b.como })]), el('span', { className: 'premio-xp', textContent: `+${b.xp} XP` })]);
    fila.style.animationDelay = `${0.6 + i * 0.35}s`; lista.append(fila);
  });
  if ((r.insignias || []).length) lista.prepend(el('p', { className: 'etiqueta premios-titulo', textContent: r.insignias.length === 1 ? 'LOGRO NUEVO' : `${r.insignias.length} LOGROS NUEVOS` }));
}
export { porId };
