// Prueba de concepto: un avatar con más detalle, dibujado por código y por capas.
// Cada capa es una función aparte que recibe sus colores; se puede quitar o cambiar una sin tocar las demás.
// De atrás hacia delante: brillo, pelo de atrás, cuello, ropa, dije, cara, ojos, pelo de adelante, lentes, gorro.

const aRGB = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mezcla = (a, b, t) => { const x = aRGB(a); const y = aRGB(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
// De un solo color salen los cinco tonos de una pieza: la sombra tira a violeta y la luz a crema, como en la portada.
export const tonos = (c) => ({ luz: mezcla(c, '#FFE9CF', 0.34), base: c, media: mezcla(c, '#2A1250', 0.3), sombra: mezcla(c, '#200C42', 0.54), linea: mezcla(c, '#170A2C', 0.84) });
// La piel se sombrea hacia un rosa cálido para que no se vea gris.
const tonosPiel = (c) => ({ ...tonos(c), media: mezcla(c, '#A03E52', 0.34), sombra: mezcla(c, '#7A2B4B', 0.52) });

const L = 'stroke-linecap="round" stroke-linejoin="round"';
const JADE = '#63D4AA'; const CORAL = '#FF8463'; const ORO = tonos('#F2B544');
const destello = (x, y, r, c, o = 1) => `<path d="M${x} ${y - r} Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y} Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r} Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y} Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z" fill="${c}" opacity="${o}"/>`;
const estrella = (x, y, r, giro = 0) => { let d = ''; for (let i = 0; i < 10; i++) { const a = (-90 + giro + i * 36) * Math.PI / 180; const k = i % 2 ? r * 0.5 : r; d += `${i ? 'L' : 'M'}${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`; } return `${d}Z`; };

const CARA = 'M70 116C69 84 91 68 120 68C149 68 171 84 170 116C171 138 165 154 152 165C142 173 131 178 120 178C109 178 98 173 88 165C75 154 69 138 70 116Z';

const CAPAS = {
  brillo: (c, u) => `<radialGradient id="${u}b"><stop offset="0" stop-color="${c.brillo}" stop-opacity=".5"/><stop offset=".6" stop-color="${c.brillo}" stop-opacity=".16"/><stop offset="1" stop-color="${c.brillo}" stop-opacity="0"/></radialGradient><circle cx="120" cy="130" r="120" fill="url(#${u}b)"/>`,

  peloAtras: (c, u, con) => { const p = tonos(c.pelo); return `<g ${con.gorro ? `clip-path="url(#${u}g)"` : ''}><path d="M64 150C50 138 48 108 56 86C64 62 92 48 122 49C154 48 178 64 185 88C192 112 188 138 177 151C173 142 170 132 170 122L70 122C70 132 68 142 64 150Z" fill="${p.sombra}" stroke="${p.linea}" stroke-width="4" ${L}/></g>`; },

  cuello: (c) => { const p = tonosPiel(c.piel); return `<path d="M101 160H139V204Q120 216 101 204Z" fill="${p.base}" stroke="${p.linea}" stroke-width="4" ${L}/><path d="M103 166Q120 186 137 166V186Q120 200 103 184Z" fill="${p.media}"/>`; },

  ropa: (c, u) => { const r = tonos(c.ropa); return `
<clipPath id="${u}r"><path d="M33 284C33 248 43 222 76 206C94 200 146 200 164 206C197 222 207 248 207 284Z"/></clipPath>
<path d="M33 284C33 248 43 222 76 206C94 200 146 200 164 206C197 222 207 248 207 284Z" fill="${r.base}"/>
<g clip-path="url(#${u}r)">
<path d="M14 290C20 246 36 224 60 214C46 236 44 262 46 290Z" fill="${r.luz}" opacity=".5"/>
<path d="M226 290C224 246 206 220 160 206C178 226 186 250 184 290Z" fill="${r.media}"/>
<path d="M58 290C54 262 58 242 68 228C66 248 70 268 76 290Z" fill="${r.media}"/>
<path d="M186 290C188 264 186 246 176 230C178 252 172 272 166 290Z" fill="${r.sombra}"/>
<path d="M120 236L102 290H138Z" fill="${r.sombra}"/>
<path d="M84 232C90 250 92 270 90 290M152 234C148 252 146 270 148 290" stroke="${r.sombra}" stroke-width="3" fill="none" ${L}/>
<path d="M46 250C43 260 42 270 42 284" stroke="${r.luz}" stroke-width="3" fill="none" ${L}/>
<path d="M198 246C202 258 204 270 204 284" stroke="${CORAL}" stroke-width="5" fill="none" opacity=".55" ${L}/>
<path d="M119 236C112 254 106 272 102 290M121 236C128 254 134 272 138 290" stroke="${ORO.base}" stroke-width="4.5" fill="none" ${L}/>
<path d="M115 244C109 260 104 274 100 290" stroke="${ORO.luz}" stroke-width="1.6" fill="none" ${L}/>
${destello(57, 264, 6, ORO.luz)}${destello(84, 270, 4, JADE, 0.9)}${destello(162, 256, 5, ORO.luz)}${destello(191, 268, 5, JADE, 0.9)}
<circle cx="68" cy="242" r="1.8" fill="${r.luz}"/><circle cx="176" cy="276" r="1.8" fill="${r.luz}"/><circle cx="188" cy="246" r="1.6" fill="${r.luz}"/>
</g>
<path d="M33 284C33 248 43 222 76 206M207 284C207 248 197 222 164 206" fill="none" stroke="${r.linea}" stroke-width="4.5" ${L}/>
<path d="M68 200C66 186 80 176 98 178C96 194 106 208 120 214C134 208 144 194 142 178C160 176 174 186 172 200C174 220 150 236 120 242C90 236 66 220 68 200Z" fill="${r.base}" stroke="${r.linea}" stroke-width="4.5" ${L}/>
<path d="M74 194C74 186 84 181 95 182C94 200 104 214 119 221C100 222 78 212 74 194Z" fill="${r.luz}" opacity=".55"/>
<path d="M145 182C156 181 166 186 167 196C168 214 146 228 121 236V221C137 214 147 200 145 182Z" fill="${r.media}"/>
<path d="M82 216C92 226 106 231 119 235" stroke="${r.sombra}" stroke-width="3" fill="none" ${L}/>
<path d="M100 184C101 196 109 206 120 211C131 206 139 196 140 184" fill="none" stroke="${r.sombra}" stroke-width="4" ${L}/>
<path d="M158 190C162 200 156 212 144 220" stroke="${r.sombra}" stroke-width="2.6" fill="none" ${L}/>`; },

  dije: (c, u) => { const g = tonos(c.dije); return `<g transform="translate(0 -9)">
<path d="M90 212C98 226 108 234 117 238M150 212C142 226 132 234 123 238" stroke="${ORO.linea}" stroke-width="5.5" fill="none" ${L}/><path d="M90 212C98 226 108 234 117 238M150 212C142 226 132 234 123 238" stroke="${ORO.base}" stroke-width="2.6" stroke-dasharray="4 3.4" fill="none" ${L}/>
<radialGradient id="${u}d"><stop offset="0" stop-color="${g.luz}" stop-opacity=".75"/><stop offset="1" stop-color="${g.base}" stop-opacity="0"/></radialGradient><circle cx="120" cy="254" r="26" fill="url(#${u}d)"/>
<path d="M120 233L138 253L120 278L102 253Z" fill="${ORO.base}" stroke="${ORO.linea}" stroke-width="4" ${L}/>
<path d="M120 240L132 253L120 270L108 253Z" fill="${g.base}"/><path d="M120 240L108 253H120Z" fill="${g.luz}"/><path d="M120 240L132 253H120Z" fill="${mezcla(g.luz, '#FFFFFF', 0.45)}"/><path d="M132 253L120 270V253Z" fill="${g.media}"/>
<path d="M120 240L132 253L120 270L108 253Z" fill="none" stroke="${ORO.sombra}" stroke-width="1.6" ${L}/><path d="M112 250L117 244.5" stroke="#fff" stroke-width="2" ${L}/></g>`; },

  cara: (c, u, con) => { const p = tonosPiel(c.piel); return `
<path d="M71 118C58 112 52 122 55 134C58 146 66 150 74 145ZM169 118C182 112 188 122 185 134C182 146 174 150 166 145Z" fill="${p.base}" stroke="${p.linea}" stroke-width="4" ${L}/>
<path d="M62 126C66 126 69 131 68 138M178 126C174 126 171 131 172 138" stroke="${p.media}" stroke-width="3.2" fill="none" ${L}/>
<clipPath id="${u}c"><path d="${CARA}"/></clipPath><path d="${CARA}" fill="${p.base}"/>
<g clip-path="url(#${u}c)">
<path d="M176 92C172 132 166 160 116 182H180Z" fill="${p.media}" opacity=".5"/>
<path d="M64 118C64 144 76 162 94 172C82 156 78 140 78 122Z" fill="${p.luz}" opacity=".75"/>
<path d="${con.gorro ? 'M60 60H180V116C166 106 146 102 120 102C94 102 74 106 60 118Z' : 'M60 60H180V104C166 96 150 94 120 96C94 94 74 98 60 106Z'}" fill="${p.sombra}" opacity="${con.gorro ? 0.42 : 0.26}"/>
<ellipse cx="87" cy="153" rx="10" ry="6" fill="${CORAL}" opacity=".5"/><ellipse cx="153" cy="153" rx="10" ry="6" fill="${CORAL}" opacity=".5"/>
<path d="M82 154L85 150M88 155L91 151M149 155L152 151M155 154L158 150" stroke="${mezcla(c.piel, '#B23A2A', 0.55)}" stroke-width="1.6" opacity=".7" ${L}/>
</g>
<path d="${CARA}" fill="none" stroke="${p.linea}" stroke-width="4.5" ${L}/>
<path d="M117 145Q121 149 125 145" stroke="${p.sombra}" stroke-width="3" fill="none" ${L}/><circle cx="119" cy="140" r="1.8" fill="${p.luz}"/>
<path d="M103 155C112 160 128 160 137 155C136 167 129 173 120 173C111 173 104 167 103 155Z" fill="#5B1530" stroke="${p.linea}" stroke-width="3.6" ${L}/>
<path d="M106.500 157.500C114 161 126 161 133.500 157.500L132.500 161.500C125 164.500 115 164.500 107.500 161.500Z" fill="#FFF7EA"/><path d="M110 168.500C113 164.500 127 164.500 130 168.500C127 171.500 124 172 120 172C116 172 113 171.500 110 168.500Z" fill="#F0776B"/>`; },

  ojos: (c, u) => { const ojo = (x, lado) => `
<clipPath id="${u}o${lado}"><ellipse cx="${x}" cy="131" rx="11.500" ry="13"/></clipPath><ellipse cx="${x}" cy="131" rx="11.500" ry="13" fill="#FFFDF6"/>
<g clip-path="url(#${u}o${lado})"><path d="M${x - 13} 116H${x + 13}V124Q${x} 119 ${x - 13} 125Z" fill="#B9A6D6"/>
<ellipse cx="${x + (lado ? -1 : 1)}" cy="132" rx="8" ry="10" fill="url(#${u}i)"/><ellipse cx="${x + (lado ? -1 : 1)}" cy="131.500" rx="4.200" ry="5.800" fill="#1B0C22"/>
<path d="M${x - 5} 138Q${x} 143 ${x + 5} 138" stroke="${mezcla(c.ojos, '#FFFFFF', 0.45)}" stroke-width="2.4" fill="none" opacity=".9" ${L}/></g>
<ellipse cx="${x + 3.5}" cy="126.500" rx="3.100" ry="3.700" fill="#fff"/><circle cx="${x - 3}" cy="136" r="1.700" fill="#fff"/>
<path d="M${x - 12.5} 128C${x - 9} 117 ${x + 9} 117 ${x + 12.5} 128" stroke="#25102B" stroke-width="4" fill="none" ${L}/>`;
    const p = tonos(c.pelo);
    return `<linearGradient id="${u}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mezcla(c.ojos, '#1B0C22', 0.6)}"/><stop offset="1" stop-color="${c.ojos}"/></linearGradient>${ojo(97, 0)}${ojo(143, 1)}
<path d="M84 108C90 102 98 101 105 104M156 108C150 102 142 101 135 104" stroke="${p.sombra}" stroke-width="5" fill="none" ${L}/>`; },

  peloFrente: (c, u, con) => { const p = tonos(c.pelo);
    const f = 'M60 140C52 120 54 92 66 74C76 57 94 45 113 44C108 36 113 27 126 24C122 32 125 38 131 42C139 36 150 36 158 42C152 43 149 45 148 48C169 55 182 70 186 90C190 110 186 128 180 141C176 130 172 118 166 108C163 114 160 117 155 119C156 110 153 101 147 94C143 103 136 109 126 112C128 104 126 97 121 91C115 101 104 109 90 111C93 106 94 101 93 96C84 104 76 112 72 121C67 126 63 133 60 140Z';
    return `<g ${con.gorro ? `clip-path="url(#${u}g)"` : ''}><clipPath id="${u}h"><path d="${f}"/></clipPath><path d="${f}" fill="${p.base}"/>
<g clip-path="url(#${u}h)"><path d="M190 60C178 76 172 92 168 110L166 146H196V60ZM150 98C142 108 134 112 124 114L122 88C134 92 144 90 150 84ZM96 98C88 106 80 112 70 122L62 146L88 118Z" fill="${p.media}"/>
<path d="M72 92C76 72 90 58 108 53C98 62 90 72 86 84C82 80 78 84 72 92ZM92 82C97 68 106 58 117 53C111 62 107 71 105 80C101 76 97 77 92 82ZM140 55C152 59 161 67 166 79C160 74 156 74 153 77C151 69 146 61 140 55Z" fill="${p.luz}" opacity=".7"/>
<path d="M121 90C122 76 126 66 134 56M94 96C98 80 106 68 116 60M150 96C152 84 150 74 146 66M166 108C168 94 166 84 160 74M70 118C70 104 74 92 80 82" stroke="${p.sombra}" stroke-width="2.8" fill="none" ${L}/></g>
<path d="${f}" fill="none" stroke="${p.linea}" stroke-width="4.5" ${L}/>
</g>`; },

  lentes: (c) => { const m = tonos(c.lentes); const aro = (x) => `<circle cx="${x}" cy="131" r="21" fill="#BFF3E4" opacity=".13"/><path d="M${x - 14} 124C${x - 11} 117 ${x - 5} 114 ${x} 113.500" stroke="#fff" stroke-width="3.200" fill="none" opacity=".75" ${L}/><path d="M${x + 6} 147L${x + 15} 137" stroke="#fff" stroke-width="2.600" opacity=".4" ${L}/><circle cx="${x}" cy="131" r="20.500" fill="none" stroke="${m.linea}" stroke-width="6.600"/><circle cx="${x}" cy="131" r="20.500" fill="none" stroke="${m.base}" stroke-width="2.800"/><path d="M${x - 20.5} 127A21 21 0 0 1 ${x - 5} 110.700" stroke="${m.luz}" stroke-width="2.400" fill="none" ${L}/>`;
    return `<path d="M76 127L66 125M164 127L174 125" stroke="${m.linea}" stroke-width="6.500" ${L}/><path d="M76 127L66 125M164 127L174 125" stroke="${m.base}" stroke-width="2.600" ${L}/>${aro(97)}${aro(143)}<path d="M116.500 125Q120 121 123.500 125" stroke="${m.linea}" stroke-width="7" fill="none" ${L}/><path d="M116.500 125Q120 121 123.500 125" stroke="${m.base}" stroke-width="3" fill="none" ${L}/>`; },

  gorro: (c, u) => { const g = tonos(c.gorro); const copa = 'M178 90C170 66 160 42 140 22C130 12 116 6 102 9C88 12 78 22 64 25C70 36 84 38 95 34C92 54 74 72 62 90C96 100 144 100 178 90Z'; const ala = 'M12 108C24 86 60 80 74 80C104 90 136 90 166 80C180 80 216 86 228 108C231 116 222 119 212 115C186 104 154 100 120 100C86 100 54 104 28 115C18 119 9 116 12 108Z';
    return `<g transform="matrix(.93 0 0 1 8.4 0)"><path d="M34 112C62 97 178 97 206 112C184 116 152 108 120 106C88 108 56 116 34 112Z" fill="${g.linea}"/>
<clipPath id="${u}k"><path d="${copa}"/></clipPath><path d="${copa}" fill="${g.base}"/>
<g clip-path="url(#${u}k)"><path d="M184 94C172 62 160 40 138 20C128 12 120 8 108 8C130 24 142 50 146 96Z" fill="${g.media}"/><path d="M184 94C174 66 164 46 150 30C158 52 160 74 160 96Z" fill="${g.sombra}"/>
<path d="M66 88C80 70 94 54 98 36C104 34 106 30 108 26C112 48 98 70 84 90Z" fill="${g.luz}" opacity=".6"/><path d="M95 34C104 30 110 24 112 16M98 52C108 52 120 46 126 36M150 60C142 62 136 60 130 54" stroke="${g.sombra}" stroke-width="3" fill="none" ${L}/>
<path d="M56 60C92 77 148 77 184 60V96H56Z" fill="${ORO.base}"/><path d="M56 60C92 77 148 77 184 60V65C148 82 92 82 56 65Z" fill="${ORO.luz}"/><path d="M146 72C162 69 174 65 184 60V96H146Z" fill="${ORO.media}"/><path d="M56 60C92 77 148 77 184 60" stroke="${ORO.linea}" stroke-width="3" fill="none"/></g>
<path d="${copa}" fill="none" stroke="${g.linea}" stroke-width="4.500" ${L}/>
<clipPath id="${u}a"><path d="${ala}"/></clipPath><path d="${ala}" fill="${g.base}"/>
<g clip-path="url(#${u}a)"><path d="M150 78C190 78 220 88 234 114L214 120C194 104 172 98 146 98Z" fill="${g.media}"/><path d="M16 106C34 90 62 84 80 86C60 92 40 98 26 110Z" fill="${g.luz}" opacity=".7"/><path d="M12 112C46 96 84 94 120 94C156 94 194 96 228 112V122H12Z" fill="${g.sombra}" opacity=".55"/><path d="M206 90C216 96 224 104 229 112" stroke="${CORAL}" stroke-width="5" fill="none" opacity=".6" ${L}/></g>
<path d="${ala}" fill="none" stroke="${g.linea}" stroke-width="4.500" ${L}/>
<path d="${estrella(117, 51, 15, -6)}" fill="${ORO.base}" stroke="${ORO.linea}" stroke-width="4" ${L}/><path d="M116 38L120 47L112 56L105 47L113 46Z" fill="${ORO.luz}"/>
${destello(90, 60, 4, ORO.luz)}${destello(146, 46, 4, JADE, 0.95)}<circle cx="134" cy="30" r="1.700" fill="${g.luz}"/><circle cx="104" cy="24" r="1.700" fill="${g.luz}"/>
<path d="M65 27V40" stroke="${ORO.linea}" stroke-width="4" ${L}/><path d="M65 27V40" stroke="${ORO.base}" stroke-width="1.800" ${L}/><path d="M69 39A11 11 0 1 0 75 57A9 9 0 0 1 69 39Z" fill="${JADE}" stroke="${tonos(JADE).linea}" stroke-width="3" ${L}/></g>`; },
};
export const ORDEN = ['brillo', 'peloAtras', 'cuello', 'ropa', 'dije', 'cara', 'ojos', 'peloFrente', 'lentes', 'gorro'];
export const COLORES = { piel: '#FFD3AE', pelo: '#7A4526', ojos: '#C9742C', gorro: '#7650B8', ropa: '#6A46AC', dije: '#63D4AA', lentes: '#4B3560', brillo: '#FF3DCB' };

let cuenta = 0;
// quitar: lista de capas que no se dibujan, p. ej. ['gorro', 'lentes']. colores: los que cambian.
// busto: solo la cabeza, para tamaños chicos.
export function magoSVG({ quitar = [], colores = {}, busto = false } = {}) {
  const u = `m${cuenta++}`; const c = { ...COLORES, ...colores };
  const con = Object.fromEntries(ORDEN.map((k) => [k, !quitar.includes(k)]));
  return `<svg viewBox="${!busto ? '0 0 240 280' : con.gorro ? '14 0 212 212' : '34 18 172 172'}" aria-hidden="true"><defs><clipPath id="${u}g"><path d="M0 96H240V280H0Z"/></clipPath></defs>${ORDEN.filter((k) => con[k]).map((k) => `<g data-capa="${k}">${CAPAS[k](c, u, con)}</g>`).join('')}</svg>`;
}
