// Gran Tabla: qué cuentas llevan enlace a su perfil. Base de datos falsa.
import assert from 'node:assert/strict';
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'p';
const id = (n) => `${String(n).repeat(8)}-1111-1111-1111-111111111111`; const [ANA, LEO] = [id(1), id(2)];
const fila = (usuario_id, nombre_visible, puntos) => ({ id: `r${puntos}`, usuario_id, nombre_visible, puntos, version: 1, creado: '2026-12-26' });
const T = {
  marcas: [fila(ANA, 'Ana', 90), fila(LEO, 'Leo', 80), fila(ANA, 'Ana', 70)], retos: [fila(LEO, 'Leo', 60), fila(ANA, 'Ana', 50)], temporadas: [{ id: 1, nombre: 'T1', inicio: '2026-12-01', cerrada: false }],
  titulos: [{ usuario_id: ANA, titulo: 'fundador', elite: 'A' }], perfiles: [{ id: ANA, tipo: 'adulto' }, { id: LEO, tipo: 'nino' }],
};
let sinPerfiles = false;
globalThis.fetch = async (url) => {
  const t = new URL(url).pathname.split('/').pop(); const mal = t === 'perfiles' && sinPerfiles;
  return { ok: !mal, status: mal ? 500 : 200, text: async () => JSON.stringify(mal ? {} : T[t]) };
};
const { default: tabla } = await import('../api/tabla.js');
const pedir = async (tipo) => { const r = { setHeader() {}, status() { return r; }, json(b) { r.b = b; return r; } }; await tabla({ method: 'GET', headers: {}, query: { juego: 'salto', tipo } }, r); return r.b; };
for (const tipo of ['competitivo', 'libre', 'semana', 'reto']) {
  const { activa, filas } = await pedir(tipo); assert.ok(activa, tipo);
  for (const f of filas) {
    assert.equal(f.u, f.nombre_visible === 'Ana' ? ANA : undefined, `${tipo}: solo las cuentas que no son de niño abren su perfil`);
    assert.ok(!('usuario_id' in f) && !('_u' in f) && !JSON.stringify(f).includes(LEO), 'la cuenta de un niño no sale');
  }
  assert.equal(filas.find((f) => f.nombre_visible === 'Ana').titulo, 'fundador');
}
sinPerfiles = true; const r = await pedir('libre'); assert.ok(r.activa && r.filas.length === 2 && r.filas.every((f) => !f.u), 'si no se sabe quién es niño, la tabla sale sin enlaces');
console.log('tabla ok · los nombres abren su perfil, menos los de cuentas de niño');

// Génesis TV: las mejores partidas arcade de 10 días y las de quienes sigues, doradas y libres. Base falsa que sí filtra.
{
  const { hoy } = await import('../api/_lib/firma.js'); const { semanaDe } = await import('../juegos/catalogo.js'); const { repartir } = await import('../api/tabla.js');
  const dia = (n) => { const d = new Date(`${hoy()}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const [BETO, CARO] = [id(3), id(4)]; const nombres = { [ANA]: 'Ana', [BETO]: 'Beto', [CARO]: 'Caro', [LEO]: 'Leo' }; let n = 0;
  const reto = (usuario_id, juego, puntos, hace, x) => ({ id: n += 1, usuario_id, nombre_visible: nombres[usuario_id], juego, puntos, semilla: n, fecha: dia(hace), valido: true, creado: `${dia(hace)}T18:00:00+00:00`, ...x });
  const marca = (usuario_id, juego, puntos, hace, x) => { const { valido: _v, fecha, ...f } = reto(usuario_id, juego, puntos, hace, x); return { ...f, semana: semanaDe(fecha), perfiles: { tipo: usuario_id === LEO ? 'nino' : 'adulto' } }; };
  const B = {
    perfiles: [ANA, BETO, CARO].map((i) => ({ id: i, tipo: 'adulto' })).concat({ id: LEO, tipo: 'nino' }), titulos: [], temporadas: [{ id: 1, inicio: dia(20), cerrada: false }], vistas: [],
    seguidores: [[ANA, BETO], [ANA, LEO], [CARO, ANA], [LEO, ANA]].map(([seguidor, seguido]) => ({ seguidor, seguido })),
    retos: [reto(ANA, 'salto', 50, 0, { semilla: 900 }), reto(BETO, 'salto', 90, 9), reto(CARO, 'fichas', 40, 6), reto(BETO, 'salto', 99, 10), reto(LEO, 'torre', 10, 2), reto(CARO, 'salto', 500, 1, { valido: false })],
    marcas: [marca(ANA, 'salto', 50, 0, { semilla: 900 }), marca(ANA, 'ruta-neon', 7, 3), marca(BETO, 'salto', 95, 1), marca(BETO, 'salto', 80, 8), marca(CARO, 'torre', 30, 9), marca(CARO, 'torre', 60, 10), marca(LEO, 'torre', 70, 0), marca(CARO, 'ritmo', 4000, 1, { creado: `${dia(0)}T05:30:00+00:00` })],
  };
  let quien = ANA;
  globalThis.fetch = async (url) => {
    const u = new URL(url); const t = u.pathname.split('/').pop(); const da = (x) => ({ ok: true, status: 200, text: async () => JSON.stringify(x) });
    if (t === 'user') return quien ? da({ id: quien }) : { ok: false, status: 401, text: async () => '{}' };
    const pasa = (f) => [...u.searchParams].every(([k, v]) => {
      if (['select', 'order', 'limit', 'offset'].includes(k) || v === 'not.is.null') return true;
      const p = v.indexOf('.'); const o = v.slice(0, p); const x = v.slice(p + 1); const y = k.split('.').reduce((z, c) => z[c], f);
      if (o === 'eq') return String(y) === x; if (o === 'neq') return y !== x; if (o === 'in') return x.slice(1, -1).split(',').includes(String(y));
      if (o === 'gte') return k === 'creado' ? Date.parse(y) >= Date.parse(x) : y >= x; throw new Error(o);
    });
    const orden = u.searchParams.get('order') || ''; const filas = B[t].filter(pasa);
    return da(orden.startsWith('puntos.desc') ? filas.sort((a, b) => b.puntos - a.puntos) : filas);
  };
  const tv = async (de) => { const r = { cab: {}, setHeader(k, v) { r.cab[k] = v; }, status() { return r; }, json(b) { r.b = b; return r; } }; await tabla({ method: 'GET', headers: { authorization: 'Bearer x' }, query: { tipo: 'tv', de } }, r); return { ...r.b, cache: r.cab['Cache-Control'] }; };
  const corta = (t) => t.filas.map((f) => [f.nombre_visible, f.juego, f.puntos, f.de]);
  let t = await tv();
  assert.deepEqual(corta(t), [
    ['Beto', 'salto', 95, 'marcas'], ['Ana', 'ruta-neon', 7, 'marcas'], ['Caro', 'carrera', 40, 'retos'], ['Caro', 'torre', 30, 'marcas'], ['Caro', 'ritmo', 4000, 'marcas'],
    ['Ana', 'salto', 50, 'retos'], ['Leo', 'torre', 10, 'retos'],
  ], 'primero la mejor de cada juego; 10 días contando hoy; una por cuenta y juego; una dorada sale una vez');
  assert.deepEqual(t.filas.map((f) => Boolean(f.mejor)), [true, true, true, true, true, false, false]);
  assert.equal(t.filas.find((f) => f.juego === 'ritmo').fecha, dia(1), 'el día es el de México');
  assert.ok(t.filas.every((f) => f.id && !('usuario_id' in f) && !('_u' in f) && !('semilla' in f) && ('vistas' in f) === (f.de === 'retos')), 'solo las doradas llevan vistas');
  assert.ok(!JSON.stringify(t).includes(LEO) && !corta(t).some((f) => f[0] === 'Leo' && f[3] === 'marcas'), 'de una cuenta de niño no salen libres ni su cuenta');
  t = await tv('siguiendo');
  assert.deepEqual(corta(t), [['Beto', 'salto', 95, 'marcas'], ['Beto', 'salto', 80, 'marcas'], ['Beto', 'salto', 90, 'retos']], 'a quien sigues, aunque no te siga; sin niños; lo nuevo primero'); assert.equal(t.siguiendo, 1); assert.equal(t.cache, 'no-store', 'lo tuyo no se guarda para otros');
  quien = BETO; t = await tv('siguiendo'); assert.ok(!t.filas.length && t.siguiendo === 0 && !t.sinCuenta, 'sin seguir a nadie');
  quien = LEO; t = await tv('siguiendo'); assert.ok(!t.filas.length && !t.siguiendo, 'una cuenta de niño no ve a quién sigue');
  quien = null; t = await tv('siguiendo'); assert.ok(t.sinCuenta && !t.filas.length);
  // Quien ya salió dos veces deja pasar a los demás, pero la mejor de cada juego siempre va arriba.
  const f = (_u, k) => ({ _u, k }); assert.deepEqual(repartir([[f('a', 1), f('b', 4)], [f('a', 2), f('a', 5), f('c', 6)], [f('a', 3)]]).map((x) => x.k), [1, 2, 3, 4, 6, 5]); assert.deepEqual(repartir([]), []);
  console.log('tv ok · mejores de cada juego y de quienes sigues, doradas y libres, 10 días');
}

// Lista completa: cuánto subió o bajó cada quien en cada sección. Base falsa que filtra por igualdad y por fecha.
{
  const { hoy } = await import('../api/_lib/firma.js'); const { semanaDe } = await import('../juegos/catalogo.js'); const { conCambio } = await import('../api/tabla.js');
  const menos = (f, n) => { const d = new Date(`${f}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const lunes = semanaDe(hoy()); const pasada = menos(lunes, 7); const [BETO, CARO] = [id(3), id(4)]; const nombres = { [ANA]: 'Ana', [LEO]: 'Leo', [BETO]: 'Beto', [CARO]: 'Caro' }; let n = 0;
  const f = (usuario_id, puntos, x) => ({ id: n += 1, usuario_id, nombre_visible: nombres[usuario_id], juego: 'salto', puntos, version: 1, creado: '2026-12-26', valido: true, ...x });
  const B = {
    perfiles: Object.keys(nombres).map((i) => ({ id: i, tipo: i === LEO ? 'nino' : 'adulto' })), titulos: [], temporadas: [{ id: 2, nombre: 'T2', inicio: menos(hoy(), 60), cerrada: false }, { id: 1, nombre: 'T1', inicio: menos(hoy(), 60), fin: hoy(), cerrada: true }],
    retos: [f(BETO, 90, { fecha: menos(hoy(), 6) }), f(ANA, 80, { fecha: menos(hoy(), 7) }), f(LEO, 70, { fecha: menos(hoy(), 9) }), f(CARO, 60, { fecha: hoy() }), f(BETO, 50, { fecha: menos(hoy(), 8) })],
    marcas: [f(LEO, 95, { semana: lunes }), f(ANA, 90, { semana: pasada }), f(BETO, 80, { semana: pasada }), f(CARO, 75, { semana: lunes }), f(LEO, 40, { semana: pasada }), f(ANA, 30, { semana: lunes })],
  };
  let falla = false;
  globalThis.fetch = async (url) => {
    const u = new URL(url); const t = u.pathname.split('/').pop();
    if (falla && t === 'marcas' && u.searchParams.get('semana') === `eq.${pasada}`) return { ok: false, status: 500, text: async () => '{}' };
    const pasa = (x) => [...u.searchParams].every(([k, v]) => { const [, o, y] = /^(eq|gte|lte)\.(.*)$/.exec(v) || []; return !o || (o === 'eq' ? String(x[k]) === y : o === 'gte' ? x[k] >= y : x[k] <= y); });
    const filas = B[t].filter(pasa); if ((u.searchParams.get('order') || '').startsWith('puntos')) filas.sort((a, b) => b.puntos - a.puntos);
    return { ok: true, status: 200, text: async () => JSON.stringify(filas) };
  };
  const ver = async (query) => { const r = { setHeader() {}, status() { return r; }, json(b) { r.b = b; return r; } }; await tabla({ method: 'GET', headers: {}, query: { juego: 'salto', ...query } }, r); assert.ok(r.b.activa); assert.ok(!JSON.stringify(r.b).includes(LEO)); return r.b; };
  const cambios = (t) => t.filas.map((x) => [x.nombre_visible, x.cambio]);
  let t = await ver({ tipo: 'competitivo' });
  assert.deepEqual(cambios(t), [['Beto', 2], ['Ana', -1], ['Leo', -1], ['Caro', 'nuevo']], 'competitivo: contra hace 7 días'); assert.equal(t.desde, 'dias'); assert.ok(t.filas.every((x) => x.premio && !('fecha' in x)));
  t = await ver({ tipo: 'competitivo', temporada: '1' }); assert.ok(t.filas.length === 4 && t.filas.every((x) => x.cambio === undefined) && !t.desde, 'una temporada cerrada no se mueve');
  t = await ver({ tipo: 'libre' }); assert.deepEqual(cambios(t), [['Leo', 2], ['Ana', -1], ['Beto', -1], ['Caro', 'nuevo']], 'libre: contra el lunes'); assert.ok(t.filas.every((x) => !('id' in x) && !('semana' in x)));
  t = await ver({ tipo: 'semana' }); assert.deepEqual(cambios(t), [['Leo', 2], ['Caro', 'nuevo'], ['Ana', -2]], 'semanal: contra la semana anterior');
  t = await ver({ tipo: 'semana', cual: 'pasada' }); assert.ok(t.filas.length === 3 && t.filas.every((x) => x.cambio === undefined), 'sin semana anterior no se dice nada');
  falla = true; t = await ver({ tipo: 'semana' }); assert.ok(t.filas.length === 3 && t.filas.every((x) => x.cambio === undefined), 'si falla la semana anterior, la tabla sale igual');
  assert.equal(conCambio([{ _u: 'x' }], Array.from({ length: 1000 }, (_, i) => ({ usuario_id: `u${i}` })))[0].cambio, null, 'con la consulta cortada no se dice «nuevo»');
  console.log('cambios ok · subió, bajó, igual o nuevo en Competitivo, Libre y Semanal');
}
