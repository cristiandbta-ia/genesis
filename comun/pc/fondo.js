// El paisaje de la Plaza: islas que flotan al anochecer, una ciudad lejana y el piso de piedra donde están los portales.
// Colores planos y línea gruesa. Son capas aparte para que se muevan distinto con el mouse.
const T = '#150A28';
function semilla(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const f = (n) => Math.round(n * 10) / 10;

function ciudad(x0, x1, base, alto, sem, color, luz) {
  const r = semilla(sem); let d = ''; let v = ''; let x = x0;
  while (x < x1) {
    const w = 22 + r() * 44; const h = alto * (0.35 + r() * 0.65) * (1 - 0.45 * Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2))); const y = base - h; const t = r();
    d += `M${f(x)} ${base}V${f(y)}`;
    if (t < 0.34) d += `l${f(w / 2)} ${f(-w * 0.95)}l${f(w / 2)} ${f(w * 0.95)}`; // aguja
    else if (t < 0.62) d += `a${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(w)} 0`; // cúpula
    else d += `h${f(w * 0.3)}v-8h${f(w * 0.4)}v8h${f(w * 0.3)}`;
    d += `V${base}Z`;
    for (let k = 0; k < 3; k += 1) if (h > 40 && r() > 0.35) v += `<rect x="${f(x + 5 + r() * (w - 14))}" y="${f(y + 12 + r() * (h - 30))}" width="4" height="7"/>`;
    x += w * (0.7 + r() * 0.35);
  }
  return `<path d="${d}" fill="${color}"/><g fill="${luz}">${v}</g>`;
}
function isla(x, y, w, sem, { cascada = false, arboles = 3, arco = false } = {}) {
  const r = semilla(sem); const h = w * 0.62; let roca = `M${x} ${y}`; const n = 6;
  for (let k = 1; k < n; k += 1) { const t = k / n; roca += `L${f(x + w * t)} ${f(y + h * Math.sin(Math.PI * Math.min(1, t * 1.02)) * (0.62 + r() * 0.42))}`; }
  roca += `L${x + w} ${y}Z`;
  let s = '';
  if (cascada) s += `<g class="cascada"><path d="M${f(x + w * 0.68)} ${y + 2}h${f(w * 0.12)}v${f(h * 1.15)}h${f(-w * 0.12)}Z" fill="#9FD8E8" opacity=".55"/><path d="M${f(x + w * 0.72)} ${y + 2}v${f(h * 1.15)}M${f(x + w * 0.765)} ${y + 2}v${f(h * 1.15)}" stroke="#E9FBFF" stroke-width="3" stroke-dasharray="26 18" opacity=".7" class="agua"/></g>`;
  s += `<path d="${roca}" fill="#4B3479" stroke="${T}" stroke-width="5" stroke-linejoin="round"/><path d="M${f(x + w * 0.2)} ${y + 8}l${f(w * 0.1)} ${f(h * 0.5)}l${f(w * 0.08)} ${f(-h * 0.3)}M${f(x + w * 0.52)} ${y + 8}l${f(w * 0.06)} ${f(h * 0.42)}" fill="none" stroke="#35235C" stroke-width="7" stroke-linecap="round"/>`;
  s += `<path d="M${x - 6} ${y + 4}q${f(w * 0.12)} -20 ${f(w * 0.3)} -15t${f(w * 0.36)} -2q${f(w * 0.24)} -4 ${f(w * 0.34 + 12)} 17q${f(-w * 0.5)} 16 ${f(-w - 12)} 0Z" fill="#3F8F7C" stroke="${T}" stroke-width="5" stroke-linejoin="round"/>`;
  for (let k = 0; k < arboles; k += 1) { const ax = x + w * (0.12 + (0.5 * k) / Math.max(1, arboles) + r() * 0.06); const e = 0.7 + r() * 0.5; s += `<g transform="translate(${f(ax)} ${y - 8}) scale(${f(e)})"><path d="M-3 0v-20h6v20Z" fill="#6B4A3A" stroke="${T}" stroke-width="4"/><path d="M0 -62c16 0 24 12 22 24 6 12 -6 20 -22 20s-28 -8 -22 -20c-2 -12 6 -24 22 -24Z" fill="#57B596" stroke="${T}" stroke-width="5"/><path d="M-9 -44q4 -9 13 -9" stroke="#A7E8CF" stroke-width="4" fill="none" stroke-linecap="round"/></g>`; }
  if (arco) s += `<path d="M${f(x + w * 0.74)} ${y - 8}v-44a18 18 0 0 1 36 0v44" fill="none" stroke="${T}" stroke-width="18"/><path d="M${f(x + w * 0.74)} ${y - 8}v-44a18 18 0 0 1 36 0v44" fill="none" stroke="#8D78BF" stroke-width="9"/>`;
  return s;
}
function piso() {
  let lineas = ''; for (let k = -9; k <= 9; k += 1) lineas += `M${800 + k * 70} 610L${800 + k * 190} 760`;
  let filas = ''; for (const y of [632, 662, 702]) filas += `M0 ${y}H1600`;
  return `<path d="M0 604H1600V760H0Z" fill="#43306F"/><path d="${lineas}${filas}" stroke="#33225A" stroke-width="5" fill="none"/><path d="M0 604H1600" stroke="${T}" stroke-width="6"/><path d="M0 612H1600" stroke="#7E68B4" stroke-width="6"/>
<ellipse cx="800" cy="672" rx="470" ry="62" fill="none" stroke="${T}" stroke-width="16"/><ellipse cx="800" cy="672" rx="470" ry="62" fill="none" stroke="var(--mundo)" stroke-width="5" opacity=".75"/><ellipse cx="800" cy="672" rx="400" ry="49" fill="none" stroke="var(--mundo)" stroke-width="3" opacity=".45" stroke-dasharray="26 16"/>`;
}
const capa = (n, dentro, extra = '') => `<svg class="capa-fondo c${n}" viewBox="0 0 1600 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${extra}${dentro}</svg>`;
export function paisaje() {
  const planeta = '<g transform="translate(1168 196) scale(.86)"><circle r="74" fill="#8E6FC9"/><path d="M-70 -22q70 26 138 -6M-74 6q74 30 148 0M-62 38q60 22 124 -2" stroke="#7A5AB8" stroke-width="10" fill="none"/><path d="M-52 -50a74 74 0 0 1 60 -23" stroke="#C9B4F2" stroke-width="7" fill="none" stroke-linecap="round"/><path transform="rotate(-19)" d="M-74 -14C-150 6 -128 34 0 30S150 0 74 -16" fill="none" stroke="#E9DBFF" stroke-width="8" stroke-linecap="round"/></g>';
  const nubes = (y, sem, o) => { const r = semilla(sem); let s = ''; for (let k = 0; k < 7; k += 1) { const x = k * 250 + r() * 120 - 60; const w = 150 + r() * 170; const yy = y + r() * 50; s += `<rect x="${f(x)}" y="${f(yy)}" width="${f(w)}" height="18" rx="9"/><rect x="${f(x + w * 0.22)}" y="${f(yy - 13)}" width="${f(w * 0.5)}" height="18" rx="9"/>`; } return `<g fill="#F3C6E0" opacity="${o}">${s}</g>`; };
  return capa(1, `${planeta}${nubes(330, 11, 0.12)}${ciudad(60, 720, 520, 150, 7, '#4A3283', '#FFD9A0')}${ciudad(880, 1560, 520, 175, 23, '#4A3283', '#FFD9A0')}<path d="M0 520Q400 496 800 516T1600 506V640H0Z" fill="#4A3283"/>`)
    + capa(2, `${nubes(470, 29, 0.16)}${isla(196, 330, 230, 5, { cascada: true, arboles: 2, arco: true })}${isla(1210, 342, 236, 9, { cascada: true, arboles: 3 })}${isla(474, 214, 112, 17, { arboles: 1 })}${isla(990, 262, 92, 21, { arboles: 1 })}${isla(-40, 250, 150, 31, { arboles: 2 })}${isla(1500, 236, 150, 37, { arboles: 2, arco: true })}`)
    + capa(3, piso());
}

// Al pie de las demás áreas: la misma ciudad, más oscura, con sus lomas.
export function horizonte() {
  return `<svg viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${ciudad(-20, 780, 262, 190, 31, '#35205F', '#8A6BC4')}${ciudad(820, 1640, 262, 215, 47, '#35205F', '#8A6BC4')}<path d="M0 262Q260 214 560 246T1100 236T1600 252V300H0Z" fill="#3D2769"/><path d="M0 282Q420 250 860 274T1600 268V300H0Z" fill="#472E78"/></svg>`;
}

// El arco de piedra de cada portal (320×520): dovelas, pilares, escalón y una gema del color del mundo.
export function arco() {
  const P = ['#7D69B0', '#6E5A9E', '#8873BC']; const cx = 160, cy = 160, r1 = 116, r2 = 155; const xy = (r, a) => `${f(cx + r * Math.cos(a))} ${f(cy - r * Math.sin(a))}`;
  let s = ''; const n = 9;
  for (let k = 0; k < n; k += 1) { const a = Math.PI * (k / n); const b = Math.PI * ((k + 1) / n); s += `<path d="M${xy(r1, a)}L${xy(r2, a)}A${r2} ${r2} 0 0 0 ${xy(r2, b)}L${xy(r1, b)}A${r1} ${r1} 0 0 1 ${xy(r1, a)}Z" fill="${P[(k * 2) % 3]}"/>`; }
  for (const lado of [5, 276]) { let y = 160; let k = lado > 9 ? 1 : 0; while (y < 498) { const h = Math.min(56, 498 - y); s += `<rect x="${lado}" y="${y}" width="39" height="${h}" fill="${P[k % 3]}"/>`; y += h; k += 1; } }
  return `<svg class="arco" viewBox="0 0 320 520" aria-hidden="true" focusable="false"><g stroke="${T}" stroke-width="6" stroke-linejoin="round">${s}<path d="M-1 496H321V517H-1Z" fill="#8873BC"/><path d="M136 1H184L177 48H143Z" fill="#9A86CC"/></g><path class="gema" d="M160 9L172 24L160 41L148 24Z" fill="var(--mundo)" stroke="${T}" stroke-width="4"/></svg>`;
}
