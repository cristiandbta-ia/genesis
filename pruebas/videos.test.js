// Videos de TV y redes del Perfil: enlaces que se aceptan, quién elige, qué pasa sin la tabla y cuentas de niño. Uso: node pruebas/videos.test.js
import assert from 'node:assert/strict';
import { usuarioDeRed as u, leerRedes, enlacesDeRedes } from '../comun/redes.js';
// ---------- Redes
for (const x of ['@Latinos.Juegan', 'latinos.juegan', 'https://www.instagram.com/latinos.juegan/?hl=es', 'instagram.com/latinos.juegan']) assert.equal(u('instagram', x), 'latinos.juegan', x);
for (const x of ['https://instagram.com.malo.com/ana', 'https://malo.com/instagram.com', 'https://instagram.com@malo.com/ana', 'https://www.instagram.com/p/abc', 'https://www.instagram.com/reels/', 'javascript:alert(1)', 'a..b', 'instagram.com', '<b>', 'https://youtube.com/@ana', 'ana/otra', 'https://instagram.com:8443/ana', 'x'.repeat(31)]) assert.equal(u('instagram', x), null, x);
for (const [x, y] of [['@tucanal', '@tucanal'], ['tucanal', '@tucanal'], ['https://www.youtube.com/@tucanal/videos', '@tucanal'], ['m.youtube.com/@tucanal?si=a', '@tucanal'], ['https://www.youtube.com/@Ni%C3%B1o_Juega', '@Niño_Juega'], ['https://youtube.com/channel/UCabcdefghijklmnopqrstuv/videos', 'channel/UCabcdefghijklmnopqrstuv'], ['youtube.com/c/Canal', 'c/Canal']]) assert.equal(u('youtube', x), y, x);
for (const x of ['https://youtu.be/aqz-KE-bpKQ', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'https://youtube.com.malo.com/@ana', 'https://malo.com/@ana', 'youtube.com', '@a', 'https://www.youtube.com/@ana%22%3E']) assert.equal(u('youtube', x), null, x);
assert.deepEqual(leerRedes({ instagram: ' ', youtube: '@tucanal', tiktok: 'x' }), { redes: { youtube: '@tucanal' } }); assert.match(leerRedes({ instagram: 'https://malo.com/a' }).error, /Instagram/); assert.deepEqual(leerRedes({}), { redes: {} });
assert.deepEqual(enlacesDeRedes({ instagram: 'ana', youtube: 'channel/UCabcdefghijklmnopqrstuv' }).map((x) => [x.red, x.usuario, x.url]), [['instagram', '@ana', 'https://www.instagram.com/ana/'], ['youtube', 'YouTube', 'https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv']]);
assert.equal(enlacesDeRedes({ youtube: '@Niño' })[0].url, 'https://www.youtube.com/@Ni%C3%B1o'); assert.deepEqual([enlacesDeRedes(null), enlacesDeRedes(['https://x.com/a']), enlacesDeRedes({ instagram: 'https://malo.com', youtube: 5 })], [[], [], []]);

// ---------- Servidor de videos, con una base y un YouTube de mentira
Object.assign(process.env, { SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_ROLE_KEY: 'k', SUPABASE_ANON_KEY: 'a' });
const V = await import('../api/_lib/videos.js'); const tabla = (await import('../api/tabla.js')).default; const creadores = (await import('../api/creadores.js')).default; const progreso = (await import('../api/progreso.js')).default;
for (const [x, y] of [['https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=3', false], ['https://youtu.be/aqz-KE-bpKQ?si=x', false], ['youtube.com/shorts/aqz-KE-bpKQ?feature=share', true], ['https://m.youtube.com/live/aqz-KE-bpKQ', false]]) assert.deepEqual(V.videoDe(x), { id: 'aqz-KE-bpKQ', vertical: y }, x);
for (const x of ['', 'hola', 'https://malo.com/watch?v=aqz-KE-bpKQ', 'https://youtube.com.malo.com/watch?v=aqz-KE-bpKQ', 'https://www.youtube.com/@canal', 'https://www.youtube.com/playlist?list=PL1', 'https://youtu.be/corto', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ%22']) assert.equal(V.videoDe(x), null, x);
let filas = []; let hay = true; let titulo = 'fundador'; let tipo = 'adulto'; let yt = 200; let n = 0; const aYouTube = []; let guardo = null;
const R = (c, b) => new Response(b === undefined ? null : JSON.stringify(b), { status: c });
globalThis.fetch = async (url, op = {}) => {
  const x = new URL(url); const m = op.method || 'GET';
  if (x.host === 'www.youtube.com') { aYouTube.push(x.searchParams.get('url')); if (yt === 'cae') throw new Error('x'); return yt === 200 ? R(200, { title: '<b>Mi video</b>', author_name: 'Canal' }) : R(yt); }
  if (x.host === 'i.ytimg.com') return new Response(new Uint8Array([255, 216]), { headers: { 'content-type': 'image/jpeg' } });
  if (x.pathname === '/auth/v1/user') return R(200, { id: 'cccccccc-1111-4111-8111-111111111111' });
  const t = x.pathname.split('/').pop();
  if (t === 'titulos') return R(200, titulo ? [{ titulo, admin: titulo === 'administrador' }] : []);
  if (t === 'perfiles') return m === 'GET' ? R(200, [{ id: 'cccccccc-1111-4111-8111-111111111111', tipo }]) : R(204);
  if (t === 'progreso') { if (m !== 'GET') { guardo = JSON.parse(op.body); return R(200, [{}]); } return R(200, [{ xp: 0, estado: { insignias: {}, cont: {} }, actualizado: 'a' }]); }
  if (t === 'creadores') return R(200, []);
  if (t !== 'videos_tv') throw new Error(`ruta ${x.pathname}`);
  if (!hay) return R(404, { code: 'PGRST205' });
  const id = Number((x.searchParams.get('id') || '').slice(3)); const orden = () => filas.sort((a, b) => b.orden - a.orden);
  if (m === 'POST') { filas.push({ id: (n += 1), ...JSON.parse(op.body) }); return R(201); }
  if (m === 'PATCH') { Object.assign(filas.find((f) => f.id === id), JSON.parse(op.body)); return R(204); }
  if (m === 'DELETE') { filas = filas.filter((f) => f.id !== id); return R(204); }
  const v = x.searchParams.get('youtube'); return R(200, orden().filter((f) => !v || `eq.${f.youtube}` === v));
};
const pedir = async (fn, req) => { const s = { c: 200, h: {}, setHeader(k, v) { this.h[k] = v; }, status(c) { this.c = c; return this; }, json(b) { this.b = b; return this; }, send(b) { this.b = b; return this; } }; await fn({ method: 'GET', headers: {}, query: {}, ...req }, s); return s; };
const equipo = async (cuerpo) => { await new Promise((r) => setTimeout(r, 2)); return pedir(creadores, { method: 'POST', headers: { authorization: 'Bearer t' }, body: cuerpo }); }; const tv = () => pedir(tabla, { query: { tipo: 'videos' } });
const A = 'https://youtu.be/aqz-KE-bpKQ'; const B = 'https://www.youtube.com/shorts/WhWc3b3KhnY';
for (const x of [null, 'administrador', 'interno']) { titulo = x; const r = await equipo({ accion: 'video-agregar', enlace: A, fila: 'oficial' }); assert.equal(r.c, 403, `${x} no elige videos`); } titulo = 'fundador'; assert.equal(filas.length, 0);
assert.equal((await pedir(creadores, { method: 'POST', body: { accion: 'video-agregar', enlace: A, fila: 'oficial' } })).b.sinCuenta, true); assert.equal(filas.length, 0);
let r = await equipo({ accion: 'video-agregar', enlace: A, fila: 'oficial' }); assert.equal(r.b.videos[0].titulo, '<b>Mi video</b>'); r = await equipo({ accion: 'video-agregar', enlace: B, fila: 'oficial' }); assert.deepEqual(r.b.videos.map((x) => [x.youtube, x.vertical]), [['WhWc3b3KhnY', true], ['aqz-KE-bpKQ', false]], 'el último agregado va primero'); assert.match(aYouTube[1], /shorts/);
assert.match((await equipo({ accion: 'video-agregar', enlace: A, fila: 'creadores' })).b.error, /ya está/); assert.match((await equipo({ accion: 'video-agregar', enlace: 'https://malo.com', fila: 'oficial' })).b.error, /enlace/); assert.match((await equipo({ accion: 'video-agregar', enlace: 'https://youtu.be/eRsGyueVLvQ', fila: 'otra' })).b.error, /fila/);
for (const [c, x] of [[401, /privado/], [404, /no encuentra/], [500, /no respondió/], ['cae', /no respondió/]]) { yt = c; assert.match((await equipo({ accion: 'video-agregar', enlace: 'https://youtu.be/eRsGyueVLvQ', fila: 'oficial' })).b.error, x); } yt = 200; assert.equal(filas.length, 2);
r = await equipo({ accion: 'video-primero', id: 1 }); assert.equal(r.b.videos[0].id, 1); r = await equipo({ accion: 'video-mover', id: 2, fila: 'creadores' });
const antes = aYouTube.length; let t = await tv(); assert.deepEqual([t.b.oficial.map((x) => x.v), t.b.creadores.map((x) => x.v)], [['aqz-KE-bpKQ'], ['WhWc3b3KhnY']]); assert.ok(!JSON.stringify(t.b).includes('creado_por')); assert.equal(aYouTube.length, antes, 'ver TV no le pregunta nada a YouTube'); assert.match(t.h['Cache-Control'], /s-maxage=60/);
const mini = (v) => pedir(tabla, { query: { tipo: 'miniatura', v } }); assert.equal((await mini('aqz-KE-bpKQ')).h['Content-Type'], 'image/jpeg'); assert.equal((await mini('eRsGyueVLvQ')).c, 404, 'solo imágenes de la lista'); assert.equal((await mini('../../x')).c, 404);
await equipo({ accion: 'video-quitar', id: 1 }); assert.deepEqual(filas.map((x) => x.id), [2]); assert.equal((await equipo({ accion: 'video-quitar', id: '2 or 1' })).c, 400);
hay = false; assert.equal((await equipo({ accion: 'video-lista' })).b.pendiente, true); t = await tv(); assert.deepEqual([t.b.activa, t.b.oficial.length], [false, 0], 'sin tabla, la oficial no enseña nada');
// ---------- Guardar las redes
const editar = (redes) => pedir(progreso, { method: 'POST', headers: { authorization: 'Bearer t' }, body: { accion: 'perfil-editar', intereses: [], redes } });
assert.equal((await editar({ instagram: 'https://malo.com/ana' })).c, 400); assert.equal(guardo, null, 'un enlace malo no guarda nada'); await editar({ instagram: '@Ana', youtube: '' }); assert.deepEqual(guardo.estado.redes, { instagram: 'ana' });
guardo = null; tipo = 'nino'; await editar({ instagram: '@ana' }); assert.equal(guardo, null, 'una cuenta de niño no guarda redes');
console.log('Videos de TV y redes del Perfil: bien.');
