// Tu personaje en 3D. Lee la misma configuración que guarda tu cuenta (los mismos números de comun/avatar.js),
// así que cualquier avatar de Génesis se arma aquí tal cual. Como en el dibujo plano, la sudadera con sombrero de mago se vuelve túnica.
import { THREE, B, organico, mete, sEl, sCa, une, mz, estrella, lerp, clamp, suave, TAU } from './formas.js';
import { ambiente, toon, contorno, figura } from './toon.js';
import { rostro, tonosPelo, tonosPiel, tonosTela } from './rostro.js';
import { PIELES, COLORES_PELO, normalizar, coloresDe, TUNICA, AMULETO } from '../avatar.js';

const ORO = '#F2B544', OROL = '#FFE28A', JADE = '#63D4AA', JADEL = '#C9F7E6', ACERO = '#B9C4DA', TINTA = '#170A2C', CREMA = '#F1E4D2', CORAL = '#FF8463';

/* ---------- Huesos: nombre, padre y lugar en la pose de reposo ---------- */
const Y0 = .915; // base de la cabeza
const LISTA = [['raiz', -1, 0, 0, 0], ['cadera', 0, 0, .47, 0], ['torso', 1, 0, .57, 0], ['cabeza', 2, 0, Y0, 0],
  ['brD', 2, -.17, .822, 0], ['coD', 4, -.203, .665, 0], ['maD', 5, -.214, .515, 0], ['brI', 2, .17, .822, 0], ['coI', 7, .203, .665, 0], ['maI', 8, .214, .515, 0],
  ['muD', 1, -.08, .45, 0], ['roD', 10, -.083, .25, 0], ['muI', 1, .08, .45, 0], ['roI', 12, .083, .25, 0],
  ['ca1', 2, 0, .85, -.1], ['ca2', 14, 0, .62, -.17], ['ca3', 15, 0, .37, -.24], ['go1', 3, 0, Y0 + .53, -.01], ['go2', 17, -.05, Y0 + .69, -.02], ['pe1', 3, 0, Y0 + .3, -.2], ['pe2', 19, 0, Y0 + .02, -.24]];
export const H = Object.fromEntries(LISTA.map((h, k) => [h[0], k]));
function esqueleto() {
  const L = LISTA.map(() => new THREE.Bone()), h = {};
  LISTA.forEach(([n, p, x, y, z], k) => { const b = L[k]; b.name = n; h[n] = b; if (p < 0) b.position.set(x, y, z); else { const q = LISTA[p]; b.position.set(x - q[2], y - q[3], z - q[4]); L[p].add(b); } });
  L[0].updateMatrixWorld(true); return { h, esq: new THREE.Skeleton(L) };
}
const pTronco = (x, y) => { const t = suave(.5, .64, y); return [H.cadera, 1 - t, H.torso, t]; };
const pBrazo = s => (x, y) => { const [b, c, m] = s < 0 ? [H.brD, H.coD, H.maD] : [H.brI, H.coI, H.maI], k = 1 - suave(.615, .715, y), q = 1 - suave(.5, .53, y); return [b, 1 - k, c, k * (1 - q), m, k * q]; };
const pPierna = s => (x, y) => { const [m, r] = s < 0 ? [H.muD, H.roD] : [H.muI, H.roI], k = 1 - suave(.2, .3, y); return [m, 1 - k, r, k]; };
const pFalda = f => (x, y) => { const k = f * (1 - suave(.1, .48, y)), t = suave(-.15, .15, x); return [H.cadera, 1 - k, H.muD, k * (1 - t), H.muI, k * t]; };
const pCapa = (x, y) => { const a = 1 - suave(.52, .74, y), c = 1 - suave(.27, .47, y); return [H.ca1, 1 - a, H.ca2, a * (1 - c), H.ca3, a * c]; };

/* ---------- Ayudas ---------- */
const cr = (F, v) => { const n = F.length - 1, q = clamp(v, 0, 1) * n, i = Math.min(n - 1, Math.floor(q)), t = q - i, a = F[Math.max(0, i - 1)], b = F[i], c = F[i + 1], d = F[Math.min(n, i + 2)]; return b.map((_, k) => { const A = a[k] ?? 0, Bb = b[k] ?? 0, C = c[k] ?? 0, D = d[k] ?? 0; return Bb + .5 * t * (C - A + t * (2 * A - 5 * Bb + 4 * C - D + t * (3 * (Bb - C) + D - A))); }); };
/** Volumen de cortes ovalados: filas [alto, radio x, radio z, corrimiento z], de abajo hacia arriba */
const cuerpo = (b, F, color, { nu = 22, nv, onda, ...o } = {}) => b.superficie(nu, nv || (F.length - 1) * 2, (u, v) => { const [y, rx, rz, zc = 0] = cr(F.map(f => [f[0], f[1], f[2], f[3] || 0]), v), a = u * TAU, k = onda ? onda(a, v) : 1; return [Math.sin(a) * rx * k, y, Math.cos(a) * rz * k + zc]; }, color, { cierra: true, ...o });
const enCuerpo = (F, a, v, d = 0) => { const [y, rx, rz, zc = 0] = cr(F.map(f => [f[0], f[1], f[2], f[3] || 0]), v), l = Math.hypot(Math.sin(a) / rx, Math.cos(a) / rz); return [Math.sin(a) * rx + Math.sin(a) / rx / l * d, y, Math.cos(a) * rz + zc + Math.cos(a) / rz / l * d]; };
const chispa4 = (R, r = R * .24) => estrella(4, R, r);
/** Lámina pegada a un punto, mirando hacia afuera */
const pega = (b, pts, p, c, { prof = .012, m = 0, incl = 0, giro = 0 } = {}) => b.placa(pts, prof, p[0], p[1], p[2], c, { ry: Math.atan2(p[0], p[2]), rx: incl, rz: giro, m, jit: 0 });

/* ---------- Cabeza ---------- */
const PF = [[-.018, 0], [-.013, .05], [.003, .099], [.036, .147], [.088, .19], [.16, .22], [.235, .232], [.305, .228], [.365, .207], [.415, .172], [.455, .118], [.479, .06], [.488, 0]];
const ancho = y => { let i = 1; while (i < PF.length - 1 && PF[i][0] < y) i++; const a = PF[Math.max(0, i - 2)], b = PF[i - 1], c = PF[i], d = PF[Math.min(PF.length - 1, i + 1)], t = clamp((y - b[0]) / (c[0] - b[0]), 0, 1); const m1 = (c[1] - a[1]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m2 = (d[1] - b[1]) / (d[0] - b[0] || 1) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t; return Math.max(0, (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m2); };
/** Punto de la cabeza a cierto giro y altura; vol lo separa de la piel */
const cab = (a, y, vol = 0) => { const w = ancho(y), c = Math.cos(a), kz = c > 0 ? .93 : lerp(.72, 1.02, suave(0, .22, y)), zc = lerp(.03, -.008, suave(-.02, .18, y)), p = [Math.sin(a) * w, y, c * w * kz + zc]; if (!vol) return p; const d = [p[0], p[1] - .25, p[2] + .008], l = Math.hypot(...d) || 1; return p.map((v, i) => v + d[i] / l * vol); };
const TOPE = .488;
function cabeza(b, piel) {
  b.hueso = H.cabeza; b.entra(0, Y0, 0);
  b.superficie(32, 18, (u, v) => { const s = v < .5 ? .5 * Math.pow(v * 2, 1.35) : 1 - .5 * Math.pow((1 - v) * 2, 1.35); return cab(u * TAU, lerp(-.018, TOPE, s)); }, piel.base, { cierra: true, m: 6 });
  for (const s of [-1, 1]) { b.esf(.034, .053, .03, s * .232, .2, -.012, piel.base, { gz: s * -.22, seg: 12, jit: 0 }); b.esf(.013, .03, .012, s * .25, .2, .012, piel.media, { gz: s * -.22, seg: 8, tapa: 6, jit: 0 }); }
  b.sale();
}

/* ---------- Cabello ---------- */
const deg = Math.PI / 180, gira = a => { a = (a % TAU + TAU) % TAU; return a > Math.PI ? a - TAU : a; };
const rayas = (p, n = 9, f = 0) => (u, v) => { const k = Math.sin(u * TAU * n + Math.sin(u * TAU * 3 + f) * 2 + f); return k > .72 && v > .3 && v < .82 ? p.luz : k < -.8 ? p.media : p.base; };
/** Casco de pelo: cubre la cabeza hasta un borde que cambia con el giro */
let tapado = false; // con sombrero, el pelo se aplasta de la frente para arriba
const casco = (b, p, vol, borde, { nu = 40, nv = 9, ris = .005, n = 11, color } = {}) => b.superficie(nu, nv, (u, v) => { const a = u * TAU, yb = borde(a), y = yb + ((tapado ? .44 : TOPE) - yb) * Math.sin(v * Math.PI / 2), q = v < .12 ? lerp(-.5, 1, Math.sin(v / .12 * Math.PI / 2)) : 1, t = tapado ? 1 - suave(.27, .335, y) : 1; return cab(a, y, lerp(.002, vol * q + ris * Math.sin(a * n * 2) * Math.sin(v * Math.PI), t)); }, color || rayas(p), { cierra: true });
/** Mechón pegado a la cabeza, de un punto a otro (giro en grados y altura) */
const mecha = (b, p, a0, y0, a1, y1, r, { v0 = .03, v1 = .045, c, m = .5, n = 6, plano = .72 } = {}) => { if (tapado) { if (y0 > .4 && Math.abs(gira(a0 * Math.PI / 180)) > 1) return; if (y0 > .3) { v0 = .0; y0 = Math.min(y0, .35); } if (Math.abs(a1) < 45) return; if (Math.abs(a1) < 62) { y1 += .02; r *= .9; } } const g = Math.PI / 180, P = t => { const a = lerp(a0, a1, t) * g, y = lerp(y0, y1, Math.pow(t, 1.15)); return cab(a, y, lerp(v0, v1, t) + Math.sin(t * Math.PI) * .018); }; b.mechon([P(0), P(.34), P(.68), P(1)], t => r * Math.pow(Math.sin(Math.min(1, .28 + t * .95) * Math.PI * .5 + (t > .5 ? (t - .5) * Math.PI * .98 : 0)), .8), c || p.base, { seg: 6, n, plano }); };
function cabello(b, tipo, p, piel, cubre) {
  b.hueso = H.cabeza; b.entra(0, Y0, 0); tapado = cubre;
  if (tipo === 0) { // corto
    casco(b, p, .032, a => { const g = Math.abs(gira(a)) / deg; return g < 62 ? .345 : g < 96 ? lerp(.33, .15, (g - 62) / 34) : lerp(.14, .06, suave(96, 150, g)); });
    [[-34, .43, -56, .235, .042], [-18, .45, -36, .262, .046], [2, .46, -14, .272, .047], [14, .455, 9, .262, .045], [26, .45, 31, .27, .045], [44, .43, 54, .24, .043]].forEach(([a, y, c, d, r], k) => mecha(b, p, a, cubre ? Math.min(y, .37) : y, c, d, r, { c: k % 3 === 1 ? mz(p.base, p.luz, .45) : p.base }));
    for (const s of [-1, 1]) { mecha(b, p, s * 72, .33, s * 77, .125, .04, { v1: .03 }); mecha(b, p, s * 92, .3, s * 101, .11, .038, { v1: .026, c: p.media }); }
    for (let k = -3; k <= 3; k++) mecha(b, p, 180 + k * 19, .2, 180 + k * 21, .012 + Math.abs(k) * .018, .036, { v1: .016, c: k % 2 ? p.media : p.base });
    if (!cubre) { b.mechon([[.0, .5, .0], [.0, .565, .02], [.045, .6, .035], [.1, .585, .04]], .042, p.base, { seg: 7, n: 9 }); b.mechon([[-.03, .5, -.02], [-.05, .55, -.02], [-.03, .585, .0]], .032, p.media, { seg: 6, n: 7 }); mecha(b, p, -96, .455, -118, .27, .042, { v0: .012, v1: .036 }); mecha(b, p, 100, .455, 122, .26, .042, { v0: .012, v1: .036 }); mecha(b, p, 180, .47, 174, .24, .05, { v0: .012, v1: .036 }); }
  } else if (tipo === 1) { // largo
    casco(b, p, .034, a => { const g = Math.abs(gira(a)) / deg; return g < 66 ? lerp(.4, .27, suave(0, 60, g)) : lerp(.25, .08, suave(66, 100, g)); });
    for (const s of [-1, 1]) { mecha(b, p, s * 5, .45, s * 52, .215, .055, { c: s < 0 ? mz(p.base, p.luz, .3) : p.base }); mecha(b, p, s * 26, .44, s * 72, .13, .05, { c: p.media }); }
    b.hueso = (x, y) => { const k = 1 - suave(Y0 - .02, Y0 + .24, y), q = 1 - suave(.62, Y0, y); return [H.cabeza, 1 - k, H.pe1, k * (1 - q), H.pe2, k * q]; };
    b.superficie(26, 14, (u, v) => { const f = (.5 - u) * Math.PI * 1.18, y = lerp(-.4, .3, v), w = lerp(.19, .262, suave(-.4, .2, y)) * (1 + .03 * Math.sin(u * TAU * 5) * (1 - v)), q = v < .06 ? .7 : 1; return [Math.sin(f) * w * q, y + .03 * Math.sin(u * TAU * 4) * (1 - v), -Math.cos(f) * w * .92 * q - .02 - (1 - v) * .02]; }, (u, v) => Math.sin(u * TAU * 6) > .75 ? p.luz : Math.sin(u * TAU * 6) < -.7 ? p.media : p.base, { grosor: .03, dentro: p.sombra });
    for (const s of [-1, 1]) { b.hueso = (x, y) => { const k = 1 - suave(Y0 + .02, Y0 + .2, y); return [H.cabeza, 1 - k * .6, H.torso, k * .6]; }; b.mechon([[s * .235, .2, .05], [s * .255, .02, .09], [s * .235, -.14, .13], [s * .2, -.3, .15], [s * .175, -.36, .15]], t => .05 * Math.pow(Math.sin(Math.min(1, .35 + t) * Math.PI * .5 + (t > .65 ? (t - .65) * 4.2 : 0)), .8), p.base, { seg: 8, n: 14 }); }
  } else if (tipo === 2) { // coleta
    casco(b, p, .032, a => { const g = gira(a) / deg, h = Math.abs(g); return h < 60 ? lerp(.33, .3, (g + 60) / 120) : h < 96 ? lerp(.3, .17, (h - 60) / 36) : lerp(.16, .07, suave(96, 150, h)); });
    [[-30, .44, -58, .25, .05], [-30, .455, -30, .285, .055], [-26, .46, 4, .285, .055], [-18, .465, 36, .275, .055], [-6, .465, 62, .25, .05]].forEach(([a, y, c, d, r], k) => mecha(b, p, a, cubre ? Math.min(y, .37) : y, c, d, r, { c: k % 2 ? mz(p.base, p.luz, .35) : p.base }));
    for (const s of [-1, 1]) mecha(b, p, s * 78, .3, s * 82, .11, .038);
    const y = cubre ? .2 : .33; b.dona(.045, .018, .205, y, -.14, CORAL, { ry: Math.PI / 2 - .6, rz: 0, jit: 0 });
    b.hueso = (x, yy) => { const k = 1 - suave(Y0 + .02, Y0 + y, yy); return [H.cabeza, 1 - k, H.pe1, k * .6, H.pe2, k * .4]; };
    b.mechon([[.2, y, -.13], [.3, y + .03, -.2], [.355, y - .08, -.23], [.33, y - .24, -.22], [.35, y - .36, -.2]], t => .072 * Math.pow(Math.sin(Math.min(1, .3 + t * 1.1) * Math.PI * .5 + (t > .55 ? (t - .55) * 3.3 : 0)), .75), (t, s) => s > .5 && s < .72 ? p.luz : s < .2 ? p.media : p.base, { seg: 10, n: 16 });
  } else if (tipo === 3) { // mohicano
    casco(b, p, .008, a => { const g = Math.abs(gira(a)) / deg; return g < 60 ? .36 : g < 96 ? lerp(.34, .16, (g - 60) / 36) : lerp(.15, .07, suave(96, 150, g)); }, { ris: 0, color: () => mz(piel.base, p.base, .55) });
    if (!cubre) [[.12, .42, .17, .55, .062], [.08, .45, .14, .64, .074], [.02, .465, .07, .7, .082], [-.045, .47, -.02, .7, .084], [-.11, .45, -.12, .655, .08], [-.16, .405, -.21, .57, .072], [-.2, .335, -.27, .44, .06], [-.21, .25, -.27, .31, .046]].forEach(([z, y, z1, y1, r], k) => b.mechon([[k % 2 ? .016 : -.016, y - .035, z], [k % 2 ? .03 : -.03, lerp(y, y1, .5), lerp(z, z1, .35)], [k % 2 ? .035 : -.03, y1, z1]], t => r * Math.pow(1 - t, .62), k % 2 ? p.base : mz(p.base, p.luz, .4), { seg: 8, n: 9 }));
  } else if (tipo === 4) { // rizado
    casco(b, p, .025, a => { const g = Math.abs(gira(a)) / deg; return g < 60 ? .33 : g < 96 ? lerp(.32, .14, (g - 60) / 36) : lerp(.13, .05, suave(96, 150, g)); }, { ris: 0 });
    const R = [[-58, .27, .06], [-36, .31, .062], [-13, .33, .064], [11, .33, .064], [34, .31, .062], [57, .27, .06], [-80, .18, .062], [80, .18, .062], [-84, .07, .05], [84, .07, .05], [-104, .27, .068], [104, .27, .068], [-128, .18, .066], [128, .18, .066], [-150, .08, .06], [150, .08, .06], [180, .1, .066], [-155, .27, .07], [155, .27, .07], [180, .33, .074], [-112, .12, .058], [112, .12, .058]];
    if (!cubre) R.push([-75, .37, .068], [75, .37, .068], [-45, .41, .068], [-15, .43, .07], [17, .43, .07], [47, .41, .068], [-115, .39, .07], [115, .39, .07], [180, .44, .074], [-140, .41, .07], [140, .41, .07], [0, .485, .07], [90, .47, .066], [-90, .47, .066]);
    R.forEach(([a, y, r], k) => { const q = cab(a * deg, y, .045), g = q.map((v, i) => v - [0, .25, -.008][i]), l = Math.hypot(...g); b.bola(r, ...q, k % 3 ? p.base : mz(p.base, p.media, .6), { seg: 10, tapa: 8, jit: 0 }); const e = q.map((v, i) => v + g[i] / l * r * .9), rx = -Math.asin(g[1] / l), ry = Math.atan2(g[0], g[2]); b.dona(r * .5, r * .14, ...e, k % 2 ? p.media : p.luz, { rx, ry, arco: TAU * .72, a: 5, b: 12, jit: 0 }); });
  } else if (tipo === 5) casco(b, p, .013, a => { const g = Math.abs(gira(a)) / deg; return g < 58 ? .355 : g < 92 ? lerp(.34, .15, (g - 58) / 34) : lerp(.14, .06, suave(92, 150, g)); }, { ris: .002, n: 20 });
  else if (tipo === 6) { // flequillo
    casco(b, p, .038, a => { const g = Math.abs(gira(a)) / deg; return g < 60 ? .272 + .008 * Math.cos(a * 14) : g < 74 ? lerp(.265, .03, suave(60, 74, g)) : lerp(.015, -.02, suave(74, 130, g)) + .008 * Math.cos(a * 16); }, { nu: 72, nv: 16, n: 9 });
    for (const s of [-1, 1]) mecha(b, p, s * 70, .28, s * 72, .0, .042, { v1: .05 });
  } else { // chongo
    casco(b, p, .024, a => { const g = Math.abs(gira(a)) / deg; return g < 62 ? .365 - .0008 * g : g < 94 ? lerp(.315, .15, (g - 62) / 32) : lerp(.14, .06, suave(94, 150, g)); }, { ris: .004, n: 13 });
    if (!cubre) { b.dona(.058, .02, 0, .5, -.03, CORAL, { rx: Math.PI / 2, jit: 0 }); b.esf(.098, .085, .095, 0, .575, -.03, p.base, { jit: 0 }); b.tubo(Array.from({ length: 22 }, (_, k) => { const a = k * .5, r = .012 + k * .0036; return [Math.cos(a) * r, .575 + Math.sin(a) * r, .066 - r * .45]; }), .007, p.media, { seg: 5, m: 0, jit: 0 }); }
    for (const s of [-1, 1]) b.mechon([[s * .222, .3, .06], [s * .25, .2, .07], [s * .243, .1, .07], [s * .225, .05, .075]], .02, p.base, { seg: 6, n: 9 });
  }
  b.sale();
}

/* ---------- Sombreros ---------- */
const CUBREN = [2, 3, 4, 5];
function lentes(b) { b.hueso = H.cabeza; b.entra(0, Y0, 0); const c = '#6A4B94'; for (const s of [-1, 1]) { b.dona(.095, .0098, s * .106, .199, .222, c, { ry: s * .26, a: 6, b: 24, m: 1, jit: 0 }); b.tubo([[s * .199, .212, .196], [s * .232, .214, .11], [s * .243, .212, .0]], .009, c, { seg: 5, m: 0, jit: 0 }); } b.tubo([[-.022, .212, .243], [0, .222, .249], [.022, .212, .243]], .0105, c, { seg: 5, m: 0, jit: 0 }); b.sale(); }
/** Ala de sombrero: disco con caída y canto redondo */
const ala = (b, y, r0, r1, f, color, dentro, { nu = 36, nv = 5, g = .016 } = {}) => b.superficie(nu, nv, (u, v) => { const a = u * TAU, r = lerp(r1, r0, v); return [Math.sin(a) * r, y + f(a, 1 - v), Math.cos(a) * r]; }, color, { cierra: true, grosor: g, dentro });
function mago(b, c) {
  const t = tonosTela(c); b.hueso = H.cabeza; b.entra(0, Y0, 0, -.1, 0, 0);
  ala(b, .338, .22, .425, (a, q) => { const l = Math.sin(a) ** 2; return -.115 * q * q * l + .012 * q * (1 - l) + .02 * Math.sin(a * 3 + .6) * q * q; }, t.base, mz(t.media, TINTA, .25));
  const E = [[0, .33, 0], [0, .43, -.004], [0, .53, -.012], [-.02, .625, -.02], [-.07, .69, -.022], [-.15, .7, -.018], [-.225, .645, -.01]], R = [.262, .212, .163, .117, .08, .05, .012], cv = new THREE.CatmullRomCurve3(E.map(p => new THREE.Vector3(...p))), tg = new THREE.Vector3(), q = new THREE.Vector3(), l = new THREE.Vector3(), w = new THREE.Vector3();
  const pos = (u, v, d = 0) => { const a = u * TAU; cv.getPoint(v, q); cv.getTangent(v, tg); w.set(0, 0, 1).addScaledVector(tg, -tg.z).normalize(); l.crossVectors(tg, w).normalize(); const r = cr(R.map(x => [x]), v)[0] * (1 + .03 * Math.sin(v * 22 + Math.cos(a) * 1.3) * suave(.2, .5, v)) + d; return [q.x + l.x * Math.sin(a) * r + w.x * Math.cos(a) * r, q.y + l.y * Math.sin(a) * r + w.y * Math.cos(a) * r, q.z + l.z * Math.sin(a) * r + w.z * Math.cos(a) * r]; };
  b.hueso = (x, y) => { const k = suave(Y0 + .46, Y0 + .6, y), s = suave(.03, .13, -x) * k; return [H.cabeza, 1 - k, H.go1, k - s, H.go2, s]; };
  b.superficie(24, 18, (u, v) => pos(u, v), (u, v) => t.base, { cierra: true });
  b.superficie(24, 3, (u, v) => { const q = v < .5 ? v * 3 * .03 : 1 - (1 - v) * 3 * .03; return pos(u, lerp(.02, .15, q), v < .01 || v > .99 ? -.006 : .013); }, ORO, { cierra: true, m: 2 });
  b.hueso = H.cabeza; b.placa(estrella(5, .064, .031), .026, 0, .5, .178, ORO, { rx: -.38, m: 2, jit: 0 }); b.placa(estrella(5, .04, .02), .012, 0, .5025, .191, OROL, { rx: -.38, jit: 0 });
  for (const [u, v, r, k] of [[.085, .47, .026, JADE], [.93, .3, .024, OROL], [.4, .4, .03, OROL], [.55, .5, .026, JADE], [.68, .32, .03, OROL], [.27, .36, .022, OROL]]) { const p = pos(u, v, .004), n = pos(u, v, .1), d = n.map((z, i) => z - p[i]), L = Math.hypot(...d); b.hueso = v > .45 ? H.go1 : H.cabeza; b.placa(chispa4(r), .008, ...p, k, { rx: -Math.asin(d[1] / L), ry: Math.atan2(d[0], d[2]), m: 3, jit: 0 }); }
  b.hueso = H.go2; b.barra(-.225, .645, -.01, -.232, .555, -.008, .0055, ORO, { jit: 0, seg: 5 });
  const luna = []; for (let k = 0; k <= 16; k++) { const a = lerp(-2.25, 2.25, k / 16) + Math.PI; luna.push([Math.cos(a) * .046, Math.sin(a) * .046]); } for (let k = 16; k >= 0; k--) { const a = lerp(-1.95, 1.95, k / 16) + Math.PI; luna.push([.02 + Math.cos(a) * .042, Math.sin(a) * .042]); } b.placa(luna, .018, -.226, .515, -.008, JADE, { m: 3, jit: 0, rz: .25 });
  b.sale();
}
function sombrero(b, tipo, c, hayVol) {
  const t = tonosTela(c); if (!tipo) return; if (tipo === 5) return mago(b, c);
  b.hueso = H.cabeza; b.entra(0, Y0, 0);
  const domo = (vol, borde, color, o = {}) => b.superficie(44, 12, (u, v) => { const a = u * TAU, yb = borde(a), y = yb + (TOPE - yb) * Math.sin(v * Math.PI / 2); return cab(a, y, vol + (o.ris ? o.ris * Math.cos(a * o.n) * Math.sin(Math.min(1, v * 1.4) * Math.PI) : 0)); }, color, { cierra: true, m: o.m || 0 });
  if (tipo === 1) { // audífonos
    b.tubo(Array.from({ length: 19 }, (_, k) => { const a = lerp(-1.62, 1.62, k / 18); return [Math.sin(a) * .295, .235 + Math.cos(a) * .31, -.02]; }), .02, '#2A2140', { seg: 8, m: 1, jit: 0 }); b.mechon(Array.from({ length: 9 }, (_, k) => { const a = lerp(-.66, .66, k / 8); return [Math.sin(a) * .305, .235 + Math.cos(a) * .322, -.02]; }), q => .034 * Math.pow(Math.max(.02, Math.sin(Math.PI * clamp(q, .01, .99))), .28), t.base, { seg: 9, n: 14 });
    for (const s of [-1, 1]) { b.cil(.086, .086, .05, s * .268, .19, -.015, '#2A2140', { rz: Math.PI / 2, seg: 22, jit: 0 }); b.esf(.05, .09, .09, s * .3, .19, -.015, t.base, { m: 1, jit: 0, seg: 18 }); b.dona(.045, .009, s * .338, .19, -.015, t.luz, { ry: Math.PI / 2, a: 6, b: 18, m: 3, jit: 0 }); }
  } else if (tipo === 2 || tipo === 3) { // gorras
    const f = tipo === 2 ? 1 : -1; domo(.05, a => f > 0 ? .3 - .035 * Math.cos(a) * -1 - .02 : .3, (u) => { const k = Math.abs(Math.sin(u * TAU * 3)); return k < .06 ? t.sombra : Math.floor(u * 6) % 2 ? t.base : mz(t.base, t.media, .35); });
    b.superficie(22, 6, (u, v) => { const a = (u - .5) * 2.1, r = lerp(.45, .2, v), k = Math.cos(a), x = Math.sin(a) * lerp(.28, .25, v), z = (Math.pow(Math.max(0, k), .8) * r + .02) * f; return [f > 0 ? x : -x, .328 - .085 * (1 - v) * (.4 + Math.sin(a) ** 2 * 1.1), z]; }, t.base, { grosor: .02, dentro: t.sombra }); b.bola(.024, 0, .545, -.01, t.media, { seg: 10, tapa: 8, jit: 0 });
    if (f > 0) { b.cil(.056, .056, .016, 0, .43, .235, '#FFFDF6', { rx: Math.PI / 2 - .5, seg: 24, jit: 0 }); b.entra(0, .434, .247, -.5, 0, 0); b.tubo(Array.from({ length: 15 }, (_, k) => { const a = lerp(.75, TAU - .02, k / 14); return [Math.cos(a) * .03, Math.sin(a) * .03, 0]; }).concat([[.004, 0, 0]]), .0085, '#7A55B5', { seg: 6, m: 0, jit: 0 }); b.sale(); }
    else { b.tubo(Array.from({ length: 11 }, (_, k) => { const a = lerp(-.62, .62, k / 10); const p = cab(a, .335, .062); return p; }), .019, t.media, { seg: 6, m: 0, jit: 0 }); for (const k of [-.2, 0, .2]) { const p = cab(k, .335, .078); b.bola(.0095, ...p, ORO, { seg: 6, tapa: 5, jit: 0 }); } }
  } else if (tipo === 4) { // gorro de lana
    domo(.056, () => .33, (u) => Math.cos(u * TAU * 18) < -.55 ? t.media : t.base, { ris: .007, n: 18 }); b.superficie(48, 6, (u, v) => { const a = u * TAU, y = lerp(.265, .37, v), k = Math.sin(clamp(v, .001, .999) * Math.PI); return cab(a, y, .046 + .028 * Math.pow(k, .5) + .005 * Math.cos(a * 22)); }, (u) => Math.cos(u * TAU * 22) < -.4 ? t.sombra : t.media, { cierra: true });
    b.bola(.075, 0, .575, -.01, '#FFF4E4', { seg: 14, jit: 0 }); for (let k = 0; k < 11; k++) { const a = k * 2.4, y = 1 - (k + .5) / 11 * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)); b.bola(.034, Math.cos(a) * r * .062, .575 + y * .062, -.01 + Math.sin(a) * r * .062, k % 3 ? '#FFF4E4' : '#EBD9CF', { seg: 8, tapa: 6, jit: 0 }); }
  } else if (tipo === 6) { // banda ninja
    b.superficie(48, 5, (u, v) => { const a = u * TAU, y = lerp(.295, .355, v); return cab(a, y, .05 + .024 * Math.max(0, Math.cos(a)) + .012 * Math.sin(clamp(v, .001, .999) * Math.PI)); }, t.base, { cierra: true });
    b.superficie(14, 5, (u, v) => { const a = lerp(-.52, .52, u), y = lerp(.282, .368, v); return cab(a, y, .092 + .004 * Math.sin(v * Math.PI)); }, ACERO, { m: 2, grosor: .024 }); b.placa(chispa4(.03, .009), .01, 0, .325, .313, '#3A4256', { jit: 0, rx: -.1 }); for (const s of [-1, 1]) b.bola(.0085, ...cab(s * .4, .325, .097), '#3A4256', { seg: 6, tapa: 5, jit: 0 });
    b.bola(.034, .03, .3, -.29, t.media, { seg: 10, tapa: 8, jit: 0 }); b.hueso = (x, y) => { const k = 1 - suave(Y0 + .02, Y0 + .28, y); return [H.cabeza, 1 - k, H.pe1, k * .5, H.pe2, k * .5]; };
    for (const [x, l] of [[-.03, .3], [.09, .24]]) b.superficie(4, 10, (u, v) => [x + (u - .5) * -.07 + (1 - v) * x * 1.6, .3 - (1 - v) * l, -.3 - Math.sin((1 - v) * 2.4) * .07], t.base, { grosor: .012, dentro: t.sombra });
  } else if (tipo === 7) { // corona
    b.entra(0, .025, -.01, -.06, 0, 0); b.superficie(50, 4, (u, v) => { const a = u * TAU, h = .055 + .075 * Math.pow(Math.abs(Math.cos(a * 2.5)), 1.5); return [Math.sin(a) * lerp(.198, .222, v), .42 + v * h, Math.cos(a) * lerp(.19, .214, v)]; }, ORO, { cierra: true, m: 2, grosor: .018, dentro: '#B26C34' }); b.dona(.2, .015, 0, .424, 0, OROL, { rx: Math.PI / 2, b: 40, m: 2, jit: 0 });
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; b.bola(.022, Math.sin(a) * .226, .56, Math.cos(a) * .218, t.base, { m: 1, seg: 10, tapa: 8, jit: 0 }); b.placa([[0, .03], [.022, 0], [0, -.03], [-.022, 0]], .018, Math.sin(a) * .215, .466, Math.cos(a) * .207, k ? CORAL : t.base, { ry: a, m: 1, jit: 0 }); } b.sale();
  } else if (tipo === 8) { // orejas de gato
    for (const s of [-1, 1]) { b.entra(s * .15, .455, -.01, -.05, s * -.12, s * -.34); b.superficie(18, 8, (u, v) => { const a = u * TAU, r = .088 * Math.pow(1 - v, .8); return [Math.sin(a) * r, v * .2 - .04, Math.cos(a) * r * .42]; }, t.base, { cierra: true }); b.placa([[-.047, -.005], [.047, -.005], [.004, .105]], .012, 0, .0, .034, '#FFB3C7', { rx: -.17, jit: 0 }); b.sale(); }
  }
  b.sale();
}

/* ---------- Manos ---------- */
const manos = {};
function mano(b, s, color, puno) {
  const k = puno ? 'p' : 'm'; if (!manos[k]) { const f = puno
    ? p => { let d = sEl(p, [0, -.056, 0], [.043, .048, .052]); for (let q = 0; q < 4; q++) d = une(d, sCa(p, [.018, -.095, -.034 + q * .0225], [.043, -.058, -.034 + q * .0225], .0145, .0135), .008); d = une(d, sCa(p, [.0, -.03, .05], [.04, -.036, .05], .018, .015), .014); return une(d, sCa(p, [0, .02, 0], [0, -.03, 0], .036, .036), .03); }
    : p => { let d = sEl(p, [0, -.056, 0], [.032, .046, .046]); for (let q = 0; q < 3; q++) d = une(d, sCa(p, [0, -.08, -.028 + q * .028], [.012, -.13 + Math.abs(q - 1) * .008, -.032 + q * .03], .0175, .0145), .012); d = une(d, sCa(p, [.0, -.035, .038], [.012, -.078, .07], .0175, .0145), .016); return une(d, sCa(p, [0, .02, 0], [0, -.03, 0], .034, .034), .03); };
    manos[k] = organico(f, [-.075, -.165, -.09], [.09, .05, .1], 19, () => '#FFFFFF'); }
  const o = manos[k], [h] = s < 0 ? [H.maD] : [H.maI]; b.hueso = h; b.suma({ P: o.P, N: o.N, I: o.I }, new THREE.Matrix4().makeScale(-s * 1.12, 1.12, 1.12).setPosition(s * .214, .515, 0), color, 0, 0);
}
/* ---------- Pies ---------- */
const pies = {};
function pie(b, s, tipo, pinta) {
  if (!pies[tipo]) { const bota = tipo === 'bota'; pies[tipo] = organico(p => { let d = sEl(p, [0, .05, .05], [.066, .06, .105]); d = une(d, sCa(p, [0, .08, -.012], [0, bota ? .19 : .13, -.012], .062, bota ? .068 : .056), .05); return Math.max(d, -p[1] + .004); }, [-.1, -.02, -.1], [.1, .28, .18], 24, () => '#FFFFFF'); }
  const o = pies[tipo]; b.hueso = s < 0 ? H.roD : H.roI; b.suma({ P: o.P, N: o.N, I: o.I }, new THREE.Matrix4().makeScale(s, 1, 1).setPosition(s * .083, 0, 0), pinta, 0, 0);
}
const tenis = (b, c, suela = '#FFFDF6') => { for (const s of [-1, 1]) { pie(b, s, 'tenis', (x, y, z) => y < .03 || (z > .112 && y < .07) ? suela : c); b.hueso = s < 0 ? H.roD : H.roI; for (const q of [0, 1, 2]) b.barra(s * .083 - .03, .108 - q * .016, .045 + q * .024, s * .083 + .03, .108 - q * .016, .045 + q * .024, .0065, suela, { seg: 5, m: 0, jit: 0 }); } };
const botas = (b, c, banda) => { for (const s of [-1, 1]) { pie(b, s, 'bota', (x, y) => y < .02 ? mz(c, TINTA, .45) : c); b.hueso = s < 0 ? H.roD : H.roI; if (banda) b.dona(.066, .014, s * .083, .2, -.012, banda, { rx: Math.PI / 2, a: 6, b: 18, jit: 0 }); } };
/* ---------- Mangas y piernas ---------- */
const EJE = s => [[s * .125, .836, 0], [s * .172, .81, 0], [s * .203, .665, 0], [s * .214, .52, 0]];
const manga = (b, s, r, color, { hasta = 1, desde = 0, n = 12, seg = 12 } = {}) => { b.hueso = pBrazo(s); const c = new THREE.CatmullRomCurve3(EJE(s).map(p => new THREE.Vector3(...p))), P = []; for (let k = 0; k <= 8; k++) { const q = c.getPointAt(lerp(desde, hasta, k / 8)); P.push([q.x, q.y, q.z]); } b.mechon(P, r, color, { seg, n }); return c; };
const puño = (b, s, y, r, color, o = {}) => { b.hueso = pBrazo(s); const t = (y - .52) / (.665 - .52); b.dona(r, o.g || .015, lerp(s * .214, s * .203, t), y, 0, color, { rx: Math.PI / 2, rz: s * -.07, m: o.m || 0, a: 6, b: 18, jit: 0 }); };
const pantalon = (b, c, { r0 = .088, r1 = .068, hasta = .1 } = {}) => { for (const s of [-1, 1]) { b.hueso = (x, y) => { const p = pPierna(s)(x, y), k = suave(.42, .52, y); return [...p.map((v, i) => i % 2 ? v * (1 - k) : v), H.cadera, k]; }; b.mechon([[s * .068, .52, 0], [s * .078, .4, 0], [s * .083, .25, -.004], [s * .083, hasta, -.01]], t => lerp(r0, r1, t), c, { seg: 12, n: 9 }); } };
const cadera = (b, c) => { b.hueso = pTronco; cuerpo(b, [[.4, .02, .02], [.415, .11, .09], [.45, .155, .12], [.52, .158, .122], [.57, .15, .116]], c, { nv: 9 }); };

/* ---------- Ropa. Cada una arma torso, mangas, piernas y lo que cuelgue ---------- */
const T0 = [[.5, .16, .125], [.56, .152, .118], [.64, .158, .12], [.72, .17, .124], [.785, .172, .12], [.835, .152, .106], [.87, .105, .082], [.893, .064, .056]];
const tronco = (b, c, { F = T0, k = 1, ...o } = {}) => { b.hueso = pTronco; return cuerpo(b, F.map(f => [f[0], f[1] * k, f[2] * k, f[3] || 0]), c, { nv: 13, nu: 24, ...o }); };
const cuelloPiel = (b, p) => { b.hueso = (x, y) => { const k = suave(.88, .96, y); return [H.torso, 1 - k, H.cabeza, k]; }; b.cil(.054, .06, .17, 0, .9, 0, p.base, { seg: 16, jit: 0 }); };
const G = Math.PI / 180;
function tunica(b, c, p) {
  const t = tonosTela(c), cla = mz(c, '#FFE9CF', .3), osc = mz(c, '#200C42', .42), F = [[.135, .285, .24], [.22, .265, .222], [.34, .23, .192], [.45, .192, .155], [.555, .16, .124]];
  // enagua azul y falda abierta al frente, con filo dorado
  b.hueso = pFalda(.55); cuerpo(b, [[.15, .225, .185], [.27, .2, .165], [.42, .165, .13], [.52, .14, .11]], '#34406E', { nv: 8 });
  const g = v => lerp(.2, .015, Math.pow(v, .9)), P = (u, v, d = 0) => { const a = g(v) + u * (TAU - 2 * g(v)), k = 1 + .035 * Math.sin(a * 6 + 1) * (1 - v); const q = enCuerpo(F, a, v, d); return [q[0] * k, q[1], q[2] * k]; };
  b.superficie(32, 8, (u, v) => P(u, v), t.base, { grosor: .016, dentro: osc });
  b.tubo(Array.from({ length: 33 }, (_, k) => P(k / 32, .02, .006)), .0125, ORO, { seg: 5, m: 2, jit: 0 }); for (const u of [0, 1]) b.tubo(Array.from({ length: 9 }, (_, k) => P(u, .01 + k / 8.15, .007)), .013, ORO, { seg: 5, m: 2, jit: 0 });
  for (const [a, y, r] of [[-.62, .31, .042], [.66, .38, .04]]) { const q = enCuerpo(F, a, (y - .135) / .42, .004); pega(b, chispa4(r), q, ORO, { m: 3, incl: -.2 }); }
  tronco(b, t.base, { F: [...T0.slice(0, 4), [.785, .16, .112], [.835, .132, .09], [.87, .088, .066], [.893, .052, .046]] }); b.hueso = pTronco;
  // cinturón, hebilla y morral
  b.superficie(30, 3, (u, v) => { const a = u * TAU, k = Math.sin(clamp(v, .001, .999) * Math.PI) ** .35; return [Math.sin(a) * (.158 + .018 * k), lerp(.525, .578, v), Math.cos(a) * (.124 + .018 * k)]; }, '#6E4226', { cierra: true }); b.caja(.088, .08, .03, 0, .551, .144, ORO, { m: 2, r: .012, jit: 0 }); b.caja(.044, .038, .03, 0, .551, .152, '#6E4226', { r: .004, jit: 0 });
  b.hueso = H.cadera; b.caja(.07, .088, .05, -.098, .492, .122, '#8A5A36', { ry: -.5, r: .018, jit: 0 }); b.caja(.074, .036, .056, -.098, .523, .122, '#6E4226', { ry: -.5, r: .014, jit: 0 }); b.bola(.0095, -.112, .508, .151, ORO, { m: 2, seg: 6, tapa: 5, jit: 0 });
  // mangas anchas
  for (const s of [-1, 1]) { manga(b, s, q => cr([[.062], [.07], [.069], [.066], [.07], [.086]], q)[0], t.base, { hasta: .985 }); puño(b, s, .531, .083, ORO, { m: 2, g: .0145 }); mano(b, s, p.base, s < 0); }
  // esclavina clara sobre los hombros
  b.hueso = H.torso; const E = (u, v, d = 0) => { const a = u * TAU, f = Math.max(0, Math.cos(a)), e = Math.max(0, -Math.cos(a)), y0 = .778 - .05 * f ** 3 - .035 * e ** 2, k = Math.pow(v, .72 - .2 * e), rx = lerp(.226, .072, k) + d, rz = lerp(.146 + .012 * f + .028 * e, .064, k) + d, y = y0 + (.9 - y0) * Math.sin(v * Math.PI / 2); return [Math.sin(a) * rx, y, Math.cos(a) * rz]; };
  b.superficie(28, 6, (u, v) => E(u, v), cla, { cierra: true, grosor: .016, dentro: osc }); b.tubo(Array.from({ length: 32 }, (_, k) => E(k / 32, .02, .004)), .0125, ORO, { seg: 5, m: 2, cerrado: true, jit: 0 }); b.tubo(Array.from({ length: 18 }, (_, k) => E(k / 18, .93, .008)), .011, ORO, { seg: 5, m: 2, cerrado: true, jit: 0 });
  // capa
  b.hueso = pCapa; const K = (u, v, d = 0) => { const f = (.5 - u) * Math.PI * 1.02, w = lerp(.4, .2, Math.pow(v, .8)) * (1 + .045 * Math.sin(u * TAU * 3.5 + .6) * (1 - v)) + d, z = lerp(.335, .128, Math.pow(v, .75)) * (1 + .05 * Math.sin(u * TAU * 3.5 + .6) * (1 - v)) + d; return [Math.sin(f) * w, lerp(.1, .815, v), -Math.cos(f) * z + .005]; };
  b.superficie(24, 11, (u, v) => K(u, v), osc, { grosor: .015, dentro: mz(osc, TINTA, .3) }); b.tubo(Array.from({ length: 25 }, (_, k) => K(k / 24, .035, .004)), .0125, ORO, { seg: 5, m: 2, jit: 0 });
  { const q = K(.5, .56, .008); b.entra(q[0], q[1], q[2], .25, Math.PI, 0); } b.placa(chispa4(.085, .021), .014, 0, 0, 0, ORO, { m: 3, jit: 0 }); b.placa(chispa4(.042, .011), .014, .092, .07, .0, JADE, { m: 3, jit: 0 }); b.placa(chispa4(.034, .009), .014, -.085, -.075, .0, OROL, { m: 3, jit: 0 }); b.sale();
  botas(b, '#7A4A2E', '#A56B40');
}
function pinta(b, tipo, c, luz, p, conDije) {
  const t = tonosTela(c), l = tonosTela(luz), osc = '#3A2D63';
  if (tipo === TUNICA) return tunica(b, c, p);
  if (tipo === 0) { // sudadera
    pantalon(b, osc); cadera(b, osc); tenis(b, l.base); tronco(b, t.base, { F: [[.47, .15, .12], [.49, .176, .142], [.55, .178, .142], [.64, .176, .138], [.73, .182, .136], [.79, .176, .124], [.84, .15, .106], [.875, .1, .08], [.893, .06, .054]] });
    b.superficie(30, 3, (u, v) => { const a = u * TAU, k = Math.sin(clamp(v, .001, .999) * Math.PI) ** .4; return [Math.sin(a) * (.15 + .026 * k), lerp(.462, .51, v), Math.cos(a) * (.12 + .024 * k)]; }, t.media, { cierra: true });
    b.superficie(12, 5, (u, v) => { const y = lerp(.52, .625, v), a = lerp(-1, 1, u) * lerp(.72, .48, v); return [Math.sin(a) * .186, y, Math.cos(a) * .148]; }, t.media, { grosor: .02 });
    for (const s of [-1, 1]) { manga(b, s, q => cr([[.064], [.072], [.07], [.068], [.07], [.06]], q)[0], t.base, { hasta: .96 }); puño(b, s, .538, .048, t.media, { g: .02 }); mano(b, s, p.base, s < 0); }
    b.hueso = H.torso; b.superficie(34, 8, (u, v) => { const a = u * TAU, w = v * TAU, r = .052, f = Math.cos(a), R = .105 + (f < 0 ? .03 * -f : 0); return [Math.sin(a) * (R + .03 + Math.cos(w) * r), .868 - .045 * f + Math.sin(w) * r * .85 + (f < 0 ? .02 * -f : 0), Math.cos(a) * (R + Math.cos(w) * r) - (f < 0 ? .02 : 0)]; }, t.base, { cierra: true });
    b.esf(.13, .1, .062, 0, .82, -.13, t.media, { jit: 0, gx: .25 }); for (const s of [-1, 1]) { b.tubo([[s * .045, .815, .155], [s * .05, .77, .16], [s * .046, .72, .158]], .0085, l.base, { seg: 6, m: 0, jit: 0 }); b.cil(.013, .013, .034, s * .046, .705, .157, ORO, { m: 2, seg: 8, jit: 0 }); }
  } else if (tipo === 1) { // playera
    pantalon(b, osc); cadera(b, osc); tenis(b, l.base); tronco(b, t.base, { F: [[.465, .14, .11], [.475, .168, .134], [.55, .164, .13], [.64, .164, .126], [.73, .174, .128], [.79, .172, .12], [.838, .148, .104], [.87, .1, .08], [.885, .07, .062]] });
    for (const s of [-1, 1]) { manga(b, s, q => lerp(.046, .036, q), p.base, { desde: .2, hasta: .99, seg: 12 }); manga(b, s, q => cr([[.062], [.074], [.078]], q)[0], t.base, { hasta: .5, n: 10 }); puño(b, s, .688, .073, t.media, { g: .013 }); mano(b, s, p.base, s < 0); }
    b.hueso = H.torso; b.dona(.074, .017, 0, .876, .0, t.media, { rx: Math.PI / 2 + .12, b: 26, jit: 0 });
    if (!conDije) { const m = []; for (const [x, y] of [[-.052, .032], [.052, .032], [.078, .01], [.085, -.03], [.068, -.045], [.045, -.018], [-.045, -.018], [-.068, -.045], [-.085, -.03], [-.078, .01]]) m.push([x, y]); b.entra(0, .72, .128, -.05, 0, 0); b.placa(m, .014, 0, 0, 0, l.base, { jit: 0 }); b.caja(.034, .009, .012, -.045, .007, .008, l.linea, { r: 0, jit: 0 }); b.caja(.009, .034, .012, -.045, .007, .008, l.linea, { r: 0, jit: 0 }); b.bola(.008, .038, .014, .01, l.linea, { seg: 6, tapa: 5, jit: 0 }); b.bola(.008, .055, .0, .01, l.linea, { seg: 6, tapa: 5, jit: 0 }); b.sale(); }
  } else if (tipo === 2) { // chamarra
    pantalon(b, '#2B2547'); cadera(b, '#2B2547'); botas(b, '#2A2140', ACERO); tronco(b, CREMA, { k: .95 }); b.hueso = pTronco;
    const F = [[.5, .176, .142], [.58, .174, .14], [.68, .178, .138], [.76, .182, .132], [.82, .166, .12], [.86, .125, .1]], g = v => lerp(.3, .62, v), P = (u, v, d = 0) => enCuerpo(F, g(v) + u * (TAU - 2 * g(v)), v, d);
    b.superficie(40, 12, (u, v) => P(u, v), t.base, { grosor: .02, dentro: t.sombra }); for (const u of [0, 1]) b.tubo(Array.from({ length: 12 }, (_, k) => P(u, k / 12.5, .004)), .0085, ACERO, { seg: 6, m: 2, jit: 0 });
    b.superficie(30, 3, (u, v) => { const a = g(0) + u * (TAU - 2 * g(0)), k = Math.sin(clamp(v, .001, .999) * Math.PI) ** .4; return [Math.sin(a) * (.172 + .018 * k), lerp(.49, .53, v), Math.cos(a) * (.138 + .018 * k)]; }, t.media, { grosor: .02 });
    b.hueso = H.torso; for (const s of [-1, 1]) { b.placa(s < 0 ? [[-.012, .1], [-.072, .072], [-.085, .01], [-.05, -.0], [-.066, -.028], [.006, -.095]] : [[.012, .1], [-.006, -.095], [.066, -.028], [.05, 0], [.085, .01], [.072, .072]], .022, s * .062, .79, .125, s < 0 ? t.base : t.media, { ry: s * .34, rx: -.24, jit: 0 }); } b.placa([[0, .024], [.021, 0], [0, -.024], [-.021, 0]], .014, -.118, .79, .13, l.base, { ry: -.34, rx: -.24, jit: 0 });
    b.superficie(26, 5, (u, v) => { const a = lerp(1.0, TAU - 1.0, u); return [Math.sin(a) * lerp(.115, .088, v), lerp(.845, .905, v), Math.cos(a) * lerp(.095, .078, v) - .004]; }, t.media, { grosor: .02, dentro: t.sombra });
    for (const s of [-1, 1]) { manga(b, s, q => cr([[.066], [.074], [.071], [.068], [.068], [.06]], q)[0], t.base, { hasta: .97 }); for (const y of [.735, .705]) puño(b, s, y, .071, l.base, { g: .0085 }); puño(b, s, .54, .052, t.media, { g: .019 }); mano(b, s, p.base, s < 0); }
  } else if (tipo === 3) { // kimono
    const F = [[.085, .235, .2], [.2, .222, .186], [.34, .2, .166], [.46, .175, .14], [.55, .155, .12]]; b.hueso = pFalda(.6); cuerpo(b, F, t.media, { nv: 12, nu: 40, onda: (a, v) => 1 + .03 * Math.sin(a * 9) * (1 - v), grosor: .016, dentro: t.sombra }); tronco(b, t.base);
    b.hueso = pTronco; b.superficie(32, 5, (u, v) => { const a = u * TAU, k = Math.sin(clamp(v, .001, .999) * Math.PI) ** .3; return [Math.sin(a) * (.155 + .022 * k), lerp(.5, .61, v), Math.cos(a) * (.122 + .022 * k)]; }, l.base, { cierra: true }); b.dona(.166, .009, 0, .555, 0, l.sombra, { rx: Math.PI / 2, b: 34, jit: 0 }); b.caja(.1, .1, .05, 0, .56, -.16, l.media, { r: .02, jit: 0 }); b.caja(.045, .085, .03, 0, .555, .146, l.media, { r: .012, jit: 0 });
    b.hueso = H.torso; const cr2 = (s, z, c2) => b.tubo([[s * -.085, .885, -.03], [s * -.08, .885, .04], [s * -.058, .845, .098 + z], [s * -.008, .76, .134 + z], [s * .045, .68, .137 + z], [s * .08, .61, .128 + z]].slice(0, s < 0 ? 4 : 6), .031, c2, { seg: 8, m: 0, jit: 0 }); cr2(-1, 0, mz(CREMA, TINTA, .12)); cr2(1, .008, CREMA);
    for (const s of [-1, 1]) { manga(b, s, q => cr([[.064], [.074], [.08], [.088], [.1], [.112]], q)[0], t.base, { hasta: .93 }); puño(b, s, .545, .108, CREMA, { g: .012 }); mano(b, s, p.base, s < 0); }
    b.hueso = pTronco; for (const [a, y] of [[-1.1, .75], [1.2, .72], [2.6, .74], [-2.5, .7]]) { const q = enCuerpo(T0, a, (y - .5) / .393, .004); b.entra(q[0], q[1], q[2], 0, Math.atan2(q[0], q[2]), 0); for (let k = 0; k < 5; k++) b.bola(.012, Math.cos(k / 5 * TAU) * .018, Math.sin(k / 5 * TAU) * .018, 0, t.luz, { seg: 6, tapa: 5, jit: 0 }); b.bola(.009, 0, 0, .009, ORO, { seg: 6, tapa: 5, jit: 0 }); b.sale(); } tenis(b, '#2A2140', CREMA);
  } else if (tipo === 4) { // armadura
    pantalon(b, '#2B2547'); cadera(b, '#2B2547'); for (const s of [-1, 1]) { pie(b, s, 'bota', (x, y, z) => y < .02 ? '#6B7690' : z > .1 ? '#DCE4F2' : ACERO); b.hueso = pPierna(s); b.superficie(18, 6, (u, v) => { const a = u * TAU; return [s * .083 + Math.sin(a) * lerp(.074, .082, v), lerp(.12, .25, v), Math.cos(a) * lerp(.074, .082, v) - .01]; }, ACERO, { cierra: true, m: 2 }); b.dona(.084, .011, s * .083, .25, -.01, ORO, { rx: Math.PI / 2, m: 2, b: 22, jit: 0 }); b.esf(.05, .05, .035, s * .083, .285, .062, ACERO, { m: 2, jit: 0 }); }
    tronco(b, t.base, { F: [[.5, .165, .13], [.56, .158, .124], [.64, .172, .136], [.72, .19, .15], [.785, .188, .14], [.835, .16, .112], [.87, .11, .086], [.893, .07, .06]], m: 1 }); b.hueso = pTronco;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + TAU / 12; b.entra(Math.sin(a) * .162, .5, Math.cos(a) * .13, 0, a, 0); b.placa([[-.075, .04], [.075, .04], [.085, -.09], [0, -.125], [-.085, -.09]], .018, 0, 0, 0, k % 2 ? ACERO : t.base, { rx: -.26, m: k % 2 ? 2 : 1, jit: 0 }); b.sale(); } b.dona(.162, .017, 0, .545, 0, ORO, { rx: Math.PI / 2, b: 34, m: 2, jit: 0 });
    b.hueso = H.torso; b.superficie(28, 6, (u, v) => { const a = u * TAU; return [Math.sin(a) * lerp(.14, .098, v), lerp(.838, .925, v) - .018 * Math.cos(a) * (1 - v), Math.cos(a) * lerp(.108, .09, v)]; }, ACERO, { cierra: true, m: 2, grosor: .016, dentro: '#4A5470' }); b.tubo(Array.from({ length: 30 }, (_, k) => { const a = k / 30 * TAU; return [Math.sin(a) * .144, .836 - .018 * Math.cos(a), Math.cos(a) * .112]; }), .01, ORO, { seg: 6, m: 2, cerrado: true, jit: 0 });
    b.placa([[0, .052], [.044, 0], [0, -.058], [-.044, 0]], .024, 0, .7, .154, ORO, { m: 2, jit: 0 }); b.placa([[0, .034], [.028, 0], [0, -.038], [-.028, 0]], .016, 0, .7, .17, l.base, { m: 1, jit: 0 });
    for (const s of [-1, 1]) { manga(b, s, q => lerp(.056, .05, q), '#2B2547', { hasta: .98 }); b.hueso = s < 0 ? H.brD : H.brI; b.entra(s * .196, .83, 0, 0, 0, s * -.34); b.domo(.105, .1, 0, -.02, 0, ACERO, { m: 2, seg: 24, tapa: 9 }); b.dona(.105, .0135, 0, -.02, 0, ORO, { rx: Math.PI / 2, m: 2, b: 28, jit: 0 }); b.domo(.09, .075, s * .024, -.055, 0, '#8D99B8', { m: 2, seg: 22, tapa: 6 }); b.dona(.092, .011, s * .024, -.056, 0, ORO, { rx: Math.PI / 2, m: 2, b: 26, jit: 0 }); b.sale(); b.hueso = pBrazo(s); b.cil(.058, .068, .1, s * .209, .59, 0, ACERO, { m: 2, seg: 18, rz: s * .07, jit: 0 }); puño(b, s, .543, .066, ORO, { m: 2, g: .011 }); mano(b, s, '#4A4168', s < 0); }
  } else if (tipo === 5) { // overol
    pantalon(b, t.base, { r0: .094, r1: .078, hasta: .12 }); for (const s of [-1, 1]) { b.hueso = pPierna(s); b.dona(.074, .017, s * .083, .135, -.01, t.media, { rx: Math.PI / 2, b: 22, jit: 0 }); } botas(b, '#7A4A2E'); const ray = (u, v) => Math.sin(v * 62) > 0 ? '#EADFF3' : mz('#EADFF3', c, .42);
    tronco(b, (u, v) => ray(u, v), { nv: 36 }); b.hueso = pTronco; cuerpo(b, [[.42, .06, .05], [.44, .15, .118], [.5, .176, .14], [.57, .172, .136], [.6, .168, .132]], t.base, { nv: 10 });
    b.superficie(14, 8, (u, v) => { const y = lerp(.58, .775, v), a = lerp(-1, 1, u) * lerp(.78, .62, v), q = enCuerpo(T0, a, (y - .5) / .393, .012); return q; }, t.base, { grosor: .024 }); b.superficie(8, 4, (u, v) => { const y = lerp(.63, .705, v), a = lerp(-1, 1, u) * .3; return enCuerpo(T0, a, (y - .5) / .393, .026); }, t.media, { grosor: .016 });
    b.hueso = H.torso; for (const s of [-1, 1]) { b.tubo([[s * .098, .755, .128], [s * .102, .82, .115], [s * .1, .868, .03], [s * .085, .85, -.075], [s * .05, .74, -.135], [s * .035, .6, -.14]], .021, t.base, { seg: 8, m: 0, jit: 0 }); b.cil(.022, .022, .02, s * .098, .757, .146, ORO, { rx: Math.PI / 2, m: 2, seg: 14, jit: 0 }); }
    b.dona(.073, .015, 0, .876, 0, '#EADFF3', { rx: Math.PI / 2 + .12, b: 26, jit: 0 }); for (const s of [-1, 1]) { manga(b, s, q => cr([[.062], [.072], [.069], [.065], [.066], [.058]], q)[0], (q) => Math.sin(q * 34) > 0 ? '#EADFF3' : mz('#EADFF3', c, .42), { hasta: .82, n: 30 }); manga(b, s, () => .036, p.base, { desde: .7, hasta: .99, n: 6, seg: 12 }); puño(b, s, .575, .058, '#EADFF3', { g: .018 }); mano(b, s, p.base, s < 0); }
  }
}

/* ---------- Cuello ---------- */
function gema(b, y, z, r, c, montura) { if (montura) b.placa([[0, r * 1.5], [r * 1.2, 0], [0, -r * 1.65], [-r * 1.2, 0]], r * .5, 0, y, z - .004, ORO, { m: 2, jit: 0 }); const cl = mz(c, '#FFFFFF', .62), os = mz(c, '#170A2C', .25), f = (s, a) => { const g = { P: [], N: [], I: [] }, q = (P, n) => { const o = g.P.length / 3, l = Math.hypot(...n); g.P.push(...P.flat()); for (let k = 0; k < 3; k++) g.N.push(...n.map(v => v / l)); g.I.push(o, o + 1, o + 2); }; const V = [[0, r * 1.25, 0], [r, 0, 0], [0, -r * 1.4, 0], [-r, 0, 0]], F = [0, 0, r * .62], K = [0, 0, -r * .4]; for (let k = 0; k < 4; k++) { const A = V[k], C = V[(k + 1) % 4], n = [A[0] + C[0], A[1] + C[1], r * 1.1]; q([A, F, C], n); q([A, C, K], [n[0], n[1], -r * 1.1]); } return g; }; const g = f(); const tono = [mz(c, '#FFFFFF', .18), os, c, cl]; b.suma(g, new THREE.Matrix4().setPosition(0, y, z), (x, yy, zz, k) => tono[Math.floor(k / 6) % 4], 1, 0); }
const cadenita = (b, y, z, r, m = 2, c = ORO, w = .078) => b.tubo([[0, .905, -.075], [-w * .85, .9, -.04], [-w, .885, .025], [-w * .8, .84, .1], [-w * .42, lerp(.84, y, .55), z * .93], [0, y, z], [w * .42, lerp(.84, y, .55), z * .93], [w * .8, .84, .1], [w, .885, .025], [w * .85, .9, -.04]], r, c, { seg: 5, m, cerrado: true, jit: 0 });
function cuello(b, tipo, c, ropa) {
  if (!tipo) return; const t = tonosTela(c); b.hueso = H.torso; const gordo = ropa === TUNICA || ropa === 0, z = gordo ? .02 : 0;
  if (tipo === 2 || tipo === AMULETO) { const am = tipo === AMULETO, zz = (ropa === TUNICA ? .156 : ropa === 4 ? .165 : ropa === 5 ? .158 : .138) + (am ? .004 : 0); cadenita(b, .76, zz - .004, .0085, 2, ORO, ropa === TUNICA ? .1 : .078); gema(b, .7, zz, am ? .05 : .042, am ? c : t.base, !am); }
  else if (tipo === 1) { b.superficie(36, 9, (u, v) => { const a = u * TAU, w = v * TAU, r = .056 + .005 * Math.sin(a * 10); return [Math.sin(a) * (.095 + z + Math.cos(w) * r), .892 + Math.sin(w) * r * .95 - .012 * Math.cos(a), Math.cos(a) * (.085 + z + Math.cos(w) * r)]; }, (u) => Math.sin(u * TAU * 5) > .5 ? t.luz : t.base, { cierra: true }); b.superficie(5, 12, (u, v) => [.075 + (u - .5) * .085, lerp(.6, .87, v), .15 + z + .012 * Math.sin(v * 6)], (u, v) => v < .16 || (v > .28 && v < .4) || (v > .52 && v < .64) ? t.luz : t.base, { grosor: .022, dentro: t.media }); for (let k = 0; k < 5; k++) b.barra(.04 + k * .017, .6, .142 + z, .04 + k * .017, .568, .144 + z, .0062, t.luz, { seg: 5, m: 0, jit: 0 }); }
  else if (tipo === 3) { for (const s of [-1, 1]) b.superficie(12, 8, (u, v) => { const a = u * TAU, h = lerp(.018, .056, Math.sin(v * Math.PI * .72) ** .8) * (v > .96 ? .6 : 1); return [s * v * .125, .852 + Math.sin(a) * h, .125 + z + Math.cos(a) * h * .5]; }, (u, v) => Math.abs(Math.sin(u * TAU * 2)) < .3 && v > .2 && v < .75 ? t.media : t.base, { cierra: true, inv: s > 0 }); b.esf(.034, .036, .03, 0, .852, .135 + z, t.media, { jit: 0 }); }
  else if (tipo === 4) { b.superficie(34, 8, (u, v) => { const a = u * TAU, w = v * TAU, f = Math.max(0, Math.cos(a)); return [Math.sin(a) * (.1 + z + Math.cos(w) * .03), .884 - .02 * f + Math.sin(w) * .036, Math.cos(a) * (.09 + z + Math.cos(w) * .03)]; }, t.base, { cierra: true }); b.superficie(12, 8, (u, v) => { const y = lerp(.67, .88, v), a = lerp(-1, 1, u) * 1.05 * Math.pow(v, .8); return [Math.sin(a) * .145, y, Math.cos(a) * (.137 + z) + .012 * Math.sin(v * Math.PI)]; }, t.base, { grosor: .016, dentro: t.sombra }); for (const [x, y] of [[0, .82], [-.045, .845], [.045, .845], [0, .755], [-.03, .79], [.03, .79]]) b.bola(.0085, x, y, .155 + z - Math.abs(x) * .25, '#FFFDF6', { seg: 6, tapa: 5, jit: 0 }); }
  else if (tipo === 5) { for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const q = k / 6, x = s * lerp(.092, .022, q), y = lerp(.865, .755, q), zz = lerp(.075, .142, Math.sin(q * Math.PI / 2)) + z; b.dona(.017, .0068, x, y, zz, ORO, { rz: s * .5, ry: k % 2 ? 1.1 : -.35, a: 6, b: 12, m: 2, jit: 0 }); } b.cil(.05, .05, .024, 0, .705, .147 + z, ORO, { rx: Math.PI / 2, seg: 26, m: 2, jit: 0 }); b.cil(.034, .034, .03, 0, .705, .149 + z, t.base, { rx: Math.PI / 2, seg: 24, m: 1, jit: 0 }); }
}

/** Arma la malla completa con su configuración */
export function malla(pedida) {
  const cfg = normalizar(pedida), col = coloresDe(cfg);
  const ropa = cfg.ropa === 0 && cfg.sombrero === 5 ? TUNICA : cfg.ropa;
  const b = new B({ jit: 0, ao: false }), piel = tonosPiel(PIELES[cfg.piel] || PIELES[1]), pelo = tonosPelo(COLORES_PELO[cfg.cabelloColor] || COLORES_PELO[0]), cub = CUBREN.includes(cfg.sombrero);
  cabeza(b, piel); cabello(b, cfg.cabello, pelo, piel, cub); if (cfg.cara === 5) lentes(b); sombrero(b, cfg.sombrero, col.sombrero);
  if (ropa !== TUNICA) cuelloPiel(b, piel); else { b.hueso = H.cabeza; b.cil(.052, .056, .1, 0, .925, 0, piel.base, { seg: 16, jit: 0 }); }
  pinta(b, ropa, col.ropa, col.luz, piel, [2, 5, AMULETO].includes(cfg.cuello)); cuello(b, cfg.cuello, col.cuello, ropa);
  return b.geo();
}

/* ---------- El personaje: malla, huesos y movimiento ---------- */
const V = new THREE.Vector3(), W = new THREE.Vector3(), E1 = new THREE.Vector3(), K1 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
export class Personaje {
  constructor(cfg, { luz, arma } = {}) {
    this.g = new THREE.Group(); this.A = ambiente(luz); this.t = Math.random() * 9; this.vel = 0; this.dir = 0; this.paso = 0; this.gesto = null; this.gt = 0; this.par = 2 + Math.random() * 3; this.mira = new THREE.Vector2(); this.miraA = new THREE.Vector2(); this.r = {}; this.quieto = 0; this.anima = null;
    const { h, esq } = esqueleto(); this.h = h; this.esq = esq; this.g.add(h.raiz); this.mano = new THREE.Group(); this.mano.position.set(-.004, -.064, .004); this.mano.rotation.set(Math.PI / 2, -1.02, 0, 'YXZ'); h.maD.add(this.mano); this.espalda = new THREE.Group(); this.espalda.position.set(0, .2, -.21); h.torso.add(this.espalda);
    this.lin = contorno(this.A, { g: .0125, min: 1.1 }); this.viste(cfg); if (arma) this.arma(arma);
  }
  viste(cfg) {
    this.cfg = { ...cfg }; this.ros = rostro(cfg.cara, PIELES[cfg.piel], COLORES_PELO[cfg.cabelloColor]); const geo = malla(cfg);
    if (!this.mat) this.mat = toon(this.A, { cara: this.ros.abierta, caja: new THREE.Vector4(-.276, Y0 - .0552, .552, .4416) }); this.mat.uniforms.uCara.value = this.ros.abierta;
    if (this.fig) { this.g.remove(this.fig); this.fig.malla.geometry.dispose(); } this.fig = figura(geo, this.mat, this.lin, this.esq); this.g.add(this.fig); this.lista = this.ros.lista;
  }
  arma(o, en = 'mano') { if (this.ar) this.ar.g.parent?.remove(this.ar.g); this.ar = o; if (o) { o.mats = []; o.g.traverse(m => { if (m.material?.uniforms?.uKD) o.mats.push(m.material); }); (en === 'mano' ? this.mano : this.h.torso).add(o.g); } }
  /** hace: 'saluda', 'tajo', 'festeja', 'mira'… dura segundos */
  hace(g, dura = 1.4) { this.gesto = g; this.gt = 0; this.gd = dura; }
  /** v: rapidez en m/s; giro: cuánto está girando */
  avanza(dt, v = 0, giro = 0) {
    this.t += dt; const h = this.h, t = this.t; this.vel += (v - this.vel) * Math.min(1, dt * 9); const k = clamp(this.vel / 1.2, 0, 1), c = clamp((this.vel - 2) / 1.8, 0, 1); this.paso += dt * lerp(5.6, 11.5, clamp(this.vel / 4, 0, 1)) * (this.vel > .05 ? 1 : 0); const p = this.paso, s = Math.sin(p), o = Math.cos(p); this.quieto = this.vel > .1 || this.gesto ? 0 : this.quieto + dt;
    const R = {}, q = (n, x = 0, y = 0, z = 0) => { R[n] = [x, y, z]; }; const res = Math.sin(t * 1.9), amp = lerp(.42, .82, c) * k;
    q('muD', -s * amp, 0, 0); q('muI', s * amp, 0, 0); q('roD', Math.max(0, o) * amp * 1.25 + .03, 0, 0); q('roI', Math.max(0, -o) * amp * 1.25 + .03, 0, 0);
    q('torso', .06 * k + .14 * c + res * .012, s * .1 * k, giro * -.05 * k); q('cabeza', -.05 * k - .1 * c + res * .012 + this.mira.y, -s * .07 * k + this.mira.x, Math.sin(t * .7) * .02 * (1 - k)); q('cadera', 0, -s * .09 * k, 0);
    // brazo de la espada al frente y afuera, como en el perfil; el otro abierto
    const ar = this.ar; if (ar) { q('brD', -.42 + s * .16 * k - .1 * c, -.1, -.5 - .04 * res * (1 - k)); q('coD', -1.15 - .1 * c, 0, .1); } else { q('brD', s * .62 * k - .04, 0, -.14 - .03 * res); q('coD', -.22 - .62 * c - .15 * k, 0, 0); }
    q('brI', -s * lerp(.5, .72, c) * k - .06, 0, lerp(.3, .16, k) + .03 * res); q('coI', -.32 - .62 * c - .12 * k, 0, 0); q('maI', 0, 0, .12); q('maD', 0, 0, 0);
    let alto = Math.abs(o) * .028 * k + Math.abs(o) * .03 * c + res * .004 * (1 - k);
    if (this.gesto) { this.gt += dt; const f = this.gt / this.gd, e = Math.sin(clamp(f, 0, 1) * Math.PI), en = suave(0, .14, f) * (1 - suave(.84, 1, f)); if (f >= 1) this.gesto = null; const m = (n, x, y, z, w = en) => { const a = R[n] || [0, 0, 0]; R[n] = [lerp(a[0], x, w), lerp(a[1], y, w), lerp(a[2], z, w)]; };
      if (this.gesto === 'saluda') { m('brI', -.25, 0, 1.92); m('coI', -.3, 0, .62 + Math.sin(this.gt * 11) * .4); m('maI', 0, 0, .1); m('cabeza', -.04, .1, .1); }
      else if (this.gesto === 'festeja') { m('brI', -.3, 0, 2.6); m('coI', -.25, 0, .1); m('brD', -.3, 0, -2.5); m('coD', -.3, 0, 0); alto += Math.abs(Math.sin(this.gt * 7.5)) * .12 * en; m('cabeza', -.18, 0, 0); }
      else if (this.gesto === 'tajo') { const a = suave(0, .26, f), z = suave(.26, .46, f), w = 1 - suave(.62, 1, f), g = lerp(0, 1, a) * w; m('brD', lerp(-2.6, -1.05, z), lerp(.55, -.85, z), lerp(-.5, .35, z), g); m('coD', lerp(-.95, -.12, z), 0, 0, g); m('maD', 0, 0, lerp(-.2, 1.3, z), g); m('torso', lerp(-.12, .2, z), lerp(-.55, .7, z), 0, g); m('cadera', 0, lerp(-.2, .25, z), 0, g); m('muD', lerp(.2, -.45, z), 0, 0, g); m('muI', lerp(-.25, .35, z), 0, 0, g); m('brI', .5, 0, .7, g); alto -= .03 * g; }
      else if (this.gesto === 'acaricia') { m('torso', .75, 0, 0); m('cadera', .1, 0, 0); m('muD', -.9, 0, 0); m('muI', -.75, 0, 0); m('roD', 1.45, 0, 0); m('roI', 1.35, 0, 0); m('brI', -1.05 + Math.sin(this.gt * 7) * .12, 0, .1); m('coI', -.3, 0, 0); m('cabeza', -.25, 0, 0); alto -= .16 * en; }
      else if (this.gesto === 'asombro') { m('brI', -.9, 0, .6); m('coI', -1.5, 0, 0); m('cabeza', -.3, 0, .05); m('torso', -.12, 0, 0); } }
    this.d = this.i = null; if (this.anima) this.anima(R, dt, this, k);
    const a = 1 - Math.exp(-dt * (this.gesto === 'tajo' ? 30 : 15)); for (const n in R) { const z = this.r[n] || (this.r[n] = [...R[n]]), b = h[n]; for (let i = 0; i < 3; i++) z[i] += (R[n][i] - z[i]) * a; b.rotation.set(z[0], z[1], z[2], 'YXZ'); }
    h.cadera.position.y += (.47 + alto - h.cadera.position.y) * Math.min(1, dt * 22);
    for (const [n, s] of [['d', -1], ['i', 1]]) { const w = this['w' + n] = (this['w' + n] || 0) + ((this[n] ? 1 : 0) - (this['w' + n] || 0)) * Math.min(1, dt * 10); if (this[n]) this['u' + n] = this[n]; if (w > .02 && this['u' + n]) this.alcanza(s, this['u' + n], w); }
    this.mira.lerp(this.miraA, Math.min(1, dt * 5));
    this.cuelga(dt, giro); this.parpadea(dt);
  }
  /** Dobla el codo para que la mano llegue a un punto (medido desde la cintura) */
  alcanza(s, p, w) { const br = this.h[s < 0 ? 'brD' : 'brI'], co = this.h[s < 0 ? 'coD' : 'coI'], a = co.position.length(), c = .155 + .05; V.set(p[0], p[1], p[2]).sub(br.position); const d = clamp(V.length(), .08, a + c - .004); V.normalize(); W.set(s * .55, -.8, -.25); W.addScaledVector(V, -W.dot(V)).normalize(); const m = (a * a + d * d - c * c) / (2 * d), n = Math.sqrt(Math.max(0, a * a - m * m)); E1.copy(V).multiplyScalar(m).addScaledVector(W, n); K1.copy(co.position).normalize(); Q1.setFromUnitVectors(K1, E1.clone().normalize()); br.quaternion.slerp(Q1, w); K1.set(0, -1, 0); E1.sub(V.multiplyScalar(d)).negate().normalize().applyQuaternion(Q1.clone().invert()); Q2.setFromUnitVectors(K1, E1); co.quaternion.slerp(Q2, w); }
  /** Capa, punta del sombrero y pelo: cadenas con peso, se quedan atrás al moverse */
  cuelga(dt, giro) {
    const n = Math.min(3, Math.max(1, Math.ceil(dt / .02))), d = dt / n; for (let q = 0; q < n; q++) for (const [k, amb, rig, am, ax] of [['ca1', .52, 60, 9, 1], ['ca2', .24, 46, 7, 1], ['ca3', .1, 36, 6, 1], ['go1', -.12, 90, 8, 1], ['go2', -.2, 70, 6, 1], ['pe1', .4, 60, 8, 1], ['pe2', .5, 46, 7, 1]]) {
      const e = this.r['_' + k] || (this.r['_' + k] = [0, 0, 0, 0]), v = Math.min(1, this.vel / 4), onda = k[0] === 'c' ? Math.sin(this.t * lerp(1.6, 9, v) - (+k[2]) * 1.1) * lerp(.025, .1, v) : k[0] === 'g' ? Math.sin(this.t * 2.1 + (+k[2])) * .03 + Math.sin(this.paso * 2) * .09 * v : Math.sin(this.t * 2 + (+k[2])) * .03, mx = v * amb + onda - (this.h.torso.rotation.x || 0) * (k === 'ca1' ? .7 : 0), mz2 = clamp(-giro * .16, -.5, .5) * (k[0] === 'c' ? .5 : 1);
      e[1] += ((mx - e[0]) * rig - e[1] * am) * d; e[0] += e[1] * d; e[3] += ((mz2 - e[2]) * rig - e[3] * am) * d; e[2] += e[3] * d; }
    for (const k of ['ca1', 'ca2', 'ca3', 'go1', 'go2', 'pe1', 'pe2']) { const e = this.r['_' + k]; this.h[k].rotation.set(k[0] === 'g' ? e[0] : Math.max(k === 'ca1' ? -.05 : -.12, e[0]), 0, e[2]); }
  }
  parpadea(dt) { this.par -= dt; const u = this.mat.uniforms.uCara, f = this.gesto === 'festeja' || this.gesto === 'acaricia' || this.gesto === 'saluda'; u.value = f ? this.ros.feliz : this.par < 0 ? this.ros.cierra : this.ros.abierta; if (this.par < -.12) this.par = 1.8 + Math.random() * 3.6; }
  get pos() { return this.g.position; }
}
