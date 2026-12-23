// Prueba de mecánica: estado, vistas de cada objeto, interfaz, toque y bucle.
import * as L from './logica.js';
import * as R from './ranuras.js';
import { calabazaSVG, descripcionCalabaza } from './calabaza-svg.js';
import { THREE, rnd, lerp, clamp, renderer, scene, cam, view, resize, placeCam, setQuality, MAKERS, getCropGeo, makeHen, makeCow, makeFarmer, makeSheep, makeVillager, makeBarrow, beeGeo, fishGeo, makeFestival, makeCalStage, makePlaza, setFruits, signTex, arrow, ship, shipCargo, PIER_X, pier, setPier, rowboat, cars, truck, orderCar, truckLoad, WORLD, beam, boardMesh, foamMesh, uTime, applyDay, day, removeHalos, G } from './mundo.js';

const $ = id => document.getElementById(id);
const hot = window.claude?.hot;
// En Genesis el juego se llama Querencia, guarda aparte y da experiencia por el tiempo que juegas
const EN_GENESIS = location.pathname.startsWith('/multi/querencia');
// Con cuenta de Genesis, la granja y Mis granjas se guardan en la cuenta (iguales en cualquier dispositivo); sin cuenta, en el teléfono.
const NUBE = EN_GENESIS ? await import('/comun/nube.js').then(n => n.abrirNube('querencia', 'genesis.querencia', { textoConflicto: 'Tu granja se guardó después desde otro dispositivo. Para no perder nada, carga la más reciente.' })).catch(() => null) : null;
const SAVE = NUBE ? NUBE.base : EN_GENESIS ? 'genesis.querencia' : 'granjaA_mecanica_v2'; // partida nueva desde la v3.1 (la anterior sigue guardada en granjaA_mecanica_v1)
let actSeg = 0, ultimoToque = -1e9;
addEventListener('pointerdown', () => { ultimoToque = performance.now(); }, true);
async function reportarXP() { // cada 5 min de juego activo (tocaste en el último minuto) se suma a tu experiencia de Genesis
  const seg = Math.round(actSeg); if (!EN_GENESIS || seg < 30) return; actSeg = 0;
  try { const pc = await import('/comun/progreso-cliente.js'); const r = await pc.enLinea({ juego: 'querencia', personas: 1, segundos: seg }); if (r && r.xp > 0) toast(`+${r.xp} XP en Genesis`); } catch (e) { }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) reportarXP(); });

/* ============ Partida: cargar o empezar ============ */
let S, dayT = .12;
// Donde se guarda: el teléfono, o la memoria si el navegador no deja (así el juego no se detiene)
const ST = NUBE ? NUBE.st : (() => { try { const k = '__q'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch (e) { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; } })();
function aplicar(d) { // pone una partida leída. Desde la versión 5 la granja no avanza mientras está cerrada: te espera
  S = d.S; dayT = d.dayT; awayMsg = Math.max(0, (Date.now() - (d.at || Date.now())) / 1000);
}
function load() {
  if (NUBE?.invitado) try { if (R.adoptar(ST, SAVE, NUBE.invitado, L.leerPartida)) NUBE.marcarAdoptado(); } catch (e) { } // lo jugado sin cuenta en este teléfono pasa a la cuenta una vez
  R.limpiar(ST, SAVE); // granjas que pasaron 30 días sin jugarse
  let texto = null;
  if (hot?.data?.S) texto = JSON.stringify(hot.data);
  else texto = ST.getItem(SAVE);
  const d = L.leerPartida(texto); // acepta todas las versiones guardadas (antes solo leía la 1 y la 2, y la partida actual es la 4)
  if (!d && texto && !ST.getItem(SAVE + '.respaldo')) ST.setItem(SAVE + '.respaldo', texto); // nunca pisar una partida que no se pudo leer sin guardar copia
  if (d) aplicar(d); else S = L.newGame(0);
}
let awayMsg = 0;
load();
function save() { const d = { S, dayT, at: Date.now() }; try { ST.setItem(SAVE, JSON.stringify(d)); } catch (e) { } if (S.granja) R.guardar(ST, SAVE, d); } // con nombre, también en su espacio de Mis granjas
hot?.snapshot(() => ({ S, dayT, at: Date.now() }));
setInterval(save, 4000);
addEventListener('visibilitychange', () => { if (document.hidden) { save(); NUBE?.empujar(true); } });
addEventListener('pagehide', () => { save(); NUBE?.empujar(true); reportarXP(); }); // salir con «Volver a Genesis», atrás del navegador o cerrar la pestaña
addEventListener('click', e => { if (e.target.closest?.('a[href]')) save(); }, true);

const doneK = d => typeof d === 'string' ? d : d.k; // una tanda lista: su producto
const packTxt = (k, q) => L.packOf(k) > 1 && q >= L.packOf(k) ? ` (${Math.floor(q / L.packOf(k))} paq.${q % L.packOf(k) ? ` + ${q % L.packOf(k)}` : ''})` : '';
const money = v => Number.isInteger(v) ? v : v.toFixed(2).replace(/0$/, '');
/* ============ Íconos ============ */
const SVG = {
  trigo: '<path d="M16 30V10" stroke="#b98a2a" stroke-width="2"/><g fill="#f2c14e"><ellipse cx="12" cy="10" rx="3" ry="5" transform="rotate(-25 12 10)"/><ellipse cx="20" cy="10" rx="3" ry="5" transform="rotate(25 20 10)"/><ellipse cx="12" cy="18" rx="3" ry="5" transform="rotate(-25 12 18)"/><ellipse cx="20" cy="18" rx="3" ry="5" transform="rotate(25 20 18)"/><ellipse cx="16" cy="5" rx="2.6" ry="4.5"/></g>',
  zanahoria: '<path d="M10 12 L22 12 L16 31Z" fill="#f08a2c"/><path d="M13 12 L11 3 M16 12 V2 M19 12 L22 3" stroke="#4fa33a" stroke-width="3" stroke-linecap="round"/>',
  col: '<circle cx="16" cy="17" r="12" fill="#8fd16a"/><path d="M16 6c-4 5-4 17 0 22M8 11c5 2 9 8 8 17M24 11c-5 2-9 8-8 17" stroke="#5aa83f" stroke-width="2" fill="none"/>',
  girasol: '<g fill="#ffd23f">' + Array.from({ length: 10 }, (_, k) => `<ellipse cx="16" cy="6" rx="3" ry="6" transform="rotate(${k * 36} 16 16)"/>`).join('') + '</g><circle cx="16" cy="16" r="6" fill="#6b3e1e"/>',
  calabaza: '<ellipse cx="11" cy="19" rx="7" ry="9" fill="#f28c28"/><ellipse cx="21" cy="19" rx="7" ry="9" fill="#f28c28"/><ellipse cx="16" cy="19" rx="6" ry="10" fill="#f7a046"/><path d="M16 9 q1-5 4-6" stroke="#5f8a2a" stroke-width="3" fill="none" stroke-linecap="round"/>',
  huevo: '<ellipse cx="16" cy="17" rx="10" ry="13" fill="#fff4dc" stroke="#e0cfa8" stroke-width="1.5"/>',
  harina: '<path d="M7 11 Q7 6 16 6 Q25 6 25 11 L27 28 H5Z" fill="#f3ead8" stroke="#cdbb98" stroke-width="1.5"/><path d="M11 6 L16 2 L21 6" stroke="#b98a2a" stroke-width="2" fill="none"/><circle cx="16" cy="18" r="4" fill="#f2c14e"/>',
  pan: '<path d="M4 22 Q4 9 16 9 Q28 9 28 22 Z" fill="#d99a4e"/><path d="M10 13l3 4M15 12l3 4M20 13l3 4" stroke="#f3d29a" stroke-width="2" stroke-linecap="round"/>',
  pastel: '<rect x="5" y="14" width="22" height="13" rx="3" fill="#ff9fb8"/><path d="M5 18 q5 3 11 0 q6-3 11 0" stroke="#fff" stroke-width="3" fill="none"/><rect x="15" y="6" width="2.5" height="8" fill="#7fb8ff"/><circle cx="16.2" cy="5" r="2" fill="#ffd23f"/>',
  pay: '<ellipse cx="16" cy="20" rx="13" ry="8" fill="#c97a3a"/><ellipse cx="16" cy="18" rx="11" ry="6" fill="#e9873a"/><path d="M8 18h16M11 15l10 6M21 15l-10 6" stroke="#f3c98a" stroke-width="1.6"/>',
  maiz: '<path d="M9 30 Q8 18 14 8 M23 30 Q24 18 18 8" stroke="#5aa83f" stroke-width="3" fill="none"/><ellipse cx="16" cy="15" rx="5.5" ry="11" fill="#f5d547"/><path d="M13 8v15M16 5v20M19 8v15" stroke="#e0b52e" stroke-width="1.3"/>',
  fresa: '<path d="M6 12 Q16 6 26 12 Q24 27 16 30 Q8 27 6 12Z" fill="#e8384f"/><path d="M9 10 L13 5 L16 9 L19 5 L23 10" fill="#4fa33a"/><g fill="#ffe08a"><circle cx="12" cy="16" r="1"/><circle cx="18" cy="15" r="1"/><circle cx="15" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><circle cx="11" cy="22" r="1"/></g>',
  leche: '<path d="M10 9 L13 4 H19 L22 9 V28 H10Z" fill="#fbfbf8" stroke="#c9d3dc" stroke-width="1.5"/><rect x="10" y="13" width="12" height="8" fill="#7fb8ff"/><path d="M13 4h6" stroke="#4f86c6" stroke-width="3"/>',
  mantequilla: '<path d="M4 20 L12 12 H28 V22 L20 28 H4Z" fill="#ffe48a" stroke="#e6c25a" stroke-width="1.5"/><path d="M4 20 H20 V28 M20 20 L28 12" stroke="#e6c25a" stroke-width="1.5" fill="none"/>',
  queso: '<path d="M3 24 L27 10 L29 24Z" fill="#ffc94a"/><path d="M3 24 H29 V28 H3Z" fill="#f2b02e"/><circle cx="20" cy="20" r="2" fill="#e6a92a"/><circle cx="13" cy="22" r="1.5" fill="#e6a92a"/><circle cx="24" cy="15" r="1.4" fill="#e6a92a"/>',
  tarta: '<path d="M4 18 H28 V27 H4Z" fill="#f3d29a"/><path d="M4 18 Q16 10 28 18" fill="#ff6f8e"/><g fill="#e8384f"><circle cx="10" cy="15" r="2.4"/><circle cx="16" cy="13" r="2.4"/><circle cx="22" cy="15" r="2.4"/></g><path d="M4 22 H28" stroke="#d99a4e" stroke-width="1.5"/>',
};
// Íconos que se arman por forma: frascos, jugos y pasteles de color
const jar = (c, lid = '#c9a24a') => `<rect x="8" y="10" width="16" height="19" rx="4" fill="${c}"/><rect x="10" y="14" width="12" height="6" rx="1.5" fill="#fff8ec" opacity=".85"/><rect x="7" y="5" width="18" height="6" rx="2" fill="${lid}"/>`;
const juice = c => `<path d="M9 6 H23 L21 29 H11Z" fill="#e8f4fa" stroke="#b8cfdb" stroke-width="1.2"/><path d="M10.5 12 H21.5 L20 28 H12Z" fill="${c}"/><path d="M19 3 L17 14" stroke="#e8483b" stroke-width="2"/>`;
const cake = (c, top) => `<path d="M4 17 H28 V27 H4Z" fill="${c}"/><path d="M4 17 Q16 9 28 17" fill="${top}"/><path d="M4 21 H28" stroke="#fff4e0" stroke-width="1.6"/>`;
Object.assign(SVG, {
  cana: '<g stroke-linecap="round"><path d="M10 30V4M16 30V2M22 30V5" stroke="#8fbd45" stroke-width="4"/><path d="M8 12h4M14 9h4M20 15h4M8 22h4M14 20h4M20 24h4" stroke="#5f8a2a" stroke-width="1.6"/></g><path d="M16 6 Q24 2 28 6" stroke="#4fa33a" stroke-width="2.5" fill="none"/>',
  espinaca: '<path d="M16 30 Q4 20 8 8 Q16 4 18 14 Q20 4 26 8 Q30 20 16 30Z" fill="#3f9b3a"/><path d="M16 30 V12 M16 20 L10 14 M16 22 L22 15" stroke="#7fd36b" stroke-width="1.5" fill="none"/>',
  flor: '<g fill="#ff7aa8"><circle cx="16" cy="9" r="5"/><circle cx="23" cy="14" r="5"/><circle cx="20" cy="22" r="5"/><circle cx="12" cy="22" r="5"/><circle cx="9" cy="14" r="5"/></g><circle cx="16" cy="16" r="4" fill="#ffd23f"/>',
  azucar: '<path d="M5 13 L16 7 L27 13 L16 19Z" fill="#ffffff" stroke="#cfd8e0" stroke-width="1.2"/><path d="M5 13 V24 L16 30 V19Z" fill="#eef2f6" stroke="#cfd8e0" stroke-width="1.2"/><path d="M27 13 V24 L16 30 V19Z" fill="#dfe6ec" stroke="#cfd8e0" stroke-width="1.2"/>',
  miel: jar('#f2a71b', '#8a5c30'), pescado: '<ellipse cx="14" cy="16" rx="10" ry="6" fill="#9fb6c8"/><path d="M23 16 L30 9 V23Z" fill="#7f97aa"/><circle cx="9" cy="14.5" r="1.6" fill="#223"/><path d="M12 12 q3 4 0 8" stroke="#e8f0f6" stroke-width="1.4" fill="none"/>',
  lana: '<g fill="#f7f3ea" stroke="#d8cfbf" stroke-width="1"><circle cx="11" cy="14" r="6"/><circle cx="20" cy="12" r="6"/><circle cx="16" cy="21" r="7"/></g><path d="M8 26 Q16 30 26 24" stroke="#c9a27a" stroke-width="2" fill="none"/>',
  manzana: '<circle cx="12" cy="18" r="9" fill="#d9473f"/><circle cx="20" cy="18" r="9" fill="#e8483b"/><path d="M16 9 q0-5 3-6" stroke="#5a3b22" stroke-width="2" fill="none"/><path d="M17 7 q6-3 8 1 q-5 2-8-1Z" fill="#4fa33a"/>',
  naranja: '<circle cx="16" cy="18" r="11" fill="#f5961f"/><circle cx="12" cy="14" r="2" fill="#ffc06a"/><path d="M16 7 q4-4 8-2 q-3 4-8 2Z" fill="#4fa33a"/>',
  uva: '<g fill="#8e44ad"><circle cx="11" cy="12" r="4"/><circle cx="19" cy="12" r="4"/><circle cx="15" cy="17" r="4"/><circle cx="23" cy="17" r="3.6"/><circle cx="11" cy="20" r="3.8"/><circle cx="19" cy="22" r="3.8"/><circle cx="15" cy="26" r="3.6"/></g><path d="M15 8 V3 M15 5 q5-3 9 0" stroke="#4fa33a" stroke-width="2" fill="none"/>',
  canela: '<g transform="rotate(-25 16 16)"><rect x="5" y="11" width="22" height="5" rx="2.5" fill="#a0522d"/><rect x="5" y="17" width="22" height="5" rx="2.5" fill="#8b4513"/></g>',
  vainilla: '<path d="M6 26 Q16 4 27 6" stroke="#5a3b22" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M9 26 Q18 8 27 9" stroke="#3a2618" stroke-width="2" fill="none"/><circle cx="24" cy="24" r="5" fill="#fff4dc"/><circle cx="24" cy="24" r="2" fill="#f2c14e"/>',
  ensalada: '<path d="M4 16 H28 Q26 28 16 28 Q6 28 4 16Z" fill="#f6efe2" stroke="#d8cfbf"/><circle cx="11" cy="14" r="4" fill="#3f9b3a"/><circle cx="17" cy="12" r="4.5" fill="#7fd36b"/><circle cx="22" cy="14" r="3.5" fill="#3f9b3a"/><circle cx="14" cy="15" r="2" fill="#f08a2c"/><circle cx="20" cy="16" r="2" fill="#e8384f"/>',
  pastel_zanahoria: cake('#e89a4e', '#fff4e0') + '<path d="M14 10 L18 10 L16 15Z" fill="#f08a2c"/>',
  pastel_maiz: cake('#f5d547', '#fff0b0'),
  mermelada_manzana: jar('#d9473f'), mermelada_fresa: jar('#e8384f', '#ff9fb8'), dulce_leche: jar('#b8763a', '#f3d29a'),
  jugo_naranja: juice('#f5961f'), jugo_uva: juice('#8e44ad'),
  pan_mantequilla: '<path d="M4 22 Q4 9 16 9 Q28 9 28 22 Z" fill="#d99a4e"/><rect x="10" y="11" width="12" height="6" rx="2" fill="#ffe48a"/>',
  flan: '<path d="M8 26 L11 12 H21 L24 26Z" fill="#f2c46a"/><path d="M11 12 H21 L20 16 H12Z" fill="#a0522d"/><ellipse cx="16" cy="27" rx="11" ry="2.5" fill="#e8dcc4"/>',
  lavanda: '<g fill="#9b7fd1">' + [8, 13, 18, 23].map((x, k) => `<path d="M${x} 29 V${12 - (k % 2) * 3}" stroke="#6f9a5a" stroke-width="1.6"/><ellipse cx="${x}" cy="${9 - (k % 2) * 3}" rx="2.6" ry="5"/>`).join('') + '</g>',
  furor: '<path d="M16 3 C18 9 25 11 25 19 A9 9 0 0 1 7 19 C7 14 10 12 11 8 C13 11 13 13 15 13 C16 10 15 7 16 3Z" fill="#ff7a3d"/><path d="M16 14 C17 17 21 18 21 22 A5 5 0 0 1 11 22 C11 19 14 18 16 14Z" fill="#ffd23f"/>',
  harina_maiz: '<path d="M7 11 Q7 6 16 6 Q25 6 25 11 L27 28 H5Z" fill="#f5d98a" stroke="#d1a94a" stroke-width="1.5"/><path d="M11 6 L16 2 L21 6" stroke="#b98a2a" stroke-width="2" fill="none"/><ellipse cx="16" cy="19" rx="3.5" ry="6" fill="#f5d547"/><path d="M14.5 15v8M17.5 15v8" stroke="#e0b52e" stroke-width="1"/>',
  tortillas: '<ellipse cx="16" cy="22" rx="13" ry="5" fill="#e8c46a"/><ellipse cx="16" cy="18" rx="13" ry="5" fill="#f0d27a"/><ellipse cx="16" cy="14" rx="13" ry="5" fill="#f6dc8e"/><circle cx="11" cy="14" r="1" fill="#c9a24a"/><circle cx="19" cy="13" r="1.2" fill="#c9a24a"/>',
  galletas: '<circle cx="12" cy="14" r="8" fill="#d99a4e"/><circle cx="21" cy="20" r="8" fill="#c98a3e"/><circle cx="10" cy="12" r="1.4" fill="#5a3b22"/><circle cx="14" cy="16" r="1.2" fill="#5a3b22"/><circle cx="20" cy="18" r="1.4" fill="#5a3b22"/><circle cx="23" cy="22" r="1.2" fill="#5a3b22"/>',
  palomitas: '<path d="M7 14 H25 L22 29 H10Z" fill="#e8384f"/><path d="M10 14 L11.5 29 M16 14 V29 M22 14 L20.5 29" stroke="#fff" stroke-width="2"/><g fill="#fff1c2"><circle cx="10" cy="12" r="3.5"/><circle cx="15" cy="9" r="4"/><circle cx="20" cy="11" r="3.5"/><circle cx="24" cy="13" r="3"/><circle cx="13" cy="13" r="3"/></g>',
  nuevo: '<path d="M16 3 L19 13 L29 16 L19 19 L16 29 L13 19 L3 16 L13 13Z" fill="#ffc83d" stroke="#e0a21f" stroke-width="1.2"/>',
  casa_ic: '<path d="M4 15 L16 5 L28 15 V28 H4Z" fill="#f2e3c6"/><path d="M2 16 L16 4 L30 16" stroke="#c95a4c" stroke-width="3.5" fill="none" stroke-linejoin="round"/><rect x="13" y="19" width="6" height="9" fill="#8a5c30"/>',
  medalla: '<path d="M10 3 L16 12 L22 3" stroke="#c0392b" stroke-width="4" fill="none"/><circle cx="16" cy="20" r="9" fill="#f2c14e" stroke="#c9952b" stroke-width="2"/>',
  pay_manzana: '<ellipse cx="16" cy="20" rx="13" ry="8" fill="#c97a3a"/><ellipse cx="16" cy="18" rx="11" ry="6" fill="#d98a4a"/><path d="M8 18h16M11 15l10 6M21 15l-10 6" stroke="#f3c98a" stroke-width="1.6"/><circle cx="16" cy="18" r="2" fill="#d9473f"/>',
});
const SHIP_SVG = '<svg viewBox="0 0 32 32"><path d="M3 19 H29 L25 27 H7Z" fill="#2f4a6e"/><path d="M3 19 H29 L28 21 H4Z" fill="#c0392b"/><rect x="8" y="12" width="6" height="7" fill="#e67e22"/><rect x="15" y="13" width="6" height="6" fill="#16a085"/><rect x="21" y="9" width="5" height="10" fill="#f6f3ec"/><rect x="22" y="5" width="2.5" height="4" fill="#c0392b"/></svg>';
const icon = (k, small) => `<span class="ic${small ? ' s' : ''}"><svg viewBox="0 0 32 32">${SVG[k] || ''}</svg></span>`;
const BICON = { concurso: 'calabaza', casita: 'casa_ic', estatua: 'nuevo', fuente: 'nuevo', espantapajaros: 'nuevo', gallinero: 'huevo', molino: 'harina', panaderia: 'pan', granero2: 'trigo', granero3: 'trigo', granero4: 'trigo', granero5: 'trigo', barco: 'pastel', establo: 'leche', queseria: 'queso', casita: 'espinaca', carretilla: 'cana', colmena: 'miel', cocina: 'ensalada', manzano: 'manzana', naranjo: 'naranja', vid: 'uva', estanque: 'pescado', tienda: 'mermelada_fresa', corral: 'lana' };
const nameOf = k => L.ITEMS[k]?.name || L.TYPES[k]?.name || L.UNLOCK_NAMES[k] || k;
const lower = k => nameOf(k).toLowerCase();

/* ============ Sonido sintetizado ============ */
const A = { ctx: null, on: true };
function audioStart() {
  if (A.ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = A.ctx = new AC(), comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  const master = A.master = ctx.createGain(); master.gain.value = .8; master.connect(comp);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
  A.noise = nb;
  const loop = (rate, type, f, q, vol, lf, ld) => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; s.playbackRate.value = rate; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = vol; const o = ctx.createOscillator(); o.frequency.value = lf; const og = ctx.createGain(); og.gain.value = ld; o.connect(og); og.connect(g.gain); o.start(); s.connect(fl); fl.connect(g); g.connect(master); s.start(); };
  loop(1, 'lowpass', 500, 1, .2, .07, .1); loop(.6, 'bandpass', 350, .6, .11, .11, .09);
  const conv = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 2.6); }
  conv.buffer = ir; const rv = ctx.createGain(); rv.gain.value = .32; conv.connect(rv); rv.connect(master);
  A.music = ctx.createGain(); A.music.gain.value = .28; A.music.connect(master); A.music.connect(conv);
  A.sfx = ctx.createGain(); A.sfx.gain.value = .7; A.sfx.connect(master);
  A.amb = ctx.createGain(); A.amb.gain.value = .45; A.amb.connect(master); A.amb.connect(conv);
  musicLoop(); setInterval(ambience, 400);
}
function tone(freq, t0, dur, { type = 'triangle', vol = .3, dest = A.music, attack = .005, cut = 2400, slide = 0 } = {}) {
  const ctx = A.ctx, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
  f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
  o.connect(f); f.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + .05);
}
function noiseHit(t0, dur, f, vol) { const ctx = A.ctx, s = ctx.createBufferSource(); s.buffer = A.noise; const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); s.connect(fl); fl.connect(g); g.connect(A.sfx); s.start(t0, rnd(1)); s.stop(t0 + dur); }
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], PENTA = [0, 2, 4, 7, 9];
let mBar = 0, mNext = 0;
function musicLoop() {
  const ctx = A.ctx; if (!mNext) mNext = ctx.currentTime + .3; const beat = 60 / 74, nm = day.night > .5;
  while (mNext < ctx.currentTime + 1.2) {
    const ch = CHORDS[mBar % 4];
    ch.forEach(n => tone(mtof(n - 12), mNext, beat * 4.2, { type: 'sine', vol: .05, attack: .9, cut: 900 }));
    tone(mtof(ch[0] - 24), mNext, beat * 3, { type: 'sine', vol: .09, attack: .05, cut: 400 });
    for (let b = 0; b < 8; b++) if (Math.random() < (nm ? .28 : .45)) tone(mtof(72 + PENTA[Math.floor(Math.random() * 5)] + (Math.random() < .3 ? 12 : 0)), mNext + b * beat / 2, nm ? 1.6 : 1.1, { type: nm ? 'sine' : 'triangle', vol: nm ? .08 : .09, cut: 3200 });
    mNext += beat * 4; mBar++;
  }
  setTimeout(musicLoop, 500);
}
let nextBird = 0, nextCricket = 0, nextGull = 3;
function ambience() {
  if (!A.ctx || !A.on) return; const t = A.ctx.currentTime;
  if (day.night < .4 && t > nextBird) { nextBird = t + rnd(2.5, 7); const n = 2 + Math.floor(rnd(3)), f = rnd(2200, 3600); for (let k = 0; k < n; k++) tone(f * rnd(.9, 1.15), t + k * .13, .09, { type: 'sine', vol: .05, dest: A.amb, slide: rnd(1.2, 1.5), cut: 8000 }); }
  if (day.night < .4 && t > nextGull) { nextGull = t + rnd(8, 18); for (let k = 0; k < 2; k++) tone(rnd(1250, 1500), t + k * .32, .3, { type: 'triangle', vol: .03, dest: A.amb, slide: .55, cut: 4000 }); }
  if (day.night > .5 && t > nextCricket) { nextCricket = t + rnd(.8, 2.2); for (let k = 0; k < 6; k++) tone(rnd(4300, 4700), t + k * .045, .03, { type: 'square', vol: .012, dest: A.amb, cut: 7000 }); }
}
function sfx(k) {
  if (!A.ctx || !A.on) return; const t = A.ctx.currentTime, S2 = A.sfx;
  if (k === 'cosecha') { tone(520, t, .12, { type: 'sine', vol: .3, dest: S2, slide: 1.9, cut: 5000 }); tone(1318, t + .08, .3, { type: 'triangle', vol: .14, dest: S2, cut: 7000 }); }
  if (k === 'moneda') { tone(1318, t, .25, { type: 'triangle', vol: .16, dest: S2, cut: 7000 }); tone(1760, t + .07, .4, { type: 'triangle', vol: .15, dest: S2, cut: 7000 }); }
  if (k === 'sembrar') { noiseHit(t, .12, 900, .35); tone(330, t, .1, { type: 'sine', vol: .15, dest: S2, slide: .8, cut: 1500 }); }
  if (k === 'regar') { noiseHit(t, .35, 2600, .25); noiseHit(t + .05, .3, 1600, .2); }
  if (k === 'toc') tone(260, t, .12, { type: 'sine', vol: .22, dest: S2, slide: .7, cut: 1500 });
  if (k === 'clic') tone(880, t, .06, { type: 'triangle', vol: .1, dest: S2, cut: 4000 });
  if (k === 'error') { tone(220, t, .14, { type: 'square', vol: .06, dest: S2, cut: 900 }); tone(180, t + .1, .16, { type: 'square', vol: .06, dest: S2, cut: 900 }); }
  if (k === 'construir') { noiseHit(t, .18, 300, .5); tone(150, t, .2, { type: 'sine', vol: .3, dest: S2, slide: .6, cut: 800 }); tone(988, t + .12, .3, { type: 'triangle', vol: .1, dest: S2 }); }
  if (k === 'nivel') [0, 4, 7, 12, 16].forEach((n, i) => tone(mtof(72 + n), t + i * .11, .6, { type: 'triangle', vol: .18, dest: S2, cut: 6000 }));
  if (k === 'logro') [7, 12, 16].forEach((n, i) => tone(mtof(76 + n), t + i * .09, .45, { type: 'sine', vol: .14, dest: S2, cut: 6000 }));
  if (k === 'oro') [0, 7, 12, 19, 24].forEach((n, i) => tone(mtof(79 + n), t + i * .06, .5, { type: 'triangle', vol: .12, dest: S2, cut: 8000 }));
  if (k === 'gallina') for (let q = 0; q < 3; q++) tone(rnd(700, 900), t + q * .09, .08, { type: 'sawtooth', vol: .05, dest: S2, slide: .6, cut: 2200 });
  if (k === 'bocina') for (const f of [98, 147]) tone(f, t, 1.6, { type: 'sawtooth', vol: .08, dest: S2, attack: .08, cut: 700 });
  if (k === 'llega') for (const d of [0, 2.1]) for (const f of [87, 131, 175]) tone(f, t + d, 1.7, { type: 'sawtooth', vol: .07, dest: S2, attack: .12, cut: 650 });
  if (k === 'atraca') { for (let q = 0; q < 3; q++) { tone(1046, t + q * .45, 1.2, { type: 'sine', vol: .13, dest: S2, cut: 6000 }); tone(2093, t + q * .45, .6, { type: 'sine', vol: .04, dest: S2, cut: 8000 }); } noiseHit(t + 1.6, .5, 220, .35); }
  if (k === 'zarpa') { for (const f of [73, 110]) tone(f, t, 2.8, { type: 'sawtooth', vol: .09, dest: S2, attack: .2, cut: 560 }); tone(147, t + 3, 1.2, { type: 'sawtooth', vol: .06, dest: S2, attack: .1, cut: 600 }); }
  if (k === 'claxon') for (const d of [0, .26]) tone(392, t + d, .18, { type: 'square', vol: .05, dest: S2, cut: 1800 });
  if (k === 'carga') { noiseHit(t, .14, 500, .4); tone(196, t + .02, .14, { type: 'sine', vol: .18, dest: S2, slide: .7, cut: 900 }); }
  if (k === 'bee') for (let q = 0; q < 2; q++) tone(rnd(330, 380), t + q * .32, .3, { type: 'sawtooth', vol: .05, dest: S2, slide: .9, cut: 1500, attack: .05 });
  if (k === 'fiesta') [0, 4, 7, 12, 7, 4, 0, 12].forEach((n, i) => tone(mtof(67 + n), t + i * .14, .3, { type: 'square', vol: .05, dest: S2, cut: 3000 }));
  if (k === 'mu') { tone(150, t, .9, { type: 'sawtooth', vol: .07, dest: S2, slide: .75, cut: 700, attack: .15 }); }
}
function setSound(on) { A.on = on; if (A.master) A.master.gain.setTargetAtTime(on ? .8 : 0, A.ctx.currentTime, .1); $('w1').style.display = $('w2').style.display = on ? '' : 'none'; }

/* ============ Vistas de los objetos ============ */
const views = new Map(); let pickables = [];
const sig = e => [e.type, e.i, e.j, e.rot, !!e.broken].join();
const center = e => { const [w, d] = L.footprint(e.type, e.rot); return [e.i + w / 2, e.j + d / 2]; };
function buildView(e) {
  const g = new THREE.Group(); MAKERS[e.type](g, e);
  const [x, z] = center(e); g.position.set(x, 0, z); g.rotation.y = -e.rot * Math.PI / 2;
  g.traverse(o => { if (o.isMesh) o.userData.ent = e.id; });
  scene.add(g);
  const v = { g, sig: sig(e), id: e.id, pop: 0, hens: [], smoke: [] };
  if (e.type === 'parcela') { const m = new THREE.Mesh(G.box, g.children[0].material); m.visible = false; m.castShadow = true; m.userData.ent = e.id; m.position.y = .1; m.rotation.y = rnd(6.28); g.add(m); v.crop = m; v.stage = -1; v.cropKey = null; }
  if (g.userData.chimney) for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(G.ico0, new THREE.MeshLambertMaterial({ color: 0xf3efe8, transparent: true, opacity: 0, flatShading: true, depthWrite: false })); m.userData.t = k / 6; g.add(m); v.smoke.push(m); }
  views.set(e.id, v); return v;
}
function destroyView(v) {
  scene.remove(v.g); removeHalos(v.g);
  v.g.traverse(o => { if (o.isMesh && o !== v.crop && o.geometry && !Object.values(G).includes(o.geometry) && o.geometry.type === 'BufferGeometry') o.geometry.dispose(); });
  views.delete(v.id);
}
function syncViews() {
  let changed = false;
  const ids = new Set();
  for (const e of S.ents) { ids.add(e.id); const v = views.get(e.id); if (!v || v.sig !== sig(e)) { if (v) destroyView(v); buildView(e).pop = v ? .8 : 0; changed = true; } }
  for (const v of [...views.values()]) if (!ids.has(v.id)) { destroyView(v); changed = true; }
  if (changed) { pickables = []; for (const v of views.values()) v.g.traverse(o => { if (o.isMesh) pickables.push(o); }); }
}
const stageOf = e => !e.crop ? -1 : e.prog >= 1 ? 3 : e.prog >= .5 ? 2 : e.prog >= .08 ? 1 : 0;
function updateViews(dt, t) {
  for (const e of S.ents) {
    const v = views.get(e.id); if (!v) continue; const g = v.g;
    if (v.pop > 0) { v.pop = Math.max(0, v.pop - dt * 2.4); const s = 1 + Math.sin(v.pop * Math.PI) * .12; g.scale.set(s, 1 / s, s); } else if (g.scale.x !== 1) g.scale.set(1, 1, 1);
    if (e.type === 'parcela') {
      const st = stageOf(e);
      if (st !== v.stage || e.crop !== v.cropKey) { v.stage = st; v.cropKey = e.crop; if (st < 0) v.crop.visible = false; else { v.crop.geometry = getCropGeo(e.crop, st); v.crop.visible = true; v.cpop = .8; } }
      if (v.cpop > 0) v.cpop = Math.max(0, v.cpop - dt * 2.6);
      const sc = 1 + Math.sin((v.cpop || 0) * Math.PI) * .35 * (v.cpop || 0), ripe = st === 3;
      const ck = e.crop === 'calabaza' && e.cal && st >= 2 ? (st === 3 ? calSc(e.cal.h) : 1 + (calSc(e.cal.h) - 1) * .35) : 1;
      v.crop.scale.set(sc * ck, sc * ck * (ripe ? 1 + Math.sin(t * 2.2 + e.id) * .03 : 1), sc * ck);
      if (ripe && e.crop !== 'girasol') v.crop.rotation.z = Math.sin(t * 1.4 + e.id) * .05; else v.crop.rotation.z = 0;
      g.userData.wet.visible = !!(e.crop && e.watered && e.prog < 1);
    }
    if (g.userData.sway) g.userData.sway.rotation.z = Math.sin(t * .9 + e.id) * .025;
    if (g.userData.blades && !e.broken) g.userData.blades.rotation.z -= dt * (e.queue.length ? 2.2 : .35);
    if (g.userData.drops) for (const d of g.userData.drops.children) { const u = (d.userData.t + t * .7) % 1, a = d.userData.t * 6.28; d.position.set(Math.cos(a) * u * .55, 1.25 + Math.sin(u * Math.PI) * .4 - u * .6, Math.sin(a) * u * .55); }
    if (v.smoke.length) {
      const cook = e.queue && e.queue.some(q => !q.wait), on = e.type === 'casa' || e.type === 'casita' || cook, c = g.userData.chimney, k = e.type === 'casa' && cook ? 1.6 : 1, op = cook ? .85 : .45;
      for (const m of v.smoke) { const u = (m.userData.t + t * .09 * k) % 1; m.position.set(c.x + Math.sin(u * 5 + 1) * .25 + u * .8, c.y + u * 2.6 * k, c.z - u * .3); m.scale.setScalar((.14 + u * .34) * (cook ? 1.25 : 1)); m.material.opacity = on ? (1 - u) * op * (u < .1 ? u * 10 : 1) : 0; }
    }
    if (L.ANIMALS[e.type]) {
      const want = e.broken ? 0 : e.hens;
      while (v.hens.length < want) { const h = e.type === 'establo' ? makeCow() : e.type === 'corral' ? makeSheep() : makeHen(); const p = g.userData.pen; h.g.position.set(rnd(p.x0, p.x1), 0, rnd(p.z0, p.z1)); h.tx = h.g.position.x; h.tz = h.g.position.z; h.g.traverse(o => { if (o.isMesh) { o.userData.ent = e.id; o.userData.hen = h; } }); g.add(h.g); v.hens.push(h); h.g.traverse(o => { if (o.isMesh) pickables.push(o); }); }
      for (const h of v.hens) hen(h, g.userData.pen, dt, t, e);
    }
    if (L.PRODUCERS[e.type] && e.type !== 'colmena') setFruits(g, Math.min(6, e.ready));
    if (e.type === 'colmena') bees(v, e, dt, t);
    if (e.type === 'estanque') fishes(v, e, dt, t);
    if (e.type === 'tienda' && g.userData.sign && g.userData.signName !== (S.shopName || 'Mi tienda')) { g.userData.signName = S.shopName || 'Mi tienda'; g.userData.sign.material.map?.dispose(); g.userData.sign.material.map = signTex(g.userData.signName); g.userData.sign.material.needsUpdate = true; }
  }
}
// Abejas: vuelan alrededor de la colmena y van a las flores cercanas
const beeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function bees(v, e, dt, t) {
  if (!v.bees) { v.bees = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(beeGeo, beeMat); m.userData.ent = e.id; v.g.add(m); v.bees.push({ m, ph: k * 1.1, r: rnd(.5, 1.1), sp: rnd(1.5, 2.6), tgt: null, t: rnd(4) }); } }
  const blooms = S.ents.filter(x => x.type === 'parcela' && L.CROPS[x.crop]?.bloom && Math.abs(x.i + .5 - (e.i + 1)) < 5 && Math.abs(x.j + .5 - (e.j + 1)) < 5), night = day.night > .6;
  for (const b of v.bees) {
    b.t -= dt; if (b.t < 0) { b.t = rnd(3, 7); b.tgt = blooms.length && Math.random() < .6 ? blooms[Math.floor(Math.random() * blooms.length)] : null; }
    let x, y, z;
    if (b.tgt && !night) { const [cx, cz] = center(b.tgt), gx = cx - v.g.position.x, gz = cz - v.g.position.z, f = (Math.sin(t * .6 + b.ph) + 1) / 2; x = gx * f + Math.cos(t * 5 + b.ph) * .15; z = gz * f + Math.sin(t * 5 + b.ph) * .15; y = .5 + Math.sin(f * Math.PI) * .6; }
    else { const a = t * b.sp + b.ph, r = night ? .2 : b.r; x = Math.cos(a) * r; z = Math.sin(a) * r; y = (night ? .7 : .9) + Math.sin(t * 3 + b.ph) * .2; }
    b.m.position.set(x, y, z); b.m.rotation.y = Math.atan2(-Math.sin(t * b.sp + b.ph), Math.cos(t * b.sp + b.ph)); b.m.visible = !night || b.ph < 2;
  }
}
// Peces: nadan en el estanque; los dorados brillan
const fishMat = new THREE.MeshLambertMaterial({ vertexColors: true }), goldFishMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x8a6a10, emissiveIntensity: .6 });
const FG = { n: null, g: null };
function fishes(v, e, dt, t) {
  if (!FG.n) { FG.n = fishGeo('#e8774a'); FG.g = fishGeo('#ffd23f'); }
  const want = Math.min(12, e.fish) + Math.min(6, e.gold || 0); v.fish = v.fish || [];
  if (v.fish.length !== want) { for (const f of v.fish) v.g.remove(f.m); v.fish = []; const p = v.g.userData.pond; for (let k = 0; k < want; k++) { const gold = k >= Math.min(12, e.fish); const m = new THREE.Mesh(gold ? FG.g : FG.n, gold ? goldFishMat : fishMat); m.userData.ent = e.id; v.g.add(m); v.fish.push({ m, a: rnd(6.28), r: rnd(.25, 1), sp: rnd(.3, .7) * (Math.random() < .5 ? 1 : -1), ph: rnd(6) }); } }
  const p = v.g.userData.pond;
  for (const f of v.fish) { f.a += f.sp * dt; const x = Math.cos(f.a) * p.rx * f.r, z = Math.sin(f.a) * p.rz * f.r; f.m.position.set(x, p.y + Math.sin(t * 2 + f.ph) * .015, z); f.m.rotation.y = -f.a + (f.sp > 0 ? 0 : Math.PI); }
}
function hen(c, pen, dt, t, e) {
  c.timer -= dt; const g = c.g;
  const hungry = e.eggs.some(x => x === null);
  if (c.state === 'walk') {
    const dx = c.tx - g.position.x, dz = c.tz - g.position.z, d = Math.hypot(dx, dz);
    if (d < .05 || c.timer < 0) { c.state = Math.random() < .5 ? 'peck' : 'idle'; c.timer = rnd(1, 3); }
    else { const sp = (c.sheep ? .4 : c.cow ? .35 : .7) * dt; g.position.x += dx / d * Math.min(sp, d); g.position.z += dz / d * Math.min(sp, d); const want = Math.atan2(dx, dz); let da = want - g.rotation.y; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; g.rotation.y += da * Math.min(1, dt * 8); g.position.y = Math.abs(Math.sin(t * (c.cow ? 6 : 14) + c.ph)) * (c.cow ? .02 : .05); c.head.rotation.x = Math.sin(t * (c.cow ? 6 : 14) + c.ph) * .15; }
  } else if (c.state === 'peck') { c.head.rotation.x = c.cow ? .7 + Math.sin(t * 2 + c.ph) * .1 : Math.max(0, Math.sin(t * 9 + c.ph)) * 1.1; g.position.y = 0; if (c.timer < 0) { c.state = 'idle'; c.timer = rnd(.5, 2); c.head.rotation.x = 0; } }
  else { c.head.rotation.y = Math.sin(t * 1.7 + c.ph) * .5; if (c.timer < 0) { c.state = 'walk'; c.timer = 4; c.tx = hungry ? rnd(pen.x1 - 1.4, pen.x1 - .6) : rnd(pen.x0, pen.x1); c.tz = hungry ? rnd(pen.z1 - .8, pen.z1 - .2) : rnd(pen.z0, pen.z1); c.head.rotation.y = 0; } }
  if (c.hop > 0) { c.hop = Math.max(0, c.hop - dt * 2.4); g.position.y = Math.sin(c.hop * Math.PI) * (c.cow ? .14 : .45); }
}

/* ============ Granjeros ============ */
const farmerViews = new Map();
function farmers(dt, t) {
  for (const f of S.farmers) {
    let v = farmerViews.get(f.id);
    if (!v) { v = makeFarmer(f.id); v.g.traverse(o => { if (o.isMesh) { o.userData.farmer = f.id; pickables.push(o); } }); scene.add(v.g); v.g.position.set(f.x, 0, f.z); v.last = [f.x, f.z]; farmerViews.set(f.id, v); }
    const idle = f.st === 'idle' && !f.path.length, off = idle ? ({ h: -.22, m: .22, r: 0 }[f.id]) : 0;
    const x = f.x + off, z = f.z, dx = x - v.g.position.x, dz = z - v.g.position.z, d = Math.hypot(dx, dz);
    const walking = d > .004 && d < 1.5;
    if (d > 1.5) v.g.position.set(x, 0, z); else if (d > 0) { const st = Math.min(d, 2.2 * dt); v.g.position.x += dx / d * st; v.g.position.z += dz / d * st; }
    v.g.position.y = z > 3.6 ? .09 : 0;
    if (walking) { const want = Math.atan2(dx, dz); let da = want - v.g.rotation.y; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; v.g.rotation.y += da * Math.min(1, dt * 7); }
    else if (idle) { let da = (f.id === 'h' ? .25 : -.25) - v.g.rotation.y; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; v.g.rotation.y += da * Math.min(1, dt * 3); }
    v.walk = lerp(v.walk || 0, walking ? 1 : 0, Math.min(1, dt * 8));
    const ph = t * 7.5 + v.ph, sw = Math.sin(ph) * .55 * v.walk, carry = !!f.carry, working = f.st === 'pick' || f.st === 'drop' || f.st === 'hand';
    v.legL.rotation.x = sw; v.legR.rotation.x = -sw;
    v.torso.position.y = .42 + Math.abs(Math.cos(ph)) * .03 * v.walk;
    const barrow = !!S.up?.carretilla && carry && f.st !== 'drop' && f.st !== 'hand';
    v.barrow.visible = barrow; v.sack.visible = !barrow && (carry || (working && f.st !== 'pick' && f.st !== 'drop' || f.st === 'drop' && S.jobs.find(x => x.id === f.job)?.kind !== 'clean'));
    const cleaning = f.st === 'drop' && S.jobs.find(x => x.id === f.job)?.kind === 'clean';
    const armTarget = barrow ? -.55 : carry ? -1.05 : cleaning ? -.9 + Math.sin(t * 9) * .5 : working ? -.6 + Math.sin(t * 6) * .4 : 0;
    v.armL.rotation.x = lerp(v.armL.rotation.x, carry ? armTarget : armTarget - sw * .8, Math.min(1, dt * 10));
    v.armR.rotation.x = lerp(v.armR.rotation.x, carry ? armTarget : armTarget + sw * .8, Math.min(1, dt * 10));
    v.torso.rotation.y = idle ? Math.sin(t * .6 + v.ph) * .25 : 0;
  }
}
const JOBTXT = { town: 'al camión', mill: 'al taller', feed: 'a los animales', ship: 'al barco', shop: 'a la tienda', fest: 'al festival' };
function farmerSay(id) {
  const f = S.farmers.find(x => x.id === id), j = f && S.jobs.find(x => x.id === f.job), n = L.farmerName(id);
  if (!j) return `${n}: ${f.home ? 'descansando en casa' : 'volviendo a casa'}`;
  if (j.kind === 'clean') return `${n} limpia ${{ gallinero: 'el gallinero', establo: 'el establo', colmena: 'la colmena', estanque: 'el estanque', corral: 'el corral' }[L.ent(S, j.ref)?.type] || 'el criadero'}`;
  const what = Object.entries(j.items).map(([k, q]) => `${q} ${nameOf(k).toLowerCase()}`).join(', ');
  const dest = j.kind === 'mill' ? ({ casa: 'a la cocina', panaderia: 'a la panadería', queseria: 'a la quesería', molino: 'al molino' }[L.ent(S, j.ref.e)?.type] || 'al taller') : j.kind === 'feed' && L.ent(S, j.ref)?.type === 'estanque' ? 'a los peces' : j.kind === 'feed' ? `a ${L.ANIMALS[L.ent(S, j.ref)?.type]?.many || 'los animales'}` : JOBTXT[j.kind];
  return `${n} lleva ${what} ${dest}`;
}

/* ============ Burbujas sobre los edificios ============ */
const bubs = new Map(), proj = new THREE.Vector3();
function bubble(key, pos, html, cls, onTap) {
  let b = bubs.get(key);
  if (!b) { b = document.createElement('button'); b.className = 'bub'; b.addEventListener('click', ev => { ev.stopPropagation(); b._tap?.(); }); $('bubs').appendChild(b); bubs.set(key, b); }
  if (b._html !== html) { b.innerHTML = html; b._html = html; }
  b.className = 'bub' + (cls ? ' ' + cls : ''); b._tap = onTap; b._seen = true;
  proj.copy(pos).project(cam); b.style.left = ((proj.x + 1) / 2 * innerWidth) + 'px'; b.style.top = ((1 - proj.y) / 2 * innerHeight) + 'px';
}
const wp = (e, y) => { const [x, z] = center(e); return new THREE.Vector3(x, y, z); };
function updateBubbles() {
  for (const b of bubs.values()) b._seen = false;
  if (mode === 'granja') for (const e of S.ents) {
    const T = L.TYPES[e.type];
    if (e.broken) { bubble(e.id, wp(e, e.type === 'molino' ? 3.4 : 2), S.level >= T.lv ? `<span>Reparar</span><i class="coin"></i>${T.repair}` : `<span>Nivel ${T.lv}</span>`, S.level >= T.lv ? 'fix' : 'dim', () => entTap(e)); continue; }
    const A = L.ANIMALS[e.type];
    if (A) {
      const y = e.type === 'establo' ? 2 : 1.9;
      if (e.ready) bubble(e.id, wp(e, y), `${icon(A.out, 1)}×${e.ready}`, '', () => entTap(e));
      else if (e.eggs.some(x => x === null)) bubble(e.id, wp(e, y), `${icon(A.food, 1)}<span>Comida</span>`, (S.inv[A.food] || 0) ? '' : 'dim', () => entTap(e));
      else if (e.eggs.some(x => x === -1)) bubble(e.id, wp(e, y), `${icon(A.food, 1)}<span>En camino</span>`, 'dim', () => entTap(e));
    }
    // La caña no crece sin agua: una gota chica encima avisa; tocarla la riega.
    if (e.type === 'parcela' && e.crop && L.CROPS[e.crop].thirsty && !e.watered && e.prog < 1) bubble(e.id, wp(e, 1.1), GOTA, 'gota', () => plotAct(e, 'regar'));
    if (L.PRODUCERS[e.type] && e.ready) bubble(e.id, wp(e, e.type === 'colmena' ? 1.4 : 2.3), `${icon(L.PRODUCERS[e.type].out, 1)}×${e.ready}`, '', () => entTap(e));
    if (e.type === 'estanque') {
      if (e.fish > L.FISH.min) bubble(e.id, wp(e, 1), `${icon('pescado', 1)}×${e.fish - L.FISH.min}`, '', () => entTap(e));
      else if (e.prog === null) bubble(e.id, wp(e, 1), `${icon('maiz', 1)}<span>Comida</span>`, (S.inv.maiz || 0) ? '' : 'dim', () => entTap(e));
      else if (e.prog === -1) bubble(e.id, wp(e, 1), `${icon('maiz', 1)}<span>En camino</span>`, 'dim', () => entTap(e));
      else bubble(e.id, wp(e, 1), `<span class="ring" style="--p:${Math.round(e.prog * 100)}"></span><span>${e.fish} peces</span>`, 'dim', () => entTap(e));
    }
    if (e.type === 'tienda') { const tr = S.tienda.trend; if (tr) bubble(e.id, wp(e, 3.2), `${icon('furor', 1)}<span>Furor</span>${icon(tr.k, 1)}`, 'hi', () => openTienda()); else if (!L.shopUnits(S) && Object.keys(S.inv).some(k => L.isOrg(k))) bubble(e.id, wp(e, 3.2), `<span>Poner a la venta</span>`, '', () => openTienda()); }
    if (L.MAKERS_AT[e.type] && (e.type !== 'casa' || S.level >= 7)) {
      const y = { molino: 3.4, casa: 4, granero: 4.2 }[e.type] || 3.2;
      if (e.done.length) bubble(e.id, wp(e, y), `${icon(doneK(e.done[0]), 1)}×${e.done.length}`, '', () => entTap(e));
      else if (e.queue.some(q => !q.wait)) bubble(e.id, wp(e, y), `<span class="ring" style="--p:${Math.round(e.queue.find(q => !q.wait).prog * 100)}"></span>`, '', () => entTap(e));
      else if (e.queue.length) bubble(e.id, wp(e, y), `${icon(e.queue[0].rec, 1)}<span>Esperando insumos</span>`, 'dim', () => entTap(e));
      else if (e.type !== 'casa' && e.type !== 'granero' && Object.entries(L.RECIPES).some(([k, r]) => r.at === e.type && r.lv <= S.level && L.cakeOk(S, k) && L.has(S, r.needs))) bubble(e.id, wp(e, y), `<span>Producir</span>`, '', () => entTap(e));
    }
  }
  if (mode === 'granja' && S.pier.broken && S.level >= L.PIER.lv) bubble('pier', new THREE.Vector3(PIER_X, 1.4, 8), `<span>Reparar muelle</span><i class="coin"></i>${L.PIER.cost}`, 'fix', () => fixPier());
  if (mode === 'granja' && S.ship.phase === 'atracado') bubble('ship', new THREE.Vector3(ship.position.x, 2.6, ship.position.z), `<span>Barco</span> ${S.ship.order.rows.filter(r => r.loaded).length}/${S.ship.order.rows.length}`, '', () => openPedidos('barco'));
  const ready = S.town.filter(o => L.has(S, o.items)).length;
  if (mode === 'granja' && ready) bubble('board', new THREE.Vector3(L.BOARD.i + .5, 2.1, L.BOARD.j + .5), `<span>¡Listo!</span> ${ready}`, '', () => openPedidos('camion'));
  if (mode === 'granja' && S.fest.stage === 'mision' && S.level >= 3 && L.festSteps(S).filter(x => !x.done).length) { const c = S.ents.find(e => e.type === 'casa'); if (!showCasa()) bubble('fest', wp(c, 3.4).add(new THREE.Vector3(1.6, 0, 1.2)), `${icon('pastel', 1)}<span>Festival</span>`, 'hi', () => openPedidos('festival')); }
  if (mode === 'granja' && S.plaza?.broken && L.plazaReady(S)) { const [x, z] = L.plazaCenter(); bubble('plaza', new THREE.Vector3(x, 1.6, z), `<span>Reparar plaza · <i class="coin"></i> ${L.PLAZA.cost}</span>`, 'hi', () => ACT.plaza()); }
  if (mode === 'granja' && S.receta?.stage === 'aqui' && seller) bubble('vend', seller.g.position.clone().add(new THREE.Vector3(0, 1.6, 0)), `${icon('pastel', 1)}<span>Vendedor</span>`, 'hi', () => openPedidos('vendedor'));
  if (mode === 'granja' && S.concurso.stage === 'abierto' && calG) bubble('calc', new THREE.Vector3(calG.userData.x, 2.4, calG.userData.z), `${icon('calabaza', 1)}<span>Cierra ${mmss(L.CAL.open - S.concurso.t)}</span>`, 'hi', () => openCalabazas(S.concurso.entry ? 'concurso' : 'alacena'));
  // 23: con el concurso anunciado o abierto, la casa dice cuál es tu siguiente paso para participar.
  if (mode === 'granja' && S.concurso.stage !== 'espera' && !S.concurso.entry && !showCasa()) { const c = S.ents.find(e => e.type === 'casa'), paso = pasoConcurso(); if (paso) bubble('calpaso', wp(c, 3.4).add(new THREE.Vector3(-1.6, 0, 1.2)), `${icon('calabaza', 1)}<span>${paso.corto}</span>`, 'hi', () => openCalabazas(paso.tab)); }
  if (mode === 'granja' && showCasa()) { const c = S.ents.find(e => e.type === 'casa'); bubble('casa', wp(c, 3.6), `${BOOK}<span>Instrucciones</span>`, 'hi', () => openCasa('como')); }
  for (const [k, b] of bubs) if (!b._seen) { b.remove(); bubs.delete(k); }
}
const GOTA = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 3c-3 4.5-6 8-6 11a6 6 0 0 0 12 0c0-3-3-6.5-6-11z" fill="#3fa7e8" stroke="#1d6fa3" stroke-width="1.6"/></svg>';
const BOOK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#3b2a1f" stroke-width="2" stroke-linejoin="round"><path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6v14"/></svg>';
let playT = 0;
const showCasa = () => !S.flags.casa && playT > 25;
function fixPier() {
  const r = L.repairPier(S); if (!r.ok) return fail(r);
  setPier(false); sfx('construir'); setTimeout(() => sfx('logro'), 250);
  burst(new THREE.Vector3(PIER_X, .6, 8), ['#ffc83d', '#a8743f', '#fff4e0'], 24, 1.3);
  toast(`Muelle reparado: el primer barco llega en ${fmtT(L.shipIn(S))}`, 3500); hud();
}

/* ============ Efectos ============ */
function toScreen(v) { proj.copy(v).project(cam); return [(proj.x + 1) / 2 * innerWidth, (1 - proj.y) / 2 * innerHeight]; }
function floatText(pos, html, cls = '') { const [x, y] = toScreen(pos); const el = document.createElement('div'); el.className = 'fl ' + cls; el.innerHTML = html; el.style.left = x + 'px'; el.style.top = y + 'px'; $('float').appendChild(el); setTimeout(() => el.remove(), 1250); }
function flyTo(pos, targetId, html, n = 4) {
  const [x0, y0] = toScreen(pos), r = $(targetId).getBoundingClientRect(), x1 = r.left + r.width / 2, y1 = r.top + r.height / 2;
  for (let k = 0; k < n; k++) {
    const el = document.createElement('div'); el.className = 'fly'; el.innerHTML = html; el.style.left = '0px'; el.style.top = '0px'; document.body.appendChild(el);
    const dx = rnd(-40, 40), dy = rnd(-60, -20);
    el.animate([{ transform: `translate(${x0}px,${y0}px) scale(.6)` }, { transform: `translate(${x0 + dx}px,${y0 + dy}px) scale(1.1)`, offset: .3 }, { transform: `translate(${x1 - 9}px,${y1 - 9}px) scale(.8)` }], { duration: 750 + k * 90, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => { el.remove(); $(targetId).animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 220 }); };
  }
}
const bits = [];
for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(G.box, new THREE.MeshLambertMaterial({ color: 0xffffff })); m.visible = false; m.scale.setScalar(.09); scene.add(m); bits.push({ m, v: new THREE.Vector3(), life: 0 }); }
function burst(pos, col, n = 9, power = 1) { let c = 0; for (const b of bits) { if (b.life > 0) continue; b.life = 1; b.m.visible = true; b.m.material.color.set(Array.isArray(col) ? col[c % col.length] : col); b.m.position.copy(pos); b.v.set(rnd(-1.6, 1.6) * power, rnd(2.5, 4) * power, rnd(-1.6, 1.6) * power); if (++c >= n) break; } }
let toastT; function toast(msg, ms = 2600) { const el = $('toast'); el.innerHTML = msg; el.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => el.style.opacity = 0, ms); }
function fail(r) { if (r && r.msg) { toast(r.msg); sfx('error'); } }

/* ============ Interfaz: barra de arriba ============ */
let shownXp = -1;
function hud() {
  pausaUI(); plazaSync(); $('cn').textContent = S.coins; $('st').textContent = S.stars; $('wt').textContent = S.water; $('ch').textContent = L.charm(S);
  $('lvn').textContent = S.level;
  const need = L.xpFor(S.level), max = S.level >= L.LEVEL_MAX;
  $('xpt').textContent = max ? 'Nivel máximo' : `${S.xp} / ${need} XP`;
  const p = max ? 100 : Math.min(100, S.xp / need * 100);
  if (p !== shownXp) { $('xpf').style.width = p + '%'; shownXp = p; }
  const ready = S.town.filter(o => L.has(S, o.items)).length + (S.ship.phase === 'atracado' ? S.ship.order.rows.filter(r => !r.loaded && !r.sent && (S.inv[r.k] || 0) >= r.q).length : 0);
  $('pBad').hidden = !ready; $('pBad').textContent = ready;
  const full = L.invCount(S) >= L.cap(S) * .9; $('gBad').hidden = !full; $('gBad').textContent = '!';
  $('semIc').innerHTML = `<svg viewBox="0 0 32 32">${SVG[seed]}</svg>`;
  needHud(); shipHud();
}
// Insumos que piden los pedidos (arriba a la izquierda), en dos columnas
const ORDEN_ITEMS = Object.keys(L.ITEMS);
let avisoCierre = -1;
function needHud() {
  const want = {};
  for (const o of S.town) for (const [k, q] of Object.entries(o.items)) want[k] = Math.max(want[k] || 0, q);
  if (S.fest.stage === 'mision' && S.level >= 3) for (const [k, q] of Object.entries(L.FEST.need)) if ((S.fest.given[k] || 0) < q) want[k] = Math.max(want[k] || 0, q - (S.fest.given[k] || 0));
  if (S.ship.order && (S.ship.phase === 'atracado' || S.ship.phase === 'llegando')) for (const r of S.ship.order.rows) if (!r.loaded && !r.sent) want[r.k] = Math.max(want[r.k] || 0, r.q);
  // Orden fijo del catálogo (cultivos, luego insumos y productos), para que cada ícono quede siempre en su lugar.
  const orden = k => ORDEN_ITEMS.indexOf(k);
  const owned = Object.keys(S.inv).filter(k => S.inv[k] > 0 && !want[k]).sort((a, b) => L.ITEMS[b].price - L.ITEMS[a].price);
  const ks = [...Object.keys(want), ...owned.slice(0, Math.max(0, 12 - Object.keys(want).length))].sort((a, b) => orden(a) - orden(b)); // lo que ya tienes se queda a la vista
  const html = `<div class="nd cap" title="Granero"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 10l9-6 9 6v10H3z"/><path d="M9 20v-6h6v6"/></svg><b>${L.invCount(S)}/${L.cap(S)}</b></div>` +
    ks.map(k => { const h = S.inv[k] || 0; return `<div class="nd${want[k] && h >= want[k] ? ' ok' : ''}">${icon(k, 1)}<b>${h}</b></div>`; }).join('') +
    (S.tienda?.trend ? `<div class="nd fest tnd">${icon('furor', 1)}${icon(S.tienda.trend.k, 1)}<b>${mmss(S.tienda.trend.t)}</b></div>` : '') +
    (S.receta?.stage === 'aqui' ? `<div class="nd fest rec">${icon('pastel', 1)}<b>Recetario ${[S.receta.paid, S.receta.hens >= L.RECETA.hens, S.receta.eggs >= L.RECETA.eggs].filter(Boolean).length}/3</b></div>` : '') +
    (S.concurso.stage === 'anunciado' ? `<div class="nd fest cal">${icon('calabaza', 1)}<b>Concurso ${mmss(S.concurso.next - S.now)}</b></div>` : S.concurso.stage === 'abierto' ? `<div class="nd fest cal ok">${icon('calabaza', 1)}<b>Concurso · cierra ${mmss(L.CAL.open - S.concurso.t)}</b></div>` : '') +
    (S.fest.stage === 'mision' && S.level >= 3 ? `<div class="nd fest">${icon('pastel', 1)}<b>Festival ${L.festSteps(S).filter(x => x.done).length}/${L.festSteps(S).length}</b></div>` : S.fest.stage === 'fiesta' ? `<div class="nd fest ok">${icon('pastel', 1)}<b>¡Festival!</b></div>` : '');
  if ($('need')._h !== html) { $('need').innerHTML = html; $('need')._h = html; }
  // Aviso 2 minutos antes de que cierre el concurso si no inscribiste ninguna calabaza.
  const K = S.concurso;
  if (K.stage === 'abierto' && !K.entry && L.CAL.open - K.t <= 120 && avisoCierre !== K.n) { avisoCierre = K.n; sfx('logro'); toast(S.alacena.length ? '<b>El concurso cierra en 2 min</b> · inscribe tu calabaza en Calabazas › Alacena' : '<b>El concurso cierra en 2 min</b> · guarda una calabaza en la alacena e inscríbela', 5000); }
}
// Reloj del barco (arriba a la derecha)
function shipHud() {
  const el = $('shipT'); if (S.level < 2) { el.hidden = true; return; } el.hidden = false;
  const sh = S.ship; let txt;
  if (S.pier.broken) txt = 'Repara el muelle';
  else if (sh.phase === 'fuera') { const s = Math.max(0, Math.ceil(L.shipIn(S))); txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  else if (sh.phase === 'llegando') txt = 'Llegando';
  else if (sh.phase === 'atracado') { const s = Math.max(0, Math.ceil(L.dockTime(S) - sh.t)); txt = L.shipPending(S) && !s ? 'Cargando' : `Zarpa ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  else txt = 'Zarpando';
  el.classList.toggle('on', sh.phase === 'atracado' && !S.pier.broken);
  if (el._t !== txt) { el.innerHTML = SHIP_SVG + `<span>${txt}</span>`; el._t = txt; }
}

/* ============ Semillas ============ */
let seed = 'trigo';
function renderTray() {
  $('tray').innerHTML = Object.entries(L.CROPS).sort((a, b) => a[1].lv - b[1].lv).map(([k, c]) => {
    const lock = S.level < c.lv;
    return `<button class="seed${k === seed ? ' sel' : ''}${lock ? ' lock' : ''}" data-k="${k}">${icon(k)}<span>${c.name}<small>${lock ? 'Nivel ' + c.lv : `<i class="coin" style="width:12px;height:12px"></i> ${c.seed} · ${fmtT(c.time)}`}</small></span></button>`;
  }).join('');
  const sel = $('tray').querySelector('.sel'); if (sel && sel.scrollIntoView) try { sel.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) { }
}
$('tray').addEventListener('click', ev => { const b = ev.target.closest('.seed'); if (!b) return; const k = b.dataset.k; if (S.level < L.CROPS[k].lv) { toast(`${L.CROPS[k].name} se desbloquea en el nivel ${L.CROPS[k].lv}`); sfx('error'); return; } seed = k; sfx('clic'); renderTray(); hud(); toast(`Toca parcelas vacías para sembrar ${L.CROPS[k].name.toLowerCase()}. Mantén y arrastra para sembrar varias.`); });
$('shipT').onclick = () => { exitBuild(); openPedidos('barco'); };
$('need').onclick = ev => { exitBuild(); if (ev.target.closest('.cal')) return openCalabazas('concurso'); if (ev.target.closest('.rec')) return openPedidos('vendedor'); if (ev.target.closest('.tnd')) return openTienda(); openPedidos(ev.target.closest('.fest') ? 'festival' : 'camion'); };
const fmtT = s => s >= 60 ? (s % 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${s / 60} min`) : `${Math.ceil(s)} s`;
$('bSem').onclick = () => { sfx('clic'); closeSheet(); const t = $('tray'); t.hidden = !t.hidden; $('bSem').classList.toggle('on', !t.hidden); if (!t.hidden) { renderTray(); S.flags.tray = 1; } };

/* ============ Hojas (paneles) ============ */
let sheetR = null, tabs = null, tab = null, lastSheet = '', sheetDown = false;
$('sheet').addEventListener('pointerdown', () => sheetDown = true); addEventListener('pointerup', () => setTimeout(() => sheetDown = false, 60));
function openSheet(title, render, tabList, first) { lastSheet = ''; $('tray').hidden = true; $('bSem').classList.remove('on'); $('stt').textContent = title; sheetR = render; tabs = tabList; tab = first || tabList?.[0]?.[0]; renderSheet(); $('sheet').classList.add('open'); }
function closeSheet() { $('sheet').classList.remove('open'); sheetR = null; }
function renderSheet() {
  if (!sheetR) return;
  $('stabs').innerHTML = tabs ? tabs.map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('') : '';
  if ($('sb').contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; // no borra lo que escribes
  const html = sheetR(tab); if (html === lastSheet) return; lastSheet = html; const sc = $('sb').scrollTop; $('sb').innerHTML = html; $('sb').scrollTop = sc;
}
$('sx').onclick = () => { sfx('clic'); closeSheet(); };
$('stabs').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; tab = b.dataset.t; lastSheet = ''; sfx('clic'); renderSheet(); });
const ACT = {};
$('sb').addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const f = ACT[b.dataset.a]; if (f) { f(b.dataset, b); renderSheet(); hud(); } });
const needs = items => Object.entries(items).map(([k, q]) => { const h = S.inv[k] || 0; return `<span class="need ${h >= q ? 'ok' : 'no'}">${icon(k, 1)}${Math.min(h, q)}/${q}</span>`; }).join('');
const reward = (c, xp, st) => `<span class="row" style="gap:10px;font-weight:700"><span><i class="coin"></i> ${c}</span><span>${xp} XP</span>${st ? `<span><i class="star"></i> ${st}</span>` : ''}</span>`;

// Pedidos: carretilla y auto de vecinos, o camión
const vehName = (o, low) => { const v = L.vehOf(o), n = v === 'carretilla' ? `Carretilla de ${o.vecino}` : v === 'auto' ? `Auto de ${o.vecino}` : 'Camión'; return low ? (v === 'camion' ? 'el camión' : (v === 'auto' ? 'el auto de ' : 'la carretilla de ') + o.vecino) : n; };
function openPedidos(first) {
  const tabs = [['camion', 'Camión']]; if (S.receta?.stage === 'aqui') tabs.unshift(['vendedor', 'Vendedor']);  tabs.push(['barco', 'Barco']); if (S.fest.stage !== 'hecho') tabs.push(['festival', 'Festival']);
  if (first && !tabs.some(x => x[0] === first)) first = undefined; sfx('clic'); openSheet('Pedidos', pedidosR, tabs, first);
}
function pedidosR(t) {
  if (t === 'festival') return festR();
  if (t === 'vendedor') return vendedorR();
  if (t === 'camion') {
    const cards = S.town.map(o => { const ok = L.has(S, o.items); return `<div class="card"><span class="muted">${vehName(o)}</span><div class="row">${needs(o.items)}</div><div class="row sp">${reward(L.orderCoins(S, o, 1.35), o.xp, o.stars)}<span class="row"><button class="btn q" data-a="cambiar" data-id="${o.id}" aria-label="Cambiar pedido">Cambiar</button><button class="btn g" data-a="entregar" data-id="${o.id}" ${ok ? '' : 'disabled'}>Enviar</button></span></div></div>`; }).join('');
    const sent = S.townSent.map(o => { const j = S.jobs.find(x => x.kind === 'town' && x.ref === o.id), f = j?.who && S.farmers.find(x => x.id === j.who); const who = vehName(o, 1), st = !f ? 'Espera a que un granjero lo lleve' : f.st === 'hand' ? (S.truck.t > 0 ? `${L.farmerName(f.id)} espera a ${who}` : `${L.farmerName(f.id)} lo sube a ${who}`) : f.carry ? `${L.farmerName(f.id)} lo lleva a ${who}` : `${L.farmerName(f.id)} va por él al granero`; return `<div class="card sent"><div class="row">${Object.entries(o.items).map(([k, q]) => `<span class="need">${icon(k, 1)}${q}</span>`).join('')}</div><div class="row sp"><span class="muted">${st}</span>${reward(o.coins, o.xp, o.stars)}</div></div>`; }).join('');
    const wait = S.townWait.map(w => `<div class="card muted">El camión trae otro pedido en ${fmtT(Math.max(0, w))}</div>`).join('');
    return `<div class="muted">Los vecinos pasan en carretilla por pedidos chicos o en auto por medianos, y el camión viene por los grandes. Tus granjeros los llevan del granero y pagan al cargarlos${L.charm(S) ? `; tu encanto suma ${Math.round(L.charmBonus(L.charm(S)) * 100)} %` : ''}.</div>` + sent + cards + wait;
  }
  if (S.level < 2) return `<div class="card">El muelle se repara desde el nivel 2 y entonces llega el barco de carga.</div>`;
  if (S.pier.broken) return `<div class="card"><b>El muelle está roto</b><span class="muted">Repáralo para que atraque el barco de carga. Trae pedidos grandes que pagan estrellas.</span><div class="row sp"><span>Reparación</span><button class="btn" data-a="muelle" ${S.coins >= L.PIER.cost ? '' : 'disabled'}><i class="coin"></i> ${L.PIER.cost}</button></div></div>`;
  const sh = S.ship;
  if (sh.phase === 'fuera') return `<div class="card">El barco llega en ${fmtT(L.shipIn(S))}. Trae pedidos grandes que pagan estrellas.</div>`;
  if (sh.phase === 'zarpando') return `<div class="card">El barco está zarpando.</div>`;
  const pend = L.shipPending(S), market = marketR();
  const left = sh.phase === 'llegando' ? `Llega en ${fmtT(L.SHIP.arrive - sh.t)}` : pend && sh.t >= L.dockTime(S) ? 'Espera a que terminen de cargar' : `Zarpa en ${fmtT(L.dockTime(S) - sh.t)}`;
  return `<div class="muted">${left}. Envía cada caja por separado: Beto o Lupe la llevan al barco. Si completas todas, ganas ${sh.order.stars} estrellas.</div>` + sh.order.rows.map((r, k) => {
    const h = S.inv[r.k] || 0, can = sh.phase === 'atracado' && !r.loaded && !r.sent && h >= r.q;
    const stt = r.loaded ? 'Cargado' : r.sent ? 'En camino' : `${Math.min(h, r.q)}/${r.q}`;
    return `<div class="card"><div class="row sp"><span class="row">${icon(r.k)}<b>${nameOf(r.k)}</b> <span class="need ${h >= r.q || r.loaded || r.sent ? 'ok' : 'no'}">${stt}</span></span>${r.loaded || r.sent ? '' : `<button class="btn g" data-a="cargar" data-k="${k}" ${can ? '' : 'disabled'}>Enviar</button>`}</div></div>`;
  }).join('') + `<div class="card">${reward(Math.round(sh.order.value * 1.5 * (1 + L.charmBonus(L.charm(S)))), Math.round(sh.order.xp * 1.5) + 10, sh.order.stars)}<span class="muted">Premio total por completar el barco</span></div>` + market;
}
// Lo que vende el barco mientras espera
function marketR() {
  const sh = S.ship; if (!sh.market?.length) return '';
  const can = sh.phase === 'atracado';
  return `<div class="card"><b>El barco vende</b><span class="muted">${can ? 'Solo mientras está atracado esperando su pedido.' : 'Podrás comprar cuando atraque.'}</span></div>` + sh.market.map(o => {
    const M = L.MARKET.find(m => m.id === o.id); if (!M) return '';
    const ic = M.kind === 'item' ? icon(M.k) : M.kind === 'deco' ? `<span class="ic">${SHIP_SVG}</span>` : `<span class="ic">${GEAR}</span>`;
    const price = M.stars ? `<i class="star"></i> ${M.stars}` : `<i class="coin"></i> ${M.coins}`;
    return `<div class="card"><div class="row sp"><span class="row">${ic}<span><b>${M.name}</b>${M.desc ? `<br><span class="muted">${M.desc}</span>` : ''}</span></span>${o.sold ? '<span class="need ok">Comprado</span>' : `<button class="btn" data-a="comprar" data-id="${M.id}" ${can && S.coins >= (M.coins || 0) && S.stars >= (M.stars || 0) ? '' : 'disabled'}>${price}</button>`}</div></div>`;
  }).join('');
}
const GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="#3b2a1f" stroke-width="2"><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>';
ACT.comprar = d => { const r = L.buyMarket(S, d.id); if (!r.ok) return fail(r); sfx('moneda'); toast(r.M.kind === 'deco' ? `${r.M.name}: colócalo desde Construir › Decoración` : r.M.kind === 'up' ? `${r.M.name}: ${r.M.desc.toLowerCase()}` : `${r.M.name} al granero`, 3000); };
// Tienda: productos orgánicos para la gente del pueblo
function tiendaR() {
  const name = S.shopName || '', T = S.tienda, V = L.SHOPV, units = L.shopUnits(S), tr = T.trend;
  const head = `<div class="card"><b>Nombre de tu tienda</b><div class="row"><input id="shopName" maxlength="24" placeholder="Mi tienda" value="${name.replace(/"/g, '&quot;')}" style="flex:1;font:inherit;padding:10px;border-radius:12px;border:2px solid #e6d7bd;background:#fff"><button class="btn g" data-a="nombre">Guardar</button></div></div>`;
  const trend = tr ? `<div class="card furor"><div class="row sp"><span class="row">${icon('furor')}<span><b>¡Furor por ${lower(tr.k)}!</b><br><span class="muted">Se vende todo lo que pongas de ${lower(tr.k)} por ${mmss(tr.t)}.</span></span></span>${icon(tr.k)}</div></div>` : `<div class="card"><span class="row">${icon('furor')}<span class="muted">De vez en cuando un producto se pone de moda y se vende todo lo que tengas de él por 2 minutos.</span></span></div>`;
  const shelf = Object.entries(T.stock).sort((a, b) => L.ITEMS[a[0]].price - L.ITEMS[b[0]].price).map(([k, q]) => `<div class="card"><div class="row sp"><span class="row">${icon(k)}<span><b>${nameOf(k)}</b> ×${q}${packTxt(k, q)}${tr?.k === k ? ' <span class="need furor">Furor</span>' : ''}<br><span class="muted">${L.packOf(k) > 1 ? `Se vende por paquete de 12 a <i class="coin"></i> ${Math.round(L.shopPrice(S, k) * 12)}` : `Se vende a <i class="coin"></i> ${L.shopPrice(S, k)} cada uno`}</span></span></span><button class="btn q" data-a="tQuitar" data-k="${k}">Quitar</button></div></div>`).join('');
  const have = Object.keys(S.inv).filter(k => L.isOrg(k) && S.inv[k] > 0).sort((a, b) => L.ITEMS[a].price - L.ITEMS[b].price);
  const put = have.map(k => `<div class="card"><div class="row sp"><span class="row">${icon(k)}<span><b>${nameOf(k)}</b> ×${S.inv[k]}${packTxt(k, S.inv[k])}${tr?.k === k ? ' <span class="need furor">Furor</span>' : ''}<br><span class="muted">Vale ${money(L.ITEMS[k].price)}; en la tienda, ${money(L.shopPrice(S, k))}${L.packOf(k) > 1 ? ` (paquete de 12: ${Math.round(L.shopPrice(S, k) * 12)})` : ''}</span></span></span><span class="row"><button class="btn q" data-a="tPoner" data-k="${k}" data-q="${L.packOf(k)}">${L.packOf(k) > 1 ? '+1 paq.' : '+1'}</button><button class="btn g" data-a="tPoner" data-k="${k}" data-q="99">Todo</button></span></div></div>`).join('');
  const easy = L.shopItems(S).slice(0, 4).map(k => nameOf(k).toLowerCase()).join(', ');
  return head + trend + `<div class="card"><div class="row sp"><b>En los estantes</b><span>${units}/${V.cap}</span></div><div class="bar2"><i style="width:${Math.min(100, units / V.cap * 100)}%"></i></div><span class="muted">Cada ${V.every} s la gente compra entre ${Math.round(V.min * 100)} % y ${Math.round(V.max * 100)} % de lo que hay, y paga ${Math.round((L.SHOP_RATE - 1) * 100)} % más de lo que vale.</span></div>` + (shelf || '<div class="card muted">Tus estantes están vacíos. Pon a la venta tus productos orgánicos.</div>') +
    `<b class="unt">Poner a la venta</b>` + (put || `<div class="card muted">No tienes productos orgánicos en el granero. Los más fáciles de hacer: ${easy || 'pan y tortillas'}.</div>`);
}
ACT.tPoner = d => { const r = L.shopPut(S, d.k, +d.q); if (!r.ok) return fail(r); sfx('carga'); };
ACT.tQuitar = d => { const r = L.shopTake(S, d.k); if (!r.ok) return fail(r); sfx('clic'); };
function openTienda() { exitBuild(); sfx('clic'); openSheet(S.shopName || 'Tu tienda', tiendaR); }
ACT.entregarT = d => { const r = L.deliverShop(S, +d.id); if (!r.ok) return fail(r); sfx('carga'); toast('Un granjero lo lleva a la tienda'); };
ACT.cambiarT = d => { L.discardShop(S, +d.id); sfx('clic'); };
ACT.nombre = () => { const v = $('shopName')?.value || ''; L.setShopName(S, v); sfx('moneda'); toast(`Tu tienda se llama «${S.shopName || 'Mi tienda'}»`); lastSheet = ''; $('stt').textContent = S.shopName || 'Tu tienda'; };
// Vendedor del recetario de pasteles (misión del minuto 15)
function vendedorR() {
  const r = S.receta, R = L.RECETA; if (r.stage !== 'aqui') return '<div class="card muted">El vendedor ya se fue.</div>';
  const gal = S.ents.find(e => e.type === 'gallinero' && !e.broken), hens = gal ? gal.hens : 0;
  return `<div class="card"><b>Recetario de pasteles</b><span class="muted">Un vendedor viajero trae el recetario. Te lo vende barato si además le vendes gallinas y huevos para su granja. Con el recetario puedes hornear pasteles para el festival.</span></div>` +
    `<div class="card"><div class="row sp"><span class="row">${icon('pastel')}<span>${r.paid ? '✓ ' : ''}Compra el recetario</span></span>${r.paid ? '<span class="need ok">Pagado</span>' : `<button class="btn g" data-a="recetaPagar" ${S.coins >= R.cost ? '' : 'disabled'}><i class="coin"></i> ${R.cost}</button>`}</div></div>` +
    `<div class="card"><div class="row sp"><span class="row">${icon('huevo')}<span>${r.hens >= R.hens ? '✓ ' : ''}Véndele ${R.hens} gallinas <span class="need ${r.hens >= R.hens ? 'ok' : ''}">${r.hens}/${R.hens}</span><br><span class="muted">Te paga ${R.henPay} por cada una. Tienes ${hens}; deja al menos 1.</span></span></span>${r.hens >= R.hens ? '' : `<button class="btn g" data-a="recetaGallina" ${hens > 1 ? '' : 'disabled'}>Vender 1</button>`}</div>${r.hens < R.hens && hens <= 1 ? '<span class="muted">Compra más gallinas en el gallinero.</span>' : ''}</div>` +
    `<div class="card"><div class="row sp"><span class="row">${icon('huevo')}<span>${r.eggs >= R.eggs ? '✓ ' : ''}Véndele ${R.eggs} huevos <span class="need ${r.eggs >= R.eggs ? 'ok' : ''}">${r.eggs}/${R.eggs}</span><br><span class="muted">Te paga ${L.ITEMS.huevo.price} por cada uno.</span></span></span>${r.eggs >= R.eggs ? '' : `<button class="btn g" data-a="recetaHuevos" ${(S.inv.huevo || 0) ? '' : 'disabled'}>Vender ${Math.min(R.eggs - r.eggs, S.inv.huevo || 0) || ''}</button>`}</div></div>`;
}
ACT.recetaPagar = () => { const r = L.recetaPay(S); if (!r.ok) return fail(r); sfx('moneda'); if (!r.done) toast('Pagaste el recetario. Ahora véndele gallinas y huevos'); };
ACT.recetaGallina = () => { const r = L.recetaHen(S); if (!r.ok) return fail(r); sfx('gallina'); if (!r.done) toast(`+${r.coins} monedas por la gallina`); };
ACT.recetaHuevos = () => { const r = L.recetaEggs(S); if (!r.ok) return fail(r); sfx('moneda'); if (!r.done) toast(`+${r.coins} monedas por ${r.q} huevos`); };
// Festival de pasteles: misión de la primera hora
function festR() {
  const f = S.fest;
  if (f.stage === 'fiesta') return `<div class="card"><b>¡El festival está en marcha!</b><span class="muted">El pueblo vino a celebrar y a comprar tus pasteles. Termina en ${fmtT(Math.max(0, L.FEST.party - f.t))}.</span></div>`;
  const steps = L.festSteps(S).map(st => `<div class="card"><div class="row sp"><span class="row">${st.give ? icon(st.give) : ''}<span>${st.done ? '✓ ' : ''}${st.txt}${st.give ? ` <span class="need ${st.done ? 'ok' : ''}">${st.have}/${st.q}</span>` : ''}</span></span>${st.give && !st.done ? `<button class="btn g" data-a="festival" data-k="${st.give}" ${(S.inv[st.give] || 0) ? '' : 'disabled'}>Enviar</button>` : ''}${st.k === 'plaza' && !st.done ? (L.plazaReady(S) ? `<button class="btn g" data-a="plaza" ${S.coins >= L.PLAZA.cost ? '' : 'disabled'}><i class="coin"></i> ${L.PLAZA.cost}</button>` : `<span class="muted">Nivel ${L.PLAZA.lv} o minuto ${Math.round(L.PLAZA.at / 60)}</span>`) : ''}</div></div>`).join('');
  return `<div class="card"><b>Festival de pasteles del pueblo</b><span class="muted">Tu primera gran misión. Cuando todo esté listo, el pueblo decora la granja, viene a celebrar y compra tus pasteles. Premio: <i class="coin"></i> ${L.FEST.coins}, <i class="star"></i> ${L.FEST.stars} y el kiosco del festival.</span></div>` + steps;
}
ACT.festival = d => { const r = L.festGive(S, d.k); if (!r.ok) return fail(r); sfx('carga'); toast(`Un granjero lleva ${r.q} ${lower(d.k)} al festival`); };
ACT.entregar = d => {
  const r = L.deliverTown(S, +d.id); if (!r.ok) return fail(r);
  sfx('carga'); toast('Listo: un granjero lo lleva al camión');
};
ACT.cambiar = d => { L.discardTown(S, +d.id); sfx('clic'); };
ACT.cargar = d => { const r = L.loadShip(S, +d.k); if (!r.ok) return fail(r); sfx('carga'); toast('Un granjero lo lleva al barco'); };
ACT.muelle = () => fixPier();

// Granero
function openGranero(first) { sfx('clic'); const tb = [['inv', 'Inventario']]; { const gr = S.ents.find(e => e.type === 'granero'); if (gr?.queue?.length || gr?.done?.length) tb.push(['azucar', 'Azúcar']); } tb.push(['mejoras', 'Mejoras']); openSheet('Granero', graneroR, tb, first); }
function graneroR(t) {
  if (t === 'azucar') return makerR(S.ents.find(e => e.type === 'granero'), 'Azúcar que quedó del granero. Ahora el azúcar se muele en el molino.');
  if (t === 'mejoras') {
    const up = S.up || {}, lst = L.MARKET.filter(m => m.kind === 'up');
    return `<div class="card"><div class="row sp"><span class="row">${icon('cana')}<span><b>Carretilla</b><br><span class="muted">Cada granjero lleva dos encargos por viaje</span></span></span>${up.carretilla ? '<span class="need ok">La tienes</span>' : `<button class="btn" data-a="carretilla" ${S.level >= L.CARRETILLA.lv && S.coins >= L.CARRETILLA.cost ? '' : 'disabled'}>${S.level < L.CARRETILLA.lv ? `Nivel ${L.CARRETILLA.lv}` : `<i class="coin"></i> ${L.CARRETILLA.cost}`}</button>`}</div></div>` +
      `<div class="card"><b>Mejoras que trae el barco</b>${lst.map(m => `<div class="row sp"><span>${m.name}<br><span class="muted">${m.desc}</span></span><span class="need ${up[m.k] ? 'ok' : ''}">${up[m.k] ? 'La tienes' : `Nivel ${m.lv}`}</span></div>`).join('')}</div>` +
      `<div class="card"><b>Velocidad de los granjeros</b><span class="muted">Caminan ${Math.round((L.walkSpeed(S) / L.WALK - 1) * 100)} % más rápido por tu encanto (${L.charm(S)} puntos: +2 % cada 10, hasta +30 %)${up.botas ? ' y las botas' : ''}.</span></div>` +
      `<div class="card"><b>Botín dorado</b><span class="muted">Cada cosecha, huevo, leche, lana, miel o fruta tiene ${Math.round(L.lootChance(S) * 100)} % de salir dorada y valer 4 veces. Cada pez dorado suma 2 %.</span></div>`;
  }
  const n = L.invCount(S), c = L.cap(S), nx = L.BARN[S.barnLv + 1];
  const items = Object.entries(S.inv).sort((a, b) => L.ITEMS[b[0]].price - L.ITEMS[a[0]].price).map(([k, q]) => `<div class="card"><div class="row sp"><span class="row">${icon(k)}<b>${nameOf(k)}</b> ×${q}${packTxt(k, q)}</span><span class="row">${k === 'calabaza' ? '<button class="btn g" data-a="abrirCal">Tamaños</button>' : ''}${L.packOf(k) > 1 ? (q >= L.packOf(k) ? `<button class="btn q" data-a="vender" data-k="${k}" data-q="${L.packOf(k)}">Vender 12 · ${L.sellValue(k, L.packOf(k))}</button>` : '') : `<button class="btn q" data-a="vender" data-k="${k}" data-q="1">Vender 1 · ${L.sellPrice(k)}</button>`}${q > 1 ? `<button class="btn q" data-a="vender" data-k="${k}" data-q="${q}">Todo · ${L.sellValue(k, q)}</button>` : ''}</span></div></div>`).join('');
  return `<div class="card"><div class="row sp"><b>Capacidad</b><span>${n} / ${c}</span></div><div class="bar2"><i style="width:${Math.min(100, n / c * 100)}%"></i></div>${nx ? `<div class="row sp"><span class="muted">Mejorar a ${nx.cap} espacios${S.level < nx.lv ? ` (nivel ${nx.lv})` : ''}</span><button class="btn" data-a="mejorar" ${S.level >= nx.lv && S.coins >= nx.cost ? '' : 'disabled'}><i class="coin"></i> ${nx.cost}</button></div>` : '<span class="muted">Granero al máximo</span>'}</div>` + (items || '<div class="card muted">Tu granero está vacío. Cosecha para llenarlo.</div>') + `<div class="muted">Vender aquí paga el ${Math.round(L.SELL_RATE * 100)} % del valor. Los pedidos pagan más.</div>`;
}
ACT.vender = d => { const r = L.sell(S, d.k, +d.q); if (r.ok) { sfx('moneda'); toast(`+${r.coins} monedas`); } };
ACT.carretilla = () => { const r = L.buyCarretilla(S); if (!r.ok) return fail(r); sfx('construir'); toast('Carretilla nueva: cada granjero lleva dos encargos por viaje', 3200); };
ACT.mejorar = () => { const r = L.upgradeBarn(S); if (!r.ok) return fail(r); sfx('construir'); toast('Granero mejorado'); views.get(S.ents.find(e => e.type === 'granero').id).pop = 1; };

// Edificios con producción
function openEnt(e) { sfx('clic'); openSheet(L.TYPES[e.type].name, () => entR(e)); }
function entR(e) {
  const T = L.TYPES[e.type];
  if (!S.ents.includes(e)) return '';
  const P = L.PRODUCERS[e.type];
  if (P) {
    const bees = e.type === 'colmena' ? L.bloomsNear(S, e) : 0, near = e.type !== 'colmena' && L.nearBees(S, e);
    return `<div class="card"><div class="row sp"><b>${e.type === 'colmena' ? 'Abejas' : T.name}</b><span class="row">${icon(P.out, 1)} listos: ${e.ready}/${P.max}</span></div><div class="bar2"><i style="width:${e.ready >= P.max ? 100 : Math.round(e.prog * 100)}%"></i></div><span class="muted">${e.type === 'colmena' ? `Da ${lower('miel')} cada ${fmtT(P.time)}. Con 3 o más girasoles, flores o frutales cerca (tiene ${bees}) da 50 % más rápido, y las abejas polinizan: esas plantas crecen 25 % más rápido.` : `Da ${P.n} ${lower(P.out)} cada ${fmtT(P.time)}, sin cuidados.${near ? ' Las abejas cercanas lo polinizan: da fruta 25 % más rápido.' : ' Si pones una colmena cerca, da fruta más rápido.'}`}</span><button class="btn g" data-a="recogerF" data-id="${e.id}" ${e.ready ? '' : 'disabled'}>Recoger</button></div>`;
  }
  if (e.type === 'estanque') {
    const need = Math.ceil(e.fish / L.FISH.perFood), st = e.prog === null ? 'Tienen hambre' : e.prog === -1 ? 'La comida va en camino' : `Crían: ${Math.round(e.prog * 100)} %`;
    return `<div class="card"><div class="row sp"><b>${e.fish} peces${e.gold ? ` y ${e.gold} dorado${e.gold > 1 ? 's' : ''}` : ''}</b><span class="muted">${st}</span></div><div class="bar2"><i style="width:${Math.min(100, e.fish / L.FISH.max * 100)}%"></i></div><span class="muted">Comen poco maíz (${need} por comida). Con cada comida crían en ${fmtT(L.FISH.time)}. Se venden solo los que pasan de ${L.FISH.min}. Cada pez que nace puede salir dorado: el dorado no se vende, se queda para siempre y suma 2 % de botín dorado en toda la granja.</span><div class="row"><button class="btn g" data-a="pescar" data-id="${e.id}" ${e.fish > L.FISH.min ? '' : 'disabled'}>Llevar ${Math.max(0, e.fish - L.FISH.min)} al granero</button><button class="btn" data-a="alimentar" data-id="${e.id}" ${e.prog === null && (S.inv.maiz || 0) >= need ? '' : 'disabled'}>Llevar comida (${need} ${icon('maiz', 1)})</button></div></div>`;
  }
  if (e.type === 'tienda' && !e.broken) return tiendaR();
  if (e.type === 'casita') return `<div class="card"><b>Aquí vive Chuy</b><span class="muted">Tu tercer granjero. Ayuda a Beto y Lupe a llevar insumos y a limpiar los criaderos en la noche.</span></div>`;
  if (e.broken) return `<div class="card"><b>Está en ruinas</b><span class="muted">${e.type === 'gallinero' ? 'Repáralo para tener gallinas que ponen huevos si les llevas trigo.' : e.type === 'tienda' ? 'Repárala para vender tus productos orgánicos: la gente del pueblo viene a comprarlos.' : 'Repáralo para moler trigo y hacer harina.'}</span><div class="row sp"><span>${S.level < T.lv ? `Se repara en el nivel ${T.lv}` : 'Listo para reparar'}</span><button class="btn" data-a="reparar" data-id="${e.id}" ${S.level >= T.lv && S.coins >= T.repair ? '' : 'disabled'}><i class="coin"></i> ${T.repair}</button></div></div>`;
  const A = L.ANIMALS[e.type];
  if (A) {
    const hungry = e.eggs.filter(x => x === null).length, cap = L.animalCap(S, e), F = nameOf(A.food).toLowerCase(), O = nameOf(A.out).toLowerCase();
    const bars = `<div class="hens">${e.eggs.map(x => x === -1 ? `<span class="hen wait" title="Comida en camino">…</span>` : x === null ? `<span class="hen hungry" title="Tiene hambre">!</span>` : `<span class="hen" style="--p:${Math.round(x * 100)}"></span>`).join('')}</div>`;
    return `<div class="card"><div class="row sp"><b>${e.hens} ${A.many}</b><span class="row">${icon(A.out, 1)} listos: ${e.ready}</span></div>${bars}<span class="muted">Cada ${A.one} come 1 ${F} y da ${O} en ${fmtT(A.time)}. Un granjero les lleva la comida desde el granero.</span><div class="row"><button class="btn g" data-a="recoger" data-id="${e.id}" ${e.ready ? '' : 'disabled'}>Recoger</button><button class="btn" data-a="alimentar" data-id="${e.id}" ${hungry && S.inv[A.food] ? '' : 'disabled'}>Llevar comida (${hungry} ${icon(A.food, 1)})</button></div></div><div class="card"><button class="btn g buyhen" data-a="gallina" data-id="${e.id}" ${e.hens < cap && S.coins >= A.price ? '' : 'disabled'}>Comprar ${A.one} · <i class="coin"></i> ${A.price}<small>${e.hens}/${cap}${cap < A.max ? ` · hasta ${A.max} desde el nivel ${A.earlyLv}` : ''}</small></button></div>`;
  }
  return makerR(e);
}
// Electricidad (nivel 8): molino, panadería y cocina sacan el doble por tanda; el recibo llega cada mañana del juego
function luzR(e) {
  const X = L.LUZ[e.type]; if (!X) return '';
  if (S.luz?.has?.[e.type]) return `<div class="card"><div class="row sp"><b>${X.name}</b><span class="need ${S.luz.off ? '' : 'ok'}">${S.luz.off ? 'Sin luz hoy' : 'Doble producción'}</span></div><span class="muted">Recibo de luz de cada mañana: <i class="coin"></i> ${L.luzBill(S)} en total. ${S.luz.off ? 'No alcanzó el dinero esta mañana: hoy trabaja normal y mañana vuelve a cobrar.' : 'Si no te alcanza, ese día trabaja sin luz, sin deudas.'}</span></div>`;
  return `<div class="card"><div class="row sp"><span><b>${X.name}</b><br><span class="muted">Doble producción por tanda. Recibo de luz: <i class="coin"></i> ${X.bill} cada mañana del juego.</span></span>${S.level < L.LUZ.lv ? `<span class="muted">Nivel ${L.LUZ.lv}</span>` : `<button class="btn q" data-a="luz" data-t="${e.type}" ${S.coins >= X.cost ? '' : 'disabled'}><i class="coin"></i> ${X.cost}</button>`}</div></div>`;
}
ACT.luz = d => { const r = L.buyLuz(S, d.t); if (!r.ok) return fail(r); sfx('logro'); toast(`${L.LUZ[d.t].name}: ahora saca el doble por tanda`, 3000); };
function makerR(e, note) {
  let first = true;
  const slots = [...e.queue.map(q => { let s; if (q.wait) s = 'insumos en camino'; else if (first) { first = false; s = `<span class="ring" style="--p:${Math.round(q.prog * 100)}"></span> ${fmtT((1 - q.prog) * L.RECIPES[q.rec].time)}`; } else s = 'en fila'; return `<span class="need">${icon(q.rec, 1)}${s}</span>`; }), ...e.done.map(d => `<span class="need ok">${icon(doneK(d), 1)}×${typeof d === 'string' ? L.batchOf(d) : d.n} listo</span>`)];
  while (slots.length < L.QUEUE_MAX) slots.push('<span class="need">vacío</span>');
  const recs = Object.entries(L.RECIPES).filter(([, r]) => r.at === e.type).map(([k, r]) => { const lock = S.level < r.lv || !L.cakeOk(S, k); return `<div class="card"><div class="row sp"><span class="row">${icon(k)}<b>${nameOf(k)}</b><span class="muted">${fmtT(r.time)} · ${(r.n || 1) > 1 ? `salen ${(r.n || 1) * (L.electric(S, e) ? 2 : 1)} · ${money(L.GOODS[k].price)} c/u` : `${L.electric(S, e) ? 'salen 2 · ' : ''}vale ${L.GOODS[k].price}`}${L.GOODS[k].org ? ' · orgánico' : ''}</span></span>${lock ? `<span class="muted">${S.level < r.lv ? `Nivel ${r.lv}` : 'Recetario'}</span>` : `<button class="btn" data-a="hacer" data-id="${e.id}" data-k="${k}" ${L.has(S, r.needs) && e.queue.length + e.done.length < L.QUEUE_MAX ? '' : 'disabled'}>Hacer</button>`}</div><div class="row">${needs(r.needs)}</div></div>`; }).join('');
  return `<div class="card"><b>Fila</b><div class="row">${slots.join('')}</div>${e.done.length ? `<button class="btn g" data-a="recogerP" data-id="${e.id}">Recoger ${e.done.length}</button>` : ''}<span class="muted">${note || 'Al pedir algo, un granjero trae los insumos del granero; empieza cuando llegan.'}</span></div>` + luzR(e) + recs;
}
ACT.reparar = d => { const e = L.ent(S, +d.id), r = L.repair(S, +d.id); if (!r.ok) return fail(r); sfx('construir'); setTimeout(() => sfx('logro'), 250); const p = wp(e, 1.5); burst(p, ['#ffc83d', '#c95a4c', '#fff4e0'], 22, 1.3); toast(`${L.TYPES[e.type].name} reparado`); };
ACT.recoger = d => { const e = L.ent(S, +d.id), r = L.collectEggs(S, +d.id); if (!r.ok) return fail(r); goldFx(e, r); sfx('cosecha'); flyTo(wp(e, 1), 'bGra', icon(r.out, 1), Math.min(4, r.n)); floatText(wp(e, 1.4), `+${r.n} ${icon(r.out, 1)}`); };
ACT.alimentar = d => { const e = L.ent(S, +d.id), r = L.feed(S, +d.id); if (!r.ok) return fail(r); sfx('carga'); const f = e.type === 'estanque' ? 'maiz' : L.ANIMALS[e.type].food; floatText(wp(e, 1.2), `${icon(f, 1)} ${r.n} en camino`, 'soft'); };
ACT.gallina = d => { const e = L.ent(S, +d.id), r = L.buyHen(S, +d.id); if (!r.ok) return fail(r); sfx(e.type === 'establo' ? 'mu' : e.type === 'corral' ? 'bee' : 'gallina'); };
ACT.hacer = d => { const r = L.queueRecipe(S, +d.id, d.k); if (!r.ok) return fail(r); sfx('clic'); };
ACT.recogerF = d => { const e = L.ent(S, +d.id), r = L.collectProd(S, +d.id); if (!r.ok) return fail(r); goldFx(e, r); sfx('cosecha'); flyTo(wp(e, 1.4), 'bGra', icon(r.out, 1), Math.min(4, r.n)); floatText(wp(e, 1.8), `+${r.n} ${icon(r.out, 1)}`); };
ACT.pescar = d => { const e = L.ent(S, +d.id), r = L.collectFish(S, +d.id); if (!r.ok) return fail(r); sfx('cosecha'); flyTo(wp(e, .6), 'bGra', icon('pescado', 1), Math.min(4, r.n)); floatText(wp(e, 1), `+${r.n} ${icon('pescado', 1)}`); };
function goldFx(e, r) { if (!r.gold) return; sfx('oro'); const p = wp(e, 1.6); floatText(p.clone().add(new THREE.Vector3(0, .6, 0)), `¡Botín dorado! +${r.coins} <i class="coin"></i>`, 'gold'); flyTo(p, 'cn', '<i class="coin"></i>', 5); burst(p, '#ffd23f', 18, 1.3); }
ACT.recogerP = d => { const e = L.ent(S, +d.id), r = L.collectGoods(S, +d.id); if (!r.ok) return fail(r); sfx('cosecha'); flyTo(wp(e, 1.5), 'bGra', icon(r.out[0], 1), r.out.length); floatText(wp(e, 2), r.out.map(k => icon(k, 1)).join('') + ` +${r.out.length}`); };

// Casa: instrucciones, logros y estadísticas
function openCasa(first) { sfx('clic'); if (!S.flags.casa) S.flags.casa = 1; const tb = [['como', 'Cómo se juega'], ['granja', 'Tu granja']]; if (S.level >= L.CAL.lv) tb.unshift(['alacena', 'Alacena']); if (S.level >= 7) tb.unshift(['cocina', 'Cocina']); openSheet('Tu casa', casaR, tb, first || (S.level >= 7 && S.flags.casa > 1 ? 'cocina' : 'como')); S.flags.casa = 2; }
const HOW = [
  ['trigo', 'Sembrar, regar y cosechar', 'Toca <b>Sembrar</b>, elige una semilla y toca una parcela vacía. Toca una planta que crece para regarla: crece al doble (el pozo se rellena solo). Toca lo maduro para cosecharlo. Mantén el dedo y arrastra para hacerlo en varias.'],
  ['harina', 'El granero', 'Lo que cosechas y produces se guarda en el granero. Arriba a la izquierda ves cuánto tienes de lo que piden los pedidos. Si se llena, vende lo que sobra o mejóralo.'],
  ['huevo', 'Beto y Lupe, tus granjeros', 'Viven en esta casa. Llevan caminando los insumos del granero al camión, al barco, al molino, a la panadería y a los animales. Lo que pides empieza cuando ellos llegan. Sembrar, regar y construir lo haces tú.'],
  ['zanahoria', 'Pedidos del camión', 'Abre <b>Pedidos</b> y toca Enviar cuando tengas lo que piden. Un granjero lo lleva al camión, el camión se detiene, lo carga y te paga.'],
  ['pastel', 'El barco de carga', 'Desde el nivel 2 repara el muelle (cuesta poco). El barco trae pedidos grandes: envía cada caja y, si completas todas, ganas estrellas. Arriba a la derecha ves cuándo llega.'],
  ['pan', 'Producir', 'Repara el gallinero y el molino, y construye la panadería, el establo y la quesería. Los animales comen trigo o maíz; el molino, la panadería, la quesería y tu cocina convierten insumos en productos orgánicos que valen más. El molino muele trigo para harina y caña para azúcar, que llevan los pasteles.'],
  ['miel', 'Criaderos', 'Las abejas dan miel y polinizan girasoles, flores y frutales cercanos. Los peces comen poco maíz y crían despacio; solo se venden los que pasan del mínimo. Las ovejas dan lana. En la noche los granjeros limpian cada criadero.'],
  ['manzana', 'Árboles frutales', 'El manzano, el naranjo y la vid dan fruta solos. La fruta va a mermeladas y jugos.'],
  ['mermelada_fresa', 'Tu tienda (desde el nivel 7)', 'Repárala en el nivel 7 y ponle el nombre que quieras. Pon a la venta tus productos orgánicos: la gente viene a comprarlos y paga más. De vez en cuando uno se pone de moda y se vende todo lo que tengas de él por 2 minutos. Con la tienda abierta vuelven los vecinos y los autos.'],
  ['pescado', 'Botín dorado', 'Cada cosecha y cada producto de animal o árbol tiene 2 % de salir dorado y valer 4 veces. Cada pez dorado que nace en tu estanque suma otro 2 %.'],
  ['ancla', 'El barco también vende', 'Mientras el barco espera su pedido, te vende insumos básicos, especias raras, adornos marineros (hasta 3 de cada uno) y mejoras como botas, fertilizante o un tractor. Nunca pide lo que vende en esa visita.'],
  ['huevo', 'El recetario de pasteles', 'Al minuto 15 llega un vendedor con el recetario. Cómpralo con poco oro y véndele 4 gallinas y 8 huevos: sin recetario no se pueden hornear pasteles.'],
  ['pastel', 'Festival de pasteles', 'Tu misión de la primera hora: repara el molino, construye la panadería, decora y lleva panes y pasteles. El pueblo viene a celebrar.'],
  ['calabaza', 'Calabazas y su concurso', 'Cada calabaza sale con su altura: mientras más alta, más vale. Sola crece más y junto a otras menos; un girasol al lado la agranda y la lavanda la achica. Guarda hasta 6 en la alacena. Al minuto 75 de juego hay concurso, y luego cada 60 min: tu calabaza gana una medalla con su lugar del 1 al 100.'],
  ['girasol', 'Decorar y subir de nivel', 'En <b>Construir</b> compras parcelas, edificios y decoración. La decoración da encanto, que sube lo que pagan los pedidos. Cada nivel desbloquea cultivos y edificios nuevos.'],
  ['col', 'Consejos', 'Se juega mejor en horizontal. Al cerrar el juego, tu granja se pausa y te espera: nada avanza hasta que vuelvas. Gira la vista con las flechas de la derecha y acerca con dos dedos.'],
];
function casaR(t) {
  if (t === 'cocina') return makerR(S.ents.find(e => e.type === 'casa'), 'En tu cocina preparas productos orgánicos. Un granjero trae los ingredientes del granero y sale humo de la chimenea mientras cocinas.');
  if (t === 'alacena') return `<div class="card how">${icon('calabaza')}<div><b>Cultivar calabazas grandes</b><span class="muted">Siembra una sola para que crezca más; junto a otras calabazas se hace más chica. Siémbrala junto a un girasol para agrandarla y junto a lavanda para achicarla. Las vecinas cuentan mientras la calabaza crece; el girasol y la lavanda, solo cuando ya maduraron, y el doble si hay abejas cerca. Lo demás es suerte.</span></div></div><div class="card"><b>Alacena · ${S.alacena.length}/${L.CAL.pantry} calabazas</b><span class="muted">Guarda aquí tus mejores calabazas para el concurso.</span><button class="btn g" data-a="calTabC">Abrir calabazas</button></div>`;
  if (t === 'como') return HOW.map(([ic, h, p]) => `<div class="card how">${icon(ic)}<div><b>${h}</b><span class="muted">${p}</span></div></div>`).join('') + `<div class="card"><div class="row sp"><span class="muted">¿Mejor en horizontal?</span><button class="btn q" data-a="horizontal">Pantalla completa horizontal</button></div></div>`;
  const st = S.stats;
  return `<div class="card"><b>Tu granja</b><div class="row" style="gap:14px"><span>Cosechas: ${st.harvests}</span><span>Doradas: ${st.golden}</span><span>Pedidos: ${st.orders}</span><span>Barcos: ${st.ships}</span><span>Monedas ganadas: ${st.coinsEarned}</span><span>Encanto: ${L.charm(S)} (+${Math.round(L.charmBonus(L.charm(S)) * 100)} % en pedidos)</span></div></div>
  <div class="card"><b>Logros (${S.logros.length})</b><div class="row">${S.logros.length ? S.logros.map(k => `<span class="need ok">${logroName(k)}</span>`).join('') : '<span class="muted">Aún no tienes logros. Cosecha algo.</span>'}</div></div>
  ${EN_GENESIS ? '<div class="card"><div class="row sp"><span class="muted">Cada 5 minutos de juego suman experiencia en Genesis</span><a class="btn q" href="/#salon" style="text-decoration:none">Volver a Genesis</a></div></div>' : ''}
  <div class="card gnow">${GRANJA_IC}<div class="gtx"><b>${S.granja ? esc(S.granja.nombre) : 'Granja sin nombre'}</b><span class="muted">${S.granja ? 'Guardada en Mis granjas' : `Al minuto 1:30 te pediremos su nombre para guardarla`}</span></div><button class="btn" data-a="misGranjas">Mis granjas</button></div>
  <div class="card"><div class="row sp"><span class="muted">${S.granja ? 'Empezar otra granja (esta sigue en Mis granjas)' : 'Empezar la partida desde cero'}</span><button class="btn q" data-a="reinicio">${resetArm ? '¿Seguro? Toca otra vez' : 'Granja nueva'}</button></div></div>`;
}
ACT.horizontal = () => goLandscape();
ACT.calTabC = () => openCalabazas('alacena');
const LOGROS = { recetario: 'Recetario de pasteles', calgigante: 'Calabaza gigante', concurso: 'Primer concurso de calabazas', top10: 'Top 10 del concurso', campeon: 'Campeón de calabazas', oro: 'Botín dorado', festival: 'Festival de pasteles', tienda: 'Primera venta en la tienda', mercado: 'Primera compra al barco', carretilla: 'Carretilla nueva', chuy: 'Llegó Chuy', pezdorado: 'Pez dorado', pescado: 'Primer pescado', lana: 'Primera lana', huevo: 'Primer huevo', leche: 'Primera leche', pedido: 'Primer pedido', pedido10: '10 pedidos', barco: 'Primer barco', deco: 'Primera decoración', r_muelle: 'Muelle reparado' };
const logroName = k => LOGROS[k] || (k.startsWith('h_') ? 'Primera cosecha de ' + nameOf(k.slice(2)).toLowerCase() : k.startsWith('r_') ? nameOf(k.slice(2)) + ' reparado' : k.startsWith('g_') ? 'Primera vez: ' + nameOf(k.slice(2)).toLowerCase() : L.ITEMS[k] ? 'Primera cosecha de ' + lower(k) : k);
let resetArm = false;
ACT.reinicio = () => { if (!resetArm) { resetArm = true; setTimeout(() => resetArm = false, 4000); return; } resetArm = false; nuevaGranja(); };

/* ============ Mis granjas: espacios con el nombre de cada granja ============ */
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GRANJA_IC = '<span class="gic"><svg viewBox="0 0 48 48"><circle cx="38" cy="10" r="6" fill="#ffd23f"/><path d="M4 42 Q24 34 44 42 V46 H4Z" fill="#7fc65a"/><path d="M9 40 V22 L24 11 L39 22 V40Z" fill="#d8492f"/><path d="M6 23 L24 9 L42 23" stroke="#fff4dc" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="18" y="27" width="12" height="13" fill="#fff4dc"/><path d="M18 27 L30 40 M30 27 L18 40" stroke="#d8492f" stroke-width="2"/><rect x="21" y="18" width="6" height="5" rx="1" fill="#fff4dc"/></svg></span>';
const SUGERIDOS = ['Rancho Girasol', 'La Querencia', 'Granja del Sol', 'El Huerto Feliz', 'Rancho Las Calabazas', 'Valle Dorado'];
const fmtJ = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min` : `${Math.max(1, Math.floor(s / 60))} min`;
let nombreLuego = 0, borrarArm = null, cambioArm = null;

function pedirNombre(renombrar) {
  if (!renombrar && S.granja) return;
  const sale = renombrar ? null : R.seQuitaria(ST, SAVE), sug = SUGERIDOS.filter(n => !R.lista(ST, SAVE).some(g => g.nombre.toLowerCase() === n.toLowerCase())).slice(0, 4);
  $('mcard').innerHTML = `<div class="gname">${GRANJA_IC}<h2>${renombrar ? 'Cambia el nombre de tu granja' : 'Ponle nombre a tu granja'}</h2>
    <div class="muted">${renombrar ? 'Así aparece en Mis granjas.' : 'Así queda guardada en Mis granjas y puedes volver a ella cuando quieras, aunque empieces otra.'}</div>
    <label class="gfield"><input id="gIn" maxlength="${R.LARGO}" placeholder="Mi granja" autocomplete="off" enterkeyhint="done" value="${renombrar ? esc(S.granja.nombre) : ''}"><span id="gCnt">0/${R.LARGO}</span></label>
    <div class="gsug">${sug.map(n => `<button class="gchip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    ${sale ? `<div class="gaviso">Ya tienes ${R.MAX} granjas guardadas. Al guardar esta se quita «${esc(sale.nombre)}», la que jugaste hace más tiempo.</div>` : ''}
    <div class="row" style="justify-content:center;gap:10px"><button class="btn q" id="mNo">${renombrar ? 'Cancelar' : 'Ahora no'}</button><button class="btn g" id="mOk" disabled>Guardar mi granja</button></div></div>`;
  $('modal').hidden = false; sfx('clic');
  const inp = $('gIn'), ok = $('mOk'), cnt = $('gCnt');
  const upd = () => { const n = R.limpiarNombre(inp.value); ok.disabled = !n; cnt.textContent = `${inp.value.length}/${R.LARGO}`; };
  inp.oninput = upd; upd();
  for (const b of $('mcard').querySelectorAll('.gchip')) b.onclick = () => { inp.value = b.dataset.n; upd(); sfx('clic'); };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !ok.disabled) ok.click(); };
  setTimeout(() => { if (!matchMedia('(pointer:coarse)').matches) inp.focus(); }, 80);
  $('mNo').onclick = () => { sfx('clic'); $('modal').hidden = true; if (!renombrar) { nombreLuego = performance.now() + 120000; toast('Sin nombre tu granja no se guarda en Mis granjas. Te lo pediremos en 2 minutos', 4000); } };
  ok.onclick = () => {
    const nombre = R.nombreLibre(ST, SAVE, inp.value, S.granja?.id); if (!nombre) return;
    S.granja = renombrar ? { ...S.granja, nombre } : { id: R.nuevoId(), nombre, creada: Date.now() };
    $('modal').hidden = true; save(); sfx('nivel'); burst(new THREE.Vector3(view.target.x, 2, view.target.z), ['#ffd23f', '#7fc65a', '#ffffff'], 30, 1.4);
    toast(renombrar ? `Ahora tu granja se llama «${esc(nombre)}»` : `«${esc(nombre)}» quedó guardada en Mis granjas`, 3500); renderSheet(); hud();
  };
}

function granjasR() {
  const ahora = Date.now(), l = R.lista(ST, SAVE, ahora), cur = S.granja?.id;
  const falta = Math.max(0, Math.ceil(R.MIN_SEG - (S.jugado || 0)));
  let h = `<div class="card ghead">${GRANJA_IC}<div class="gtx"><b>Tus granjas guardadas · ${l.length}/${R.MAX}</b><span class="muted">Cada granja con nombre se guarda ${NUBE?.conCuenta ? 'en tu cuenta' : 'en este teléfono'} ${R.DIAS} días desde la última vez que la juegas. Toca Jugar para volver a ella.</span></div></div>`;
  if (!cur) h += `<div class="card gslot sinn"><div class="glv q"><small>Nivel</small><b>${S.level}</b></div><div class="gtx"><b>Granja sin nombre</b><span class="muted">${falta ? `Es la que juegas ahora. Al minuto 1:30 le pones nombre para guardarla (faltan ${falta} s).` : 'Es la que juegas ahora. Ponle nombre para guardarla aquí.'}</span></div><button class="btn g" data-a="gNombre" ${falta ? 'disabled' : ''}>Ponerle nombre</button></div>`;
  for (const g of l) {
    const es = g.id === cur, n = es ? { ...g, nivel: S.level, monedas: Math.floor(S.coins), estrellas: S.stars, jugado: Math.floor(S.jugado || 0), at: ahora } : g;
    const dias = R.diasQuedan(n, ahora);
    h += `<div class="card gslot${es ? ' cur' : ''}"><div class="glv"><small>Nivel</small><b>${n.nivel}</b></div>
      <div class="gtx"><b>${esc(n.nombre)}${es ? ' <span class="gtag">Jugando</span>' : ''}</b>
        <span class="gst"><span><i class="coin"></i>${n.monedas}</span><span><i class="star"></i>${n.estrellas}</span><span>${fmtJ(n.jugado)} jugados</span></span>
        <span class="muted">${es ? 'Se guarda sola mientras juegas' : `Jugaste ${R.hace(ahora - g.at)} · se guarda ${dias === 1 ? '1 día' : dias + ' días'} más`}</span></div>
      <div class="gbt">${es ? `<button class="btn q" data-a="gRenombrar">Cambiar nombre</button>` : `<button class="btn g" data-a="gJugar" data-id="${g.id}">${cambioArm === g.id ? '¿Seguro? Toca otra vez' : 'Jugar'}</button><button class="btn q gdel" data-a="gBorrar" data-id="${g.id}">${borrarArm === g.id ? '¿Borrar? Toca otra vez' : 'Borrar'}</button>`}</div></div>`;
  }
  if (!l.length) h += `<div class="card gvacio"><b>Aún no tienes granjas guardadas</b><span class="muted">Juega 1 minuto y medio y ponle nombre a tu granja. Desde ahí se guarda aquí.</span></div>`;
  h += `<div class="card"><div class="row sp"><span class="muted">${cur ? 'Empezar otra granja. Esta sigue guardada aquí.' : 'Empezar otra granja desde cero.'}</span><button class="btn" data-a="gNueva">${cambioArm === 'nueva' ? '¿Seguro? Toca otra vez' : 'Granja nueva'}</button></div></div>`;
  return h;
}
function openGranjas() { sfx('clic'); borrarArm = cambioArm = null; openSheet('Mis granjas', granjasR); }
const armar = (v, set) => { set(v); setTimeout(() => { set(null); renderSheet(); }, 4000); };
// Cambiar de granja pierde la que juegas solo si no tiene nombre y ya jugaste en ella: entonces pide confirmar
const pierde = () => !S.granja && (S.jugado || 0) > 30;
ACT.misGranjas = () => openGranjas();
ACT.gNombre = () => pedirNombre();
ACT.gRenombrar = () => pedirNombre(true);
ACT.gBorrar = d => { if (borrarArm !== d.id) return armar(d.id, v => borrarArm = v); borrarArm = null; const g = R.lista(ST, SAVE).find(x => x.id === d.id); R.borrar(ST, SAVE, d.id); sfx('clic'); toast(`Borraste «${esc(g?.nombre || 'la granja')}»`); };
ACT.gJugar = d => {
  if (pierde() && cambioArm !== d.id) return armar(d.id, v => cambioArm = v); cambioArm = null;
  const t = R.cargar(ST, SAVE, d.id), p = L.leerPartida(t); if (!p) { toast('No se pudo abrir esa granja'); sfx('error'); return; }
  save(); cambiarA(p); toast(`De vuelta en «${esc(S.granja?.nombre || 'tu granja')}»`, 3000);
};
ACT.gNueva = () => { if (pierde() && cambioArm !== 'nueva') return armar('nueva', v => cambioArm = v); cambioArm = null; nuevaGranja(); };
function rehacer() { // vuelve a dibujar el mundo con la granja nueva
  queue.length = 0; $('modal').hidden = true;
  for (const v of [...views.values()]) destroyView(v); syncViews(); setPier(S.pier.broken); closeSheet();
  seed = 'trigo'; tutI = 0; playT = 0; nombreLuego = 0; applyDay(dayT); hud(); renderTray(); save();
}
function cambiarA(p) { aplicar(p); rehacer(); if (awayMsg > 60) toast('Tu granja te esperó: todo sigue como lo dejaste', 3500); }
function nuevaGranja() { save(); S = L.newGame(0); dayT = .12; rehacer(); toast('Granja nueva'); }
function inicioGranjas() { // en la pantalla de inicio: el nombre de tu granja y el botón de Mis granjas
  const st = $('start')?.firstElementChild, n = R.lista(ST, SAVE).length; if (!st) return;
  if (S.granja) st.querySelector('b').insertAdjacentHTML('afterend', `<em class="gcur">${esc(S.granja.nombre)} · nivel ${S.level}</em>`);
  if (!n) return;
  const b = document.createElement('button'); b.className = 'btn q gstart'; b.innerHTML = `${GRANJA_IC}Mis granjas · ${n}`;
  b.onclick = ev => { ev.stopPropagation(); begin(false); openGranjas(); };
  st.querySelector('.go').append(b);
}

// Construir
function openConstruir() { sfx('clic'); openSheet('Construir', construirR, [['campo', 'Campo'], ['edificio', 'Edificios'], ['deco', 'Decoración'], ['mover', 'Mover']]); }
function construirR(t) {
  if (t === 'mover') return `<div class="card"><b>Mover o quitar</b><span class="muted">Toca un objeto de tu granja y luego el lugar nuevo. La casa y el granero no se mueven.</span><button class="btn" data-a="modoMover">Empezar a mover</button></div>`;
  const list = Object.entries(L.TYPES).filter(([, T]) => T.cat === t);
  return `<div class="grid">` + list.map(([k, T]) => {
    const err = L.buyCheck(S, k), p = L.priceOf(S, k), lock = T.lv && S.level < T.lv;
    const price = p.stars ? `<i class="star"></i> ${p.stars}` : `<i class="coin"></i> ${p.coins}`;
    if (T.token) { const n = S.tokens[k] || 0; if (!n) return ''; return `<button class="cat" data-a="elegir" data-k="${k}"><b>${T.name}</b><small>Tienes ${n} · encanto +${T.charm}</small><small>${k === 'kiosco' ? 'Premio del festival' : 'Comprado al barco'}</small></button>`; }
    return `<button class="cat${err ? ' lock' : ''}" data-a="elegir" data-k="${k}"><b>${T.name}</b><small>${lock ? `Nivel ${T.lv}` : price}${T.charm ? ` · encanto +${T.charm}` : ''}</small>${k === 'parcela' ? `<small>${S.ents.filter(e => e.type === 'parcela').length}/${L.maxPlots(S.level, S)} parcelas</small>` : ''}${DESC[k] ? `<small>${DESC[k]}</small>` : ''}</button>`;
  }).join('') + `</div>`;
}
const DESC = { deposito: 'Guarda 4 cubetas más y se rellena solo', tinaco: 'El pozo se llena al doble y cada depósito guarda 2 más', panaderia: 'Hornea pan, pasteles, pays y tartas', establo: 'Vacas que comen maíz y dan leche', queseria: 'Hace mantequilla y queso con leche', casita: 'Llega Chuy, tu tercer granjero', colmena: 'Abejas: miel y polinizan plantas cercanas', estanque: 'Peces que comen maíz; los dorados se quedan', tienda: 'Vende productos orgánicos con tu nombre', corral: 'Ovejas que comen trigo y dan lana', manzano: 'Da manzanas solo', naranjo: 'Da naranjas solo', vid: 'Da uvas sola' };
ACT.elegir = d => { const err = L.buyCheck(S, d.k); if (err) { toast(err); sfx('error'); return; } closeSheet(); startPlace(d.k); };
ACT.modoMover = () => { closeSheet(); mode = 'mover'; sel = null; ghostClear(); renderBuild(); toast('Toca lo que quieras mover'); };

/* ============ Modo construir: fantasma en la cuadrícula ============ */
let mode = 'granja', sel = null, ghost = null, gType = null, gi = 0, gj = 0, grot = 0, foot = null;
const footMat = new THREE.MeshBasicMaterial({ color: 0x4caf50, transparent: true, opacity: .45, depthWrite: false });
function ghostClear() { if (ghost) { scene.remove(ghost); removeHalos(ghost); ghost = null; } if (foot) { scene.remove(foot); foot = null; } }
function ghostMake(type, e) {
  ghostClear(); gType = type;
  ghost = new THREE.Group(); MAKERS[type](ghost, e || { type, queue: [], done: [] }); scene.add(ghost);
  foot = new THREE.Mesh(G.quad, footMat); foot.position.y = .06; scene.add(foot);
}
function ghostUpdate() {
  if (!ghost) return;
  const [w, d] = L.footprint(gType, grot);
  ghost.position.set(gi + w / 2, .05, gj + d / 2); ghost.rotation.y = -grot * Math.PI / 2;
  foot.position.set(gi + w / 2, .06, gj + d / 2); foot.scale.set(w, 1, d);
  const ok = L.canPlace(S, gType, gi, gj, grot, sel?.id);
  footMat.color.set(ok ? 0x4caf50 : 0xe53935);
  const b = $('bOk'); if (b) b.disabled = !ok;
}
function startPlace(type) {
  mode = 'colocar'; sel = null; grot = 0; ghostMake(type);
  // empieza en el lugar libre más cercano al centro de la vista
  const [w, d] = L.footprint(type, 0); let best = null, bd = 1e9;
  for (let j = L.ZONA.j1; j >= L.ZONA.j0; j--) for (let i = L.ZONA.i0; i < L.ZONA.i1; i++) if (L.canPlace(S, type, i, j, 0)) { const dd = Math.hypot(i + w / 2 - view.target.x, j + d / 2 - view.target.z); if (dd < bd) { bd = dd; best = [i, j]; } }
  [gi, gj] = best || [Math.floor(view.target.x), Math.floor(view.target.z)];
  ghostUpdate(); renderBuild();
  toast('Toca el lugar donde lo quieres y luego Colocar');
}
function renderBuild() {
  const el = $('build');
  if (mode === 'granja') { el.hidden = true; return; }
  el.hidden = false;
  if (mode === 'mover' && !sel) { el.innerHTML = `<div class="lab pill">Toca un objeto para moverlo</div><button class="btn q" data-b="salir">Listo</button>`; return; }
  const p = mode === 'colocar' ? L.priceOf(S, gType) : null;
  el.innerHTML = `<div class="lab pill">${L.TYPES[gType].name}${p ? ` · ${p.stars ? `<i class="star"></i> ${p.stars}` : `<i class="coin"></i> ${p.coins}`}` : ''}</div>
   <button class="btn q" data-b="girar">Girar</button>
   ${mode === 'mover' && !L.TYPES[gType].repair && gType !== 'panaderia' ? `<button class="btn q" data-b="quitar">Quitar</button>` : ''}
   <button class="btn q" data-b="cancelar">Cancelar</button>
   <button class="btn g" id="bOk" data-b="ok">Colocar</button>`;
  ghostUpdate();
}
$('build').addEventListener('click', ev => {
  const b = ev.target.closest('[data-b]'); if (!b || b.disabled) return; const a = b.dataset.b; sfx('clic');
  if (a === 'girar') { grot = (grot + 1) % 4; ghostUpdate(); }
  if (a === 'cancelar') { if (mode === 'mover' && sel) { views.get(sel.id).g.visible = true; sel = null; ghostClear(); renderBuild(); return; } exitBuild(); }
  if (a === 'salir') exitBuild();
  if (a === 'quitar') { const r = L.remove(S, sel.id); if (!r.ok) return fail(r); ghostClear(); sel = null; syncViews(); renderBuild(); toast('Quitado: te devolvimos la mitad'); }
  if (a === 'ok') {
    if (mode === 'colocar') {
      const r = L.place(S, gType, gi, gj, grot); if (!r.ok) return fail(r);
      sfx('construir'); syncViews(); const v = views.get(r.ent.id); v.pop = 1; burst(wp(r.ent, .5), ['#e6c88e', '#a8743f', '#8cc84b'], 12, .8);
      if (gType === 'parcela' && !L.buyCheck(S, 'parcela')) { ghostUpdate(); renderBuild(); toast('Toca otro lugar para la siguiente parcela, o Cancelar'); }
      else exitBuild();
    } else {
      const r = L.move(S, sel.id, gi, gj, grot); if (!r.ok) return fail(r);
      sfx('construir'); syncViews(); views.get(sel.id).pop = 1; sel = null; ghostClear(); renderBuild();
    }
  }
  hud();
});
function exitBuild() { if (sel) { const v = views.get(sel.id); if (v) v.g.visible = true; } mode = 'granja'; sel = null; ghostClear(); renderBuild(); }

/* ============ Toque: cámara, toques, arrastrar para cosechar ============ */
const canvas = renderer.domElement, ptrs = new Map();
let moved = 0, downAt = 0, pressTimer = null, paint = null, paintSeen = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
function pick(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray; }
function entAt(x, y) { const r = pick(x, y).intersectObjects(pickables, false).find(o => o.object.userData.ent); return r ? { e: L.ent(S, r.object.userData.ent), hen: r.object.userData.hen } : null; }
function tileAt(x, y) { if (!pick(x, y).ray.intersectPlane(ground, hitP)) return null; return [Math.floor(hitP.x), Math.floor(hitP.z)]; }
canvas.addEventListener('pointerdown', ev => {
  canvas.setPointerCapture(ev.pointerId); ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (ptrs.size === 1) {
    moved = 0; downAt = performance.now(); paint = null;
    if (mode === 'granja') { const h = entAt(ev.clientX, ev.clientY); if (h?.e?.type === 'parcela') { clearTimeout(pressTimer); pressTimer = setTimeout(() => { if (moved < 10 && ptrs.size === 1) startPaint(h.e); }, 230); } }
  } else { clearTimeout(pressTimer); paint = null; }
});
canvas.addEventListener('pointermove', ev => {
  const p = ptrs.get(ev.pointerId); if (!p) return;
  const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
  if (ptrs.size === 1) {
    if (paint) { paintAt(ev.clientX, ev.clientY); }
    else { moved += Math.abs(dx) + Math.abs(dy); if (moved > 10) { clearTimeout(pressTimer); pan(dx, dy); } }
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y), a0 = Math.atan2(b.y - a.y, b.x - a.x);
    p.x = ev.clientX; p.y = ev.clientY;
    const [a2, b2] = [...ptrs.values()], d1 = Math.hypot(a2.x - b2.x, a2.y - b2.y), a1 = Math.atan2(b2.y - a2.y, b2.x - a2.x);
    view.zoomGoal = view.zoom = clamp(view.zoomGoal * d1 / d0, .8, 4.2);
    let da = a1 - a0; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; view.az -= da; view.azGoal = view.az; moved = 999; return;
  }
  p.x = ev.clientX; p.y = ev.clientY;
});
const endPtr = ev => {
  if (!ptrs.has(ev.pointerId)) return; ptrs.delete(ev.pointerId); clearTimeout(pressTimer);
  if (ptrs.size === 0) {
    if (paint) { paint = null; hud(); }
    else if (moved < 10 && performance.now() - downAt < 600) tap(ev.clientX, ev.clientY);
    view.azGoal = Math.round(view.az / (Math.PI / 4)) * (Math.PI / 4);
  }
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', ev => { ev.preventDefault(); view.zoomGoal = clamp(view.zoomGoal * Math.pow(1.0015, -ev.deltaY), .8, 4.2); }, { passive: false });
function pan(dx, dy) {
  const wpp = (2 * view.half) / cam.zoom / innerHeight;
  view.target.x += (-dx * Math.cos(view.az) - dy / Math.sin(view.el) * Math.sin(view.az)) * wpp;
  view.target.z += (dx * Math.sin(view.az) - dy / Math.sin(view.el) * Math.cos(view.az)) * wpp;
  view.target.x = clamp(view.target.x, L.ZONA.i0 - 2, L.ZONA.i1 + 2); view.target.z = clamp(view.target.z, L.ZONA.j0 - 1, 14);
}
$('rl').onclick = () => { view.azGoal += Math.PI / 2; sfx('clic'); };
$('rr').onclick = () => { view.azGoal -= Math.PI / 2; sfx('clic'); };
// Pausa: se guarda con la granja; en pausa nada avanza y solo se usan los menús
function pausaUI() { const on = !!S.pausa; $('pausa').classList.toggle('on', on); $('pausaTag').hidden = !on; $('pausa').setAttribute('aria-label', on ? 'Seguir' : 'Pausa'); $('pz1').style.display = on ? 'none' : ''; $('pz2').style.display = on ? '' : 'none'; }
$('pausa').onclick = () => { L.setPausa(S, !S.pausa); sfx('clic'); pausaUI(); save(); toast(S.pausa ? 'En pausa: nada avanza hasta que sigas' : 'Seguimos', 2000); };
const enPausa = () => { if (!S.pausa) return false; toast('En pausa: toca el botón de pausa para seguir'); sfx('error'); return true; };
for (const n of ['hacer', 'recogerP', 'recoger', 'alimentar', 'recogerF', 'pescar', 'entregar', 'cargar', 'regarTodo', 'cosecharTodo']) { const f = ACT[n]; if (f) ACT[n] = d => enPausa() ? undefined : f(d); }
$('snd').onclick = () => { if (!A.ctx) { audioStart(); setSound(true); return; } setSound(!A.on); };
$('bPed').onclick = () => { exitBuild(); openPedidos(); };
$('bGra').onclick = () => { exitBuild(); openGranero(); };
$('bCon').onclick = () => { exitBuild(); openConstruir(); };

function tap(x, y) {
  if (mode !== 'granja') {
    if (mode === 'mover' && !sel) {
      const h = entAt(x, y); if (!h?.e) return;
      if (L.TYPES[h.e.type].fixed) { toast('La casa y el granero no se mueven'); sfx('error'); return; }
      sel = h.e; gi = sel.i; gj = sel.j; grot = sel.rot; ghostMake(sel.type, sel); views.get(sel.id).g.visible = false; renderBuild(); return;
    }
    const t = tileAt(x, y); if (!t) return;
    const [w, d] = L.footprint(gType, grot); gi = t[0] - Math.floor((w - 1) / 2); gj = t[1] - Math.floor((d - 1) / 2); ghostUpdate(); sfx('clic'); return;
  }
  const r = pick(x, y);
  if (S.ship.phase === 'atracado' && r.intersectObject(ship, true).length) { openPedidos('barco'); return; }
  if (r.intersectObject(boardMesh, false).length) { openPedidos('camion'); return; }
  const fh = r.intersectObjects(pickables, false)[0];
  if (fh?.object.userData.farmer) { const v = farmerViews.get(fh.object.userData.farmer); sfx('toc'); floatText(v.g.position.clone().add(new THREE.Vector3(0, 1.4, 0)), farmerSay(fh.object.userData.farmer), 'soft'); return; }
  if (S.pier.broken && r.intersectObject(pier, true).length) { if (S.level >= L.PIER.lv) openPedidos('barco'); else { toast(`El muelle se repara en el nivel ${L.PIER.lv}`); sfx('error'); } return; }
  const h = entAt(x, y);
  if (h?.hen) { h.hen.hop = 1; const cow = h.hen.cow, sh = h.hen.sheep; sfx(sh ? 'bee' : cow ? 'mu' : 'gallina'); floatText(h.hen.g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, cow ? 1.1 : .8, 0)), sh ? '¡Beee!' : cow ? '¡Muu!' : '¡Cocó!', 'soft'); return; }
  if (h?.e) entTap(h.e);
}
function entTap(e) {
  const v = views.get(e.id);
  if (S.pausa && e.type !== 'parcela' && (e.done?.length || e.ready || (L.ANIMALS[e.type] && !e.broken))) { openEnt(e); return; } // en pausa solo se ven los menús
  switch (e.type) {
    case 'parcela': plotAct(e, plotKind(e)); break;
    case 'colmena': case 'manzano': case 'naranjo': case 'vid': if (e.ready) { ACT.recogerF({ id: e.id }); hud(); } else openEnt(e); break;
    case 'estanque': if (e.fish > L.FISH.min) { ACT.pescar({ id: e.id }); hud(); } else if (e.prog === null && (S.inv.maiz || 0) >= Math.ceil(e.fish / L.FISH.perFood)) { ACT.alimentar({ id: e.id }); hud(); } else openEnt(e); break;
    case 'tienda': if (e.broken) openEnt(e); else openTienda(); break;
    case 'casita': openEnt(e); break;
    case 'gallinero': case 'establo': case 'corral': if (e.broken) openEnt(e); else if (e.ready) { ACT.recoger({ id: e.id }); hud(); } else if (e.eggs.some(x => x === null) && S.inv[L.ANIMALS[e.type].food]) { ACT.alimentar({ id: e.id }); hud(); } else openEnt(e); break;
    case 'molino': case 'panaderia': case 'queseria': if (!e.broken && e.done.length) { ACT.recogerP({ id: e.id }); hud(); } else openEnt(e); break;
    case 'granero': if (e.done?.length) { ACT.recogerP({ id: e.id }); hud(); } else openGranero(); break;
    case 'casa': if (e.done?.length) { ACT.recogerP({ id: e.id }); hud(); } else openCasa(); break;
    case 'pozo': case 'deposito': case 'tinaco': toast(`Tienes ${S.water} de ${L.waterMax(S)} cubetas entre el pozo${L.nDepositos(S) ? ' y los depósitos' : ''}. Llega una cada ${Math.round(L.waterEvery(S) * 10) / 10} s${L.hasTinaco(S) ? ' con el tinaco' : ''}.`, 3200); sfx('regar'); break;
    default: if (v) v.pop = .8; sfx('toc'); toast(`${L.TYPES[e.type].name}${L.TYPES[e.type].charm ? ` · encanto +${L.TYPES[e.type].charm}` : ''}`);
  }
}
const calSc = h => clamp(.7 + (h - 15) / 50, .7, 2.6);
const plotKind = e => !e.crop ? 'sembrar' : e.prog >= 1 ? 'cosechar' : !e.watered ? 'regar' : 'info';
function plotAct(e, kind, quiet) {
  const p = wp(e, .5);
  if (kind !== 'info' && S.pausa) { if (!quiet) enPausa(); return false; }
  if (kind === 'cosechar') {
    const r = L.harvest(S, e.id); if (!r.ok) { if (!quiet) fail(r); return false; }
    const C = L.CROPS[r.crop]; burst(p, C.col, 7); sfx('cosecha');
    flyTo(p, 'bGra', icon(r.crop, 1), Math.min(3, r.n || 1)); floatText(p, (r.n || 1) > 1 ? `+${r.n} ${icon(r.crop, 1)}${r.xp ? ` · +${r.xp} XP` : ''}` : `+${r.xp} XP`, 'soft');
    if (r.partial && !quiet) toast('No cupo todo en el granero: lo demás espera en la parcela');
    if (r.cal) floatText(p.clone().add(new THREE.Vector3(0, 1, 0)), `${icon('calabaza', 1)} ${r.cal.h} cm · ${clsName(r.cal.cls)}`, r.cal.place <= 10 ? 'gold' : 'soft');
    if (r.gold) { sfx('oro'); floatText(p.clone().add(new THREE.Vector3(0, .6, 0)), `¡Dorada! +${r.coins} <i class="coin"></i>`, 'gold'); flyTo(p, 'cn', '<i class="coin"></i>', 5); burst(p, '#ffd23f', 18, 1.3); }
    return true;
  }
  if (kind === 'sembrar') {
    if (e.crop) return false;
    if ($('tray').hidden && !quiet && !plantedOnce) { $('tray').hidden = false; $('bSem').classList.add('on'); renderTray(); }
    const r = L.plant(S, e.id, seed); if (!r.ok) { if (!quiet) fail(r); return false; }
    plantedOnce = true; S.flags.planted = 1; sfx('sembrar'); if (!quiet) floatText(p, `−${L.CROPS[seed].seed} <i class="coin"></i>`, 'soft'); return true;
  }
  if (kind === 'regar') {
    const r = L.water(S, e.id); if (!r.ok) { if (!quiet) fail(r); return false; }
    S.flags.watered = 1; sfx('regar'); burst(p, '#7fd0ff', 6, .6); if (!quiet) floatText(p, e.cal && L.calWaters(e.cal.h) > 1 ? `Regada · esta calabaza pide ${L.calWaters(e.cal.h)} riegos` : 'Regada: crece al doble', 'soft'); return true;
  }
  if (kind === 'info' && !quiet) { sfx('toc'); views.get(e.id).cpop = .5; const tr = e.crop === 'calabaza' && L.calTrend(S, e); floatText(p, `${L.CROPS[e.crop].name}: ${fmtT((1 - e.prog) * L.cropTime(e) / 2)}${tr && tr !== 'mediana' ? ` · va para ${tr}` : ''}`, 'soft'); }
  return false;
}
let plantedOnce = false;
function startPaint(e) { const k = plotKind(e); if (k === 'info') return; paint = k; paintSeen = new Set([e.id]); plotAct(e, k, true); if (navigator.vibrate) try { navigator.vibrate(15); } catch (x) { } toast({ cosechar: 'Arrastra para cosechar', sembrar: 'Arrastra para sembrar', regar: 'Arrastra para regar' }[k], 1200); }
function paintAt(x, y) { const h = entAt(x, y); if (!h?.e || h.e.type !== 'parcela' || paintSeen.has(h.e.id)) return; paintSeen.add(h.e.id); if (plotKind(h.e) === paint) plotAct(h.e, paint, true); }

/* ============ Camión que viene a recoger, barco ============ */
// El camión solo aparece cuando hay un pedido: llega, se detiene, lo cargan y se va.
let truckGone = true, truckLoaded = 0, truckWasHere = false, nbr = null, tripVeh = 'camion';
function vehicles(dt, t) {
  for (const c of cars) {
    if (c === truck || c === orderCar) continue;
    c.g.position.x += c.dir * c.speed * dt;
    if (c.g.position.x > WORLD + 2) c.g.position.x = -WORLD - 2; if (c.g.position.x < -WORLD - 2) c.g.position.x = WORLD + 2;
    c.g.position.y = Math.abs(Math.sin(t * 9 + c.speed)) * .015;
  }
  // pedidos de vecinos: llega un vecino con su carretilla en vez del camión
  if (!nbr) { nbr = new THREE.Group(); const v = makeVillager(.31), b = makeBarrow(); b.scale.setScalar(1.25); b.position.z = .55; nbr.add(v, b); nbr.rotation.y = Math.PI / 2; nbr.visible = false; scene.add(nbr); }
  const RANK = { carretilla: 0, auto: 1, camion: 2 };
  if (truckGone && S.truck.t !== null) tripVeh = S.townSent.reduce((a, o) => RANK[L.vehOf(o)] > RANK[a] ? L.vehOf(o) : a, 'carretilla');
  const nbrMode = tripVeh === 'carretilla', carMode = tripVeh === 'auto';
  const tg = nbrMode ? nbr : carMode ? orderCar.g : truck.g, sp = nbrMode ? 1.8 : carMode ? 3.5 : 4;
  if (nbrMode) nbr.position.z = truck.g.position.z - .5;
  if (S.truck.t !== null) {
    const x = L.TRUCK_STOP - S.truck.t * sp; tg.position.x = x; truckGone = false; tg.visible = true;
    if (S.truck.t === 0 && !truckWasHere) { truckWasHere = true; sfx(nbrMode ? 'toc' : 'claxon'); }
    if (!nbrMode) { const loading = S.farmers.filter(f => f.st === 'hand' && S.truck.t === 0).reduce((a, f) => a + Math.floor(f.t / L.HAND * 3), 0); truckLoad(truckLoaded + loading); }
    tg.position.y = S.truck.t > 0 ? Math.abs(Math.sin(t * (nbrMode ? 12 : 9))) * (nbrMode ? .05 : .015) : 0;
  } else if (!truckGone) {
    tg.position.x += (nbrMode ? 1.6 : carMode ? 3.5 : 3) * dt; tg.position.y = Math.abs(Math.sin(t * (nbrMode ? 12 : 9))) * (nbrMode ? .05 : .015); truckWasHere = false;
    if (tg.position.x > WORLD + 3) { truckGone = true; truckLoaded = 0; truckLoad(0); }
  }
  if (truckGone) for (const m of [truck.g, orderCar.g, nbr]) { m.position.x = -WORLD - 8; m.visible = false; }
  const sh = S.ship; let x = 48;
  if (sh.phase === 'llegando') { const f = Math.min(1, sh.t / L.SHIP.arrive); x = lerp(48, PIER_X + .8, 1 - (1 - f) ** 2.2); }
  else if (sh.phase === 'atracado') x = PIER_X + .8;
  else if (sh.phase === 'zarpando') { const f = Math.min(1, sh.t / L.SHIP.leave); x = lerp(PIER_X + .8, -48, f * f); }
  ship.visible = sh.phase !== 'fuera';
  ship.position.set(x, -.55 + Math.sin(t * 1.3) * .05, 14.2); ship.rotation.z = Math.sin(t * 1.1) * .025;
  const cs = sh.order ? sh.order.rows.map(r => r.loaded ? 1 : 0).join('') : '';
  if (cs !== shipSig) { shipSig = cs; shipCargo(sh.order ? sh.order.rows : []); }
  rowboat.position.y = -.62 + Math.sin(t * 1.6) * .05; rowboat.rotation.z = Math.sin(t * 1.2) * .05;
  beam.userData.piv.rotation.y = t * .7; beam.material.opacity = Math.max(0, day.night - .2) * .38;
}
let shipSig = null;

/* ============ Eventos: nivel, logros, barco ============ */
const queue = [];
function events() {
  for (const ev of S.events) {
    if (ev.type === 'nivel') queue.push(ev);
    if (ev.type === 'logro') { setTimeout(() => { toast(`<b>Logro</b> · ${ev.name}`, 2800); sfx('logro'); }, 300); }
    if (ev.type === 'barco') { sfx('llega'); toast('Llega un barco de carga con un pedido grande'); }
    if (ev.type === 'atraca') sfx('atraca');
    if (ev.type === 'zarpa') sfx('zarpa');
    if (ev.type === 'entrega') {
      const p = new THREE.Vector3(L.TRUCK_STOP - .4, 1.3, 1.5); truckLoaded += 3;
      sfx('moneda'); flyTo(p, 'cn', '<i class="coin"></i>', 6); floatText(p, `+${ev.coins} <i class="coin"></i>`); if (ev.stars) flyTo(p, 'st', '<i class="star"></i>', 2);
      burst(p, ['#ffc83d', '#ff7aa8', '#7fd36b', '#4f86c6'], 14, 1);
    }
    if (ev.type === 'carga') {
      const p = ship.position.clone().add(new THREE.Vector3(0, 1.5, 0)); sfx('carga');
      setTimeout(() => sfx('moneda'), 120); flyTo(p, 'cn', '<i class="coin"></i>', 4); floatText(p, `+${ev.coins} <i class="coin"></i>`);
      if (ev.done) { flyTo(p, 'st', '<i class="star"></i>', ev.stars); burst(p, ['#ffc83d', '#ff7aa8', '#7fd36b', '#4f86c6'], 24, 1.4); toast(`¡Barco completo! +${ev.stars} estrellas`); }
    }
    if (ev.type === 'comida') { const e = L.ent(S, ev.at), v = e && views.get(e.id); if (v) { v.hens.forEach(h => h.hop = .7); sfx(e.type === 'establo' ? 'mu' : 'gallina'); } }
    if (ev.type === 'peces' && ev.gold) { const e = L.ent(S, ev.at); sfx('oro'); toast(`¡Nació un pez dorado! Botín dorado: ${Math.round(L.lootChance(S) * 100)} %`, 3500); if (e) burst(wp(e, .6), '#ffd23f', 20, 1); }
    if (ev.type === 'fiesta') { sfx('fiesta'); toast('¡Empieza el festival de pasteles! El pueblo viene a celebrar', 4000); startFest(); }
    if (ev.type === 'fiesta_fin') { endFest(); sfx('nivel'); toast(`Festival terminado: +${ev.coins} monedas, +${ev.stars} estrellas y el kiosco del festival en Construir`, 4500); flyTo(new THREE.Vector3(view.target.x, 1.5, view.target.z), 'cn', '<i class="coin"></i>', 8); }
    if (ev.type === 'fest_item') sfx('carga');
    if (ev.type === 'luz_recibo') toast(`Recibo de luz: −${ev.coins} <i class="coin"></i>. Hoy tus máquinas eléctricas sacan el doble`, 3000);
    if (ev.type === 'luz_corte') { sfx('error'); toast(`No alcanzó para el recibo de luz (${ev.coins}). Hoy tus máquinas trabajan sin luz, sin deudas`, 3500); }
    if (ev.type === 'calgrande' || ev.type === 'cal_fin') queue.push(ev);
    if (ev.type === 'venta') { const e = S.ents.find(x => x.type === 'tienda'); if (e) { const p = wp(e, 2.4); floatText(p, `${icon(ev.k, 1)}×${ev.q} +${ev.coins} <i class="coin"></i>`, ev.furor ? 'gold' : ''); sfx('moneda'); if (ev.furor) burst(p, ['#ff7a3d', '#ffd23f'], 12, 1); } }
    if (ev.type === 'furor') { sfx('logro'); toast(`<b>¡Furor por ${lower(ev.k)}!</b> Por 2 minutos se vende todo lo que pongas en tu tienda`, 5000); }
    if (ev.type === 'receta_llega') { sfx('llega'); toast('<b>Llegó un vendedor</b> con el recetario de pasteles. Ábrelo en Pedidos', 5000); }
    if (ev.type === 'receta_fin') { sfx('logro'); toast('<b>¡Tienes el recetario de pasteles!</b> Ya puedes hornear pasteles en la panadería', 5000); }
    if (ev.type === 'cal_anuncio') { sfx('logro'); toast(`<b>Concurso de calabazas</b> · empieza en ${fmtT(Math.round(ev.en / 60) * 60)}. Guarda tu mejor calabaza en la alacena`, 5000); }
    if (ev.type === 'cal_abre') { sfx('fiesta'); toast(`¡Empieza el concurso de calabazas! Elige tu calabaza en la alacena antes de ${fmtT(L.CAL.open)}`, 5000); }
    if (ev.type === 'insumo') { const e = L.ent(S, ev.at); if (e) { sfx('carga'); floatText(wp(e, 2.2), 'Insumos entregados', 'soft'); } }
  }
  S.events.length = 0;
  if (queue.length && $('modal').hidden) { const q = queue.shift(); if (q.type === 'nivel') showLevel(q); else if (q.type === 'calgrande') showCalGrande(q); else showCalFin(q); }
}
const MEDAL = (place, big) => `<svg viewBox="0 0 40 48" width="${big ? 74 : 40}" height="${big ? 88 : 48}"><path d="M12 2 L20 16 L28 2" stroke="#c0392b" stroke-width="6" fill="none"/><circle cx="20" cy="30" r="15" fill="${place <= 3 ? '#f2c14e' : place <= 10 ? '#cfd6dc' : place > 90 ? '#9b7fd1' : '#d0905a'}" stroke="#7a5a2a" stroke-width="2"/><text x="20" y="35" text-anchor="middle" font-size="${place >= 100 ? 11 : 14}" font-weight="800" fill="#3b2a1f">${place}º</text></svg>`;
function showCalGrande(ev) {
  sfx('oro'); const c = S.cals.find(x => x.id === ev.id);
  $('mcard').innerHTML = `<div class="muted">¡Cosechaste una calabaza ${clsName(ev.cls).toLowerCase()}!</div><h2>${ev.h} cm</h2><div class="muted">Guárdala en la alacena de tu casa para el concurso de calabazas.</div><div class="row" style="justify-content:center;gap:10px;margin-top:10px"><button class="btn q" id="mNo">Después</button><button class="btn g" id="mOk" ${c && S.alacena.length < L.CAL.pantry ? '' : 'disabled'}>${S.alacena.length < L.CAL.pantry ? 'Guardar en la alacena' : 'Alacena llena'}</button></div>`;
  $('modal').hidden = false; const p = new THREE.Vector3(view.target.x, 2, view.target.z); burst(p, ['#f28c28', '#ffd23f', '#ffffff'], 30, 1.4);
  $('mNo').onclick = () => { sfx('clic'); $('modal').hidden = true; };
  $('mOk').onclick = () => { $('modal').hidden = true; if (!c) return; const r = L.storeCal(S, c.id); if (!r.ok) return fail(r); sfx('moneda'); toast('Guardada en la alacena'); hud(); };
}
function showCalFin(ev) {
  if (ev.none) { toast(`Terminó el concurso de calabazas #${ev.n}. No inscribiste calabaza; el próximo es en 60 min`, 4500); return; }
  sfx('nivel'); const C = clsName(ev.cls);
  $('mcard').innerHTML = `<div class="muted">Concurso de calabazas #${ev.n}</div><div style="display:grid;place-items:center">${calabazaSVG({ lugar: ev.place, clase: ev.cls }, 110)}</div><h2>Lugar ${ev.place} de 100</h2><div class="muted">Tu calabaza ${C.toLowerCase()} de ${ev.h} cm ganó la medalla del ${ev.place}º lugar. Está en tu bolsa y la puedes vender por <i class="coin"></i> ${ev.value}${EN_GENESIS ? ' o pagar eso mismo para llevarla a tu perfil de Genesis como coleccionable' : ''}.</div><button class="btn g" id="mOk">Ver mi bolsa</button>`;
  $('modal').hidden = false; const p = new THREE.Vector3(view.target.x, 2, view.target.z); burst(p, ['#ffc83d', '#f28c28', '#7fd36b', '#ffffff'], 40, 1.6);
  $('mOk').onclick = () => { sfx('clic'); $('modal').hidden = true; openCalabazas('bolsa'); };
}

/* ============ Calabazas: granero, alacena, concurso y bolsa ============ */
let calSort = 'mayor';
const clsName = k => L.CAL_CLASSES.find(c => c.k === k)?.name || k;
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function openCalabazas(first) { exitBuild(); L.syncCals(S); sfx('clic'); openSheet('Calabazas', calR, [['granero', 'Granero'], ['alacena', 'Alacena'], ['concurso', 'Concurso'], ['bolsa', 'Bolsa'], ['tabla', 'Tamaños']], first); }
// Pasos para participar en el concurso de calabazas, en orden. tab: la pestaña de Calabazas donde se hace.
function pasosConcurso() {
  const K = S.concurso, inscrita = !!K.entry;
  return [
    { texto: 'Siembra y cosecha una calabaza', corto: 'Cosecha una calabaza', hecho: S.cals.length > 0 || S.alacena.length > 0 || inscrita, tab: null },
    { texto: 'Guárdala en la alacena (Calabazas › Granero › A la alacena)', corto: 'Guarda tu calabaza', hecho: S.alacena.length > 0 || inscrita, tab: 'granero' },
    { texto: 'Espera el anuncio: el concurso se anuncia 10 min antes de abrir', corto: 'Espera el anuncio', hecho: K.stage !== 'espera', tab: 'concurso' },
    { texto: `Inscríbela en la alacena antes de que cierre (queda abierto ${Math.round(L.CAL.open / 60)} min)`, corto: 'Inscribe tu calabaza', hecho: inscrita, tab: 'alacena' },
    { texto: 'Espera los resultados: la medalla llega a tu bolsa', corto: 'Espera los resultados', hecho: false, tab: 'concurso' },
  ];
}
const pasoConcurso = () => pasosConcurso().find(x => !x.hecho && x.tab && x.tab !== 'concurso') || null;
function calR(t) {
  const K = S.concurso;
  const head = c => `<span class="row">${icon('calabaza')}<span><b>${c.h} cm</b> · ${clsName(c.cls)}<br><span class="muted">Vale <i class="coin"></i> ${L.calValue(c.h)}</span></span></span>`;
  if (t === 'granero') {
    const list = [...S.cals].sort((a, b) => calSort === 'mayor' ? b.h - a.h : a.h - b.h);
    return `<div class="row sp"><span class="muted">${list.length} en el granero · alacena ${S.alacena.length}/${L.CAL.pantry}</span><button class="btn q" data-a="calOrden">${calSort === 'mayor' ? 'Mayor primero' : 'Menor primero'}</button></div>` +
      (list.map(c => `<div class="card"><div class="row sp">${head(c)}<span class="row"><button class="btn q" data-a="calVender" data-id="${c.id}">Vender</button><button class="btn g" data-a="calGuardar" data-id="${c.id}" ${S.alacena.length < L.CAL.pantry ? '' : 'disabled'}>A la alacena</button></span></div></div>`).join('') || `<div class="card muted">${S.level < L.CAL.lv ? `La calabaza se desbloquea en el nivel ${L.CAL.lv}.` : 'No tienes calabazas en el granero. Siembra una sola, junto a un girasol, para que crezca más.'}</div>`) +
      `<div class="muted">Los pedidos y las ventas del granero usan primero las calabazas más chicas. Las de la alacena no se gastan.</div>`;
  }
  if (t === 'alacena') {
    const list = [...S.alacena].sort((a, b) => b.h - a.h), can = K.stage !== 'espera';
    const slots = list.map(c => { const on = K.entry === c.id; return `<div class="card${on ? ' sent' : ''}"><div class="row sp">${head(c)}${on ? '<span class="need ok">Concursa</span>' : ''}</div><div class="row"><button class="btn${on ? ' q' : ' g'}" data-a="calConcursa" data-id="${c.id}" ${can ? '' : 'disabled'}>${on ? 'Quitar del concurso' : 'Inscribir'}</button><button class="btn q" data-a="calSacar" data-id="${c.id}">Al granero</button><button class="btn q" data-a="calVender" data-id="${c.id}">Vender</button></div></div>`; }).join('');
    const empty = Array.from({ length: L.CAL.pantry - list.length }, () => '<span class="need">vacío</span>').join('');
    return `<div class="card"><b>Alacena de tu casa · ${list.length}/${L.CAL.pantry}</b><span class="muted">Guarda aquí hasta ${L.CAL.pantry} calabazas para el concurso. ${can ? 'Inscribe una: concursa una por concurso.' : 'Podrás inscribir una cuando anuncien el concurso.'}</span>${empty ? `<div class="row">${empty}</div>` : ''}</div>` + slots;
  }
  if (t === 'concurso') {
    const left = K.next - S.now;
    const pasos = pasosConcurso(), sig = pasos.find(x => !x.hecho);
    const lista = S.level >= L.CAL.lv ? `<div class="card"><b>Cómo participar</b>${pasos.map((x, i) => `<span class="row"><span class="need${x.hecho ? ' ok' : ''}">${x.hecho ? '✓' : i + 1}</span><span class="${x.hecho ? 'muted' : ''}">${x.texto}</span></span>`).join('')}${sig && sig.tab && sig.tab !== 'concurso' ? `<button class="btn g" data-a="calTab" data-t="${sig.tab}">Siguiente paso: ${sig.corto}</button>` : ''}</div>` : '';
    const st = S.level < L.CAL.lv ? `Se abre cuando llegues al nivel ${L.CAL.lv} y puedas sembrar calabazas.` : K.stage === 'abierto' ? `¡En marcha! Los jueces dan resultados en ${mmss(L.CAL.open - K.t)}.` : K.stage === 'anunciado' ? `Empieza en ${mmss(left)}. Inscribe tu mejor calabaza desde la alacena.` : `El próximo concurso se anuncia en ${mmss(left - L.CAL.announce)} y empieza 10 min después.`;
    const e = S.alacena.find(x => x.id === K.entry);
    return lista + `<div class="card"><b>Concurso de calabazas${K.n ? ` #${K.n + 1}` : ''}</b><span class="muted">${st}</span>${e ? `<div class="row sp">${head(e)}<span class="need ok">Inscrita</span></div>` : K.stage !== 'espera' ? `<button class="btn g" data-a="calTab" data-t="alacena">Elegir en la alacena</button>` : ''}</div>` +
      `<div class="card"><b>Cómo se gana</b><span class="muted">Compiten 100 calabazas del pueblo. Tu lugar depende de la altura: mientras más alta, mejor lugar. El primer lugar es casi imposible (1 entre 10 millones). Las que concursan reciben una medalla con su lugar, que va a tu bolsa y puedes vender.</span></div>` +
      `<div class="card"><b>Primer concurso al minuto 75 de juego</b><span class="muted">Se anuncia al minuto 65 y se repite cada 60 min. Llevas ${mmss(S.now)} de juego.</span></div>`;
  }
  if (t === 'bolsa') {
    const m = [...S.medallas].sort((a, b) => a.place - b.place), v = x => L.medalValue(x.place);
    const quien = granjero(), dib = x => `<span class="calmed">${calabazaSVG({ lugar: x.place, clase: x.cls }, 64)}</span>`;
    const fila = x => `<span class="row">${dib(x)}<span><b>${x.place}º lugar</b> · concurso #${x.n}<br><span class="muted">${descripcionCalabaza({ lugar: x.place, altura: x.h, clase: x.cls, concurso: x.n, granjero: x.granjero || quien, granja: x.granja || S.granja?.nombre }).replace(/ \d+º lugar.*$/, '')}</span></span></span>`;
    const card = x => expPend === x.id
      ? `<div class="card sent">${fila(x)}<span class="muted">Pagas <i class="coin"></i> ${v(x)} de oro y la calabaza pasa a tu perfil de Genesis como coleccionable con su número. La podrás poner en tu repisa o vender en el Bazar. La medalla sale de tu bolsa.</span><div class="row"><button class="btn g" data-a="medExpOk" data-id="${x.id}" ${expBusy || S.coins < v(x) ? 'disabled' : ''}>${expBusy ? 'Llevando…' : `Pagar <i class="coin"></i> ${v(x)} y llevar`}</button><button class="btn q" data-a="medExpNo" ${expBusy ? 'disabled' : ''}>Cancelar</button></div></div>`
      : `<div class="card"><div class="row sp">${fila(x)}<span class="row"><button class="btn q" data-a="medVender" data-id="${x.id}">Vender · <i class="coin"></i> ${v(x)}</button>${EN_GENESIS ? `<button class="btn g" data-a="medExportar" data-id="${x.id}">A Genesis · <i class="coin"></i> ${v(x)}</button>` : ''}</span></div></div>`;
    const ex = (S.exportadas || []).slice().reverse();
    return `<div class="muted">Tus coleccionables. Las medallas valen más mientras más raro es el lugar, arriba o abajo.${EN_GENESIS ? ' Llévalas a tu perfil de Genesis pagando su valor en oro.' : ''}</div>` + (m.map(card).join('') || '<div class="card muted">Aún no tienes medallas. Inscribe una calabaza en el concurso.</div>') +
      (ex.length ? `<div class="card"><b>En tu perfil de Genesis</b>${ex.map(x => `<div class="row sp"><span class="row">${calabazaSVG({ lugar: x.place, clase: x.cls }, 40)}<span>${x.place}º lugar · ${x.h} cm</span></span><span class="muted">${x.codigo || ''}</span></div>`).join('')}<span class="muted">Ahí puedes ponerlas en tu repisa o venderlas en el Bazar, que guarda quién la tuvo y a qué precio.</span></div>` : '');
  }
  const rows = L.CAL_CLASSES.map(c => `<div class="row sp"><b>${c.name}</b><span>${c.h}</span><span class="muted">${c.p}</span><span class="muted">${c.from}º–${c.to}º</span></div>`).join('');
  const pl = [['1º', '0.00001 %'], ['2º', '0.001 %'], ['3º', '0.1 %'], ['4º', '1 %'], ['5º', '2 %'], ['6º', '3 %'], ['7º', '4 %'], ['8º', '5 %'], ['9º', '8 %'], ['10º', '10 %']].map(([a, b]) => `<span class="need">${a} · ${b}</span>`).join('');
  return `<div class="card"><b>Tamaños y rareza</b>${rows}<span class="muted">De referencia: una calabaza de pay mide unos 15 a 20 cm y una de tallar unos 25 a 35 cm. Las gigantes de verdad pesan de 70 kg a más de una tonelada.</span></div>` +
    `<div class="card"><b>Lugares del concurso</b><span class="muted">Para quedar en cada lugar, tu calabaza debe estar dentro del porcentaje más alto:</span><div class="row">${pl}</div><span class="muted">Del 11º al 90º es lo común (1 % cada lugar). Del 91º al 100º es igual de raro que arriba, pero con las más chicas.</span></div>` +
    `<div class="card"><b>Cómo cambiar su tamaño</b><span class="muted">Cuenta lo que hay en sus 4 lados mientras crece. Sola crece más; junto a otras calabazas, menos. Un girasol maduro la agranda y una lavanda madura la achica, el doble si hay abejas cerca. Lo demás es suerte. Las grandes tardan hasta 200 % más y piden más riegos.</span></div>`;
}
ACT.calOrden = () => { calSort = calSort === 'mayor' ? 'menor' : 'mayor'; sfx('clic'); };
ACT.calGuardar = d => { const r = L.storeCal(S, +d.id); if (!r.ok) return fail(r); sfx('moneda'); toast('Guardada en la alacena'); };
ACT.calSacar = d => { const r = L.unstoreCal(S, +d.id); if (!r.ok) return fail(r); sfx('clic'); };
ACT.calVender = d => { const r = L.sellCal(S, +d.id); if (!r.ok) return fail(r); sfx('moneda'); toast(`+${r.coins} monedas`); };
ACT.calConcursa = d => { const r = L.enterCal(S, +d.id); if (!r.ok) return fail(r); sfx(r.on ? 'logro' : 'clic'); if (r.on) toast('Inscrita en el concurso'); };
// Quién cultivó la calabaza: el nombre de tu cuenta de Genesis (o «ti» sin cuenta).
function granjero() { try { const s = JSON.parse(localStorage.getItem('genesis.sesion') || 'null'); return s?.perfil?.nombre_visible || 'ti'; } catch (e) { return 'ti'; } }
// Llevar la calabaza de una medalla a Genesis: confirma, Genesis la guarda en tu perfil y solo entonces se cobra el oro.
let expPend = null, expBusy = false;
ACT.medExportar = d => { const r = L.canExport(S, +d.id); if (!r.ok) return fail(r); expPend = +d.id; sfx('clic'); };
ACT.medExpNo = () => { expPend = null; sfx('clic'); };
ACT.medExpOk = d => { if (!expBusy) exportarMedalla(+d.id); };
async function exportarMedalla(id) {
  const c = L.canExport(S, id); if (!c.ok) { expPend = null; return fail(c); }
  expBusy = true; lastSheet = ''; renderSheet();
  try {
    const g = await import('/comun/genesis.js');
    if (!g.cuenta.actual()) { toast('Entra a tu cuenta de Genesis para llevar la calabaza a tu perfil', 3600); sfx('error'); return; }
    const r = await fetch('/api/progreso', { method: 'POST', headers: await g.cuenta.cabeceras(), body: JSON.stringify({ accion: 'querencia-exportar', clave: L.medalKey(c.m), lugar: c.m.place, altura: c.m.h, clase: c.m.cls, concurso: c.m.n, oro: c.cost, granja: S.granja?.nombre || null }) });
    const j = await r.json().catch(() => ({}));
    if (j && j.otraCuenta) { L.exportMedal(S, id, { codigo: j.codigo, gratis: true }); save(); toast('Esta calabaza ya está en el perfil de otra cuenta', 3600); sfx('error'); return; }
    if (!r.ok || !j.ok) { toast(j.error || 'No se pudo llevar. Inténtalo de nuevo.', 3600); sfx('error'); return; }
    const e = L.exportMedal(S, id, { codigo: j.codigo }); save();
    sfx('logro'); toast(j.repetida ? `Ya estaba en tu perfil · ${j.codigo}` : `¡En tu perfil de Genesis! ${j.codigo} · −${e.cost} <i class="coin"></i>`, 3600);
  } catch (e) { toast('Sin conexión. Tu medalla sigue en tu bolsa.', 3600); sfx('error'); }
  finally { expBusy = false; expPend = null; lastSheet = ''; renderSheet(); hud(); }
}
ACT.medVender = d => { const r = L.sellMedal(S, +d.id); if (!r.ok) return fail(r); sfx('moneda'); toast(`+${r.coins} monedas`); };
ACT.calTab = d => { tab = d.t; lastSheet = ''; };
ACT.abrirCal = () => openCalabazas();
function showLevel(ev) {
  sfx('nivel'); renderTray();
  const un = ev.unlocks.map(k => `<span>${icon(SVG[k] ? k : SVG[BICON[k]] ? BICON[k] : 'nuevo')}<i>${nameOf(k)}</i></span>`).join('');
  const plots = L.maxPlots(ev.level, S) - L.maxPlots(ev.level - 1, S);
  const extra = [plots > 0 ? `<span class="pz">+${plots} parcelas</span>` : '', ev.prize ? `<span class="pz"><i class="coin"></i> +${ev.prize.coins}</span><span class="pz"><i class="star"></i> +${ev.prize.stars}</span>` : ''].join('');
  $('mcard').innerHTML = `<div class="muted">¡Subiste de nivel!</div><h2>Nivel ${ev.level}</h2><div class="bar2" style="height:12px"><i id="lvbar" style="width:0;transition:width 1.1s ease"></i></div>${un ? `<b class="unt">Nuevo para ti</b><div class="unl">${un}</div>` : ''}${extra ? `<div class="pzr">${extra}</div>` : ''}<button class="btn g" id="mOk">Seguir</button>`;
  $('modal').hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => { const b = $('lvbar'); if (b) b.style.width = '100%'; }));
  const p = new THREE.Vector3(view.target.x, 2, view.target.z); burst(p, ['#ffc83d', '#ff7aa8', '#7fd36b', '#4f86c6', '#ffffff'], 40, 1.6);
  $('mOk').onclick = () => { sfx('clic'); $('modal').hidden = true; };
}

/* ============ Festival y clientes de la tienda ============ */
let festG = null, folks = [];
function festCenter() { return L.plazaCenter(); } // la plaza de eventos, fuera de tus cultivos
let plazaG = null, plazaRota = null;
function plazaSync() { const rota = !!S.plaza?.broken; if (plazaG && plazaRota === rota) return; if (plazaG) { scene.remove(plazaG); removeHalos(plazaG); } plazaG = makePlaza(L.PLAZA, rota); plazaRota = rota; scene.add(plazaG); }
ACT.plaza = () => { const r = L.repairPlaza(S); if (!r.ok) return fail(r); sfx('construir'); setTimeout(() => sfx('logro'), 250); const [x, z] = L.plazaCenter(), p = new THREE.Vector3(x, 1.5, z); burst(p, ['#ffc83d', '#ff7aa8', '#7fd36b'], 26, 1.3); toast('Plaza de eventos lista: aquí serán el festival y el concurso', 3200); closeSheet?.(); };
function startFest() {
  if (festG) return; const [cx, cz] = festCenter(); festG = makeFestival(cx, cz);
  for (let k = 0; k < 14; k++) { const g = makeVillager(k / 14 + .03); g.position.set(-WORLD + k * 1.2, 0, 1.6 + (k % 2) * .8); scene.add(g); folks.push({ g, t: rnd(6), ph: rnd(6), tx: cx + rnd(-3.5, 3.5), tz: cz + rnd(-3.5, 3.5), fest: true }); }
}
function endFest() { if (festG) { scene.remove(festG); festG = null; } for (const f of folks.filter(f => f.fest)) { f.leave = true; f.tx = -WORLD - 3; f.tz = 1.8; } }
let seller = null;
function sellerTick(dt, t) {
  const here = S.receta?.stage === 'aqui';
  if (here && !seller) { const g = new THREE.Group(), v = makeVillager(.88), b = makeBarrow(); b.scale.setScalar(1.2); b.position.set(.5, 0, .2); b.rotation.y = -.6; g.add(v, b); g.position.set(-WORLD, 0, 1.8); scene.add(g); seller = { g, ph: 1.3, leave: true }; }
  if (seller) { if (here) walkTo(seller, L.BOARD.i - .2, L.BOARD.j + 1.25, dt, t, true); else if (walkTo(seller, WORLD + 3, 1.8, dt, t)) { scene.remove(seller.g); seller = null; } }
}
let calG = null;
function startCal() {
  if (calG) return; const [cx, cz] = festCenter(), x = cx, z = cz - 1.2; calG = makeCalStage(x, z); calG.userData.x = x; calG.userData.z = z;
  for (let k = 0; k < 10; k++) { const g = makeVillager(k / 10 + .07); g.position.set(-WORLD + k * 1.2, 0, 1.6 + (k % 2) * .8); scene.add(g); folks.push({ g, t: rnd(6), ph: rnd(6), tx: x + rnd(-3, 3), tz: z + rnd(1.2, 3.5), cal: true }); }
}
function endCal() { if (calG) { scene.remove(calG); calG = null; } for (const f of folks.filter(f => f.cal)) { f.leave = true; f.tx = WORLD + 3; f.tz = 1.8; } }
const shopFolks = [];
function people(dt, t) {
  sellerTick(dt, t);
  if (S.concurso.stage === 'abierto' && !calG) startCal(); else if (S.concurso.stage !== 'abierto' && calG) endCal();
  if (S.fest.stage === 'fiesta' && !festG) startFest();
  // clientes que esperan en la tienda
  const shop = S.ents.find(e => e.type === 'tienda' && !e.broken), want = shop ? Math.min(3, Math.ceil(L.shopUnits(S) / 5) + (S.tienda.trend ? 1 : 0)) : 0;
  while (shopFolks.length < want) { const g = makeVillager(Math.random()); scene.add(g); g.position.set(-WORLD, 0, 1.8); const f = { g, ph: rnd(6), slot: shopFolks.length }; shopFolks.push(f); }
  while (shopFolks.length > want) { const f = shopFolks.pop(); folks.push({ g: f.g, leave: true, tx: WORLD + 3, tz: 1.8, ph: f.ph }); }
  if (shop) { const [x, z] = center(shop), [w, d] = L.footprint('tienda', shop.rot); shopFolks.forEach((f, k) => walkTo(f, x - .8 + k * .8, z + d / 2 + .8, dt, t, true)); }
  for (const f of [...folks]) {
    if (f.leave) { if (walkTo(f, f.tx, f.tz, dt, t)) { scene.remove(f.g); folks.splice(folks.indexOf(f), 1); } continue; }
    f.t -= dt; if (f.t < 0) { const [cx, cz] = festCenter(); f.t = rnd(3, 7); f.tx = cx + rnd(-3.5, 3.5); f.tz = cz + rnd(-3.5, 3.5); }
    walkTo(f, f.tx, f.tz, dt, t);
  }
}
function walkTo(f, x, z, dt, t, face) {
  const p = f.g.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
  if (d < .05) { p.y = 0; if (face) f.g.rotation.y = Math.PI; else f.g.rotation.y += Math.sin(t + f.ph) * dt * .3; return true; }
  const s = Math.min(d, (f.leave ? 2.2 : 1.1) * dt); p.x += dx / d * s; p.z += dz / d * s; p.y = Math.abs(Math.sin(t * 9 + f.ph)) * .05; f.g.rotation.y = Math.atan2(dx, dz); return false;
}

/* ============ Guía de los primeros pasos ============ */
const emptyPlot = () => S.ents.find(e => e.type === 'parcela' && !e.crop);
const ripePlot = () => S.ents.find(e => e.type === 'parcela' && e.crop && e.prog >= 1);
const growPlot = () => S.ents.find(e => e.type === 'parcela' && e.crop && e.prog < 1 && !e.watered);
const TUT = [
  { done: () => S.flags.tray || S.flags.planted, msg: 'Toca <b>Sembrar</b> para elegir la semilla', btn: 'bSem' },
  { done: () => S.flags.planted, msg: 'Toca una parcela vacía para sembrar', at: emptyPlot },
  { done: () => S.stats.harvests > 0, msg: 'Toca el trigo maduro para cosecharlo', at: ripePlot },
  { done: () => S.flags.watered || S.stats.orders > 0, msg: 'Toca una planta que crece para regarla: crece al doble', at: growPlot },
  { done: () => S.stats.orders > 0 || S.townSent.length > 0, msg: 'Cuando tengas lo que pide el camión, abre <b>Pedidos</b> y toca Enviar', btn: 'bPed' },
  { done: () => { const n = S.ents.filter(e => e.type === 'parcela').length; return n > 6 || n >= L.maxPlots(S.level, S); }, msg: 'Compra más parcelas en <b>Construir</b>', btn: 'bCon' },
  { done: () => S.level < 2 || !S.pier.broken, msg: 'Repara el muelle para que llegue el barco: cuesta poco', at: () => ({ pier: true }) },
  { done: () => S.level < 2 || !S.ents.find(e => e.type === 'gallinero').broken, msg: 'Ya puedes reparar el gallinero: tócalo', at: () => S.ents.find(e => e.type === 'gallinero') },
];
let tutI = 0;
function tutorial() {
  tutI = 0; while (tutI < TUT.length && TUT[tutI].done()) tutI++;
  const el = $('hint'), open = $('sheet').classList.contains('open') || !$('modal').hidden;
  const st = tutI < TUT.length && mode === 'granja' && !open ? TUT[tutI] : null;
  if (st) { const msg = `<i>${tutI + 1}</i><span>${st.msg}</span>`; if (el._m !== msg) { el.innerHTML = msg; el._m = msg; } el.style.opacity = 1; } else el.style.opacity = 0;
  for (const id of ['bSem', 'bPed', 'bCon']) $(id).classList.toggle('pulse', !!st && st.btn === id && !(id === 'bSem' && !$('tray').hidden));
  let target = null;
  if (st?.at) { const e = st.at(); if (e?.pier) target = new THREE.Vector3(PIER_X, .2, 8); else if (e) { const [x, z] = center(e); target = new THREE.Vector3(x, e.type === 'parcela' ? .1 : .2, z); } }
  else if (showCasa() && !open && mode === 'granja') { const c = S.ents.find(e => e.type === 'casa'); const [x, z] = center(c); target = new THREE.Vector3(x, 3.2, z + 1.6); }
  arrowTarget = target;
}
let arrowTarget = null;
function arrowAnim(t) {
  const ring = arrow.userData.ring;
  arrow.visible = ring.visible = !!arrowTarget;
  if (!arrowTarget) return;
  arrow.position.set(arrowTarget.x, arrowTarget.y + .75 + Math.abs(Math.sin(t * 3.2)) * .45, arrowTarget.z);
  ring.position.set(arrowTarget.x, Math.min(arrowTarget.y, .2) + .07, arrowTarget.z);
  const s = 1 + (t * 1.2 % 1) * .6; ring.scale.set(s, 1, s); ring.material.opacity = .85 * (1 - (t * 1.2 % 1));
}

/* ============ Pantalla horizontal ============ */
async function goLandscape() {
  const el = document.documentElement;
  try { if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { }
  try { if (screen.orientation?.lock) { await screen.orientation.lock('landscape'); return true; } } catch (e) { }
  if (innerWidth < innerHeight) toast('Gira tu teléfono. Si no gira, activa la rotación automática en los ajustes rápidos.', 4500);
  return false;
}
function orient() { document.body.classList.toggle('land', innerWidth > innerHeight && innerHeight < 560); }
addEventListener('resize', orient); orient();

/* ============ Bucle ============ */
addEventListener('resize', resize);
let quality = 'Alta'; setQuality(quality);
setPier(S.pier.broken);
syncViews(); hud(); renderTray(); applyDay(dayT); placeCam();
if (window.querenciaLista) window.querenciaLista(); else $('load')?.remove();
const begin = land => {
  if (!$('start')) return; $('start').remove(); audioStart(); setSound(true); started = true;
  if (land) goLandscape();
  if (awayMsg > 60) toast(S.pausa ? 'Tu granja te esperó. Está en pausa: toca el botón de pausa para seguir' : 'Tu granja te esperó: todo sigue como lo dejaste', 3500);
};
let started = false;
$('goLand').onclick = ev => { ev.stopPropagation(); begin(true); };
inicioGranjas();
$('start').onclick = () => begin(false);
const clock = new THREE.Clock();
let t = 0, frames = 0, fpsT = 0, fpsSum = 0, fpsN = 0, autoQ = true, slow = 0;
function loop() {
  const dt = Math.min(clock.getDelta(), .05); t += dt; uTime.value = t;
  L.tick(S, dt); events();
  if (EN_GENESIS && !S.pausa && !document.hidden && performance.now() - ultimoToque < 60000) { actSeg += dt; if (actSeg >= 300) reportarXP(); }
  dayT = S.day; applyDay(dayT);
  view.az += (view.azGoal - view.az) * Math.min(1, dt * 7); view.zoom += (view.zoomGoal - view.zoom) * Math.min(1, dt * 8); placeCam();
  syncViews(); updateViews(dt, t); farmers(dt, t); people(dt, t); vehicles(dt, t); arrowAnim(t); if (started) playT += dt;
  if (started && !document.hidden && !S.pausa) { S.jugado = (S.jugado || 0) + dt; if (!S.granja && S.jugado >= R.MIN_SEG && $('modal').hidden && mode === 'granja' && performance.now() > nombreLuego) pedirNombre(); }
  foamMesh.material.opacity = .4 + Math.sin(t * 1.3) * .18;
  for (const b of bits) if (b.life > 0) { b.life -= dt * 1.3; b.v.y -= 9 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * 6; b.m.rotation.y += dt * 4; b.m.scale.setScalar(.12 * Math.max(b.life, 0)); if (b.life <= 0) b.m.visible = false; }
  renderer.render(scene, cam);
  updateBubbles();
  slow += dt; if (slow > .25) { slow = 0; hud(); tutorial(); if (sheetR && !sheetDown) renderSheet(); }
  frames++; fpsT += dt;
  if (fpsT >= .5) { const f = frames / fpsT; $('fps').textContent = Math.round(f) + ' fps'; frames = 0; fpsT = 0; if (autoQ && t > 2 && t < 9) { fpsSum += f; fpsN++; } if (autoQ && t >= 9 && fpsN) { autoQ = false; if (fpsSum / fpsN < 42) { quality = 'Media'; setQuality(quality); toast('Bajé la calidad para que vaya más fluido'); } } }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__game = { R, ST, SAVE, pedirNombre, openGranjas, cambiarA, nuevaGranja, get S() { return S; }, L, tap, entTap, plotAct, views, farmerViews, ACT, openPedidos, openConstruir, openCasa, openCalabazas, startPlace, renderBuild, fixPier, setMode: m => mode = m, get mode() { return mode; }, get ghost() { return [gi, gj, grot]; }, setGhost: (i, j) => { gi = i; gj = j; ghostUpdate(); }, cam, view, setPlayT: v => playT = v, toScreen, truck };
