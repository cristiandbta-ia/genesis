// Incubadora en pantalla: explorar, mis proyectos y la gestión de un proyecto (con la API simulada).
const { JSDOM } = await import(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/lib/api.js` : 'jsdom');
const { readFileSync } = await import('node:fs');
const ok = (c, m) => { if (!c) throw new Error(m); };
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const w = new JSDOM(html, { url: 'https://genesis.test/#incubadora', pretendToBeVisual: true }).window;
for (const k of ['document', 'window', 'localStorage', 'location', 'HTMLElement', 'Event', 'CustomEvent', 'FormData', 'requestAnimationFrame']) globalThis[k] = k === 'window' ? w : typeof w[k] === 'function' && k === 'requestAnimationFrame' ? w[k].bind(w) : w[k];
globalThis.addEventListener = w.addEventListener.bind(w);
const proyecto = {
  id: 7, titulo: 'Luna Run', resumen: 'Corre por la luna', descripcion: 'Saltas cráteres', genero: 'Arcade', buscamos: 'arte', portada: null, etapa: 'prototipo', abierto: true, creador: 'PLAYER2',
  wishlist: 2, enWishlist: false, inspiracion: { tipo: 'ninguna' }, plataforma: null, fechaDemo: null, fechaLanzamiento: null, precioDemo: 0, precioJuego: 0,
  generado: 0, distribuido: 0, retenido: 0, equipo: [{ nombre: 'PLAYER2', id: 'a', rol: 'Creador', pct: 75 }],
  comentarios: [{ id: 1, quien: 'PLAYER2', deEquipo: true, borrable: true, tipo: 'novedad', texto: 'Primer esbozo', creado: '2026-12-15' }, { id: 2, quien: 'PLAYER1', deEquipo: false, borrable: true, tipo: 'mejora', texto: 'Más cráteres', creado: '2026-12-15' }],
  likes: 3, meGusta: false, hypes: 0, conHype: false, participaciones: [], sinDueno: 25, ordenes: [], promedioCompra: null, promedioVenta: null, reclamos: [],
  postulaciones: [{ id: 'b', nombre: 'PLAYER1', rol: 'Arte', resumen: 'Dibujo pixel', estado: 'pendiente' }], miPostulacion: null,
  yo: { creador: true, equipo: true, admin: true, fundador: true, cuenta: true },
};
const llamadas = [];
globalThis.fetch = async (url, op = {}) => {
  llamadas.push([String(url), op.body ? JSON.parse(op.body) : null]);
  const u = String(url);
  const json = u.includes('mercado=1') ? { activo: true, cuenta: true, proyectos: [{ id: 7, titulo: 'Luna Run', etapa: 'demo', ultimoPrecio: 4 }, { id: 9, titulo: 'Sol', etapa: 'qa', ultimoPrecio: null }],
      ventas: [{ id: 1, proyecto: 7, titulo: 'Luna Run', etapa: 'demo', restante: 5, precio: 4, vendedor: 'PLAYER1', mia: false }, { id: 2, proyecto: 9, titulo: 'Sol', etapa: 'qa', restante: 2, precio: 9, vendedor: 'PLAYER2', mia: true }],
      mias: [{ proyecto: 9, titulo: 'Sol', etapa: 'qa', pct: 10, libre: 8, ultimoPrecio: null, generado: 0 }] }
    : u.includes('mios=1') ? { activo: true, cuenta: true, proyectos: [{ id: 7, titulo: 'Luna Run', etapa: 'prototipo', creador: true, postulantes: 1, likes: 3, wishlist: 2, hypes: 0, generado: 0, comentariosSemana: 1 }] }
    : u.includes('id=7') ? { activo: true, proyecto }
    : u.startsWith('/api/incubadora') ? { activo: true, cuenta: true, proyectos: [{ id: 7, titulo: 'Luna Run', descripcion: 'Corre por la luna', etapa: 'idea', creador: 'PLAYER2', likes: 3, wishlist: 2, hypes: 0 }], generos: ['Arcade', 'Otro'] }
    : { activo: false };
  return { ok: true, status: 200, json: async () => json, text: async () => JSON.stringify(json) };
};
const espera = () => new Promise((r) => setTimeout(r, 10));
const chips = (c, opciones, activo, alElegir) => { c.textContent = ''; for (const [v, t] of opciones) { const b = w.document.createElement('button'); b.className = `chip${v === activo ? ' activo' : ''}`; b.textContent = t; b.addEventListener('click', () => alElegir(v)); c.append(b); } };
const I = await import('../comun/incubadora.js');
await I.abrirIncubadora(chips); await espera();
const d = w.document; const texto = () => d.getElementById('incubadora-cuerpo').textContent;
ok(d.querySelectorAll('#incubadora-modo .chip').length === 3, 'faltan Explorar, Mis proyectos y Mercado');
ok(/Iniciar una idea/.test(texto()) && /Luna Run/.test(texto()), 'explorar sin proyectos o sin botón para iniciar');
// Iniciar una idea abre el formulario completo.
[...d.querySelectorAll('#incubadora-cuerpo button')].find((b) => /Iniciar una idea/.test(b.textContent)).click(); await espera();
for (const n of ['titulo', 'resumen', 'descripcion', 'genero', 'inspiracionTipo', 'plataforma', 'abierto', 'buscamos']) ok(d.querySelector(`#incubadora-cuerpo [name="${n}"]`), `falta el campo ${n}`);
{ const tipo = d.querySelector('#incubadora-cuerpo [name="inspiracionTipo"]'); const cual = d.querySelector('#incubadora-cuerpo [name="inspiracionInterna"]');
  ok(tipo.options[0].textContent === 'Ninguno' && cual.options[0].textContent === 'No aplica' && !cual.closest('label').hidden && cual.value === '', 'inspiración: debe ofrecer Ninguno y, en Cuál, No aplica'); }
// Mis proyectos y gestión.
d.querySelectorAll('#incubadora-modo .chip')[1].click(); await espera(); await espera();
ok(/1 postulante/.test(texto()) && /Gestionar/.test(texto()), 'mis proyectos no muestra lo pendiente');
[...d.querySelectorAll('#incubadora-cuerpo button')].find((b) => b.textContent === 'Gestionar').click(); await espera(); await espera();
const secciones = () => [...d.querySelectorAll('#incubadora-cuerpo .chips .chip')].map((b) => b.textContent);
ok(secciones().join() === 'Publicaciones,Avances,Equipo,Datos', 'secciones de gestión: ' + secciones());
ok(/Dibujo pixel/.test(texto()) && /Aceptar/.test(texto()), 'el equipo no muestra al postulante con su resumen');
for (const [i, busca] of [[0, /LO QUE DICEN LOS JUGADORES/], [1, /Pasar a producción/], [3, /Portada/]]) {
  d.querySelectorAll('#incubadora-cuerpo .chips .chip')[i].click(); await espera();
  ok(busca.test(texto()), `sección ${secciones()[i]} incompleta`);
}
d.querySelectorAll('#incubadora-cuerpo .chips .chip')[0].click(); await espera();
[...d.querySelectorAll('#incubadora-cuerpo button')].find((b) => b.textContent === 'Borrar').click(); await espera();
ok(llamadas.some(([, b]) => b && b.accion === 'borrar-comentario' && b.comentario === 1), 'no se pudo borrar una publicación');
[...d.querySelectorAll('#incubadora-cuerpo button')].find((b) => b.textContent === 'Ver como jugador').click(); await espera(); await espera();
ok(/Luna Run/.test(texto()) && /Wishlist/.test(texto()) && /COMENTARIOS/.test(texto()) && /Gestionar/.test(texto()), 'la página pública del proyecto no se pintó bien');
// Mercado de participaciones: ventas de proyectos en demo, QA o lanzamiento, filtro por proyecto y vender lo tuyo.
d.querySelectorAll('#incubadora-modo .chip')[2].click(); await espera(); await espera();
ok(/MERCADO DE PARTICIPACIONES/.test(texto()) && /Luna Run/.test(texto()) && /Sol/.test(texto()) && /TUS PARTICIPACIONES/.test(texto()), 'el mercado no muestra las ventas o tus participaciones');
[...d.querySelectorAll('#incubadora-cuerpo button')].find((b) => b.textContent === 'Comprar').click(); await espera();
ok(llamadas.some(([, b]) => b && b.accion === 'comprar' && b.id === 7 && b.orden === 1 && b.pct === 5), 'comprar desde el mercado no llamó a la API');
const sel = d.getElementById('mercado-proyecto'); sel.value = '9'; sel.dispatchEvent(new w.Event('change')); await espera(); await espera();
ok(!/Luna Run · Demo[\s\S]*vende PLAYER1/.test(texto()) && /Quitar venta/.test(texto()), 'el filtro por proyecto no filtró');
const ins = d.querySelectorAll('#incubadora-cuerpo .mercado-fila input'); ins[ins.length - 2].value = '3'; ins[ins.length - 1].value = '6';
[...d.querySelectorAll('#incubadora-cuerpo button')].find((b) => b.textContent === 'Vender').click(); await espera();
ok(llamadas.some(([, b]) => b && b.accion === 'vender' && b.id === 9 && b.pct === 3 && b.precio === 6), 'vender desde el mercado no llamó a la API');
console.log('incubadora ok · explorar, iniciar idea, mis proyectos, gestión (publicaciones, avances, equipo, datos) y mercado de participaciones');
