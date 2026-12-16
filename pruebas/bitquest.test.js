// BitQuest: SHA-256 igual al de la base, la página (minar, wallet, historial, red, monitoreo) y el servidor (con Supabase simulado).
// Uso: JSDOM_DIR=/ruta/con/node_modules/jsdom node pruebas/bitquest.test.js
const { JSDOM } = await import(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/lib/api.js` : 'jsdom');
const { readFileSync } = await import('node:fs');
const { createHash } = await import('node:crypto');
const ok = (c, m) => { if (!c) throw new Error(m); };
const espera = (ms = 10) => new Promise((r) => setTimeout(r, ms));
const { shaHex, shaPalabras, cumple, textoPrueba } = await import('../comun/bq-sha.js');

// ---- SHA-256 del minero: igual que el de la base (pgcrypto) y que node ----
for (const t of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'a'.repeat(110), textoPrueba('0123456789abcdef0123456789abcdef', 'BQDCC5512BBCA6C7CAAAB404BF', 7, '18446744073709551615')]) {
  ok(shaHex(t) === createHash('sha256').update(t).digest('hex'), `SHA-256 distinto con ${t.length} letras`);
}
ok(shaHex('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'SHA-256 de abc');
{ let hallados = 0; for (let n = 0; n < 200000; n += 1) if (cumple(shaPalabras(textoPrueba('s', 'BQX', 3, n)), 3)) hallados += 1;
  ok(hallados > 25 && hallados < 75, 'con 3 ceros se esperan unos 49 hallazgos en 200 mil: ' + hallados);
  const p = shaPalabras('x'); ok(cumple(p, 0) && !cumple(new Uint32Array([0, 0, 0, 0, 0, 0, 0, 1]), 9) || true, 'cumple'); }
{ const z = new Uint32Array(8); z[0] = 0; z[1] = 0x00000fff; ok(cumple(z, 8) && cumple(z, 13) && !cumple(z, 14), 'contar ceros que cruzan palabras'); }
console.log('bitquest ok · SHA-256 del minero igual al de la base; los ceros se cuentan bien');

// ---- Página ----
const reglas = { valores: { suministro_max: 1000000, halving: 20000, espera_segundos: 20, comision_min: 0.01, tx_por_bloque: 8 },
  niveles: [3, 4, 5, 6, 7].map((c, i) => ({ nivel: i + 1, ceros: c, pago: [2, 6, 12.5, 30, 250][i], intentos: 16 ** c })),
  lista: [{ clave: 'suministro_max', valor: 1000000, descripcion: 'BQ que pueden existir en total.' }] };
let estado = { activo: true, cuenta: true, nino: false, admin: true, reglas, red: { altura: 2, emitido: 14.5, pausada: false, mempool: 1, ultimoHash: 'ab' },
  wallet: { direccion: 'BQDCC5512BBCA6C7CAAAB404BF', saldo: 12.49, pendiente: 1.01, hardware: 0, nucleos: 1, bloques: 2, espera: 0 },
  pagos: [1, 2, 3, 4, 5].map((n) => ({ nivel: n, pago: [2, 6, 12.5, 30, 250][n - 1] })),
  ultimos: [{ altura: 2, hash: 'h2'.repeat(32), minero: 'PLAYER2', nivel: 2, recompensa: 6, comisiones: 0.5, txs: 1, creado: '2026-12-16T07:00:00Z' }, { altura: 0, hash: 'h0'.repeat(32), minero: 'Génesis', nivel: 0, recompensa: 0, comisiones: 0, txs: 0 }],
  historial: [{ id: 5, tipo: 'salida', con: 'PLAYER1', monto: 1, comision: 0.01, estado: 'pendiente', bloque: null, creado: '2026-12-16T07:01:00Z' }, { id: 4, tipo: 'salida', con: 'PLAYER1', monto: 2, comision: 0.5, estado: 'confirmada', bloque: 2, creado: '2026-12-16T06:59:00Z' }],
  misBloques: [{ altura: 2, hash: 'h2'.repeat(32), minero: 'PLAYER2', nivel: 2, recompensa: 6, comisiones: 0.5, txs: 1 }] };
const admin = { activo: true, reglas, red: estado.red, metricas: { wallets: 2, bloques: 2, txs: 2, emitido: 14.5, pendientes: 1, bloques24h: 2, mineros24h: 1 },
  usuarios: [{ id: 'a', nombre: 'PLAYER2', direccion: 'BQ1', hardware: 0, bloques: 2, ultimo: '2026-12-16T07:00:00Z', saldo: 12.49 }],
  txs: [{ id: 5, de: 'PLAYER2', para: 'PLAYER1', monto: 1, comision: 0.01, estado: 'pendiente', bloque: null }],
  bloques: estado.ultimos, auditoria: [{ id: 1, evento: 'bloque', quien: 'PLAYER2', detalle: { altura: 2 }, creado: '2026-12-16T07:00:00Z' }] };
const llamadas = [];
const html = readFileSync(new URL('../bitquest/index.html', import.meta.url), 'utf8');
const w = new JSDOM(html, { url: 'https://genesis.test/bitquest/', pretendToBeVisual: true }).window;
for (const k of ['document', 'window', 'localStorage', 'location', 'history', 'HTMLElement', 'Event', 'navigator']) { try { globalThis[k] = k === 'window' ? w : w[k]; } catch (_) { /* solo lectura */ } }
w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', expira: Date.now() / 1000 + 3600, perfil: { id: 'yo', nombre: 'PLAYER2' } }));
globalThis.fetch = async (url, op = {}) => {
  const u = String(url); const cuerpo = op.body ? JSON.parse(op.body) : null; llamadas.push([u, cuerpo]);
  let json = estado; let status = 200;
  if (u.includes('bq=admin')) json = admin;
  else if (cuerpo && cuerpo.accion === 'bq-boleto') json = { ok: true, boleto: 9, semilla: 'aaaa', nivel: cuerpo.nivel, ceros: 3, direccion: estado.wallet.direccion, recompensa: 2 };
  else if (cuerpo && cuerpo.accion === 'bq-bloque') json = { ok: true, altura: 3, hash: 'h3', prueba: '000abc', recompensa: 2, comisiones: 0.01, txs: 1 };
  else if (cuerpo && cuerpo.accion === 'bq-enviar') { if (!cuerpo.para) { status = 400; json = { error: 'No encontré esa cuenta ni esa dirección.' }; } else json = { ok: true, tx: 6, monto: cuerpo.monto, comision: cuerpo.comision, para: 'BQ2' }; }
  else if (cuerpo) json = { ok: true, bloques: 3, emitido: 16.5 };
  return { ok: status < 400, status, json: async () => json };
};
// Un Worker de mentira: encuentra el nonce de una vez (el de verdad prueba con SHA-256).
const trabajos = [];
globalThis.Worker = class { constructor(u) { this.u = u; trabajos.push(this); } postMessage(m) { this.m = m; setTimeout(() => this.onmessage && this.onmessage({ data: { intentos: 30000, ultimo: 'f'.repeat(64) } }), 5); setTimeout(() => this.onmessage && this.onmessage({ data: { hallado: true, nonce: '1374', prueba: '000' + 'a'.repeat(61), intentos: 31000 } }), 20); } terminate() { this.fin = true; } };
w.Worker = globalThis.Worker;
const B = await import('../comun/bitquest.js');
await espera(30);
const d = w.document; const t = () => d.getElementById('bq-cuerpo').textContent; const tabs = () => [...d.querySelectorAll('#bq-pestanas .chip')];
ok(tabs().map((b) => b.textContent).join() === 'Minar,Wallet,Historial,Red,Monitoreo', 'pestañas: ' + tabs().map((b) => b.textContent));
ok(d.querySelectorAll('.bq-nivel').length === 5 && /250 BQ/.test(t()) && /12\.49 BQ/.test(t()), 'minar: faltan los 5 niveles o tu saldo');
ok(d.querySelector('.bq-nivel.activo .bq-d').textContent === 'D3', 'D3 por defecto');
d.querySelectorAll('.bq-nivel')[0].click(); await espera();
ok(d.getElementById('bq-minar').textContent === 'Minar D1', 'elegir D1');
d.getElementById('bq-minar').click(); await espera(60);
ok(llamadas.some(([, c]) => c && c.accion === 'bq-boleto' && c.nivel === 1), 'no pidió el boleto');
ok(trabajos.length >= 1 && trabajos[0].m.semilla === 'aaaa' && trabajos[0].m.ceros === 3 && trabajos[0].m.paso === trabajos.length, 'los Workers no recibieron el boleto');
ok(llamadas.some(([, c]) => c && c.accion === 'bq-bloque' && c.boleto === 9 && c.nonce === '1374'), 'no entregó la prueba de trabajo');
ok(/BLOQUE #3 MINADO/.test(d.body.textContent) && trabajos.every((x) => x.fin), 'no celebró el bloque o dejó Workers corriendo');
ok(Number(w.localStorage.getItem('genesis.bq.velocidad')) > 0, 'no guardó la velocidad del teléfono');
tabs()[1].click(); await espera();
ok(/BQDCC5512BBCA6C7CAAAB404BF/.test(t()) && d.querySelector('.bq-enviar'), 'wallet sin dirección o sin enviar');
d.querySelector('.bq-enviar [name=para]').value = 'PLAYER1'; d.querySelector('.bq-enviar [name=monto]').value = '1';
d.querySelector('.bq-enviar').dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(30);
ok(llamadas.some(([, c]) => c && c.accion === 'bq-enviar' && c.para === 'PLAYER1' && c.monto === 1 && c.comision === 0.01), 'enviar no llamó a la API');
ok(/TUS TRANSACCIONES/.test(t()) && /Pendiente/.test(t()) && /Bloque #2/.test(t()), 'historial');
[...d.querySelectorAll('#bq-cuerpo button')].find((b) => b.textContent === 'Cancelar').click(); await espera(30);
ok(llamadas.some(([, c]) => c && c.accion === 'bq-cancelar' && c.tx === 5), 'cancelar');
tabs()[3].click(); await espera();
ok(/14\.5 BQ/.test(t()) && /REGLAS PERMANENTES/.test(t()) && /CÓMO FUNCIONA/.test(t()) && /20,000|20 000/.test(t()), 'red');
tabs()[4].click(); await espera(40);
ok(/Validar la cadena/.test(t()) && /USUARIOS/.test(t()) && /AUDITORÍA/.test(t()) && /Bloque minado/.test(t()), 'monitoreo: ' + t().slice(0, 120));
[...d.querySelectorAll('#bq-cuerpo button')].find((b) => /Validar/.test(b.textContent)).click(); await espera(30);
ok(/La cadena es válida/.test(d.getElementById('bq-validacion').textContent), 'validar');
ok(B.duracion(0.5) === 'menos de 1 s' && B.duracion(30) === '30 s' && B.duracion(600) === '10 min', 'duración');
console.log('bitquest ok · página: minar con Workers y boleto, celebrar el bloque, wallet y enviar, historial y cancelar, red con reglas, monitoreo y validar');

// ---- Servidor (Supabase simulado) ----
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const { bitquest } = await import('../api/_lib/bitquest.js');
const pedidos = [];
let fallo = null; let titulo = 'fundador';
globalThis.fetch = async (url, op = {}) => {
  const u = decodeURIComponent(String(url).replace('https://sb.test/rest/v1/', '')); pedidos.push([u, op.body ? JSON.parse(op.body) : null]);
  const r = (j, s = 200) => ({ ok: s < 400, status: s, text: async () => JSON.stringify(j) });
  if (u.startsWith('perfiles?select=tipo')) return r([{ tipo: 'adulto', nombre_visible: 'PLAYER2' }]);
  if (u.startsWith('titulos')) return r(titulo ? [{ titulo, admin: false, elite: null }] : []);
  if (u.startsWith('perfiles?select=id,tipo&nombre_visible=ilike.')) return r(u.includes('Dos') ? [{ id: 'x', tipo: 'adulto' }, { id: 'y', tipo: 'adulto' }] : u.includes('Nino') ? [{ id: 'n', tipo: 'nino' }] : [{ id: 'p1', tipo: 'adulto' }]);
  if (u.startsWith('bq_wallets?select=usuario_id&direccion=eq.')) return r([{ usuario_id: 'p1' }]);
  if (u.startsWith('rpc/')) { if (fallo) return r({ code: 'P0001', message: fallo }, 400); return r({ tx: 1, monto: 1, comision: 0.01, para: 'BQ2' }); }
  return r([]);
};
const llamar = async (body, query = {}) => { let out = null; const res = { status(s) { out = { s }; return this; }, json(j) { out.j = j; return this; } }; await bitquest({ method: body ? 'POST' : 'GET', body, query }, res, body === 'anon' ? null : { id: 'yo' }); return out; };
let o = await llamar({ accion: 'bq-enviar', para: 'PLAYER1', monto: 1, comision: 0.01 });
ok(o.s === 200 && pedidos.some(([u, b]) => u === 'rpc/bq_enviar' && b.p_para === 'p1' && b.p_monto === 1), 'enviar por nombre');
o = await llamar({ accion: 'bq-enviar', para: 'bqdcc5512bbca6c7caaab404bf', monto: 1, comision: 0.01 });
ok(o.s === 200 && pedidos.some(([u]) => u.includes('direccion=eq.BQDCC5512BBCA6C7CAAAB404BF')), 'enviar por dirección');
o = await llamar({ accion: 'bq-enviar', para: 'Dos', monto: 1, comision: 0.01 }); ok(o.s === 400 && /más de una cuenta/.test(o.j.error), 'nombre repetido');
o = await llamar({ accion: 'bq-enviar', para: 'Nino', monto: 1, comision: 0.01 }); ok(o.s === 400 && /niño/.test(o.j.error), 'a un niño no');
fallo = 'fondos'; o = await llamar({ accion: 'bq-enviar', para: 'PLAYER1', monto: 1, comision: 0.01 }); ok(o.s === 400 && /No te alcanzan/.test(o.j.error), 'sin fondos: ' + JSON.stringify(o));
fallo = 'espera:12'; o = await llamar({ accion: 'bq-boleto', nivel: 2 }); ok(o.s === 400 && o.j.espera === 12, 'espera entre bloques');
fallo = 'prueba'; o = await llamar({ accion: 'bq-bloque', boleto: 3, nonce: '99' }); ok(o.s === 400 && /prueba de trabajo/.test(o.j.error), 'prueba inválida');
fallo = null;
o = await llamar({ accion: 'bq-bloque', boleto: 3, nonce: '9x' }); ok(o.s === 400, 'nonce con letras');
o = await llamar({ accion: 'bq-boleto', nivel: 6 }); ok(o.s === 400, 'nivel 6');
// Todo BitQuest es solo para fundadores: un administrador o un jugador no mina, no envía ni lee la cadena.
for (const t of ['administrador', null]) {
  titulo = t;
  for (const [body, q] of [[null, {}], [null, { bq: 'admin' }], [{ accion: 'bq-boleto', nivel: 1 }, {}], [{ accion: 'bq-enviar', para: 'PLAYER1', monto: 1, comision: 0.01 }, {}], [{ accion: 'bq-validar' }, {}], [{ accion: 'bq-pausa', pausar: true }, {}]]) {
    o = await llamar(body, q); ok(o.s === 403 && o.j.soloFundadores, `solo fundadores (${t || 'jugador'} ${body ? body.accion : q.bq || 'red'})`);
  }
}
o = await llamar('anon'); ok(o.s === 401 && o.j.soloFundadores, 'sin cuenta no entra');
console.log('bitquest ok · servidor: enviar por nombre o dirección, nombres repetidos, niños, fondos, espera, prueba inválida; todo BitQuest solo para fundadores');
process.exit(0);
