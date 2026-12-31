// Al terminar de ver una partida dorada: quién la jugó, con su avatar y nombre que abren su perfil, y «Seguir».
// No sale en tus partidas ni en las de cuentas de niño. Sin cuenta, invita a entrar y al volver sigues en la misma partida.
import { cuenta, esNinos } from './genesis.js';
import { avatarSVG } from './avatar.js';
import { conIcono, ICONO_SEGUIR, ICONO_SIGUIENDO } from './iconos-persona.js';
import { enlaceEntrar } from './volver.js';

const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos.filter(Boolean)); return n; };
async function api(cuerpo, ruta = '/api/progreso') {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error || !j.activo) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.'); return j;
}
// Devuelve el cuadro listo para poner, o null si no toca.
export async function cuadroSeguir(id) {
  if (!id || esNinos()) return null;
  const yo = (cuenta.actual() || {}).perfil; if (yo && (yo.id === id || yo.tipo === 'nino')) return null;
  let p; try { p = (await api(null, `/api/progreso?publico=${encodeURIComponent(id)}`)).perfil; } catch (_) { return null; }
  if (!p || p.mio || p.nino) return null;
  const cara = el('span', { className: 'seguir-avatar' }); cara.innerHTML = avatarSVG(p.avatar, p.id); cara.setAttribute('aria-hidden', 'true');
  const quien = el('a', { className: 'seguir-quien', href: `/jugador/?u=${p.id}` }, cara, el('strong', { textContent: p.nombre })); quien.setAttribute('aria-label', `Ver el perfil de ${p.nombre}`);
  const aviso = el('p', { className: 'sub' }); aviso.setAttribute('role', 'status');
  let boton;
  if (cuenta.actual()) {
    boton = el('button', { type: 'button' });
    const pinta = () => { boton.className = `boton con-icono${p.sigo ? ' secundario siguiendo' : ''}`; conIcono(boton, p.sigo ? ICONO_SIGUIENDO : ICONO_SEGUIR, p.sigo ? 'Siguiendo' : 'Seguir'); boton.setAttribute('aria-label', p.sigo ? `Siguiendo a ${p.nombre}. Toca para dejar de seguir` : `Seguir a ${p.nombre}`); };
    pinta();
    boton.addEventListener('click', async () => { boton.disabled = true; aviso.textContent = ''; try { await api({ accion: 'seguir', id: p.id, seguir: !p.sigo }); p.sigo = !p.sigo; pinta(); } catch (err) { aviso.textContent = err.message; } boton.disabled = false; });
  } else boton = conIcono(enlaceEntrar('', 'boton secundario con-icono'), ICONO_SEGUIR, 'Entra para seguir');
  return el('div', { className: 'seguir-fin' }, quien, boton, aviso);
}
