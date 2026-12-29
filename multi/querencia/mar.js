// El mar de Querencia: la forma de la playa y el vaivén de las olas. Las mismas cuentas viven aquí (para el bote, el sonido y las pruebas) y en la tarjeta gráfica.
// `s` es la distancia a la orilla en calma: negativa en la arena, positiva mar adentro.
import { semilla } from './superficies.js';

export const NIVEL = -.75; // altura del mar en calma
export const OLA = { T: 8, largo: 5.2, s0: .4, sube: .3, alcance: 2.45 }; // segundos entre olas, separación, dónde rompe, parte del ciclo en que sube, hasta dónde llega
const ALTO = .44, ORILLA = 34; // la playa acaba donde acaba el mapa
const mezcla = (a, b, t) => a + (b - a) * t, paso = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, frac = v => v - Math.floor(v);

/* ---------- La playa ---------- */
export const costa = x => 7.7 + .75 * Math.sin(x * .33) + .6 * Math.cos(x * .13 + 1) + 3 * Math.exp(-(((x - 13.8) / 3.6) ** 2)); // la punta del faro sale al mar
const oblicua = x => Math.hypot(1, (costa(x + .1) - costa(x - .1)) / .2);
/** De (x, s) a la z del mundo: mar adentro las olas se van enderezando */
export const zDe = (x, s) => { const f = paso(0, 14, s); return mezcla(costa(x), 7.7, f * .8) + s * mezcla(oblicua(x), 1, f); };
export function sDe(x, z) { let a = -14, b = 160; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (zDe(x, m) < z) a = m; else b = m; } return (a + b) / 2; }
/** Altura de la arena: plana arriba, baja en curva hasta el agua y sigue por debajo */
export const lecho = s => s < 0 ? NIVEL * Math.pow(Math.max(0, (s + 3.2) / 3.2), 1.6) : NIVEL - 1.9 * (1 - Math.exp(-s * .2));
export const alturaPlaya = (x, z) => z <= 3.1 ? 0 : lecho(sDe(x, z));

/* ---------- Las olas ---------- */
export const fase = (x, t) => t / OLA.T + .15 * Math.sin(x * .19 + .6) + .08 * Math.sin(x * .47 + 2.1);
const fuerza = (n, x) => .6 + .34 * frac(n * .618034 + .2) + .13 * Math.sin(x * .37 + n * 2.4);
/** Dónde está el borde del agua: sube rápido, se detiene y regresa despacio */
export function borde(x, t) {
  const f = fase(x, t), n = Math.floor(f), p = f - n, tope = OLA.s0 - fuerza(n, x) * OLA.alcance;
  const q = p < OLA.sube ? 1 - (1 - p / OLA.sube) ** 2 : 1 - paso(0, 1, (p - OLA.sube) / (1 - OLA.sube));
  return { L: mezcla(OLA.s0, tope, q), p, n, tope };
}
function cresta(s, x, t) {
  const o = fase(x, t) + (s - OLA.s0) / OLA.largo, n = Math.floor(o + .25), d = (o - n) * OLA.largo;
  return ALTO * paso(14, 2.2, s) * paso(OLA.s0 - .9, 1.7, s) * fuerza(n, x) * Math.exp(-((d / (d < 0 ? .38 : 1.05)) ** 2));
}
export function alturaMar(x, s, t) {
  const { L, p } = borde(x, t), llega = paso(0, .08, p) * Math.max(0, 1 - p / OLA.sube), dd = Math.max(0, s - L);
  const calma = mezcla(Math.min(lecho(L), NIVEL), NIVEL, paso(0, 2.2, s - L)), fino = lecho(s) + .035 * Math.min(1, dd * 6) + .13 * llega * Math.exp(-(((dd - .3) / .34) ** 2));
  return Math.max(calma + cresta(s, x, t), fino);
}

/** Qué tan fuerte suena la ola frente a la vista: `rompe` al llegar y `resaca` cuando el agua regresa sobre la arena */
export function sonidoOla(x, z, t) {
  const { p, n } = borde(x, t), cerca = Math.max(0, Math.min(1, 1 - (6 - z) / 24)), v = mezcla(.22, 1, cerca * cerca) * Math.min(1, fuerza(n, x) + .15);
  return { rompe: v * (p < .5 ? Math.exp(-p / .17) : paso(.74, 1, p)), resaca: v * paso(.08, .38, p) * (1 - paso(.45, .95, p)) };
}

/* ---------- Lo mismo, para la tarjeta gráfica ---------- */
const n = v => Number(v).toFixed(4);
export const MAR_GLSL = /* glsl */`
  float lecho(float s) { return s < 0. ? ${n(NIVEL)} * pow(max(0., (s + 3.2) / 3.2), 1.6) : ${n(NIVEL)} - 1.9 * (1. - exp(-s * .2)); }
  float faseMar(float x, float t) { return t / ${n(OLA.T)} + .15 * sin(x * .19 + .6) + .08 * sin(x * .47 + 2.1); }
  float fuerzaMar(float n, float x) { return .6 + .34 * fract(n * .618034 + .2) + .13 * sin(x * .37 + n * 2.4); }
  float topeMar(float n, float x) { return ${n(OLA.s0)} - fuerzaMar(n, x) * ${n(OLA.alcance)}; }
  // x: borde del agua, y: momento del ciclo (0 a 1), z: número de ola, w: hasta dónde llega
  vec4 bordeMar(float f, float x) {
    float k = floor(f), p = f - k, m = topeMar(k, x);
    float w = 1. - p / ${n(OLA.sube)}, q = w > 0. ? 1. - w * w : 1. - smoothstep(0., 1., (p - ${n(OLA.sube)}) / ${n(1 - OLA.sube)});
    return vec4(mix(${n(OLA.s0)}, m, q), p, k, m);
  }
  float llegaMar(float p) { return smoothstep(0., .08, p) * max(0., 1. - p / ${n(OLA.sube)}); }
  // x: distancia a la cresta (negativa del lado de la playa), y: número de ola
  vec2 crestaMar(float s, float f) { float o = f + (s - ${n(OLA.s0)}) / ${n(OLA.largo)}, k = floor(o + .25); return vec2((o - k) * ${n(OLA.largo)}, k); }
`;
export const MAR_VERT = MAR_GLSL + /* glsl */`
  float alturaMar(vec2 q, float t) { // q = (x, s)
    float f = faseMar(q.x, t), s = q.y; vec4 b = bordeMar(f, q.x); vec2 c = crestaMar(s, f); float dd = max(0., s - b.x), a = c.x / (c.x < 0. ? .38 : 1.05);
    float ola = ${n(ALTO)} * (1. - smoothstep(2.2, 14., s)) * smoothstep(${n(OLA.s0 - .9)}, 1.7, s) * fuerzaMar(c.y, q.x) * exp(-a * a), e = (dd - .3) / .34;
    float rizo = (sin(q.x * .55 + t * .8) * .07 + cos(s * .47 + t * .62) * .06 + sin((q.x + s) * .9 + t * 1.2) * .03) * smoothstep(1., 9., s);
    if (abs(q.x) > ${n(ORILLA + .01)}) return ${n(NIVEL)} + rizo + ola;
    float calma = mix(min(lecho(b.x), ${n(NIVEL)}), ${n(NIVEL)}, smoothstep(0., 2.2, s - b.x));
    return max(calma + ola + rizo, lecho(s) + .035 * min(1., dd * 6.) + .13 * llegaMar(b.y) * exp(-e * e));
  }
`;

/** Viste el agua: altura y luz de las olas, transparencia en lo bajo y espuma */
export function vestirMar(s, U) {
  Object.assign(s.uniforms, U);
  s.vertexShader = 'uniform highp float uTime; attribute vec2 orilla; varying vec4 vMar; varying float vRoca;\n' + MAR_VERT + s.vertexShader
    .replace('#include <beginnormal_vertex>', `vec2 qM = vec2(position.x, orilla.x); float altoM = alturaMar(qM, uTime), eM = qM.y < 9. ? .12 : .6;
      vec3 objectNormal = normalize(vec3(altoM - alturaMar(qM + vec2(eM, 0.), uTime), eM, altoM - alturaMar(qM + vec2(0., eM), uTime)));`)
    .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, altoM, position.z); vMar = vec4(position.x, orilla.x, altoM, faseMar(position.x, uTime)); vRoca = orilla.y;');
  s.fragmentShader = 'uniform highp float uTime; uniform sampler2D uEspuma; uniform float uNoche; varying highp vec4 vMar; varying float vRoca;\n' + MAR_GLSL + s.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      float sM = vMar.y, xM = vMar.x; vec4 bM = bordeMar(vMar.w, xM); bool playa = abs(xM) < ${n(ORILLA)};
      vec3 e1 = texture2D(uEspuma, vec2(xM, sM - bM.x * .75) * .2).rgb; diffuseColor.a = mix(diffuseColor.a, 1., smoothstep(3., 5.5, sM)); // más allá ya no hay fondo dibujado
      float dM = sM - bM.x - (e1.b - .5) * .55; if (playa && dM < 0.) discard; if (!playa) dM = 9.;
      float espuma = 0., alta = 0., bajo = 0.;
      if (sM < 12.) { // mar adentro ya no hay nada de esto: se ahorra el cálculo
        float hondo = playa ? max(0., vMar.z - lecho(sM)) : 3., llega = llegaMar(bM.y), fz = 0.;
        vec2 cM = crestaMar(sM, vMar.w); fz = fuerzaMar(cM.y, xM); float qa = cM.x / (cM.x < 0. ? .45 : 1.);
        alta = (1. - smoothstep(2.2, 12., sM)) * smoothstep(.2, 1.4, sM) * exp(-qa * qa);
        // en lo bajo el agua se aclara y deja ver la arena; la luz pasa por la cresta
        bajo = exp(-hondo * 1.9); float lumM = dot(diffuseColor.rgb, vec3(.3, .59, .11));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, 1.42, 1.25) * lumM * 1.5, bajo * .75 + alta * .3);
        diffuseColor.a *= mix(1., .3, bajo);
        // espuma: ola que rompe, su cola y la que se levanta más adentro
        float hilo = alta * smoothstep(.5, .85, e1.r * .8 + fz * .25) * (1. - smoothstep(.08, .5, abs(cM.x - .05))) * .8;
        espuma = max(hilo, smoothstep(.42, .75, vRoca + (e1.r - .5) * .5 + .12 * sin(vMar.w * 6.2832)) * .85);
        if (playa && sM < 4.8) {
          float rompe = (1. - smoothstep(1.5, 3.4, sM + (e1.b - .5) * 1.6 + sin(xM * .8 + cM.y * 2.) * .5)) * smoothstep(-.2, .5, sM) * fz * step(-1., cM.x);
          float rodillo = smoothstep(-.34, -.12, cM.x + (e1.b - .5) * .3) * (1. - smoothstep(.1, .55, cM.x + (e1.r - .5) * .6)) * 1.3;
          float cola = step(0., cM.x) * exp(-cM.x * .75) * smoothstep(.42, .75, e1.r * .85 + e1.g * .25);
          // el filo del agua y el encaje que queda atrás
          float ancho = mix(.17, .6, llega), filo = 1. - smoothstep(ancho * .45, ancho, dM + (.5 - e1.r) * ancho * .9);
          float corte = mix(.3, .98, sqrt(bM.y) * .5 + bM.y * .5), encaje = smoothstep(corte, corte + .22, e1.r * .8 + e1.g * .3) * (1. - smoothstep(.8, 3.4, dM)) * (1. - bM.y * .55) * smoothstep(0., .14, bM.y);
          espuma = max(espuma, max(max(filo, encaje * .85), rompe * max(rodillo, cola)));
        }
        espuma = min(espuma, 1.);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .97, 1.) * (.9 + e1.g * .16), espuma); diffuseColor.a = mix(diffuseColor.a, .97, espuma);`)
    // de noche, la luna deja ver el agua y prende un poco la espuma
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNoche * (diffuseColor.rgb * (.1 + alta * .12) + espuma * vec3(.05, .085, .16));');
}
/** Viste la arena: se oscurece y brilla donde pasó el agua, y guarda un rastro de espuma */
export function vestirArena(s, U) {
  Object.assign(s.uniforms, U);
  s.vertexShader = 'uniform highp float uTime; attribute float aS; varying vec4 vMar;\n' + MAR_GLSL + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMar = vec4(position.x, aS, position.y, faseMar(position.x, uTime));');
  s.fragmentShader = 'uniform highp float uTime; uniform sampler2D uEspuma; uniform vec3 uAire; varying highp vec4 vMar;\n' + MAR_GLSL + `
    float huella(float s, float tope, float edad) { return smoothstep(-.06, .14, s - tope) * pow(max(0., 1. - edad / 2.7), 1.3) * step(0., edad); }
  ` + s.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      float sM = vMar.y, xM = vMar.x, moja = 0.;
      if (sM > -3.6) {
        vec4 bM = bordeMar(vMar.w, xM); vec3 e1 = texture2D(uEspuma, vec2(xM, sM) * .2).rgb; float s2 = sM - (e1.b - .5) * .55, edad = bM.y - ${n(OLA.sube)};
        float cubre = smoothstep(-.05, .05, s2 - bM.x), t0 = bM.w, t1 = topeMar(bM.z - 1., xM), t2 = topeMar(bM.z - 2., xM);
        moja = max(max(huella(s2, t0, edad), huella(s2, t1, edad + 1.)), huella(s2, t2, edad + 2.));
        float humeda = max(max(moja, cubre), smoothstep(-1.2, .2, sM) * .7);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.36, .32, .32), max(moja, humeda * .72));
        // al retirarse, la ola deja una línea de espuma que se va deshaciendo
        float linea = edad > 0. ? (1. - smoothstep(.03, .12 + e1.g * .1, abs(s2 - t0 - .04))) * smoothstep(edad * 1.15, edad * 1.15 + .3, e1.r * .7 + e1.g * .5) * (1. - cubre) : 0.;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .97, 1.), linea * .85);
        // luz que baila en el fondo
        vec2 qa = vec2(xM, sM); float red = texture2D(uEspuma, qa * .16 + uTime * vec2(.012, .009)).r * texture2D(uEspuma, qa.yx * .13 - uTime * vec2(.01, .013)).r;
        diffuseColor.rgb *= 1. + cubre * smoothstep(0., 1.2, sM) * red * 1.6; moja *= (1. - cubre) * (.35 + exp(-max(0., bM.x - s2) * 1.8));
      }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uAire * moja * .09;');
}

/* ---------- Textura de espuma: encaje, burbujas y manchas suaves ---------- */
export const LADO_E = 256;
export function pintarEspuma() {
  const R = LADO_E, az = semilla(613), D = new Uint8Array(R * R * 4);
  const celdas = c => { const g = Array.from({ length: c * c }, () => [az(), az()]); return (u, v) => { u *= c; v *= c; const i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const q = g[((j + y + c) % c) * c + (i + x + c) % c], d = Math.hypot(i + x + q[0] - u, j + y + q[1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }; };
  const suave = c => { const g = Array.from({ length: c * c }, () => az()); return (u, v) => { u = ((u % 1) + 1) % 1 * c; v = ((v % 1) + 1) % 1 * c; const i = Math.floor(u), j = Math.floor(v), f = paso(0, 1, u - i), h = paso(0, 1, v - j), q = (x, y) => g[(y % c) * c + x % c]; return mezcla(mezcla(q(i, j), q(i + 1, j), f), mezcla(q(i, j + 1), q(i + 1, j + 1), f), h); }; };
  const c1 = celdas(6), c2 = celdas(13), c3 = celdas(30), m1 = suave(4), m2 = suave(9), m3 = suave(18), w = v => ((v % 1) + 1) % 1, oct = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0, o = 0; y < R; y++) for (let x = 0; x < R; x++, o += 4) {
    const u = x / R, v = y / R, du = (m2(u, v) - .5) * .09, dv = (m2(u + .37, v + .61) - .5) * .09, a = w(u + du), b = w(v + dv);
    D[o] = oct(Math.max(1 - c1(a, b) * 2.6, .82 - c2(a, b) * 2.1) * .9 + m3(u, v) * .1); D[o + 1] = oct(1 - c3(a, b) * 1.8); D[o + 2] = oct(m1(u, v) * .55 + m2(u, v) * .3 + m3(u, v) * .15); D[o + 3] = 255;
  }
  return D;
}

/* ---------- Mallas: los mismos cortes para la arena y el agua, así nunca se cruzan ---------- */
const serie = (a, b, d) => Array.from({ length: Math.round((b - a) / d) }, (_, k) => a + k * d);
const COL = serie(-ORILLA, ORILLA + .01, .5).concat(ORILLA), CERCA = serie(-3.5, 3, .25), LEJOS = serie(3, 8.2, .4);
export function mallaMar(rocas) {
  const X = [-80, -64, -50, -42, -37, -34.5, ...COL, 34.5, 37, 42, 50, 64, 80], S = [...CERCA, ...LEJOS, ...serie(8.2, 24, 1.2), 24, 28, 34, 44, 60, 84, 120], P = [], O = [], I = [];
  for (const s of S) for (const x of X) { const z = zDe(x, s); let r = 0; if (s < 8) for (const [rx, rz, rr] of rocas) r = Math.max(r, 1 - Math.max(0, Math.hypot(x - rx, z - rz) - rr * .7) / .75); P.push(x, 0, z); O.push(s, r); }
  const c = X.length; for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < c - 1; i++) { const a = j * c + i; I.push(a, a + c, a + 1, a + 1, a + c, a + c + 1); }
  for (const l of [-1, 1]) { // el mar a los lados del mapa llega hasta el fondo
    const q = X.map((x, i) => [x, i]).filter(([x]) => x * l >= ORILLA), a = P.length / 3; for (const [x] of q) { P.push(x, 0, -50); O.push(-20, 0); }
    for (let k = 0; k < q.length - 1; k++) { const p0 = q[k][1], p1 = q[k + 1][1]; I.push(a + k, p0, a + k + 1, a + k + 1, p0, p1); }
  }
  return { P, O, I };
}
export function mallaPlaya(color) {
  const S = [...CERCA.slice(1), 3, 3.8, 4.8, 6], F = 3, P = [], N = [], C = [], T = [], A = [], I = [], pon = (x, y, z, s, nn) => { P.push(x, y, z); N.push(...nn); C.push(...color(x, z, s)); T.push(x * .28, -z * .28 - y * .2, 3); A.push(s); };
  const filas = [...Array.from({ length: F }, (_, k) => x => [mezcla(3, zDe(x, S[0]), k / F), -9]), ...S.map(s => x => [zDe(x, s), s])], c = COL.length;
  for (const f of filas) for (const x of COL) { const [z, s] = f(x), d = (lecho(s + .05) - lecho(s - .05)) / .1, l = Math.hypot(1, d); pon(x, s < -3.2 ? 0 : lecho(s), z, s, [0, 1 / l, -d / l]); }
  for (let j = 0; j < filas.length - 1; j++) for (let i = 0; i < c - 1; i++) { const a = j * c + i; I.push(a, a + c, a + 1, a + 1, a + c, a + c + 1); }
  for (const l of [-1, 1]) { const x = l * ORILLA, a = P.length / 3; for (const f of filas) { const [z, s] = f(x); pon(x, s < -3.2 ? 0 : lecho(s), z, -9, [l, 0, 0]); pon(x, -4, z, -9, [l, 0, 0]); } for (let j = 0; j < filas.length - 1; j++) { const k = a + j * 2; if (l > 0) I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } // canto en el fin del mapa
  return { P, N, C, T, A, I };
}
