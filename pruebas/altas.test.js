// Cuentas: un correo, una cuenta (también con variantes), nombres sin repetir, freno, comunicaciones por correo y partidas de cada cuenta.
// Con una base falsa, con las tablas de supabase/cuentas.sql y sin ellas. Los correos son inventados.
import assert from 'node:assert/strict';
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'p'; process.env.RETO_SECRETO = 'x'.repeat(40);
const { buzonDe, literal, TOPES } = await import('../api/_lib/altas.js'); const { default: cuenta } = await import('../api/cuenta.js'); const { VERSION } = await import('../comun/terminos.js');

for (const x of ['ana.lopez@gmail.com', 'AnaLopez@Gmail.com', ' analopez+juegos@gmail.com', 'a.n.a.lopez+x+y@googlemail.com']) assert.equal(buzonDe(x), 'analopez@gmail.com', x);
assert.equal(buzonDe('ana.lopez+a@otro.test'), 'ana.lopez@otro.test', 'fuera de Gmail los puntos sí cuentan'); assert.notEqual(buzonDe('ana.lopez@otro.test'), buzonDe('analopez@otro.test'));
assert.equal(buzonDe('+a@otro.test'), '+a@otro.test'); assert.equal(decodeURIComponent(literal('a_b%*c')), 'a\\_b\\%c');

const resp = (e, x) => ({ ok: e < 400, status: e, headers: { get: () => null }, text: async () => (x === undefined ? '' : JSON.stringify(x)), json: async () => x });
let conTablas, usuarios, perfiles, monedas, buzones, aceptaciones, frenos, falla;
const limpiar = (t) => { conTablas = t; usuarios = []; perfiles = []; monedas = []; buzones = new Map(); aceptaciones = []; frenos = {}; falla = null; };
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url); const m = op.method || 'GET'; const b = op.body ? JSON.parse(op.body) : null; const ruta = u.pathname.replace('/rest/v1/', '').replace('/auth/v1/', '');
  if (ruta === 'admin/users' && m === 'GET') return resp(200, { users: usuarios });
  if (ruta === 'admin/users') {
    if (usuarios.some((x) => x.email === b.email)) return resp(422, { error_code: 'email_exists', msg: 'A user with this email address has already been registered' });
    if (b.password === 'password') return resp(422, { error_code: 'weak_password' });
    const x = { id: `${String(usuarios.length + 1).padStart(8, '0')}-1111-4111-8111-111111111111`, email: b.email, clave: b.password }; usuarios.push(x); await new Promise((r) => setTimeout(r, 5)); return resp(200, x);
  }
  if (ruta.startsWith('admin/users/') && m === 'GET') { const x = usuarios.find((y) => y.id === ruta.split('/').pop()); return x ? resp(200, { id: x.id, email: x.email }) : resp(404, {}); }
  if (ruta.startsWith('admin/users/') && m === 'DELETE') { usuarios = usuarios.filter((x) => x.id !== ruta.split('/').pop()); return resp(200, {}); }
  if (ruta === 'token') { const x = usuarios.find((y) => y.email === b.email && y.clave === b.password); return x ? resp(200, { access_token: x.id, refresh_token: 'r', expires_in: 3600, user: { id: x.id } }) : resp(400, { error: 'x' }); }
  if (ruta === 'user') { const id = String(op.headers.Authorization).slice(7); return usuarios.some((x) => x.id === id) ? resp(200, { id }) : resp(401, {}); }
  if (ruta.startsWith('rpc/')) {
    const f = ruta.slice(4); if (!conTablas) return resp(404, { code: 'PGRST202' }); if (falla === f) return resp(500, {});
    const nombre = (n) => perfiles.some((x) => x.nombre_visible.toLowerCase() === n.toLowerCase());
    if (f === 'alta_libre') return resp(200, buzones.has(buzonDe(b.p_correo)) ? 'correo' : nombre(b.p_nombre) ? 'nombre' : 'ok');
    if (f === 'crear_perfil') {
      if (buzones.has(buzonDe(b.p_correo))) return resp(200, 'correo'); if (nombre(b.p_nombre)) return resp(200, 'nombre');
      buzones.set(buzonDe(b.p_correo), b.p_usuario); perfiles.push({ id: b.p_usuario, tipo: 'adulto', nombre_visible: b.p_nombre }); monedas.push({ usuario_id: b.p_usuario, saldo: 50 }); aceptaciones.push({ id: aceptaciones.length + 1, usuario_id: b.p_usuario, que: 'terminos', si: true, version: b.p_terminos }); return resp(200, 'ok');
    }
    if (f === 'frenar') { assert.ok(!/@|\d+\.\d+\.\d+\.\d+/.test(b.p_clave), 'ni correo ni IP en el freno'); frenos[b.p_clave] = (frenos[b.p_clave] || 0) + 1; return resp(200, frenos[b.p_clave] <= b.p_tope); }
  }
  const T = { perfiles, monedas, aceptaciones }[ruta]; assert.ok(T, ruta); if (ruta === 'aceptaciones' && !conTablas) return resp(404, { code: 'PGRST205' });
  if (m === 'POST') { T.push({ id: T.length + 1, creado: new Date().toISOString(), ...b }); return resp(201); }
  let l = T.filter((x) => [...u.searchParams].every(([k, v]) => (['select', 'limit', 'order'].includes(k) ? true : v.startsWith('eq.') ? String(x[k]) === v.slice(3) : v.startsWith('ilike.') ? String(x[k]).toLowerCase() === v.slice(6).replace(/\\/g, '').toLowerCase() : assert.fail(v))));
  if (u.searchParams.get('order') === 'id.desc') l = [...l].reverse(); return resp(200, l);
};
const pedir = async (accion, body, { token, ip = '203.0.113.7', method = 'POST' } = {}) => {
  const r = {}; const res = { setHeader() {}, status(c) { r.c = c; return res; }, json(d) { r.d = d; return res; } };
  await cuenta({ method, query: { accion }, body, headers: { 'x-real-ip': ip, ...(token ? { authorization: `Bearer ${token}` } : {}) } }, res); return r;
};
const crear = (correo, nombre, clave = 'una-clave-larga', o) => pedir('crear', { correo, nombre, clave }, o);

for (const t of [true, false]) {
  limpiar(t); const con = t ? 'con tablas' : 'sin tablas';
  let r = await crear('Ana.Lopez@gmail.com', 'Ana  Uno'); assert.equal(r.c, 200, `${con} ${JSON.stringify(r.d)}`); assert.equal(r.d.perfil.nombre, 'Ana Uno', 'los espacios de más se quitan');
  for (const x of ['ana.lopez@gmail.com', 'analopez@gmail.com', 'ANALOPEZ+2@gmail.com', 'a.nalopez@googlemail.com']) { r = await crear(x, 'Otro Nombre'); assert.equal(r.c, 409, `${con} ${x}`); assert.match(r.d.error, /correo ya tiene cuenta/); }
  r = await crear('beto@otro.test', 'ana uno'); assert.equal(r.c, 409); assert.match(r.d.error, /nombre ya lo usa/);
  assert.equal((await crear('beto@otro.test', 'Beto')).c, 200); assert.equal(usuarios.length, 2, 'no quedan cuentas a medias'); assert.equal(perfiles.length, 2);
  r = await crear('caro@otro.test', 'Caro', 'password'); assert.equal(r.c, 400); assert.match(r.d.error, /contraseña/); r = await crear('no-es-correo', 'Caro'); assert.equal(r.c, 400);
  // Se entra con el nombre de jugador, sin importar mayúsculas ni espacios de más. El correo no sirve y no aparece en ninguna respuesta.
  for (const x of ['Ana Uno', 'ana uno', '  ANA   UNO ']) { r = await pedir('entrar', { nombre: x, clave: 'una-clave-larga' }); assert.equal(r.c, 200, `${con} «${x}»`); assert.equal(r.d.perfil.nombre, 'Ana Uno'); assert.ok(!JSON.stringify(r.d).includes('@')); }
  const mala = await pedir('entrar', { nombre: 'Ana Uno', clave: 'otra-clave-mala' }); const nadie = await pedir('entrar', { nombre: 'Nadie Asi', clave: 'otra-clave-mala' }); assert.equal(mala.c, 401); assert.deepEqual(nadie, mala, 'el mismo aviso si el nombre no existe');
  for (const x of ['A_a Uno', 'Ana%', 'An*', '%', '']) assert.deepEqual(await pedir('entrar', { nombre: x, clave: 'una-clave-larga' }), mala, `comodín «${x}»`);
  for (const b of [{ nombre: 'ana.lopez@gmail.com' }, { correo: 'ana.lopez@gmail.com' }]) { r = await pedir('entrar', { ...b, clave: 'una-clave-larga' }); assert.equal(r.c, 400); assert.match(r.d.error, /nombre de jugador, no con tu correo/); }
  // Comunicaciones: apagadas al empezar, piden sesión, se prenden y se quitan, con fecha y versión.
  const token = usuarios[0].id; assert.equal((await pedir('correos', { quiero: true })).c, 401); r = await pedir('correos', null, { token, method: 'GET' }); assert.equal(r.d.si, false);
  if (t) {
    assert.deepEqual(aceptaciones.filter((x) => x.usuario_id === token).map((x) => [x.que, x.si, x.version]), [['terminos', true, VERSION]], 'crear la cuenta acepta los términos y nada más');
    r = await pedir('correos', { quiero: true }, { token }); assert.ok(r.d.si && r.d.version === VERSION && r.d.fecha); const n = aceptaciones.length; await pedir('correos', { quiero: true }, { token }); assert.equal(aceptaciones.length, n, 'repetir no suma renglones');
    r = await pedir('correos', { quiero: false }, { token }); assert.equal(r.d.si, false); assert.equal(aceptaciones.length, n + 1, 'quitarlas también queda anotado'); assert.equal((await pedir('correos', { quiero: 'si' }, { token })).c, 400);
    perfiles[0].tipo = 'nino'; assert.equal((await pedir('correos', { quiero: true }, { token })).c, 403, 'una cuenta de niño no recibe correos');
  } else { assert.ok(r.d.pendiente); r = await pedir('correos', { quiero: true }, { token }); assert.ok(r.d.pendiente && !r.d.si, 'sin la tabla no se finge que se guardó'); }
}
// Dos altas en el mismo instante con el mismo buzón: queda una y la otra no deja rastro.
limpiar(true); let dos = await Promise.all([crear('dani.r@gmail.com', 'Dani'), crear('danir+1@gmail.com', 'Daniela')]); assert.deepEqual(dos.map((x) => x.c).sort(), [200, 409]); assert.equal(usuarios.length, 1); assert.equal(perfiles.length, 1);
limpiar(true); dos = await Promise.all([crear('uno@otro.test', 'Gemelo'), crear('dos@otro.test', 'GEMELO')]); assert.deepEqual(dos.map((x) => x.c).sort(), [200, 409]); assert.equal(usuarios.length, 1);
limpiar(true); assert.equal((await crear('jose@otro.test', 'José')).c, 200); assert.equal((await pedir('entrar', { nombre: 'JOSE\u0301', clave: 'una-clave-larga' })).c, 200, 'acentos escritos de otra forma');
limpiar(true); falla = 'crear_perfil'; assert.equal((await crear('eva@otro.test', 'Eva')).c, 502); assert.equal(usuarios.length, 0, 'si falla el perfil, el correo no queda ocupado');
// Freno: por conexión; otra conexión sigue pasando. Y una clave mal escrita muchas veces no deja fuera a la dueña desde su casa.
limpiar(true); for (let k = 0; k < TOPES.crear[0]; k += 1) assert.equal((await crear(`p${k}@otro.test`, `Pepe ${k}`)).c, 200); assert.equal((await crear('px@otro.test', 'Pepe X')).c, 429); assert.equal((await crear('px@otro.test', 'Pepe X', undefined, { ip: '198.51.100.2' })).c, 200);
const entrar = (clave, ip) => pedir('entrar', { nombre: 'Pepe 0', clave }, { ip });
for (let k = 0; k < TOPES.entrarNombre[0]; k += 1) assert.equal((await entrar('mala-mala', '198.51.100.9')).c, 401);
assert.equal((await entrar('una-clave-larga', '198.51.100.9')).c, 429); assert.equal((await entrar('una-clave-larga', '198.51.100.10')).c, 200);
// Muchos intentos al mismo nombre desde muchas conexiones: cada una tiene pocas oportunidades, y la dueña entra a la primera desde la suya.
for (let k = 0; k < TOPES.nombreTotal[0]; k += 1) await entrar('mala-mala', `192.0.2.${k}`);
for (let k = 0; k < TOPES.entrarPocas[0]; k += 1) assert.equal((await entrar('mala-mala', '198.51.100.20')).c, 401); assert.equal((await entrar('mala-mala', '198.51.100.20')).c, 429); assert.equal((await entrar('una-clave-larga', '198.51.100.21')).c, 200);
falla = 'frenar'; assert.equal((await pedir('entrar', { nombre: 'Pepe 0', clave: 'una-clave-larga' }, { ip: '198.51.100.9' })).c, 200, 'si el freno falla, se puede entrar');

// Cada partida es de la cuenta que la pidió.
const { emitirPartida, leerPartida, esSuya } = await import('../api/_lib/firma.js'); const [A, B] = ['a', 'b'].map((x) => `${x.repeat(8)}-1111-4111-8111-111111111111`);
const de = (...x) => leerPartida(emitirPartida('esquiva', 'libre', 1, 0, ...x).token);
assert.ok(esSuya(de(A), A) && !esSuya(de(A), B)); assert.ok(!esSuya(de(null), A), 'la de un invitado no es de una cuenta'); assert.ok(esSuya(de(), A), 'las firmadas antes del cambio se aceptan'); assert.ok(!JSON.stringify(de(A)).includes(A), 'el pase no lleva el id de la cuenta');
console.log('altas ok · variantes de correo, dos a la vez, nombres, freno, comunicaciones, y partidas de su cuenta');
