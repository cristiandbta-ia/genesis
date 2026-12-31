// El motor de la zona de guild: el hall y el club en 3D, tu personaje, la cámara y los controles.
// No sabe de reglas ni de datos: pide todo a «fuente» y avisa a «paneles» qué lugar o qué persona tocaste.
import { THREE, clamp, lerp } from '../perfil3d/formas.js';
import { U } from '../perfil3d/toon.js';
import { hall, EMBLEMA_EN } from './hall.js';
import { sala, pantallas, estandarte, aro, PUESTOS } from './sala.js';
import { CLUB, HALL, LOTES, MESA, SILLAS, alcance, libre } from './mapa.js';
import { Persona, vida } from './gente.js';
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
export const coloresDe = (g) => ({ fondo: COLORES_CLAN[g.emblema.fondo], tinta: COLORES_CLAN[g.emblema.tinta] });

export async function abreClub(raiz, fuente, paneles) {
  const lienzo = nodo('canvas', 'club-lienzo'); lienzo.setAttribute('aria-hidden', 'true');
  const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); // si no hay 3D, falla aquí y la página muestra la lista
  R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap; R.shadowMap.autoUpdate = false; R.setClearColor('#2C1556');
  const capa = nodo('div', 'club-rotulos'); const telon = nodo('div', 'club-telon'); telon.setAttribute('role', 'status'); const telonTexto = nodo('span'); telon.append(nodo('i', 'club-gira'), telonTexto); telonTexto.textContent = 'Abriendo el hall…'; raiz.append(lienzo, capa, telon);
  const E = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(48, 1, .1, 320);
  const sol = new THREE.DirectionalLight('#fff', 1); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); E.add(sol, sol.target);
  let W = 1; let H = 1; let calidad = TACTIL ? 1 : 0; let lugar = null; let cambiando = true; let vivo = true; let cuadro = 0; let t0 = 0; let dentroDe = null; let panel = false;
  const yo = new Persona(fuente.yo); let gente = []; const rotulos = new Map(); const marcas = [];

  /* ---------- Tamaño y detalle ---------- */
  function ajusta() { W = Math.max(1, raiz.clientWidth); H = Math.max(1, raiz.clientHeight); R.setPixelRatio(Math.min(window.devicePixelRatio || 1, NIVELES[calidad].dpr)); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = clamp(2 * Math.atan(Math.tan(25 * Math.PI / 180) / Math.min(1, cam.aspect * 1.05)) * 180 / Math.PI, 46, 72); cam.updateProjectionMatrix(); U.uPx.value = H / (2 * Math.tan(cam.fov * Math.PI / 360)); U.uDp.value = 1; }
  const mira = typeof ResizeObserver === 'function' ? new ResizeObserver(() => ajusta()) : null; if (mira) mira.observe(raiz); else addEventListener('resize', ajusta);
  let suma = 0; let cuantos = 0; let malas = 0;
  function mide(ms) { if (ms > 250 || cambiando) return; suma += ms; if (++cuantos < 45) return; const p = suma / cuantos; suma = 0; cuantos = 0; malas = p > 25 ? malas + 1 : 0; if (malas >= 2 && calidad < NIVELES.length - 1) { calidad++; malas = 0; ajusta(); } }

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
  function dice(p, texto) { const r = rotulos.get(p); if (!r) return; let b = r.el.querySelector('.club-globo'); if (!b) { b = nodo('span', 'club-globo'); r.el.prepend(b); } b.textContent = texto; r.w = 0; r.fijo = true; clearTimeout(r.reloj); r.reloj = setTimeout(() => { b.remove(); r.w = 0; r.fijo = false; }, 3400); }

  /* ---------- Entrar a un lugar ---------- */
  function limpia() { for (const k of [...rotulos.keys()]) quitaRotulo(k); for (const m of marcas) m.removeFromParent(); marcas.length = 0; for (const p of gente) p.suelta(); gente = []; yo.sale(); if (lugar) { E.remove(lugar.G); if (lugar.m.id === 'club') lugar.G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } }
  function luz(A, r) { const s = A.uSol ? A.uSol.value : new THREE.Vector3(-.45, .82, .5); const d = r * 1.7; sol.position.copy(s).normalize().multiplyScalar(d); Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 3, far: d * 2.1 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = r > 20 ? -.003 : -.002; R.shadowMap.needsUpdate = true; }
  function rotulaLugares(lista) { for (const l of lista) { const e = nodo('button', `club-lugar${l.maquina ? ' chico' : ''}${l.casa !== undefined ? ' casa' : ''}`); e.type = 'button'; pintaLugar(e, l); e.onclick = () => voy(l); rotulo(l.id, e, () => [l.x, l.alto, l.z], l.casa !== undefined ? 19 : l.maquina ? 6.5 : 26); const a = aro(l.casa !== undefined ? .8 : .62); a.position.set(l.px, lugar.m.piso(l.px, l.pz) + .03, l.pz); E.add(a); marcas.push(a); a.lugar = l; } }
  function pintaLugar(e, l) { e.textContent = ''; if (l.casa === undefined) { e.textContent = l.nombre; return; } const g = fuente.guilds()[l.casa]; if (!g) { e.textContent = 'Lote libre'; e.classList.add('libre'); return; } e.classList.remove('libre'); const d = nodo('span', 'club-emblema'); d.innerHTML = emblemaSVG(g.emblema, { lado: 26 }); const s = nodo('span', 'club-estrellas', '★'.repeat(g.nivel)); s.setAttribute('aria-label', `Nivel ${g.nivel} de 5`); e.append(d, nodo('span', '', g.nombre), s); }
  async function baja(texto) { telonTexto.textContent = texto; telon.classList.add('ve'); await new Promise((ok) => setTimeout(ok, CALMA ? 0 : 260)); }
  let edificio = null;
  async function casaDe(k) { const g = fuente.guilds()[k]; const c = edificio.levanta(k, g ? { nivel: g.nivel, colores: coloresDe(g) } : null); if (g) { const [x, y, z, l] = EMBLEMA_EN(g.nivel); const e = calcomania(await lienzoEmblema(g.emblema), l); e.position.set(x, y, z); c.H.add(e); } return c; }
  async function alHall({ frente = null, primera = false } = {}) {
    cambiando = true; await baja('Abriendo el hall…'); limpia(); dentroDe = null;
    if (!edificio) { edificio = hall({ guilds: fuente.guilds().map((g) => g && { nivel: g.nivel, colores: coloresDe(g) }) }); await respira(); for (let k = 0; k < LOTES.length; k++) await casaDe(k); }
    lugar = { ...edificio, m: HALL, lugares: [...HALL.lugares, ...LOTES.map((l, k) => ({ id: `casa-${k}`, casa: k, x: l.x + l.fx * 1.6, z: l.z + l.fz * 1.6, px: l.px, pz: l.pz, alto: 5.4 }))] }; E.add(lugar.G); luz(lugar.A, 38);
    const e = frente === null ? HALL.entrada : { x: LOTES[frente].px, z: LOTES[frente].pz, ry: LOTES[frente].ry }; pon(e); rotulaLugares(lugar.lugares);
    if (primera && !CALMA) vuelo = { t: 0, dura: 3, de: [0, 15, 31], a: [0, 3, 6] };
    await levantaTelon(); puebla(fuente.personas.filter((p) => p.mascota || p.nivel % 3 === 0).slice(0, 6), HALL.paseo.slice(2)); paneles.enLugar('hall', null);
  }
  async function alClub(id) {
    const g = fuente.guild(id); if (!g) return; cambiando = true; await baja(`Entrando a ${g.nombre}…`); limpia(); dentroDe = id; await respira(); const C = coloresDe(g);
    lugar = { ...sala({ color: C.fondo }), m: CLUB, lugares: CLUB.lugares }; E.add(lugar.G); luz(lugar.A, 15);
    const L = await lienzoEmblema(g.emblema); const n = g.nivel >= 5 ? 6 : g.nivel >= 3 ? 4 : 2; for (const k of [2, 3, 1, 4, 0, 5].slice(0, n)) { const q = PUESTOS[k]; const s = estandarte(lugar.A, L, { color: C.fondo, tinta: C.tinta }); s.position.set(q.x, q.y, q.z); s.rotation.y = q.ry; lugar.G.add(s); }
    pantallas(lugar.G, CLUB.lugares.filter((l) => l.maquina).map((l) => fuente.miniatura(l.juego)));
    pon(CLUB.entrada); rotulaLugares(lugar.lugares); await levantaTelon(); puebla(g.miembros.filter((m) => m.id !== fuente.yo.id && m.linea.enLinea).slice(0, 7), CLUB.paseo); paneles.enLugar('club', g); if (fuente.mesa()) sientaMesa(fuente.mesa());
  }
  function pon(e) { yo.entra(lugar.m, E, lugar.A, e.x, e.z, e.ry); rotulaPersona(yo); giroCam = e.ry + Math.PI; const [x, y, z] = ojo(9); cam.position.set(x, y, z); }
  async function levantaTelon() { R.compile(E, cam); pinta(0); await respira(); cambiando = false; suma = cuantos = 0; telon.classList.remove('ve'); }
  let tanda = 0;
  /** Llegan de una en una, para que la entrada no se trabe. */
  async function puebla(datos, puntos) { const esta = ++tanda; const donde = lugar; for (const [k, d] of datos.entries()) { if (esta !== tanda || donde !== lugar) return; if (gente.length >= NIVELES[calidad].max - 1) return; await llega(d, puntos[k % puntos.length]); await new Promise((ok) => setTimeout(ok, 130)); } }
  async function llega(d, [x, z], ry = Math.random() * 6) { const donde = lugar; const p = new Persona(d); await p.arma(); if (donde !== lugar) { p.suelta(); return null; } p.par = gente.length % 2; p.entra(lugar.m, E, lugar.A, x, z, ry); gente.push(p); rotulaPersona(p); return p; }

  /* ---------- Cámara ---------- */
  let giroCam = 0; let alza = innerWidth < innerHeight ? .4 : .3; let cerca = 9; let ultimoGiro = -9; let vuelo = null; const foco = new THREE.Vector3();
  function ojo(k = .2) {
    const m = lugar.m; const retrato = clamp(1.25 - cam.aspect, 0, .6); const dist = m.camara.dist * (1 + retrato * .5); const dx = Math.sin(giroCam) * Math.cos(alza); const dz = Math.cos(giroCam) * Math.cos(alza); const meta = alcance(m, yo.x, yo.z, dx, dz, dist); cerca = k > 1 ? meta : lerp(cerca, meta, meta < cerca ? Math.min(1, k * 2) : k * .5);
    foco.set(yo.x, yo.y + 1.35, yo.z); return [yo.x + dx * cerca, Math.min(m.camara.techo, yo.y + 1.35 + Math.sin(alza) * cerca + .35), yo.z + dz * cerca];
  }
  const aim = new THREE.Vector3();
  function camara(dt) {
    const k = 1 - Math.exp(-dt * 9); const [x, y, z] = ojo(k); const h = panel && W > 900 ? 1.2 : 0; const s = Math.cos(giroCam); const c = -Math.sin(giroCam); aim.set(foco.x + s * h, foco.y - (panel && W <= 900 ? 1.5 : 0), foco.z + c * h);
    if (vuelo) { vuelo.t += dt; const q = clamp(vuelo.t / vuelo.dura, 0, 1); const e = q * q * (3 - 2 * q); cam.position.set(lerp(vuelo.de[0], x, e), lerp(vuelo.de[1], y, e), lerp(vuelo.de[2], z, e)); cam.lookAt(lerp(vuelo.a[0], aim.x, e), lerp(vuelo.a[1], aim.y, e), lerp(vuelo.a[2], aim.z, e)); if (q >= 1) vuelo = null; return; }
    cam.position.set(x, y, z); cam.lookAt(aim);
  }

  /* ---------- Controles ---------- */
  const teclas = new Set(); const palo = { x: 0, y: 0 }; const MAPA = { w: 'n', arrowup: 'n', s: 's', arrowdown: 's', a: 'o', arrowleft: 'o', d: 'e', arrowright: 'e' };
  const escribe = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  const baja_ = (e) => { if (escribe(e) || panel || e.ctrlKey || e.metaKey || e.altKey) return; const k = MAPA[e.key.toLowerCase()]; if (k) { teclas.add(k); e.preventDefault(); } else if (e.key.toLowerCase() === 'e' || (e.key === 'Enter' && e.target === document.body)) { e.preventDefault(); usa(); } };
  const sube = (e) => { const k = MAPA[e.key.toLowerCase()]; if (k) teclas.delete(k); }; const suelta = () => { teclas.clear(); palo.x = palo.y = 0; };
  addEventListener('keydown', baja_); addEventListener('keyup', sube); addEventListener('blur', suelta);
  if (TACTIL) { // control redondo, fijo en su lugar
    const base = nodo('div', 'club-palanca'); const bola = nodo('i'); base.append(bola); base.setAttribute('aria-hidden', 'true'); raiz.append(base); let id = null;
    const mueve = (e) => { const r = base.getBoundingClientRect(); const m = r.width / 2; let x = (e.clientX - r.left - m) / (m * .72); let y = (e.clientY - r.top - m) / (m * .72); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } bola.style.transform = `translate(${x * m * .6}px,${y * m * .6}px)`; const k = l < .14 ? 0 : 1; palo.x = x * k; palo.y = -y * k; };
    const deja = (e) => { if (e.pointerId !== id) return; id = null; palo.x = palo.y = 0; bola.style.transform = ''; };
    base.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; base.setPointerCapture(id); mueve(e); }); base.addEventListener('pointermove', (e) => { if (e.pointerId === id) mueve(e); }); base.addEventListener('pointerup', deja); base.addEventListener('pointercancel', deja);
  }
  let toque = null;
  lienzo.addEventListener('pointerdown', (e) => { if (cambiando || toque) return; lienzo.setPointerCapture(e.pointerId); toque = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, movio: false }; vuelo = null; });
  lienzo.addEventListener('pointermove', (e) => { if (!toque || e.pointerId !== toque.id) return; const dx = e.clientX - toque.x; const dy = e.clientY - toque.y; toque.x = e.clientX; toque.y = e.clientY; if (Math.hypot(e.clientX - toque.x0, e.clientY - toque.y0) > 9) toque.movio = true; if (toque.movio) { giroCam -= dx * .0062; alza = clamp(alza + dy * .004, .1, .72); ultimoGiro = t0; } });
  const fin = (e) => { if (!toque || e.pointerId !== toque.id) return; const q = toque; toque = null; if (e.type === 'pointerup' && !q.movio) toca(e.clientX, e.clientY); }; lienzo.addEventListener('pointerup', fin); lienzo.addEventListener('pointercancel', fin);
  const rayo = new THREE.Raycaster(); const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const punto = new THREE.Vector3();
  const enPantalla = (x, y, z) => { v.set(x, y, z).project(cam); return v.z < 1 ? [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H] : [-999, -999]; };
  function toca(cx, cy) {
    const r = lienzo.getBoundingClientRect(); const x = cx - r.left; const y = cy - r.top; if (panel) { paneles.cierra(); return; } let mejor = null; let md = 46;
    for (const p of gente) { const [a, b] = enPantalla(p.x, p.y + .9, p.z); const d = Math.hypot(a - x, (b - y) * .6); if (d < md) { md = d; mejor = () => tocaPersona(p); } }
    if (!mejor) { md = 40; for (const l of lugar.lugares) for (const h of [.1, l.alto * .55]) { const [a, b] = enPantalla(h < .2 ? l.px : l.x, h, h < .2 ? l.pz : l.z); const d = Math.hypot(a - x, b - y); if (d < md) { md = d; mejor = () => voy(l); } } }
    if (mejor) { mejor(); return; } rayo.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); if (rayo.ray.intersectPlane(plano, punto) && punto.distanceTo(cam.position) < 60) { const [a, b] = libre(lugar.m, punto.x, punto.z); yo.ve(a, b); }
  }
  /** Camina hasta un lugar y lo abre al llegar. */
  function voy(l) { if (cambiando) return; paneles.cierra(); const abre = () => { yo.mira(l.x, l.z); paneles.abre(l); }; if (Math.hypot(l.px - yo.x, l.pz - yo.z) < .7) abre(); else yo.ve(l.px, l.pz, abre); }
  function tocaPersona(p) { if (cambiando) return; const d = Math.hypot(p.x - yo.x, p.z - yo.z); const abre = () => { yo.mira(p.x, p.z); p.mira(yo.x, yo.z); p.ruta = p.silla ? p.ruta : []; p.ocupa = 8; paneles.persona(p.datos); }; if (d < 2.4) { abre(); return; } p.ruta = []; p.ocupa = 9; const q = 1.3 / d; yo.ve(p.x + (yo.x - p.x) * q, p.z + (yo.z - p.z) * q, abre); }
  let cercano = null;
  function busca() { let m = null; let md = 1.7; for (const l of lugar.lugares) { const d = Math.hypot(l.px - yo.x, l.pz - yo.z) - (l.casa !== undefined ? .6 : 0); if (d < md) { md = d; m = l; } } if (!m) { md = 1.9; for (const p of gente) { const d = Math.hypot(p.x - yo.x, p.z - yo.z); if (d < md) { md = d; m = p; } } } if (m !== cercano) { cercano = m; paneles.cerca(m ? (m instanceof Persona ? { persona: m.datos } : m) : null); } for (const a of marcas) a.material.uniforms.uK.value = a.lugar === m ? 1 : 0; }
  const usa = () => { if (!cercano || cambiando) return; if (cercano instanceof Persona) tocaPersona(cercano); else voy(cercano); };

  /* ---------- La mesa de juego ---------- */
  function sientaMesa(mesa) {
    if (!lugar || lugar.m.id !== 'club') return; const todos = [yo, ...gente]; for (const p of todos) if (p.lugarMesa !== undefined && !(mesa && mesa.sentados.some((s) => s.id === p.datos.id))) { p.lugarMesa = undefined; p.fijo = false; if (p.silla) { p.silla = null; const [x, z] = libre(lugar.m, p.x + (p.x - MESA.x) * .5, p.z + (p.z - MESA.z) * .5); p.x = x; p.z = z; } }
    if (!mesa) return; const usadas = new Set(todos.map((p) => p.lugarMesa).filter((k) => k !== undefined));
    for (const s of mesa.sentados) { const p = todos.find((q) => q.datos.id === s.id); if (!p || p.lugarMesa !== undefined) continue; const k = [3, 2, 0, 1].find((q) => !usadas.has(q)); if (k === undefined) break; usadas.add(k); p.lugarMesa = k; p.fijo = true; const S = SILLAS[k]; const dx = S.x - MESA.x; const dz = S.z - MESA.z; p.ve(S.x + dx * .62, S.z + dz * .62, () => { if (p.lugarMesa === k) { p.sienta(S); if (p !== yo) dice(p, '¡Va!'); } }); }
  }

  /* ---------- Cuadro por cuadro ---------- */
  function pinta(dt) { U.uT.value += dt; if (lugar.vive) lugar.vive(U.uT.value); camara(dt); R.render(E, cam); }
  function paso(ahora) {
    if (!vivo) return; requestAnimationFrame(paso); const seg = ahora / 1000; const ms = ahora - ultimo; ultimo = ahora; if (cambiando || !lugar || document.hidden) return; mide(ms); const dt = Math.min(.05, ms / 1000); t0 = seg; cuadro++; const q = NIVELES[calidad];
    let ix = palo.x + (teclas.has('e') ? 1 : 0) - (teclas.has('o') ? 1 : 0); let iy = palo.y + (teclas.has('n') ? 1 : 0) - (teclas.has('s') ? 1 : 0); const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } if (panel) ix = iy = 0; if (l > .1) { vuelo = null; if (yo.lugarMesa !== undefined && !panel) { ix = iy = 0; } }
    const s = Math.sin(giroCam); const c = Math.cos(giroCam); const dir = Math.hypot(ix, iy) > .05 ? [ix * c - iy * s, -ix * s - iy * c] : null; yo.avanza(dt, { dir, tope: yo.ruta.length ? 4.6 : 4, dist: 0, linea: q.linea, cuadro });
    // La cámara se acomoda sola detrás de ti, salvo que la acabes de girar o vengas hacia ella.
    if (yo.v > .6 && seg - ultimoGiro > 1.6 && !CALMA) { let d = (yo.ry + Math.PI - giroCam) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 2.5) giroCam += d * Math.min(1, dt * (yo.ruta.length ? 1.5 : .9)); }
    for (const p of gente) { vida(p, dt, gente); p.avanza(dt, { tope: 1.9, dist: Math.hypot(p.x - cam.position.x, p.z - cam.position.z), linea: q.linea, cuadro }); }
    if (cuadro % 6 === 0) busca(); pinta(dt); pintaRotulos();
  }
  let ultimo = performance.now();

  ajusta(); await yo.arma(); await alHall({ primera: true }); requestAnimationFrame((x) => { ultimo = x; paso(x); });
  return {
    alHall, alClub, voy, usa, sientaMesa, dice, palo, lugares: () => lugar.lugares, dentroDe: () => dentroDe, conPanel(si) { panel = si; if (si) suelta(); }, tactil: TACTIL,
    gesto(g, texto) { yo.hace(g); if (texto) dice(yo, texto); const c = gente.filter((p) => !p.silla && Math.hypot(p.x - yo.x, p.z - yo.z) < 4.5).slice(0, 3); c.forEach((p, k) => { p.ruta = []; p.ocupa = 4; p.mira(yo.x, yo.z); setTimeout(() => p.hace(g), 500 + k * 420); }); },
    saluda(id) { yo.hace('saluda'); const p = gente.find((q) => q.datos.id === id); if (p) { p.mira(yo.x, yo.z); setTimeout(() => { p.hace('saluda'); dice(p, ['¡Hola!', '¡Qué tal!', '¿Jugamos?'][id.length % 3]); }, 600); } },
    async construye(k) { if (!edificio) return; const c = await casaDe(k); if (lugar.m.id === 'hall') { const l = lugar.lugares.find((q) => q.casa === k); const r = rotulos.get(l.id); if (r) { pintaLugar(r.el, l); r.w = 0; } R.shadowMap.needsUpdate = true; yo.ruta = []; const n = LOTES[k]; yo.x = n.px; yo.z = n.pz; yo.ry = n.ry + Math.PI; if (yo.mas) { yo.mas.x = n.px + n.fz; yo.mas.z = n.pz + n.fx; } giroCam = n.ry; ultimoGiro = t0 + 2; if (!CALMA) { const t1 = performance.now(); const crece = () => { const q = clamp((performance.now() - t1) / 900, 0, 1); const s = 1 - Math.pow(1 - q, 3) * Math.cos(q * 9); c.H.scale.set(1, Math.max(.02, s), 1); if (q < 1) requestAnimationFrame(crece); else { c.H.scale.set(1, 1, 1); R.shadowMap.needsUpdate = true; } }; crece(); } yo.hace('festeja'); } },
    async entraPersona(d) { if (dentroDe && !gente.some((p) => p.datos.id === d.id)) { const p = await llega(d, [CLUB.entrada.x, CLUB.entrada.z], Math.PI); if (p) { p.ve(-1.4 + Math.random() * 3, 2); setTimeout(() => dice(p, '¡Gracias por aceptarme!'), 900); } } },
    saca(id) { const k = gente.findIndex((p) => p.datos.id === id); if (k >= 0) { quitaRotulo(gente[k]); gente[k].suelta(); gente.splice(k, 1); } },
    cierra() { vivo = false; if (mira) mira.disconnect(); removeEventListener('keydown', baja_); removeEventListener('keyup', sube); removeEventListener('blur', suelta); R.dispose(); }, estado: () => ({ calidad, gente: gente.length, x: yo.x, z: yo.z, ...R.info.render }),
  };
}
