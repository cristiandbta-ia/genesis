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

// Génesis TV: monedas doradas de los últimos 7 días de los mejores y de los amigos. Base falsa que sí filtra.
{
  const { hoy } = await import('../api/_lib/firma.js');
  const dia = (n) => { const d = new Date(`${hoy()}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const [BETO, CARO] = [id(3), id(4)]; let n = 0;
  const reto = (usuario_id, nombre_visible, juego, puntos, hace, valido = true) => ({ id: n += 1, usuario_id, nombre_visible, juego, puntos, fecha: dia(hace), valido, creado: dia(hace) });
  const B = {
    perfiles: [ANA, BETO, CARO].map((i) => ({ id: i, tipo: 'adulto' })).concat({ id: LEO, tipo: 'nino' }), titulos: [], temporadas: [{ id: 1, inicio: dia(20), cerrada: false }],
    seguidores: [[ANA, BETO], [BETO, ANA], [ANA, CARO], [ANA, LEO], [LEO, ANA]].map(([seguidor, seguido]) => ({ seguidor, seguido })),
    retos: [reto(ANA, 'Ana', 'salto', 50, 0), reto(BETO, 'Beto', 'salto', 90, 0), reto(CARO, 'Caro', 'fichas', 40, 6), reto(BETO, 'Beto', 'salto', 99, 7), reto(LEO, 'Leo', 'torre', 10, 2), reto(CARO, 'Caro', 'salto', 500, 1, false)],
  };
  let quien = ANA;
  globalThis.fetch = async (url) => {
    const u = new URL(url); const t = u.pathname.split('/').pop(); const da = (x) => ({ ok: true, status: 200, text: async () => JSON.stringify(x) });
    if (t === 'user') return quien ? da({ id: quien }) : { ok: false, status: 401, text: async () => '{}' };
    const pasa = (f) => [...u.searchParams].every(([k, v]) => {
      if (['select', 'order', 'limit'].includes(k) || v === 'not.is.null') return true;
      const p = v.indexOf('.'); const o = v.slice(0, p); const x = v.slice(p + 1);
      if (o === 'eq') return String(f[k]) === x; if (o === 'gte') return f[k] >= x; if (o === 'in') return x.slice(1, -1).split(',').includes(String(f[k])); throw new Error(o);
    });
    const orden = u.searchParams.get('order') || ''; const filas = B[t].filter(pasa);
    return da(orden.startsWith('puntos.desc') ? filas.sort((a, b) => b.puntos - a.puntos) : filas);
  };
  const tv = async (de) => { const r = { cab: {}, setHeader(k, v) { r.cab[k] = v; }, status() { return r; }, json(b) { r.b = b; return r; } }; await tabla({ method: 'GET', headers: { authorization: 'Bearer x' }, query: { tipo: 'tv', de } }, r); return { ...r.b, cache: r.cab['Cache-Control'] }; };
  let t = await tv();
  assert.deepEqual(t.filas.map((f) => [f.nombre_visible, f.juego, f.puntos, f.lugar]), [['Beto', 'salto', 90, 1], ['Ana', 'salto', 50, 2], ['Leo', 'torre', 10, 1], ['Caro', 'carrera', 40, 1]], 'siete días contando hoy, solo válidas, lo nuevo primero y luego por lugar');
  assert.ok(t.filas.every((f) => f.id && !('usuario_id' in f)) && !JSON.stringify(t).includes(LEO), 'con repetición y sin la cuenta de un niño');
  t = await tv('amigos');
  assert.deepEqual(t.filas.map((f) => f.nombre_visible), ['Beto'], 'amigos: se siguen los dos y no es niño'); assert.equal(t.amigos, 1); assert.equal(t.cache, 'no-store', 'lo de tus amigos no se guarda para otros');
  quien = LEO; t = await tv('amigos'); assert.ok(!t.filas.length && !t.amigos, 'una cuenta de niño no tiene amigos');
  quien = null; t = await tv('amigos'); assert.ok(t.sinCuenta && !t.filas.length);
  console.log('tv ok · doradas de 7 días de la Gran Tabla y de amigos');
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
