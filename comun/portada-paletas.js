// TEMPORAL: para que el equipo compare paletas de la portada en la vista previa. Se quita al elegir una.
// No aparece en el sitio oficial.
const PALETAS = {
  jade: ['Jade y coral', {}],
  barro: ['Barro y turquesa', { fondo: '#2C1422', panel: '#431F33', linea: '#744359', tinta: '#FCF0E4', suave: '#DDBDBB', 1: '#F4925F', '1t': '#2A0E07', 2: '#79D3CB', 3: '#F2CB86' }],
  anil: ['Añil y maíz', { fondo: '#15235B', panel: '#20327A', linea: '#3F559F', tinta: '#F5F6FF', suave: '#BCC8EE', 1: '#FFCB52', '1t': '#241A02', 2: '#8CCBFF', 3: '#FF9E83' }],
};
const NOMBRES = ['fondo', 'panel', 'linea', 'tinta', 'suave', '1', '1t', '2', '3'];
const hero = document.querySelector('.portada-hero');
if (hero && location.hostname !== 'genesis-ebon-nine.vercel.app') {
  const caja = document.createElement('div'); caja.className = 'chips paletas'; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', 'Comparar paletas');
  caja.style.cssText = 'justify-content:center;margin-bottom:26px';
  const poner = (id) => {
    for (const n of NOMBRES) { const v = PALETAS[id][1][n]; if (v) document.documentElement.style.setProperty(`--p-${n}`, v); else document.documentElement.style.removeProperty(`--p-${n}`); }
    for (const b of caja.children) { b.classList.toggle('activo', b.dataset.paleta === id); b.setAttribute('aria-pressed', String(b.dataset.paleta === id)); }
  };
  for (const [id, [nombre]] of Object.entries(PALETAS)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.paleta = id; b.textContent = nombre;
    b.addEventListener('click', () => poner(id)); caja.append(b);
  }
  hero.prepend(caja); poner('jade');
}
