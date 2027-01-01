// El motor de la zona de guild: el hall y el club en 3D, tu personaje, la cámara y los controles.
// No sabe de reglas ni de datos: pide todo a «fuente» y avisa a «paneles» qué lugar o qué persona tocaste.
import { THREE, clamp, lerp } from '../perfil3d/formas.js';
import { U } from '../perfil3d/toon.js';
import { hall, EMBLEMA_EN } from './hall.js';
import { sala, pantallas, estandarte, aro, PUESTOS, ALTAR } from './sala.js';
import { CLUB, HALL, LOTES, MESA, SILLAS, MESITAS, BARRA, CALLE_MAQUINAS, asientosDe, orilla, alcance, libre } from './mapa.js';
import { Persona, vida, aSentarse, tomado } from './gente.js';
import { monta, creaDecorador, fotografo } from './decorar.js';
import { bultosDe, BULTOS_CLUB } from './decora.js';
import { junto } from './ida.js';
import { emblemaSVG, COLORES_CLAN } from './emblema.js';

const nodo = (tag, clase = '', texto = '') => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };
const TACTIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const CALMA = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const NIVELES = [{ dpr: 2, linea: true, max: 9 }, { dpr: 1.5, linea: true, max: 7 }, { dpr: 1.25, linea: false, max: 6 }, { dpr: 1, linea: false, max: 4 }]; // de más a menos detalle
const respira = () => new Promise((ok) => setTimeout(ok, 0));

/** El emblema ya dibujado en un lienzo, para pegarlo en casas y estandartes. */
async function lienzoEmblema(e) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const i = new Image();
  await new Promise((ok) => { i.onload = ok; i.onerror = ok; i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(emblemaSVG(e, { lado: 256 }).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}`; });
  try { c.getContext('2d').drawImage(i, 0, 0, 256, 256); } catch (_) { /* sin dibujo: queda liso */ } return c;
}
const calcomania = (lienzo, lado) => { const T = new THREE.CanvasTexture(lienzo); T.colorSpace = THREE.NoColorSpace; T.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, uniforms: { uE: { value: T } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D uE; varying vec2 u; void main(){ gl_FragColor=texture2D(uE,u); if(gl_FragColor.a<.02) discard; }' })); };
export const coloresDe = (g) => ({ fondo: COLORES_CLAN[g.emblema.fondo], tinta: COLORES_CLAN[g.emblema.tinta], tema: g.tema });

export const BEBIDAS = [{ nombre: 'Horchata', color: '#F6EAD8' }, { nombre: 'Agua de jamaica', color: '#C2305A' }, { nombre: 'Malteada', color: '#F2A1C0' }, { nombre: 'Refresco de limón', color: '#9BD36A' }];

/** vuelta: de dónde saliste a jugar ({ dentro, maquina, x, z }), para aparecer ahí mismo. */
export async function abreClub(raiz, fuente, paneles, vuelta = null) {
  const lienzo = nodo('canvas', 'club-lienzo'); lienzo.setAttribute('aria-hidden', 'true');
  const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); // si no hay 3D, falla aquí y la página muestra la lista
  R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap; R.shadowMap.autoUpdate = false; R.setClearColor('#2C1556');
  const capa = nodo('div', 'club-rotulos'); const telon = nodo('div', 'club-telon'); telon.setAttribute('role', 'status'); const telonTexto = nodo('span'); telon.append(nodo('i', 'club-gira'), telonTexto); telonTexto.textContent = 'Abriendo el Castillo…'; raiz.append(lienzo, capa, telon);
  const E = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(48, 1, .1, 320);
  const sol = new THREE.DirectionalLight('#fff', 1); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); E.add(sol, sol.target);
  let W = 1; let H = 1; let calidad = TACTIL ? 1 : 0; let lugar = null; let cambiando = true; let vivo = true; let cuadro = 0; let t0 = 0; let dentroDe = null; let panel = false; let hueco = 0; let abajo = 0; let jugando = false; let enMaquina = false; let pausa = false;
  const yo = new Persona(fuente.yo); let gente = []; const rotulos = new Map(); const marcas = [];

  /* ---------- Tamaño y detalle ---------- */
  function ajusta() { W = Math.max(1, raiz.clientWidth - hueco); H = Math.max(1, raiz.clientHeight - abajo); R.setPixelRatio(Math.min(window.devicePixelRatio || 1, NIVELES[calidad].dpr)); R.setSize(W, H, false); lienzo.style.width = capa.style.width = `${W}px`; lienzo.style.height = capa.style.height = `${H}px`; cam.aspect = W / H; cam.fov = clamp(2 * Math.atan(Math.tan(25 * Math.PI / 180) / Math.min(1, cam.aspect * 1.05)) * 180 / Math.PI, 46, 72); cam.updateProjectionMatrix(); U.uPx.value = H / (2 * Math.tan(cam.fov * Math.PI / 360)); U.uDp.value = 1; }
  const mira = typeof ResizeObserver === 'function' ? new ResizeObserver(() => ajusta()) : null; if (mira) mira.observe(raiz); else addEventListener('resize', ajusta);
  let suma = 0; let cuantos = 0; let malas = 0;
  function mide(ms) { if (ms > 250 || cambiando || jugando) return; suma += ms; if (++cuantos < 45) return; const p = suma / cuantos; suma = 0; cuantos = 0; malas = p > 25 ? malas + 1 : 0; if (malas >= 2 && calidad < NIVELES.length - 1) { calidad++; malas = 0; ajusta(); } }

  /* ---------- Rótulos: nombres de personas y de lugares ---------- */
  const v = new THREE.Vector3();
  function rotulo(clave, el, donde, hasta, desde = 0) { capa.append(el); el.style.visibility = 'hidden'; rotulos.set(clave, { el, donde, hasta, desde, ve: false }); return el; }
  const quitaRotulo = (clave) => { const r = rotulos.get(clave); if (r) { r.el.remove(); rotulos.delete(clave); } };
  function pintaRotulos() {
    const ocupado = []; const L = [];
    for (const r of rotulos.values()) { const [x, y, z] = r.donde(); const d = Math.hypot(x - yo.x, z - yo.z); v.set(x, y, z).project(cam); const ve = d < r.hasta && d >= r.desde && v.z < 1 && Math.abs(v.x) < 1.1 && v.y < 1.05 && v.y > -1; if (ve) L.push([d, r, (v.x * .5 + .5) * W, (-v.y * .5 + .5) * H]); else if (r.ve) { r.ve = false; r.el.style.visibility = 'hidden'; } }
    L.sort((a, b) => a[0] - b[0]);
    for (const [, r, x, y] of L) { if (!r.w) { r.w = r.el.offsetWidth || 60; r.h = r.el.offsetHeight || 22; } const X = clamp(x, r.w / 2 + 6, W - r.w / 2 - 6); const Y = Math.max(y, r.h + 58); const c = [X - r.w / 2, Y - r.h, X + r.w / 2, Y]; const choca = ocupado.some((o) => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1]); if (choca && !r.fijo) { if (r.ve) { r.ve = false; r.el.style.visibility = 'hidden'; } continue; } ocupado.push(c); r.el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; if (!r.ve) { r.ve = true; r.el.style.visibility = 'visible'; } }
  }
  function rotulaPersona(p) { const e = nodo('button', 'club-persona'); e.type = 'button'; e.tabIndex = -1; const n = nodo('span', 'club-nombre', p.datos.yo ? 'Tú' : p.datos.nombre); e.append(n); if (p.datos.yo) { e.disabled = true; } else e.onclick = () => tocaPersona(p); rotulo(p, e, () => [p.x, p.y + (p.silla ? 1.66 : 1.78), p.z], 11); }
  function dice(p, texto) { const r = rotulos.get(p); if (!r) return; const dura = 2600 + Math.min(80, texto.length) * 55; let b = r.el.querySelector('.club-globo'); if (!b) { b = nodo('span', 'club-globo'); r.el.prepend(b); } b.textContent = texto; r.w = 0; r.fijo = true; clearTimeout(r.reloj); r.reloj = setTimeout(() => { b.remove(); r.w = 0; r.fijo = false; }, dura); }

  /* ---------- Entrar a un lugar ---------- */
  function limpia() { for (const k of [...rotulos.keys()]) quitaRotulo(k); for (const m of marcas) m.removeFromParent(); marcas.length = 0; for (const p of gente) p.suelta(); gente = []; yo.sale(); if (lugar) { E.remove(lugar.G); if (lugar.m.id === 'club') lugar.G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } }
  function luz(A, r) { const s = A.uSol ? A.uSol.value : new THREE.Vector3(-.45, .82, .5); const d = r * 1.7; sol.position.copy(s).normalize().multiplyScalar(d); Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 3, far: d * 2.1 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = r > 20 ? -.003 : -.002; R.shadowMap.needsUpdate = true; }
  function rotulaLugares(lista) { for (const l of lista) { const e = nodo('button', `club-lugar${l.maquina ? ' chico' : ''}${l.casa !== undefined ? ' casa' : ''}`); e.type = 'button'; pintaLugar(e, l); e.onclick = () => voy(l); rotulo(l.id, e, () => [l.x, l.alto, l.z], l.casa !== undefined ? 19 : l.maquina ? 6.5 : 26); const a = aro(l.casa !== undefined ? .8 : .62); a.position.set(l.px, lugar.m.piso(l.px, l.pz) + .03, l.pz); E.add(a); marcas.push(a); a.lugar = l; } }
  function pintaLugar(e, l) { e.textContent = ''; if (l.casa === undefined) { e.textContent = l.nombre; return; } const g = fuente.guilds()[l.casa]; if (!g) { e.textContent = 'Lote libre'; e.classList.add('libre'); return; } e.classList.remove('libre'); const d = nodo('span', 'club-emblema'); d.innerHTML = emblemaSVG(g.emblema, { lado: 26 }); const s = nodo('span', 'club-estrellas', '★'.repeat(g.nivel)); s.setAttribute('aria-label', `Nivel ${g.nivel} de 5`); e.append(d, nodo('span', '', g.nombre), s); }
  async function baja(texto) { telonTexto.textContent = texto; telon.classList.add('ve'); await new Promise((ok) => setTimeout(ok, CALMA ? 0 : 260)); }
  let edificio = null;
  async function casaDe(k) { const g = fuente.guilds()[k]; const c = edificio.levanta(k, g ? { nivel: g.nivel, nombre: g.nombre, colores: coloresDe(g) } : null); if (g) { const [x, y, z, l] = EMBLEMA_EN(g.nivel); const e = calcomania(await lienzoEmblema(g.emblema), l); e.position.set(x, y, z); c.H.add(e); ponDeco(g, 'fachada', c.H, edificio); } return c; }
  /* ---------- Decoración: lo que cada guild compró para su fachada y su club ---------- */
  const puestas = new Map(); const calle = HALL.bultos.slice();
  function ponDeco(g, zona, padre, de) { const k = `${zona}:${g.id}`; const v0 = puestas.get(k); if (v0) { v0.removeFromParent(); v0.traverse((m) => m.geometry && m.geometry.dispose()); puestas.delete(k); } const L = fuente.deco(g.id)[zona]; const d = monta(L, zona, de.mat, de.lin); if (d) { padre.add(d); puestas.set(k, d); } estorbos(g, zona); if (R.shadowMap) R.shadowMap.needsUpdate = true; }
  function estorbos(g, zona) { if (zona === 'club') { CLUB.bultos = [...BULTOS_CLUB, ...bultosDe(fuente.deco(g.id).club, 'club')]; return; } HALL.bultos = [...calle, ...fuente.guilds().filter(Boolean).flatMap((q) => { const l = LOTES[q.lote]; return bultosDe(fuente.deco(q.id).fachada, 'fachada').map(([x, z, r]) => [l.x + x * Math.cos(l.ry) + z * Math.sin(l.ry), l.z - x * Math.sin(l.ry) + z * Math.cos(l.ry), r]); })]; }
  /** Quienes vienen contigo, y la mesa que dejas al cambiar de lugar. */
  function despide(id) { const van = gente.filter((p) => p.sigue).map((p) => p.datos); const m = fuente.mesa(); if (m && m.lugar !== id && m.sentados.some((s) => s.yo)) fuente.dejarMesa(); return van; }
  async function traigo(van) { for (const d of van) { const p = await llega(d, [yo.x + .9, yo.z + .9]); if (p) p.sigue = true; } }
  /** Antes de cambiar de lugar se cierra lo que estuviera abierto: la decoración, un juego o una hoja. */
  const libera = () => { paneles.termina(); if (deco.activo()) dejaDecorar(); };
  async function alHall({ frente = null, primera = false, en = null } = {}) {
    if (!primera) { if (cambiando) return; libera(); } cambiando = true; vuelo = null; await baja('Abriendo el Castillo…'); const van = despide('hall'); limpia(); dentroDe = null;
    if (!edificio) { edificio = hall({ guilds: fuente.guilds().map((g) => g && { nivel: g.nivel, nombre: g.nombre, colores: coloresDe(g) }) }); await respira(); for (let k = 0; k < LOTES.length; k++) await casaDe(k); pantallas(edificio.G, CALLE_MAQUINAS.map((l) => fuente.miniatura(l.juego)), CALLE_MAQUINAS); }
    lugar = { ...edificio, m: HALL, lugares: [...HALL.lugares, ...LOTES.map((l, k) => ({ id: `casa-${k}`, casa: k, x: l.x + l.fx * 1.6, z: l.z + l.fz * 1.6, px: l.px, pz: l.pz, alto: 4.7 }))] }; E.add(lugar.G); luz(lugar.A, 38);
    const e = en || (frente === null ? HALL.entrada : { x: LOTES[frente].px, z: LOTES[frente].pz, ry: LOTES[frente].ry }); pon(e); rotulaLugares(lugar.lugares);
    if (primera && !en && !CALMA) vuelo = { t: 0, dura: 3.6, de: [0, 14, 35], a: [0, 9.5, -12] };
    await levantaTelon(); await traigo(van); paneles.enLugar('hall', null); if (fuente.mesa()) sientaMesa(fuente.mesa());
    puebla(fuente.personas.filter((p) => (p.mascota || p.nivel % 3 === 0) && !van.some((q) => q.id === p.id)).slice(0, TACTIL ? 6 : 8), HALL.paseo.slice(2), true);
  }
  async function alClub(id, { primera = false, en = null } = {}) {
    const g = fuente.guild(id); if (!g || (cambiando && !primera)) return; if (!primera) libera(); cambiando = true; vuelo = null; await baja(`Entrando a ${g.nombre}…`); const van = despide(id); limpia(); dentroDe = id; await respira(); const C = coloresDe(g);
    lugar = { ...sala({ colores: C }), m: CLUB, lugares: CLUB.lugares }; E.add(lugar.G); luz(lugar.A, 13);
    const L = await lienzoEmblema(g.emblema); const n = g.nivel >= 5 ? 6 : g.nivel >= 3 ? 4 : 2; for (const k of [2, 3, 1, 4, 0, 5].slice(0, n)) { const q = PUESTOS[k]; const s = estandarte(lugar.A, L, { color: C.fondo, tinta: C.tinta }); s.position.set(q.x, q.y, q.z); s.rotation.y = q.ry; lugar.G.add(s); }
    const em = calcomania(L, ALTAR[3]); em.position.set(ALTAR[0], ALTAR[1], ALTAR[2]); lugar.G.add(em); puestas.delete(`club:${g.id}`); ponDeco(g, 'club', lugar.G, lugar);
    pantallas(lugar.G, CLUB.lugares.filter((l) => l.maquina).map((l) => fuente.miniatura(l.juego)));
    pon(en || CLUB.entrada); rotulaLugares(lugar.lugares); if (!en && !CALMA) vuelo = { t: 0, dura: 2.6, de: [0, 4.6, cam.aspect < 1 ? 30 : 19], a: [0, 2.6, 0] }; await levantaTelon(); await traigo(van); puebla(g.miembros.filter((m) => m.id !== fuente.yo.id && m.linea.enLinea && !van.some((q) => q.id === m.id)).slice(0, 7), CLUB.paseo); paneles.enLugar('club', g); if (fuente.mesa()) sientaMesa(fuente.mesa());
  }
  function pon(e) { alza = (lugar.m.camara.alza || .3) + (innerWidth < innerHeight ? .1 : 0); yo.entra(lugar.m, E, lugar.A, e.x, e.z, e.ry); rotulaPersona(yo); giroCam = e.ry + Math.PI; const [x, y, z] = ojo(9); cam.position.set(x, y, z); }
  async function levantaTelon() { R.compile(E, cam); pinta(0); await respira(); cambiando = false; suma = cuantos = 0; telon.classList.remove('ve'); }
  let tanda = 0;
  /** Llegan de una en una, para que la entrada no se trabe. */
  async function puebla(datos, puntos, repartidos = false) { const esta = ++tanda; const donde = lugar; for (const [k, d] of datos.entries()) { if (esta !== tanda || donde !== lugar) return; if (gente.length >= NIVELES[calidad].max - 1) return; const p = await llega(d, puntos[k % puntos.length]); if (p && repartidos) reparte(p, k); await new Promise((ok) => setTimeout(ok, 130)); } }
  /** Al abrir el hall ya hay quien toma algo, platica, juega o descansa. */
  function reparte(p, k) { p.espera = 3 + k * 1.3; const en = ['sodas', 'platica', null, 'platica', 'maquina', 'sodas', 'banca'][k]; if (en === 'maquina') { const q = CALLE_MAQUINAS[1]; [p.x, p.z] = libre(p.m, q.px, q.pz - .4); p.mira(q.x, q.z); p.juega = true; } else if (en) { const s = asientosDe(en).find((q, i) => i >= k % 3 && !tomado(q, gente)); if (s) p.sienta(s); if (en === 'sodas' && s) edificio.sirve(s.x, 1.21, BARRA.z + .62, BEBIDAS[k % 4].color); } if (p.mas) { [p.mas.x, p.mas.z] = libre(p.m, p.x + .9, p.z + 1); } }
  async function llega(d, [x, z], ry = Math.random() * 6) { const donde = lugar; const p = new Persona(d); await p.arma(); if (donde !== lugar) { p.suelta(); return null; } p.par = gente.length % 2; p.entra(lugar.m, E, lugar.A, x, z, ry); gente.push(p); rotulaPersona(p); return p; }

  /* ---------- Cámara ---------- */
  let giroCam = 0; let alza = innerWidth < innerHeight ? .4 : .3; let cerca = 9; let ultimoGiro = -9; let vuelo = null; const foco = new THREE.Vector3();
  function ojo(k = .2) {
    const m = lugar.m; const retrato = clamp(1.25 - cam.aspect, 0, .6); const dist = enMaquina ? 4.4 : m.camara.dist * (1 + retrato * .5); const dx = Math.sin(giroCam) * Math.cos(alza); const dz = Math.cos(giroCam) * Math.cos(alza); const meta = alcance(m, yo.x, yo.z, dx, dz, dist); cerca = k > 1 ? meta : lerp(cerca, meta, meta < cerca ? Math.min(1, k * 2) : k * .5);
    foco.set(yo.x, yo.y + 1.35, yo.z); return [yo.x + dx * cerca, Math.min(m.camara.techo, yo.y + 1.35 + Math.sin(alza) * cerca + .35), yo.z + dz * cerca];
  }
  const aim = new THREE.Vector3();
  function camara(dt) {
    if (deco.activo()) { deco.camara(); return; }
    const k = 1 - Math.exp(-dt * 9); const [x, y, z] = ojo(k); const h = panel && W > 900 ? 1.2 : 0; const s = Math.cos(giroCam); const c = -Math.sin(giroCam); aim.set(foco.x + s * h, foco.y + (enMaquina ? .1 : 0) + (panel ? 0 : (lugar.m.camara.sube || 0) * clamp(cerca / 7, .3, 1)) - (panel && W <= 900 ? 1.5 : 0), foco.z + c * h);
    if (vuelo) { vuelo.t += dt; const q = clamp(vuelo.t / vuelo.dura, 0, 1); const e = q * q * (3 - 2 * q); cam.position.set(lerp(vuelo.de[0], x, e), lerp(vuelo.de[1], y, e), lerp(vuelo.de[2], z, e)); cam.lookAt(lerp(vuelo.a[0], aim.x, e), lerp(vuelo.a[1], aim.y, e), lerp(vuelo.a[2], aim.z, e)); if (q >= 1) vuelo = null; return; }
    cam.position.set(x, y, z); cam.lookAt(aim);
  }

  /* ---------- Controles ---------- */
  const teclas = new Set(); const palo = { x: 0, y: 0 }; const MAPA = { w: 'n', arrowup: 'n', s: 's', arrowdown: 's', a: 'o', arrowleft: 'o', d: 'e', arrowright: 'e' };
  const escribe = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  const baja_ = (e) => { if (escribe(e) || panel || jugando || deco.activo() || e.ctrlKey || e.metaKey || e.altKey) return; const k = MAPA[e.key.toLowerCase()]; if (k) { teclas.add(k); e.preventDefault(); } else if (e.key.toLowerCase() === 't') { e.preventDefault(); paneles.hablar(); } else if (e.key.toLowerCase() === 'e' || (e.key === 'Enter' && e.target === document.body)) { e.preventDefault(); usa(); } };
  const sube = (e) => { const k = MAPA[e.key.toLowerCase()]; if (k) teclas.delete(k); }; const suelta = () => { teclas.clear(); palo.x = palo.y = 0; };
  addEventListener('keydown', baja_); addEventListener('keyup', sube); addEventListener('blur', suelta);
  if (TACTIL) { // control redondo, fijo en su lugar
    const base = nodo('div', 'club-palanca'); const bola = nodo('i'); base.append(bola); base.setAttribute('aria-hidden', 'true'); raiz.append(base); let id = null;
    const mueve = (e) => { const r = base.getBoundingClientRect(); const m = r.width / 2; let x = (e.clientX - r.left - m) / (m * .72); let y = (e.clientY - r.top - m) / (m * .72); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } bola.style.transform = `translate(${x * m * .6}px,${y * m * .6}px)`; const k = l < .14 ? 0 : 1; palo.x = x * k; palo.y = -y * k; };
    const deja = (e) => { if (e.pointerId !== id) return; id = null; palo.x = palo.y = 0; bola.style.transform = ''; };
    base.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; base.setPointerCapture(id); mueve(e); }); base.addEventListener('pointermove', (e) => { if (e.pointerId === id) mueve(e); }); base.addEventListener('pointerup', deja); base.addEventListener('pointercancel', deja);
  }
  let toque = null;
  lienzo.addEventListener('pointerdown', (e) => { if (cambiando || toque) return; lienzo.setPointerCapture(e.pointerId); if (deco.activo()) { deco.baja(e.pointerId, ...local(e)); return; } toque = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, movio: false }; vuelo = null; });
  lienzo.addEventListener('pointermove', (e) => { if (deco.activo()) { deco.mueve(e.pointerId, ...local(e)); return; } if (!toque || e.pointerId !== toque.id) return; const dx = e.clientX - toque.x; const dy = e.clientY - toque.y; toque.x = e.clientX; toque.y = e.clientY; if (Math.hypot(e.clientX - toque.x0, e.clientY - toque.y0) > 9) toque.movio = true; if (toque.movio) { giroCam -= dx * .0062; alza = clamp(alza + dy * .004, .1, .72); ultimoGiro = t0; } });
  const local = (e) => { const r = lienzo.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const fin = (e) => { if (deco.activo()) { deco.sube(e.pointerId); return; } if (!toque || e.pointerId !== toque.id) return; const q = toque; toque = null; if (e.type === 'pointerup' && !q.movio) toca(e.clientX, e.clientY); }; lienzo.addEventListener('pointerup', fin); lienzo.addEventListener('pointercancel', fin);
  const rayo = new THREE.Raycaster(); const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const punto = new THREE.Vector3();
  const enPantalla = (x, y, z) => { v.set(x, y, z).project(cam); return v.z < 1 ? [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H] : [-999, -999]; };
  function toca(cx, cy) {
    const r = lienzo.getBoundingClientRect(); const x = cx - r.left; const y = cy - r.top; if (jugando) { paneles.foco(); return; } if (panel) { paneles.cierra(); return; } let mejor = null; let md = 46;
    for (const p of gente) { const [a, b] = enPantalla(p.x, p.y + .9, p.z); const d = Math.hypot(a - x, (b - y) * .6); if (d < md) { md = d; mejor = () => tocaPersona(p); } }
    if (!mejor && lugar.m.asientos) { md = 26; for (const s of lugar.m.asientos) { if (tomado(s, [yo, ...gente])) continue; const [a, b] = enPantalla(s.x, .7, s.z); const d = Math.hypot(a - x, b - y); if (d < md) { md = d; mejor = () => { if (yo.lugarMesa === undefined) aSentarse(yo, s, [yo, ...gente]); }; } } }
    if (!mejor) { md = 40; for (const l of lugar.lugares) for (const h of [.1, l.alto * .55]) { const [a, b] = enPantalla(h < .2 ? l.px : l.x, h, h < .2 ? l.pz : l.z); const d = Math.hypot(a - x, b - y); if (d < md) { md = d; mejor = () => voy(l); } } }
    if (mejor) { mejor(); return; } rayo.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); if (rayo.ray.intersectPlane(plano, punto) && punto.distanceTo(cam.position) < 60) { const [a, b] = libre(lugar.m, punto.x, punto.z); yo.ve(a, b); }
  }
  /** Camina hasta un lugar y lo abre al llegar. */
  function voy(l) { if (cambiando || jugando || yo.lugarMesa !== undefined && l.id !== 'juego' && l.id !== 'mesa') return; paneles.cierra(); const abre = () => { yo.mira(l.x, l.z); paneles.abre(l); }; if (yo.lugarMesa !== undefined) paneles.abre(l); else if (yo.silla && yo.silla.sitio === l.id) paneles.abre(l); else if (Math.hypot(l.px - yo.x, l.pz - yo.z) < .7) abre(); else yo.ve(l.px, l.pz, abre); }
  function tocaPersona(p) { if (cambiando || jugando) return; const d = Math.hypot(p.x - yo.x, p.z - yo.z); const abre = () => { yo.mira(p.x, p.z); p.mira(yo.x, yo.z); p.ruta = p.silla ? p.ruta : []; p.ocupa = 8; paneles.persona(p.datos, { sigue: p.sigue, sentado: Boolean(p.silla) }); }; if (d < 2.4 || yo.silla) { abre(); return; } p.ruta = []; p.ocupa = 9; const q = 1.3 / d; yo.ve(p.x + (yo.x - p.x) * q, p.z + (yo.z - p.z) * q, abre); }
  let cercano = null;
  function busca() { if (yo.silla) { if (cercano !== yo.silla) { cercano = yo.silla; paneles.cerca(yo.lugarMesa !== undefined ? { mesa: true } : { levanta: true }); } for (const a of marcas) a.material.uniforms.uK.value = 0; return; } let m = null; let md = 1.7; for (const l of lugar.lugares) { const d = Math.hypot(l.px - yo.x, l.pz - yo.z) - (l.casa !== undefined ? .6 : 0); if (d < md) { md = d; m = l; } } if (!m) { md = 1.9; for (const p of gente) { const d = Math.hypot(p.x - yo.x, p.z - yo.z); if (d < md) { md = d; m = p; } } } if ((!m || m instanceof Persona) && lugar.m.asientos) { md = 1.15; for (const s of lugar.m.asientos) { const d = Math.hypot(s.x - yo.x, s.z - yo.z); if (d < md && !tomado(s, gente)) { md = d; m = s; } } } if (m !== cercano) { cercano = m; paneles.cerca(m ? (m instanceof Persona ? { persona: m.datos } : m.sitio ? { asiento: m } : m) : null); } for (const a of marcas) a.material.uniforms.uK.value = a.lugar === m ? 1 : 0; }
  const levanta = () => { if (!yo.silla || yo.lugarMesa !== undefined) return; const s = yo.silla; yo.para(); [yo.x, yo.z] = libre(lugar.m, s.x - Math.sin(s.ry) * .7, s.z - Math.cos(s.ry) * .7); };
  const usa = () => { if (!cercano || cambiando) return; if (yo.silla) { if (yo.lugarMesa !== undefined) paneles.mesa(); else levanta(); return; } if (cercano.sitio) { aSentarse(yo, cercano, [yo, ...gente]); return; } if (cercano instanceof Persona) tocaPersona(cercano); else voy(cercano); };

  /* ---------- La mesa de juego ---------- */
  function sientaMesa(mesa) {
    if (!lugar) return; const calle = lugar.m.id === 'hall'; if (mesa && mesa.lugar !== (dentroDe || 'hall')) mesa = null; const [cx, cz] = calle ? MESITAS[0] : [MESA.x, MESA.z]; const S0 = calle ? asientosDe('juego') : SILLAS;
    const todos = [yo, ...gente]; for (const p of todos) if (p.lugarMesa !== undefined && !(mesa && mesa.sentados.some((s) => s.id === p.datos.id))) { p.lugarMesa = undefined; p.fijo = false; if (p.silla) { p.para(); const [x, z] = libre(lugar.m, p.x + (p.x - cx) * .5, p.z + (p.z - cz) * .5); p.x = x; p.z = z; } }
    if (!mesa) return; const usadas = new Set(todos.map((p) => p.lugarMesa).filter((k) => k !== undefined));
    for (const p of todos) if (p.silla && p.lugarMesa === undefined && S0.includes(p.silla)) { const k = S0.indexOf(p.silla); if (mesa.sentados.some((s) => s.id === p.datos.id)) { p.lugarMesa = k; p.fijo = true; usadas.add(k); } else { const [x, z] = lugar.m.paseo[3]; p.ve(x, z); } }
    for (const s of mesa.sentados) { const p = todos.find((q) => q.datos.id === s.id); if (!p || p.lugarMesa !== undefined) continue; const k = [3, 2, 0, 1].find((q) => !usadas.has(q)); if (k === undefined) break; usadas.add(k); p.lugarMesa = k; p.fijo = true; const S = S0[k]; const llego = () => { if (p.lugarMesa === k) { p.sienta(S); if (p !== yo) dice(p, '¡Va!'); } }; if (calle) { const [x, z] = orilla(lugar.m, S, p.x, p.z); p.ve(x, z, llego); } else p.ve(S.x + (S.x - MESA.x) * .62, S.z + (S.z - MESA.z) * .62, llego); }
  }

  /* ---------- Convivir: sentarse, pedir algo, acompañarse y platicar ---------- */
  const uno = (L) => L[Math.floor(Math.random() * L.length)];
  function siente(sitio, listo = null) { if (yo.silla && yo.silla.sitio === sitio) { if (listo) listo(); return true; } const L = asientosDe(sitio).filter((s) => !tomado(s, gente)).sort((a, b) => Math.hypot(a.x - yo.x, a.z - yo.z) - Math.hypot(b.x - yo.x, b.z - yo.z)); if (!L.length || yo.lugarMesa !== undefined) return false; aSentarse(yo, L[0], [yo, ...gente], listo); return true; }
  function pide(k) { return siente('sodas', () => { edificio.sirve(yo.x, 1.21, BARRA.z + .62, BEBIDAS[k].color); const c = gente.find((p) => p.silla && p.silla.sitio === 'sodas'); if (c) setTimeout(() => { c.p.hace('saluda', 1.6); dice(c, '¡Salud!'); }, 700); }); }
  /** Te sigue de cerca y se sienta contigo. */
  function sigueme(p, dt) { if ((p.ocupa = (p.ocupa || 0) - dt) > 0 || (p.pausa = (p.pausa || 0) - dt) > 0) return; p.pausa = .5; const d = Math.hypot(p.x - yo.x, p.z - yo.z); if (yo.silla) { if (p.silla || p.va || !yo.silla.sitio) return; const s = asientosDe(yo.silla.sitio).filter((q) => !tomado(q, [yo, ...gente])).sort((a, b) => Math.hypot(a.x - yo.x, a.z - yo.z) - Math.hypot(b.x - yo.x, b.z - yo.z))[0]; if (s) aSentarse(p, s, [yo, ...gente]); return; } if (d > 2.6 || p.silla) { const a = Math.atan2(p.x - yo.x, p.z - yo.z); p.ve(yo.x + Math.sin(a) * 1.5, yo.z + Math.cos(a) * 1.5); } }
  /** Acerca a dos personas y las pone de frente. */
  function juntos(id, f, lejos = .98) { const p = gente.find((q) => q.datos.id === id); if (!p) return; if (yo.silla || p.silla) { if (yo.lugarMesa === undefined && !p.fijo) { levanta(); if (p.silla) { const s = p.silla; p.para(); [p.x, p.z] = libre(lugar.m, s.x - Math.sin(s.ry) * .8, s.z - Math.cos(s.ry) * .8); } } } p.ruta = []; p.para(); p.ocupa = 10; const d = Math.hypot(p.x - yo.x, p.z - yo.z) || 1; const q = lejos / d; const ya = () => { yo.mira(p.x, p.z); p.mira(yo.x, yo.z); setTimeout(() => f(p), 260); }; if (Math.abs(d - lejos) < .25) ya(); else yo.ve(p.x + (yo.x - p.x) * q, p.z + (yo.z - p.z) * q, ya); }
  /** Lo que escribes sale sobre tu personaje. Las personas inventadas contestan. */
  function habla(texto) { dice(yo, texto); const c = gente.filter((p) => Math.hypot(p.x - yo.x, p.z - yo.z) < 5).sort((a, b) => Math.hypot(a.x - yo.x, a.z - yo.z) - Math.hypot(b.x - yo.x, b.z - yo.z))[0]; if (!c) return; const t = texto.toLowerCase(); const R = /hola|buenas|hey|qué tal|que tal/.test(t) ? ['¡Hola!', '¡Qué gusto verte!'] : /jug|partida|mesa/.test(t) ? ['¡Va, vamos a la mesa!', 'Me apunto'] : /gracias/.test(t) ? ['¡Para eso estamos!'] : /adi[oó]s|nos vemos|bye/.test(t) ? ['¡Nos vemos!'] : /\?/.test(t) ? ['Yo digo que sí', 'Mmm, puede ser', '¡Claro!'] : ['Jaja, buenísimo', 'Totalmente', '¿En serio?', 'Cuéntame más']; c.ocupa = 5; if (!c.silla && !c.juega) { c.ruta = []; c.mira(yo.x, yo.z); } setTimeout(() => dice(c, uno(R)), 1100 + Math.random() * 700); }

  /* ---------- Modo decorar ---------- */
  const deco = creaDecorador({ E, cam, R, medidas: () => [W, H], enPantalla: (...a) => enPantalla(...a), alElegir: (p) => paneles.pieza(p), alCambiar: (p) => paneles.pieza(p) }); const foto = fotografo(R); let mesaDeco = null;
  const marcasVe = (si) => { capa.style.display = si ? '' : 'none'; for (const m of marcas) m.visible = si; raiz.classList.toggle('decorando', !si); for (const m of lugar.papeles) m.visible = si; };
  /** Abre el modo decorar. derecha y abajo: lo que tapa la lista de objetos. */
  function decorar(zona) { const g = fuente.mia(); if (!g || deco.activo()) return false; if (zona === 'club' ? dentroDe !== g.id : dentroDe !== null) return false; vuelo = null; suelta(); if (yo.silla && yo.lugarMesa === undefined) levanta(); yo.ruta = []; const c = zona === 'club' ? null : edificio.casas[g.lote]; const k = `${zona}:${g.id}`; const v0 = puestas.get(k); if (v0) { v0.removeFromParent(); v0.traverse((m) => m.geometry && m.geometry.dispose()); puestas.delete(k); } mesaDeco = { g, zona, padre: c ? c.H : lugar.G, de: c ? edificio : lugar }; deco.abre({ zona, nivel: g.nivel, lote: g.lote, padre: mesaDeco.padre, lista: fuente.deco(g.id)[zona].slice(), materiales: [mesaDeco.de.mat, mesaDeco.de.lin] }); marcasVe(false); return true; }
  function dejaDecorar() { if (!deco.activo()) return; const { g, zona, padre, de } = mesaDeco; fuente.guardaDeco(g.id, zona, deco.cierra()); mesaDeco = null; ponDeco(g, zona, padre, de); marcasVe(true); hueco = 0; abajo = 0; ajusta(); [yo.x, yo.z] = libre(lugar.m, yo.x, yo.z); const [x, y, z] = ojo(9); cam.position.set(x, y, z); }

  /* ---------- Cuadro por cuadro ---------- */
  function pinta(dt) { U.uT.value += dt; if (lugar.vive) lugar.vive(U.uT.value); camara(dt); R.render(E, cam); }
  function paso(ahora) {
    if (!vivo) return; requestAnimationFrame(paso); const seg = ahora / 1000; let ms = ahora - ultimo; ultimo = ahora; if (cambiando || !lugar || document.hidden || pausa) return; if (jugando) { junta += ms; if (junta < 30) return; ms = junta; junta = 0; } mide(ms); const dt = Math.min(.05, ms / 1000); t0 = seg; cuadro++; const q = NIVELES[calidad];
    let ix = palo.x + (teclas.has('e') ? 1 : 0) - (teclas.has('o') ? 1 : 0); let iy = palo.y + (teclas.has('n') ? 1 : 0) - (teclas.has('s') ? 1 : 0); const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } if (panel || jugando || deco.activo()) ix = iy = 0; if (l > .1) { vuelo = null; if (yo.lugarMesa !== undefined && !panel) { ix = iy = 0; } }
    const s = Math.sin(giroCam); const c = Math.cos(giroCam); const dir = Math.hypot(ix, iy) > .05 ? [ix * c - iy * s, -ix * s - iy * c] : null; yo.avanza(dt, { dir, tope: yo.ruta.length ? 4.6 : 4, dist: 0, linea: q.linea, cuadro });
    // La cámara se acomoda sola detrás de ti, salvo que la acabes de girar o vengas hacia ella.
    if (yo.v > .6 && seg - ultimoGiro > 1.6 && !CALMA) { let d = (yo.ry + Math.PI - giroCam) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 2.5) giroCam += d * Math.min(1, dt * (yo.ruta.length ? 1.5 : .9)); }
    // Al sentarte, la cámara busca el ángulo más despejado y de frente.
    if (yo.silla !== sentada) { sentada = yo.silla; metaGiro = sentada ? despejado(sentada) : null; } if (metaGiro !== null) { if (seg - ultimoGiro < .2) metaGiro = null; else { let d = (metaGiro - giroCam) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; giroCam += d * (CALMA ? 1 : Math.min(1, dt * 2.6)); if (Math.abs(d) < .01) metaGiro = null; } }
    for (const p of gente) { if (p.sigue) sigueme(p, dt); else vida(p, dt, [yo, ...gente], dice); p.avanza(dt, { tope: 1.9, dist: Math.hypot(p.x - cam.position.x, p.z - cam.position.z), linea: q.linea, cuadro }); }
    if (cuadro % 6 === 0) busca(); if (cuadro % 30 === 1 && lugar.detalla) lugar.detalla(cam.position.x, cam.position.z, q.linea, calidad ? 13 : 21); pinta(dt); if (!deco.activo()) pintaRotulos();
  }
  let junta = 0; let sentada = null; let metaGiro = null;
  function despejado(s) { let r = giroCam; let md = -99; for (let k = 0; k < 24; k++) { const a = s.ry + k / 24 * Math.PI * 2; const q = alcance(lugar.m, yo.x, yo.z, Math.sin(a), Math.cos(a), 7.5) + Math.cos(a - s.ry) * 1.6 - Math.abs(Math.cos(a - s.ry)) * .6 + Math.cos(a - giroCam) * .5; if (q > md) { md = q; r = a; } } return r; }
  let ultimo = performance.now();
  /** Si vienes de jugar, apareces junto a la máquina de la que saliste; si no, en la entrada. */
  async function empieza() { const club = vuelta && fuente.guild(vuelta.dentro); const l = vuelta && (club ? CLUB : HALL).lugares.find((q) => q.maquina && (q.id === vuelta.maquina)); const en = l ? junto(l, vuelta) : null; if (club) await alClub(club.id, { primera: true, en }); else await alHall({ primera: true, en }); }

  ajusta(); await yo.arma(); await empieza(); requestAnimationFrame((x) => { ultimo = x; paso(x); });
  return {
    decorar, dejaDecorar, deco, foto, tapa(d, a) { hueco = d; abajo = a; ajusta(); },
    /** Mientras juegas: tu personaje se queda en la máquina o en la mesa y el mundo sigue a un lado. ancho: lo que tapa el juego. */
    juega({ lugar: l = null, lado = true, ancho = 0 } = {}) { const nuevo = !jugando; jugando = true; pausa = !lado; hueco = lado ? ancho : 0; suelta(); if (l && l.maquina && nuevo) { yo.para(); yo.ruta = []; [yo.x, yo.z] = [l.px + (l.x - l.px) * .3, l.pz + (l.z - l.pz) * .3]; yo.mira(l.x, l.z); yo.juega = true; enMaquina = true; let md = -9; for (const q of [.75, -.75, .45, -.45, 1.1, -1.1]) { const a = yo.ry + Math.PI + q; const r = alcance(lugar.m, yo.x, yo.z, Math.sin(a), Math.cos(a), 4.4) - Math.abs(q) * .3; if (r > md) { md = r; metaGiro = a; } } alza = .1; } ajusta(); },
    deja() { jugando = false; if (enMaquina) alza = lugar.m.camara.alza || .3; enMaquina = false; pausa = false; hueco = 0; yo.juega = false; ultimo = performance.now(); ajusta(); lienzo.focus({ preventScroll: true }); },
    alHall, alClub, voy, usa, sientaMesa, dice, palo, siente, pide, habla, bebidas: BEBIDAS,
    choca(id) { juntos(id, (p) => { yo.hace('choca'); p.hace('choca'); p.ocupa = 3; setTimeout(() => dice(p, uno(['¡Eso!', '¡Vamos!', '¡Equipo!'])), 450); }, .92); },
    bailen(id) { juntos(id, (p) => { yo.hace('baila'); p.hace('baila'); p.ocupa = 8; }, 1.5); },
    sigue(id, si) { const p = gente.find((q) => q.datos.id === id); if (!p) return; p.sigue = si; p.ocupa = si ? 0 : 3; dice(p, si ? '¡Voy contigo!' : '¡Aquí me quedo!'); }, lugares: () => lugar.lugares, presentes: () => gente.filter((p) => !p.fijo).sort((a, b) => Number(Boolean(b.sigue)) - Number(Boolean(a.sigue))).map((p) => p.datos), dentroDe: () => dentroDe, posicion: () => ({ x: yo.x, z: yo.z }), conPanel(si) { panel = si; if (si) suelta(); }, tactil: TACTIL,
    gesto(g, texto) { yo.hace(g); if (texto) dice(yo, texto); const c = gente.filter((p) => !p.silla && Math.hypot(p.x - yo.x, p.z - yo.z) < 4.5).slice(0, 3); c.forEach((p, k) => { p.ruta = []; p.ocupa = 4; p.mira(yo.x, yo.z); setTimeout(() => p.hace(g), 500 + k * 420); }); },
    saluda(id) { yo.hace('saluda'); const p = gente.find((q) => q.datos.id === id); if (p) { p.mira(yo.x, yo.z); setTimeout(() => { p.hace('saluda'); dice(p, ['¡Hola!', '¡Qué tal!', '¿Jugamos?'][id.length % 3]); }, 600); } },
    async construye(k) { if (!edificio) return; const c = await casaDe(k); if (lugar.m.id === 'hall') { const l = lugar.lugares.find((q) => q.casa === k); const r = rotulos.get(l.id); if (r) { pintaLugar(r.el, l); r.w = 0; } R.shadowMap.needsUpdate = true; yo.ruta = []; const n = LOTES[k]; yo.x = n.px; yo.z = n.pz; yo.ry = n.ry + Math.PI; if (yo.mas) { yo.mas.x = n.px + n.fz; yo.mas.z = n.pz + n.fx; } giroCam = n.ry; ultimoGiro = t0 + 2; if (!CALMA) { const t1 = performance.now(); const crece = () => { const q = clamp((performance.now() - t1) / 900, 0, 1); const s = 1 - Math.pow(1 - q, 3) * Math.cos(q * 9); c.H.scale.set(1, Math.max(.02, s), 1); if (q < 1) requestAnimationFrame(crece); else { c.H.scale.set(1, 1, 1); R.shadowMap.needsUpdate = true; } }; crece(); } yo.hace('festeja'); } },
    async entraPersona(d) { if (dentroDe && !gente.some((p) => p.datos.id === d.id)) { const p = await llega(d, [CLUB.entrada.x, CLUB.entrada.z], Math.PI); if (p) { p.ve(-1.4 + Math.random() * 3, 2); setTimeout(() => dice(p, '¡Gracias por aceptarme!'), 900); } } },
    saca(id) { const k = gente.findIndex((p) => p.datos.id === id); if (k >= 0) { quitaRotulo(gente[k]); gente[k].suelta(); gente.splice(k, 1); } },
    cierra() { vivo = false; if (mira) mira.disconnect(); removeEventListener('keydown', baja_); removeEventListener('keyup', sube); removeEventListener('blur', suelta); R.dispose(); }, estado: () => ({ calidad, gente: gente.length, sentado: Boolean(yo.silla), x: yo.x, z: yo.z, ...R.info.render }),
  };
}
