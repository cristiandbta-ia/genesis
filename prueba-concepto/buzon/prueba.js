// Prueba del Buzón con datos inventados y sin servidor: la misma pantalla de verdad (comun/buzon.js) con las cartas en memoria.
import { pintarBuzon, panelBuzon } from '../../comun/buzon.js';

const YO = { id: 'yo', nombre: 'Tú' }; const hace = (h) => new Date(Date.now() - h * 36e5).toISOString();
// Una imagen de mentira, dibujada aquí.
function dibujo(w, h, a, b, letras) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let k = 0; k < 9; k += 1) g.fillRect((k * w) / 9, h - ((k * 37) % 60) - 40, w / 11, 200);
  g.fillStyle = '#fff'; g.font = '700 26px sans-serif'; g.fillText(letras, 20, 48); return c.toDataURL('image/png');
}
const cartas = [
  { id: 'a', de: { id: 'x1', nombre: 'Luciérnaga' }, texto: 'Hola, equipo:\n\nJugué Salto toda la tarde y me encantó. En mi teléfono el botón de pausa queda muy cerca del borde y lo toco sin querer.\n\nLes mando dos capturas.', creado: hace(2), estado: 'nueva', fotos: [dibujo(420, 760, '#2A1A4A', '#63D4AA', 'Salto · 1 240'), dibujo(420, 760, '#1A0F2E', '#FF8463', 'Pausa')] },
  { id: 'b', de: { id: 'x2', nombre: 'Tortuga Veloz' }, texto: '¿Va a haber más juegos para dos personas? A mi hermana y a mí nos gusta Rebote.', creado: hace(9), estado: 'nueva', fotos: [] },
  { id: 'c', de: { id: 'x3', nombre: 'Nopalito', nino: true }, texto: 'Me gustaría un juego de ajolotes.', creado: hace(30), estado: 'nueva', fotos: [] },
  { id: 'd', de: { id: 'x4', nombre: 'Marea Alta' }, texto: 'Gracias por la revista. La reseña de la semana me hizo reír.', creado: hace(80), estado: 'leida', fotos: [dibujo(700, 420, '#5B3A8C', '#F0CF8E', 'Revista')] },
];
const vista = (c) => ({ id: c.id, texto: c.texto, creado: c.creado, de: c.de, imagenes: c.fotos.map(() => ({ w: 420, h: 760 })) });
const api = {
  mias: async () => ({ nino: false, cartas: cartas.filter((c) => c.de === YO).map(vista) }),
  enviar: async ({ texto, imagenes }) => { cartas.unshift({ id: String(Math.random()), de: YO, texto, creado: new Date().toISOString(), estado: 'nueva', fotos: imagenes.map((x) => `data:image/${x.startsWith('iVBOR') ? 'png' : 'jpeg'};base64,${x}`) }); return { ok: true }; },
  lista: async (estado) => ({ fundador: true, cartas: cartas.filter((c) => c.estado === estado).map(vista) }),
  leida: async (id, si) => { cartas.find((c) => c.id === id).estado = si ? 'leida' : 'nueva'; },
  borrar: async (id) => { cartas.splice(cartas.findIndex((c) => c.id === id), 1); },
  imagen: async (id, n) => cartas.find((c) => c.id === id).fotos[n],
};
const $ = (x) => document.getElementById(x);
function ver(lado) {
  $('lados').textContent = '';
  for (const [v, t] of [['jugador', 'Lo que ve el jugador'], ['equipo', 'La bandeja del equipo']]) {
    const b = document.createElement('button'); b.type = 'button'; b.className = `chip${v === lado ? ' activo' : ''}`; b.textContent = t; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(v === lado));
    b.addEventListener('click', () => ver(v)); $('lados').append(b); $(v).hidden = v !== lado; $(v).style.display = v === lado ? '' : 'none';
  }
  if (lado === 'jugador') pintarBuzon($('jugador'), api, { perfil: { id: 'yo' } }); else $('equipo').replaceChildren(panelBuzon(api));
}
ver('jugador');
