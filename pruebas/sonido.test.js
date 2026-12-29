// Sonido en teléfonos (comun/sonido.js) con un navegador simulado que aplica las reglas de iPhone y de Android:
// tocar, salir y volver, una llamada, el audio congelado de iPhone y el sonido apagado dentro del juego.
// Aquí no se oye nada: que el interruptor de silencio del iPhone ya no lo calle solo se confirma con un iPhone.
import assert from 'node:assert/strict'; import vm from 'node:vm'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
const lee = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const CODIGO = lee('comun/sonido.js');
const espera = () => new Promise((f) => setImmediate(f));

function telefono({ ios = true, ajustes = null, conSesion = ios } = {}) {
  const T = { ms: 0, toque: false, relojes: [], permitido: ios ? ['touchend', 'mousedown', 'click', 'keydown'] : ['pointerup', 'touchend', 'mousedown', 'click', 'keydown'] };
  const oyentes = {}; const oye = (t, f, c) => (oyentes[t] ||= []).push({ f, captura: c === true || !!(c && c.capture) });
  const manda = (t) => { for (const captura of [true, false]) for (const o of oyentes[t] || []) if (o.captura === captura) o.f({ type: t }); };
  class AudioContext {
    constructor() { this.state = 'suspended'; this.t = 0; this.libre = false; this.congelado = false; T.nacidos.push(this); if (T.toque) { this.libre = true; this.state = 'running'; } }
    get currentTime() { return this.t; }
    resume() { if (this.llamada) return ios ? new Promise(() => {}) : Promise.reject(new Error('interrumpido')); if (T.toque) this.libre = true; if (this.libre) { this.state = 'running'; return Promise.resolve(); } return new Promise(() => {}); }
    suspend() { this.state = 'suspended'; this.congelado = false; return Promise.resolve(); }
  }
  T.nacidos = [];
  const document = { hidden: false, currentScript: { dataset: ajustes ? { ajustes: 'clave' } : {} }, addEventListener: oye };
  const navigator = { maxTouchPoints: 5 }; if (conSesion) navigator.audioSession = { type: 'auto' };
  const w = { AudioContext, addEventListener: oye, document, navigator, localStorage: { getItem: () => T.guardado }, performance: { now: () => T.ms }, setTimeout: (f, ms) => { T.relojes.push({ a: T.ms + ms, f }); }, setImmediate };
  w.window = w; T.w = w; T.guardado = ajustes ? JSON.stringify(ajustes) : null; vm.runInNewContext(CODIGO, w);
  T.pasa = async (ms) => { for (let k = 0; k < ms; k += 50) { T.ms += 50; for (const c of T.nacidos) if (c.state === 'running' && !c.congelado) c.t += 0.05; for (const r of T.relojes.filter((x) => x.a <= T.ms)) { T.relojes.splice(T.relojes.indexOf(r), 1); r.f(); } await espera(); } };
  // Un toque completo: cada evento pasa por la página y luego por el juego, como en el teléfono.
  T.tocar = async (juego = {}) => { for (const t of ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'mousedown', 'click']) { T.toque = T.permitido.includes(t); manda(t); if (juego[t]) juego[t](); T.toque = false; } await T.pasa(50); };
  T.esconder = async (llamada = false) => { document.hidden = true; for (const c of T.nacidos) if (llamada && c.state === 'running') { c.state = 'interrupted'; c.llamada = true; } manda('visibilitychange'); await T.pasa(2000); };
  T.volver = async () => { for (const c of T.nacidos) c.llamada = false; document.hidden = false; manda('visibilitychange'); await T.pasa(1000); };
  T.manda = manda; return T;
}

for (const ios of [true, false]) {
  const quien = ios ? 'iPhone' : 'Android';
  // El audio que nace al apoyar el dedo arranca con el mismo toque.
  let T = telefono({ ios }), a; await T.tocar({ pointerdown: () => { a = new T.w.AudioContext(); } }); assert.equal(a.state, 'running', `${quien}: no arranca con el primer toque`);
  // Salir y volver: suena otra vez sin tener que tocar.
  await T.esconder(); if (ios) assert.equal(a.state, 'suspended', 'iPhone: sigue sonando con la pantalla apagada'); else assert.equal(a.state, 'running', 'Android: no debía cambiar'); await T.volver(); assert.equal(a.state, 'running', `${quien}: no vuelve`);
  // Una llamada: vuelve al regresar, o con el toque si el teléfono no avisa.
  await T.esconder(true); await T.volver(); assert.equal(a.state, 'running', `${quien}: no vuelve de una llamada`);
  a.state = 'interrupted'; await T.tocar(); assert.equal(a.state, 'running', `${quien}: no vuelve con el toque`);
  // Congelado: dice que suena y no avanza.
  await T.pasa(500); await T.tocar(); a.congelado = true; await T.pasa(500); await T.tocar(); const antes = a.t; await T.pasa(500); await T.tocar(); await T.pasa(200); assert.ok(a.t > antes, `${quien}: sigue congelado`);
  // Un audio sano no se reinicia nunca.
  let cortes = 0; const suspende = a.suspend.bind(a); a.suspend = () => { cortes += 1; return suspende(); }; for (let k = 0; k < 40; k += 1) { await T.tocar(); await T.pasa(k * 30); } assert.equal(cortes, 0, `${quien}: corta un audio sano`);
  // Detenido, no se le juntan notas.
  assert.ok(T.w.genesisSonido.listo(a)); a.state = 'interrupted'; assert.ok(T.w.genesisSonido.listo(a)); T.ms += 500; assert.ok(!T.w.genesisSonido.listo(a)); a.state = 'running'; assert.ok(T.w.genesisSonido.listo(a)); assert.equal(T.w.genesisSonido.vivo(), a);
}

// El interruptor de silencio: se pide sonar como reproductor de música, solo cuando ya hay audio y solo si el jugador quiere sonido.
{
  let T = telefono(); const s = () => T.w.navigator.audioSession.type; assert.equal(s(), 'auto', 'abrir la página no debe tocar la música del jugador');
  const crea = { click: () => new T.w.AudioContext() }; await T.tocar(crea); assert.equal(s(), 'playback'); T.w.genesisSonido.quiere(false); assert.equal(s(), 'ambient'); T.w.genesisSonido.quiere(true); assert.equal(s(), 'playback');
  for (const g of [{ sonido: false, musica: 0.5, efectos: 0.9 }, { musica: 0, efectos: 0 }, { v: 1, ajustes: { musica: 0, efectos: 0 } }]) { T = telefono({ ajustes: g }); await T.tocar(crea); assert.equal(s(), 'ambient', JSON.stringify(g)); }
  for (const g of [{ sonido: true, musica: 0.5, efectos: 0 }, { musica: 0, efectos: 2 }, { v: 1, ajustes: { musica: 0.5, efectos: 0.9 } }, {}]) { T = telefono({ ajustes: g }); await T.tocar(crea); assert.equal(s(), 'playback', JSON.stringify(g)); T.guardado = JSON.stringify({ musica: 0, efectos: 0 }); await T.tocar(); assert.equal(s(), 'ambient', 'no se entera al apagarlo'); }
  T = telefono({ conSesion: false }); await T.tocar(crea); assert.equal(T.nacidos[0].state, 'running', 'iPhone viejo');
}

// Todos los juegos lo cargan antes que su propio código, y los que guardan sus volúmenes dicen dónde.
const CLAVES = { 'juegos/ruta-neon': 'genesis.rutaneon.ajustes', 'multi/descerebrados': 'descerebrados.v1', 'multi/mazmorras': 'mazmorras-maker-1' };
let paginas = 0;
for (const c of ['juegos', 'multi']) for (const d of readdirSync(new URL(`../${c}/`, import.meta.url))) {
  const r = `${c}/${d}`; if (!existsSync(new URL(`../${r}/index.html`, import.meta.url))) continue; paginas += 1;
  const h = lee(`${r}/index.html`), i = h.indexOf(`<script src="/comun/sonido.js"${CLAVES[r] ? ` data-ajustes="${CLAVES[r]}"` : ''}></script>`);
  assert.ok(i > 0, `${r} no carga el sonido`); const m = h.search(/<script type="module"/); assert.ok(m < 0 || i < m, `${r} lo carga tarde`);
}
console.log(`sonido ok · ${paginas} juegos, iPhone y Android simulados: tocar, salir y volver, llamada, congelado y sonido apagado`);
