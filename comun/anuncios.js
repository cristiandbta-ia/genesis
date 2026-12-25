// Genesis · capa de anuncios propia. Los juegos y páginas nunca hablan con una red de anuncios:
// hablan con este módulo. Hoy muestra anuncios de la casa; mañana se conecta una red aquí mismo.
// Se prenden y se apagan en todo Genesis con «activo» en config/anuncios.json.
// Nunca se carga en el sitio de niños ni durante el reto de moneda dorada.
import { cuenta } from './genesis.js';
let config = null;
const PARA_TODOS = ['Todo público', '7 años o más', '10 años o más'];
async function leerConfig() {
  if (config) return config;
  try { const r = await fetch('/config/anuncios.json', { cache: 'no-store' }); config = await r.json(); }
  catch (_) { config = { activo: false }; }
  if (!config.activo) return config;
  // Juegos de colegas en «Promociona tu juego»: entran a la rotación marcados «Promocionado».
  // Si el juego no es para todo público, solo se muestra a cuentas de adulto.
  try {
    const adulto = (((cuenta.actual() || {}).perfil || {}).tipo) === 'adulto';
    const r = await fetch('/api/biblioteca?revista=_promos');
    const { promos = [] } = r.ok ? await r.json() : {};
    const extra = promos.filter((p) => adulto || PARA_TODOS.includes(p.edad))
      .map((p) => ({ titulo: p.juego, texto: p.texto, boton: 'Ver juego', enlace: `/revista/promocionados#promo-${p.id}`, promocionado: true }));
    config.casa = [...(config.casa || []), ...extra, ...extra]; // pesan el doble que los de la casa mientras dura su promoción
  } catch (_) {}
  return config;
}
const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];

// Devuelve true si puso un anuncio.
export async function banner(contenedor) {
  const c = await leerConfig();
  if (!c.activo || !c.banner || !contenedor) return false;
  const a = elegir(c.casa || []);
  if (!a) return false;
  contenedor.textContent = '';
  const t = document.createElement('span'); t.textContent = `${a.promocionado ? 'Promocionado · ' : ''}${a.titulo}: ${a.texto}`;
  contenedor.appendChild(t);
  if (a.enlace) { const l = document.createElement('a'); l.href = a.enlace; l.textContent = a.boton; contenedor.appendChild(l); }
  return true;
}

// Pausa comercial entre partidas libres. Devuelve una promesa que se resuelve al cerrarla.
export async function pausaComercial(partidasDeLaVisita) {
  const c = await leerConfig();
  if (!c.activo || !c.cada_partidas || partidasDeLaVisita % c.cada_partidas !== 0) return;
  const a = elegir(c.casa || []);
  if (!a) return;
  return new Promise((listo) => {
    const capa = document.createElement('div'); capa.className = 'capa'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-label', 'Pausa comercial');
    const t = document.createElement('div'); t.className = 'tarjeta';
    const e = document.createElement('p'); e.className = 'etiqueta'; e.textContent = a.promocionado ? 'PAUSA COMERCIAL · PROMOCIONADO' : 'PAUSA COMERCIAL · DE LA CASA';
    const h = document.createElement('p'); h.style.fontWeight = '700'; h.style.fontSize = '18px'; h.textContent = a.titulo;
    const p = document.createElement('p'); p.textContent = a.texto;
    const b = document.createElement('button'); b.className = 'boton'; b.disabled = true;
    let s = c.segundos_para_saltar || 3; b.textContent = `Seguir en ${s}`;
    const reloj = setInterval(() => { s -= 1; if (s <= 0) { clearInterval(reloj); b.disabled = false; b.textContent = 'Seguir'; } else b.textContent = `Seguir en ${s}`; }, 1000);
    b.onclick = () => { capa.remove(); listo(); };
    const extra = []; if (a.enlace && a.promocionado) { const l = document.createElement('a'); l.href = a.enlace; l.textContent = a.boton || 'Ver'; extra.push(l); }
    t.append(e, h, p, ...extra, b); capa.appendChild(t); document.body.appendChild(capa);
  });
}
