// El Perfil en 3D: tu avatar de cuerpo entero en su escena y, solo en tu propio perfil, una muestra del arma y la mascota.
// Se carga después de la página y encima del dibujo plano (comun/avatar.js): si el navegador no puede con 3D, se queda el dibujo.
// Hay dos lienzos pequeños y transparentes. El de la mascota viaja con ella, así no se despega de los menús al deslizar.
// La muestra (arma, nivel, alebrije) vive solo en este teléfono: no toca la cuenta, la economía ni la base de datos.
import { THREE, clamp } from './formas.js';
import { U } from './toon.js';
import { ARMAS } from './arma.js';
import { Vivo } from './vivo.js';
import { normalizar, COLORES } from '../avatar.js';

const calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches, espera = () => new Promise(ok => setTimeout(ok, 0));
const LLAVE = 'genesis.muestra3d', est = { a: 0, ns: [3, 3, 3], m: true }; try { const g = JSON.parse(localStorage.getItem(LLAVE) || '{}'); const vale = q => q >= 1 && q <= 5; if (vale(g.n)) est.ns[0] = g.n | 0; if (Array.isArray(g.ns)) est.ns = est.ns.map((q, i) => vale(g.ns[i]) ? g.ns[i] | 0 : q); if (ARMAS[g.a]) est.a = g.a | 0; if (g.m === false) est.m = false; } catch (e) { /* sin memoria en este navegador */ }
const nv = () => est.ns[est.a]; // el nivel del arma puesta; cada una guarda el suyo
const guarda = () => { try { localStorage.setItem(LLAVE, JSON.stringify(est)); } catch (e) { /* nada */ } };
const nodo = (tag, clase = '', html = '') => { const n = document.createElement(tag); n.className = clase; n.innerHTML = html; return n; };

/* ---------- Lienzos y cámara ---------- */
const TG = Math.tan(7 * Math.PI / 180), GI = .1;
const motor = cv => { const R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setClearColor(0, 0); return R; };
/** Lente larga: casi no deforma, así la figura embona con la página plana. El suelo queda a «pie» metros del borde de abajo */
const camara = () => new THREE.PerspectiveCamera(14, 1, .1, 80);
const encuadra = (cam, w, h, S, pie, x = 0) => { const H = h / S, D = H / 2 / TG, y = H / 2 - pie; cam.aspect = w / h; cam.position.set(x, y + Math.sin(GI) * D, Math.cos(GI) * D); cam.lookAt(x, y, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); };
const pinta = (R, e, cam, alto, dpr) => { U.uPx.value = alto / (2 * TG); U.uDp.value = dpr; R.render(e, cam); };
const mancha = (r, a) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: a } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uA; varying vec2 u; void main(){ float d=length(u); gl_FragColor=vec4(.07,.03,.13,uA*smoothstep(1.,.62,d)); }' })); m.scale.set(r[0], 1, r[1]); m.position.y = -.004; m.renderOrder = -5; return m; };
/** Un retrato fijo: se dibuja aparte y se copia a un lienzo normal */
function retrato(R, e, cam, cv) { const w = cv.width, h = cv.height, T = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), b = new Uint8Array(w * h * 4); cam.aspect = w / h; cam.updateProjectionMatrix(); R.setRenderTarget(T); R.clear(); pinta(R, e, cam, h, 1.4); R.readRenderTargetPixels(T, 0, 0, w, h, b); R.setRenderTarget(null); T.dispose(); const g = cv.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4, a = b[j + 3], k = a ? 255 / a : 0; for (let c = 0; c < 3; c++) d.data[i + c] = b[j + c] * k; d.data[i + 3] = a; } g.putImageData(d, 0, 0); }
const cerca = (x, y, alto) => { const c = camara(), D = alto / 2 / TG; c.position.set(x, y + D * .06, D); c.lookAt(x, y, 0); c.updateMatrixWorld(true); return c; };

/* ---------- Estado: una sola escena por página; si la tarjeta se vuelve a pintar, los lienzos pasan a la nueva ---------- */
let caja = null, cuarto = null, tarjeta = null, propio = false, prestado = null, anda = false, nit = 1;
let RM = null, eM, cM, mg = null, som, arma = null, cvM = null, dM = 1; // tu avatar
let RP = null, eP, cP, Ma = null, pet = null, cvP = null, dP = 1, CW = 1, CH = 1, toy = null, ficha = null, piezas = null; const PIE = .34; // la mascota de muestra
let pisos = [], mr = null, mr0 = {}, qu = '', conArma = true; // conArma: tu cuenta no trae arma, así que se ve la de muestra
const vivos = new WeakSet();
const mundo = { S: 125, suelos: () => { mide(); return pisos; }, mago: () => mr && mg ? { x: mr.px, y: mr.py, S: mr.S } : null, efecto, mimo: (l, d) => { if (!mg) return; mg.gA = l * 1.12; mg.haz('acaricia', d); efecto('chispa', mr.px - .5 * mr.S, mr.py - mr.S); } };
const visible = () => Boolean(caja && cuarto.isConnected && cuarto.getClientRects().length);

/** Dónde puede pararse: el borde de arriba de cada recuadro del Perfil y el suelo de la escena */
const SUELOS = [['cifras', '.gamer-stats'], ['repisa', '.gamer-repisa'], ['ahora', '.gamer-ahora'], ['muestra', '.muestra-3d'], ['cole', '.gamer-cole'], ['letrero', '.gamer-letrero'], ['juegos', '.gamer-juegos'], ['caja', '.gamer-caja:not(.muestra-3d)'], ['botones', '.gamer-botones'], ['amigos', '.amigos-caja>*']];
function mide() {
  const a = caja.getBoundingClientRect(), W = a.width, S = clamp(W * .285, 100, 158), mrg = .4 * S, H = innerHeight, out = []; mundo.S = S;
  const mete = (id, r, y) => { if (!r.width) return; let x0 = r.left - a.left + mrg, x1 = r.right - a.left - mrg; if (x1 < x0) x0 = x1 = (r.left + r.right) / 2 - a.left; x0 = clamp(x0, mrg, W - mrg); x1 = clamp(x1, x0, W - mrg); const pant = y + a.top; out.push({ id, x0, x1, y, vis: pant > S * .85 && pant < H - 70 }); };
  for (const [id, q] of SUELOS) caja.querySelectorAll(q).forEach((e, i) => { const r = e.getBoundingClientRect(); mete(id + (i || ''), r, r.top - a.top + 1); });
  const c = cuarto.getBoundingClientRect(), v = cuarto.querySelector('.gamer-avatar').getBoundingClientRect(), pie = 17; mr = { x: c.left - a.left, w: c.width, h: c.height, S: Math.min((c.height - pie) / 1.7, v.width / 1.2), cx: v.left - c.left + v.width * .53, vis: c.bottom > -40 && c.top < H + 40 }; mr.px = mr.x + mr.cx; mr.py = c.bottom - a.top - pie; mete('escena', propio ? { left: v.left, right: c.right, width: c.width } : c, mr.py + 5); pisos = out;
}
const LADO = 1.02, TECHO = 34; // metros a cada lado y pixeles arriba que el lienzo del avatar necesita para que nada se corte
function ajusta() {
  const dpr = devicePixelRatio || 1; dM = Math.max(1, Math.min(dpr, tactil ? 2.25 : 2) * nit); dP = Math.max(1, Math.min(dpr, 2.75) * nit);
  if (prestado) { const r = prestado.getBoundingClientRect(), w = Math.max(60, Math.round(r.width || 150)), h = Math.max(100, Math.round(r.height || 200)); RM.setPixelRatio(dM); RM.setSize(w, h, true); cvM.style.left = '0'; cvM.style.bottom = '0'; encuadra(cM, w, h, Math.min(h / 1.8, w / 1.05), .07, -.02); cM.al = h * dM; }
  else if (cM && mr.w) { const w = Math.round(2 * LADO * mr.S), h = Math.round(mr.h + TECHO); RM.setPixelRatio(dM); RM.setSize(w, h, true); cvM.style.left = `${mr.cx - w / 2}px`; cvM.style.bottom = '0'; encuadra(cM, w, h, mr.S, 17 / mr.S); cM.al = h * dM; }
  if (cP) { CW = Math.round(2.3 * mundo.S); CH = Math.round(1.72 * mundo.S); RP.setPixelRatio(dP); RP.setSize(CW, CH, true); encuadra(cP, CW, CH, mundo.S, PIE); cP.al = CH * dP; }
  mr0 = { w: mr.w, h: mr.h, S: mundo.S, c: mr.cx };
}

/* ---------- Corazones, sueño, polvo y chispas ---------- */
const estrella = (r, c) => `<svg width="${r * 2 + 2}" height="${r * 2 + 2}" viewBox="-9 -9 18 18" aria-hidden="true"><path d="M0-8Q1.4-1.4 8 0Q1.4 1.4 0 8Q-1.4 1.4-8 0Q-1.4-1.4 0-8Z" fill="${c}"/></svg>`;
const COR = '<svg width="16" height="15" viewBox="0 0 16 15" aria-hidden="true"><path d="M8 14C2 9 .8 6.5 1 4.3 1.3 1.6 5.5.4 8 3.6 10.5.4 14.7 1.6 15 4.3 15.2 6.5 14 9 8 14Z" fill="#FF6B7F" stroke="#170A2C" stroke-width="1.8"/></svg>';
function efecto(t, x, y) {
  if (calma || !caja.animate || prestado) return; for (let i = 0; i < (t === 'polvo' ? 4 : 1); i++) { const p = t === 'polvo', z = 7 + Math.random() * 6, e = nodo('span', 'efecto-3d', t === 'cor' ? COR : t === 'zz' ? 'Z' : p ? `<svg width="${z}" height="${z}" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#CDB9EE" opacity=".7"/></svg>` : estrella(8, ['#C3A4FF', '#8CF0F7', '#FFE28A'][Math.floor(Math.random() * 3)])); e.setAttribute('aria-hidden', 'true'); caja.append(e);
    const s = i % 2 ? 1 : -1, dx = p ? s * (18 + Math.random() * 22) : t === 'zz' ? 14 : (Math.random() - .5) * 26, dy = p ? -4 - Math.random() * 8 : -34 - Math.random() * 14, k = (f, q) => `translate(${x - 8 + dx * f}px,${y - 8 + dy * f}px) scale(${q})`; const f = e.animate([{ transform: k(0, .4), opacity: 0 }, { transform: k(.3, 1), opacity: 1, offset: .22 }, { transform: k(1, p ? .3 : 1.05), opacity: 0 }], { duration: p ? 420 : t === 'zz' ? 1900 : 1100, easing: 'ease-out' }); f.onfinish = f.oncancel = () => e.remove(); }
}

/* ---------- La muestra: arma y alebrije ---------- */
const suelta = g => g.traverse(o => o.geometry && o.geometry.dispose());
function ponArma() { if (arma) suelta(arma.g); arma = null; if (!propio || !conArma) { mg.arma(null); return; } arma = ARMAS[est.a][1](mg.A, nv()); mg.tam = .86 + nv() * .045; arma.g.scale.setScalar(mg.tam); mg.arma(arma); }
function retratosArma() { if (!conArma) return; const e = new THREE.Scene(), [, hace, [ax, ay, alto, rz]] = ARMAS[est.a], q = hace(mg.A, nv()); e.add(q.g); q.g.rotation.set(0, .25, rz); q.g.position.set(ax, ay, 0); retrato(RM, e, cerca(0, 0, alto), ficha.querySelector('.muestra-arma canvas')); suelta(q.g); }
/** Las tres ranuras con tu personaje en 3D: cabeza, cuerpo y accesorio, encima de su dibujo plano */
function retratosRanura() {
  const l = cuarto.querySelectorAll('.ranura-cuadro'); if (!l.length || !mg) return; const v = som.visible, ry = mg.g.rotation.y, a = arma && arma.g.visible; som.visible = false; mg.g.rotation.y = -.2; if (arma) arma.g.visible = false;
  [[0, cfg && cfg.sombrero ? 1.31 : 1.18, 1.02], [0, .5, .98], [0, .755, .42]].forEach(([x, y, alto], i) => { let cv = l[i].querySelector('canvas'); if (!cv) { cv = nodo('canvas'); cv.width = cv.height = 160; l[i].append(cv); } retrato(RM, eM, cerca(x, y, alto), cv); });
  som.visible = v; mg.g.rotation.y = ry; if (arma) arma.g.visible = a;
}
const TXT = { mirar: 'mirando alrededor', sentarse: 'sentado, tranquilo', lavarse: 'lavándose la cara', rascarse: 'rascándose la oreja', estirarse: 'estirándose', bostezar: 'bostezando', sacudirse: 'sacudiéndose', amasar: 'amasando', echarse: 'echado', dormir: 'durmiendo', revolcarse: 'panza arriba', colita: 'persiguiendo su cola', acechar: 'acechando algo', cazar: 'cazando la estrella', jugar: 'con ganas de jugar', olfatear: 'olfateando', pasear: 'paseando', carreras: 'corriendo como loco', saltar: 'buscando a dónde saltar', caricia: 'feliz con tu caricia', mimo: 'pidiéndote un mimo' };
const BOTONES = [['caricia', 'Acariciar'], ['mimo', 'Venir contigo'], ['jugar', 'Jugar'], ['lavarse', 'Lavarse'], ['acechar', 'Acechar'], ['revolcarse', 'Panza arriba'], ['colita', 'Seguir su cola'], ['estirarse', 'Estirarse'], ['carreras', 'Correr'], ['dormir', 'Dormir']];
/** Las piezas de la muestra. Van dentro de la ficha «Arma y mascota» de la tarjeta, en lugar de los huecos vacíos */
function haceFicha() {
  const pa = nodo('div', 'muestra-arma', '<div class="equipo-fic"><canvas width="168" height="168" aria-hidden="true"></canvas><div><strong>Espada Astral</strong><span class="sub"></span></div></div><p class="muestra-ejemplo"></p><button type="button" class="boton secundario chico" data-b="nivel">Ver otro nivel</button><button type="button" class="boton secundario chico" data-b="arma">Cambiar arma</button>');
  const pp = nodo('div', 'muestra-pet', '<div class="equipo-fic"><canvas width="168" height="168" aria-hidden="true"></canvas><div><strong>Alebrije</strong><span class="sub">Solo compañía</span></div></div><button type="button" class="boton secundario chico" aria-expanded="false" aria-controls="muestra-actos">Cuidar</button>');
  const pie = nodo('div', 'muestra-pie', `<div id="muestra-actos" class="muestra-actos" hidden>${BOTONES.map(([a, t]) => `<button type="button" class="boton secundario chico" data-a="${a}">${t}</button>`).join('')}<button type="button" class="boton secundario chico" data-a="-">Quitarlo</button></div><p class="sub muestra-ahora"></p><p class="sub muestra-nota"><b>Muestra.</b> Nivel, rareza y ataque son de ejemplo. Todavía no se consiguen.</p>`);
  pie.setAttribute('aria-live', 'off'); // lo que hace la mascota no se lee en voz alta a cada rato
  const [bN, bA] = pa.querySelectorAll('button'), bP = pp.querySelector('button'), actos = pie.querySelector('.muestra-actos');
  const luce = () => { guarda(); nivel(); ponArma(); retratosArma(); if (calma) fijo(); else { mg.gesto = null; mg.haz('espada'); for (let i = 0; i < nv(); i++) setTimeout(() => efecto('chispa', mr.px - (.3 + Math.random() * .3) * mr.S, mr.py - (.9 + Math.random() * .6) * mr.S), 250 + i * 130); } };
  bN.onclick = () => { est.ns[est.a] = nv() % 5 + 1; luce(); }; bA.onclick = () => { est.a = (est.a + 1) % ARMAS.length; luce(); };
  bP.onclick = () => { if (!est.m) { est.m = true; mascota(); if (pet) { entra(); if (calma) fijo(); } return; } actos.hidden = !actos.hidden; bP.setAttribute('aria-expanded', String(!actos.hidden)); if (pet) pet.reubica(); };
  actos.onclick = e => { const b = e.target.closest('button'); if (!b || !pet) return; if (b.dataset.a === '-') { est.m = false; mascota(); bP.focus(); return; } pet.haz(b.dataset.a); if (calma) fijo(); };
  return { pa, pp, pie };
}
/** Pone la muestra en la ficha de esta tarjeta (que se vuelve a crear cuando cambias tu repisa o tu arma) */
function montaFicha() {
  if (!piezas) piezas = haceFicha(); ficha = tarjeta.querySelector('.gamer-equipo'); ficha.classList.add('muestra-3d'); const pon = (parte, n) => { const h = ficha.querySelector(`[data-parte="${parte}"] .equipo-base`); if (!h || h.classList.contains('lleno')) return false; h.replaceWith(n); return true; };
  conArma = pon('arma', piezas.pa); pon('mascota', piezas.pp); ficha.append(piezas.pie);
}
function nivel() { if (!conArma) return; const [, , , [rareza, ataque]] = ARMAS[est.a]; const q = ficha.querySelector('.muestra-arma'); q.querySelector('strong').textContent = ARMAS[est.a][0]; q.querySelector('.sub').textContent = `Nivel ${nv()} de 5`; q.querySelector('.muestra-ejemplo').innerHTML = `<span>Ejemplo</span> ${rareza} · Ataque ${nv() * ataque}`; }
function mascota() { const m = est.m, q = ficha.querySelector('.muestra-pet'), b = q.querySelector('button'); if (cvP) cvP.style.display = m && pet ? 'block' : 'none'; if (!m) { toy.style.display = 'none'; ficha.querySelector('.muestra-actos').hidden = true; if (mg) mg.pet = null; } q.querySelector('canvas').style.opacity = m ? 1 : .22; q.querySelector('strong').textContent = m ? 'Alebrije' : 'Sin mascota'; q.querySelector('.sub').textContent = m ? 'Solo compañía' : 'Lugar vacío'; b.textContent = m ? 'Cuidar' : 'Traerlo'; b.setAttribute('aria-expanded', 'false'); if (m) ficha.querySelector('.muestra-actos').hidden = true; ficha.querySelector('.muestra-ahora').textContent = m ? '' : 'Tu perfil también se ve bien sin mascota.'; guarda(); qu = ''; }
function entra() { const l = mundo.suelos(), i = Math.max(0, l.findIndex(p => p.id === 'escena')); pet.pon(i, l[i].x1); pet.haz(calma ? 'sentarse' : 'mirar'); Ma.ya(); }
async function traeMascota() {
  const [{ Alebrije }, { vida }] = await Promise.all([import('./alebrije.js'), import('./vida.js')]); cvP = nodo('canvas', 'mascota-3d'); cvP.setAttribute('aria-hidden', 'true'); caja.append(cvP); RP = motor(cvP); cvP.addEventListener('webglcontextlost', e => e.preventDefault()); cvP.addEventListener('webglcontextrestored', ajusta);
  eP = new THREE.Scene(); cP = camara(); Ma = new Alebrije({}); eP.add(Ma.g); Ma.som = mancha([.3, .2], .5); eP.add(Ma.som); await Ma.lista; mide(); ajusta(); pet = vida(Ma, mundo);
  Ma.som.visible = false; Ma.postura('pie'); Ma.ryA = .6; Ma.ya(); for (let i = 0; i < 30; i++) Ma.avanza(1 / 60); retrato(RP, eP, cerca(-.02, .36, .86), ficha.querySelector('.muestra-pet canvas')); mascota(); entra();
}

/* ---------- Tocar: tu avatar gira y saluda; la mascota se acaricia; un espacio libre lanza una estrella ---------- */
let arr = null, movio = 0, toques = 0;
function escucha(c) {
  if (vivos.has(c)) return; vivos.add(c); c.addEventListener('pointerdown', () => { movio = 0; }, true);
  // Si la mascota está encima de un botón o un enlace, el toque es para ella. Con teclado (detail 0) el botón siempre responde, y los de su propia ficha también.
  c.addEventListener('click', e => { if (calma || !pet || !est.m || !propio || prestado || c !== caja || !e.detail) return; const b = e.target.closest('button,a'); if (!b || b.closest('.muestra-3d,.gamer-ranuras') || !visible()) return; const a = caja.getBoundingClientRect(), x = e.clientX - a.left, y = e.clientY - a.top, s = pet.s, S = mundo.S; if (Math.abs(x - s.x) < .3 * S && y < s.y + 4 && y > s.y - .7 * S) { e.stopPropagation(); e.preventDefault(); pet.haz('caricia'); } }, true);
  c.addEventListener('click', e => {
    if (calma || !mg || c !== caja || e.target.closest('button,a,input,textarea,select,label')) return; if (movio > 8) { movio = 0; return; } mide(); const a = caja.getBoundingClientRect(), x = e.clientX - a.left, y = e.clientY - a.top, S = mundo.S, hay = pet && est.m && propio;
    if (hay && Math.abs(x - pet.s.x) < .42 * S && y < pet.s.y + 8 && y > pet.s.y - .85 * S) { pet.haz('caricia'); return; }
    if (Math.abs(x - mr.px) < .45 * mr.S && y > mr.py - 1.7 * mr.S && y < mr.py) { mg.gesto = null; const L = arma ? ['saluda', 'tajo', 'magia', 'festeja'] : ['saluda', 'festeja', 'magia']; mg.haz(L[toques++ % L.length]); return; } if (!hay) return;
    const p = pisos.filter(q => q.y >= y - 6 && x > q.x0 - 50 && x < q.x1 + 50).sort((q, z) => q.y - z.y)[0] || pisos.slice().sort((q, z) => Math.abs(q.y - y) - Math.abs(z.y - y))[0]; if (p) pet.estrella(x, p, y);
  });
}
addEventListener('pointermove', e => { if (!arr || e.pointerId !== arr.id || !mg || calma) return; const d = e.clientX - arr.x; movio += Math.abs(d); if (movio > 6) mg.gira(d * .012); arr.x = e.clientX; }); for (const q of ['pointerup', 'pointercancel']) addEventListener(q, () => { arr = null; });

/* ---------- Un cuadro ---------- */
const dibujaYo = () => pinta(RM, eM, cM, cM.al, dM);
function dibujaPet() { const s = pet.s, l = clamp(Math.abs(Math.sin(Ma.ry)), .3, 1); Ma.som.visible = !s.aire; Ma.som.scale.set(.17 + .15 * l, 1, .3 - .12 * l); pinta(RP, eP, cP, cP.al, dP); cvP.style.transform = `translate(${(s.x - CW / 2).toFixed(2)}px,${(s.y - CH + PIE * mundo.S).toFixed(2)}px)`; const o = pet.obj; toy.style.display = o ? 'block' : 'none'; if (o) toy.style.transform = `translate(${o.x - 14}px,${o.y - 14}px) rotate(${(o.pillada ? Math.sin(s.t * 9) * 25 : o.y * 2) | 0}deg)`; }
function miran() { if (!pet || !est.m || !propio || prestado) { mg.pet = null; return; } const s = pet.s, dx = (s.x - mr.px) / mr.S, dy = (s.y - .4 * mundo.S - (mr.py - 1.12 * mr.S)) / mr.S; mg.pet = Math.abs(dx) < 2.4 && Math.abs(dy) < 1.9 ? [Math.atan2(dx, .8), clamp(dy * .22, -.3, .28)] : null; }
let ant = 0, aj = 9, fuera = 0, par = 0, medio = false;
function cuadro(t) {
  requestAnimationFrame(cuadro); const dt = Math.min(.05, (t - ant) / 1000 || 0); ant = t; aj += dt; const rev = aj > .5; if (rev) { aj = 0; anda = visible(); if (anda) { mide(); if (Math.abs(mr.w - mr0.w) > 2 || Math.abs(mr.h - mr0.h) > 2 || Math.abs(mr.cx - mr0.c) > 2 || Math.abs(mundo.S - mr0.S) > .5) ajusta(); } }
  if (!anda) { n0 = 0; t0 = t; return; } par++; U.uT.value = t / 1000 % 900;
  if (pet && est.m && propio && !prestado) {
    if (rev) { const p = pisos.find(q => q.id === pet.suelo.id); if (p) { Object.assign(pet.suelo, p); if (!pet.s.aire) pet.s.y = p.y; } else pet.reubica(); fuera = pet.suelo.vis ? 0 : fuera + .5; if (fuera > 2.5 && !pet.s.aire && pet.s.que !== 'saltar') { fuera = 0; pet.haz('saltar'); } }
    pet.paso(dt); dibujaPet(); if (pet.s.que !== qu) { qu = pet.s.que; ficha.querySelector('.muestra-ahora').textContent = TXT[qu] ? `Ahora está ${TXT[qu]}.` : ''; }
  }
  if (prestado || mr.vis) { miran(); mg.cuadro(dt); if (mg.gesto === 'magia' && Math.random() < dt * 9) efecto('chispa', mr.px + (.42 + Math.random() * .16) * mr.S, mr.py - (.85 + Math.random() * .2) * mr.S); if (!medio || par % 2) dibujaYo(); }
  fluidez(t);
}
/** Cuenta los cuadros por segundo. Si van lentos baja la nitidez; si bajarla no ayuda, la regresa */
let n0 = 0, t0 = 0, fps = 0, seg = 0, prueba = null, quieta = false;
function fluidez(t) { n0++; if (t - t0 < 1000) return; const f = n0 * 1000 / (t - t0), salto = t - t0 > 1800; n0 = 0; t0 = t; if (salto) return; fps = fps ? fps * .5 + f * .5 : f; if (++seg % 3) return; if (prueba && fps < prueba.f * 1.1) { nit = prueba.n; prueba = null; quieta = true; ajusta(); } else if (fps < 48 && !quieta && nit > .5) { prueba = { n: nit, f: fps }; nit = Math.max(.5, nit * .8); ajusta(); } else if (fps < 40 && nit <= .5) medio = true; else prueba = null; }
function fijo() { if (!visible()) return; mide(); ajusta(); U.uT.value = 1; miran(); for (let i = 0; i < 40; i++) mg.cuadro(1 / 60); dibujaYo(); if (pet && est.m && propio) { for (let i = 0; i < 60; i++) pet.paso(1 / 60); dibujaPet(); ficha.querySelector('.muestra-ahora').textContent = ''; } }

/* ---------- Lo que usa la tarjeta (comun/perfil-gamer.js) ---------- */
let vistiendo = null, cfg = null, cola = null, ojo = null;
const brillo = c => { for (const n of [cuarto, prestado]) if (n) n.style.setProperty('--brillo', COLORES[c.luz]); };
/** Cambia las piezas; si llegan varias seguidas, solo arma la última */
function viste(c, id) { cfg = normalizar(c, id); brillo(cfg); if (vistiendo) return vistiendo; return (vistiendo = (async () => { do { const v = cfg; await espera(); mg.viste(v); await mg.lista; if (v === cfg) break; } while (true); vistiendo = null; if (propio) retratosRanura(); if (calma) fijo(); else if (prestado) mg.haz('saluda'); })()); }
export async function montar(lugar, { avatar, id, propio: mio = false }) {
  const c = lugar.querySelector('.gamer-cuarto'), hogar = lugar.closest('#perfil-gamer,#jugador'); if (!c || !hogar) return null; if (cola) await cola; let listo; cola = new Promise(ok => { listo = ok; });
  try {
    caja = hogar; cuarto = c; tarjeta = lugar.closest('.gamer'); propio = mio; caja.classList.add('hogar-3d'); escucha(caja); const nuevo = !RM;
    if (nuevo) { cvM = nodo('canvas', 'avatar-3d'); cvM.setAttribute('aria-hidden', 'true'); try { RM = motor(cvM); } catch (e) { RM = null; throw e; } cvM.addEventListener('pointerdown', e => { arr = { x: e.clientX, id: e.pointerId }; }); cvM.addEventListener('webglcontextlost', e => { e.preventDefault(); cuarto.classList.remove('con-3d'); }); cvM.addEventListener('webglcontextrestored', () => { ajusta(); cuarto.classList.add('con-3d'); }); eM = new THREE.Scene(); cM = camara(); mg = new Vivo(normalizar(avatar, id), {}); eM.add(mg.g); som = mancha([.42, .3], .6); eM.add(som); await mg.lista; } else await viste(avatar, id);
    cuarto.append(cvM); cuarto.classList.add('con-3d'); cfg = normalizar(avatar, id); brillo(cfg); if (propio) { ficha = tarjeta.querySelector('.gamer-equipo'); conArma = !ficha.querySelector('[data-parte="arma"] .equipo-base.lleno'); } ponArma(); mide(); ajusta(); for (let i = 0; i < 50; i++) mg.cuadro(1 / 60); dibujaYo(); await espera();
    if (propio) {
      if (!toy) { toy = nodo('span', 'estrella-3d', '<svg viewBox="-13 -13 26 26" aria-hidden="true"><path d="M0-10 3-3.5 10-3 4.8 2 6.3 9.5 0 5.5-6.3 9.5-4.8 2-10-3-3-3.5Z" fill="#FFD84A" stroke="#2A1036" stroke-width="2.6" stroke-linejoin="round"/></svg>'); toy.setAttribute('aria-hidden', 'true'); toy.style.display = 'none'; }
      montaFicha(); retratosRanura(); caja.append(toy);
      nivel(); retratosArma(); mascota(); if (cvP) { caja.append(cvP); mide(); ajusta(); pet.reubica(); mascota(); } else await traeMascota().catch(() => { est.m = false; mascota(); });
    }
    if (ojo) ojo.disconnect(); ojo = new ResizeObserver(() => { if (!visible()) return; mide(); if (pet) pet.reubica(); if (calma) fijo(); }); ojo.observe(caja);
    if (calma) fijo(); else if (nuevo) requestAnimationFrame(t => { ant = t0 = t; aj = 9; cuadro(t); });
    return api;
  } catch (e) { c.classList.remove('con-3d'); if (cvM) cvM.remove(); throw e; } finally { cola = null; listo(); }
}
const api = {
  viste,
  /** Mientras cambias tu avatar, la figura se muda a la vista del editor */
  presta(vista) { prestado = nodo('div', 'avatar-prestado'); vista.append(prestado); prestado.append(cvM); if (cvP) cvP.style.visibility = 'hidden'; ajusta(); if (calma) dibujaYo(); },
  devuelve() { if (!prestado) return; prestado = null; cuarto.append(cvM); if (cvP) cvP.style.visibility = ''; mide(); ajusta(); if (calma) fijo(); },
};
export const _ = { mundo, get pet() { return pet; }, get mg() { return mg; }, get Ma() { return Ma; }, get pisos() { return pisos; }, get nit() { return nit; }, est };
