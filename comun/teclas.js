// Teclado de las máquinas: qué acción manda cada tecla y el menú que las enseña antes de jugar en una computadora.
// Solo se enseñan las más naturales; las demás del mapa también sirven. En teléfono el menú no sale (estilos en maquina.css).

// Todas las teclas que entiende una máquina: { tecla: acción }. Las letras van en minúscula (ver letra()).
export function mapaDeTeclas(info) {
  const c = info.controles, propias = Object.fromEntries(c.flatMap((x) => (x.teclas || []).map((t) => [letra(t), x.accion])));
  if (info.toque === 'uno') return { ' ': 1, s: 1, ArrowUp: 1, Enter: 1, w: 1, ...propias };
  if (info.toque === 'tablero') return Object.fromEntries(c.flatMap((x, k) => [['ArrowLeft', 'ArrowDown', 'ArrowRight'][k], ['a', 's', 'd'][k], ['j', 'k', 'l'][k]].map((t) => [t, x.accion])));
  return { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1, ...(c.some((x) => x.accion === 2) ? { ' ': 2, ArrowUp: 2, w: 2 } : {}), ...propias };
}
// Con mayúsculas activadas la «S» también es la «s».
export const letra = (t) => (t.length === 1 ? t.toLowerCase() : t);

const LADOS = [{ hace: 'Izquierda', teclas: ['ArrowLeft', 'a'] }, { hace: 'Derecha', teclas: ['ArrowRight', 'd'] }];
// texto: la ayuda del juego sin lo que ya dicen las teclas. escena: [semilla, acciones, paso], el momento de una partida de muestra que se ve detrás.
export const MENU = {
  salto: { acciones: [{ hace: 'Saltar', teclas: ['s', ' '] }], texto: 'Otra vez en el aire, doble salto. Borde rojo: esquívalo. Borde dorado: písalo.' },
  carrera: { acciones: LADOS, texto: 'Junta fichas y esquiva todo lo demás. Al tercer choque se acaba.', escena: [437, [[43, -1], [102, 1], [158, 1], [262, 1], [318, 1], [422, 1]], 460] },
  torre: { acciones: [{ hace: 'Soltar', teclas: ['s', ' '] }], texto: 'Que caiga justo encima del anterior. Tres exactos seguidos lo hacen más ancho.', escena: [5, [33, 64, 91, 122].map((p) => [p, 1]), 172] },
  meteoros: { acciones: [LADOS[0], { hace: 'Bomba', teclas: [' '] }, LADOS[1]], texto: 'Tu nave dispara sola. Guarda las bombas para la lluvia de meteoros.', escena: [79, [72, 136, 208, 304, 352, 436, 508].map((p) => [p, -1]), 520] },
  ritmo: { acciones: [LADOS[0], { hace: 'Centro', teclas: ['ArrowDown', 's'] }, LADOS[1]], texto: 'Presiona cuando la nota llegue a la línea. En las largas, mantén presionado. Si se te escapan, pierdes energía.', escena: [708, [], 164] },
};
const FLECHA = { ArrowLeft: ['izquierda', 'M15 5l-8 7 8 7z'], ArrowRight: ['derecha', 'M9 5l8 7-8 7z'], ArrowDown: ['abajo', 'M5 9l7 8 7-8z'], ArrowUp: ['arriba', 'M5 15l7-8 7 8z'] };

function tecla(t) {
  const k = document.createElement('kbd'); k.className = 'tecla'; const f = FLECHA[t];
  if (!f) { k.textContent = t === ' ' ? 'Espacio' : t.toUpperCase(); if (t === ' ') k.classList.add('ancha'); return k; }
  k.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${f[1]}" fill="currentColor"/></svg>`;
  const l = document.createElement('span'); l.className = 'solo-lector'; l.textContent = `Flecha ${f[0]}`; k.append(l); return k;
}
// El menú de una máquina, listo para poner en su pantalla de inicio; null si no tiene.
export function menuDeTeclas(id) {
  if (!MENU[id]) return null;
  const caja = document.createElement('div'); caja.className = `menu-teclas${['', ' una', '', ' tres'][MENU[id].acciones.length]}`; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', 'Teclas');
  for (const a of MENU[id].acciones) {
    const d = document.createElement('div'); d.className = 'tecla-accion'; const ks = document.createElement('span'); ks.className = 'teclas';
    a.teclas.forEach((t, k) => { if (k) ks.append(Object.assign(document.createElement('span'), { className: 'tecla-o', textContent: 'o' })); ks.append(tecla(t)); });
    const p = document.createElement('span'); p.className = 'tecla-hace'; p.textContent = a.hace; d.append(ks, p); caja.append(d);
  }
  return caja;
}
