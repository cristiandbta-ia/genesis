// La puerta de la zona de guild: sin cuenta no se entra. Lo decide el servidor, no la pantalla: si no reconoce tu sesión responde 401
// y aquí no se descarga ni se abre nada del club.
import { cuenta } from '../genesis.js';
import { guardarVuelta } from '../volver.js';

/** { pasa: true, cuenta } o { pasa: false, por: 'invitado' | 'nino' | 'error', texto }. */
export async function revisaPuerta() {
  try {
    const h = await cuenta.cabeceras(); const r = await fetch('/api/progreso?grupos=1', { headers: h, cache: 'no-store' }); const j = await r.json().catch(() => ({}));
    if (r.status === 401) return { pasa: false, por: 'invitado' };
    if (!r.ok || !j.activo) return { pasa: false, por: 'error', texto: j.error || 'No se pudo abrir la puerta. Inténtalo de nuevo.' };
    if (j.nino) return { pasa: false, por: 'nino' };
    return { pasa: true, grupos: j };
  } catch (_) { return { pasa: false, por: 'error', texto: 'Sin conexión. Inténtalo de nuevo.' }; }
}
const nodo = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };
export function pintaPuerta(raiz, { por, texto }) {
  const c = nodo('section', 'club-puerta'); const t = { invitado: ['Aquí viven las guilds', 'Entra con tu cuenta para inscribirte en una o crear la tuya.'], nino: ['Guilds', 'Las cuentas de niño no entran a las guilds por ahora.'], error: ['La puerta no abrió', texto] }[por];
  c.append(nodo('h1', '', t[0]), nodo('p', 'sub', t[1])); const b = nodo('div', 'club-botones');
  const enlace = (texto_, clase) => { const a = nodo('a', clase, texto_); a.href = '/#perfil'; a.onclick = () => guardarVuelta(); return a; };
  if (por === 'invitado') b.append(enlace('Iniciar sesión', 'boton'), enlace('Crear cuenta', 'boton secundario')); else if (por === 'error') { const x = nodo('button', 'boton', 'Intentar de nuevo'); x.type = 'button'; x.onclick = () => location.reload(); b.append(x); } else { const a = nodo('a', 'boton', 'Volver al Salón'); a.href = '/'; b.append(a); }
  c.append(b); raiz.append(c);
}
