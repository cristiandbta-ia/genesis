// «Promociona tu juego» · manda la postulación de un colega. Necesita cuenta de Genesis (adulta).
import { cuenta } from './genesis.js';

const f = document.getElementById('f-promo');
const aviso = document.getElementById('promo-aviso');
const sesion = document.getElementById('promo-sesion');
const decir = (t) => { aviso.textContent = t; aviso.classList.toggle('oculto', !t); };

const perfil = (cuenta.actual() || {}).perfil;
if (perfil) sesion.textContent = perfil.tipo === 'nino' ? 'Las cuentas de niño no pueden postular juegos.' : `Postulas como ${perfil.nombre_visible || perfil.nombre || 'tu cuenta'}. Te avisamos aquí en Genesis.`;
else { sesion.textContent = ''; const a = document.createElement('a'); a.href = '/#perfil'; a.textContent = 'Entra o crea tu cuenta en Perfil'; sesion.append(a, ' para postular tu juego.'); }

if (f) f.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (!cuenta.actual()) { decir('Primero entra a tu cuenta de Genesis en Perfil.'); return; }
  const d = new FormData(f);
  const datos = { accion: 'rev-promo-postular', pide: d.getAll('pide'), donde: d.getAll('donde'), derechos: d.get('derechos') === 'on', material: d.get('material') === 'on', honesta: d.get('honesta') === 'on' };
  for (const k of ['juego', 'estudio', 'pais', 'genero', 'etapa', 'lanzamiento', 'precio', 'tienda', 'enlaces', 'redes', 'trailer', 'prensa', 'descripcion', 'edad', 'copia']) datos[k] = String(d.get(k) || '');
  const b = f.querySelector('button[type=submit]'); b.disabled = true;
  try {
    const r = await fetch('/api/biblioteca', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(datos) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'No se pudo enviar.');
    f.reset(); decir('¡Listo! El equipo revisa tu juego y te avisa aquí en Genesis.');
  } catch (e) { decir(e.message); }
  b.disabled = false;
});
