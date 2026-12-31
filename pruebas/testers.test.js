// Testers: las cuentas del reporte, el aviso antes de canjear, el panel de Equipo y qué se junta (y qué no) durante la semana.
// Lo que hace la base (supabase/testers.sql) se probó aparte con Postgres. Uso: JSDOM_DIR=… node pruebas/testers.test.js
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const { JSDOM } = await import(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/lib/api.js` : 'jsdom');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const w = new JSDOM(html, { url: 'https://genesis.test/#perfil-cuenta', pretendToBeVisual: true }).window; const d = w.document;
for (const k of ['document', 'localStorage', 'sessionStorage', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'FormData', 'MutationObserver']) globalThis[k] = w[k];
globalThis.window = w; globalThis.addEventListener = w.addEventListener.bind(w);
const espera = async (n = 6) => { for (let i = 0; i < n; i += 1) await new Promise((r) => setTimeout(r, 4)); };
const YO = 'cccccccc-1111-4111-8111-111111111111'; const sesion = (id) => w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', perfil: { id, nombre: 'Ana' } })); sesion(YO);
const D = 864e5; const FIN = new Date(Date.now() + 7 * D).toISOString(); const mandados = []; let responde = () => ({ activo: true });
globalThis.fetch = async (url, op = {}) => { const b = op.body ? JSON.parse(op.body) : null; if (b) mandados.push([String(url), b, op]); const x = (b && responde(b)) || { activo: false }; return { ok: !x.error, status: x.error ? 400 : 200, json: async () => x, text: async () => JSON.stringify(x) }; };

const { resumen, grupo, duracion, nombreDe, cuentaPartidas, AVISO, BIENVENIDA } = await import('../comun/testers.js');
const { EJEMPLO } = await import('./datos-testers.js');
// ---------- Cuentas
const ahora = Date.now(); const [a, b, c] = EJEMPLO(ahora).map((x) => resumen(x, ahora));
assert.deepEqual([a.termino, a.diasActivos, a.partidas, a.calificaciones, a.sinVolver], [true, 6, 37, 1, false]);
assert.deepEqual([b.termino, b.dia, b.diasActivos, b.sinVolver], [false, 5, 2, true]); assert.deepEqual(b.sinTerminar, ['ajedrez', 'torre']); assert.equal(b.dias[5].llego, false);
assert.equal(a.juegos.find((j) => j.c === 'querencia').partidas, null, 'Querencia no tiene partidas: no se dice que no terminó ninguna'); assert.ok(!a.sinTerminar.includes('querencia') && !c.sinTerminar.includes('descerebrados'));
const g = grupo([a, b, c]); assert.deepEqual(g.porDia.map((x) => [x.entraron, x.llegaron]), [[3, 3], [3, 3], [2, 3], [0, 2], [1, 2], [1, 1], [1, 1]], 'solo cuentan quienes ya llegaron a ese día');
assert.deepEqual(g.juegos[0], { c: 'salto', testers: 2, segundos: 3360, partidas: 40 }); assert.ok(g.sinAbrir.includes('carrera') && !g.sinAbrir.includes('salto')); assert.deepEqual(g.ultimos.map((x) => x.c).sort(), ['ajedrez', 'querencia']); assert.equal(g.errores, 2);
assert.equal(grupo([]).n, 0); assert.equal(resumen({ inicio: new Date(ahora).toISOString(), fin: FIN }, ahora).dia, 1);
assert.deepEqual([duracion(0), duracion(20), duracion(3540), duracion(3600), duracion(7500)], ['0 min', 'menos de 1 min', '59 min', '1 h', '2 h 5 min']); assert.equal(nombreDe('tv'), 'TV'); assert.equal(nombreDe('salto'), 'Salto'); assert.ok(cuentaPartidas('salto') && !cuentaPartidas('mazmorras') && !cuentaPartidas('salon'));

// ---------- Rastro: nada sin semana abierta
const R = await import('../comun/rastro.js'); const deRastro = () => mandados.filter(([, x]) => x.accion === 'rastro');
for (const x of d.querySelectorAll('.pestana')) x.classList.toggle('oculto', x.id !== 'perfil');
assert.deepEqual(R.lugar(), { t: 'seccion', c: 'perfil-cuenta' }); assert.deepEqual(R.lugar('/multi/querencia/'), { t: 'juego', c: 'querencia' }); assert.deepEqual(R.lugar('/revista/resenas/un-juego'), { t: 'seccion', c: 'revista' }); assert.deepEqual(R.lugar('/jugador/'), { t: 'seccion', c: 'otro-perfil' });
d.getElementById('perfil').classList.add('oculto'); d.getElementById('repeticiones').classList.remove('oculto'); assert.equal(R.lugar().c, 'tv'); d.getElementById('repeticiones').classList.add('oculto'); d.getElementById('perfil').classList.remove('oculto');
R.tic(); await R.mandar(); assert.equal(deRastro().length, 0, 'una cuenta cualquiera no manda nada');
responde = (x) => (x.accion === 'rastro' ? { activo: true, tester: FIN } : { activo: true });
R.ponerSemana(FIN); R.tic(); R.tic(); await R.mandar(); assert.deepEqual(deRastro()[0][1].cosas, [{ t: 'seccion', c: 'perfil-cuenta', s: 10, n: 1 }], 'solo sección, segundos y veces'); assert.equal(deRastro()[0][2].keepalive, true);
R.tic(Date.now() + 3 * 60e3); await R.mandar(); assert.equal(deRastro().length, 1, 'sin tocar nada en 2 minutos no suma tiempo');
sesion('dddddddd-1111-4111-8111-111111111111'); R.tic(); await R.mandar(); assert.equal(deRastro().length, 1, 'otra cuenta en el mismo teléfono no se registra'); sesion(YO);
responde = (x) => (x.accion === 'rastro' ? { error: 'x' } : null); R.tic(); await R.mandar(); responde = (x) => (x.accion === 'rastro' ? { activo: true, tester: null } : null); R.tic(); await R.mandar(); assert.equal(deRastro().at(-1)[1].cosas[0].s, 10, 'lo que no llegó se manda después'); assert.equal(R.semana(), null, 'cuando la base dice que terminó, se apaga');
R.tic(); await R.mandar(); assert.equal(deRastro().length, 3);

// ---------- Canje: primero el aviso, y solo se canjea al aceptar
const C = await import('../comun/canje.js'); C.prepararCanje(); mandados.length = 0; const f = d.getElementById('f-codigo'); const caja = d.getElementById('codigo-prueba'); const boton = (t, n = d) => [...n.querySelectorAll('button')].find((x) => x.textContent === t);
responde = (x) => (x.accion !== 'canjear' ? { activo: true, ok: true } : x.acepto ? { activo: true, tester: FIN, xp: 0, insignias: [], detalle: [['Código TEST-AAAA-BBBB', 0], ['+150 de plata', 0]] } : { activo: true, aviso: true, dias: 7, monedas: 150, doradas: 1, xp: 0 });
const enviar = async () => { f.elements.codigo.value = 'test-aaaa-bbbb'; f.dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(); };
await enviar(); assert.ok(caja.textContent.includes(AVISO.corto) && caja.textContent.includes(AVISO.detalle) && caja.textContent.includes('150')); assert.ok(caja.textContent.includes(BIENVENIDA.titulo) && caja.textContent.includes(BIENVENIDA.escucha)); { const e = caja.querySelector('a'); assert.equal(e.textContent, 'Escríbenos en Buzón principal'); assert.equal(e.getAttribute('href'), '#buzon'); } assert.match(AVISO.corto, /7 días guardamos tu actividad en Génesis/, 'lo que se guarda se dice antes de canjear');
boton('Ahora no').click(); assert.equal(caja.textContent, ''); assert.ok(!mandados.some(([, x]) => x.acepto), 'sin aceptar no se canjea');
await enviar(); boton('Aceptar y recibir mis monedas').click(); await espera(); assert.ok(mandados.some(([, x]) => x.accion === 'canjear' && x.acepto === true)); assert.match(d.getElementById('codigo-aviso').textContent, /¡Listo! \+150 de plata/); assert.match(caja.textContent, /Te quedan 7 días/); assert.equal(R.semana(), FIN);
const alBuzon = caja.querySelector('a[href="#buzon"]').cloneNode(true);
boton('Salir de la prueba').click(); await espera(); assert.ok(mandados.some(([, x]) => x.accion === 'tester-salir')); assert.equal(R.semana(), null); assert.equal(caja.textContent, '');

// ---------- Equipo › Testers
const E = await import('../comun/testers-equipo.js'); let llamo = []; const codigos = [{ codigo: 'TEST-AAAA-BBBB', grupo: 'Uno', descripcion: '<b>Ana</b>', monedas: 150, xp: 0, doradas: 1, usos: 0, usos_max: 1, vence: null, activo: true }, { codigo: 'TEST-CCCC-DDDD', grupo: 'Uno', descripcion: null, monedas: 150, xp: 0, doradas: 1, usos: 1, usos_max: 1, vence: null, activo: true }];
let dato = { activo: true, grupos: ['Uno'], codigos, testers: EJEMPLO(ahora) }; const p = E.panelTesters(async (r, x) => { llamo.push(x); return x.accion === 'tester-crear' ? { activo: true, codigos: [{ codigo: 'TEST-EEEE-FFFF' }] } : dato; }); d.body.append(p); await espera();
assert.equal(p.querySelectorAll('.cuenta-fila').length, 3); assert.match(p.textContent, /3testers|3 testers/); assert.match(p.textContent, /Día 32 de 3/); assert.match(p.textContent, /Se quedó en: Ajedrez contrarreloj, hace.3.días\. No ha vuelto\./); assert.ok(!p.querySelector('.tester-codigo b'), 'los apodos van como texto'); assert.match(p.textContent, /1 canjeado · 1 por canjear/);
const fila = p.querySelector('.cuenta-fila'); assert.ok(fila.querySelector('.cuenta-detalle').hidden); fila.querySelector('.cuenta-mas').click(); assert.ok(!fila.querySelector('.cuenta-detalle').hidden); assert.match(fila.textContent, /notas largas/); assert.match(fila.textContent, /Hype a /);
const nf = p.querySelector('form'); nf.elements.grupo.value = 'Dos'; nf.elements.apodos.value = 'Leo\nMar'; nf.dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(); const cr = llamo.find((x) => x.accion === 'tester-crear'); assert.deepEqual([cr.grupo, cr.apodos, cr.monedas, cr.doradas, cr.xp], ['Dos', 'Leo\nMar', '150', '1', '0']); assert.equal(llamo.at(-1).grupo, 'Dos', 'al crear abre ese grupo');
dato = { activo: true, pendiente: true }; const p2 = E.panelTesters(async () => dato); await espera(); assert.match(p2.textContent, /Falta crear las tablas/); assert.ok(!p2.querySelector('form'));
assert.match(E.reporte([]).textContent, /Nadie ha canjeado/);
assert.equal((await import('../comun/testers.js')).nombreDe('mercado-pieza'), 'Bazar › Producto');
// ---------- El enlace de la bienvenida abre el Buzón, con la sesión del tester lista para escribir
const antes = globalThis.fetch; globalThis.fetch = async (url, op) => (String(url).includes('carta=mias') ? { ok: true, status: 200, json: async () => ({ activo: true, cartas: [], quedan: 5 }) } : antes(url, op));
await import('../comun/salon.js'); await espera(); d.body.append(alBuzon); alBuzon.click(); await espera(20);
assert.equal(w.location.hash, '#buzon'); assert.ok(!d.getElementById('buzon').classList.contains('oculto') && d.getElementById('perfil').classList.contains('oculto')); assert.ok(d.querySelector('#buzon-cuerpo form textarea'), 'puede escribir su carta');

console.log('Testers: cuentas del reporte, rastro, aviso, canje, salir y panel de Equipo, bien.'); process.exit(0);
