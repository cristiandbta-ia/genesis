// Guardados del progreso: dos escrituras de la misma cuenta al mismo tiempo no se pisan. Usa las funciones del servidor de verdad
// (api/progreso.js, api/biblioteca.js y api/partida/enviar.js) con una base falsa que responde tarde y en desorden, como la real.
import assert from 'node:assert/strict';
process.env.RETO_SECRETO = 'x'.repeat(40); process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a';

// ---------- Base falsa: filtros, «ignorar repetidos», «mezclar» y solo devolver lo que de verdad cambió
const LLAVES = { progreso: ['usuario_id'], monedas: ['usuario_id'], canjes: ['codigo', 'usuario_id'], premios_semana: ['semana', 'juego', 'usuario_id'], compras_libros: ['usuario_id', 'libro_id'], marcas: ['usuario_id', 'juego', 'semana'] };
let T = {}, choques = 0, demora = 6; const copia = (x) => JSON.parse(JSON.stringify(x));
const cumple = (f, k, v) => { const [, op, x] = /^(\w+)\.(.*)$/.exec(v) || []; const y = f[k] ?? null; return op === 'eq' ? String(y) === x : op === 'neq' ? String(y) !== x : op === 'is' ? String(y) === x : op === 'lt' ? y < x : op === 'gte' ? y >= x : op === 'in' ? x.slice(1, -1).split(',').includes(String(y)) : true; };
const buscar = (t, q) => (T[t] || (T[t] = [])).filter((f) => [...q.entries()].every(([k, v]) => ['select', 'order', 'limit', 'on_conflict'].includes(k) || (k === 'or' ? v.slice(1, -1).split(',').some((c) => cumple(f, c.slice(0, c.indexOf('.')), c.slice(c.indexOf('.') + 1))) : cumple(f, k, v))));
// Lo mismo que supabase/testers.sql para un código normal.
const canjearEnBase = ({ p_codigo: codigo, p_usuario: u }) => {
  const c = (T.codigos || []).find((x) => x.codigo === codigo); T.canjes = T.canjes || []; if (!c || !c.activo) return { estado: 'no_existe' };
  const da = { monedas: c.monedas, xp: c.xp, doradas: c.doradas, diamantes: 0 }; const ya = T.canjes.find((x) => x.codigo === codigo && x.usuario_id === u); if (ya) return { ...da, estado: 'repetido', xp: ya.xp, fin: null };
  T.canjes.push({ codigo, usuario_id: u, xp: c.xp }); c.usos += 1; Object.assign(T.monedas[0], { banco: T.monedas[0].banco + c.monedas, doradas_extra: T.monedas[0].doradas_extra + c.doradas }); return { ...da, estado: 'ok', fin: null };
};
globalThis.fetch = async (url, op = {}) => {
  const rato = () => new Promise((r) => setTimeout(r, Math.random() * demora)); await rato();
  const u = new URL(url), m = op.method || 'GET', q = u.searchParams, pref = (op.headers && op.headers.Prefer) || '';
  let x = []; const cuerpo = op.body ? JSON.parse(op.body) : null, t = u.pathname.replace('/rest/v1/', '');
  if (u.pathname === '/auth/v1/user') { const id = /^Bearer tok-(.+)$/.exec(op.headers.Authorization || ''); x = { id: id[1] }; }
  else if (t === 'rpc/canjear_codigo') x = canjearEnBase(cuerpo); // un solo paso, como en la base
  else if (t.startsWith('rpc/')) x = null;
  else if (m === 'GET') x = copia(buscar(t, q));
  else if (m === 'PATCH') { const l = buscar(t, q); if (t === 'progreso' && !l.length) choques += 1; l.forEach((f) => Object.assign(f, cuerpo)); x = copia(l); }
  else if (m === 'DELETE') { const l = buscar(t, q); T[t] = T[t].filter((f) => !l.includes(f)); }
  else for (const n of [].concat(cuerpo)) { const l = LLAVES[t], igual = l && (T[t] || (T[t] = [])).find((f) => l.every((k) => f[k] === n[k])); if (!igual) { (T[t] || (T[t] = [])).push(copia(n)); x.push(copia(n)); } else if (pref.includes('merge')) { Object.assign(igual, copia(n)); x.push(copia(igual)); } }
  if (!pref.includes('representation') && m !== 'GET' && u.pathname.startsWith('/rest') && t !== 'rpc/canjear_codigo') x = null;
  await rato(); return { ok: true, status: 200, json: async () => x, text: async () => (x === null ? '' : JSON.stringify(x)) };
};
const { default: progreso } = await import('../api/progreso.js'), { default: biblioteca } = await import('../api/biblioteca.js'), { cambiarProgresoDe, ahoraMexico } = await import('../api/_lib/progreso.js');
const { estadoVacio, premioDeLugar, semanaConPremio, PROTECTOR, PASES } = await import('../comun/progreso.js'), { semanaDe } = await import('../api/_lib/juegos.js'), { hoy } = await import('../api/_lib/firma.js');
const A = '11111111-1111-4111-8111-111111111111', { fecha } = ahoraMexico();
const llamar = async (fn, body, id = A) => { const r = { code: 0, status(c) { this.code = c; return this; }, json(b) { this.body = copia(b); return this; }, setHeader() {} }; await fn({ method: 'POST', headers: { authorization: `Bearer tok-${id}` }, query: {}, body }, r); return r; };
const pedir = (accion, datos = {}) => llamar(progreso, { accion, ...datos }), de = () => T.progreso[0].estado;
const empieza = (mas = {}, cont = {}) => { const s = { ...estadoVacio(), ...mas }; s.cont = { ...s.cont, historicasCorregidas: true, mesRevisado: fecha.slice(0, 7), semanaRevisada: semanaDe(fecha), ...cont }; T = { perfiles: [{ id: A, nombre_visible: 'Ana', tipo: 'jugador' }], progreso: [{ usuario_id: A, xp: s.xp, nivel: 1, estado: s, actualizado: '2026-12-01T10:00:00.123456+00:00' }], monedas: [{ usuario_id: A, saldo: 500, banco: 0, doradas_extra: 5, semana_recarga: hoy(), ultima_dorada: null }] }; };
const bien = (l) => l.forEach((r) => assert.ok(r.code === 200 && r.body.activo, `respondió ${r.code}: ${JSON.stringify(r.body)}`));
let rondas = 0;

for (let k = 0; k < 12; k += 1) {
  // 1. Dos teléfonos: uno cambia el avatar, el otro la repisa; llega una venta y se guarda una página de un libro.
  empieza({ xp: 100, objetos: { decorativos: [{ id: 'taza', nombre: 'Taza', icono: '☕' }], armas: [] } });
  T.libros = [{ id: 7, publicado: true, titulo: 'Luna', autor_id: A, archivo: 'x.epub', precio: 1, lectores: 0 }];
  bien(await Promise.all([pedir('avatar', { avatar: { piel: 3, ropa: 6 } }), pedir('vitrina', { decoracion: ['taza'], arma: null }), pedir('actividad', { que: 'clip' }), llamar(biblioteca, { accion: 'pagina', id: 7, pagina: 42 }), pedir('unir', { invitado: { insignias: { variedad: fecha } } }), ...Array.from({ length: 5 }, () => cambiarProgresoDe(A, (s) => { s.xp += 10; s.cont.ventas = (s.cont.ventas || 0) + 1; }).then(() => ({ code: 200, body: { activo: true } })))]));
  const s = de(); assert.equal(s.avatar.ropa, 6, 'el avatar quedó'); assert.equal(s.vitrina.decoracion[0], 'taza', 'la repisa quedó'); assert.equal(s.cont.ventas, 5, 'las cinco ventas quedaron'); assert.equal(s.cont.paginas[7], 42, 'la página quedó'); assert.ok(s.insignias.clip && s.insignias.variedad, 'los logros quedaron'); assert.ok(s.xp >= 150, 'la experiencia se sumó'); assert.equal(T.progreso[0].xp, s.xp);

  // 2. Una página que quedó abierta desde antes manda lo mismo de siempre y no borra lo nuevo.
  await Promise.all([pedir('avatar', { avatar: { piel: 1 } }), pedir('visita'), pedir('reportar', { juego: 'salon', texto: 'El botón se ve cortado' })]);
  assert.equal(de().cont.ventas, 5); assert.equal(de().vitrina.decoracion[0], 'taza'); assert.equal(de().avatar.piel, 1); assert.equal(de().ultimaVisita, fecha); assert.equal(de().cont.reportes, 1);

  // 3. La visita del día y los premios de la semana se cobran una sola vez aunque abras dos teléfonos a la vez.
  empieza({}, { semanaRevisada: '2026-01-05', pendientes: [['Aviso', 0]] }); const d = new Date(`${semanaDe(fecha)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 7); const pasada = d.toISOString().slice(0, 10);
  T.marcas = [{ usuario_id: A, juego: 'salto', semana: pasada, puntos: 90 }]; T.vistas = [1, 2, 3].map((id) => ({ id, duenio: A, pagada: false, semana: pasada })); T.titulos = [];
  const v = await Promise.all([pedir('visita'), pedir('visita'), pedir('visita')]); bien(v); const p = semanaConPremio(pasada) ? premioDeLugar(1) : { monedas: 0, doradas: 0 };
  assert.equal(de().cont.premiosSemana, 1, 'un premio'); assert.equal(T.monedas[0].banco, p.monedas); assert.equal(T.monedas[0].doradas_extra, 5 + p.doradas); assert.equal(de().rachaVisita, 1); assert.equal(v.flatMap((r) => r.body.detalle).filter(([x]) => x === 'Aviso').length, 1, 'el aviso sale una vez'); assert.equal(v.flatMap((r) => r.body.detalle).filter(([x]) => x.includes('vistas de')).length, 1, 'las vistas se pagan una vez');
  assert.equal(v.reduce((t, r) => t + r.body.xp, 0), de().xp, 'cada punto se avisó una sola vez');

  // 4. Compras a la vez: nadie paga de más ni pierde lo comprado.
  empieza({ protectores: PROTECTOR.max - 1 }); const c = await Promise.all([pedir('tienda-protector'), pedir('tienda-protector'), pedir('pase-comprar'), pedir('pase-comprar')]);
  assert.equal(de().protectores, PROTECTOR.max); assert.equal(de().cont.pases, 1); assert.deepEqual(c.map((r) => r.code).sort(), [200, 200, 400, 400]); assert.equal(T.monedas[0].saldo + T.monedas[0].banco, 500 - PROTECTOR.precio, 'la plata del que no alcanzó volvió'); assert.equal(T.monedas[0].doradas_extra, 5 - PASES.comun.precio, 'la dorada también');

  // 5. Código promocional en dos teléfonos: se canjea una vez y convive con otros guardados.
  empieza(); T.codigos = [{ codigo: 'GENESIS-1', activo: true, xp: 100, monedas: 0, doradas: 0, usos: 0 }];
  const j = await Promise.all([pedir('canjear', { codigo: 'GENESIS-1' }), pedir('canjear', { codigo: 'GENESIS-1' }), pedir('canjear', { codigo: 'NO-EXISTE' }), pedir('enlinea', { datos: { juego: 'banda', personas: 1 } })]);
  assert.equal(j.flatMap((r) => r.body.detalle || []).filter(([x]) => x === 'Código GENESIS-1').length, 1, 'el código paga una vez'); assert.equal(j[2].code, 400); assert.equal(j[3].code, 200); assert.equal(T.canjes.length, 1); assert.equal(T.codigos[0].usos, 1); assert.equal(de().cont.codigoFallos, 1); assert.ok(de().insignias.codigo && de().insignias['jugar-banda']);

  // 6. Cuenta nueva: dos primeras visitas a la vez crean una sola fila y no pierden nada.
  empieza(); T.progreso = []; bien(await Promise.all([pedir('avatar', { avatar: { piel: 2 } }), pedir('actividad', { que: 'clip' }), pedir('visita')]));
  assert.equal(T.progreso.length, 1); assert.ok(de().insignias.cuenta && de().insignias.clip && de().avatar.piel === 2 && de().ultimaVisita === fecha); rondas += 1;
}
assert.ok(choques > 50, `la prueba debe provocar choques de verdad (${choques})`);

// 7. Una fila sin marca de tiempo también se puede guardar, y la marca siempre avanza aunque el reloj vaya atrasado.
empieza(); T.progreso[0].actualizado = null; bien([await pedir('avatar', { avatar: { piel: 4 } })]); assert.ok(T.progreso[0].actualizado);
T.progreso[0].actualizado = '2099-01-01T00:00:00+00:00'; bien([await pedir('avatar', { avatar: { piel: 5 } })]); assert.equal(T.progreso[0].actualizado, '2099-01-01T00:00:00.001Z'); assert.equal(de().avatar.piel, 5);
// 8. Si de plano no se puede guardar, lo dice en vez de responder que quedó.
const real = globalThis.fetch; globalThis.fetch = async (u, op = {}) => (String(u).includes('/progreso?') && op.method === 'PATCH' ? { ok: true, status: 200, text: async () => '[]' } : real(u, op)); demora = 0;
const no = await pedir('avatar', { avatar: { piel: 6 } }); assert.ok(!no.body.activo && no.body.error); assert.equal(de().avatar.piel, 5);
console.log(`Guardados a la vez: ${rondas} rondas, ${choques} choques resueltos sin perder nada, bien.`);
// Los premios del arcade (semana y mes) usan otro reloj y otra base falsa: van en su propio proceso.
process.exitCode = (await import('node:child_process')).spawnSync(process.execPath, [new URL('./premios.test.js', import.meta.url).pathname], { stdio: 'inherit' }).status;
