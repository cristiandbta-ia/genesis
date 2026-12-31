// Prueba de concepto · Banda en 3D: el público. Cada persona es un dibujo distinto (peinado, ropa y lo que trae en la mano)
// y se mueve por su cuenta. Miran al escenario (−z); unas voltean con sus amigos. Cada una es su propia malla: las que no se ven no se dibujan.
import { THREE, B, estrella, corazon, mz, TAU } from '../../comun/perfil3d/formas.js';
import { toon, contorno, pieza } from '../../comun/perfil3d/toon.js';

const NOCHE = '#2A1748', PIEL = ['#8A5238', '#C58558', '#E9B48A', '#6B3D2B', '#D79B6C', '#F2C9A2'], esq = { seg: 12, tapa: 8 }, chico = { seg: 7, tapa: 5 };
const P = (b, x, y, z, r, c, o = {}) => b.esf(r, r, r, x, y, z, c, { ...chico, ...o });
/* ---------- Peinados y sombreros. La cabeza es una bola de .27 en (0, 1.06, 0); la nuca da a +z ---------- */
const gorro = (b, c, o = 1) => b.esf(.295 * o, .285 * o, .295 * o, 0, 1.1, .035, c, esq);
const PELO = {
  largo(b, c) { gorro(b, c); b.esf(.27, .36, .15, 0, .86, .17, c, esq); for (const x of [-.12, 0, .12]) b.barra(x, 1.15, .3, x * 1.2, .62, .29, .035, mz(c, '#FFFFFF', .16), { m: 1, seg: 5 }); },
  coletas(b, c, d) { gorro(b, c); for (const s of [-1, 1]) { P(b, s * .29, 1.22, .06, .06, d); b.esf(.1, .2, .1, s * .37, 1.02, .08, c, { ...esq, gz: s * .3 }); P(b, s * .43, .84, .09, .05, c); } },
  trenza(b, c, d) { gorro(b, c); for (let k = 0; k < 5; k += 1) b.esf(.085 - k * .008, .075, .075, (k % 2 ? 1 : -1) * .012, .98 - k * .105, .27 - k * .008, k % 2 ? mz(c, '#FFFFFF', .14) : c, chico); P(b, 0, .47, .25, .04, d); },
  chongos(b, c, d) { gorro(b, c); for (const s of [-1, 1]) { P(b, s * .19, 1.37, .04, .125, c, esq); b.dona(.085, .025, s * .16, 1.3, .04, d, { rx: Math.PI / 2, rz: s * .5, a: 5, b: 12 }); } },
  afro(b, c, d) { b.esf(.4, .37, .37, 0, 1.18, .06, c, esq); for (let k = 0; k < 9; k += 1) { const a = k / 9 * TAU; P(b, Math.cos(a) * .3, 1.2 + Math.sin(a) * .26, .22, .12, k % 2 ? c : mz(c, '#FFFFFF', .1)); } b.placa(estrella(5, .08, .04), .03, .2, 1.36, .32, d, { m: 1 }); },
  cresta(b, c) { b.esf(.278, .272, .278, 0, 1.08, .012, '#4A2E45', esq); for (let k = 0; k < 6; k += 1) { const a = -.7 + k * .42; b.cono(.075, .25, 0, 1.08 + Math.cos(a) * .36, Math.sin(a) * .36, c, { rx: a, seg: 7, m: 1 }); } },
  corto(b, c, d) { gorro(b, c, .985); for (const [x, y, z] of [[-.1, 1.36, .02], [.05, 1.39, .05], [.17, 1.31, .04], [-.02, 1.3, .23]]) b.cono(.07, .15, x, y, z, mz(c, '#FFFFFF', .1), { seg: 6, rz: -x * 2, rx: z * 2 }); b.placa([[-.2, -.02], [.2, -.02], [.2, .02], [-.2, .02]], .02, 0, 1.02, .3, d); },
  gorra(b, c, d) { b.esf(.285, .2, .285, 0, 1, .02, '#3A2430', esq); b.domo(.305, .3, 0, 1.12, .01, c, { seg: 14, tapa: 6, m: 0 }); b.caja(.3, .03, .2, 0, 1.13, .34, d, { rx: .2, r: .01 }); P(b, 0, 1.42, .01, .035, d); },
  sombrero(b, c, d) { gorro(b, '#3A2430', .95); b.torno([[.47, .07], [.43, .015], [.3, 0], [.28, .02], [.25, .2], [.14, .32], [0, .33]], 0, 1.2, .02, c, { seg: 18 }); b.dona(.46, .022, 0, 1.268, .02, d, { rx: Math.PI / 2, a: 5, b: 22 }); b.dona(.272, .028, 0, 1.27, .02, d, { rx: Math.PI / 2, a: 5, b: 18 }); b.dona(.37, .012, 0, 1.215, .02, d, { rx: Math.PI / 2, a: 4, b: 20 }); },
  beanie(b, c, d) { b.esf(.28, .2, .28, 0, .98, .03, '#5B3524', esq); b.domo(.305, .34, 0, 1.12, .01, c, { seg: 14, tapa: 6 }); b.dona(.29, .045, 0, 1.13, .01, d, { rx: Math.PI / 2, a: 6, b: 18 }); P(b, 0, 1.49, .01, .085, CREMA, esq); },
  orejas(b, c, d) { PELO.largo(b, c); b.dona(.3, .02, 0, 1.1, 0, d, { a: 5, b: 16, arco: Math.PI }); for (const s of [-1, 1]) b.cono(.09, .17, s * .19, 1.4, 0, d, { seg: 4, rz: -s * .3 }); },
};
const CREMA = '#FFF1D6';
/* ---------- Ropa ---------- */
const ROPA = {
  playera(b, c, d) { b.torno([[0, 0], [.27, 0], [.27, .1], [.25, .4], [.2, .6], [.1, .72], [0, .74]], 0, .1, 0, c, { seg: 14 }); b.placa(estrella(5, .13, .06), .03, 0, .46, .225, d, { rx: -.12 }); },
  rayas(b, c, d) { b.torno([[0, 0], [.27, 0], [.27, .1], [.26, .2], [.255, .3], [.25, .4], [.22, .52], [.19, .6], [.1, .72], [0, .74]], 0, .1, 0, (s, k) => (k % 2 ? d : c), { seg: 14 }); },
  chamarra(b, c, d) { b.torno([[0, 0], [.29, 0], [.3, .08], [.28, .42], [.22, .62], [.12, .74], [0, .75]], 0, .1, 0, c, { seg: 14, m: 1 }); b.dona(.285, .035, 0, .15, 0, d, { rx: Math.PI / 2, a: 5, b: 18 }); b.placa(corazon(.13), .03, 0, .5, .235, d, { rx: -.14 }); },
  capucha(b, c, d) { b.torno([[0, 0], [.29, 0], [.3, .1], [.28, .42], [.22, .62], [.12, .74], [0, .75]], 0, .1, 0, c, { seg: 14 }); b.esf(.23, .13, .13, 0, .8, .17, mz(c, '#1A0F2E', .15), esq); b.placa([[-.03, .16], [.04, .16], [0, .04], [.07, .04], [-.04, -.18], [-.005, -.03], [-.07, -.03]], .03, 0, .44, .25, d, { rx: -.1 }); },
  mochila(b, c, d) { ROPA.playera(b, c, c); b.caja(.34, .4, .18, 0, .5, .28, d, { r: .07 }); b.caja(.24, .15, .06, 0, .42, .38, mz(d, '#FFFFFF', .2), { r: .025 }); P(b, .1, .6, .38, .035, CREMA); },
};
/* ---------- Manos: [lado, arriba?, qué trae] ---------- */
function brazo(b, s, alza, manga, piel, trae, luz) {
  const h = [s * .24, .68, 0]; const c = alza ? [s * .4, .92, -.06] : [s * .37, .44, -.04]; const m = alza ? [s * .36, 1.3, -.1] : [s * .22, .36, -.24];
  b.barra(...h, ...c, .072, manga, { m: 0, seg: 7 }); b.barra(...c, ...m, .056, piel, { m: 0, seg: 7 }); P(b, ...c, .07, manga); P(b, ...m, .078, piel); const [x, y, z] = m;
  if (trae === 'vara') { b.barra(x, y - .05, z, x + s * .1, y + .42, z - .03, .036, luz, { m: 3, seg: 6 }); b.barra(x - s * .015, y - .12, z, x + s * .01, y + .05, z, .042, CREMA, { m: 0, seg: 6 }); }
  if (trae === 'cel') { b.caja(.17, .3, .035, x, y + .14, z, '#33225C', { r: .02 }); b.caja(.145, .26, .012, x, y + .14, z + .022, '#CBE8E0', { r: .006, m: 3 }); b.caja(.06, .09, .012, x, y + .13, z + .03, luz, { r: .006, m: 3 }); }
  if (trae === 'letrero') { b.barra(x, y - .1, z, x, y + .3, z, .022, '#B5823A', { m: 0, seg: 5 }); b.caja(.62, .42, .03, x, y + .46, z, luz, { r: .02 }); b.placa(corazon(.24), .03, x, y + .47, z + .03, '#FF8463'); }
  if (trae === 'nota') { b.barra(x, y - .1, z, x, y + .28, z, .022, '#B5823A', { m: 0, seg: 5 }); b.cil(.25, .25, .03, x, y + .5, z, luz, { rx: Math.PI / 2, seg: 18 }); b.esf(.075, .055, .03, x - .05, y + .4, z + .03, NOCHE, chico); b.barra(x + .015, y + .4, z + .03, x + .015, y + .64, z + .03, .015, NOCHE, { m: 0, seg: 4 }); b.barra(x + .015, y + .64, z + .03, x + .11, y + .55, z + .03, .02, NOCHE, { m: 0, seg: 4 }); }
  if (trae === 'cuernos') for (const q of [-.045, .045]) b.barra(x + q, y, z, x + q * 1.3, y + .15, z, .024, piel, { m: 0, seg: 5 });
}
function cara(b, piel) { for (const s of [-1, 1]) { b.esf(.034, .05, .02, s * .1, 1.05, -.262, '#2A1230', chico); P(b, s * .165, .97, -.22, .035, mz(piel, '#FF8463', .5)); } b.barra(-.05, .955, -.262, 0, .935, -.268, .013, '#7A2B35', { m: 0, seg: 4 }); b.barra(0, .935, -.268, .05, .955, -.262, .013, '#7A2B35', { m: 0, seg: 4 }); }

// peinado, color, adorno | ropa, color, adorno | piel | mano izq., mano der. (null: abajo; '': arriba y vacía) | color de lo que trae
const GENTE = [
  ['coletas', '#C4573F', '#F0CF8E', 'rayas', '#4F9C86', '#F3E6CF', 2, 'vara', '', '#A9F0D2'],
  ['sombrero', '#D9A95B', '#C4573F', 'chamarra', '#7B4FA8', '#F0CF8E', 1, null, '', ''],
  ['afro', '#3A2030', '#F2B544', 'playera', '#D9694D', '#FFF1D6', 0, '', 'vara', '#FFD9A0'],
  ['trenza', '#2E1E33', '#63D4AA', 'mochila', '#C98BB0', '#4F7FA8', 4, 'cel', null, '#FF8463'],
  ['gorra', '#4F7FA8', '#F0CF8E', 'capucha', '#D8B25E', '#5B3A8A', 5, 'cuernos', null, ''],
  ['chongos', '#8A63C9', '#FF8463', 'playera', '#3F8C7A', '#F0CF8E', 3, '', '', ''],
  ['cresta', '#63C49C', '', 'chamarra', '#A8443A', '#FFF1D6', 2, 'cuernos', 'cuernos', ''],
  ['largo', '#6B3A22', '', 'rayas', '#B694F0', '#5B3A8A', 1, null, 'letrero', '#FFF1D6'],
  ['beanie', '#C4573F', '#F0CF8E', 'capucha', '#5573B0', '#F3E6CF', 0, 'vara', null, '#FFB59C'],
  ['orejas', '#E3B565', '#C98BB0', 'chamarra', '#4F9C86', '#FFD9A0', 5, 'cel', '', '#B694F0'],
  ['corto', '#40283A', '#C4573F', 'mochila', '#E0A24E', '#A8443A', 4, null, 'nota', '#F0CF8E'],
  ['trenza', '#B5653A', '#F0CF8E', 'playera', '#7B5FC7', '#A9F0D2', 5, 'vara', 'vara', '#D9C2FF'],
];
/** Devuelve { grupo, avanza(t, dt, fase, vida, animo) } */
export function publico(A) {
  const mat = toon(A); const lin = contorno(A, { g: .013, min: 1 }); const grupo = new THREE.Group(); const gente = [];
  const hecho = new Map(); const dibujo = (n, volteado) => { const id = `${n}${volteado}`; if (!hecho.has(id)) { const [pe, pc, pd, ro, rc, rd, pi, izq, der, luz] = GENTE[n]; const piel = PIEL[pi]; const b = new B({ jit: 0, ao: false }); b.cil(.09, .1, .16, 0, .82, 0, piel, { seg: 8 }); for (const s of [-1, 1]) { b.cil(.075, .075, .24, s * .11, .02, 0, '#3B2A5E', { seg: 7 }); b.esf(.09, .06, .13, s * .11, -.1, -.03, '#F3E6CF', chico); } ROPA[ro](b, rc, rd); b.esf(.27, .262, .262, 0, 1.06, 0, piel, esq); for (const s of [-1, 1]) P(b, s * .268, 1.04, 0, .055, piel); PELO[pe](b, pc, pd); brazo(b, -1, izq !== null, rc, piel, izq, luz); brazo(b, 1, der !== null, rc, piel, der, luz); if (volteado) cara(b, piel); hecho.set(id, b.geo()); } return hecho.get(id); };
  const azar = (k) => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); };
  for (let f = 0; f < 4; f += 1) for (let k = 0; k < 13; k += 1) {
    const i = f * 13 + k; let n = (k * 5 + f * 7) % GENTE.length; if (n === 1 && Math.abs(k - 6) < 3) n = 5; const mira = i % 6 === 2 ? (azar(i) < .5 ? 1 : -1) * 2.15 : 0; const p = pieza(dibujo(n, mira !== 0), mat, lin, { sombra: false, recibe: false });
    const q = { p, x: (k - 6) * .98 + (f % 2) * .49 + (azar(i) - .5) * .22, y: -1.42 - f * .02 + (azar(i + 50) - .5) * .06, ry: mira + (azar(i + 9) - .5) * .5, des: azar(i + 90) * .25, brinca: .05 + azar(i + 30) * .13, mece: .05 + azar(i + 70) * .08, lado: azar(i + 11) < .5 ? -1 : 1 };
    p.position.set(q.x, q.y, 3.75 + f * .85 + (azar(i + 40) - .5) * .2); p.scale.set(q.lado * (.98 + azar(i + 20) * .12), 1.05, 1); p.scale.x = Math.abs(p.scale.x); grupo.add(p); gente.push(q);
  }
  const piso = new B({ jit: 0, ao: false }); piso.caja(34, .1, 16, 0, -1.72, 10.6, '#35204F', { r: 0 }); for (let k = 0; k < 9; k += 1) piso.caja(34, .02, .05, 0, -1.665, 4 + k * 1.1, '#46305F', { r: 0 }); grupo.add(new THREE.Mesh(piso.geo(), mat));
  return { grupo, avanza(fase, vida, animo) { for (const q of gente) { const f = fase - q.des; q.p.position.y = q.y + Math.abs(Math.sin(f * Math.PI)) * q.brinca * vida * (.6 + animo); q.p.rotation.set(0, q.ry + Math.sin(f * Math.PI / 4 + q.x) * .12 * vida, Math.sin(f * Math.PI / 2) * q.mece * (.35 + vida * .65)); } } };
}
