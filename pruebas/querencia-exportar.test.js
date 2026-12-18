// Querencia → Genesis: la calabaza de una medalla pasa al perfil como coleccionable pagando su valor en oro.
// Se prueba la lógica del juego (cobra solo al confirmar Genesis, la clave no cambia) y el servidor con una base falsa
// (una calabaza no entra dos veces, ni en otra cuenta; tope diario; hay que haber jugado Querencia).
import assert from 'node:assert/strict';
import * as L from '../multi/querencia/logica.js';

// ---------- En el juego ----------
const S = L.newGame(0);
S.medallas = [{ id: 900, place: 3, h: 131.4, cls: 'enorme', n: 2, tok: 'qprueba123' }, { id: 901, place: 47, h: 25.3, cls: 'mediana', n: 1 }];
S.coins = 100;
assert.equal(L.medalKey(S.medallas[0]), 'qprueba123', 'las medallas nuevas usan su ficha');
assert.equal(L.medalKey(S.medallas[1]), 'v-1-901-47-25.3', 'las medallas de antes tienen una clave fija');
assert.equal(L.exportCost(S.medallas[0]), L.medalValue(3), 'cuesta el oro que vale la medalla');
const caro = L.canExport(S, 900); assert.equal(caro.ok, false, 'sin oro suficiente no se puede'); assert.match(caro.msg, /faltan/);
assert.equal(S.medallas.length, 2, 'revisar no cobra ni quita nada');
S.coins = 6000;
const c = L.canExport(S, 900); assert.ok(c.ok); assert.equal(c.cost, 5000);
const e = L.exportMedal(S, 900, { codigo: 'GEN-Q3-1' });
assert.equal(e.cost, 5000); assert.equal(S.coins, 1000);
assert.ok(!S.medallas.some((m) => m.id === 900), 'la medalla sale de la bolsa');
assert.equal(S.exportadas[0].codigo, 'GEN-Q3-1');
assert.equal(L.exportMedal(S, 900).ok, false, 'no se exporta dos veces desde el juego');
const g = L.exportMedal(S, 901, { gratis: true }); assert.equal(g.cost, 0, 'si ya la tiene otra cuenta, sale sin cobrar');
// La medalla nueva del concurso trae su ficha y la partida guardada la conserva.
const S2 = L.newGame(0); S2.level = 6; S2.alacena = [{ id: 77, h: 30, place: 40, cls: 'mediana' }];
S2.concurso = { next: S2.now, stage: 'abierto', entry: 77, n: 0, t: L.CAL.open };
L.tick(S2, 1);
assert.equal(S2.medallas.length, 1); assert.match(S2.medallas[0].tok, /^q[a-z0-9]+$/);
const leida = L.leerPartida(JSON.stringify({ S: S2, dayT: .3, at: 1 }));
assert.equal(L.medalKey(leida.S.medallas[0]), L.medalKey(S2.medallas[0]), 'la clave sobrevive a guardar y leer');

// ---------- En el servidor (base falsa) ----------
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const db = { exportes: [], inv: [], progreso: { A: { porJuego: { querencia: { partidas: 1 } } }, B: { porJuego: { querencia: { partidas: 1 } } }, C: { porJuego: {} } } };
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url); const p = u.pathname.replace('/rest/v1/', ''); const q = u.searchParams;
  const ok = (x) => ({ ok: true, status: 200, text: async () => JSON.stringify(x) });
  if (p === 'progreso') { const id = q.get('usuario_id').slice(3); return ok(db.progreso[id] ? [{ estado: db.progreso[id] }] : []); }
  if (p === 'exportes_juego') {
    let f = db.exportes;
    if (q.get('clave')) f = f.filter((x) => x.clave === q.get('clave').slice(3));
    if (q.get('usuario_id')) f = f.filter((x) => x.usuario_id === q.get('usuario_id').slice(3));
    if (q.get('inventario')) { const ids = q.get('inventario').slice(4, -1).split(',').map(Number); f = f.filter((x) => ids.includes(x.inv)).map((x) => ({ inventario: x.inv, usuario_id: x.usuario_id, datos: x.datos })); }
    return ok(f);
  }
  if (p === 'rpc/querencia_exportar') {
    const b = JSON.parse(op.body); const ya = db.exportes.find((x) => x.clave === b.p_clave);
    if (ya) return ok({ repetida: true, mia: ya.usuario_id === b.p_usuario, codigo: ya.codigo });
    const n = db.inv.filter((x) => x.lugar === b.p_lugar).length + 1; const codigo = `GEN-Q${b.p_lugar}-${n}`;
    db.inv.push({ id: db.inv.length + 1, lugar: b.p_lugar, dueno: b.p_usuario, codigo });
    db.exportes.push({ clave: b.p_clave, usuario_id: b.p_usuario, codigo, oro: b.p_oro, creado: new Date().toISOString(), inv: db.inv.length, datos: { lugar: b.p_lugar, altura: b.p_altura, clase: b.p_clase, concurso: b.p_concurso, granja: b.p_granja } });
    return ok({ repetida: false, mia: true, codigo, ejemplar: n, rareza: 'legendaria' });
  }
  if (p === 'perfiles') return ok([{ id: 'A', nombre_visible: 'PLAYER2' }]);
  if (p === 'inventario') return ok(db.inv.filter((x) => x.dueno === q.get('dueno').slice(3)).map((x) => ({ id: x.id, objeto: `querencia-calabaza-${x.lugar}`, ejemplar: 1, codigo: x.codigo })));
  throw new Error(`ruta inesperada ${p}`);
};
const { exportarCalabaza, decorativosDe, conColeccion, TOPE_DIA } = await import('../api/_lib/querencia.js');
const llamar = async (uid, cuerpo) => { let estado = 0, json = null; const res = { status(s) { estado = s; return this; }, json(j) { json = j; return this; } }; await exportarCalabaza({ body: { accion: 'querencia-exportar', ...cuerpo } }, res, { id: uid }); return { estado, ...json }; };
const cal = { clave: 'qprueba123', lugar: 3, altura: 131.4, clase: 'enorme', concurso: 2, oro: 1, granja: 'La <b>Querencia</b>' };

let r = await llamar('A', cal);
assert.equal(r.estado, 200); assert.ok(r.ok); assert.equal(r.codigo, 'GEN-Q3-1'); assert.equal(r.oro, 5000, 'el oro lo calcula el servidor, no el teléfono');
assert.equal(db.exportes[0].oro, 5000); assert.equal(db.exportes[0].datos.granja, 'La bQuerencia/b', 'el nombre de la granja se limpia');
r = await llamar('A', cal); assert.ok(r.ok && r.repetida, 'la misma calabaza otra vez: ya estaba'); assert.equal(db.inv.length, 1, 'no se duplica');
r = await llamar('B', cal); assert.equal(r.estado, 409); assert.ok(r.otraCuenta, 'otra cuenta no puede llevar la misma calabaza'); assert.equal(db.inv.length, 1);
r = await llamar('C', { ...cal, clave: 'qotra' }); assert.equal(r.estado, 400, 'hay que haber jugado Querencia con la cuenta');
for (const [k, v] of Object.entries({ lugar: 0, altura: -1, clase: 'rara', concurso: 0, clave: 'a b' })) assert.equal((await llamar('A', { ...cal, clave: 'qvalida', [k]: v })).estado, 400, `rechaza ${k} = ${v}`);
for (let k = 1; k < TOPE_DIA; k += 1) assert.ok((await llamar('A', { ...cal, clave: `qdia${k}`, lugar: 50 })).ok);
r = await llamar('A', { ...cal, clave: 'qdemas', lugar: 50 }); assert.equal(r.estado, 429, `tope de ${TOPE_DIA} al día`);
r = await llamar('A', cal); assert.ok(r.ok && r.repetida, 'una que ya llevó sí responde aunque llegue al tope');

// Repisa: las calabazas que tienes aparecen como objetos decorativos, sin guardarse en el progreso.
const deco = await decorativosDe('A');
assert.equal(deco.length, TOPE_DIA); assert.equal(deco[0].icono, '', 'sin el emoji de Halloween: se dibuja la calabaza tradicional'); assert.match(deco[0].id, /^inv-\d+$/);
const tercera = deco.find((x) => x.dibujo.lugar === 3);
assert.deepEqual(tercera.dibujo, { tipo: 'calabaza', lugar: 3, clase: 'enorme' }, 'la repisa sabe dibujar la calabaza con su medalla');
assert.match(tercera.descripcion, /131\.4 cm, cultivada por PLAYER2 en la granja «La bQuerencia\/b»\. 3º lugar del concurso #2/, 'dice cuánto mide y quién la cultivó');
const s = { objetos: { decorativos: [{ id: 'x', nombre: 'Trofeo', icono: '🏆' }] } };
const sv = conColeccion(s, deco); assert.equal(sv.objetos.decorativos.length, TOPE_DIA + 1); assert.equal(s.objetos.decorativos.length, 1, 'no cambia el progreso guardado');
const { normalizarVitrina, vitrinaDe } = await import('../comun/vitrina.js');
const v = normalizarVitrina({ decoracion: [deco[0].id, 'x', 'inv-999'] }, sv);
assert.deepEqual(v.decoracion.slice(0, 3), [deco[0].id, 'x', null], 'solo calabazas que son tuyas');
assert.equal(vitrinaDe({ ...s, vitrina: v }).decoracion[0], null, 'si ya no es tuya (la vendiste), sale de la repisa');

// El dibujo: la medalla lleva el lugar y la calabaza crece con su clase.
const { calabazaSVG, colorMedalla } = await import('../multi/querencia/calabaza-svg.js');
const chica = calabazaSVG({ lugar: 95, clase: 'pequena' }), grande = calabazaSVG({ lugar: 1, clase: 'magnifica' });
assert.match(grande, />1º<\/text>/); assert.match(calabazaSVG({ lugar: 5, clase: 'gigante' }, 40), /r="15"[^>]*\/>.*>5º<\/text>/, 'en la repisa la medalla del 5º se ve grande'); assert.match(chica, />95º<\/text>/); assert.match(grande, /aria-label="Calabaza magnífica, 1º lugar"/);
const alto = (t) => Number(/<ellipse cx="27" cy="([\d.]+)" rx="[\d.]+" ry="([\d.]+)" fill="#f[7f][a-f0-9]+"/.exec(t)[2]);
assert.ok(alto(grande) > alto(chica) * 1.5, 'la magnífica se ve mucho más grande que la pequeña');
assert.equal(colorMedalla(2), '#f2c14e'); assert.equal(colorMedalla(98), '#9b7fd1');
assert.match(vitrinaDe({ objetos: { decorativos: [tercera] }, vitrina: { decoracion: [tercera.id] } }).decoracion[0].descripcion, /PLAYER2/, 'el perfil público también ve la descripción');

console.log('querencia-exportar: la calabaza pasa al perfil una sola vez, cobra su valor en oro y va a la repisa OK');
