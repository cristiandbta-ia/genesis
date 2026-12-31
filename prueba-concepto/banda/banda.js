// Prueba de concepto · Banda en 3D. Muestra cómo se verían la sala y la partida con los avatares en el escenario.
// Usa las reglas y la música de Banda (multi/banda) sin cambiarlas. No abre salas, no guarda partidas ni da experiencia:
// los compañeros son de ejemplo y los toca la máquina. Si entraste a tu cuenta, lee tu avatar; si no, usa uno de muestra.
import { crear, avanzar, bot, toque, soltarDe, accion, soltar, FRANJA_LINEA, ranking, INSTRUMENTOS } from '../../multi/banda/sim.js';
import { sonar } from '../../multi/banda/dibujo.js';
import { normalizar } from '../../comun/avatar.js';
import { cuenta } from '../../comun/genesis.js';
import { Camino } from './notas.js';

const $ = (x) => document.getElementById(x); const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const INSTRUMENTO = { koto: 'Guitarra', shaku: 'Flauta', taiko: 'Tambores', bajo: 'Bajo' };
const BANDA = [
  { nombre: 'Tú', avatar: { piel: 2, cara: 4, cabello: 3, cabelloColor: 5, sombrero: 0, sombreroColor: 5, cuello: 5, cuelloColor: 5, ropa: 2, ropaColor: 7, luz: 5 } },
  { nombre: 'Lupita', avatar: { piel: 3, cara: 1, cabello: 1, cabelloColor: 0, sombrero: 8, sombreroColor: 9, cuello: 6, cuelloColor: 0, ropa: 3, ropaColor: 3, luz: 3 } },
  { nombre: 'Beto', avatar: { piel: 5, cara: 9, cabello: 4, cabelloColor: 1, sombrero: 3, sombreroColor: 7, cuello: 0, cuelloColor: 3, ropa: 1, ropaColor: 5, luz: 6 } },
  { nombre: 'Nia', avatar: { piel: 6, cara: 3, cabello: 7, cabelloColor: 9, sombrero: 1, sombreroColor: 5, cuello: 1, cuelloColor: 6, ropa: 5, ropaColor: 0, luz: 2 } },
];
const yo = 0; let esc = null; const camino = new Camino($('camino')); let e = null; let sola = false; let llegaron = 0; let audio = null; let previo = 0; let resto = 0; let cola = []; let piso = 0; let nace = 0;

/* ---------- Letreros sobre cada músico ---------- */
const letreros = BANDA.map((p, j) => { const n = document.createElement('div'); n.className = 'letrero'; n.hidden = true; n.style.setProperty('--c', ['#FF8463', '#63D4AA', '#F0CF8E', '#B694F0'][j]); n.innerHTML = '<b></b><span></span><i><u></u></i>'; n.children[0].textContent = p.nombre; $('letreros').append(n); return n; });
function rotula() {
  const orden = e ? ranking(e) : null;
  letreros.forEach((n, j) => {
    const m = esc.musicos[j]; const hay = Boolean(m && m.g.visible); if (n.hidden === hay) n.hidden = !hay; if (!hay) return; const [x, y] = esc.sobre(j, j === 2 ? 1.75 : -.1); const lejos = x < -30 || x > innerWidth + 30 || y > (e && !e.fin ? nace + 70 : piso + 130); n.style.visibility = lejos ? 'hidden' : ''; if (lejos) return; const medio = n.offsetWidth / 2 + 4;
    n.style.transform = `translate(${Math.max(medio, Math.min(innerWidth - medio, x)).toFixed(1)}px,${Math.max(100, Math.min(piso - 2, y)).toFixed(1)}px) translate(-50%,${j !== 2 && e && !e.fin && innerHeight < 500 ? 0 : -100}%)`;
    const p = e && e.jug[j]; const t = p ? (p.fuera && !e.fin ? 'Fuera' : `${orden.indexOf(j) + 1}º · ${p.puntos}`) : INSTRUMENTO[INSTRUMENTOS[j]]; if (n.children[1].textContent !== t) n.children[1].textContent = t; n.classList.toggle('fuera', Boolean(p && p.fuera && !e.fin)); n.classList.toggle('doble', Boolean(p && p.doble > 0)); n.children[2].hidden = !p || e.fin; if (p) n.children[2].firstChild.style.width = `${p.energia}%`;
  });
}

/* ---------- Medidas: la banda arriba y el camino abajo ---------- */
function mide() {
  const w = innerWidth; const h = innerHeight; const dpr = Math.min(2, devicePixelRatio || 1); const barra = $('barra').offsetHeight; document.body.classList.toggle('ancha', w > h);
  const jugando = e && !e.fin; const arriba = jugando ? Math.round(barra + (h - barra) * (w > h ? .5 : .46)) : $(e ? 'final' : 'sala').getBoundingClientRect().top; piso = jugando ? h : arriba; nace = arriba; const alto = Math.max(140, arriba - barra);
  esc.mide(w, h, dpr, barra, alto); camino.mide(w, h, dpr, { arriba: arriba - 6, linea: h - Math.max(62, h * .085), ancho: Math.min(w * .86, 480) }); if (!jugando) camino.limpia();
}

/* ---------- Partida ---------- */
function ver(que) { document.body.dataset.pantalla = que; for (const x of ['sala', 'final']) $(x).hidden = x !== que; $('marcador').hidden = que !== 'juego'; $('salir').hidden = que !== 'juego'; }
function empezar(mirar) {
  sola = mirar; e = crear(1 + Math.floor(Math.random() * 2147483646), 4); cola = []; resto = 0; BANDA.forEach((_, j) => esc.musicos[j].llega && !esc.musicos[j].g.visible && esc.musicos[j].llega());
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch (_) { audio = null; }
  ver('juego'); mide();
}
function paso() {
  const acciones = BANDA.map((_, j) => (j === yo && !sola ? cola.shift() || 0 : bot(e, j))); avanzar(e, acciones);
  e.jug.forEach((p, j) => { if (p.ultimo) esc.musicos[j].suceso(p.ultimo, p.avisoC); }); if (audio) try { sonar(e, audio, yo); } catch (_) { /* sin sonido */ }
  if (e.fin) { const o = ranking(e); $('final-texto').textContent = `Quedaste ${o.indexOf(yo) + 1}º con ${e.jug[yo].puntos} puntos.`; ver('final'); mide(); esc.musicos[o[0]].p.hace('festeja', 2.5); }
}
function cuadro(ahora) {
  const dt = Math.min(.05, (ahora - previo) / 1000 || 0); previo = ahora;
  if (e && !e.fin) { resto = Math.min(6, resto + dt * 60); while (resto >= 1 && !e.fin) { resto -= 1; paso(); } }
  esc.cuadro(calma && !e ? dt * .3 : dt, e); rotula(); if (e && !e.fin) { camino.dibuja(e, yo); const m = $('marcador'); const t = `${e.jug[yo].puntos}  ×${camino.mult}${camino.racha >= 5 ? `  ${camino.racha} seguidas` : ''}`; if (m.textContent !== t) m.textContent = t; }
  requestAnimationFrame(cuadro);
}
const aLaSala = () => { e = null; ver('sala'); mide(); };

/* ---------- Toques y teclas ---------- */
const dedos = new Map(); const cv = $('camino');
cv.addEventListener('pointerdown', (ev) => { if (!e || e.fin || sola) return; ev.preventDefault(); const t = camino.toque(ev.clientX, ev.clientY); if (!t) return; const a = toque(t[0], yo, 4, t[1]); cola.push(a); dedos.set(ev.pointerId, soltarDe(a)); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (ev) => { const s = dedos.get(ev.pointerId); if (s) cola.push(s); dedos.delete(ev.pointerId); });
const TECLAS = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
addEventListener('keydown', (ev) => { const c = TECLAS[ev.code]; if (c === undefined || !e || e.fin || sola || ev.repeat || ev.ctrlKey || ev.metaKey) return; ev.preventDefault(); cola.push(accion(c + 1, FRANJA_LINEA)); });
addEventListener('keyup', (ev) => { const c = TECLAS[ev.code]; if (c !== undefined && e && !sola) cola.push(soltar(c + 1)); });

/* ---------- Sala ---------- */
function llega(j) { esc.musicos[j].llega(); esc.musicos[j].p.hace('saluda', 1.5); esc.camara.llega(j, esc.t); esc.musicos[j].notas(3); llegaron += 1; $('cuantos').textContent = `${llegaron} de 4 en la sala`; }
async function miAvatar() { if (!cuenta.actual()) return null; try { const r = await fetch('/api/progreso', { headers: await cuenta.cabeceras() }); const j = await r.json(); return (r.ok && j.avatar) || null; } catch (_) { return null; } }
async function abrir() {
  const { Escenario } = await import('./escenario.js'); esc = new Escenario($('escenario'), calma); const mio = await Promise.race([miAvatar(), new Promise((ok) => setTimeout(ok, 2500, null))]); if (mio) BANDA[0].avatar = mio;
  for (let j = 0; j < 4; j += 1) { await esc.pon(j, normalizar(BANDA[j].avatar, `ejemplo${j}`), INSTRUMENTOS[j]); await new Promise((ok) => setTimeout(ok, 0)); }
  mide(); addEventListener('resize', mide); document.fonts?.ready.then(mide); $('cargando').hidden = true; requestAnimationFrame(cuadro);
  $('empezar').disabled = $('mirar').disabled = false; const rapido = new URLSearchParams(location.search).has('llena'); for (let j = 0; j < 4; j += 1) if (rapido) llega(j); else setTimeout(() => { if (!esc.musicos[j].g.visible) llega(j); }, 300 + j * 1100);
  window.__prueba = { esc, paso, get e() { return e; } };
}
$('empezar').onclick = () => empezar(false); $('mirar').onclick = () => empezar(true); $('otra').onclick = () => empezar(sola); $('a-la-sala').onclick = $('salir').onclick = aLaSala;
ver('sala'); abrir().catch((x) => { console.error(x); $('cargando').textContent = 'Este navegador no puede abrir el 3D.'; });
