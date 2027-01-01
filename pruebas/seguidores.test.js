// Lo que se ve del Perfil: solo Seguidores y Seguidos para todos; Amigos y Recientes solo para su dueño. Más la maquinita, los correos y los términos.
// Con respuestas falsas. JSDOM_DIR apunta a node_modules/jsdom.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom'); const lee = (x) => readFileSync(new URL(`../${x}`, import.meta.url), 'utf8');
const w = new JSDOM('<main></main>', { url: 'https://genesis.test/', pretendToBeVisual: true }).window; const d = w.document;
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'history', 'CustomEvent', 'Event', 'HTMLElement', 'Node']) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
w.matchMedia = () => ({ matches: true, addEventListener() {} }); globalThis.matchMedia = w.matchMedia; const espera = () => new Promise((r) => setTimeout(r, 20));
const { tarjetaAmigos } = await import('../comun/amigos.js');
const persona = (nombre, enLinea) => ({ nombre, nivel: 2, avatar: null, linea: enLinea ? { enLinea: true } : { enLinea: false, visto: new Date(Date.now() - 36e5).toISOString() } });
// Tú sigues a Beto, Dani y Eli; Beto, Caro y Eli te siguen. Beto y Eli son amigos; Eli está en línea.
const datos = { amigos: ['b', 'e'], fans: ['b', 'c', 'e'], siguiendo: ['b', 'd', 'e'], recientes: [], totales: { amigos: 2, fans: 3, siguiendo: 3 }, personas: { b: persona('Beto'), c: persona('Caro'), d: persona('Dani'), e: persona('Eli', true) }, sigo: ['b', 'd', 'e'] };
const fichas = (t) => [...t.querySelectorAll('[role=tab]')].map((x) => x.textContent); const filas = (t) => [...t.querySelectorAll('.amigos-lista li')].map((x) => x.textContent.trim());
let t = tarjetaAmigos(datos, { propio: true, conCuenta: true, yo: 'a' }); d.body.append(t);
assert.deepEqual(fichas(t), ['Amigos1', 'Seguidores3', 'Seguidos3', 'Recientes'], 'en Amigos solo se cuenta quién está en línea'); assert.equal(t.querySelector('[role=tab]').getAttribute('aria-label'), 'Amigos, 1 en línea');
assert.match(filas(t)[0], /^EliNivel 2En línea/, 'primero quien está en línea'); assert.match(filas(t)[1], /^Beto/);
t.abrir('fans'); assert.equal(filas(t).length, 3); assert.match(filas(t)[0], /Beto.*se siguen/); assert.match(filas(t)[1], /Caro.*te sigue.*Seguir$/); t.abrir('siguiendo'); assert.match(filas(t)[1], /^DaniNivel 2/); assert.ok(!/se siguen/.test(filas(t)[1]));
t = tarjetaAmigos({ ...datos, sigo: [] }, { propio: false, conCuenta: true, yo: 'z' }); assert.deepEqual(fichas(t), ['Seguidores3', 'Seguidos3'], 'en el perfil de otra persona no hay Amigos ni Recientes'); t.abrir('amigos'); assert.equal(t.lista(), 'fans'); assert.ok(!/se siguen|te sigue/.test(t.textContent));
t = tarjetaAmigos({ ...datos, amigos: [], fans: [], siguiendo: [], totales: { amigos: 0, fans: 0, siguiendo: 0 } }, { propio: true }); assert.match(t.textContent, /Aún no tienes amigos.*Solo tú ves esta lista/);
for (const f of ['comun/amigos.js', 'comun/perfil-gamer.js', 'comun/jugador.js', 'comun/campana.js', 'index.html']) assert.ok(!/['>\s](Fans?|tus fans)['<\s.]/.test(lee(f).replace(/\/\/.*$/gm, '')), `${f}: se dice «Seguidores»`);
assert.match(lee('comun/perfil-gamer.js'), /'Seguidor' : 'Seguidores', 'fans'\], \[p\.siguiendo, 'Seguidos'/);

// La maquinita: el mismo dibujo del menú, arriba, en el Perfil propio y en el de otros.
const inicio = new JSDOM(lee('index.html')).window.document; const jugador = new JSDOM(lee('jugador/index.html')).window.document; const delMenu = inicio.querySelector('nav.menu a[data-pestana=salon] svg').innerHTML;
for (const p of [inicio, jugador]) { const a = p.querySelector('header.barra .ir-salon'); assert.ok(a && a.getAttribute('href') === '/#salon' && a.getAttribute('aria-label') === 'Ir al Salón'); assert.equal(a.querySelector('svg').innerHTML, delMenu); }
assert.ok(inicio.querySelector('.ir-salon').classList.contains('solo-perfil'), 'en la portada solo sale con el Perfil abierto');

// Comunicaciones: sale apagado al crear la cuenta, se activa solo con el botón y se quita en el Perfil.
const { ofrecerCorreos, pintarCorreos } = await import('../comun/comunicaciones.js'); let estado = { si: false }; let falla = false; const mandados = [];
globalThis.fetch = async (u, op = {}) => { const c = op.body ? JSON.parse(op.body) : null; if (c) mandados.push(c); if (falla) return { ok: false, json: async () => ({ error: 'No hubo respuesta. Intenta de nuevo.' }) }; if (c && !estado.pendiente) estado = { si: c.quiero, fecha: '2026-12-30T18:00:00Z' }; return { ok: true, json: async () => estado }; };
w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', perfil: { id: 'a', nombre: 'Ana', tipo: 'adulto' } }));
const caja = d.createElement('div'); d.body.append(caja); const boton = (x) => [...caja.querySelectorAll('button')].find((b) => b.textContent === x);
let eligio = false; let p = ofrecerCorreos(caja).then(() => { eligio = true; }); await espera(); assert.equal(mandados.length, 0, 'nada se activa solo'); boton('Ahora no').click(); await p; assert.ok(eligio && !mandados.length);
p = ofrecerCorreos(caja); falla = true; boton('Recibir comunicaciones oficiales').click(); await espera(); assert.match(caja.textContent, /No hubo respuesta/); falla = false; boton('Recibir comunicaciones oficiales').click(); await espera(); assert.deepEqual(mandados.pop(), { quiero: true }); assert.match(caja.textContent, /Listo/); boton('Seguir').click(); await p;
await pintarCorreos(caja); assert.match(caja.textContent, /activadas desde el 30 de diciembre de 2026/); boton('Dejar de recibirlas').click(); await espera(); assert.deepEqual(mandados.pop(), { quiero: false }); assert.match(caja.textContent, /apagadas/);
estado = { si: false, pendiente: true }; await pintarCorreos(caja); assert.ok(caja.querySelector('button').disabled && /No se pudo guardar/.test(caja.textContent));
w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', perfil: { id: 'n', nombre: 'Leo', tipo: 'nino' } })); await pintarCorreos(caja); assert.ok(caja.classList.contains('oculto') && !caja.textContent, 'una cuenta de niño no las ve');

// Términos: enlazados al crear la cuenta, en el Perfil y en la portada; la fecha del texto es la de la versión que se guarda.
const { VERSION } = await import('../comun/terminos.js'); const terminos = new JSDOM(lee('terminos/index.html')).window.document; const [, a, m, dia] = VERSION.match(/(\d{4})-(\d\d)-(\d\d)$/);
assert.ok(inicio.querySelector('#f-crear a[href="/terminos/"]') && inicio.querySelector('#s-cuenta > section > p a[href="/terminos/"]') && inicio.querySelector('.portada-pie a[href="/terminos/"]'));
assert.ok(terminos.body.textContent.includes(`${Number(dia)} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1]} de ${a}`), 'la página dice la fecha de su versión');
for (const id of ['uso', 'comunicaciones', 'datos']) assert.ok(terminos.getElementById(id)); assert.ok(terminos.querySelector('meta[name=robots][content=noindex]')); assert.equal(VERSION.startsWith('borrador'), /Borrador/.test(terminos.body.textContent));
// Un invitado ve primero «Iniciar sesión»; crear cuenta es la segunda opción.
{ const campos = (id) => [...inicio.querySelectorAll(`#${id} input`)].map((x) => `${x.name}:${x.autocomplete || x.getAttribute('autocomplete')}`); assert.deepEqual(campos('f-entrar'), ['nombre:username', 'clave:current-password'], 'se entra con el nombre de jugador'); assert.deepEqual(campos('f-crear'), ['correo:email', 'nombre:username', 'clave:new-password']); }
{ const f = [...inicio.querySelectorAll('#s-cuenta form.formulario[autocomplete=on]')]; assert.deepEqual(f.map((x) => x.id), ['f-entrar', 'f-crear']); assert.deepEqual([...f[0].querySelectorAll('button')].map((b) => [b.textContent, b.classList.contains('secundario')]), [['Iniciar sesión', false], ['Crear cuenta', true]]); assert.match(lee('comun/salon.js'), /Juegas como invitado[^;]*;[^;]*verForm\('f-entrar'\)/); }
console.log('seguidores ok · listas propias y ajenas, maquinita, comunicaciones y términos'); process.exit(0);
