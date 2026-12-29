// Rostros: los ojos, cejas y bocas son los trazos del avatar de Génesis (comun/avatar-dibujo.js), sin cambios.
// Aquí solo se pintan en una lámina que se proyecta sobre la cabeza en 3D.
import { THREE } from './formas.js';
const aRGB = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mezcla = (a, b, t) => { const x = aRGB(a); const y = aRGB(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const claridad = (c) => { const [r, g, b] = aRGB(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
// De un solo color salen los tonos de una pieza: la sombra tira a violeta y la luz a crema, como en la portada.
const tonos = (c) => ({ luz: mezcla(c, '#FFE9CF', 0.34), base: c, media: mezcla(c, '#2A1250', 0.3), sombra: mezcla(c, '#200C42', 0.54), linea: mezcla(c, '#170A2C', 0.84) });
// Un color muy oscuro se aclara un poco para que se distingan sus luces y su contorno.
const tonosTela = (c) => { const k = claridad(c); return k < 0.2 ? { ...tonos(mezcla(c, '#6E6BA8', 0.22)), linea: '#150A26' } : tonos(c); };
const tonosPelo = (c) => { const k = claridad(c); return k < 0.12 ? { luz: '#7F6FB0', base: '#372B5C', media: '#271D47', sombra: '#191033', linea: '#0E0720' } : tonos(c); };
// La piel se sombrea hacia un rosa cálido para que no se vea gris.
// La más oscura se aclara apenas, para que los gestos de trazo (ojos cerrados, boca) se lean también en chico.
const tonosPiel = (hex) => { const c = claridad(hex) < 0.26 ? mezcla(hex, '#B9764A', 0.24) : hex; return { ...tonos(c), media: mezcla(c, '#A03E52', 0.34), sombra: mezcla(c, '#7A2B4B', 0.52) }; };

const L = 'stroke-linecap="round" stroke-linejoin="round"';
const JADE = '#63D4AA'; const CORAL = '#FF8463'; const ORO = tonos('#F2B544'); const ACERO = tonos('#B9C4DA');
const trazo = (d, color, ancho, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" ${L} ${extra}/>`;
const forma = (d, color, extra = '') => `<path d="${d}" fill="${color}" ${extra}/>`;
const pieza = (d, color, linea, ancho = 4.5) => `<path d="${d}" fill="${color}" stroke="${linea}" stroke-width="${ancho}" ${L}/>`;
const punto = (x, y, r, color, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${extra}/>`;
const recorte = (id, d, dentro) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${dentro}</g>`;
const espejo = (s) => `<g transform="matrix(-1 0 0 1 240 0)">${s}</g>`;
const destello = (x, y, r, c, o = 1) => `<path d="M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z" fill="${c}" opacity="${o}"/>`;
const estrella = (x, y, r, giro = 0, hondo = 0.5) => { let d = ''; for (let i = 0; i < 10; i++) { const a = (-90 + giro + i * 36) * Math.PI / 180; const k = i % 2 ? r * hondo : r; d += `${i ? 'L' : 'M'}${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`; } return `${d}Z`; };

const IRIS = '#C9742C'; const PUPILA = '#1B0C22'; const PESTANA = '#25102B';
const bordeOjo = (d) => trazo(d, PESTANA, 5);
function unOjo(tipo, lado, u, p) {
  const x = lado ? 143 : 97; const s = lado ? -1 : 1; const X = (v) => x + v * s; // s: hacia la nariz
  // En piel oscura, el párpado lleva una luz detrás para que el trazo se note.
  const luz = claridad(p.base) < 0.42 ? `<ellipse cx="${x}" cy="131" rx="17" ry="11" fill="${p.luz}" opacity=".5"/>` : '';
  if (tipo === 'feliz') return luz + bordeOjo(`M${x - 13} 136C${x - 9} 121 ${x + 9} 121 ${x + 13} 136`);
  if (tipo === 'cerrado') return `${luz}${bordeOjo(`M${x - 13} 128C${x - 8} 139 ${x + 8} 139 ${x + 13} 128`)}${trazo(`M${X(-12)} 132L${X(-17)} 135M${X(-8)} 136L${X(-11)} 141`, PESTANA, 3.2)}`;
  if (tipo === 'guino') return `${luz}${bordeOjo(`M${x - 13} 133C${x - 8} 124 ${x + 8} 124 ${x + 13} 133`)}${trazo(`M${X(-12)} 131L${X(-17)} 127M${X(-13)} 134L${X(-18)} 134`, PESTANA, 3.2)}`;
  if (tipo === 'estrella') return `<ellipse cx="${x}" cy="131" rx="16" ry="16" fill="#FFF3C9" opacity=".35"/>${pieza(estrella(x, 131, 15.5, lado ? 6 : -6, 0.52), ORO.base, ORO.linea, 4)}${forma(`M${x - 1} 119L${x + 2} 127L${x - 6} 134L${x - 12} 127L${x - 4} 126Z`, ORO.luz)}${punto(x + 4, 127, 2, '#fff')}`;
  const g = tipo === 'grande'; const rx = g ? 13.5 : 11.5; const ry = g ? 16 : 13; const y = g ? 130 : 131; const d = tipo === 'decidido';
  return `<clipPath id="${u}o${lado}">${d ? `<path d="M${X(-13)} 119L${X(13)} 128C${X(13)} 138 ${X(7)} 144.500 ${x} 144.500C${X(-8)} 144.500 ${X(-13)} 138 ${X(-13)} 128Z"/>` : `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`}</clipPath><g clip-path="url(#${u}o${lado})"><rect x="${x - 16}" y="112" width="32" height="38" fill="#FFFDF6"/>
<path d="${d ? `M${X(-14)} 116L${X(14)} 124V${133}L${X(-14)} 125Z` : `M${x - 15} ${y - 17}H${x + 15}V${y - 7}Q${x} ${y - 12} ${x - 15} ${y - 6}Z`}" fill="#B9A6D6"/>
<ellipse cx="${X(1)}" cy="${y + 1}" rx="${g ? 10.5 : 8}" ry="${g ? 13 : 10}" fill="url(#${u}i)"/><ellipse cx="${X(1)}" cy="${y + 0.5}" rx="${g ? 5.6 : 4.2}" ry="${g ? 7.6 : 5.8}" fill="${PUPILA}"/>${trazo(`M${x - 5} ${y + (g ? 9 : 7)}Q${x} ${y + (g ? 14 : 12)} ${x + 5} ${y + (g ? 9 : 7)}`, mezcla(IRIS, '#FFFFFF', 0.45), 2.4, 'opacity=".9"')}</g>
<ellipse cx="${x + (g ? 4.5 : 3.5)}" cy="${y - (d ? 1 : g ? 6 : 4.5)}" rx="${g ? 4.4 : 3.1}" ry="${g ? 5.2 : d ? 2.8 : 3.7}" fill="#fff"/>${punto(x - (g ? 4.5 : 3), y + (g ? 6 : 5), g ? 2.6 : 1.7, '#fff')}${g ? destello(x - 4, y - 5, 3.4, '#fff', 0.95) : ''}
${d ? trazo(`M${X(-14)} 119L${X(13)} 128.500`, PESTANA, 4.6) : trazo(g ? `M${x - 14.5} 127C${x - 10} 110 ${x + 10} 110 ${x + 14.5} 127` : `M${x - 12.5} 128C${x - 9} 117 ${x + 9} 117 ${x + 12.5} 128`, PESTANA, 4)}`;
}
const CEJAS = {
  normal: 'M84 108C90 102 98 101 105 104M156 108C150 102 142 101 135 104',
  alta: 'M83 104C89 97 98 96 105 100M157 104C151 97 142 96 135 100',
  fuerte: 'M80 104L106 114M160 104L134 114',
  picara: 'M83 102C89 95 98 95 105 100M157 114C151 108 142 107 135 110',
  calma: 'M84 113C90 108 98 107 105 109M156 113C150 108 142 107 135 109',
};
const bocaAbierta = (p, lengua) => `${pieza('M103 155C112 160 128 160 137 155C136 167 129 173 120 173C111 173 104 167 103 155Z', '#5B1530', p.linea, 3.6)}${forma('M106.500 157.500C114 161 126 161 133.500 157.500L132.500 161.500C125 164.500 115 164.500 107.500 161.500Z', '#FFF7EA')}${lengua ? '' : forma('M110 168.500C113 164.500 127 164.500 130 168.500C127 171.500 124 172 120 172C116 172 113 171.500 110 168.500Z', '#F0776B')}`;
function boca(tipo, p) {
  const l = PESTANA; const labio = trazo('M114 168Q120 170.500 126 168', p.sombra, 2.6, 'opacity=".7"');
  if (tipo === 'abierta') return bocaAbierta(p);
  if (tipo === 'gato') return `${trazo('M104 154C105 163 117 164 120 155C123 164 135 163 136 154', l, 4)}${forma('M109 160.500L112.500 168L115.500 161Z', '#FFF7EA', `stroke="${l}" stroke-width="1.8" stroke-linejoin="round"`)}${trazo('M80 147L66 144M80 154L65 155M160 147L174 144M160 154L175 155', p.linea, 2.8, 'opacity=".8"')}`;
  if (tipo === 'seria') return `${trazo('M106 160C115 162.500 127 161 135 155.500', l, 4.4)}${trazo('M135 152.500C137 154 137.500 156 136.500 158', l, 3)}${labio}`;
  if (tipo === 'calma') return `${trazo('M109 157C115 162 125 162 131 157', l, 4.2)}${labio}`;
  if (tipo === 'lengua') return `${bocaAbierta(p, 1)}${pieza('M117 165C122 162 131 162 135 165C137 174 134 182 127 182C120 182 116 174 117 165Z', '#F0776B', '#5B1530', 3.2)}${trazo('M126 167V174', '#B8434C', 2.4)}`;
  return `${trazo('M103 155C110 166 130 166 137 155', l, 4.4)}${trazo('M100.500 154.500C102 153 104 153 105.500 154M139.500 154.500C138 153 136 153 134.500 154', l, 3)}${labio}`;
}
// Ojo izquierdo, ojo derecho, cejas y boca de cada cara.
const GESTO = [['normal', 'normal', 'normal', 'sonrisa'], ['feliz', 'feliz', 'alta', 'abierta'], ['normal', 'guino', 'picara', 'sonrisa'], ['grande', 'grande', 'alta', 'sonrisa'], ['decidido', 'decidido', 'fuerte', 'seria'], ['normal', 'normal', 'normal', 'abierta'], ['estrella', 'estrella', 'alta', 'abierta'], ['feliz', 'feliz', 'normal', 'gato'], ['cerrado', 'cerrado', 'calma', 'calma'], ['normal', 'guino', 'picara', 'lengua']];
const gesto = (tipo, p, pelo, u) => { const [i, d, c, b] = GESTO[tipo];
  return `<linearGradient id="${u}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mezcla(IRIS, PUPILA, 0.6)}"/><stop offset="1" stop-color="${IRIS}"/></linearGradient>${boca(b, p)}${unOjo(i, 0, u, p)}${unOjo(d, 1, u, p)}${trazo(CEJAS[c], claridad(pelo.base) > 0.6 ? mezcla(pelo.sombra, p.linea, 0.35) : pelo.sombra, 5)}`; };

export { tonos, tonosPelo, tonosPiel, tonosTela, mezcla };
const memo = new Map(), A = 768, H = 614;
/** Láminas de una cara: abierta, parpadeo y contenta. Se comparten entre quienes tienen la misma */
export function rostro(cara, piel, pelo) {
  const clave = `${cara}${piel}${pelo}`; if (memo.has(clave)) return memo.get(clave);
  const p = tonosPiel(piel), h = tonosPelo(pelo), claros = claridad(h.base) > .6;
  const cachete = '<ellipse cx="87" cy="153" rx="10" ry="6" fill="#FF8463" opacity=".5"/><ellipse cx="153" cy="153" rx="10" ry="6" fill="#FF8463" opacity=".5"/>' + trazo('M82 154L85 150M88 155L91 151M149 155L152 151M155 154L158 150', mezcla(p.base, '#B23A2A', .55), 1.6, 'opacity=".7"') + trazo('M117 145Q121 149 125 145', p.sombra, 3) + punto(119, 140, 1.8, p.luz);
  const cejas = c => trazo(CEJAS[c], claros ? mezcla(h.sombra, p.linea, .35) : h.sombra, 5);
  const brilloLente = cara === 5 ? [97, 143].map(x => `${punto(x, 131, 20, '#BFF3E4', 'opacity=".16"')}${trazo(`M${x - 14} 124C${x - 11} 117 ${x - 5} 114 ${x} 113.5`, '#fff', 3, 'opacity=".7"')}${trazo(`M${x + 6} 147L${x + 15} 137`, '#fff', 2.4, 'opacity=".4"')}`).join('') : '';
  const abierta = gesto(cara, p, h, 'r'), [i, d, c, b] = GESTO[cara], cierra = t => ['normal', 'grande', 'decidido'].includes(t) ? 'cerrado' : t;
  const lamina = dentro => { const t = new THREE.Texture(); t.premultiplyAlpha = true; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; const im = new Image(); t.lista = new Promise(ok => { im.onload = () => { const k = document.createElement('canvas'); k.width = A; k.height = H; k.getContext('2d').drawImage(im, 0, 0, A, H); t.image = k; t.needsUpdate = true; ok(); }; im.onerror = ok; }); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 90 120 96" width="${A}" height="${H}">${cachete}${dentro}${brilloLente}</svg>`); return t; };
  const r = { abierta: lamina(abierta), cierra: lamina(`${boca(b, p)}${unOjo(cierra(i), 0, 'c', p)}${unOjo(cierra(d), 1, 'c', p)}${cejas(c)}`), feliz: lamina(`${boca('abierta', p)}${unOjo('feliz', 0, 'f', p)}${unOjo('feliz', 1, 'f', p)}${cejas('alta')}`) };
  r.lista = Promise.all([r.abierta.lista, r.cierra.lista, r.feliz.lista]); memo.set(clave, r); return r;
}
