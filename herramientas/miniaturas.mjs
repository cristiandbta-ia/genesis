// Dibuja las miniaturas de los juegos en pixel art (160×120, ampliadas ×4) y las guarda en comun/img/juegos/.
// Todo el arte es código propio, sin librerías: node herramientas/miniaturas.mjs [carpeta de salida]
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const W = 160, H = 120, ESCALA = 4;
const N = { noche: '#0E0720', fondo: '#1A0F2E', violeta: '#2A1A4A', morado: '#4A2C7A', lila: '#7A55B5', tinta: '#F3EAFF', suave: '#B9A2E6', mag: '#FF3DCB', magS: '#B01C8E', cian: '#2EE6E6', cianS: '#1690A8', lima: '#7CFF4F', limaS: '#3F9A2A', nar: '#FF8A1F', narS: '#B4520E', oro: '#FFD84A', oroS: '#B47A10', rojo: '#FF4D4D', negro: '#07040F' };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

function lienzo() {
  const px = new Array(W * H).fill(N.fondo);
  const L = {
    px,
    p(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; },
    r(x, y, w, h, c) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) L.p(x + i, y + j, c); },
    // Degradado vertical entre varios colores, con trama de puntos.
    cielo(y0, y1, cs) { for (let y = y0; y < y1; y += 1) for (let x = 0; x < W; x += 1) { const t = ((y - y0) / (y1 - y0)) * (cs.length - 1); const k = Math.min(cs.length - 2, Math.floor(t)); L.p(x, y, cs[k + (t - k > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0)]); } },
    disco(cx, cy, r, c, ry = r) { for (let y = -Math.ceil(ry); y <= ry; y += 1) for (let x = -Math.ceil(r); x <= r; x += 1) if ((x * x) / (r * r) + (y * y) / (ry * ry) <= 1) L.p(cx + x, cy + y, c); },
    aro(cx, cy, r, c, g = 1) { for (let y = -r - 1; y <= r + 1; y += 1) for (let x = -r - 1; x <= r + 1; x += 1) { const d = Math.hypot(x, y); if (d <= r && d > r - g) L.p(cx + x, cy + y, c); } },
    // Resplandor: puntos cada vez más separados hacia afuera.
    luz(cx, cy, r, c, f = 0.7) { for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const d = Math.hypot(x, y) / r; if (d < 1 && (1 - d) * f > (BAYER[(((cy + y) % 4 + 4) % 4) * 4 + (((cx + x) % 4 + 4) % 4)] + 0.5) / 16) L.p(cx + x, cy + y, c); } },
    linea(x0, y0, x1, y1, c, g = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k += 1) L.r(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), g, g, c); },
    poli(pts, c) { const ys = pts.map((q) => q[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y += 1) { const xs = []; pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length]; if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)); }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x += 1) L.p(x, y, c); } },
    // Dibujo por filas de letras; «.» es transparente. Con borde oscuro para que se lea.
    s(x, y, filas, col, { borde = N.negro, k = 1, espejo = false, cabeza = false } = {}) {
      const f = (cabeza ? [...filas].reverse() : filas).map((q) => (espejo ? [...q].reverse().join('') : q));
      if (borde) f.forEach((q, j) => [...q].forEach((ch, i) => { if (ch !== '.') L.r(x + i * k - 1, y + j * k - 1, k + 2, k + 2, borde); }));
      f.forEach((q, j) => [...q].forEach((ch, i) => { if (ch !== '.') L.r(x + i * k, y + j * k, k, k, col[ch]); }));
    },
    estrellas(n, y1 = H, sem = 7) { let a = sem; const z = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let k = 0; k < n; k += 1) { const x = Math.floor(z() * W), y = Math.floor(z() * y1); const t = z(); L.p(x, y, t > 0.7 ? N.tinta : t > 0.3 ? N.suave : N.lila); if (t > 0.93) { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.p(x + i, y + j, N.lila); } } },
  };
  return L;
}

// ---------- Piezas que se repiten ----------
const ficha = (L, x, y, r = 5) => { L.luz(x, y, r + 5, N.oroS, 0.5); L.disco(x, y, r + 1, N.negro); L.disco(x, y, r, N.oro); L.aro(x, y, r, N.oroS); L.r(x - 1, y - r + 3, 2, (r - 3) * 2 + 1, N.oroS); L.p(x - r + 3, y - 2, '#FFFFFF'); L.p(x - r + 3, y - 1, '#FFFFFF'); };
const NAVE = ['......a......', '......a......', '.....aba.....', '.....aba.....', '....abbba....', '....abwba....', '....abwba....', '...aabbbaa...', '..aaabbbaaa..', '.aacabbbacaa.', 'aaccabbbaccaa', 'aac.addda.caa', 'a...ad.da...a'];
const nave = (L, x, y, c1, c2, k = 1, arriba = true) => { if (arriba) { L.luz(x + 6 * k, y + 14 * k, 7 * k, N.nar, 0.8); L.r(x + 5 * k, y + 13 * k, 3 * k, 3 * k, N.oro); L.r(x + 6 * k, y + 16 * k, k, 2 * k, N.nar); } else { L.luz(x + 6 * k, y - 2 * k, 7 * k, N.nar, 0.8); L.r(x + 5 * k, y - 3 * k, 3 * k, 3 * k, N.oro); L.r(x + 6 * k, y - 5 * k, k, 2 * k, N.nar); } L.s(x, y, NAVE, { a: c1, b: N.tinta, c: c2, d: N.lila, w: N.cianS }, { k, cabeza: !arriba }); };
function roca(L, x, y, r, sem = 1, tono = ['#8A5A44', '#B47A58', '#5C3830']) {
  const pts = (q) => Array.from({ length: 11 }, (_, k) => { const a = (k / 11) * Math.PI * 2; const t = q * (0.84 + (((k * 37 + sem * 13) % 7) / 40)); return [x + Math.cos(a) * t, y + Math.sin(a) * t]; });
  L.poli(pts(r + 1.6), N.negro); L.poli(pts(r), tono[2]); L.poli(pts(r).map(([a, b]) => [a * 0.86 + x * 0.14 - r * 0.1, b * 0.86 + y * 0.14 - r * 0.12]), tono[0]); L.poli(pts(r).map(([a, b]) => [a * 0.5 + x * 0.5 - r * 0.28, b * 0.42 + y * 0.58 - r * 0.38]), tono[1]);
  for (const [i, j, q] of [[-0.3, 0.12, 0.2], [0.34, -0.2, 0.15], [0.2, 0.44, 0.13]]) if (r * q >= 1) { L.disco(x + r * i, y + r * j, r * q, tono[2]); L.disco(x + r * i + 1, y + r * j + 1, Math.max(0.6, r * q - 1), '#4A2C28'); }
}
function ciudad(L, base, cols, sem, alto = 40, luz = N.oro) {
  let a = sem; const z = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let x = -4; x < W;) { const w = 10 + Math.floor(z() * 12), h = Math.floor(alto * (0.4 + z() * 0.6)); L.r(x, base - h, w, h, cols[0]); L.r(x, base - h, w, 1, cols[1]); if (z() > 0.6) L.r(x + (w >> 1), base - h - 5, 1, 5, cols[1]); for (let j = base - h + 4; j < base - 3; j += 5) for (let i = x + 2; i < x + w - 2; i += 4) if (z() > 0.55) L.r(i, j, 2, 2, z() > 0.7 ? luz : cols[1]); x += w + 1; }
}
const nota = (L, x, y, c, cs, rx = 9) => { const ry = Math.max(2, rx * 0.55); L.luz(x, y, rx + 5, cs, 0.6); L.disco(x, y + 1, rx + 1, N.negro, ry + 1); L.disco(x, y + 1, rx, cs, ry); L.disco(x, y, rx, c, ry); L.disco(x, y, rx * 0.45, N.fondo, ry * 0.45); L.r(x - rx * 0.6, y - ry * 0.6, Math.max(1, rx * 0.4), 1, '#FFFFFF'); };

// ---------- Escenas ----------
const ESCENAS = {
  carrera(L) {
    L.cielo(0, 62, [N.noche, N.violeta, N.morado, N.magS, N.nar]); L.estrellas(34, 30);
    L.disco(80, 48, 25, N.oro); for (let y = 24; y < 74; y += 1) if (y > 38 && (y - 38) % 7 < 1 + (y - 38) / 9) for (let x = 50; x < 111; x += 1) if (L.px[y * W + x] === N.oro) L.p(x, y, N.magS);
    for (let y = 24; y < 40; y += 1) for (let x = 54; x < 107; x += 1) if (L.px[y * W + x] === N.oro && y < 34) L.p(x, y, '#FFF0A0');
    ciudad(L, 63, [N.violeta, N.lila], 11, 26, N.cian);
    L.r(0, 62, W, 58, '#160B2A'); for (let k = -12; k <= 12; k += 1) L.linea(80 + k * 8, 62, 80 + k * 44, 120, N.morado); for (let k = 0; k < 9; k += 1) L.r(0, 62 + Math.round((k * k) * 0.95), W, 1, N.morado);
    L.poli([[70, 62], [91, 62], [156, 121], [4, 121]], '#231540');
    L.linea(70, 62, 4, 120, N.cian, 2); L.linea(90, 62, 155, 120, N.cian, 2);
    for (const l of [-1, 1]) for (const [a, b] of [[0.06, 0.14], [0.24, 0.38], [0.54, 0.8]]) { const X = (t) => 80 + l * (3.5 + t * 22); L.linea(X(a), 62 + a * 58, X(b), 62 + b * 58, N.tinta, b > 0.5 ? 2 : 1); }
    ficha(L, 50, 82, 5); ficha(L, 62, 70, 3); L.s(104, 73, ['...n...', '...n...', '..nnn..', '..www..', '.nnnnn.', '.nnnnn.', 'ddddddd'], { n: N.nar, w: N.tinta, d: N.narS });
    L.luz(80, 113, 30, N.mag, 0.7);
    L.s(60, 88, ['..........hhhhhhhhhhhhhhhhhhh...........', '.........hwwwwwwwwwwwwwwwwwwwwh.........', '........hwwggggggggggggggggggwwh........', '.......hwwggggggggggggggggggggwwh.......', '......mmmmmmmmmmmmmmmmmmmmmmmmmmmm......', '....mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm....', '...mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm...', '..pppppppppppppppppppppppppppppppppppp..', '..mrrrrrrmmssssssssssssssssssssmmrrrrrrm', '..mrrooorrmsssssttttttttttsssssmrrooorrm', '..mrrrrrrmmssssssssssssssssssssmmrrrrrrm', '..mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm.', '..ssssssssssssssssssssssssssssssssssss..', '..kkkkkkkkk....................kkkkkkkkk', '..kkkkkkkkk....................kkkkkkkkk', '...kkkkkkk......................kkkkkkk.'].map((q) => q.padEnd(40, '.')), { h: N.magS, w: N.magS, g: '#8FF5F5', m: N.mag, p: '#FF9BE4', s: '#7A1264', r: N.rojo, o: N.oro, t: N.tinta, k: '#120A22' });
  },
  salto(L) {
    L.cielo(0, 94, [N.noche, N.violeta, N.morado, '#7A2C8A']); L.estrellas(46, 60, 5); L.luz(126, 24, 26, N.lila, 0.6); L.disco(126, 24, 12, N.tinta); L.disco(122, 21, 3, N.suave); L.disco(130, 28, 2, N.suave);
    ciudad(L, 96, ['#251547', N.morado], 5, 56, N.lila); ciudad(L, 96, [N.fondo, N.cianS], 23, 34, N.oro);
    L.r(0, 95, W, 25, '#1C1036'); L.r(0, 95, W, 2, N.cian); L.r(0, 97, W, 1, N.cianS); for (let x = 4; x < W; x += 22) { L.r(x, 106, 12, 2, N.lila); } for (let x = 0; x < W; x += 11) L.p(x, 113, N.morado);
    for (const x of [92, 107]) { L.luz(x + 6, 88, 13, N.magS, 0.6); L.s(x, 82, ['mmmmmmmmmmmm', 'mppppppppppm', 'mpmmmmmmmmsm', 'mpmssssssmsm', 'mpmsmmmmsmsm', 'mpmsmmmmsmsm', 'mpmsmmmmsmsm', 'mpmsmmmmsmsm', 'mpmssssssmsm', 'mpmmmmmmmmsm', 'mssssssssssm', 'mmmmmmmmmmmm'], { m: N.mag, p: '#FF9BE4', s: N.magS }); }
    for (const [x, y] of [[34, 78], [44, 58], [58, 43], [116, 42], [132, 55], [144, 74]]) ficha(L, x, y, 4);
    for (const [x, y, w] of [[44, 48, 22], [38, 56, 26], [48, 64, 16]]) L.r(x, y, w, 1, N.cian);
    // Corredor: casco, bufanda y botas de neón.
    L.luz(86, 52, 24, N.cianS, 0.6);
    L.s(66, 32, ['............cccccc....', '...........cccccccc...', '...........cchhhhhhh..', '...........cchhwhhhh..', 'mm.........cchhhhhhh..', 'mmmm..mm...cccccccc...', '..mmmmmmmmmmmmmmm.....', '....mm..mmmmmmmmm.....', '..........tttttt..tt..', '.........ttttttttttt..', '.........ttttttttt....', '..........tttttt......', '..........dddddd......', '.....dddddddddddddd...', '....ddddd.....ddddddd.', '...ddd...........dddoo', '..ooo.............oooo', '..oo...............oo.', '.ooo..................'], { c: N.cian, h: '#123048', w: '#FFFFFF', m: N.mag, t: N.tinta, d: N.lila, o: N.nar }, { k: 2 });
  },
  torre(L) {
    L.cielo(0, 120, ['#120A2E', N.violeta, N.morado, '#8A3A9A', '#E0658A']); L.estrellas(38, 46, 3);
    for (const [x, y, w] of [[8, 74, 34], [112, 62, 40], [120, 94, 36], [2, 100, 30], [104, 30, 24]]) { L.r(x, y, w, 4, '#B27AD0'); L.r(x + 5, y - 3, w - 14, 3, '#CFA0E6'); L.r(x + 3, y + 4, w - 8, 2, '#8A52B0'); }
    const cs = [[N.mag, '#FF9BE4', N.magS], [N.cian, '#B4FBFB', N.cianS], [N.nar, '#FFC48A', N.narS], [N.lima, '#CFFFBE', N.limaS]];
    const bloque = (x, y, w, [c, l, s]) => { L.r(x - 1, y - 1, w + 2, 13, N.negro); L.r(x, y, w, 11, c); L.r(x, y, w, 2, l); L.r(x, y + 9, w, 2, s); L.r(x + w - 2, y + 1, 2, 10, s); for (let i = x + 5; i < x + w - 6; i += 9) { L.r(i, y + 4, 4, 4, s); L.r(i, y + 4, 4, 1, N.negro); L.r(i + 1, y + 5, 2, 2, N.oro); } };
    [[42, 78], [44, 74], [44, 70], [47, 66], [49, 62], [49, 58], [52, 54]].forEach(([x, w], i) => bloque(x, 108 - i * 12, w, cs[i % 4]));
    L.r(76, 0, 2, 12, N.suave); L.r(66, 12, 22, 2, N.suave); L.linea(66, 13, 60, 18, N.suave); L.linea(87, 13, 95, 18, N.suave); L.luz(80, 23, 34, N.cianS, 0.4); bloque(54, 18, 54, cs[3]);
    for (const x of [55, 104]) for (let y = 31; y < 35; y += 2) L.p(x, y, N.tinta);
    for (const [x, y] of [[46, 31], [114, 33], [40, 24], [120, 22]]) { L.r(x - 2, y, 5, 1, N.oro); L.r(x, y - 2, 1, 5, N.oro); }
  },
  meteoros(L) {
    L.cielo(0, 120, [N.negro, N.noche, N.fondo, '#3A1430']); L.estrellas(80, 120, 9); L.luz(22, 100, 40, N.morado, 0.6); L.disco(20, 104, 21, N.morado); L.disco(16, 100, 16, N.lila); L.disco(12, 97, 9, N.suave); for (let k = -31; k < 32; k += 1) { L.p(20 + k, 104 - k * 0.22, N.mag); L.p(20 + k, 105 - k * 0.22, N.magS); }
    const cola = (x, y, r) => { for (let k = 0; k < 9; k += 1) L.disco(x + k * 3.2 + r * 0.3, y - k * 3.4 - r * 0.3, Math.max(1, r - k * (r / 9)), [N.oro, N.oro, N.nar, N.nar, N.nar, N.narS, N.narS, '#6A2A18', '#6A2A18'][k]); };
    cola(116, 38, 17); roca(L, 116, 38, 18, 2); cola(52, 30, 10); roca(L, 52, 30, 11, 5); cola(140, 84, 7); roca(L, 140, 84, 8, 3); roca(L, 80, 14, 6, 4);
    for (const y of [70, 57, 44]) { L.luz(79, y + 3, 6, N.limaS, 0.8); L.r(78, y, 3, 8, N.lima); L.r(79, y, 1, 7, '#FFFFFF'); }
    L.luz(79, 98, 26, N.magS, 0.6); nave(L, 60, 78, N.mag, N.magS, 3);
  },
  ritmo(L) {
    L.cielo(0, 120, [N.noche, N.violeta, '#3E1A66']); L.estrellas(26, 50, 13); L.luz(80, 10, 50, N.morado, 0.8);
    for (let k = 0; k < 16; k += 1) { const h = 6 + ((k * 29) % 23); for (const x of [k * 4, W - 3 - k * 4]) { L.r(x, 60 - h, 3, h, k % 3 ? N.morado : N.lila); L.r(x, 60 - h, 3, 1, N.mag); } }
    const X = (l, t) => 80 + l * (12 + t * 56); // borde de carril, l de -1 a 1
    const Y = (t) => 14 + t * 106;
    const cs = [[N.mag, N.magS], [N.cian, N.cianS], [N.lima, N.limaS]];
    for (let y = 14; y < 120; y += 1) { const t = (y - 14) / 106; const a = X(-1, t), b = X(1, t); for (let x = Math.round(a); x < b; x += 1) { const c = Math.min(2, Math.floor(((x - a) / (b - a)) * 3)); L.p(x, y, c === 1 ? '#24143F' : '#1B0E33'); } }
    for (let k = 0; k < 9; k += 1) { const t = (k / 9) ** 1.6; L.r(X(-1, t), Y(t), X(1, t) - X(-1, t), 1, '#3B2468'); }
    [-1, -1 / 3, 1 / 3, 1].forEach((l, k) => L.linea(X(l, 0), Y(0), X(l, 1), Y(1), k % 3 ? N.lila : N.tinta, k % 3 ? 1 : 2));
    const c = (k) => (k - 1) * (2 / 3);
    L.poli([[X(c(2), 0.2) - 2, Y(0.2)], [X(c(2), 0.2) + 2, Y(0.2)], [X(c(2), 0.6) + 6, Y(0.6)], [X(c(2), 0.6) - 6, Y(0.6)]], N.limaS); nota(L, X(c(2), 0.6), Y(0.6), ...cs[2], 11);
    L.r(X(-1, 0.86) - 3, Y(0.86), X(1, 0.86) - X(-1, 0.86) + 7, 2, '#FFFFFF');
    for (let k = 0; k < 3; k += 1) { L.disco(X(c(k), 0.86), Y(0.86), 15, cs[k][1], 8); L.disco(X(c(k), 0.86), Y(0.86), 12, N.fondo, 6); }
    L.luz(X(c(0), 0.86), Y(0.86), 25, N.mag, 0.9); nota(L, X(c(0), 0.86), Y(0.86) - 1, '#FFB0EC', N.mag, 13); nota(L, X(c(1), 0.42), Y(0.42), ...cs[1], 9); nota(L, X(c(0), 0.24), Y(0.24), ...cs[0], 6); nota(L, X(c(1), 0.08), Y(0.08), ...cs[1], 4);
    for (const [x, y] of [[14, 92], [50, 78], [18, 74], [42, 66]]) { L.r(x - 2, y, 5, 1, N.oro); L.r(x, y - 2, 1, 5, N.oro); }
    L.s(118, 12, ['....mmmmmm', '....mmmmmm', '....m....m', '....m....m', '....m....m', '.mmmm.mmmm', 'mmmmmmmmmm', '.mmm..mmm.'], { m: N.oro }, { k: 2 });
  },
  galactica(L) {
    L.cielo(0, 120, [N.negro, N.noche, '#101A3E', '#17264E']); L.estrellas(76, 100, 21); L.luz(134, 24, 34, N.magS, 0.4); L.luz(20, 40, 30, N.cianS, 0.35);
    for (const [x, k] of [[62, 0], [92, 0]]) { L.linea(x, 72, 79, 42, N.cian, 3); L.linea(x + 1, 72, 80, 42, '#FFFFFF'); }
    L.luz(80, 30, 34, N.nar, 0.7); roca(L, 80, 24, 20, 6, ['#A34A38', '#E07A50', '#5C2420']); for (const [x, y] of [[66, 44], [94, 46], [80, 48], [60, 38], [101, 36]]) { L.r(x, y, 3, 3, N.oro); L.p(x + 1, y + 1, '#FFFFFF'); }
    roca(L, 24, 24, 8, 2); roca(L, 138, 46, 9, 3);
    // La nave nodriza.
    L.luz(80, 112, 60, N.cianS, 0.4); L.poli([[-2, 121], [10, 108], [44, 102], [62, 95], [98, 95], [116, 102], [150, 108], [162, 121]], N.negro); L.poli([[0, 121], [12, 110], [46, 104], [64, 97], [96, 97], [114, 104], [148, 110], [160, 121]], '#5A6A96'); L.poli([[12, 110], [46, 104], [64, 97], [96, 97], [114, 104], [148, 110], [148, 112], [12, 112]], '#93A6D0'); L.r(70, 101, 21, 5, N.negro); L.r(71, 102, 19, 3, N.cian); for (let x = 12; x < 150; x += 8) L.r(x, 115, 4, 2, x % 24 < 12 ? N.oro : N.cian); L.r(0, 113, W, 1, '#3A4670');
    nave(L, 49, 68, N.mag, N.magS, 2); nave(L, 85, 68, N.cian, N.cianS, 2); nave(L, 12, 64, N.lima, N.limaS, 2); nave(L, 122, 64, N.nar, N.narS, 2);
  },
  vitral(L) {
    L.r(0, 0, W, H, '#1E1438'); for (let y = 0; y < H; y += 10) for (let x = (y / 10) % 2 ? -8 : 0; x < W; x += 16) { L.r(x, y, 15, 9, (x * 3 + y) % 7 < 3 ? '#2C1E50' : '#271A47'); L.r(x, y, 15, 1, '#3B2A66'); }
    const dentro = (x, y, m = 0) => { const cx = 80, w = 41 - m; if (y > 112 - m) return false; if (y >= 46) return Math.abs(x - cx) <= w; const R = 72 - m; return y >= 4 && Math.hypot(x - (cx - 31), y - 46) <= R && Math.hypot(x - (cx + 31), y - 46) <= R; };
    const vidrio = [['#FF6AD8', N.mag, N.magS], ['#8FF5F5', N.cian, N.cianS], ['#C2FFAE', N.lima, N.limaS], ['#FFB870', N.nar, N.narS], ['#FFF0A0', N.oro, N.oroS], ['#B48AFF', '#8A5AE6', '#5A34A8']];
    L.luz(80, 60, 78, N.morado, 0.9);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      if (!dentro(x, y)) continue; let c;
      if (!dentro(x, y, 4)) c = dentro(x, y, 2) ? '#6E5AA0' : '#A890D8';
      else {
        const dx = x - 80, dy = y - 62, d = Math.hypot(dx, dy), a = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 12) % 12; const fa = (((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 12) % 1;
        const anillo = d < 9 ? 0 : d < 22 ? 1 : d < 36 ? 2 : 3; const v = anillo === 0 ? 4 : anillo === 1 ? (a % 2 ? 3 : 0) : anillo === 2 ? (a % 2 ? 5 : 1) : [2, 0, 1, 5, 3, 1, 2, 5, 0, 3, 1, 0][a];
        const plomo = [9, 22, 36].some((r) => Math.abs(d - r) < 0.9) || (anillo > 0 && Math.min(fa, 1 - fa) * d * 0.52 < 0.8);
        c = plomo ? N.negro : vidrio[v][(x + y * 2) % 23 < 4 ? 0 : dx + dy > 26 ? 2 : 1];
      }
      L.p(x, y, c);
    }
    for (const [x, y, c] of [[16, 24, 0], [140, 34, 1], [20, 76, 2], [138, 88, 3]]) { L.luz(x + 2, y + 2, 13, vidrio[c][2], 0.7); L.poli([[x - 7, y + 4], [x - 1, y - 7], [x + 8, y - 1], [x + 5, y + 8]], N.negro); L.poli([[x - 5, y + 3], [x - 1, y - 5], [x + 6, y - 1], [x + 4, y + 6]], vidrio[c][1]); L.linea(x - 3, y + 1, x, y - 3, vidrio[c][0]); L.p(x - 2, y - 1, '#FFFFFF'); }
  },
  banda(L) {
    L.cielo(0, 88, [N.noche, '#2A1050', '#5A1E78']);
    for (const [x, c, f] of [[20, '#6A2C9A', 34], [60, '#8A2C8A', 58], [100, '#2C6A9A', 102], [140, '#3A7A5A', 126]]) { for (let y = 6; y < 88; y += 1) { const t = y / 88, cx = x + (f - x) * t, w = 3 + t * 17; for (let i = -w; i < w; i += 1) if ((Math.round(cx + i) + y) % 2) L.p(cx + i, y, c); } L.r(x - 5, 0, 10, 6, '#120A22'); L.r(x - 3, 5, 6, 2, N.oro); }
    L.r(0, 84, W, 36, '#1C0F34'); L.r(0, 84, W, 2, N.mag); for (let y = 92; y < 120; y += 7) L.r(0, y, W, 1, '#33205C');
    const musico = (x, c, cs, pelo) => L.s(x, 44, [`...${'p'.repeat(6)}...`, `..${'p'.repeat(8)}..`, '..ppffffpp..', '..pfnffnfp..', '...ffffff...', '....ffff....', '..cccccccc..', '.cccccccccc.', '.ccscccccsc.', '.ccsccccscc.', '..ssssssss..', '..kkk..kkk..', '..kkk..kkk..', '..kkk..kkk..', '.ooo....ooo.'], { p: pelo, f: '#F0BE96', n: N.negro, c, s: cs, k: '#2B1B4E', o: N.tinta }, { k: 3 });
    musico(4, N.mag, N.magS, '#3A1C10'); musico(43, N.cian, N.cianS, N.nar); musico(82, N.lima, N.limaS, '#180C28'); musico(121, N.nar, N.narS, '#8A4A1E');
    // Koto, flauta, tambor y bajo.
    L.r(1, 70, 41, 9, N.negro); L.r(2, 71, 39, 7, '#B0662E'); L.r(2, 71, 39, 2, '#D9A35B'); for (let k = 0; k < 6; k += 1) L.r(6 + k * 6, 69, 1, 9, N.tinta);
    L.linea(50, 63, 80, 58, N.negro, 5); L.linea(51, 64, 79, 59, N.oro, 3); for (let k = 0; k < 5; k += 1) L.p(59 + k * 4, 64 - k * 0.7, N.oroS);
    L.disco(100, 91, 19, N.negro, 7); L.r(81, 75, 39, 17, N.negro); L.disco(100, 90, 18, '#B8283A', 7); L.r(82, 76, 37, 15, N.rojo); L.r(82, 78, 37, 2, N.oro); L.disco(100, 75, 18, N.tinta, 6); L.disco(100, 75, 13, N.suave, 4); L.linea(88, 60, 97, 73, '#D9A35B', 2); L.linea(114, 58, 105, 73, '#D9A35B', 2);
    L.linea(122, 82, 157, 54, N.negro, 5); L.linea(123, 83, 156, 56, '#7E4520', 3); L.disco(126, 82, 10, N.negro, 8); L.disco(126, 82, 9, '#8A5AE6', 7); L.disco(126, 82, 3, N.fondo); L.linea(126, 82, 156, 56, N.tinta);
    for (const [x, y, c] of [[30, 28, N.oro], [70, 20, N.cian], [112, 26, N.lima], [146, 18, N.mag]]) L.s(x, y, ['...mm', '...m.', '...m.', '.mmm.', '.mmm.'], { m: c }, { k: 2 });
  },
  expedicion(L) {
    L.cielo(0, 92, ['#1A1040', '#3A2070', '#8A3A8A', '#F08A5A', '#FFC46A']); L.disco(116, 58, 18, '#FFE9A0');
    L.poli([[-10, 92], [26, 38], [62, 92]], '#4A2A78'); L.poli([[40, 92], [84, 48], [132, 92]], '#5A3488'); L.poli([[26, 38], [34, 50], [24, 54], [18, 49]], '#8A62B8');
    // Pirámide de las ruinas.
    for (let k = 0; k < 6; k += 1) { L.r(94 + k * 6, 84 - k * 8, 68 - k * 12, 8, k % 2 ? '#6E4A86' : '#7E5898'); L.r(94 + k * 6, 84 - k * 8, 68 - k * 12, 1, '#B48AC8'); } L.r(121, 44, 14, 48, '#9A74B0'); for (let y = 46; y < 92; y += 4) L.r(121, y, 14, 1, '#5E4076');
    for (const [x, y] of [[0, 20], [148, 14]]) { L.r(x + 4, y, 5, 80, '#2A1A2E'); for (const [i, j, r] of [[6, 0, 13], [-3, 9, 10], [15, 10, 10], [6, 14, 11]]) L.disco(x + i, y + j, r, '#1E5A3A'); for (const [i, j, r] of [[4, -4, 7], [-5, 6, 5], [13, 7, 5]]) L.disco(x + i, y + j, r, '#37A058'); }
    L.r(0, 92, W, 28, '#5A3A2E'); L.r(0, 92, W, 5, '#46C24A'); L.r(0, 97, W, 2, '#2D8A3A'); for (let x = 0; x < W; x += 9) L.r(x, 90 - (x % 2), 2, 3, '#46C24A'); for (let y = 102; y < 120; y += 9) for (let x = (y % 2) * 9; x < W; x += 20) { L.r(x, y, 18, 7, '#6E4A3A'); L.r(x, y, 18, 1, '#8E6450'); }
    // Escarabajo y gemas.
    L.s(118, 78, ['.....gggggg...', '...gglggggggg.', '..gllgggkggggg', 'wwpggggkkggggg', '.wpppgggkggggg', '..prppggggggg.', '..ppppdddddd..', '...k..k..k..k.'], { g: N.lima, l: '#D8FFC8', d: N.limaS, k: N.negro, p: '#2B1640', r: N.rojo, w: N.tinta }, { k: 2 });
    for (const [x, y] of [[92, 34], [106, 26], [26, 70]]) { L.luz(x, y, 9, N.cianS, 0.7); L.poli([[x, y - 7], [x + 6, y], [x, y + 8], [x - 6, y]], N.negro); L.poli([[x, y - 5], [x + 4, y], [x, y + 6], [x - 4, y]], N.cian); L.linea(x - 2, y, x, y - 3, '#FFFFFF'); }
    // Kai.
    L.s(40, 32, ['..........ssssssss.....', '.........ssssssssss....', '.........mmmmmmmmmm....', '......ssssssssssssssss.', '......dddddddddddddddd.', '.........hhfffffff.....', '........hhhfffwkff.....', '........hhffffwkff.....', '.........hfffffffe.....', '..........ffffkkf......', 'm..mmm..mmmmmmmm.......', 'mmmmmmmmmmmmmmm........', '.mm..mm..tttttttttff...', '......bbbtttttttttff...', '......bbbttttttt.......', '......bbbttttttt.......', '.........uuuuuuu.......', '........ppppppppp......', '......pppp....pppp.....', '....oopp........ppp....', '....ooo..........ooo...', '.....o...........oooo..'], { s: '#D9A35B', d: '#A8743A', m: N.mag, h: '#2B1640', f: '#F6C9A0', w: '#FFFFFF', k: N.negro, e: '#E8907A', t: N.cian, u: N.cianS, b: '#B0662E', p: N.morado, o: N.nar }, { k: 3 });
  },
  rebote(L) {
    L.cielo(0, 120, [N.noche, N.fondo, N.noche]);
    for (let x = 4; x < W; x += 12) L.r(x, 0, 1, H, '#26164A'); for (let y = 4; y < H; y += 12) L.r(0, y, W, 1, '#26164A');
    L.r(4, 0, 2, H, N.lila); L.r(154, 0, 2, H, N.lila); for (let x = 12; x < 150; x += 12) L.r(x, 59, 7, 2, N.lila); L.aro(80, 60, 20, N.lila, 2);
    L.luz(108, 13, 34, N.cianS, 0.8); L.r(83, 8, 50, 10, N.negro); L.r(84, 9, 48, 8, N.cian); L.r(84, 9, 48, 2, '#C8FFFF'); L.r(84, 15, 48, 2, N.cianS);
    L.luz(50, 107, 34, N.magS, 0.8); L.r(25, 102, 50, 10, N.negro); L.r(26, 103, 48, 8, N.mag); L.r(26, 103, 48, 2, '#FFC0F0'); L.r(26, 109, 48, 2, N.magS);
    const pts = [[56, 100], [96, 78], [148, 52]]; const tramo = (a, b, n, k0) => { for (let k = 0; k < n; k += 1) { const t = k / n; L.disco(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1 + (k0 + k) * 0.22, k0 + k < 6 ? N.morado : k0 + k < 14 ? N.magS : k0 + k < 20 ? N.mag : N.nar); } };
    tramo(pts[0], pts[2], 14, 0); tramo(pts[2], [110, 34], 10, 14);
    for (const [x, y] of [[149, 46], [146, 40], [150, 60], [144, 58]]) L.r(x, y, 2, 2, N.oro);
    L.luz(106, 32, 20, N.oroS, 0.8); L.disco(106, 32, 9, N.negro); L.disco(106, 32, 8, N.oro); L.disco(104, 30, 5, '#FFF4B8'); L.disco(103, 29, 2, '#FFFFFF');
    const D = { 3: ['mmm', '..m', 'mmm', '..m', 'mmm'], 4: ['m.m', 'm.m', 'mmm', '..m', '..m'] }; L.s(16, 40, D[3], { m: N.cian }, { k: 3 }); L.s(16, 66, D[4], { m: N.mag }, { k: 3 });
  },
  frente(L) {
    L.cielo(0, 120, ['#0A1A30', N.noche, N.negro, N.noche, '#300A28']); L.estrellas(76, 120, 31); L.luz(80, 60, 44, N.morado, 0.6);
    roca(L, 36, 60, 13, 4); roca(L, 126, 58, 12, 7); roca(L, 12, 44, 6, 2); roca(L, 150, 78, 6, 5);
    for (const [y, c, s] of [[38, N.cian, N.cianS], [48, N.cian, N.cianS]]) { L.luz(72, y + 4, 7, s, 0.8); L.r(70, y, 4, 8, c); L.r(71, y + 1, 2, 6, '#FFFFFF'); } for (const y of [66, 76]) { L.luz(90, y + 4, 7, N.magS, 0.8); L.r(88, y, 4, 8, N.mag); L.r(89, y + 1, 2, 6, '#FFFFFF'); }
    for (let k = 0; k < 14; k += 1) { const a = (k / 14) * Math.PI * 2, r = 7 + (k % 3) * 4; L.linea(80 + Math.cos(a) * 4, 60 + Math.sin(a) * 4, 80 + Math.cos(a) * r, 60 + Math.sin(a) * r, k % 2 ? N.oro : N.nar, 2); } L.disco(80, 60, 5, '#FFFFFF');
    L.luz(72, 20, 28, N.cianS, 0.6); nave(L, 53, 0, N.cian, N.cianS, 3, false); L.luz(90, 104, 28, N.magS, 0.6); nave(L, 71, 84, N.mag, N.magS, 3);
  },
  ajedrez(L) {
    L.cielo(0, 78, ['#120A08', '#2A1810', '#5A3418']); L.luz(80, 40, 74, '#A86A28', 0.55); L.luz(80, 44, 46, '#E0A850', 0.35);
    // Tablero en perspectiva.
    for (let y = 70; y < 120; y += 1) { const t = (y - 70) / 50, z = 1 / (0.32 + t * 0.68), f = Math.floor(z * 5.2); for (let x = 0; x < W; x += 1) { const u = Math.floor(((x - 80) * z) / 15 + 40); L.p(x, y, (u + f) % 2 ? '#E8CFA0' : '#6B3E20'); } } L.r(0, 69, W, 2, '#D9A441');
    const pieza = (x, y, filas, [c, l, s], k) => { L.disco(x + filas[0].length * k * 0.5 + 3, y + filas.length * k, filas[0].length * k * 0.5, '#3A2010', 4); L.s(x, y, filas, { m: c, l, s }, { k, borde: '#1A0E06' }); };
    const marfil = ['#F0DCB0', '#FFFFFF', '#B8935A'], ebano = ['#4A3428', '#8A6A50', '#241610'];
    const REY = ['......mm......', '....mmmmmm....', '......mm......', '..mm.mmmm.mm..', '.mmmmmmmmmmmm.', '.mlmmmmmmmmsm.', '..mlmmmmmmsm..', '...mlmmmmsm...', '...mmmmmmmm...', '....mlmmsm....', '....mlmmsm....', '....mlmmsm....', '....mlmmsm....', '...mllmmssm...', '..mmmmmmmmmm..', '.mllmmmmmmssm.', '.mmmmmmmmmmmm.', 'ssssssssssssss'];
    const CABALLO = ['.....m.m......', '....mmmmm.....', '...mlmmmmm....', '..mlmsmmmmm...', '.mlmmmmmmmmm..', 'mlmmmmmmmmms..', 'mmmsmmmmmmms..', '.ss.mlmmmmms..', '...mlmmmmms...', '..mlmmmmms....', '..mlmmmmss....', '..mmmmmmmm....', '.mlmmmmmmsm...', '.mmmmmmmmmm...', 'ssssssssssss..'];
    const PEON = ['...mmmm...', '..mllmmm..', '..mlmmsm..', '...mmmm...', '..mmmmmm..', '...mlms...', '...mlms...', '..mllmss..', '.mmmmmmmm.', '.mllmmmsm.', 'ssssssssss'];
    pieza(116, 44, PEON, ebano, 3); pieza(4, 50, PEON, marfil, 3); pieza(84, 27, CABALLO, ebano, 4); pieza(28, 22, REY, marfil, 4);
    L.disco(138, 21, 17, N.negro); L.disco(138, 21, 16, '#D9A441'); L.disco(138, 21, 13, '#FFF6E0'); for (let k = 0; k < 12; k += 1) { const a = (k / 12) * Math.PI * 2; L.p(138 + Math.cos(a) * 11, 21 + Math.sin(a) * 11, '#3A2010'); } L.poli([[138, 21], [138, 9], [150, 14], [151, 21]], '#FF7A5A'); L.linea(138, 21, 138, 12, '#3A2010', 2); L.linea(138, 21, 144, 21, '#3A2010', 2);
  },
};

// ---------- PNG con paleta ----------
function png(px) {
  const colores = [...new Set(px)]; if (colores.length > 256) throw new Error(`demasiados colores: ${colores.length}`);
  const idx = new Map(colores.map((c, i) => [c, i])); const filas = [];
  for (let y = 0; y < H; y += 1) { const f = Buffer.alloc(1 + W * ESCALA); for (let x = 0; x < W; x += 1) f.fill(idx.get(px[y * W + x]), 1 + x * ESCALA, 1 + (x + 1) * ESCALA); for (let k = 0; k < ESCALA; k += 1) filas.push(f); }
  const trozo = (tipo, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(tipo, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const cab = Buffer.alloc(13); cab.writeUInt32BE(W * ESCALA, 0); cab.writeUInt32BE(H * ESCALA, 4); cab[8] = 8; cab[9] = 3;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', cab), trozo('PLTE', Buffer.from(colores.flatMap(rgb))), trozo('IDAT', deflateSync(Buffer.concat(filas), { level: 9 })), trozo('IEND', Buffer.alloc(0))]);
}

const salida = process.argv[2] || new URL('../comun/img/juegos/', import.meta.url).pathname;
mkdirSync(salida, { recursive: true });
for (const [id, pintar] of Object.entries(ESCENAS)) { const L = lienzo(); pintar(L); const b = png(L.px); writeFileSync(`${salida.replace(/\/$/, '')}/${id}.png`, b); console.log(id, `${(b.length / 1024).toFixed(1)} KB`); }
