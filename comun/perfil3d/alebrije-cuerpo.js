// El alebrije en 3D: mitad gato, mitad zorro, con alas. Una sola malla suave; las manchas van pintadas en dos láminas (cara y costado).
import { THREE, B, organico, mete, sEl, sCa, une, lerp, clamp, suave, TAU } from './formas.js';
import { ambiente, toon, contorno, figura } from './toon.js';
const NAR = '#FBAA7F', NAR2 = '#E88C6C', CRE = '#FDDDB6', TUR = '#72D5D1', AZU = '#5FA3C4', ROS = '#F07FAE', ROS2 = '#C95C8E', TIN = '#25102B';

/* ---------- Huesos ---------- */
const LISTA = [['raiz', -1, 0, 0, 0], ['cadera', 0, 0, .235, -.125], ['pecho', 1, 0, .25, .06], ['cuello', 2, 0, .31, .13], ['cabeza', 3, 0, .378, .185],
  ['dD', 2, -.055, .205, .105], ['dD2', 5, -.06, .1, .112], ['dI', 2, .055, .205, .105], ['dI2', 7, .06, .1, .112], ['tD', 1, -.068, .205, -.135], ['tD2', 9, -.07, .09, -.185], ['tI', 1, .068, .205, -.135], ['tI2', 11, .07, .09, -.185],
  ['co1', 1, 0, .272, -.2], ['co2', 13, 0, .3, -.32], ['co3', 14, 0, .4, -.415], ['co4', 15, 0, .53, -.43], ['aD', 2, -.046, .325, .03], ['aD2', 17, -.046, .45, -.05], ['aI', 2, .046, .325, .03], ['aI2', 19, .046, .45, -.05], ['oD', 4, -.082, .515, .195], ['oI', 4, .082, .515, .195]];
const H = Object.fromEntries(LISTA.map((h, k) => [h[0], k])), RE = Object.fromEntries(LISTA.map(h => [h[0], new THREE.Vector3(h[2], h[3], h[4])]));

/* ---------- Cuerpo: volúmenes unidos, cada uno con su hueso ---------- */
const PARTES = [[H.cadera, p => sEl(p, [0, .235, -.128], [.086, .096, .1])], [H.cadera, p => sEl(p, [0, .232, -.05], [.078, .082, .1])], [H.pecho, p => sEl(p, [0, .238, .03], [.08, .088, .1])], [H.pecho, p => sEl(p, [0, .255, .095], [.082, .098, .088])], [H.cuello, p => sCa(p, [0, .3, .12], [0, .39, .18], .07, .06)]], NB = PARTES.length;
for (const [s, a, b, c, d] of [[-1, 'dD', 'dD2', 'tD', 'tD2'], [1, 'dI', 'dI2', 'tI', 'tI2']]) PARTES.push(
  [H[a], p => sCa(p, [s * .055, .212, .104], [s * .06, .11, .112], .043, .033)], [H[b], p => Math.min(sCa(p, [s * .06, .1, .112], [s * .062, .042, .113], .033, .031), 9)], [H[b], p => sEl(p, [s * .063, .031, .131], [.04, .033, .051])],
  [H[c], p => sEl(p, [s * .068, .195, -.13], [.052, .09, .08])], [H[d], p => sCa(p, [s * .071, .115, -.165], [s * .07, .072, -.19], .034, .028)], [H[d], p => sCa(p, [s * .07, .072, -.19], [s * .07, .036, -.175], .028, .029)], [H[d], p => sEl(p, [s * .07, .031, -.152], [.04, .032, .053])]);
const cuerpo = p => { let d = PARTES[0][1](p); for (let k = 1; k < PARTES.length; k++) d = une(d, PARTES[k][1](p), k < NB ? .055 : .032); return Math.max(d, .003 - p[1]); };
const pesos = (x, y, z) => { const p = [x, y, z], w = new Map(); let m = 9; const D = PARTES.map(([, f]) => { const d = f(p); if (d < m) m = d; return d; }); PARTES.forEach(([h], k) => { const e = Math.exp(-(D[k] - m) / .016); if (e > .04) w.set(h, Math.max(w.get(h) || 0, e)); }); return [...w].sort((a, b) => b[1] - a[1]).slice(0, 4).flat(); };
const craneo = p => { let d = sEl(p, [0, .437, .2], [.143, .122, .114]); d = une(d, sEl(p, [0, .394, .29], [.05, .035, .033]), .04); for (const s of [-1, 1]) { d = une(d, sCa(p, [s * .1, .402, .2], [s * .174, .376, .186], .036, .004), .026); d = une(d, sCa(p, [s * .1, .376, .2], [s * .146, .338, .19], .03, .004), .02); } return d; };
const COLA = [[0, .27, -.19], [0, .285, -.3], [0, .36, -.4], [0, .485, -.435], [0, .595, -.4], [0, .655, -.32]];

/* ---------- Pinturas ---------- */
const lam = (w, h, vb, dentro) => { const t = new THREE.Texture(); t.premultiplyAlpha = true; t.anisotropy = 4; const im = new Image(); t.lista = new Promise(ok => { im.onload = () => { const k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').drawImage(im, 0, 0, w, h); t.image = k; t.needsUpdate = true; ok(); }; im.onerror = ok; }); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}" stroke-linecap="round" stroke-linejoin="round">${dentro}</svg>`); return t; };
const rizo = (x, y, r, s, g = 0, v = 1.55, a = 9) => { const P = []; for (let k = 0; k <= 26; k++) { const t = k / 26, q = g + s * t * v * TAU, R = r * (1 - t * .86); P.push(`${(x + Math.cos(q) * R).toFixed(1)} ${(y + Math.sin(q) * R).toFixed(1)}`); } return `<path d="M${P.join('L')}" fill="none" stroke="${TUR}" stroke-width="${a}"/>`; };
const linea = (d, a = 9, c = TUR) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${a}"/>`;
// costado: x = z + .52, y = .72 − alto, en milímetros
function costado() { const cal = [[306, 432], [582, 712]].map(([a, b]) => { let d = `M${a - 12} 740L${a - 12} 648`; for (let k = 0; k <= 8; k++) d += `L${lerp(a - 10, b + 10, k / 8).toFixed(0)} ${k % 2 ? 628 : 652}`; return `<path d="${d}L${b + 12} 740Z" fill="${TUR}"/>`; }).join('');
  return lam(1024, 922, '0 0 800 720', `<path d="M592 330L570 352L592 366L564 392L590 408L566 436L592 452L578 486L604 494L640 520H820V300H640Z" fill="${CRE}"/><path d="M432 552L446 534L462 546L484 532L506 545L526 532L548 545L560 536L566 590H430Z" fill="${CRE}"/>${cal}
${rizo(388, 520, 47, 1, -2.2, 1.5, 11)}${rizo(604, 505, 27, -1, 2.4, 1.3, 8.5)}${linea('M604 532Q612 552 603 570', 8)}${linea('M352 470Q372 432 414 436Q452 440 462 468', 10)}${rizo(489, 452, 26, -1, 2.7, 1.25, 9)}${linea('M515 456Q548 464 552 438', 9)}
<path d="M40 330L78 312L84 282L112 296L128 262L152 268L160 236L186 236L186 206L214 200L330 40V-60H-20V330Z" fill="${TUR}"/>${rizo(136, 352, 25, 1, .6, 1.3, 8.5)}${linea('M150 384Q172 402 196 392', 8)}`); }
const pest = TIN, ojo = (s, t) => { const X = v => s * v, x = 67;
  if (t === 'cierra') return `<path d="M${X(x - 32)} 12Q${X(x - 4)} 34 ${X(x + 31)} 9" fill="none" stroke="${pest}" stroke-width="8"/>`; if (t === 'feliz') return `<path d="M${X(x - 32)} 18Q${X(x - 2)} -18 ${X(x + 32)} 12" fill="none" stroke="${pest}" stroke-width="8.5"/>`;
  const f = `M${X(x - 34)} 34C${X(x - 40)} 4 ${X(x - 24)} -30 ${X(x + 2)} -30C${X(x + 24)} -30 ${X(x + 33)} -14 ${X(x + 36)} 2C${X(x + 34)} 26 ${X(x + 16)} 40 ${X(x - 10)} 39C${X(x - 22)} 38 ${X(x - 30)} 37 ${X(x - 34)} 34Z`, id = 'o' + (s > 0 ? 1 : 0);
  return `<clipPath id="${id}"><path d="${f}"/></clipPath><path d="${f}" fill="#8FE6DF"/><g clip-path="url(#${id})"><rect x="${s > 0 ? 20 : -120}" y="-36" width="100" height="34" fill="#3C93A6"/><ellipse cx="${X(x)}" cy="0" rx="44" ry="17" fill="#5CBFC4"/><ellipse cx="${X(x - 4)}" cy="6" rx="21" ry="28" fill="#1B0C22"/></g><path d="${f}" fill="none" stroke="${pest}" stroke-width="5.500"/><path d="M${X(x - 33)} 8C${X(x - 28)} -20 ${X(x - 14)} -31 ${X(x + 3)} -31C${X(x + 22)} -31 ${X(x + 32)} -18 ${X(x + 50)} -22C${X(x + 44)} -10 ${X(x + 40)} -4 ${X(x + 35)} 4" fill="none" stroke="${pest}" stroke-width="9"/><circle cx="${X(x) - 9}" cy="-9" r="8.500" fill="#fff"/><circle cx="${X(x) + 9}" cy="21" r="4" fill="#DFFBF7"/>`; };
const cara = t => lam(640, 640, '-160 -160 320 320', `<path d="M-160 50C-128 36 -104 40 -84 46C-60 50 -44 34 -34 14C-26 0 -14 -4 0 -4C14 -4 26 0 34 14C44 34 60 50 84 46C104 40 128 36 160 50V160H-160Z" fill="${CRE}"/><path d="M-31 -125C-22 -84 -8 -58 0 -26C8 -58 22 -84 31 -125Z" fill="${TUR}"/>${[-1, 1].map(s => `<path d="M${s * 47} -92C${s * 34} -78 ${s * 30} -66 ${s * 29} -50C${s * 42} -58 ${s * 50} -72 ${s * 47} -92ZM${s * 72} -84C${s * 58} -72 ${s * 53} -64 ${s * 52} -52C${s * 64} -58 ${s * 73} -68 ${s * 72} -84Z" fill="${TUR}"/><ellipse cx="${s * 48}" cy="-38" rx="13" ry="7.500" fill="${CRE}" transform="rotate(${s * -20} ${s * 48} -38)"/><path d="M${s * 146} 22C${s * 128} 26 ${s * 114} 32 ${s * 104} 44C${s * 120} 48 ${s * 136} 42 ${s * 146} 22ZM${s * 144} 56C${s * 128} 56 ${s * 114} 60 ${s * 106} 70C${s * 122} 76 ${s * 136} 70 ${s * 144} 56Z" fill="${TUR}"/>${ojo(s, t)}`).join('')}
${t === 'feliz' ? `<path d="M-22 56C-16 62 16 62 22 56C22 80 12 92 0 92C-12 92 -22 80 -22 56Z" fill="#5B1530" stroke="${pest}" stroke-width="5"/><path d="M-13 80C-8 74 8 74 13 80C9 88 4 90 0 90C-4 90 -9 88 -13 80Z" fill="#F0776B"/>` : `<path d="M-32 54Q-28 68 -14 68Q-2 67 0 53Q2 67 14 68Q28 68 32 54M0 53V42" fill="none" stroke="${pest}" stroke-width="5.500"/>`}`);
let PINT = null; const pinturas = () => PINT || (PINT = { abierta: cara('abierta'), cierra: cara('cierra'), feliz: cara('feliz'), lado: costado() });

/* ---------- Malla ---------- */
let GEO = null;
function malla() {
  if (GEO) return GEO; const b = new B({ jit: 0, ao: false });
  b.hueso = pesos; const c = organico(cuerpo, [-.14, -.02, -.25], [.14, .45, .25], 39, () => NAR); mete(b, c, undefined, 7);
  b.hueso = H.cabeza; mete(b, organico(craneo, [-.19, .3, .07], [.19, .57, .34], 29, () => NAR), undefined, 6); b.esf(.0145, .0105, .011, 0, .409, .322, '#D9788A', { seg: 10, tapa: 7, m: 1 });
  // dedos y pechera
  for (const [s, k] of [[-1, 'dD2'], [1, 'dI2'], [-1, 'tD2'], [1, 'tI2']]) { b.hueso = H[k]; const z = k[0] === 'd' ? .176 : -.105, x = s * (k[0] === 'd' ? .063 : .07); for (const q of [-.013, .013]) b.barra(x + q, .034, z + .001, x + q, .018, z + .003, .0035, TIN, { seg: 4, m: 0 }); }
  b.hueso = H.pecho; for (const [x, y, z, l, r] of [[0, .3, .165, .1, .03], [-.032, .305, .152, .085, .027], [.032, .305, .152, .085, .027], [-.018, .245, .17, .07, .024], [.02, .24, .17, .066, .024]]) b.mechon([[x, y, z], [x * 1.15, y - l * .5, z + .028], [x * 1.3, y - l, z + .022]], t => r * Math.pow(1 - t, .7), CRE, { seg: 7, n: 6 });
  // cola esponjada
  const cv = new THREE.CatmullRomCurve3(COLA.map(p => new THREE.Vector3(...p))), M = cv.getSpacedPoints(30), pc = (x, y, z) => { let q = 0, m = 9; M.forEach((v, k) => { const d = (v.y - y) ** 2 + (v.z - z) ** 2; if (d < m) { m = d; q = k; } }); const t = q / 30 * 3.999, i = Math.min(3, Math.floor(t)), f = suave(.55, 1, t - i); return [H.co1 + i, 1 - f, H.co1 + Math.min(3, i + 1), f]; };
  b.hueso = pc; b.mechon(COLA, t => t < .5 ? lerp(.034, .07, suave(0, .5, t)) : .07 * Math.pow(Math.max(0, 1 - Math.pow((t - .5) * 2, 2.3)), .7), NAR, { seg: 12, n: 18, m: 7 });
  for (const [a, m, p, r] of [[[0, .43, -.46], [0, .43, -.52], [0, .465, -.545], .03], [[0, .33, -.41], [0, .315, -.455], [0, .33, -.49], .028], [[0, .53, -.45], [0, .55, -.505], [0, .595, -.515], .028], [[0, .6, -.38], [0, .66, -.37], [0, .72, -.3], .04]]) b.mechon([a, m, p], t => r * Math.pow(1 - t, .7), NAR, { seg: 7, n: 6, m: 7 });
  // orejas
  for (const s of [-1, 1]) { b.hueso = s < 0 ? H.oD : H.oI; b.entra(s * .084, .5, .19, -.12, s * .42, s * -.36); const w = v => .064 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, .16 + .84 * v))), .72); b.superficie(10, 9, (u, v) => { const q = (u - .5) * 2; return [q * w(v), v * .205 - .01, -.026 * (1 - q * q) * (1 - v * .6) + .012]; }, (u, v) => Math.abs(u - .5) > .3 || v > .72 ? TUR : AZU, { grosor: .014, dentro: (u, v) => v < .42 + .1 * Math.abs(Math.sin(u * 9)) ? NAR : TUR }); for (const [x, l, g] of [[-.022, .062, -.2], [.0, .088, 0], [.024, .058, .24]]) b.mechon([[x * .7, .012, .002], [x + g * .03, .012 + l * .55, .016], [x + g * .09, .012 + l, .012]], t => .0155 * Math.pow(Math.sin(Math.min(1, .3 + t * .9) * Math.PI / 2 + (t > .5 ? (t - .5) * 3 : 0)), .8), ROS, { seg: 6, n: 6 }); b.sale(); }
  // alas: plumas largas turquesa y cobertoras rosas
  const hoja = (l, a) => { const P = []; for (let k = 0; k <= 5; k++) { const t = k / 5; P.push([l * t, -a * Math.sin(Math.PI * Math.pow(.12 + .88 * t, 1.25)) * .5]); } for (let k = 4; k >= 0; k--) { const t = k / 5; P.push([l * t, a * Math.sin(Math.PI * Math.pow(.12 + .88 * t, 1.25)) * .5]); } return P; };
  for (const s of [-1, 1]) { const x0 = s * .05, pon = (h, u, v, g, l, a, d, c) => { b.hueso = h; b.entra(x0 + s * d, .325 + v, .03 - u, 0, Math.PI / 2, 0); b.placa(hoja(l, a), .0085, 0, 0, 0, c, { rz: g }); b.sale(); }, [h1, h2] = s < 0 ? [H.aD, H.aD2] : [H.aI, H.aI2];
    [[.13, .19, 1.02, .2, .052], [.12, .165, .8, .205, .054], [.105, .14, .56, .195, .053], [.09, .115, .33, .175, .05], [.07, .09, .1, .15, .046], [.05, .06, -.12, .125, .042], [.03, .035, -.34, .1, .038]].forEach(([u, v, g, l, a], k) => pon(k < 4 ? h2 : h1, u, v, g, l, a, -.004 - k * .0022, k % 2 ? TUR : '#7FDAD8'));
    [[.115, .175, 1.0, .115, .046], [.095, .145, .72, .115, .046], [.075, .115, .44, .108, .044], [.055, .08, .16, .1, .042], [.035, .045, -.12, .085, .038], [.015, .015, -.4, .07, .034]].forEach(([u, v, g, l, a], k) => pon(k < 2 ? h2 : h1, u, v, g, l, a, .008 - k * .0016, k % 2 ? ROS : '#F593BB'));
    b.hueso = (x, y) => { const k = suave(.42, .5, y); return [h1, 1 - k, h2, k]; }; b.mechon([[x0 - s * .01, .305, .045], [x0 + s * .006, .365, .01], [x0 + s * .008, .44, -.055], [x0 + s * .006, .52, -.105]], t => lerp(.019, .009, t), ROS2, { seg: 7, n: 7 }); }
  return (GEO = b.geo());
}

/** La figura con sus huesos; quien la mueve es alebrije.js */
export class Cuerpo {
  constructor({ luz } = {}) {
    this.g = new THREE.Group(); this.A = ambiente(luz); const P = pinturas(); this.P = P; const L = LISTA.map(() => new THREE.Bone()); this.h = {}; LISTA.forEach(([n, p], k) => { const b = L[k]; b.name = n; this.h[n] = b; if (p >= 0) { b.position.copy(RE[n]).sub(RE[LISTA[p][0]]); L[p].add(b); } else b.position.copy(RE[n]); }); L[0].updateMatrixWorld(true); this.esq = new THREE.Skeleton(L); this.g.add(L[0]);
    this.mat = toon(this.A, { cara: P.abierta, caja: new THREE.Vector4(-.16, .277, .32, .32), desde: .185, perfil: P.lado, cajaL: new THREE.Vector4(-.52, 0, .8, .72) }); this.fig = figura(malla(), this.mat, contorno(this.A, { g: .0105, min: 1 }), this.esq); this.g.add(this.fig); this.lista = Promise.all(Object.values(P).map(t => t.lista));
  }
}
