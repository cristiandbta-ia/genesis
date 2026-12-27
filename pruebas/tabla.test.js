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
