// Los avisos de la zona de guild mientras decoras o juegas: esperan, y nada queda a medias. JSDOM_DIR apunta a node_modules/jsdom.
import assert from 'node:assert/strict'; import { createRequire, register } from 'node:module';
// Las miniaturas se dibujan con three.js, que viene de internet; aquí no se dibuja nada y basta con sus nombres.
register(`data:text/javascript,${encodeURIComponent("export async function resolve(s, c, n) { return s.endsWith('/minis.js') ? { url: 'data:text/javascript,export const TEMAS = [{ id: \"flores\", nombre: \"Flores\" }]', shortCircuit: true } : n(s, c); }")}`);
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom'); const w = new JSDOM('<main id="club" class="club"></main>', { url: 'https://genesis.test/prueba-concepto/club/', pretendToBeVisual: true }).window;
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'history', 'Event', 'HTMLElement', 'Node']) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
w.matchMedia = () => ({ matches: true, addEventListener() {} }); globalThis.matchMedia = w.matchMedia; globalThis.addEventListener = w.addEventListener.bind(w); globalThis.innerWidth = 1366; globalThis.innerHeight = 768;
const { fuenteDemo } = await import('../prueba-concepto/club/datos.js'); const { creaPaneles } = await import('../comun/club/paneles.js');
const raiz = document.getElementById('club'); const f = fuenteDemo({ id: 'yo', nombre: 'Yo', nivel: 3, avatar: null }); f.miniatura = (id) => ({ id, nombre: id, imagen: '', ruta: `/juegos/${id}/`, duelo: false, ancho: false }); const P = creaPaneles(raiz, f);
// Un motor de mentiras que solo recuerda en qué estado está.
let decora = null; let juega = false; let dentro = null; let hueco = 0; const foto = () => ''; const deco = { piezas: () => [], elegida: () => null };
const M = { decorar(z) { if (decora) return false; decora = z; return true; }, dejaDecorar() { decora = null; hueco = 0; }, tapa(d) { hueco = d; }, deco, foto, juega() { juega = true; }, deja() { juega = false; }, conPanel() {}, dentroDe: () => dentro, async alClub(id) { P.termina(); assert.equal(decora, null, 'no se entra al club a medio decorar'); assert.equal(juega, false); dentro = id; }, alHall() {}, entraPersona() {}, sientaMesa() {}, presentes: () => [], bebidas: [] }; P.une(M);
const boton = (t) => [...raiz.querySelectorAll('button')].find((b) => b.textContent === t && !b.closest('[hidden]')); const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms)); const titulo = () => (raiz.querySelector('.club-panel').hidden ? '' : raiz.querySelector('.club-panel h2').textContent);

const g = await f.crear({ nombre: 'Casa Nueva', etiqueta: 'CN', emblema: { escudo: 1, dibujo: 1, fondo: 1, tinta: 7 } }); g.pedidos.push(f.personas[4]);
// El aviso llega mientras decoras: espera a que termines y luego lleva a la recepción.
P.decorar('fachada'); assert.equal(decora, 'fachada'); assert.ok(hueco > 0); P.aviso('Alguien pide entrar.', { boton: 'Ver', hace: () => M.alClub(g.id).then(() => P.abre({ id: 'recepcion' })) }); assert.ok(!boton('Ver'), 'espera'); boton('Listo').click(); assert.equal(decora, null); assert.equal(hueco, 0); assert.ok(boton('Ver'), 'aparece al terminar');
// Si el aviso ya estaba a la vista al empezar a decorar, también espera.
P.decorar('fachada'); assert.ok(!boton('Ver')); boton('Listo').click(); boton('Ver').click(); await espera(); assert.equal(dentro, g.id); assert.equal(titulo(), 'Recepción'); boton('Aceptar').click(); await espera(); assert.equal(g.miembros.length, 2); assert.equal(titulo(), 'Recepción');
// Abrir otra hoja o cambiar de lugar cierra la decoración: el mundo vuelve completo.
P.decorar('club'); assert.equal(decora, 'club'); P.abre({ id: 'recepcion' }); assert.equal(decora, null); assert.equal(hueco, 0); assert.equal(titulo(), 'Recepción'); P.decorar('club'); await M.alClub(g.id); assert.equal(decora, null); assert.equal(titulo(), '');
// Lo mismo mientras juegas.
P.jugar('salto'); assert.ok(juega); P.aviso('Te aceptaron.', { boton: 'Entrar', hace: () => {} }); assert.ok(!boton('Entrar')); P.termina(); assert.equal(juega, false); assert.ok(boton('Entrar'));
// Si lo que ofrece el aviso ya no se puede, se dice; no se rompe.
P.aviso('Mesa abierta.', { boton: 'Unirme', hace: async () => { throw new Error('La mesa ya se cerró.'); } }); boton('Unirme').click(); await espera(); assert.match(raiz.querySelector('.club-avisos').textContent, /La mesa ya se cerró/);
console.log('Avisos de la guild: esperan mientras decoras o juegas, y nada queda a medias.'); process.exit(0);
