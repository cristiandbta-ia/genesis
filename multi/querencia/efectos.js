// Las 12 técnicas de luz y detalle. Cada una se prende y se apaga sola; con todas apagadas el juego se dibuja exactamente como antes.
// Nueve viven en el mismo dibujo de la escena. Tres (oclusión completa, luz volumétrica y desenfoque) piden dibujar primero a una imagen aparte.
import { THREE, renderer, scene, cam, view, sun, hemi, matV, matArena, waterMat, WORLD, cars, day, uTime, lerp, halos, beam } from './mundo.js';
import { pintarCapas, CAPAS, LADO, semilla } from './superficies.js';
const azar = semilla(7), rnd = (a, b) => b === undefined ? azar() * a : a + azar() * (b - a);

export const TECNICAS = [
  ['ruido', 'Textura procedural', 'Pinceladas de pasto, vetas, piedra y teja'],
  ['relieve', 'Relieve', 'La luz marca cada pincelada y cada tabla'],
  ['brillo', 'Rugosidad', 'La teja y la madera brillan; la tierra no'],
  ['ao', 'Oclusión ambiental', 'Sombra suave donde las cosas tocan el suelo'],
  ['cielo', 'Cielo HDRI', 'El cielo de cada hora ilumina la granja'],
  ['sombras', 'Sombras suaves', 'Nítidas cerca del objeto y difusas lejos'],
  ['reflejo', 'Reflejo en el mar', 'El muelle, el faro y el barco en el agua'],
  ['hojas', 'Luz en las hojas', 'El sol atraviesa árboles y cultivos'],
  ['particulas', 'Partículas', 'Polen, hojas, luciérnagas y polvo'],
  ['rayos', 'Luz volumétrica', 'Rayos de sol entre los árboles'],
  ['movimiento', 'Desenfoque de movimiento', 'Al mover la vista'],
  ['color', 'Etalonaje', 'Un tono de color para cada hora'],
];
const IDS = TECNICAS.map(t => t[0]);
export const MOVIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
// Apagadas de inicio en todos los equipos: comparadas en teléfono, la granja se ve mejor sin ellas. Siguen en el panel.
export const APAGADAS = ['rayos', 'brillo'];
// En teléfono, el desenfoque también empieza apagado (pide una imagen aparte) y la oclusión va reducida
const PESADAS = ['movimiento'];
export const deFabrica = () => Object.fromEntries(IDS.map(id => [id, !APAGADAS.includes(id) && !(MOVIL && PESADAS.includes(id))]));
// `on`: lo que elige el jugador. `auto`: lo que el juego apagó solo porque el equipo iba lento
export const arte = { on: deFabrica(), antes: false, auto: new Set(), aoCompleta: !MOVIL };
const activa = id => !arte.antes && arte.on[id] && !arte.auto.has(id);
const segundaImagen = () => activa('rayos') || activa('movimiento') || (activa('ao') && arte.aoCompleta);
// Si va lento, primero se apaga lo que más pesa y menos se extraña. Devuelve false cuando ya no queda qué apagar
export function aligerar() {
  if (arte.antes) return false; const id = ['movimiento', 'rayos'].find(activa); if (id) { arte.auto.add(id); cambiar(); return true; }
  if (activa('ao') && arte.aoCompleta) { arte.aoCompleta = false; cambiar(); return true; }
  if (activa('reflejo')) { arte.auto.add('reflejo'); cambiar(); return true; } return false;
}

// Colores más brillantes que el blanco donde el equipo lo permite; si no, imágenes normales
const TIPO_HDR = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
/* ---------- Datos que comparten los materiales ---------- */
const blanco = () => new THREE.Color(1, 1, 1);
const U = {
  uSup: { value: null }, uCielo: { value: null }, uSolV: { value: new THREE.Vector3(0, 1, 0) }, uContacto: { value: null }, uContactoF: { value: 1 },
  uReflejo: { value: null }, uReflejoM: { value: new THREE.Matrix4() }, uTime,
  uSomb: { value: blanco() }, uLuz: { value: blanco() }, uSat: { value: 1 }, uCon: { value: 0 },
};
const AREA = { x: 0, z: -4, lado: 44 }; // cuadro del suelo que cubre la oclusión de contacto
const COMUN = /* glsl */`
  uniform vec3 uSomb, uLuz; uniform float uSat, uCon;
  vec3 etalonar(vec3 c) {
    c = clamp(c, 0., 1.); float l = dot(c, vec3(.299, .587, .114));
    c = mix(vec3(l), c, uSat); c = mix(c, c * c * (3. - 2. * c), uCon);
    return clamp(c * mix(uSomb, uLuz, smoothstep(.12, .8, l)), 0., 1.);
  }
  vec2 dirCielo(vec3 d) { return vec2(atan(d.z, d.x) * .15915494 + .5, acos(clamp(d.y, -1., 1.)) * .31830989); }
  float ggx(float a, float NH, float NL, float NV) { float a2 = a * a, d = NH * NH * (a2 - 1.) + 1., k = a * .5; return a2 / (3.14159 * d * d) * .25 / ((NL * (1. - k) + k) * (NV * (1. - k) + k)); }
`;
// Sombra con penumbra: busca qué tan lejos está lo que tapa el sol y abre el borde según esa distancia
const TAPS = MOVIL ? [6, 9] : [9, 16];
const SOMBRA = /* glsl */`
  float azarFijo(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  vec2 disco(int i, int n, float g) { float r = sqrt((float(i) + .5) / float(n)), a = float(i) * 2.39996323 + g; return vec2(cos(a), sin(a)) * r; }
  float sombraSuave(sampler2D m, vec2 tam, float bias, vec4 sc) {
    vec3 c = sc.xyz / sc.w; vec3 dx = dFdx(c), dy = dFdy(c);
    float det = dx.x * dy.y - dx.y * dy.x; vec2 pen = abs(det) < 1e-12 ? vec2(0.) : vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det; pen = clamp(pen, -3., 3.);
    c.z += bias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
    float g = azarFijo(gl_FragCoord.xy) * 6.2831853, rb = .013, suma = 0., n = 0.;
    for (int i = 0; i < ${TAPS[0]}; i++) { vec2 o = disco(i, ${TAPS[0]}, .7) * rb; float d = unpackRGBAToDepth(texture2D(m, c.xy + o)); if (d < c.z + dot(o, pen) - .0006) { suma += d; n += 1.; } }
    if (n < .5) return 1.;
    float r = clamp((c.z - suma / n) * .085, 1.2 / tam.x, .011), s = 0.;
    for (int i = 0; i < ${TAPS[1]}; i++) { vec2 o = disco(i, ${TAPS[1]}, g) * r; s += step(c.z + dot(o, pen) - .0004, unpackRGBAToDepth(texture2D(m, c.xy + o))); }
    return s / ${TAPS[1]}.;
  }
`;
const VERT = s => s.replace('#include <common>', '#include <common>\nattribute vec3 sup; varying vec3 vSup; varying vec3 vMundo;')
  .replace('#include <project_vertex>', '#include <project_vertex>\n vSup = sup; vMundo = (modelMatrix * vec4(transformed, 1.)).xyz;');
const sombras = f => f.replace('#include <shadowmap_pars_fragment>', THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(', SOMBRA + '\n float getShadow(').replace('float shadow = 1.0;', '#if defined(T_SOMBRAS)\n return sombraSuave(shadowMap, shadowMapSize, shadowBias, shadowCoord);\n #endif\n float shadow = 1.0;'));

function vestirMundo(s) {
  s.vertexShader = VERT(s.vertexShader);
  s.fragmentShader = sombras(s.fragmentShader)
    .replace('#include <common>', `#include <common>
      uniform highp sampler2DArray uSup; uniform sampler2D uCielo, uContacto; uniform float uContactoF; varying vec3 vSup; varying vec3 vMundo;` + COMUN + `
      mat3 marcoT(vec3 p, vec3 N, vec2 uv) { vec3 a = dFdx(p), b = dFdy(p); vec2 s = dFdx(uv), t = dFdy(uv); vec3 bp = cross(b, N), ap = cross(N, a), T = bp * s.x + ap * t.x, B = bp * s.y + ap * t.y; float d = max(dot(T, T), dot(B, B)), k = d == 0. ? 0. : inversesqrt(d); return mat3(T * k, B * k, N); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 S = texture(uSup, vSup); int capa = int(vSup.z + .5);
      #ifdef T_RUIDO
        float tono = S.b * 2. - 1.;
        if (capa >= 1 && capa <= 3 || capa == 9) { tono = tono * .8 + (texture(uSup, vec3(vSup.xy * .137 + .31, vSup.z), -1.).b * 2. - 1.) * .75; }
        if (capa == 1) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.255, .52, .055), .55); // las casillas se funden en un solo pasto
        diffuseColor.rgb *= (1. + tono * .85) * mix(vec3(.93, .97, 1.1), vec3(1.05, 1.02, .9), clamp(tono * 1.6 + .5, 0., 1.));
      #endif`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 nCara = normal;
      #ifdef T_RELIEVE
        normal = normalize(marcoT(-vViewPosition, normal, vSup.xy) * vec3((S.rg * 2. - 1.) * (capa == 1 ? .42 : capa == 6 ? .7 : 1.1), 1.));
      #endif`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      vec3 brilla = vec3(0.);
      vec3 arribaV = viewMatrix[1].xyz; float deLado = 1. - abs(dot(nCara, arribaV));
      #ifdef T_AO
        float oc = mix(1., mix(.55, 1., smoothstep(0., .75, vMundo.y)), deLado * step(-.05, vMundo.y));
        vec2 cq = (vMundo.xz - vec2(${AREA.x}., ${AREA.z}.)) / ${AREA.lado}. + .5;
        if (vMundo.y < .16 && deLado < .5 && cq.x > 0. && cq.x < 1. && cq.y > 0. && cq.y < 1.) oc *= 1. - texture2D(uContacto, cq).r * uContactoF;
        reflectedLight.indirectDiffuse *= oc; reflectedLight.directDiffuse *= mix(1., oc, .6);
      #endif
      #if NUM_DIR_LIGHTS > 0
      vec3 Ls = directLight.direction, Vv = geometryViewDir; float NV = max(dot(normal, Vv), .05);
      #ifdef T_HOJAS
        if (capa == 6) { float detras = clamp(.45 - dot(normal, Ls) * .75, 0., 1.), contra = pow(clamp(dot(Vv, -normalize(Ls + normal * .4)), 0., 1.), 3.);
          float llega = mix(.45, 1., dot(directLight.color, vec3(1.)) / max(dot(directionalLights[0].color, vec3(1.)), 1e-4));
          reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb * vec3(1.25, 1.15, .45)) * (detras * .55 + contra * 1.4) * llega; }
      #endif
      #ifdef T_BRILLO
        float ru = clamp(S.a, .08, 1.), NL = max(dot(normal, Ls), 0.); vec3 Hh = normalize(Ls + Vv);
        brilla += directLight.color * NL * ggx(ru * ru, max(dot(normal, Hh), 0.), NL, NV) * (.05 + .95 * pow(1. - max(dot(Vv, Hh), 0.), 5.)) * 1.6;
        #if defined(T_CIELO) && !defined(EN_TELEFONO)
          vec3 Rr = inverseTransformDirection(reflect(-Vv, normal), viewMatrix);
          brilla += textureLod(uCielo, dirCielo(Rr), ru * 6.).rgb * (.03 + .3 * pow(1. - NV, 4.)) * (1. - ru) * 1.5;
        #endif
      #endif
      #endif`)
    .replace('+ totalEmissiveRadiance;', '+ totalEmissiveRadiance + brilla;')
    .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
      #if defined(T_COLOR) && defined(TONE_MAPPING)
        gl_FragColor.rgb = etalonar(gl_FragColor.rgb);
      #endif`);
}
function vestirAgua(s) {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\n vMundo = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = sombras(s.fragmentShader)
    .replace('#include <common>', `#include <common>
      uniform highp sampler2DArray uSup; uniform sampler2D uCielo, uReflejo; uniform mat4 uReflejoM; varying vec3 vMundo;` + COMUN)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 w1 = texture(uSup, vec3(vMundo.xz * .085 + vec2(uTime * .011, uTime * .007), 10.)), w2 = texture(uSup, vec3(vMundo.zx * .19 - vec2(uTime * .016, -uTime * .009), 10.));
      vec2 onda = (w1.rg + w2.rg) - 1.;
      #ifdef T_RUIDO
        diffuseColor.rgb *= 1. + ((w1.b * 2. - 1.) + .5 + (w2.b * 2. - 1.) * .5) * .16;
      #endif`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 nW = normalize(mix(inverseTransformDirection(normal, viewMatrix), vec3(0., 1., 0.), .25));
      #ifdef T_RELIEVE
        nW = normalize(nW + vec3(onda.x, 0., onda.y) * .5);
      #endif
      normal = normalize((viewMatrix * vec4(nW, 0.)).xyz);`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      // el mar guarda su color: la luz lo aclara u oscurece, pero lo tiñe a medias
      vec3 lz = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(.01)); lz = mix(lz, vec3(dot(lz, vec3(.3, .5, .2))), .6); reflectedLight.directDiffuse = vec3(0.); reflectedLight.indirectDiffuse = lz * diffuseColor.rgb;
      vec3 brilla = vec3(0.); float tapa = 0.; vec3 Vw = inverseTransformDirection(geometryViewDir, viewMatrix), Rw = reflect(-Vw, nW); Rw.y = abs(Rw.y);
      float fres = pow(1. - max(dot(Vw, nW), 0.), 3.);
      #ifdef T_CIELO
        tapa = mix(.03, .5, fres) + smoothstep(.52, .8, w1.b * .6 + w2.b * .4) * .22; brilla = textureLod(uCielo, dirCielo(Rw), 1.2).rgb * mix(vec3(1.), diffuseColor.rgb * 2.2, .5);
      #endif
      #ifdef T_REFLEJO
        vec4 rq = uReflejoM * vec4(vMundo.x, -.75, vMundo.z, 1.); vec4 rf = texture2D(uReflejo, rq.xy / rq.w + onda * vec2(.02, .035)); float ra = rf.a * .62;
        #ifndef T_CIELO
          tapa = 0.;
        #endif
        brilla = mix(brilla, rf.rgb / max(rf.a, .01), rf.a); tapa = mix(tapa, .62, rf.a);
      #endif
      tapa *= (1. - espuma) * (1. - bajo * .6); reflectedLight.directDiffuse *= 1. - tapa; reflectedLight.indirectDiffuse *= 1. - tapa; brilla *= tapa;
      #if defined(T_BRILLO) && NUM_DIR_LIGHTS > 0
        vec3 Hh = normalize(directLight.direction + geometryViewDir); float NL = max(dot(normal, directLight.direction), 0.);
        brilla += directLight.color * min(NL * ggx(.045, max(dot(normal, Hh), 0.), NL, .6) * .12, 1.6);
      #endif`)
    .replace('+ totalEmissiveRadiance;', '+ totalEmissiveRadiance + brilla;')
    .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
      #if defined(T_COLOR) && defined(TONE_MAPPING)
        gl_FragColor.rgb = etalonar(gl_FragColor.rgb);
      #endif`);
}
const VESTIDOS = [[matV, vestirMundo, ['ruido', 'relieve', 'brillo', 'ao', 'cielo', 'sombras', 'hojas', 'color']], [matArena, vestirMundo, ['ruido', 'relieve', 'ao', 'cielo', 'sombras', 'color']], [waterMat, vestirAgua, ['ruido', 'relieve', 'brillo', 'cielo', 'sombras', 'reflejo', 'color']]];
for (const [mat, vestir, usa] of VESTIDOS) {
  const original = mat.onBeforeCompile, clave = () => usa.filter(activa).map(id => 'T_' + id.toUpperCase());
  mat.customProgramCacheKey = () => mat.uuid + clave().join();
  mat.onBeforeCompile = (s, r) => {
    original.call(mat, s, r); Object.assign(s.uniforms, U); // siempre los mismos datos: three reusa programas ya hechos con los datos del último
    const d = clave(); if (!d.length) return; vestir(s); s.fragmentShader = (MOVIL ? '#define EN_TELEFONO\n' : '') + d.map(x => `#define ${x}\n`).join('') + s.fragmentShader;
  };
}

/* ---------- Texturas pintadas ---------- */
function texturas() {
  if (U.uSup.value) return;
  const t = new THREE.DataArrayTexture(pintarCapas(), LADO, LADO, CAPAS.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = MOVIL ? 1 : 4; t.needsUpdate = true;
  U.uSup.value = t; t.onUpdate = () => { t.source.data.data = null; t.onUpdate = null; }; // ya vive en la tarjeta gráfica
}

/* ---------- Pantallas completas (cielo, contacto y acabado) ---------- */
const tri = new THREE.Mesh(new THREE.BufferGeometry(), null), escT = new THREE.Scene(), camT = new THREE.Camera();
tri.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.frustumCulled = false; escT.add(tri);
const V2 = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const pase = (frag, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: V2, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra });
function pasar(mat, destino) { tri.material = mat; renderer.setRenderTarget(destino); renderer.render(escT, camT); }

/* ---------- Cielo HDRI, hecho por código con los colores de cada hora ---------- */
const solDir = new THREE.Vector3(), CI = { uArriba: { value: blanco() }, uAbajo: { value: blanco() }, uSuelo: { value: blanco() }, uSol: { value: solDir }, uSolC: { value: blanco() }, uT: { value: 0 }, uNoche: { value: 0 } };
let rtCielo = null, matCielo = null, tCielo = -9;
const sonda = new THREE.LightProbe(); sonda.visible = false; scene.add(sonda);
function cieloListo() {
  if (rtCielo) return;
  rtCielo = new THREE.WebGLRenderTarget(256, 128, { type: TIPO_HDR, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  matCielo = pase(/* glsl */`
    uniform vec3 uArriba, uAbajo, uSuelo, uSol, uSolC; uniform float uT, uNoche;
    float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vr(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p) { return vr(p) * .5 + vr(p * 2.1 + 3.) * .28 + vr(p * 4.3 + 7.) * .15 + vr(p * 8.7) * .07; }
    void main() {
      float a = (vUv.x - .5) * 6.2831853, b = vUv.y * 3.14159265; vec3 d = vec3(cos(a) * sin(b), cos(b), sin(a) * sin(b));
      vec3 c = mix(uAbajo, uArriba, pow(clamp(d.y, 0., 1.), .55)); float s = max(dot(d, uSol), 0.);
      float n = smoothstep(.46, .7, fb(d.xz / (max(d.y, 0.) + .3) * 1.7 + uT * vec2(.02, .012))) * smoothstep(.02, .3, d.y);
      c = mix(c, mix(vec3(dot(uAbajo, vec3(.33))) * 1.1, vec3(1.25), 1. - uNoche) * mix(vec3(1.), uSolC * .45 + .4, .5), n * .75);
      c += uSolC * (pow(s, 10.) * .22 + pow(s, 90.) * 1.4 + smoothstep(.997, .9992, s) * 40.);
      if (uNoche > .3) c += step(.9965, h2(floor(vUv * vec2(256., 128.)))) * uNoche * 1.5 * step(0., d.y);
      gl_FragColor = vec4(mix(uSuelo, c, smoothstep(-.05, .03, d.y)), 1.);
    }`, CI);
  U.uCielo.value = rtCielo.texture;
}
// La luz de ambiente sale del mismo cielo: se resume en 9 colores (armónicos) que cuestan casi nada por punto
const DIRS = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { const b = (j + .5) / 8 * Math.PI, a = (i + .5) / 16 * 2 * Math.PI; DIRS.push([Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b), Math.sin(b) * (Math.PI / 8) * (Math.PI / 8)]); }
const base9 = [0, 0, 0, 0, 0, 0, 0, 0, 0], col = new THREE.Color(), arr = new THREE.Color(), aba = new THREE.Color(), sue = new THREE.Color(), dirV = new THREE.Vector3(), eU = new THREE.Vector3(), eD = new THREE.Vector3(), LUM = [.2126, .7152, .0722];
const lumC = c => c.r * LUM[0] + c.g * LUM[1] + c.b * LUM[2], lumV = v => v.x * LUM[0] + v.y * LUM[1] + v.z * LUM[2], UNO = new THREE.Color(1, 1, 1);
let tLuz = -9, nivel = 1;
function luzDelCielo(t) {
  solDir.copy(sun.position).normalize(); const solI = sun.intensity;
  CI.uArriba.value.copy(day.arriba); CI.uAbajo.value.copy(day.abajo); CI.uSolC.value.copy(sun.color).multiplyScalar(Math.min(1, solI / 2)); CI.uSuelo.value.copy(hemi.groundColor).multiplyScalar(.6); CI.uT.value = t; CI.uNoche.value = day.night;
  if (t - tCielo > .4 || t < tCielo) { tCielo = t; cieloListo(); pasar(matCielo, rtCielo); renderer.setRenderTarget(null); }
  if (Math.abs(t - tLuz) < .1) { sonda.intensity = hemi.intensity * nivel; hemi.intensity = 0; return; } tLuz = t;
  arr.copy(day.arriba).lerp(UNO, .55 * (1 - day.night)); aba.copy(day.abajo).lerp(UNO, .55 * (1 - day.night)); sue.copy(hemi.groundColor);
  const sh = sonda.sh.coefficients; for (const c of sh) c.set(0, 0, 0);
  for (const [x, y, z, w] of DIRS) {
    if (y > 0) { col.copy(aba).lerp(arr, Math.pow(y, .55)); const s = Math.max(0, x * solDir.x + y * solDir.y + z * solDir.z); const g = Math.pow(s, 6) * .5 * Math.min(1, solI / 2); col.r += sun.color.r * g; col.g += sun.color.g * g; col.b += sun.color.b * g; } else col.copy(sue);
    THREE.SphericalHarmonics3.getBasisAt(dirV.set(x, y, z), base9); for (let k = 0; k < 9; k++) { sh[k].x += col.r * base9[k] * w; sh[k].y += col.g * base9[k] * w; sh[k].z += col.b * base9[k] * w; }
  }
  sonda.sh.getIrradianceAt(dirV.set(0, 1, 0), eU); sonda.sh.getIrradianceAt(dirV.set(0, -1, 0), eD);
  // mismo nivel de luz que tenía la granja, repartido como lo reparte el cielo
  nivel = (lumC(hemi.color) + lumC(hemi.groundColor)) / Math.max(.01, lumV(eU) + lumV(eD)); sonda.intensity = hemi.intensity * nivel; hemi.intensity = 0;
}

/* ---------- Oclusión de contacto: el suelo se mira desde abajo y guarda qué tan cerca está cada cosa ---------- */
let rtC = null, rtC2 = null, matC = null, matB = null, contactoSucio = true; const camC = new THREE.OrthographicCamera(-AREA.lado / 2, AREA.lado / 2, AREA.lado / 2, -AREA.lado / 2, .1, 30);
camC.position.set(AREA.x, -2, AREA.z); camC.up.set(0, 0, 1); camC.lookAt(AREA.x, 10, AREA.z); camC.layers.set(2);
export const contactoCambio = () => { contactoSucio = true; };
function contacto() {
  if (!activa('ao') || !contactoSucio) return; contactoSucio = false;
  if (!rtC) {
    const o = { depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; rtC = new THREE.WebGLRenderTarget(512, 512, o); rtC2 = new THREE.WebGLRenderTarget(512, 512, { ...o, depthBuffer: false });
    matC = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main() { vec4 w = modelMatrix * vec4(position, 1.); y = w.y; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying float y; void main() { gl_FragColor = vec4(vec3(exp(-max(y - .05, 0.) * 1.7)), 1.); }' });
    matB = pase('uniform sampler2D m; uniform vec2 d; void main() { float s = 0., n = 0.; for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 16.); s += texture2D(m, vUv + d * float(i)).r * w; n += w; } gl_FragColor = vec4(vec3(s / n), 1.); }', { m: { value: null }, d: { value: new THREE.Vector2() } });
  }
  const fondo = renderer.getClearAlpha(); renderer.setClearColor(0, 1); scene.overrideMaterial = matC; renderer.setRenderTarget(rtC); renderer.render(scene, camC); scene.overrideMaterial = null; renderer.setClearColor(0, fondo);
  for (const [a, b, x, y] of [[rtC, rtC2, 1, 0], [rtC2, rtC, 0, 1]]) { matB.uniforms.m.value = a.texture; matB.uniforms.d.value.set(x / 512, y / 512); pasar(matB, b); }
  renderer.setRenderTarget(null); U.uContacto.value = rtC.texture;
}

/* ---------- Reflejo en el mar: la escena vista desde debajo del agua ---------- */
const AGUA = -.75, camR = new THREE.OrthographicCamera(); camR.layers.set(1); for (const l of [sun, hemi, sonda]) l.layers.enable(1);
let rtR = null, cuadroR = 0; const BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), obj = new THREE.Vector3(), tam = new THREE.Vector2();
const matR = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
matR.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `vec4 enM = modelMatrix * vec4(transformed, 1.); enM.y = max(enM.y, ${AGUA}); vec4 mvPosition = viewMatrix * enM; gl_Position = projectionMatrix * mvPosition;`); };
function reflejo() {
  if (!activa('reflejo') || cuadroR++ % (MOVIL ? 3 : 2)) return;
  renderer.getDrawingBufferSize(tam); const k = MOVIL ? .35 : .5, w = Math.max(64, Math.round(tam.x * k)), h = Math.max(64, Math.round(tam.y * k));
  if (!rtR) { rtR = new THREE.WebGLRenderTarget(w, h, { type: TIPO_HDR }); U.uReflejo.value = rtR.texture; } else if (rtR.width !== w || rtR.height !== h) rtR.setSize(w, h);
  camR.left = cam.left; camR.right = cam.right; camR.top = cam.top; camR.bottom = cam.bottom; camR.near = cam.near; camR.far = cam.far; camR.zoom = cam.zoom; camR.updateProjectionMatrix();
  cam.getWorldDirection(obj); camR.position.set(cam.position.x, 2 * AGUA - cam.position.y, cam.position.z); camR.up.set(0, -1, 0); obj.y *= -1; camR.lookAt(obj.add(camR.position)); camR.updateMatrixWorld();
  U.uReflejoM.value.copy(BIAS).multiply(camR.projectionMatrix).multiply(camR.matrixWorldInverse);
  scene.overrideMaterial = matR; renderer.setRenderTarget(rtR); renderer.clear(); renderer.render(scene, camR); scene.overrideMaterial = null; renderer.setRenderTarget(null);
}

/* ---------- Partículas ---------- */
const NP = MOVIL ? 90 : 150, LUCIERNAGAS = MOVIL ? 12 : 18, ND = 40, cajaP = [30, 5, 30];
const pU = { uTime, uCentro: { value: new THREE.Vector3() }, uNoche: { value: 0 }, uPx: { value: 1 }, uLuzP: { value: blanco() } };
const motas = (() => {
  const g = new THREE.BufferGeometry(), p = [], s = []; for (let i = 0; i < NP; i++) { p.push(rnd(cajaP[0]), rnd(.2, cajaP[1]), rnd(cajaP[2])); s.push(azar(), azar(), i % 5 === 0 ? 1 : i % 5 === 1 && i < LUCIERNAGAS * 5 ? 2 : 0); } // 1 = hoja, 2 = de noche es luciérnaga
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(s, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pU, vertexShader: /* glsl */`
    attribute vec3 dato; uniform float uTime, uNoche, uPx; uniform vec3 uCentro; varying vec4 vC; varying float vHoja, vG;
    void main() {
      float t = uTime, hoja = step(.5, dato.z) * step(dato.z, 1.5) * step(uNoche, .5), luc = step(1.5, dato.z) * uNoche; vec3 q = position, caja = vec3(${cajaP.map(v => v.toFixed(1)).join()});
      q += hoja > .5 ? vec3(t * .5 + sin(t * 1.3 + dato.x * 6.) * .5, -t * .45, t * .22 + cos(t + dato.y * 6.) * .4) : vec3(t * .16 + sin(t * .5 + dato.x * 9.) * .7, sin(t * .7 + dato.y * 9.) * .3, t * .1 + cos(t * .4 + dato.y * 9.) * .7);
      q.xz = mod(q.xz - uCentro.xz + caja.xz * .5, caja.xz) - caja.xz * .5 + uCentro.xz; q.y = mod(q.y, caja.y); if (uNoche > .5) q.y = .3 + q.y * .32;
      float borde = smoothstep(0., .5, q.y) * smoothstep(caja.y, caja.y - .8, q.y), pul = .35 + .65 * pow(.5 + .5 * sin(t * (1.2 + dato.y * 1.6) + dato.x * 30.), 3.);
      vHoja = hoja; vG = t * (1. + dato.x) + dato.y * 6.;
      vec3 c = hoja > .5 ? mix(vec3(.42, .62, .2), vec3(.95, .55, .18), dato.y) : mix(vec3(1., .97, .8), vec3(.85, 1., .4), uNoche);
      float a = hoja > .5 ? .95 * borde : mix(.5 * borde * (.6 + dato.x * .4), luc * pul, uNoche); vC = vec4(c, a);
      gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); gl_PointSize = uPx * (hoja > .5 ? .15 : mix(.05 + dato.x * .045, .26, uNoche)) * step(.01, a); 
    }`, fragmentShader: /* glsl */`
    varying vec4 vC; varying float vHoja, vG; uniform float uNoche; uniform vec3 uLuzP;
    void main() {
      vec2 p = gl_PointCoord * 2. - 1.; float a;
      if (vHoja > .5) { float c = cos(vG), s = sin(vG); p = mat2(c, -s, s, c) * p; a = 1. - smoothstep(.8, 1., length(vec2(p.x, p.y * (1.7 + .8 * sin(vG * 1.7))) )); } else { float r = length(p); a = mix(1. - smoothstep(.4, 1., r), exp(-r * r * 5.) + (1. - smoothstep(.12, .3, r)), uNoche); }
      if (a * vC.a < .01) discard; gl_FragColor = vec4(vC.rgb * mix(uLuzP, vec3(1.8), uNoche * (1. - vHoja)), min(1., a) * vC.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 5; scene.add(o); return o;
})();
const polvo = (() => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('vida', new THREE.BufferAttribute(new Float32Array(ND).fill(0), 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pU, vertexShader: 'attribute float vida; uniform float uPx; varying float v; void main() { v = vida; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); gl_PointSize = v > 0. ? uPx * mix(.75, .22, v) : 0.; }',
    fragmentShader: 'varying float v; uniform vec3 uLuzP; void main() { float r = length(gl_PointCoord * 2. - 1.); float a = (1. - smoothstep(.35, 1., r)) * v * .42; if (a < .01) discard; gl_FragColor = vec4(vec3(.86, .74, .55) * uLuzP, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 4; scene.add(o); o.userData.n = 0; return o;
})();
const antes = new WeakMap(), vel = Array.from({ length: ND }, () => [0, 0, 0]);
function levantar(x, y, z, k = .5) { const n = polvo.userData.n++ % ND, P = polvo.geometry.attributes.position, V = polvo.geometry.attributes.vida; P.setXYZ(n, x + rnd(-.1, .1), y, z + rnd(-.1, .1)); V.setX(n, .6 + k * .4); vel[n] = [rnd(-.25, .25), rnd(.2, .5), rnd(-.25, .25)]; }
function particulas(dt, t, gente) {
  const on = activa('particulas'); motas.visible = polvo.visible = on; if (!on) return;
  pU.uCentro.value.copy(view.target); pU.uNoche.value = day.night; pU.uPx.value = tam.y / (2 * view.half) * view.zoom;
  pU.uLuzP.value.copy(sun.color).multiplyScalar(Math.min(1.1, .25 + sun.intensity * .33));
  const P = polvo.geometry.attributes.position, V = polvo.geometry.attributes.vida;
  for (let n = 0; n < ND; n++) { const v = V.getX(n); if (v <= 0) continue; V.setX(n, Math.max(0, v - dt * .9)); P.setXYZ(n, P.getX(n) + vel[n][0] * dt, P.getY(n) + vel[n][1] * dt * v, P.getZ(n) + vel[n][2] * dt); }
  const rastro = (g, atras, cada, k) => { if (!g.visible) return; const a = antes.get(g) || { x: g.position.x, z: g.position.z, s: 0 }, dx = g.position.x - a.x, dz = g.position.z - a.z, d = Math.hypot(dx, dz); a.x = g.position.x; a.z = g.position.z; antes.set(g, a); if (d < .0005 || d > 1) return; a.s += d; if (a.s > cada) { a.s = 0; levantar(a.x - dx / d * atras, g.position.y + .08, a.z - dz / d * atras, k); } };
  for (const c of cars) rastro(c.g, .8, .45, 1); for (const f of gente || []) rastro(f, .05, .5, .1);
  P.needsUpdate = V.needsUpdate = true;
}

/* ---------- Segunda imagen: oclusión completa, rayos de sol y desenfoque ---------- */
let rtE = null, rtM = null, rtM2 = null, matM = null, matS = null, matF = null; const vpAntes = new THREE.Matrix4(), vp = new THREE.Matrix4(), inv = new THREE.Matrix4(); let hayAntes = false;
export let muestras = 4; export const ponMuestras = n => { if (n !== muestras) { muestras = n; if (rtE) { rtE.dispose(); rtE.depthTexture.dispose(); rtE = null; } } };
const FU = { uEsc: { value: null }, uProf: { value: null }, uMedio: { value: null }, uInv: { value: inv }, uVpA: { value: vpAntes }, uTam: { value: new THREE.Vector2() }, uMundoPx: { value: 1 }, uSombraM: { value: new THREE.Matrix4() }, uSombraT: { value: null }, uVista: { value: new THREE.Vector3() }, uRayo: { value: blanco() }, uMueve: { value: 0 }, uAoF: { value: 0 }, uRayoF: { value: 0 }, uLargo: { value: 99.9 }, uTime, uSomb: U.uSomb, uLuz: U.uLuz, uSat: U.uSat, uCon: U.uCon, uGrada: { value: 0 } };
function acabado() {
  if (matF) return;
  matM = pase(/* glsl */`
    #include <packing>
    uniform sampler2D uProf, uSombraT; uniform mat4 uInv, uSombraM; uniform vec2 uTam; uniform float uMundoPx, uAoF, uRayoF, uLargo, uTime; uniform vec3 uVista;
    float bayer(vec2 p) { ivec2 q = ivec2(p) & 3; int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[q.y * 4 + q.x]) + .5) / 16.; }
    void main() {
      float z = texture2D(uProf, vUv).r; float g = bayer(gl_FragCoord.xy); vec2 px = 1. / uTam; float ao = 1., rayo = 0., lleno = 0.;
      if (uAoF > 0. && z < .99999) {
        // puntos en unidades del mundo, vistos desde la cámara (sin perspectiva: la profundidad es recta)
        #define PV(u, d) vec3((u) * uTam * uMundoPx, -(d) * uLargo)
        vec3 P = PV(vUv, z); float zx1 = texture2D(uProf, vUv + vec2(px.x, 0.)).r, zx0 = texture2D(uProf, vUv - vec2(px.x, 0.)).r, zy1 = texture2D(uProf, vUv + vec2(0., px.y)).r, zy0 = texture2D(uProf, vUv - vec2(0., px.y)).r;
        float ddx = abs(zx1 - z) < abs(z - zx0) ? zx1 - z : z - zx0, ddy = abs(zy1 - z) < abs(z - zy0) ? zy1 - z : z - zy0;
        vec3 N = normalize(vec3(ddx * uLargo / uMundoPx, ddy * uLargo / uMundoPx, 1.)); float R = .75, s = 0.;
        for (int i = 0; i < 8; i++) { float r = R * sqrt((float(i) + .5) / 8.), a = float(i) * 2.39996 + g * 6.2831853; vec2 u = vUv + vec2(cos(a), sin(a)) * r / uMundoPx * px; vec3 v = PV(u, texture2D(uProf, u).r) - P; float vv = dot(v, v), vn = dot(v, N) - .035, f = max(R * R - vv, 0.); s += f * f * f * max(vn / (vv + .02), 0.); }
        ao = max(0., 1. - s * 5. / (R * R * R * R * R * R) / 8. * .55 * R);
      }
      if (uRayoF > 0.) {
        vec4 w = uInv * vec4(vUv * 2. - 1., min(z, .9999) * 2. - 1., 1.); vec3 p = w.xyz / w.w; float techo = 5.; // sube hacia la cámara hasta el techo de la bruma
        float largo = max(0., (techo - p.y) / uVista.y), y0 = p.y; if (largo > 14.) { p += uVista * (largo - 14.); largo = 14.; }
        for (int i = 0; i < 9; i++) { vec3 q = p + uVista * largo * (float(i) + g) / 9.; vec4 sc = uSombraM * vec4(q, 1.); float luz = 1.; if (sc.x > 0. && sc.x < 1. && sc.y > 0. && sc.y < 1.) luz = step(sc.z - .002, unpackRGBAToDepth(texture2D(uSombraT, sc.xy))); float br = exp(-max(q.y, 0.) * .28) * (.8 + .2 * sin(q.x * .7 + q.z * .5 + uTime * .25)); rayo += luz * br; lleno += br; }
        rayo = max(0., rayo - lleno * .7) * largo / 9. / 2.6; // solo lo que sobresale: sin velo parejo sobre la granja
      }
      gl_FragColor = vec4(ao, rayo, z, 1.);
    }`, FU);
  matS = pase(/* glsl */`uniform sampler2D uMedio; uniform vec2 uTam; void main() { vec4 c = texture2D(uMedio, vUv); vec2 s = vec2(0.); float n = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texture2D(uMedio, vUv + (vec2(x, y) + .5) / uTam); float w = 1. / (.0015 + abs(q.b - c.b)); s += q.rg * w; n += w; } gl_FragColor = vec4(s / n, c.b, 1.); }`, FU);
  matF = pase(/* glsl */`
    uniform sampler2D uEsc, uProf, uMedio; uniform mat4 uInv, uVpA; uniform float uMueve, uAoF, uRayoF, uGrada; uniform vec3 uRayo;` + COMUN.replace(/vec2 dirCielo[^]*$/, '') + /* glsl */`
    void main() {
      vec4 c = texture2D(uEsc, vUv);
      if (uMueve > 0.) { vec4 w = uInv * vec4(vUv * 2. - 1., texture2D(uProf, vUv).r * 2. - 1., 1.); vec4 a = uVpA * w; vec2 v = clamp((vUv - (a.xy / a.w * .5 + .5)) * uMueve, -.03, .03); for (int i = 1; i < 7; i++) c += texture2D(uEsc, vUv + v * (float(i) / 7. - .5)); c /= 7.; }
      vec2 m = texture2D(uMedio, vUv).rg;
      if (uAoF > 0.) c.rgb *= mix(vec3(.36, .3, .4), vec3(1.), mix(1., m.r, uAoF));
      if (uRayoF > 0.) c.rgb += uRayo * m.g * uRayoF * c.a;
      gl_FragColor = c.a > 0. ? vec4(c.rgb / c.a, c.a) : vec4(0.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      if (uGrada > 0.) gl_FragColor.rgb = etalonar(gl_FragColor.rgb);
      gl_FragColor.rgb *= gl_FragColor.a;
    }`, FU, { toneMapped: true });
}
function conAcabado() {
  acabado(); const w = tam.x, h = tam.y, mw = Math.ceil(w / 2), mh = Math.ceil(h / 2);
  if (!rtE) { rtE = new THREE.WebGLRenderTarget(w, h, { type: TIPO_HDR, samples: muestras }); rtE.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); }
  else if (rtE.width !== w || rtE.height !== h) rtE.setSize(w, h);
  if (!rtM) { const o = { type: TIPO_HDR, depthBuffer: false }; rtM = new THREE.WebGLRenderTarget(mw, mh, o); rtM2 = new THREE.WebGLRenderTarget(mw, mh, o); } else if (rtM.width !== mw || rtM.height !== mh) { rtM.setSize(mw, mh); rtM2.setSize(mw, mh); }
  // los halos y el faro se suman a la escena antes del ajuste de tono: ahí la misma opacidad brilla mucho más
  const luces = [...halos, beam].map(o => [o.material, o.material.opacity]); for (const [m, o] of luces) m.opacity = o * o * .3;
  renderer.setRenderTarget(rtE); renderer.clear(); renderer.render(scene, cam); for (const [m, o] of luces) m.opacity = o;
  vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); inv.copy(vp).invert(); if (!hayAntes) vpAntes.copy(vp);
  let mov = 0; for (let k = 0; k < 16; k++) mov = Math.max(mov, Math.abs(vp.elements[k] - vpAntes.elements[k]));
  const ao = activa('ao') && arte.aoCompleta, ry = activa('rayos') && !!sun.shadow.map, bajo = Math.max(0, 1 - Math.abs(solDir.y - .25) / .75);
  FU.uEsc.value = rtE.texture; FU.uProf.value = rtE.depthTexture; FU.uTam.value.set(mw, mh); FU.uMundoPx.value = 2 * view.half / view.zoom / mh; FU.uLargo.value = cam.far - cam.near; FU.uAoF.value = ao ? .85 : 0; FU.uRayoF.value = ry ? 1 : 0; FU.uGrada.value = activa('color') ? 1 : 0;
  FU.uMueve.value = activa('movimiento') && mov > 1e-4 ? .55 : 0; cam.getWorldDirection(FU.uVista.value).negate(); if (ry) { FU.uSombraT.value = sun.shadow.map.texture; FU.uSombraM.value.copy(sun.shadow.matrix); }
  solDir.copy(sun.position).normalize(); FU.uRayo.value.copy(sun.color).multiplyScalar(lerp(.03 + bajo * .16, .05, day.night));
  if (ao || ry) { pasar(matM, rtM); FU.uMedio.value = rtM.texture; pasar(matS, rtM2); FU.uMedio.value = rtM2.texture; }
  pasar(matF, null); vpAntes.copy(vp); hayAntes = true;
}

/* ---------- Etalonaje: sombras y luces de cada hora ---------- */
const GR = [[0, '#f3eaf6', '#fff3e0', 1.06, .18], [.12, '#eef0fa', '#fffaf0', 1.08, .2], [.32, '#eaf1fb', '#fffcf4', 1.1, .22], [.52, '#e9e2f6', '#fff4e2', 1.04, .22], [.64, '#dfd6f4', '#ffeadc', 1.02, .22], [.74, '#dfe8ff', '#fff4de', 1.04, 0], [.92, '#dfe8ff', '#fff4de', 1.04, 0], [1, '#f3eaf6', '#fff3e0', 1.06, .18]].map(k => [k[0], new THREE.Color().setStyle(k[1], THREE.LinearSRGBColorSpace), new THREE.Color().setStyle(k[2], THREE.LinearSRGBColorSpace), k[3], k[4]]);
function etalonaje(d) { let k = 0; while (k < GR.length - 2 && d > GR[k + 1][0]) k++; const a = GR[k], b = GR[k + 1], f = (d - a[0]) / (b[0] - a[0]); U.uSomb.value.lerpColors(a[1], b[1], f); U.uLuz.value.lerpColors(a[2], b[2], f); U.uSat.value = lerp(a[3], b[3], f); U.uCon.value = lerp(a[4], b[4], f); }

/* ---------- Dibujar un cuadro ---------- */
let sucio = true; export function cambiar() { sucio = true; tLuz = tCielo = -9; hayAntes = false; contactoSucio = true; cuadroR = 0; }
// Se llama con la pantalla de carga puesta: pintar las texturas tarda un momento
export function preparar() { if (!arte.antes && IDS.some(activa)) { texturas(); cieloListo(); } }
export function pintar(dt, t, dia, gente) {
  if (sucio) { sucio = false; for (const [m] of VESTIDOS) m.needsUpdate = true; preparar(); }
  renderer.getDrawingBufferSize(tam);
  sonda.visible = activa('cielo'); if (activa('cielo')) luzDelCielo(t);
  if (activa('color')) etalonaje(dia);
  const pide = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; // las sombras se calculan en el dibujo principal
  U.uContactoF.value = arte.aoCompleta ? .45 : .8; contacto(); reflejo(); particulas(dt, t, gente);
  renderer.shadowMap.needsUpdate = pide;
  if (segundaImagen()) conAcabado(); else { hayAntes = false; renderer.setRenderTarget(null); renderer.render(scene, cam); }
}

/* ---------- Cuánto pesa cada técnica en este equipo ---------- */
// Dibuja muchos cuadros seguidos y espera a que la tarjeta gráfica termine: así se ve el costo aunque la pantalla vaya a 60 o 120
export async function medir(dia, gente, avisa) {
  const gl = renderer.getContext(), punto = new Uint8Array(4), espera = () => new Promise(r => setTimeout(r, 30)), guarda = { on: arte.on, antes: arte.antes, auto: arte.auto, ao: arte.aoCompleta };
  let t = uTime.value; const cuadro = n => { t += .016; if (n % 2 === 0) renderer.shadowMap.needsUpdate = true; pintar(.016, t, dia, gente); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punto); };
  const toma = async ms => { cambiar(); for (let n = 0; n < 4; n++) cuadro(n); await espera(); const ini = performance.now(); let n = 0; while (n < 6 || (performance.now() - ini < ms && n < 200)) cuadro(n++); return { ms: (performance.now() - ini) / n }; };
  const nada = () => Object.fromEntries(IDS.map(id => [id, false])), out = { cada: {} };
  try {
    arte.auto = new Set(); arte.antes = true; avisa(0); out.antes = (await toma(350)).ms; arte.antes = false;
    for (let k = 0; k < IDS.length; k++) { avisa(k + 1); arte.on = { ...nada(), [IDS[k]]: true }; out.cada[IDS[k]] = Math.max(0, (await toma(220)).ms - out.antes); }
    arte.on = guarda.on; arte.auto = guarda.auto; avisa(IDS.length + 1); out.ya = (await toma(350)).ms;
  } finally { Object.assign(arte, { on: guarda.on, antes: guarda.antes, auto: guarda.auto, aoCompleta: guarda.ao }); cambiar(); }
  return out;
}
