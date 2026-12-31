// Perfil propio: la ficha, las ranuras que cambian la ropa, arma y mascota, repisa y colecciones. Se corre con JSDOM_DIR.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom');
const w = new JSDOM('<!doctype html><body><main id="jugador"></main></body>', { url: 'https://genesis.test/jugador/', pretendToBeVisual: true }).window;
for (const k of ['document', 'window', 'localStorage', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent']) globalThis[k] = k === 'window' ? w : w[k];
w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', expira: Date.now() / 1000 + 3600, perfil: { id: 'yo', nombre: 'PLAYER2' } }));
const { normalizar, avatarSVG, TUNICA, AMULETO } = await import('../comun/avatar.js');
const { RANURAS, siguiente, nombreDe } = await import('../comun/ranuras.js');

// Cada ranura da la vuelta completa, sin repetir, y regresa a donde empezó con el color que ya tenías.
const guardado = { piel: 4, cara: 5, cabello: 0, cabelloColor: 4, sombrero: 5, sombreroColor: 0, cuello: 5, cuelloColor: 7, ropa: 1, ropaColor: 8, luz: 2 };
const suelto = { ropaColor: 8, cuelloColor: 7 };
for (const [i, n] of [[0, 9], [1, 16], [2, 9]]) {
  assert.equal(RANURAS[i][1].length, n); let c = guardado; const vistos = new Set();
  for (let k = 0; k < n; k++) { vistos.add(nombreDe(i, c)); assert.deepEqual(normalizar(c, 'x'), c); c = siguiente(i, c, suelto); }
  assert.equal(vistos.size, n, `${RANURAS[i][0]}: cada toque da una pieza distinta`); assert.deepEqual(c, guardado, `${RANURAS[i][0]}: la vuelta regresa igual`);
}
assert.equal(nombreDe(0, guardado), 'Sombrero de mago'); assert.equal(nombreDe(1, { ...guardado, ropa: TUNICA, ropaColor: 0 }), 'Túnica violeta'); assert.equal(nombreDe(2, { ...guardado, cuello: AMULETO, cuelloColor: 1 }), 'Amuleto de rubí');

const enviado = []; let falla = false;
globalThis.fetch = async (u, o) => { const b = o && o.body ? JSON.parse(o.body) : null; enviado.push(b); return falla ? { ok: false, json: async () => ({ error: 'Sin conexión.' }) } : { ok: true, json: async () => ({ ok: true, avatar: normalizar(b.avatar, 'yo') }) }; };
const espera = () => new Promise((r) => setTimeout(r, 5));
const { tarjetaGamer } = await import('../comun/perfil-gamer.js');
const P = (x = {}) => ({ id: 'yo', nombre: 'PLAYER2', nino: false, desde: '2026-12-01T00:00:00Z', nivel: 29, rol: 'escritor', titulo: 'fundador', partidas: 340, insignias: 73, mejorRacha: 12, fama: 11, fans: 0, siguiendo: 0, juegos: [], activoHoy: true, actividad: [], intereses: [], redes: [], proyectos: [], avatar: guardado, bio: 'A rockear', ...x });
const D = w.document; const casa = D.getElementById('jugador'); const pon = (p, o) => { casa.textContent = ''; casa.append(tarjetaGamer(p, o)); return casa; };

// Tu perfil: el orden de sus partes y las cifras de la cuenta.
const p = P(); pon(p, { propio: true, acciones: D.createElement('div') });
assert.deepEqual([...casa.querySelectorAll('h2,.gamer-ahora .etiqueta')].map((x) => x.textContent), ['PERSONAJE', 'ARMA Y MASCOTA', 'TU REPISA', 'ÚLTIMO JUEGO', 'COLECCIONES DEL MULTIVERSO']);
assert.deepEqual([...casa.querySelectorAll('.gamer-stats>*')].map((x) => x.textContent), ['29Nivel', '73Logros', '12Racha', '11Fama', '0Seguidores', '0Seguidos']);
assert.equal(casa.querySelectorAll('.gamer-repisa .gamer-hueco').length, 6); assert.equal(casa.querySelectorAll('.gamer-cole li').length, 5);
assert.ok(!/\d/.test(casa.querySelector('.gamer-colecciones').textContent), 'las colecciones no traen cifras inventadas');
assert.match(casa.querySelector('.gamer-equipo').textContent, /Sin arma.*Mis armas.*Alebrije.*Prestado por ahora/s);
const boton = (t) => [...casa.querySelectorAll('button')].find((b) => b.textContent.trim() === t);
for (const t of ['Cambiar avatar', 'Mis armas', 'Editar repisa']) assert.ok(boton(t), `falta «${t}»`);

// Probar no guarda; «Dejar como estaba» regresa; «Guardar» manda la acción «avatar» de siempre.
const [cabeza, cuerpo, cuello] = casa.querySelectorAll('.ranura'); const figura = () => casa.querySelector('.gamer-avatar').innerHTML.replace(/av\d+/g, 'u'); const de = (c) => { const n = D.createElement('div'); n.innerHTML = avatarSVG(c, 'yo'); return n.innerHTML.replace(/av\d+/g, 'u'); };
const antes = figura(); cuerpo.click(); assert.notEqual(figura(), antes); assert.equal(enviado.length, 0, 'probar no guarda nada'); assert.ok(!boton('Cambiar avatar') && boton('Guardar'));
boton('Dejar como estaba').click(); assert.equal(figura(), antes); assert.ok(boton('Cambiar avatar') && !boton('Guardar')); assert.deepEqual(p.avatar, guardado);
let c = guardado; while (c.ropa !== TUNICA) { cuerpo.click(); c = siguiente(1, c, suelto); } while (c.cuello !== AMULETO) { cuello.click(); c = siguiente(2, c, suelto); }
assert.equal(cuerpo.querySelector('b').textContent, 'Túnica violeta'); assert.match(cuello.getAttribute('aria-label'), /Amuleto de jade/); assert.equal(figura(), de(c));
falla = true; boton('Guardar').click(); await espera(); assert.match(casa.querySelector('.gamer-aviso').textContent, /Sin conexión/); assert.deepEqual(p.avatar, guardado, 'si falla, tu avatar sigue igual'); assert.ok(!boton('Guardar').disabled);
falla = false; boton('Guardar').click(); await espera(); assert.deepEqual(enviado.at(-1), { accion: 'avatar', avatar: c }); assert.deepEqual(p.avatar, c); assert.ok(boton('Cambiar avatar'));
// El editor completo abre con lo que estabas probando y ofrece los colores de la túnica.
cabeza.click(); boton('Cambiar avatar') || boton('Dejar como estaba').click(); boton('Cambiar avatar').click();
const filas = [...D.querySelectorAll('.avatar-fila')]; const fila = (t) => filas.find((f) => f.querySelector('.etiqueta').textContent === t);
assert.match(fila('ROPA').textContent, /Túnica · 7\/7/); assert.equal(fila('ROPA').querySelectorAll('.avatar-tono').length, 10); assert.equal(fila('ROPA').querySelector('.avatar-tono').getAttribute('aria-label'), 'Color violeta');
assert.match(fila('CUELLO').textContent, /Amuleto · 7\/7/); assert.equal(fila('CUELLO').querySelectorAll('.avatar-tono').length, 3); D.querySelector('.avatar-editor').remove();

// Otra persona: su escena de siempre, sin ranuras, sin botones de cambiar y sin colecciones. Una túnica también se ve en plano.
pon(P({ id: 'otra', avatar: c, decoracion: [{ id: 'a', nombre: 'Copa', icono: '🏆' }] }), { acciones: D.createElement('div') });
assert.ok(casa.querySelector('.gamer-cuarto .gamer-repisa') && casa.querySelector('.gamer-cuarto .gamer-arma.vacia') && casa.querySelector('.gamer-avatar svg'));
assert.ok(!casa.querySelector('.ranura,.gamer-equipo,.gamer-colecciones,.gamer-pies')); assert.equal(figura().length > 500, true);
// Cuenta de niño: solo tres cifras. Una frase larga pasa a su propio renglón.
pon(P({ nino: true, bio: null }), { propio: true }); assert.deepEqual([...casa.querySelectorAll('.gamer-stats span')].map((x) => x.textContent), ['Nivel', 'Logros', 'Racha']);
pon(P({ bio: 'x'.repeat(160) }), { propio: true }); assert.ok(casa.querySelector('.gamer-ficha>.gamer-frase.larga'));
// Un arma de verdad se ve en su ficha.
pon(P({ arma: { id: 'z', nombre: 'Lanza', icono: '🗡️' } }), { propio: true }); assert.match(casa.querySelector('.equipo-base.lleno').textContent, /Lanza/);
console.log('ranuras: ficha, ranuras, guardar, perfil ajeno y cuenta de niño bien'); process.exit(0);
