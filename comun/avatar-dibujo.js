// Dibujo del avatar de Génesis, por código y por capas (lienzo 240 × 280).
// Cada pieza es una función que recibe sus colores: se cambia una sin tocar las demás.
// De atrás hacia delante: brillo, lo de atrás del sombrero, pelo de atrás, orejas, cuello, ropa,
// mechones, accesorio, cara, ojos, boca, pelo, lentes y sombrero. Los índices son los de avatar.js.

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

// ---------- Cabello ----------
// ancho: la mitad del ancho de la cabeza con ese pelo; alto: dónde empieza por arriba. Los sombreros se ajustan a eso.
const MEDIDA = [[66, 44], [66, 45], [65, 46], [52, 64], [80, 24], [54, 58], [68, 44], [56, 50]];
const PELO = [
  'M60 140C52 120 54 92 66 74C76 57 94 45 113 44C108 36 113 27 126 24C122 32 125 38 131 42C139 36 150 36 158 42C152 43 149 45 148 48C169 55 182 70 186 90C190 110 186 128 180 141C176 130 172 118 166 108C163 114 160 117 155 119C156 110 153 101 147 94C143 103 136 109 126 112C128 104 126 97 121 91C115 101 104 109 90 111C93 106 94 101 93 96C84 104 76 112 72 121C67 126 63 133 60 140Z',
  'M57 156C49 124 51 92 65 73C77 55 97 45 119 45C145 44 166 54 177 73C191 94 191 126 183 156C175 144 171 130 169 114C152 111 137 101 128 84C115 101 95 112 71 114C69 130 65 144 57 156Z',
  'M63 130C52 105 55 79 72 63C90 45 132 39 158 53C181 65 191 90 184 122C181 111 175 103 167 97C143 101 116 98 99 84C95 98 84 108 71 113C69 119 66 125 63 130Z',
  'M92 98C84 76 86 48 99 30C101 38 105 41 110 39C107 25 114 12 128 7C126 17 130 23 137 25C147 29 153 43 151 59C155 57 158 54 159 50C163 70 156 90 144 101C141 93 137 90 132 91C128 98 123 103 117 107C116 98 112 92 107 91C102 91 97 93 92 98Z',
  '',
  'M66 128C60 84 86 58 120 58C154 58 180 84 174 128C169 120 167 111 166 102C158 95 149 93 141 94C127 90 113 90 99 94C91 93 82 95 74 102C73 111 71 120 66 128Z',
  'M57 160C46 127 47 90 65 68C79 51 99 44 121 44C145 44 165 52 178 70C194 93 193 129 183 160C174 157 170 149 169 139L168 113C161 117 153 118 146 116L138 103L130 117C121 120 112 120 103 117L96 103L89 116C83 118 77 117 72 113L71 139C70 149 66 157 57 160Z',
  'M66 126C56 92 74 52 120 50C166 52 184 92 174 126C171 108 162 96 150 90C132 82 108 82 90 90C78 96 69 108 66 126Z',
];
const RAPADO = 'M69 122C65 84 90 65 120 65C150 65 175 84 171 122C168 112 164 104 157 98C146 86 94 86 83 98C76 104 72 112 69 122Z';
// Con la cabeza cubierta solo asoman estos rizos; la coleta baja un poco para salir por debajo del sombrero.
const RIZOS_BAJO = [[56, 140, 14], [58, 114, 16], [70, 104, 13], [184, 140, 14], [182, 114, 16], [170, 104, 13]];
const RIZOS = [[60, 120, 17], [54, 95, 18], [63, 69, 19], [83, 49, 20], [108, 40, 20], [135, 40, 20], [158, 50, 20], [178, 69, 19], [186, 95, 18], [180, 120, 17], [79, 92, 17], [100, 76, 19], [126, 74, 19], [149, 80, 18], [164, 98, 14]];
const rizo = ([x, y, r], p, k) => trazo(`M${x - r * 0.5} ${y + r * 0.35}C${x - r * 0.75} ${y - r * 0.5} ${x + r * 0.35} ${y - r * 0.75} ${x + r * 0.45} ${y - r * 0.05}C${x + r * 0.45} ${y + r * 0.4} ${x - r * 0.15} ${y + r * 0.4} ${x - r * 0.1} ${y}`, k ? p.sombra : p.media, 2.6);

const rizosBajo = (p) => RIZOS_BAJO.map(([x, y, r]) => punto(x, y, r + 2.2, p.linea)).join('') + RIZOS_BAJO.map(([x, y, r]) => punto(x, y, r - 2.2, x > 150 ? p.media : p.base)).join('') + RIZOS_BAJO.map((c) => rizo(c, p, 1)).join('');

const peloAtras = [
  (p) => pieza('M64 150C50 138 48 108 56 86C64 62 92 48 122 49C154 48 178 64 185 88C192 112 188 138 177 151C173 142 170 132 170 122L70 122C70 132 68 142 64 150Z', p.sombra, p.linea, 4),
  (p) => pieza('M62 84C44 126 40 178 48 222C62 230 80 228 92 220H148C160 228 178 230 192 222C200 178 196 126 178 84Z', p.sombra, p.linea, 4),
  (p, luz) => { const d = 'M176 96C196 74 226 88 226 120C226 150 208 164 217 196C194 190 182 168 187 142C190 124 187 110 175 106Z';
    return `${pieza(d, p.base, p.linea)}${forma('M196 90C216 92 220 112 217 130C213 152 204 162 206 184C216 190 216 194 217 196C208 164 226 150 226 120C226 100 212 86 196 90Z', p.media)}${trazo('M192 98C206 104 206 120 202 136C196 156 196 168 201 180', p.sombra, 2.8)}${trazo('M196 96C206 98 211 106 212 116', p.luz, 3)}${pieza('M176 88C184 88 190 94 190 104C186 110 178 110 172 108Z', luz.base, luz.linea, 3.6)}`; },
  () => '',
  (p) => `${[[54, 142, 15], [186, 142, 15], [60, 112, 18], [180, 112, 18]].map(([x, y, r]) => punto(x, y, r + 2.2, p.linea)).join('')}${[[54, 142, 15], [186, 142, 15], [60, 112, 18], [180, 112, 18]].map(([x, y, r]) => punto(x, y, r - 2.2, p.media)).join('')}${rizo([54, 142, 14], p, 1)}${rizo([186, 142, 14], p, 1)}`,
  () => '',
  (p) => pieza('M58 160C46 130 46 96 60 78H180C194 96 194 130 182 160C176 164 168 160 166 150H74C72 160 64 164 58 160Z', p.sombra, p.linea, 4),
  (p) => pieza('M66 140C58 120 60 92 74 76H166C180 92 182 120 174 140C168 134 166 124 166 116H74C74 124 72 134 66 140Z', p.sombra, p.linea, 4),
];
// Mechones que caen por delante de la ropa (solo el pelo largo).
const mechones = (tipo, p) => { if (tipo !== 1) return '';
  const uno = (d2) => { const d = 'M60 118C45 152 41 194 47 224C49 238 55 248 60 256C62 249 64 246 66 243C69 247 72 249 75 250C78 240 77 214 82 168C74 158 68 142 67 120Z';
    return `${pieza(d, p.base, p.linea)}${forma('M70 168C64 196 63 222 66 243C69 247 72 249 75 250C78 240 77 214 82 168C78 162 74 160 70 168Z', p.media)}${trazo('M62 140C54 170 52 204 58 238M71 168C66 192 65 216 67 240', p.sombra, 2.6)}${d2}`; };
  return `${uno(trazo('M56 150C50 172 49 190 51 206', p.luz, 4, 'opacity=".75"'))}${espejo(uno(''))}`; };

const brilloPelo = (d, p) => forma(d, p.luz, 'opacity=".7"');
const mechon = (d, p) => trazo(d, p.sombra, 2.8);
function peloFrente(tipo, p, piel, u) {
  const d = PELO[tipo]; const capa = (dentro, antes = '') => `${antes}${forma(d, p.base)}${recorte(`${u}h`, d, dentro)}${trazo(d, p.linea, 4.5)}`;
  const lado = forma('M192 56C180 74 174 92 170 112L168 160H198V56Z', p.media);
  if (tipo === 0) return capa(`<path d="M190 60C178 76 172 92 168 110L166 146H196V60ZM150 98C142 108 134 112 124 114L122 88C134 92 144 90 150 84ZM96 98C88 106 80 112 70 122L62 146L88 118Z" fill="${p.media}"/>${brilloPelo('M72 92C76 72 90 58 108 53C98 62 90 72 86 84C82 80 78 84 72 92ZM92 82C97 68 106 58 117 53C111 62 107 71 105 80C101 76 97 77 92 82ZM140 55C152 59 161 67 166 79C160 74 156 74 153 77C151 69 146 61 140 55Z', p)}${mechon('M121 90C122 76 126 66 134 56M94 96C98 80 106 68 116 60M150 96C152 84 150 74 146 66M166 108C168 94 166 84 160 74M70 118C70 104 74 92 80 82', p)}`);
  if (tipo === 1) return capa(`${lado}${forma('M128 84C137 101 152 111 169 114V120H146C132 110 126 98 128 84ZM71 114C95 112 115 101 128 84C122 106 98 120 70 124Z', p.media)}${brilloPelo('M66 98C70 74 88 58 110 54C98 64 88 76 84 90C78 86 72 90 66 98ZM140 55C156 59 168 70 173 86C166 80 160 80 156 84C152 72 147 62 140 55Z', p)}${mechon('M127 82C122 70 121 58 123 48M114 94C108 80 110 66 116 54M88 106C84 90 90 72 102 58M144 100C148 84 144 68 134 54M162 110C166 92 160 74 148 60M63 140C60 122 62 104 68 90M177 142C180 124 178 106 173 92', p)}`);
  if (tipo === 2) return capa(`${lado}${forma('M99 84C116 98 143 101 167 97C174 100 180 108 184 122V96C160 90 124 90 99 74Z', p.media)}${brilloPelo('M66 98C68 78 82 62 102 54C94 64 90 74 90 82C82 82 74 88 66 98ZM116 50C140 48 160 56 170 72C152 62 134 60 122 64C122 58 120 54 116 50Z', p)}${mechon('M99 82C96 72 98 62 104 54M112 88C114 74 126 66 142 66C158 67 170 76 178 90M130 94C138 82 156 80 176 94M76 108C76 94 80 82 88 72', p)}`);
  if (tipo === 3) { const lados = `${forma(RAPADO, mezcla(piel.base, p.base, 0.5))}${recorte(`${u}q`, RAPADO, `${forma('M150 60H180V124H166C164 108 156 98 146 92Z', mezcla(piel.media, p.sombra, 0.5))}${trazo('M76 96L80 91M74 106L78 101M84 86L88 81M162 86L165 91M166 98L169 104M156 78L160 83M86 92L89 88M157 91L160 95', p.linea, 2, 'opacity=".45"')}`)}${trazo(RAPADO, p.linea, 4.5)}`;
    return capa(`${forma('M130 6H170V104H132C146 84 146 50 130 6Z', p.media)}${brilloPelo('M97 78C94 60 97 46 102 38C106 46 110 48 114 46C108 58 106 70 108 82C104 76 100 74 97 78ZM121 24C122 18 125 13 128 10C127 22 130 30 134 34C128 32 124 30 121 24Z', p)}${mechon('M108 88C104 70 108 54 116 42M118 100C114 76 120 56 128 34M132 90C134 70 138 54 136 38M146 92C150 78 150 66 146 54', p)}`, lados); }
  if (tipo === 4) return `${RIZOS.map(([x, y, r]) => punto(x, y, r + 2.2, p.linea)).join('')}${forma('M62 70C80 40 160 40 178 70L172 92H68Z', p.base)}${RIZOS.map((c) => punto(c[0], c[1], c[2] - 2.2, c[0] > 150 ? p.media : p.base)).join('')}${RIZOS.map((c) => rizo(c, p, 1)).join('')}${trazo('M52 84C54 78 58 75 62 74M70 56C73 49 78 45 84 43M96 33C101 28 108 27 114 29M124 31C130 27 137 27 143 31M148 44C153 41 159 41 164 45M90 68C94 63 100 62 105 63', p.luz, 3.6, 'opacity=".85"')}`;
  if (tipo === 5) return capa(`${lado}${brilloPelo('M74 92C78 76 92 66 110 63C98 70 90 78 86 88C82 86 78 88 74 92ZM124 63C138 64 150 70 157 80C148 74 138 72 128 73Z', p)}${trazo('M92 80L95 75M104 74L107 69M118 78L120 73M132 80L134 75M146 82L149 78M112 86L114 81M126 88L128 83M100 86L102 82M140 90L142 86M158 92L160 88M72 108L74 103M168 110L169 105M80 98L82 94', p.sombra, 2.4)}${trazo('M151 92L168 84M156 99L171 93', mezcla(piel.base, p.base, 0.25), 3.6)}`);
  if (tipo === 6) return capa(`${lado}${forma('M66 106C84 100 154 100 174 106V122H66Z', p.media)}${brilloPelo('M66 88C72 70 88 58 108 54C98 62 90 72 88 82C100 76 140 74 156 82C160 76 158 68 150 60C164 66 174 78 176 92C150 82 92 82 66 96Z', p)}${mechon('M96 102C92 86 96 70 106 56M118 116C116 94 118 74 121 52M138 102C142 86 140 70 134 56M156 112C160 94 156 76 146 62M80 112C76 96 80 80 90 66M64 148C60 128 61 112 66 98M176 150C181 130 180 114 175 100', p)}`);
  const mono = 'M96 42C90 24 104 10 121 11C140 10 152 26 144 44C136 56 106 56 96 42Z';
  return `${pieza(mono, p.base, p.linea)}${recorte(`${u}n`, mono, `${forma('M130 8C150 18 144 44 120 56H156V8Z', p.media)}${trazo('M104 44C100 28 112 18 124 20C136 22 138 36 126 40C116 42 112 34 118 30', p.sombra, 2.8)}${trazo('M102 30C105 22 111 18 118 17', p.luz, 3.4, 'opacity=".85"')}`)}
${capa(`${forma('M150 50C176 66 184 92 178 126H166C166 104 158 74 140 54Z', p.media)}${brilloPelo('M72 94C76 74 90 62 108 57C100 66 94 76 92 86C84 84 78 88 72 94ZM134 57C148 61 158 68 164 80C156 74 148 74 142 78C141 70 138 62 134 57Z', p)}${mechon('M88 90C92 74 102 62 114 54M108 85C109 74 113 62 118 54M132 85C131 74 127 62 122 54M152 90C148 74 138 62 126 54M72 106C74 90 84 74 98 64M168 106C166 90 156 74 142 64', p)}`)}
${pieza('M102 48C112 54 128 54 138 48L140 56C130 62 110 62 100 56Z', CORAL, tonos(CORAL).linea, 3.4)}${trazo('M70 116C64 128 64 140 68 150M170 116C176 128 176 138 173 146', p.linea, 6)}${trazo('M70 116C64 128 64 140 68 150M170 116C176 128 176 138 173 146', p.base, 2.6)}`;
}

// ---------- Cara ----------
const CARA = 'M70 116C69 84 91 68 120 68C149 68 171 84 170 116C171 138 165 154 152 165C142 173 131 178 120 178C109 178 98 173 88 165C75 154 69 138 70 116Z';
const cuelloPiel = (p) => `${pieza('M101 160H139V204Q120 216 101 204Z', p.base, p.linea, 4)}${forma('M103 166Q120 186 137 166V186Q120 200 103 184Z', p.media)}`;
function cara(p, u, tapa, despejada) {
  const frente = tapa ? 'M60 60H180V116C166 106 146 102 120 102C94 102 74 106 60 118Z' : despejada ? 'M60 60H180V112C168 98 150 92 120 91C90 92 72 98 60 112Z' : 'M60 60H180V104C166 96 150 94 120 96C94 94 74 98 60 106Z';
  return `${pieza('M71 118C58 112 52 122 55 134C58 146 66 150 74 145ZM169 118C182 112 188 122 185 134C182 146 174 150 166 145Z', p.base, p.linea, 4)}${trazo('M62 126C66 126 69 131 68 138M178 126C174 126 171 131 172 138', p.media, 3.2)}
${forma(CARA, p.base)}${recorte(`${u}c`, CARA, `${forma('M176 92C172 132 166 160 116 182H180Z', p.media, 'opacity=".5"')}${forma('M64 118C64 144 76 162 94 172C82 156 78 140 78 122Z', p.luz, 'opacity=".75"')}${forma(frente, p.sombra, `opacity="${tapa ? 0.42 : 0.26}"`)}
<ellipse cx="87" cy="153" rx="10" ry="6" fill="${CORAL}" opacity=".5"/><ellipse cx="153" cy="153" rx="10" ry="6" fill="${CORAL}" opacity=".5"/>${trazo('M82 154L85 150M88 155L91 151M149 155L152 151M155 154L158 150', mezcla(p.base, '#B23A2A', 0.55), 1.6, 'opacity=".7"')}`)}
${trazo(CARA, p.linea, 4.5)}${trazo('M117 145Q121 149 125 145', p.sombra, 3)}${punto(119, 140, 1.8, p.luz)}`;
}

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
const lentes = () => { const m = { ...tonos('#4B3560') }; const aro = (x) => `${punto(x, 131, 21, '#BFF3E4', 'opacity=".13"')}${trazo(`M${x - 14} 124C${x - 11} 117 ${x - 5} 114 ${x} 113.500`, '#fff', 3.2, 'opacity=".75"')}${trazo(`M${x + 6} 147L${x + 15} 137`, '#fff', 2.6, 'opacity=".4"')}<circle cx="${x}" cy="131" r="20.500" fill="none" stroke="${m.linea}" stroke-width="6.600"/><circle cx="${x}" cy="131" r="20.500" fill="none" stroke="${m.base}" stroke-width="2.800"/>${trazo(`M${x - 20.5} 127A21 21 0 0 1 ${x - 5} 110.700`, m.luz, 2.4)}`;
  return `${trazo('M76 127L66 125M164 127L174 125', m.linea, 6.5)}${trazo('M76 127L66 125M164 127L174 125', m.base, 2.6)}${aro(97)}${aro(143)}${trazo('M116.500 125Q120 121 123.500 125', m.linea, 7)}${trazo('M116.500 125Q120 121 123.500 125', m.base, 3)}`; };

// ---------- Ropa ----------
const TORSO = 'M33 284C33 248 43 222 76 206C94 200 146 200 164 206C197 222 207 248 207 284Z';
const torso = (r, u, dentro) => `${forma(TORSO, r.base)}${recorte(`${u}r`, TORSO, `${forma('M14 290C20 246 36 224 60 214C46 236 44 262 46 290Z', r.luz, 'opacity=".5"')}${forma('M226 290C224 246 206 220 160 206C178 226 186 250 184 290Z', r.media)}${dentro}`)}${trazo('M33 284C33 248 43 222 76 206M207 284C207 248 197 222 164 206', r.linea, 4.5)}`;
const pliegues = (r) => `${forma('M58 290C54 262 58 242 68 228C66 248 70 268 76 290Z', r.media)}${forma('M186 290C188 264 186 246 176 230C178 252 172 272 166 290Z', r.sombra)}${trazo('M46 250C43 260 42 270 42 284', r.luz, 3)}${trazo('M198 246C202 258 204 270 204 284', CORAL, 5, 'opacity=".55"')}`;
const capucha = (r) => `${pieza('M68 200C66 186 80 176 98 178C96 194 106 208 120 214C134 208 144 194 142 178C160 176 174 186 172 200C174 220 150 236 120 242C90 236 66 220 68 200Z', r.base, r.linea)}${forma('M74 194C74 186 84 181 95 182C94 200 104 214 119 221C100 222 78 212 74 194Z', r.luz, 'opacity=".55"')}${forma('M145 182C156 181 166 186 167 196C168 214 146 228 121 236V221C137 214 147 200 145 182Z', r.media)}${trazo('M82 216C92 226 106 231 119 235', r.sombra, 3)}${trazo('M100 184C101 196 109 206 120 211C131 206 139 196 140 184', r.sombra, 4)}${trazo('M158 190C162 200 156 212 144 220', r.sombra, 2.6)}`;
// Símbolo G de Génesis, simple, para estampados e insignias.
const letraG = (x, y, r, color, ancho) => trazo(`M${x + r * 0.7} ${y - r * 0.7}A${r} ${r} 0 1 0 ${x + r} ${y + r * 0.1}H${x + r * 0.15}`, color, ancho);
const ROPA = [
  // Sudadera. Con el sombrero de mago se vuelve su túnica: bordes dorados y estrellas.
  (r, luz, p, u, mago) => (mago ? `${torso(r, u, `${pliegues(r)}${forma('M120 236L102 290H138Z', r.sombra)}${trazo('M84 232C90 250 92 270 90 290M152 234C148 252 146 270 148 290', r.sombra, 3)}${trazo('M119 236C112 254 106 272 102 290M121 236C128 254 134 272 138 290', ORO.base, 4.5)}${trazo('M115 244C109 260 104 274 100 290', ORO.luz, 1.6)}${destello(57, 264, 6, ORO.luz)}${destello(84, 270, 4, JADE, 0.9)}${destello(162, 256, 5, ORO.luz)}${destello(191, 268, 5, JADE, 0.9)}${punto(68, 242, 1.8, r.luz)}${punto(176, 276, 1.8, r.luz)}${punto(188, 246, 1.6, r.luz)}`)}${capucha(r)}`
    : `${torso(r, u, `${pliegues(r)}${forma('M88 290L94 262H146L152 290Z', r.media)}${trazo('M88 290L94 262H146L152 290', r.sombra, 3.2)}${trazo('M91 288L96 266H120', r.luz, 1.8, 'opacity=".8"')}${trazo('M84 236C88 246 88 252 86 260M156 236C152 246 152 252 154 260', r.sombra, 3)}`)}${capucha(r)}${trazo('M106 230C104 240 104 246 105 254M134 230C136 240 136 244 135 249', luz.linea, 6.4)}${trazo('M106 230C104 240 104 246 105 254M134 230C136 240 136 244 135 249', luz.base, 2.8)}${pieza('M101.500 253H108.500V262H101.500ZM131.500 248H138.500V257H131.500Z', ORO.base, ORO.linea, 2.6)}`),
  // Playera. Con algo que cuelgue del cuello va lisa, para que el estampado no lo tape.
  (r, luz, p, u, mago, conDije) => `${torso(r, u, `${pliegues(r)}${forma('M26 262C36 258 48 258 60 263L62 290H26ZM214 262C204 258 192 258 180 263L178 290H214Z', p.base)}${forma('M50 262L62 264V290H54ZM180 263L214 260V290H190Z', p.media)}${trazo('M26 263C36 258 49 258 61 264M214 263C204 258 191 258 179 264', r.linea, 8)}${trazo('M26 261C36 256 49 256 61 262M214 261C204 256 191 256 179 262', r.luz, 3)}${trazo('M63 236C61 250 61 268 63 290M177 236C179 250 179 268 177 290', r.linea, 3.6)}`)}
${conDije ? '' : `${pieza('M99 246H141C152 246 158 256 157 268C156 276 147 277 142 271L138 266H102L98 271C93 277 84 276 83 268C82 256 88 246 99 246Z', luz.base, luz.linea, 3.6)}${forma('M99 249H124V256H92C93 252 95 249 99 249Z', luz.luz, 'opacity=".8"')}${trazo('M98 253V262M93.500 257.500H102.500', luz.linea, 3)}${punto(139, 254.5, 2.6, luz.linea)}${punto(146, 260, 2.6, luz.linea)}`}
${forma('M97 196H143C142 214 132 222 120 222C108 222 98 214 97 196Z', p.base)}${forma('M103 198C108 208 132 208 137 198L140 206C134 214 106 214 100 206Z', p.media)}${trazo('M95 200C98 216 107 224 120 224C133 224 142 216 145 200', r.linea, 11)}${trazo('M95 200C98 216 107 224 120 224C133 224 142 216 145 200', r.media, 4.4)}`,
  // Chamarra
  (r, luz, p, u) => { const solapa = 'M100 190C86 190 74 198 70 210L92 242L104 232L120 262C112 238 104 214 100 190Z'; const cam = tonos('#F1E4D2');
    return `${torso(r, u, `${pliegues(r)}${forma('M96 196H144L128 290H112Z', cam.base)}${forma('M112 214C122 224 136 216 144 198L126 290H116Z', cam.media, 'opacity=".45"')}${trazo('M110 290C112 262 104 226 98 200M130 290C128 262 136 226 142 200', r.linea, 5)}${trazo('M108 290C109 268 106 250 102 236M132 290C131 268 134 250 138 236', ACERO.base, 2.6, 'stroke-dasharray="2.4 3.6"')}${trazo('M34 252C42 248 50 248 58 252M33 263C42 259 50 259 58 263M206 252C198 248 190 248 182 252M207 263C198 259 190 259 182 263', luz.base, 5)}${trazo('M72 262L88 258M168 262L152 258', r.linea, 5)}${trazo('M74 261L87 257.600M166 261L153 257.600', ACERO.base, 1.8)}`)}
${pieza('M98 200C104 214 136 214 142 200L140 194H100Z', p.base, cam.linea, 3)}${forma('M102 198C108 206 132 206 138 198L136 196H104Z', p.media)}${pieza(solapa, r.base, r.linea)}${espejo(pieza(solapa, r.media, r.linea))}${forma('M97 194C86 195 78 201 75 210L90 232C88 216 90 204 97 194Z', r.luz, 'opacity=".6"')}${pieza('M88 222L94 216L100 222L94 228Z', luz.base, luz.linea, 2.6)}`; },
  // Kimono
  (r, luz, p, u) => { const b = tonos('#F1E4D2');
    return `${torso(r, u, `${pliegues(r)}${trazo('M62 230C58 250 58 270 62 290M178 230C182 250 182 270 178 290', r.sombra, 3.4)}${[[50, 240], [48, 268], [190, 240], [194, 266], [84, 250]].map(([x, y]) => `<g opacity=".9">${[0, 72, 144, 216, 288].map((a) => punto((x + 4 * Math.cos(a * Math.PI / 180)).toFixed(1), (y + 4 * Math.sin(a * Math.PI / 180)).toFixed(1), 2.6, r.luz)).join('')}${punto(x, y, 1.8, ORO.base)}</g>`).join('')}`)}
${forma('M99 190H141L132 224L120 238L108 224Z', p.base)}${forma('M101 192C108 206 132 206 139 192L137 206C128 214 112 214 103 206Z', p.media)}
${trazo('M146 194C142 222 126 244 98 262', b.linea, 17)}${trazo('M146 194C142 222 126 244 98 262', b.media, 9)}${trazo('M94 194C100 222 122 248 150 264', b.linea, 19)}${trazo('M94 194C100 222 122 248 150 264', b.base, 11)}${trazo('M91 198C97 224 116 247 142 262', '#fff', 2.4, 'opacity=".7"')}
${pieza('M58 262C96 254 144 254 182 262L184 292H56Z', luz.base, luz.linea)}${forma('M58 264C78 260 92 258 108 257.500V264C90 264 74 266 58 269Z', luz.luz, 'opacity=".8"')}${trazo('M60 276C96 269 144 269 180 276', luz.sombra, 3)}${pieza('M108 259H132V284H108Z', luz.media, luz.linea, 3.4)}`; },
  // Armadura
  (r, luz, p, u) => { const h = 'M80 212C58 206 36 216 28 238C24 250 28 262 34 266C50 254 68 248 88 250C92 236 90 222 80 212Z';
    return `${torso(r, u, `${forma('M120 214V290H190V206Z', r.media)}${trazo('M120 226V290', r.sombra, 3.4)}${trazo('M74 256C88 268 108 270 120 262C132 270 152 268 166 256', r.linea, 4)}${trazo('M76 254C90 264 108 266 118 259', r.luz, 2.4)}${forma('M82 226C90 220 104 220 112 226C104 232 92 240 88 250C82 244 80 234 82 226Z', r.luz, 'opacity=".55"')}`)}
${pieza('M92 184C100 192 140 192 148 184L158 206C142 224 98 224 82 206Z', ACERO.base, ACERO.linea)}${forma('M94 190C96 200 104 210 116 214C102 214 92 210 87 205Z', '#fff', 'opacity=".55"')}${forma('M147 189L153 205C146 212 136 215 126 216C138 208 145 198 147 189Z', ACERO.media)}${trazo('M84 207C98 222 142 222 156 207', ORO.base, 3)}
${[0, 1].map((k) => { const s = `${pieza(h, ACERO.base, ACERO.linea)}${recorte(`${u}h${k}q`, h, `${forma(k ? 'M22 262C26 230 48 212 80 212C60 220 44 238 40 264Z' : 'M50 216C70 220 84 234 82 252H96V206H60Z', ACERO.media)}${k ? '' : forma('M34 240C40 224 54 215 70 214C58 222 48 232 44 246Z', '#fff', 'opacity=".6"')}${trazo('M30 256C46 242 66 236 90 238', ACERO.linea, 3)}${trazo('M34 264C50 253 68 247 88 249', ORO.base, 5)}`)}${trazo(h, ACERO.linea, 4.5)}${punto(72, 226, 3.4, ORO.base, `stroke="${ORO.linea}" stroke-width="2"`)}`; return k ? espejo(s) : s; }).join('')}
${pieza('M120 230L133 241L120 258L107 241Z', ORO.base, ORO.linea, 3.6)}${forma('M120 235L128 242L120 252L112 242Z', luz.base)}${forma('M120 235L112 242H120Z', '#fff', 'opacity=".7"')}`; },
  // Overol
  (r, luz, p, u) => { const cam = tonos(mezcla(luz.base, '#FFF1DD', 0.62)); const peto = 'M84 244C104 249 136 249 156 244L164 292H76Z';
    return `${forma(TORSO, cam.base)}${recorte(`${u}r`, TORSO, `${forma('M226 290C224 246 206 220 160 206C178 226 186 250 184 290Z', cam.media, 'opacity=".7"')}${trazo('M28 246C44 236 58 236 70 242M26 264C42 254 58 254 72 260M26 282C44 272 58 272 74 278M212 246C196 236 182 236 170 242M214 264C198 254 182 254 168 260M214 282C196 272 182 272 166 278M70 224C90 236 150 236 170 224', mezcla(luz.base, '#4A2660', 0.25), 5, 'opacity=".75"')}${trazo('M62 236C60 252 61 270 66 290M178 236C180 252 179 270 174 290', cam.linea, 3.4)}`)}${trazo('M33 284C33 248 43 222 76 206M207 284C207 248 197 222 164 206', cam.linea, 4.5)}
${forma('M97 196H143C142 212 132 220 120 220C108 220 98 212 97 196Z', p.base)}${forma('M103 198C108 207 132 207 137 198L140 205C134 212 106 212 100 205Z', p.media)}${trazo('M95 200C98 215 107 222 120 222C133 222 142 215 145 200', cam.linea, 10)}${trazo('M95 200C98 215 107 222 120 222C133 222 142 215 145 200', cam.luz, 4)}
${trazo('M80 206C82 222 86 238 92 252M160 206C158 222 154 238 148 252', r.linea, 19)}${trazo('M80 206C82 222 86 238 92 252', r.base, 11)}${trazo('M160 206C158 222 154 238 148 252', r.media, 11)}
${pieza(peto, r.base, r.linea)}${recorte(`${u}p`, peto, `${forma('M140 240H170V294H146Z', r.media)}${trazo('M88 252C106 256 134 256 152 252', r.luz, 2.4, 'stroke-dasharray="5 4"')}${forma('M82 250L90 252L86 292H74Z', r.luz, 'opacity=".5"')}`)}${pieza('M102 264H138V282C138 288 102 288 102 282Z', r.media, r.linea, 3.4)}${trazo('M106 269H134', r.luz, 2, 'stroke-dasharray="4 3.500"')}${[91, 149].map((x) => punto(x, 252, 6, ORO.base, `stroke="${ORO.linea}" stroke-width="3"`) + punto(x - 1.6, 250.4, 1.8, ORO.luz)).join('')}`; },
  // Túnica de mago: esclavina clara con filo dorado, caída abierta al frente y estrellas
  (r, luz, p, u) => { const cla = tonosTela(mezcla(r.base, '#FFE9CF', 0.3)); const e = 'M96 194C74 198 48 208 36 230C52 240 72 242 90 240L120 262L150 240C168 242 188 240 204 230C192 208 166 198 144 194C140 212 130 222 120 224C110 222 100 212 96 194Z'; const filo = 'M37 231C53 241 73 243 90 241L120 263L150 241C167 243 187 241 203 231';
    return `${torso(r, u, `${pliegues(r)}${forma('M120 252L106 292H134Z', '#34406E')}${trazo('M120 256C116 268 110 280 106 292M120 256C124 268 130 280 134 292', ORO.linea, 8)}${trazo('M120 256C116 268 110 280 106 292M120 256C124 268 130 280 134 292', ORO.base, 4)}${destello(70, 266, 8, ORO.base)}${destello(172, 262, 8, ORO.base)}${destello(48, 258, 4, JADE, 0.9)}${punto(192, 272, 1.8, r.luz)}${punto(88, 278, 1.8, r.luz)}`)}
${forma('M97 192H143C141 212 131 222 120 224C109 222 99 212 97 192Z', p.base)}${forma('M102 194C108 208 132 208 138 194L139 204C131 215 109 215 101 204Z', p.media)}
${pieza(e, cla.base, cla.linea)}${recorte(`${u}e`, e, `${forma('M150 190H210V246H128C146 236 154 216 150 190Z', cla.media, 'opacity=".8"')}${forma('M92 196C72 202 54 212 44 228C60 224 76 214 92 196Z', cla.luz, 'opacity=".7"')}${trazo('M76 208C74 218 76 228 82 238M164 208C166 218 164 228 158 238', cla.sombra, 2.8)}`)}${trazo(e, cla.linea, 4.5)}${trazo(filo, ORO.linea, 9)}${trazo(filo, ORO.base, 4.6)}${trazo('M96 196C99 212 110 223 120 225C130 223 141 212 144 196', ORO.linea, 8)}${trazo('M96 196C99 212 110 223 120 225C130 223 141 212 144 196', ORO.base, 3.8)}${trazo('M52 237C64 240 76 240.500 88 239.500', ORO.luz, 1.6)}`; },
];

// ---------- Accesorios de cuello ----------
const CUELLO = [
  () => '',
  // Bufanda
  (g, u) => { const vuelta = 'M72 184C86 174 154 174 168 184C178 196 176 214 164 222C138 234 102 234 76 222C64 214 62 196 72 184Z'; const cola = 'M136 216L170 212C172 232 176 250 182 266L148 274C146 254 142 234 136 216Z';
    return `${trazo('M151 272L153 281M160 270L162 279M169 268L171.500 277M178 266L181 274', g.linea, 6)}${trazo('M151 272L153 281M160 270L162 279M169 268L171.500 277M178 266L181 274', g.base, 2.4)}${pieza(cola, g.media, g.linea)}${recorte(`${u}t`, cola, `${trazo('M140 246L182 238M142 260L184 252', g.luz, 5.5)}${forma('M134 214L172 210V226L138 232Z', g.sombra, 'opacity=".7"')}`)}${trazo(cola, g.linea, 4.5)}
${pieza(vuelta, g.base, g.linea)}${recorte(`${u}w`, vuelta, `${forma('M150 172H182V230H128C146 220 154 200 150 172Z', g.media)}${trazo('M84 180C82 196 86 212 94 226M108 186C106 200 108 216 112 230M134 186C136 200 134 214 130 230M156 180C160 194 156 210 148 224', g.luz, 5.5, 'opacity=".85"')}${trazo('M66 200C90 214 150 214 174 200M76 186C96 196 144 196 164 186', g.sombra, 3.2)}`)}${trazo(vuelta, g.linea, 4.5)}`; },
  // Collar
  (g, u) => `<g transform="translate(0 -9)">${trazo('M90 212C98 226 108 234 117 238M150 212C142 226 132 234 123 238', ORO.linea, 5.5)}${trazo('M90 212C98 226 108 234 117 238M150 212C142 226 132 234 123 238', ORO.base, 2.6, 'stroke-dasharray="4 3.4"')}<radialGradient id="${u}d"><stop offset="0" stop-color="${g.luz}" stop-opacity=".75"/><stop offset="1" stop-color="${g.base}" stop-opacity="0"/></radialGradient>${punto(120, 254, 26, `url(#${u}d)`)}
${pieza('M120 233L138 253L120 278L102 253Z', ORO.base, ORO.linea, 4)}${forma('M120 240L132 253L120 270L108 253Z', g.base)}${forma('M120 240L108 253H120Z', g.luz)}${forma('M120 240L132 253H120Z', mezcla(g.luz, '#FFFFFF', 0.45))}${forma('M132 253L120 270V253Z', g.media)}${trazo('M120 240L132 253L120 270L108 253Z', ORO.sombra, 1.6)}${trazo('M112 250L117 244.500', '#fff', 2)}</g>`,
  // Moño
  (g) => { const ala = 'M112 206C100 190 84 184 74 188C70 200 70 214 74 226C84 230 100 222 112 210Z';
    return `${pieza(ala, g.base, g.linea)}${forma('M108 206C96 194 86 190 78 191C76 198 75 204 76 210C86 204 98 203 108 206Z', g.luz, 'opacity=".6"')}${trazo('M108 209C98 209 92 212 86 217M106 204C98 200 92 199 86 199', g.sombra, 3)}${espejo(`${pieza(ala, g.media, g.linea)}${trazo('M108 209C98 209 92 212 86 217M106 204C98 200 92 199 86 199', g.sombra, 3)}`)}${pieza('M109 199C114 195 126 195 131 199C133 206 133 212 131 218C126 221 114 221 109 218C107 212 107 206 109 199Z', g.base, g.linea, 4)}${trazo('M113 201C117 199 121 199 124 200', g.luz, 2.8)}`; },
  // Pañoleta
  (g, u) => { const d = 'M70 188C92 200 148 200 170 188C174 194 174 202 170 208C158 232 140 248 120 260C100 248 82 232 70 208C66 202 66 194 70 188Z';
    return `${pieza(d, g.base, g.linea)}${recorte(`${u}s`, d, `${forma('M150 186H182V230L120 264C142 240 152 214 150 186Z', g.media)}${forma('M70 190C74 210 90 226 108 238C96 220 90 206 90 196Z', g.luz, 'opacity=".55"')}${trazo('M68 204C94 218 146 218 172 204', g.sombra, 3.2)}${[[100, 226], [120, 222], [140, 226], [110, 238], [130, 238], [120, 249]].map(([x, y]) => punto(x, y, 2.6, '#FFF3DF')).join('')}${trazo('M82 218L120 250L158 218', '#FFF3DF', 2.4, 'opacity=".8"')}`)}${trazo(d, g.linea, 4.5)}`; },
  // Cadena
  (g) => { const eslabones = []; for (let i = 0; i <= 12; i++) { const t = i / 12; const x = (1 - t) ** 2 * 84 + 2 * t * (1 - t) * 120 + t * t * 156; const y = (1 - t) ** 2 * 200 + 2 * t * (1 - t) * 276 + t * t * 200; const a = Math.atan2((1 - t) * 76 - t * 76, 36) * 180 / Math.PI; eslabones.push([x.toFixed(1), y.toFixed(1), a.toFixed(0), i % 2]); }
    const uno = (w, c, h) => eslabones.map(([x, y, a, k]) => `<ellipse cx="${x}" cy="${y}" rx="6.200" ry="${k ? 2 : 4.4}" transform="rotate(${a} ${x} ${y})" fill="${h || 'none'}" stroke="${c}" stroke-width="${w}"/>`).join('');
    return `${uno(6.4, ORO.linea)}${uno(2.8, ORO.base)}${punto(120, 251, 17, ORO.base, `stroke="${ORO.linea}" stroke-width="4"`)}${trazo('M107.500 246A13.500 13.500 0 0 1 118 237.500', ORO.luz, 3)}${punto(120, 251, 10.5, g.base, `stroke="${ORO.sombra}" stroke-width="2.2"`)}${forma('M112 249A8.500 8.500 0 0 1 126 245C122 247 118 252 117 259A8.500 8.500 0 0 1 112 249Z', g.luz, 'opacity=".85"')}${punto(116.5, 247, 1.9, '#fff')}`; },
  // Amuleto: una gema grande tallada, sin marco, colgada de una cadena fina de oro
  (g, u) => { const ca = 'M90 200C96 216 106 228 116 234M150 200C144 216 134 228 124 234';
    return `${trazo(ca, ORO.linea, 7)}${trazo(ca, ORO.base, 3.4)}<radialGradient id="${u}m"><stop offset="0" stop-color="${g.luz}" stop-opacity=".8"/><stop offset="1" stop-color="${g.base}" stop-opacity="0"/></radialGradient>${punto(120, 254, 30, `url(#${u}m)`)}${pieza('M113 227H127V236H113Z', ORO.base, ORO.linea, 3)}
${pieza('M120 231L141 252L120 281L99 252Z', g.base, g.linea, 4.5)}${forma('M120 233L139 252H120Z', mezcla(g.luz, '#FFFFFF', 0.55))}${forma('M120 233L101 252H120Z', g.luz)}${forma('M139 252L120 278V252Z', g.media)}${trazo('M103 252H137', mezcla(g.luz, '#FFFFFF', 0.4), 1.6)}${trazo('M109 248L117 239.500', '#fff', 2.4)}`; },
];

// ---------- Sombreros ----------
function orejas(g) {
  const una = (k) => `${pieza('M60 92C50 62 48 34 56 12C78 20 100 36 112 56Z', k ? g.media : g.base, g.linea)}${k ? '' : forma('M58 68C54 48 54 32 58 18C66 22 72 26 78 30C66 34 60 48 58 68Z', g.luz, 'opacity=".7"')}${pieza('M70 78C62 58 61 42 64 29C78 37 90 47 98 58Z', '#FF9FB0', mezcla('#FF9FB0', '#7A2B4B', 0.55), 2.6)}${trazo('M72 70C68 58 67 50 68 42M80 66C75 56 73 50 73 46', '#FFE3DA', 2.4)}`;
  return `${una(0)}${espejo(una(1))}`;
}
// Con pelo rizado las orejas van por delante, con unos rizos que les tapan la base.
const RIZOS_OREJA = [[58, 80, 14], [76, 64, 15], [97, 52, 14], [182, 80, 14], [164, 64, 15], [143, 52, 14]];
// Los que cubren la cabeza solo dejan ver el pelo por debajo de esta altura.
const CORTE = { 2: 98, 3: 98, 4: 100, 5: 96 };
const CUPULA = 'M53 104C47 60 78 31 120 31C162 31 193 60 187 104Z';
const cupula = (g, u, dentro) => `${forma(CUPULA, g.base)}${recorte(`${u}k`, CUPULA, `${forma('M150 28C168 48 172 76 168 108H196V28Z', g.media)}${forma('M64 90C66 66 82 48 106 41C94 54 88 72 88 92Z', g.luz, 'opacity=".6"')}${dentro}`)}${trazo(CUPULA, g.linea, 4.5)}`;
const SOMBRERO = [
  () => '',
  // Audífonos
  (g, luz, u, w, t) => { const a = 120 - w; const b = 120 + w; const k = (t - 6 - 31) / 0.75; const arco = `M${a} 126C${a - 2} ${k} ${b + 2} ${k} ${b} 126`; const n = tonos('#3A2B5E');
    const copa = `${pieza(`M${a + 10} 108C${a - 8} 104 ${a - 16} 116 ${a - 16} 133C${a - 16} 150 ${a - 8} 162 ${a + 10} 158Z`, g.base, g.linea)}${forma(`M${a - 11} 128C${a - 10} 117 ${a - 4} 111 ${a + 3} 112C${a - 3} 118 ${a - 5} 128 ${a - 5} 140C${a - 9} 138 ${a - 11} 134 ${a - 11} 128Z`, g.luz, 'opacity=".75"')}${pieza(`M${a + 5} 106C${a + 13} 104 ${a + 17} 110 ${a + 17} 133C${a + 17} 156 ${a + 13} 162 ${a + 5} 160Z`, n.base, n.linea, 4)}${punto(a - 4, 146, 3, luz.base)}`;
    return `${trazo(arco, n.linea, 15)}${trazo(arco, n.base, 7)}${trazo(`M${a + 2} 104C${a + 8} ${k + 24} ${120 - w * 0.4} ${t + 4} 112 ${t - 7}`, n.luz, 2.4, 'opacity=".8"')}${trazo(`M${120 - w * 0.42} ${t + 1}C${120 - w * 0.2} ${t - 6} ${120 + w * 0.2} ${t - 6} ${120 + w * 0.42} ${t + 1}`, g.linea, 17)}${trazo(`M${120 - w * 0.42} ${t + 1}C${120 - w * 0.2} ${t - 6} ${120 + w * 0.2} ${t - 6} ${120 + w * 0.42} ${t + 1}`, g.base, 9)}${copa}${espejo(copa)}`; },
  // Gorra
  (g, luz, u) => { const v = 'M58 98C82 84 150 82 182 92C202 98 218 110 221 122C196 113 164 110 132 113C104 114 78 116 64 119C54 114 52 104 58 98Z';
    return `${cupula(g, u, trazo('M120 31C104 44 96 66 96 96M120 31C140 44 150 66 150 96', g.sombra, 3))}${pieza('M110 32C112 26 128 26 130 32C126 36 114 36 110 32Z', g.media, g.linea, 3.6)}${punto(121, 66, 14, '#FFF3DF', `stroke="${g.linea}" stroke-width="3.6"`)}${letraG(121, 66, 6.2, tonos('#7650B8').base, 3.8)}
${forma('M56 112C84 104 150 100 220 122C196 120 160 114 132 119C104 122 78 124 64 123Z', g.linea)}${forma(v, g.media)}${recorte(`${u}a`, v, `${forma('M58 98C82 84 150 82 182 92C200 98 212 106 217 114C186 98 120 94 60 108Z', g.base)}${forma('M64 98C84 90 108 87 130 87C108 92 84 98 66 106Z', g.luz, 'opacity=".75"')}${trazo('M66 113C100 104 164 100 208 114', g.sombra, 2.4, 'stroke-dasharray="5 4"')}`)}${trazo(v, g.linea, 4.5)}`; },
  // Gorra al revés
  (g, luz, u, w, t, pelo) => `${cupula(g, u, trazo('M120 31C104 40 88 54 80 88M120 31C136 40 152 54 160 88', g.sombra, 3))}${pieza('M110 32C112 26 128 26 130 32C126 36 114 36 110 32Z', g.media, g.linea, 3.6)}
${pieza('M88 92C86 60 154 60 152 92C132 88 108 88 88 92Z', pelo.media, g.linea, 4)}${pieza('M98 90C96 78 104 70 114 72C112 66 124 64 128 72C136 70 144 78 142 90C130 87 110 87 98 90Z', pelo.base, pelo.linea, 3)}${trazo('M108 86C107 80 110 77 114 76M124 85C124 79 127 77 131 77', pelo.sombra, 2.4)}
${pieza('M52 92C92 80 148 80 188 92C190 98 190 104 188 110C148 98 92 98 52 110C50 104 50 98 52 92Z', g.media, g.linea)}${trazo('M58 94C92 85 122 84 140 85', g.luz, 2.6, 'opacity=".85"')}${[106, 120, 134].map((x) => punto(x, 93, 2.8, ORO.base, `stroke="${g.linea}" stroke-width="1.8"`)).join('')}`,
  // Gorro de lana
  (g, luz, u) => { const v = 'M50 86C92 74 148 74 190 86C197 96 196 108 191 117C148 105 92 105 49 117C44 108 43 96 50 86Z';
    return `${cupula(g, u, trazo('M92 34C78 50 72 68 72 88M108 32C100 50 97 66 97 86M132 32C140 50 143 66 143 86M148 34C162 50 168 68 168 88M120 32V86', g.sombra, 3))}${pieza(v, g.media, g.linea)}${recorte(`${u}a`, v, `${trazo('M62 80L60 118M76 77L75 115M90 75L89 113M105 74L105 112M120 73V112M135 74L135 112M150 75L151 113M164 77L165 115M178 80L180 118', g.sombra, 3.2)}${forma('M50 88C70 80 90 77 112 76V86C90 87 68 91 48 100Z', g.luz, 'opacity=".5"')}`)}${trazo(v, g.linea, 4.5)}
${[[120, 21, 16], [106, 24, 9], [134, 24, 9], [112, 12, 9], [128, 12, 9]].map(([x, y, r]) => punto(x, y, r + 2, g.linea)).join('')}${[[120, 21, 16], [106, 24, 9], [134, 24, 9], [112, 12, 9], [128, 12, 9]].map(([x, y, r]) => punto(x, y, r - 2, '#FFF0DA')).join('')}${forma('M124 34C134 34 141 28 141 20C138 26 130 30 122 30Z', '#D9BFD0')}${trazo('M110 22L113 26M120 12L121 17M128 21L125 25M118 28L122 30', '#C7A9C4', 2.4)}`; },
  // Sombrero de mago
  (g, luz, u) => { const copa = 'M178 90C170 66 160 42 140 22C130 12 116 6 102 9C88 12 78 22 64 25C70 36 84 38 95 34C92 54 74 72 62 90C96 100 144 100 178 90Z'; const ala = 'M12 108C24 86 60 80 74 80C104 90 136 90 166 80C180 80 216 86 228 108C231 116 222 119 212 115C186 104 154 100 120 100C86 100 54 104 28 115C18 119 9 116 12 108Z';
    return `<g transform="matrix(.93 0 0 1 8.4 0)">${forma('M34 112C62 97 178 97 206 112C184 116 152 108 120 106C88 108 56 116 34 112Z', g.linea)}${forma(copa, g.base)}
${recorte(`${u}k`, copa, `${forma('M184 94C172 62 160 40 138 20C128 12 120 8 108 8C130 24 142 50 146 96Z', g.media)}${forma('M184 94C174 66 164 46 150 30C158 52 160 74 160 96Z', g.sombra)}${forma('M66 88C80 70 94 54 98 36C104 34 106 30 108 26C112 48 98 70 84 90Z', g.luz, 'opacity=".6"')}${trazo('M95 34C104 30 110 24 112 16M98 52C108 52 120 46 126 36M150 60C142 62 136 60 130 54', g.sombra, 3)}${forma('M56 60C92 77 148 77 184 60V96H56Z', ORO.base)}${forma('M56 60C92 77 148 77 184 60V65C148 82 92 82 56 65Z', ORO.luz)}${forma('M146 72C162 69 174 65 184 60V96H146Z', ORO.media)}${trazo('M56 60C92 77 148 77 184 60', ORO.linea, 3)}`)}${trazo(copa, g.linea, 4.5)}
${forma(ala, g.base)}${recorte(`${u}a`, ala, `${forma('M150 78C190 78 220 88 234 114L214 120C194 104 172 98 146 98Z', g.media)}${forma('M16 106C34 90 62 84 80 86C60 92 40 98 26 110Z', g.luz, 'opacity=".7"')}${forma('M12 112C46 96 84 94 120 94C156 94 194 96 228 112V122H12Z', g.sombra, 'opacity=".55"')}${trazo('M206 90C216 96 224 104 229 112', CORAL, 5, 'opacity=".6"')}`)}${trazo(ala, g.linea, 4.5)}
${pieza(estrella(117, 51, 15, -6), ORO.base, ORO.linea, 4)}${forma('M116 38L120 47L112 56L105 47L113 46Z', ORO.luz)}${destello(90, 60, 4, ORO.luz)}${destello(146, 46, 4, JADE, 0.95)}${punto(134, 30, 1.7, g.luz)}${punto(104, 24, 1.7, g.luz)}${trazo('M65 27V40', ORO.linea, 4)}${trazo('M65 27V40', ORO.base, 1.8)}${pieza('M69 39A11 11 0 1 0 75 57A9 9 0 0 1 69 39Z', JADE, tonos(JADE).linea, 3)}</g>`; },
  // Banda ninja
  (g, luz, u, w) => { const a = 120 - w - 1; const b = 120 + w + 1; const d = `M${a} 88C${a + 26} 76 ${b - 26} 76 ${b} 88C${b + 2} 95 ${b + 1} 102 ${b - 1} 108C${b - 28} 96 ${a + 28} 96 ${a + 1} 108C${a - 1} 102 ${a - 2} 95 ${a} 88Z`;
    return `${pieza(d, g.base, g.linea)}${recorte(`${u}k`, d, `${forma(`M152 74H${b + 4}V112H158Z`, g.media)}${forma(`M${a} 90C${a + 20} 80 ${120 - 24} 78 96 78V84C${a + 40} 85 ${a + 20} 88 ${a} 98Z`, g.luz, 'opacity=".6"')}${trazo(`M${a} 101C${a + 28} 90 ${b - 28} 90 ${b} 101`, g.sombra, 2.4)}`)}${trazo(d, g.linea, 4.5)}
${pieza('M93 78C110 74 130 74 147 78L148 98C130 94 110 94 92 98Z', ACERO.base, ACERO.linea, 4)}${forma('M96 81C106 78.500 116 78 124 78L112 92C106 92.500 100 93 95 94Z', '#fff', 'opacity=".55"')}${[[98, 87], [142, 87]].map(([x, y]) => punto(x, y, 2, ACERO.linea)).join('')}${destello(120, 86, 8.5, ACERO.linea)}${punto(120, 86, 1.8, ACERO.base)}`; },
  // Corona
  (g, luz, u, w, t) => { const y = Math.max(0, t - 44); const d = 'M78 60L72 24L93 40L104 14L120 34L136 14L147 40L168 24L162 60C140 68 100 68 78 60Z';
    return `<g transform="translate(0 ${y})">${forma('M80 62C100 72 140 72 160 62V68C140 78 100 78 80 68Z', '#170A2C', 'opacity=".35"')}${pieza(d, ORO.base, ORO.linea)}${recorte(`${u}k`, d, `${forma('M136 10L148 40L170 22L162 72H132Z', ORO.media)}${forma('M76 32L92 44L90 62H82ZM105 20L114 32L104 62H98Z', ORO.luz, 'opacity=".85"')}${trazo('M76 53C100 61 140 61 164 53', ORO.sombra, 3)}`)}${trazo(d, ORO.linea, 4.5)}
${[[72, 23], [104, 13], [136, 13], [168, 23]].map(([x, z]) => punto(x, z, 5, g.base, `stroke="${g.linea}" stroke-width="3"`) + punto(x - 1.4, z - 1.4, 1.5, '#fff')).join('')}${pieza('M120 40L129 49L120 59L111 49Z', g.base, g.linea, 3.2)}${forma('M120 43L114 49H120Z', '#fff', 'opacity=".75"')}${punto(94, 52, 3.4, g.base, `stroke="${g.linea}" stroke-width="2.2"`)}${punto(146, 52, 3.4, g.base, `stroke="${g.linea}" stroke-width="2.2"`)}</g>`; },
  // Orejas de gato: van por detrás de la cabeza (sombreroAtras), salvo con pelo rizado
  (g, luz, u, w, t, pelo) => (w !== MEDIDA[4][0] ? '' : `<g transform="translate(5 2) scale(.96)">${orejas(g)}</g>${RIZOS_OREJA.map(([x, y, r]) => punto(x, y, r + 2.2, pelo.linea)).join('')}${RIZOS_OREJA.map(([x, y, r]) => punto(x, y, r - 2.2, x > 150 ? pelo.media : pelo.base)).join('')}${RIZOS_OREJA.map((c) => rizo(c, pelo, 1)).join('')}`),
];
// Lo que un sombrero dibuja por detrás de la cabeza: las orejas, la visera y las puntas de la banda.
function sombreroAtras(tipo, g, w, t) {
  if (tipo === 3) return `${pieza('M66 92C44 92 22 106 14 128C34 132 56 128 72 120Z', g.media, g.linea)}${forma('M58 98C42 100 28 110 22 122C36 112 50 108 66 106Z', g.luz, 'opacity=".6"')}`;
  if (tipo === 6) { const x = 120 + w; return `${pieza(`M${x - 6} 92C${x + 14} 90 ${x + 24} 104 ${x + 22} 124L${x + 13} 120C${x + 12} 110 ${x + 6} 104 ${x - 6} 104Z`, g.base, g.linea, 4)}${pieza(`M${x - 6} 96C${x + 8} 100 ${x + 13} 118 ${x + 7} 146L${x - 3} 138C${x} 122 ${x - 2} 112 ${x - 10} 106Z`, g.media, g.linea, 4)}`; }
  if (tipo === 8 && w !== MEDIDA[4][0]) return `<g transform="translate(0 ${Math.max(-6, Math.min(14, t - 44))})">${orejas(g)}</g>`;
  return '';
}

let cuenta = 0;
// c: números ya revisados (normalizar de avatar.js). col: { piel, pelo, sombrero, cuello, ropa, luz } en hexadecimal.
export function dibujarAvatar(c, col) {
  const u = `av${cuenta++}`; const p = tonosPiel(col.piel); const h = tonosPelo(col.pelo); const luz = tonosTela(col.luz);
  const g = tonosTela(col.sombrero); const [w, t] = MEDIDA[c.cabello]; const corte = CORTE[c.sombrero];
  const bajo = (s) => (corte && s ? `<g clip-path="url(#${u}g)">${s}</g>` : s);
  const atras = corte && c.cabello === 2 ? `<g transform="translate(-3 24)">${peloAtras[2](h, luz)}</g>` : corte && c.cabello === 4 ? '' : bajo(peloAtras[c.cabello](h, luz));
  const frente = corte && c.cabello === 4 ? rizosBajo(h) : bajo(peloFrente(c.cabello, h, p, u));
  const caen = bajo(mechones(c.cabello, h)); const collar = CUELLO[c.cuello](tonosTela(col.cuello), u);
  return `<svg viewBox="0 0 240 280" aria-hidden="true"><defs>${corte ? `<clipPath id="${u}g"><path d="M0 ${corte}H240V280H0Z"/></clipPath>` : ''}<radialGradient id="${u}b"><stop offset="0" stop-color="${col.luz}" stop-opacity=".5"/><stop offset=".6" stop-color="${col.luz}" stop-opacity=".16"/><stop offset="1" stop-color="${col.luz}" stop-opacity="0"/></radialGradient></defs>
${punto(120, 130, 120, `url(#${u}b)`)}${atras}${sombreroAtras(c.sombrero, g, w, t)}
${cuelloPiel(p)}${ROPA[c.ropa](tonosTela(col.ropa), luz, p, u, c.sombrero === 5, [2, 4, 5, 6].includes(c.cuello))}${[2, 5, 6].includes(c.cuello) ? collar + caen : caen + collar}
${cara(p, u, Boolean(corte), [3, 5, 7].includes(c.cabello))}${gesto(c.cara, p, h, u)}${frente}${c.cara === 5 ? lentes() : ''}${SOMBRERO[c.sombrero](g, luz, u, w, t, h)}</svg>`;
}
