// Estrellas de los libros: cómo se ve el promedio y cómo se califica (de 1 a 5, se puede cambiar).
const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos.filter(Boolean)); return n; };
const FORMA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>';
const cuantas = (n) => `${n} ${n === 1 ? 'estrella' : 'estrellas'}`;
let serie = 0;

// El promedio de un libro: cinco estrellas llenas hasta donde va, el número y cuántas personas calificaron.
export function promedio(libro) {
  const { promedio: p = 0, calificaciones: total = 0 } = libro;
  if (!total) return el('p', { className: 'estrellas sub', textContent: 'Sin calificaciones' });
  const lleno = el('span', { className: 'estrellas-llenas', innerHTML: FORMA.repeat(5) }); lleno.style.width = `${(100 * p) / 5}%`;
  const barra = el('span', { className: 'estrellas-barra', innerHTML: FORMA.repeat(5) }, lleno); barra.setAttribute('aria-hidden', 'true');
  const personas = `${total.toLocaleString('es-MX')} ${total === 1 ? 'calificación' : 'calificaciones'}`;
  const numero = el('span', { textContent: `${p.toLocaleString('es-MX', { minimumFractionDigits: 1 })} · ${personas}` }); numero.setAttribute('aria-hidden', 'true');
  return el('p', { className: 'estrellas' }, barra, numero, el('span', { className: 'solo-lector', textContent: `${p} de 5 estrellas, ${personas}` }));
}

// Las cinco estrellas para tocar. «guardar(n)» la manda y devuelve una promesa; si falla, vuelve la que tenías.
export function calificador(libro, guardar, pregunta = 'Califícalo') {
  serie += 1; let mia = libro.miCalificacion || 0; let quiere = mia; let ocupado = false;
  const titulo = el('legend', { textContent: mia ? 'Tu calificación' : pregunta }); const nota = el('p', { className: 'sub' }); nota.setAttribute('role', 'status');
  const botones = [1, 2, 3, 4, 5].map((n) => {
    const radio = el('input', { type: 'radio', name: `estrellas-${serie}`, value: String(n), className: 'solo-lector' }); radio.setAttribute('aria-label', cuantas(n));
    const dibujo = el('span', { innerHTML: FORMA }); return { n, radio, caja: el('label', { className: 'estrella' }, radio, dibujo) };
  });
  const pinta = (hasta) => { for (const b of botones) { b.caja.classList.toggle('llena', b.n <= hasta); b.radio.checked = b.n === hasta; } };
  // Si tocas otra mientras se guarda, al terminar se guarda la última que elegiste.
  const enviar = async (n) => {
    quiere = n; pinta(n); if (ocupado) return;
    ocupado = true; nota.textContent = 'Guardando…';
    try {
      while (quiere !== mia) { const x = quiere; await guardar(x); mia = x; }
      titulo.textContent = 'Tu calificación'; nota.textContent = `Le diste ${cuantas(mia)}. Puedes cambiarla.`;
    } catch (err) { quiere = mia; pinta(mia); nota.textContent = (err && err.message) || 'No se pudo guardar. Inténtalo otra vez.'; }
    ocupado = false;
  };
  for (const b of botones) b.radio.addEventListener('change', () => enviar(b.n));
  pinta(mia);
  return el('fieldset', { className: 'calificador' }, titulo, el('div', { className: 'calificador-fila' }, ...botones.map((b) => b.caja)), nota);
}

// Al salir de un libro que terminaste y no has calificado: un cuadro abajo, que se cierra solo al calificar o con «Ahora no».
export function preguntarAlTerminar(libro, guardar) {
  document.querySelector('.estrellas-aviso')?.remove();
  const cerrar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Ahora no' });
  const caja = el('section', { className: 'estrellas-aviso' }, el('p', { className: 'estrellas-pregunta', textContent: `¿Qué te pareció «${libro.titulo}»?` }));
  caja.setAttribute('aria-label', 'Califica el libro'); cerrar.addEventListener('click', () => caja.remove());
  caja.append(calificador(libro, async (n) => { await guardar(n); cerrar.textContent = 'Listo'; }, 'Toca de 1 a 5 estrellas'), cerrar);
  document.body.append(caja); return caja;
}
