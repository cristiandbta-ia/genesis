// Perfil público, lista de cuentas del equipo con filtros y pantalla de subir de nivel (con la API simulada).
// Uso: JSDOM_DIR=/ruta/con/node_modules/jsdom node pruebas/jugador.test.js
const { JSDOM } = await import(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/lib/api.js` : 'jsdom');
const { readFileSync } = await import('node:fs');
const ok = (c, m) => { if (!c) throw new Error(m); };
const espera = () => new Promise((r) => setTimeout(r, 10));
const poner = (w) => {
  for (const k of ['document', 'window', 'localStorage', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'FormData', 'getComputedStyle']) globalThis[k] = k === 'window' ? w : w[k];
  globalThis.addEventListener = w.addEventListener.bind(w);
};
const ID = '11111111-2222-3333-4444-555555555555';
const perfil = (extra = {}) => ({
  id: ID, nombre: 'PLAYER1', nino: false, desde: '2026-12-01T00:00:00Z', nivel: 12, rol: 'creador', titulo: 'pro', elite: 'B', partidas: 340, insignias: 41, mejorRacha: 9,
  logros: [{ id: 'x', nombre: 'Leyenda de Torre', como: 'Llega a 100 en Torre.', dificultad: 5 }, { id: 'y', nombre: 'Primer salto', como: 'Juega Salto.', dificultad: 1 }],
  juegos: [{ id: 'torre', juego: 'Torre', partidas: 120, mejor: 104 }], jugando: { id: 'torre', nombre: 'Torre', ahora: true }, activoHoy: true, linea: { enLinea: true }, actividad: [{ tipo: 'insignia', texto: 'Leyenda de Torre', como: 'Llega a 100 en Torre.', dificultad: 5, fecha: '2026-12-15' }], mio: false, admin: false, bio: 'Hago juegos de plataformas', intereses: ['desarrollo', 'arte'],
  productos: [{ tipo: 'libro', nombre: 'Luna', precio: 2, enlace: '/#mercado-biblioteca' }, { tipo: 'participacion', nombre: '5% de Luna Run', precio: 30, enlace: '/#incubadora-7' }],
  proyectos: [{ id: 7, titulo: 'Luna Run', etapa: 'prototipo' }], publicaciones: [{ id: 3, texto: 'Ya casi sale la demo', creado: '2026-12-15T10:00:00Z' }],
  fans: 12, siguiendo: 4, sigo: false, ...extra,
});
let respuesta = perfil(); const llamadas = [];
// Listas de jugadores: PLAYER2 (quien mira) ya sigue a PLAYER3; PLAYER4 sigue al dueño del perfil.
const [P2, P3, P4] = ['otro', '22222222-2222-3333-4444-555555555555', '33333333-2222-3333-4444-555555555555'];
const social = (extra = {}) => ({ amigos: [P3], fans: [P2, P3, P4], siguiendo: [P3], recientes: null, totales: { amigos: 1, fans: 3, siguiendo: 1 }, sigo: [P3],
  personas: { [P2]: { nombre: 'PLAYER2', nivel: 9, avatar: null }, [P3]: { nombre: 'PLAYER3', nivel: 4, avatar: { cara: 5 } }, [P4]: { nombre: '<b>PLAYER4</b>', nivel: 1, avatar: null } }, ...extra });
globalThis.fetch = async (url, op = {}) => {
  const u = String(url); const cuerpo = op.body ? JSON.parse(op.body) : null; llamadas.push([u, cuerpo]);
  let json = { activo: false };
  if (u.includes('social=')) json = { activo: true, yo: 'otro', social: social() };
  else if (u.includes('publico=')) json = { activo: true, perfil: respuesta };
  else if (u.startsWith('/api/progreso') && cuerpo) json = { activo: true, ok: true };
  else if (u.startsWith('/api/creadores') && cuerpo && cuerpo.accion === 'usuarios') {
    const todas = [
      { id: ID, nombre: 'PLAYER1', tipo: 'adulto', nivel: 12, xp: 900, rol: 'creador', titulo: 'pro', elite: 'B', admin: false, partidas: 340, insignias: 41, monedas: 50, doradasExtra: 0, ultima: '2026-12-15', qa: 2, premiosSemana: 1, premiosTemporada: 0, canjes: [], alertas: ['1 reporte de conducta'], grupos: { conducta: true, desarrolladores: true } },
      { id: 'b', nombre: 'Lectora', tipo: 'adulto', nivel: 3, xp: 40, rol: 'lector', titulo: null, elite: null, admin: false, partidas: 4, insignias: 5, monedas: 10, doradasExtra: 0, ultima: '', qa: 0, premiosSemana: 0, premiosTemporada: 0, canjes: [], alertas: [], grupos: { escritores: true } },
    ];
    const lista = todas.filter((x) => !cuerpo.filtro || x.grupos[cuerpo.filtro]);
    json = { activo: true, usuarios: lista, total: lista.length, cuentas: { conducta: 1, escritores: 1, desarrolladores: 1 }, fundador: true };
  } else if (u.includes('bazar=pieza')) {
    const id = Number(new URL(u, 'https://genesis.test').searchParams.get('id')); const mia = id === 9;
    json = mia ? { activo: true, cuenta: true, mia, venta: globalThis.enVenta ? { id: 77, precio: 12.5, moneda: 'comun' } : null, pieza: { id, objeto: { id: 'salto-capa', juego: 'salto', nombre: 'Capa', rareza: 'comun' }, coleccionable: null, dueno: 'otro', duenoNombre: 'PLAYER2' }, origen: null, historial: Array.from({ length: 23 }, (_, i) => ({ fecha: `2026-12-${String(i + 1).padStart(2, '0')}T18:00:00Z`, tipo: i ? 'reventa' : 'primera', vendedor: ID, vendedorNombre: `V${i}`, comprador: 'otro', compradorNombre: `C${i}`, moneda: 'comun', precio: i + 1, regalia: 0 })) }
      : { activo: true, cuenta: true, mia: false, venta: { id: 3, precio: 40, moneda: 'comun' }, pieza: { id: 55, objeto: { id: 'arte-12', juego: 'arte', nombre: 'Dragón', rareza: 'rara', descripcion: 'Un dragón de prueba.' }, coleccionable: { obra: 12, tipo: 'imagen', ejemplar: 7, copias: 100, codigo: 'GEN-P12-7', autor: ID, autorNombre: 'PLAYER1' }, dueno: ID, duenoNombre: 'PLAYER1' }, historial: [{ fecha: '2026-12-16T18:00:00Z', tipo: 'primera', vendedor: ID, vendedorNombre: 'PLAYER1', comprador: 'otro', compradorNombre: 'PLAYER2', moneda: 'comun', precio: 20, regalia: 0 }, { fecha: '2026-12-16T19:00:00Z', tipo: 'reventa', vendedor: 'otro', vendedorNombre: 'PLAYER2', comprador: ID, compradorNombre: 'PLAYER1', moneda: 'comun', precio: 40, regalia: 2 }] };
  } else if (u.includes('bazar=1')) {
    json = { activo: true, cuenta: true, nino: false, comision: 0.05, saldos: { comun: 80 }, bolsaInterna: globalThis.sinBolsa ? null : { comun: 12, dorada: 1, diamante: 20000 },
      ventas: [{ id: 1, moneda: 'comun', precio: 25, vendedor: 'PLAYER1', vendedorId: ID, mia: false, objeto: { id: 'torre-oro', juego: 'torre', nombre: 'Bloque de oro', rareza: 'rara' } },
        { id: 2, moneda: 'comun', precio: 30, vendedor: 'PLAYER1', vendedorId: ID, mia: false, objeto: { id: 'nave-x', juego: 'galactica', nombre: 'Nave X', rareza: 'magnifica' } },
        { id: 3, moneda: 'comun', precio: 40, vendedor: 'PLAYER1', vendedorId: ID, mia: false, pieza: 55, objeto: { id: 'arte-12', juego: 'arte', nombre: 'Dragón', rareza: 'rara' }, coleccionable: { obra: 12, tipo: 'imagen', ejemplar: 7, copias: 100, codigo: 'GEN-P12-7', autor: ID, autorNombre: 'PLAYER1' } }],
      regalia: 0.05, monedas: ['comun'], ofertas: globalThis.ofertaVieja ? [{ id: 7, moneda: 'diamante', cantidad: 50 }] : [],
      bolsaDeObjetos: [{ id: 9, origen: 'crafteo', objeto: { id: 'salto-capa', juego: 'salto', nombre: 'Capa', rareza: 'comun' }, venta: null }] };
  } else if (u.startsWith('/api/biblioteca') && cuerpo) json = { activo: true, ok: true };
  else if (u.startsWith('/api/creadores') && !cuerpo) json = { activo: true, equipo: true, permisos: { admin: true, fundador: true }, porRevisar: [], codigos: [], temporada: globalThis.temporadaPrueba || null };
  else if (u.startsWith('/api/creadores') && cuerpo && /^temporada-/.test(cuerpo.accion)) json = cuerpo.accion === 'temporada-cerrar' ? { activo: true, programada: 'Temporada 1', oficial: new Date(Date.now() + 7 * 864e5).toISOString() } : { activo: true, revertida: 'Temporada 1' };
  return { ok: true, status: 200, json: async () => json, text: async () => JSON.stringify(json) };
};

// ---- Perfil público de otra persona ----
{
  const html = readFileSync(new URL('../jugador/index.html', import.meta.url), 'utf8');
  const w = new JSDOM(html, { url: `https://genesis.test/jugador/?u=${ID}`, pretendToBeVisual: true }).window; poner(w);
  w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', expira: Date.now() / 1000 + 3600, perfil: { id: 'otro', nombre: 'PLAYER2' } }));
  await import(`../comun/jugador.js?a=1`); await espera(); await espera();
  const t = w.document.getElementById('jugador').textContent;
  for (const x of ['PLAYER1', 'Nivel', 'Racha', 'Logros', '«Hago juegos de plataformas»', 'PRO · Élite B', 'JUGANDO AHORA', 'En línea', 'JUEGOS MÁS JUGADOS', '120 partidas', 'ACTIVIDAD RECIENTE', 'Logro: «Leyenda de Torre»', 'SOBRE MÍ', 'EL SALÓN DE PLAYER1', 'Sus juegos', 'Repeticiones', 'Hago juegos de plataformas', 'Hacer juegos', 'LOGROS DESTACADOS', 'Leyenda de Torre', 'EN VENTA', '5% de Luna Run', 'Luna Run', 'Ya casi sale la demo', '12', 'SEGUIDORES', 'PLAYER3']) ok(t.includes(x), `perfil público sin «${x}»`);
  { const n = w.document.querySelector('.gamer-quien .gamer-estado'); ok(n && n.textContent === 'En línea' && !w.document.querySelector('.gamer-ahora .gamer-estado'), 'la conexión va junto al nombre, no en «Jugando ahora»'); }
  ok(!/Publicar/.test(t), 'en un perfil ajeno no se publica');
  const boton = (txt) => [...w.document.querySelectorAll('#jugador button')].find((b) => b.textContent === txt);
  ok(boton('Seguir') && boton('Seguir').querySelector('svg') && boton('Reportar conducta'), 'faltan Seguir (con ícono) o Reportar conducta');
  ok(!boton('Reportar conducta').closest('.gamer-acciones') && w.document.getElementById('jugador').lastElementChild.contains(boton('Reportar conducta')), 'Reportar conducta va al final, lejos de Seguir');
  // Listas: abre en la primera con gente; las cifras de Seguidores y Seguidos abren la suya; Amigos y Recientes no salen en un perfil ajeno.
  const d0 = w.document; const nombres = () => [...d0.querySelectorAll('.amigos-lista strong')].map((x) => x.textContent).join();
  ok(d0.querySelectorAll('.amigos-listas button').length === 2 && !/Recientes|Amigos/.test(d0.querySelector('.amigos').textContent), 'en un perfil ajeno no van los amigos ni los recientes');
  d0.querySelector('[data-lista=siguiendo]').click(); ok(nombres() === 'PLAYER3' && /Ver perfil/.test(d0.querySelector('.amigos-lista').textContent), 'la cifra de Seguidos no abrió su lista: ' + nombres());
  d0.querySelector('[data-lista=fans]').click();
  ok(nombres() === 'PLAYER2,PLAYER3,<b>PLAYER4</b>' && !d0.querySelector('.amigos-lista b') && d0.querySelector('.amigos-tu'), 'la cifra de Seguidores no abrió su lista: ' + nombres());
  [...d0.querySelectorAll('.amigos-lista button')].find((b) => b.textContent === 'Seguir').click(); await espera(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'seguir' && b.id === P4) && /activo/.test(d0.querySelectorAll('.amigos-listas button')[0].className), 'Seguir desde la lista no llamó a la API o cambió de lista');
  boton('Seguir').click(); await espera(); await espera(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'seguir' && b.id === ID && b.seguir === true), 'Seguir no llamó a la API');
  ok(boton('Siguiendo') && /dejar de seguir/.test(boton('Siguiendo').getAttribute('aria-label')) && !boton('Siguiendo').disabled, 'después de seguir, el botón dice Siguiendo');
  boton('Siguiendo').click(); await espera(); await espera(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'seguir' && b.id === ID && b.seguir === false) && boton('Seguir') && /Ya no sigues/.test(w.document.querySelector('.gamer-acciones').textContent), 'el segundo toque no dejó de seguir');
  boton('Reportar conducta').click(); await espera();
  w.document.querySelector('.perfil-reporte textarea').value = 'Insultó a otros en una sala';
  w.document.querySelector('.perfil-reporte').dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'reportar' && b.juego === 'conducta' && b.sobre === ID), 'el reporte de conducta no llegó');
  console.log('perfil público ok · juego, logros, intereses, en venta, proyectos, publicaciones, seguidores, seguir y reportar');
}

// ---- Mi propio perfil: editar, publicar; y el de un niño, solo su juego ----
{
  respuesta = perfil({ mio: true });
  const html = readFileSync(new URL('../jugador/index.html', import.meta.url), 'utf8');
  const w = new JSDOM(html, { url: `https://genesis.test/jugador/?u=${ID}`, pretendToBeVisual: true }).window; poner(w);
  await import(`../comun/jugador.js?a=2`); await espera(); await espera();
  const d = w.document;
  ok(!/Reportar conducta/.test(d.getElementById('jugador').textContent), 'no te puedes reportar a ti');
  ok(/^SEGUIDORES/.test(d.querySelector('.amigos').textContent) && d.querySelectorAll('.amigos-listas button').length === 4, 'en tu perfil van las cuatro listas');
  d.querySelector('#jugador textarea').value = 'Nuevo nivel de Luna Run';
  d.querySelector('#jugador form').dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'publicar' && b.texto === 'Nuevo nivel de Luna Run'), 'publicar no llamó a la API');
  [...d.querySelectorAll('#jugador button')].find((b) => b.textContent === 'Editar mi perfil').click(); await espera();
  ok(d.querySelectorAll('.perfil-editar input[type=checkbox]').length === 10, 'editar: faltan los intereses');
  d.querySelector('.perfil-editar').dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'perfil-editar' && b.intereses.includes('desarrollo')), 'editar no guardó');
  respuesta = perfil({ nino: true, mio: false, productos: [], proyectos: [], publicaciones: [], intereses: [], bio: null });
  const w2 = new JSDOM(html, { url: `https://genesis.test/jugador/?u=${ID}`, pretendToBeVisual: true }).window; poner(w2);
  await import(`../comun/jugador.js?a=3`); await espera(); await espera();
  const t2 = w2.document.getElementById('jugador').textContent;
  ok(/Cuenta de niño/.test(t2) && !/PUBLICACIONES/.test(t2) && !w2.document.querySelector('.gamer-acciones .boton') && /JUEGOS MÁS JUGADOS/.test(t2), 'el perfil de niño debe mostrar solo su juego');
  console.log('perfil propio ok · editar intereses y frase, publicar; cuenta de niño solo muestra su juego');
}

// ---- Equipo › Cuentas y títulos: una línea por cuenta y filtros ----
{
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const w = new JSDOM(html, { url: 'https://genesis.test/#perfil-equipo', pretendToBeVisual: true }).window; poner(w);
  w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', expira: Date.now() / 1000 + 3600, perfil: { id: 'otro', nombre: 'PLAYER2' } }));
  const M = await import('../comun/mercado.js');
  await M.pintarEquipo(); await espera();
  const d = w.document;
  [...d.querySelectorAll('#equipo-cuerpo .chip')].find((b) => /Cuentas/.test(b.textContent)).click(); await espera(); await espera();
  const filas = d.querySelectorAll('.cuenta-fila');
  ok(filas.length === 2, `deberían verse 2 cuentas (${filas.length})`);
  const linea = filas[0].querySelector('.cuenta-linea').textContent;
  ok(/PLAYER1/.test(linea) && /Nv 12/.test(linea) && /Elfo bardo/.test(linea) && /PRO · Élite B/.test(linea) && !/monedas/.test(linea), 'la línea debe tener solo nombre, nivel, rol y título: ' + linea);
  ok(filas[0].querySelector('.cuenta-detalle').hidden, 'el detalle debe estar cerrado');
  filas[0].querySelector('.cuenta-mas').click();
  ok(!filas[0].querySelector('.cuenta-detalle').hidden && /de plata/.test(filas[0].textContent) && filas[0].querySelector('select'), 'Ver más no abre el detalle con el título');
  ok(filas[0].querySelector('.cuenta-nombre').getAttribute('href') === `/jugador/?u=${ID}`, 'el nombre debe abrir el perfil público');
  const mostrar = d.getElementById('cuentas-filtro');
  ok(mostrar.options.length >= 15 && /Con reportes de conducta \(1\)/.test(mostrar.textContent) && /Streamers/.test(mostrar.textContent) && /Escritores \(1\)/.test(mostrar.textContent), 'filtros incompletos: ' + mostrar.textContent);
  ok(d.getElementById('cuentas-titulo') && d.getElementById('cuentas-rol') && d.getElementById('cuentas-orden'), 'faltan filtros de título, rol u orden');
  mostrar.value = 'escritores'; mostrar.dispatchEvent(new w.Event('change')); await espera(); await espera();
  ok(d.querySelectorAll('.cuenta-fila').length === 1 && /Lectora/.test(d.querySelector('.cuenta-fila').textContent), 'el filtro de escritores no filtró');
  ok(llamadas.some(([, b]) => b && b.accion === 'usuarios' && b.filtro === 'escritores'), 'el filtro no llegó a la API');
  console.log('equipo ok · una línea por cuenta (nombre, nivel, rol, título), Ver más y filtros');
}
// ---- Equipo › Temporada: cerrar pide confirmar, queda programado 7 días y se puede revertir ----
{
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const w = new JSDOM(html, { url: 'https://genesis.test/#perfil-equipo', pretendToBeVisual: true }).window; poner(w);
  w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', expira: Date.now() / 1000 + 3600, perfil: { id: 'otro', nombre: 'PLAYER2' } }));
  globalThis.temporadaPrueba = { id: 1, nombre: 'Temporada 1', inicio: '2026-12-01' };
  const M = await import('../comun/mercado.js?t=1');
  await M.pintarEquipo(); await espera();
  const d = w.document; const boton = (re) => [...d.querySelectorAll('#equipo-cuerpo button')].find((b) => re.test(b.textContent));
  boton(/^Temporada$/).click(); await espera();
  ok(/7 días/.test(d.getElementById('equipo-cuerpo').textContent), 'la temporada debe decir que se cierra en 7 días');
  const antes = llamadas.length;
  boton(/^Cerrar Temporada 1/).click(); await espera();
  ok(llamadas.length === antes && !d.querySelector('.confirmar').classList.contains('oculto'), 'cerrar debe pedir confirmación antes de llamar');
  boton(/Sí, programar/).click(); await espera(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'temporada-cerrar'), 'confirmar no programó el cierre');
  globalThis.temporadaPrueba = { id: 1, nombre: 'Temporada 1', inicio: '2026-12-01', cierre_oficial: new Date(Date.now() + 6.5 * 864e5).toISOString(), cierre_corte: '2026-12-16' };
  await M.pintarEquipo(); await espera(); boton(/^Temporada$/).click(); await espera();
  ok(/se cierra en 6 días/.test(d.getElementById('equipo-cuerpo').textContent) && boton(/Revertir/), 'falta la cuenta regresiva o Revertir: ' + d.getElementById('equipo-cuerpo').textContent.slice(0, 200));
  boton(/Revertir/).click(); await espera(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'temporada-revertir'), 'Revertir no llamó a la API');
  globalThis.temporadaPrueba = null;
  console.log('temporada ok · cerrar pide confirmar, queda programado 7 días con cuenta regresiva y se puede revertir');
}

// ---- Mercado › Bazar: objetos de los juegos con filtros por juego y rareza, solo en plata; vender lo de tu bolsa ----
{
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const w = new JSDOM(html, { url: 'https://genesis.test/#mercado-bazar', pretendToBeVisual: true }).window; poner(w);
  w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', expira: Date.now() / 1000 + 3600, perfil: { id: 'otro', nombre: 'PLAYER2' } }));
  const M = await import('../comun/mercado.js?b=1');
  await M.pintarBazar(); await espera();
  const d = w.document; const t = () => d.getElementById('bazar-cuerpo').textContent;
  ok(/Bloque de oro/.test(t()) && /Nave X/.test(t()) && /Magnífica/.test(t()) && /TU BOLSA DE OBJETOS/.test(t()) && /BOLSA DE GÉNESIS/.test(t()) && !/ %/.test(t().split('BOLSA')[0]), 'el Bazar no muestra ventas, tu bolsa o la bolsa de Génesis: ' + t().slice(0, 200));
  ok(/20,000|20 000|20000/.test(t()) && /en plata/.test(t()), 'faltan los 20 000 diamantes de la bolsa o que el Bazar es en plata');
  ok(!/OFERTAS DE MONEDAS/.test(t()) && !d.getElementById('bazar-moneda') && !d.querySelector('#bazar-cuerpo .vender-baz') && !d.querySelector('#bazar-cuerpo .lista-baz .dorada-mini'), 'el Bazar deja elegir otra moneda');
  globalThis.ofertaVieja = true; await M.pintarBazar(); await espera(); ok(/OFERTAS DE MONEDAS/.test(t()), 'una oferta de monedas de antes no se puede quitar');
  [...d.querySelectorAll('.moneda-baz button')][0].click(); globalThis.ofertaVieja = false; await espera(); await espera(); ok(llamadas.some(([, b]) => b && b.accion === 'bazar-monedas-quitar' && b.oferta === 7), 'Quitar la oferta no llamó a la API');
  // La tarjeta es compacta: sin descripción, código ni historial, que van en la página del producto.
  ok(!/GEN-P12-7|Historial|7\/100/.test(d.querySelector('.lista-baz').textContent) && /vende PLAYER1/.test(t()), 'la tarjeta de la lista no es compacta');
  {
    const mercado = d.getElementById('mercado'); const pagina = d.getElementById('m-pieza'); const chips = () => {}; let y = null; w.scrollTo = (_, v) => { y = v; };
    const ir = () => { const m = /^#mercado-pieza-(\d+)$/.exec(w.location.hash); M.abrirMercado(chips, 'bazar', m ? Number(m[1]) : null); };
    w.addEventListener('hashchange', ir); await M.pintarBazar(); await espera();
    const tarjeta = [...d.querySelectorAll('.lista-baz .objeto-baz')].find((x) => /Dragón/.test(x.textContent)); const enlace = tarjeta.querySelector('a.nombre-baz'); ok(enlace.getAttribute('href') === '#mercado-pieza-55', 'la tarjeta no lleva a su producto');
    Object.defineProperty(w, 'scrollY', { value: 640, configurable: true }); enlace.click(); await espera(); await espera(); await espera();
    const f = () => pagina.textContent;
    ok(mercado.classList.contains('en-ficha') && !pagina.classList.contains('oculto') && d.getElementById('m-bazar').classList.contains('oculto') && pagina.querySelector('h1').textContent === 'Dragón', 'no se abrió la página del producto');
    ok(/7\/100/.test(f()) && /GEN-P12-7/.test(f()) && /Un dragón de prueba/.test(f()) && [...pagina.querySelectorAll('button')].some((b) => b.textContent === 'Comprar'), 'a la página del producto le faltan datos o Comprar: ' + f());
    ok(/Primera venta/.test(f()) && /Reventa/.test(f()) && /al autor/.test(f()) && /Hoy es de/.test(f()) && f().indexOf('Reventa') < f().indexOf('Primera venta'), 'el historial no se ve completo o no empieza por lo más nuevo: ' + f());
    const antes = llamadas.filter(([u]) => u.includes('bazar=1')).length; pagina.querySelector('.volver-baz').click(); await new Promise((r) => setTimeout(r, 60));
    ok(!mercado.classList.contains('en-ficha') && y === 640 && d.contains(tarjeta) && llamadas.filter(([u]) => u.includes('bazar=1')).length === antes, `al volver, la lista no quedó en su lugar (${y})`);
    // Lo tuyo: se vende desde su página, y un historial largo enseña lo último con un botón para ver todo.
    [...d.querySelectorAll('.pie-baz a')].find((x) => x.textContent === 'Vender').click(); await espera(); await espera(); await espera();
    const visibles = () => [...pagina.querySelectorAll('.pasos-baz li')].filter((x) => !x.hidden).length; ok(visibles() === 5, `historial largo: se ven ${visibles()}`);
    [...pagina.querySelectorAll('button')].find((b) => b.textContent === 'Ver los 23 movimientos').click(); ok(visibles() === 23, 'no se vio todo el historial');
    const v = pagina.querySelector('.vender-baz'); v.querySelector('input').value = '12.5'; globalThis.enVenta = true; v.dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true })); await espera(); await espera(); await espera();
    ok(llamadas.some(([, b]) => b && b.accion === 'bazar-vender' && b.objeto === 9 && b.moneda === undefined && b.precio === 12.5), 'Vender no llamó a la API'); ok(/En venta/.test(f()) && /Quitar de la venta/.test(f()), 'después de vender, la página no lo dice: ' + f());
    const n = llamadas.filter(([u]) => u.includes('bazar=1')).length; pagina.querySelector('.volver-baz').click(); await new Promise((r) => setTimeout(r, 60)); ok(llamadas.filter(([u]) => u.includes('bazar=1')).length === n + 1, 'tras vender, la lista no se actualizó'); globalThis.enVenta = false; w.removeEventListener('hashchange', ir);
  }
  globalThis.sinBolsa = true; await M.pintarBazar(); await espera();
  ok(!/BOLSA DE GÉNESIS/.test(t()) && /Bloque de oro/.test(t()), 'la Bolsa de Génesis se ve sin ser fundador');
  globalThis.sinBolsa = false; await M.pintarBazar(); await espera();
  const j = d.getElementById('bazar-juego'); ok(j && j.querySelectorAll('option').length >= 12, 'falta el filtro por juego');
  j.value = 'torre'; j.dispatchEvent(new w.Event('change')); await espera(); await espera();
  ok(/Bloque de oro/.test(t()) && !/Nave X/.test(t()), 'el filtro por juego no filtró');
  j.value = ''; j.dispatchEvent(new w.Event('change')); await espera(); await espera();
  const r = d.getElementById('bazar-rareza'); r.value = 'magnifica'; r.dispatchEvent(new w.Event('change')); await espera(); await espera();
  ok(!/Bloque de oro/.test(t()) && /Nave X/.test(t()), 'el filtro por rareza no filtró');
  r.value = ''; r.dispatchEvent(new w.Event('change')); await espera(); await espera();
  [...d.querySelectorAll('#bazar-cuerpo button')].find((b) => b.textContent === 'Comprar').click(); await espera();
  ok(llamadas.some(([, b]) => b && b.accion === 'bazar-comprar' && b.venta), 'Comprar no llamó a la API');
  await espera();
  console.log('bazar ok · ventas con filtro por juego y rareza, solo en plata, tarjeta compacta, página del producto con historial y la bolsa de Génesis');
}

// ---- Subir de nivel: pantalla amplia con «Nivel X → Nivel Y» y Seguir ----
{
  const w = new JSDOM('<!doctype html><body></body>', { url: 'https://genesis.test/', pretendToBeVisual: true }).window; poner(w);
  const { pantallaNivel } = await import('../comun/avisos.js');
  pantallaNivel(4, 6, { inicio: 0.7, fin: 0.25 }); const d = w.document;
  const p = d.querySelector('.pantalla-nivel');
  ok(p && /SUBISTE DE NIVEL/.test(p.textContent) && d.querySelector('.pantalla-nivel-de b').textContent === '4' && /al nivel 6/.test(d.querySelector('.pantalla-nivel-salto').getAttribute('aria-label')), 'la pantalla de nivel no dice de qué nivel a cuál');
  ok(/2 niveles/.test(p.textContent), 'debe decir que subió 2 niveles');
  const rel = d.querySelector('.pantalla-nivel-relleno');
  ok(rel && rel.style.width === '70%', 'la barra debe empezar donde ibas (70 %): ' + (rel && rel.style.width));
  ok(d.querySelector('.pantalla-nivel-a b').textContent === '4', 'el número sube junto con la barra, no antes');
  await new Promise((r) => setTimeout(r, 250 + 850 + 120));
  ok(rel.style.width === '100%' && d.querySelector('.pantalla-nivel-barra').classList.contains('llena') && d.querySelector('.pantalla-nivel-a b').textContent === '5' && d.querySelectorAll('.pantalla-nivel-destellos i').length === 12, 'al llenarse la barra debe brillar, soltar destellos y subir al 5');
  await new Promise((r) => setTimeout(r, 420 + 850 + 420 + 120));
  ok(d.querySelector('.pantalla-nivel-a b').textContent === '6', 'debe llegar al nivel 6');
  await new Promise((r) => setTimeout(r, 200));
  ok(rel.style.width === '25%' && /Nivel 6/.test(d.querySelector('.pantalla-nivel-xp').textContent), 'al final la barra debe quedar en lo que llevas del nivel 6: ' + rel.style.width);
  ok(!pantallaNivel(6, 6) && d.querySelectorAll('.pantalla-nivel').length === 1, 'sin subir no debe salir otra');
  d.querySelector('.pantalla-nivel-seguir').click(); await new Promise((r) => setTimeout(r, 300));
  ok(!d.querySelector('.pantalla-nivel'), 'Seguir no cerró la pantalla');
  console.log('subir de nivel ok · la barra de XP se llena por cada nivel, brilla, suelta destellos, sube el número y queda en lo que llevas; botón Seguir');
}
// ---- Las cuatro listas: vacías, sin la tabla de recientes y con rival y compañero ----
{
  const w = new JSDOM('<!doctype html><body></body>', { url: 'https://genesis.test/', pretendToBeVisual: true }).window; poner(w);
  const { tarjetaAmigos, haceCuanto } = await import('../comun/amigos.js');
  const nada = { amigos: [], fans: [], siguiendo: [], recientes: [], totales: { amigos: 0, fans: 0, siguiendo: 0 }, personas: {}, sigo: [] };
  let t = tarjetaAmigos(nada, { propio: true, conCuenta: true }); for (const [k, x] of [['amigos', 'Aún no tienes amigos'], ['fans', 'Aún no tienes seguidores'], ['siguiendo', 'Aún no sigues a nadie'], ['recientes', 'Buscar un juego en línea']]) { t.abrir(k); ok(t.textContent.includes(x), `lista vacía de ${k}`); }
  t = tarjetaAmigos({ ...nada, recientes: null }, { propio: true, lista: 'recientes' }); ok(/Muy pronto/.test(t.textContent), 'sin la tabla, Recientes dice muy pronto');
  const ahora = new Date().toISOString();
  t = tarjetaAmigos(social({ recientes: [{ id: P4, juego: 'rebote', como: 'rival', fecha: ahora }, { id: P3, juego: 'banda', como: 'companero', fecha: ahora }] }), { propio: true, conCuenta: true, lista: 'recientes' });
  ok(/Rival · Rebote · hoy/.test(t.textContent) && /En equipo · Banda · hoy/.test(t.textContent), 'recientes: ' + t.textContent);
  const lunes = new Date(2026, 11, 21, 1, 0); ok(haceCuanto(new Date(2026, 11, 20, 23, 0), lunes) === 'ayer' && haceCuanto(new Date(2026, 11, 17, 12), lunes) === 'hace\u00a04\u00a0días' && /12/.test(haceCuanto(new Date(2026, 11, 12, 12), lunes)), 'hace cuánto');
  console.log('listas ok · vacías, recientes con rival y compañero, y sin tabla');
}
console.log('jugador ok');
process.exit(0);
