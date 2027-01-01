// Revista de Génesis · lo poco que corre en el navegador: anuncios de la casa, copiar prompts y compartir.
// Las páginas ya llegan completas del servidor; esto solo suma comodidad.
import { banner } from './anuncios.js';
import { cuenta, esNinos } from './genesis.js';

const esCuentaDeNino = () => esNinos() || (((cuenta.actual() || {}).perfil || {}).tipo === 'nino');

// Publicidad: nunca en cuentas de niño. Hoy son anuncios de la casa (config/anuncios.json).
for (const a of document.querySelectorAll('.rv-anuncio')) {
  if (esCuentaDeNino()) { a.remove(); continue; }
  const c = a.querySelector('.rv-anuncio-cuerpo');
  banner(c).then((hay) => { if (hay) a.classList.add('con-anuncio'); }).catch(() => {});
}

// En el teléfono las secciones se deslizan: la elegida queda a la vista.
{ const nav = document.querySelector('.rv-nav'); const x = nav && nav.querySelector('.activo'); if (x) nav.scrollLeft = x.offsetLeft - nav.offsetLeft - (nav.clientWidth - x.offsetWidth) / 2; }

// Copiar los prompts del devlog.
for (const b of document.querySelectorAll('.rv-copiar')) {
  b.addEventListener('click', async () => {
    const t = (b.parentElement.querySelector('pre') || {}).textContent || '';
    try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado'; }
    catch { b.textContent = 'Selecciona y copia'; }
    setTimeout(() => { b.textContent = 'Copiar'; }, 2000);
  });
}

// Compartir el artículo.
for (const b of document.querySelectorAll('.rv-compartir-boton')) {
  b.addEventListener('click', async () => {
    const datos = { title: b.dataset.titulo || document.title, url: location.href.split('#')[0] };
    try {
      if (navigator.share) await navigator.share(datos);
      else { await navigator.clipboard.writeText(datos.url); b.textContent = 'Enlace copiado'; setTimeout(() => { b.textContent = 'Compartir'; }, 2000); }
    } catch (_) {}
  });
}
