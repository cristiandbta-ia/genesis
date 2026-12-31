// Zona de guild: renombre, emblemas, mapa (todo lugar se alcanza caminando) y reglas de la prueba de concepto.
import assert from 'node:assert/strict';
import { renombreDe, NIVELES, siguiente, PARTES } from '../comun/club/renombre.js';
import { normalizarEmblema, emblemaSVG, ESCUDOS, DIBUJOS, COLORES_CLAN } from '../comun/club/emblema.js';
import { CLUB, HALL, LOTES, ASIENTOS, asientosDe, libre, camino, rumbo, alcance } from '../comun/club/mapa.js';
import { orilla } from '../comun/club/gente.js';
import { fuenteDemo } from '../prueba-concepto/club/datos.js';

// Renombre: por persona, no por tamaño.
const chica = renombreDe({ activas: 4, partidas: 40, dias: 7, entraron: 1, siguen: 1, caceria: true }); const grande = renombreDe({ activas: 40, partidas: 120, dias: 5, entraron: 9, siguen: 5 });
assert.equal(chica.renombre, 100); assert.equal(chica.nivel, 5); assert.ok(grande.renombre < chica.renombre && grande.nivel < 5);
assert.equal(renombreDe({}).renombre, 0); assert.equal(renombreDe({}).nivel, 1); assert.equal(renombreDe({ activas: 1, partidas: 999, dias: 99 }).partes.juntos, 40); assert.ok(renombreDe({ activas: 1, partidas: 12 }).partes.juntos < 40, 'una sola persona no llena la barra igual de rápido');
assert.equal(PARTES.reduce((a, b) => a + b.tope, 0), 100); assert.equal(siguiente(100), null); assert.equal(siguiente(0).nivel, 2); assert.equal(NIVELES.length, 5);

// Emblema: cuatro números dentro de sus listas; nada de lo que se mande llega al dibujo.
for (const e of [null, {}, { escudo: 99, dibujo: -1, fondo: 'x', tinta: 3 }, { escudo: '<svg>', dibujo: 2.5 }]) { const n = normalizarEmblema(e, 'a'); assert.ok(ESCUDOS[n.escudo] && DIBUJOS[n.dibujo] && COLORES_CLAN[n.fondo] && COLORES_CLAN[n.tinta]); assert.notEqual(n.fondo, n.tinta); assert.ok(!/<script|undefined/.test(emblemaSVG(e, { titulo: '"><script>' }))); }

// Mapa: desde la entrada se llega a todo sin atravesar muebles ni casas.
const anda = (m, l) => { let { x, z } = m.entrada; for (const [tx, tz] of camino(m, x, z, l.px, l.pz)) for (let k = 0; k < 900; k++) { const d = rumbo(m, x, z, tx, tz, .3); if (!d) break; [x, z] = libre(m, x + d[0] * .08, z + d[1] * .08); } return Math.hypot(x - l.px, z - l.pz); };
for (const m of [CLUB, HALL]) for (const l of [...m.lugares, ...(m === HALL ? LOTES.map((q, k) => ({ id: `casa ${k}`, ...q })) : [])]) { assert.ok(anda(m, l) < .8, `${m.id}: se llega a ${l.id}`); const [a, b] = libre(m, l.px, l.pz); assert.ok(Math.hypot(a - l.px, b - l.pz) < .35, `${l.id}: se puede estar parado ahí`); }
for (const [x, z] of [[99, 99], [-99, 0], [0, -99]]) for (const m of [CLUB, HALL]) { const [a, b] = libre(m, x, z); assert.ok(Math.hypot(a, b) < 45); } assert.ok(alcance(HALL, LOTES[0].px, LOTES[0].pz, Math.sign(LOTES[0].x), 0, 8) < 6, 'la cámara no entra a las casas');

// Asientos: a cada uno se llega y hay dónde pararse junto a él.
assert.equal(ASIENTOS.length, 24); for (const s of ['sodas', 'taller', 'juego', 'platica']) assert.equal(asientosDe(s).length, 4); for (const s of ASIENTOS) { const [px, pz] = orilla(HALL, s, 0, 24); assert.ok(Math.hypot(px - s.x, pz - s.z) < 1.2, `${s.sitio}: cabe junto a la silla`); assert.ok(anda(HALL, { px, pz }) < .8, `${s.sitio}: se llega a la silla`); }
for (const l of HALL.lugares.filter((q) => q.portal)) assert.match(l.portal, /^\/(multi|juegos)\/[a-z-]+\/$/);

// Reglas de la prueba.
const yo = { id: 'yo', nombre: 'Yo', avatar: null }; const f = fuenteDemo(yo); const falla = (p, r) => assert.rejects(p, r);
assert.equal(f.mia(), null); await falla(f.crear({ nombre: 'ab' }), /3 a 24/); await falla(f.crear({ nombre: 'los faroleros' }), /ya lo tiene/); await falla(f.crear({ nombre: 'Buena', etiqueta: 'x' }), /siglas/);
const g = await f.crear({ nombre: 'Casa Nueva', etiqueta: 'cn1', emblema: { escudo: 1, dibujo: 1, fondo: 1, tinta: 7 } }); assert.equal(f.mia(), g); assert.ok(f.soyLider()); assert.equal(g.etiqueta, 'CN1'); assert.equal(g.nivel, 1); await falla(f.crear({ nombre: 'Otra casa' }), /Ya estás/); await falla(f.entrar('g-1'), /Ya estás/);
await f.crearEquipo('Los uno'); await falla(f.crearEquipo('Los dos'), /Ya estás/); await f.salirEquipo(); assert.equal(g.equipos.length, 0);
const m = await f.abrirMesa('ajedrez'); assert.equal(m.max, 2); const m4 = await f.abrirMesa('vitral'); assert.equal(m4.max, 4); await f.dejarMesa(); assert.equal(f.mesa(), null); f.une({ dentroDe: () => null, presentes: () => f.personas.slice(0, 3) }); assert.equal((await f.abrirMesa('vitral')).lugar, 'hall', 'la mesa del hall no pide guild'); await f.dejarMesa(); f.une(null);
await f.salir(); assert.equal(f.mia(), null); assert.equal(f.guild(g.id), null, 'vacía: se cierra y libera su lote'); const r = await f.entrar('g-1'); assert.ok(r.dentro); assert.ok(!f.soyLider()); await falla(f.quitar('demo-1'), /lidera/); await falla(f.invitar('Lía'), /lidera/);
console.log('Zona de guild: renombre, emblemas, mapa y reglas, todo bien.'); process.exit(0);
