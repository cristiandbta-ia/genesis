// Tripulación 2 · La nave (prueba de mecánica). Toda la tripulación va dentro de la nave grande, vista desde arriba
// con el techo quitado. Cada jugador camina entre los cuartos (thumbstick o tocando un cuarto) y mantiene USAR
// para operar el cuarto donde está:
//   PUENTE (piloto): la nave avanza el doble y esquiva la mitad de los meteoros.
//   RADAR: los meteoros se ven a tiempo y la artillería dispara más rápido.
//   ARTILLERÍA: las torretas disparan solas al meteoro más cercano (más artilleros, más rápido).
//   ELÉCTRICO: recarga la energía; sin energía no funcionan el radar ni la artillería.
//   REACTOR Y MOTORES: enfría el reactor; si se sobrecalienta, daña el casco.
//   TRAJES: tapa las fugas de oxígeno; sin oxígeno la nave se daña y la tripulación se cansa.
//   COMEDOR: recupera tu energía; cansado caminas a la mitad.
// Los meteoros que pegan pueden incendiar un cuarto: no funciona hasta que alguien lo repara ahí con USAR.
// Eventos: lluvia de meteoros, fuga de oxígeno y falla de gravedad (todos caminan más lento).
// Determinista: sin Math.random ni seno ni coseno ni raíces; todo sale de la semilla.
import { azar } from '../../juegos/motor.js';

export const ANCHO = 360, ALTO = 640, PASOS_MAX = 60 * 60 * 20, CELDA = 10, COLS = ANCHO / CELDA, FILAS = ALTO / CELDA;
export const PASILLO_X = 180, PASILLO = [110, 560], VEL = 2.2, NIVEL_CADA = 1500, EVENTO_CADA = 1300;
export const USAR = 1, SOLTAR = 2, MIRA = 100;
export const ACCIONES = [USAR, SOLTAR, ...Array.from({ length: COLS * FILAS }, (_, k) => MIRA + k)];
export const esMira = (a) => a >= MIRA;
// Cuartos (x, y, ancho, alto) como en la prueba de concepto; la puerta da al pasillo central.
export const CUARTOS = {
  piloto: { x: 120, y: 86, w: 120, h: 70, nombre: 'PUENTE · PILOTO', estacion: [180, 118], color: '#2EE6E6' },
  radar: { x: 70, y: 176, w: 92, h: 86, nombre: 'RADAR', estacion: [112, 214], color: '#7CFF4F' },
  comedor: { x: 198, y: 176, w: 92, h: 86, nombre: 'COMEDOR', estacion: [248, 220], color: '#C59BFF' },
  electrico: { x: 62, y: 282, w: 100, h: 92, nombre: 'ELÉCTRICO', estacion: [104, 324], color: '#FFD84A' },
  trajes: { x: 198, y: 282, w: 100, h: 92, nombre: 'TRAJES', estacion: [252, 322], color: '#8FD3FF' },
  artilleria: { x: 62, y: 394, w: 236, h: 56, nombre: 'ARTILLERÍA', estacion: [180, 422], color: '#FF3DCB' },
  mecanico: { x: 84, y: 470, w: 192, h: 84, nombre: 'REACTOR Y MOTORES', estacion: [180, 512], color: '#FF8A1F' },
};
export const LISTA = Object.keys(CUARTOS);
export const TORRETAS = [[34, 360], [326, 360], [40, 470], [320, 470]];
export const CASCO = { x: 30, y: 60, w: 300, h: 520 }; // donde un meteoro pega a la nave
// Puntos del casco por donde se puede escapar el oxígeno (se ven en el dibujo).
export const FUGAS = [[52, 300], [308, 300], [34, 440], [326, 440], [62, 540], [298, 540]];

export const controles = () => [
  { etiqueta: 'USAR', accion: USAR, soltar: SOLTAR, principal: true, aria: 'Usar el cuarto donde estás (mantén presionado)', fila: 1 },
];
// Tocar la nave o mover el thumbstick: tu tripulante camina hasta ahí (x, y de 0 a 1 sobre el lienzo).
export function apuntar(x, y) {
  const cx = Math.max(0, Math.min(COLS - 1, Math.floor((x * ANCHO) / CELDA)));
  const cy = Math.max(0, Math.min(FILAS - 1, Math.floor((y * ALTO) / CELDA)));
  return MIRA + cy * COLS + cx;
}
// Con el thumbstick el punto a donde vas avanza despacio (a paso de tripulante) y empieza donde estás.
export const palanca = { alto: 0, vel: 0.4, mira: (e, j) => e.jug[j] && [e.jug[j].meta[0] / ANCHO, e.jug[j].meta[1] / ALTO] };

const dentro = (c, x, y) => x >= c.x - 2 && x <= c.x + c.w + 2 && y >= c.y - 2 && y <= c.y + c.h + 2;
export function cuartoDe(x, y) {
  for (const k of LISTA) if (dentro(CUARTOS[k], x, y)) return k;
  if (x >= PASILLO_X - 16 && x <= PASILLO_X + 16 && y >= PASILLO[0] && y <= PASILLO[1]) return 'pasillo';
  return null;
}
const puertaY = (k) => Math.max(PASILLO[0] + 4, Math.min(PASILLO[1] - 4, CUARTOS[k].y + CUARTOS[k].h / 2));
// Un punto fuera de la nave se lleva al pasillo, a la misma altura.
function caminable(x, y) {
  if (cuartoDe(x, y)) return [x, y];
  return [PASILLO_X, Math.max(PASILLO[0] + 4, Math.min(PASILLO[1] - 4, y))];
}

// En línea (comun/prediccion.js): los demás tripulantes caminan suave y el casco se muestra desde la partida oficial.
export const enLinea = {
  suaves: (e, yo) => e.jug.filter((_, j) => j !== yo).flatMap((p) => [[p, 'x'], [p, 'y']]),
  oficiales: (previa, oficial) => [[previa, 'casco', oficial.casco]],
};

export function crear(semilla, n) {
  const inicio = ['piloto', 'artilleria', 'electrico', 'mecanico'];
  const jug = Array.from({ length: n }, (_, j) => {
    const [x, y] = CUARTOS[inicio[j % 4]].estacion;
    return { x, y, meta: [x, y], usar: false, aguante: 100, cuarto: inicio[j % 4], hizo: 0, reparo: 0, apago: 0, tapo: 0, por: {} };
  });
  return {
    r: azar(semilla), n, paso: 0, jug, casco: 100, cascoMax: 100, energia: 100, oxigeno: 100, calor: 0, distancia: 0,
    rotos: 0, puntos: 0, nivel: 1, meteoros: [], rayos: [], chispas: [], fuegos: {}, sigue: 1,
    lluvia: 0, gravedad: 0, fuga: 0, fugaEn: null, evento: null, proxEvento: 900, apagados: 0, marcas: [], golpe: 0, activos: {}, fin: false, eventos: [], ultimo: null,
  };
}

function lanzar(e) {
  // Sale de un borde de arriba o de los lados y va hacia un punto del casco.
  const lado = e.r(); let x; let y;
  if (lado < 0.5) { x = 20 + e.r() * 320; y = -20; } else if (lado < 0.75) { x = -20; y = 40 + e.r() * 360; } else { x = ANCHO + 20; y = 40 + e.r() * 360; }
  const tx = CASCO.x + 40 + e.r() * (CASCO.w - 80); const ty = CASCO.y + 20 + e.r() * 300;
  const pasos = Math.max(90, Math.round((240 - e.nivel * 12) * (e.lluvia > 0 ? 0.75 : 1)));
  const tam = e.r() < 0.25 ? 2 : 1;
  e.meteoros.push({ id: e.sigue++, x, y, dx: (tx - x) / pasos, dy: (ty - y) / pasos, hp: tam, max: tam, tam, golpe: 0 });
}

export function incendiar(e) {
  const libres = LISTA.filter((k) => !e.fuegos[k]);
  // Al principio no más de 2 incendios a la vez; desde el nivel 4, hasta 3.
  if (!libres.length || LISTA.length - libres.length >= (e.nivel < 4 ? 2 : 3)) return;
  const k = libres[Math.floor(e.r() * libres.length)];
  e.fuegos[k] = 90; e.eventos.push({ tipo: 'fuego', cuarto: k });
}

function caminar(e, p) {
  const [mx, my] = p.meta;
  const desde = cuartoDe(p.x, p.y) || 'pasillo'; const hacia = cuartoDe(mx, my) || 'pasillo';
  let wx = mx; let wy = my;
  if (desde !== hacia) {
    if (desde !== 'pasillo' && !dentro(CUARTOS[desde], PASILLO_X, p.y)) { wx = PASILLO_X; wy = puertaY(desde); }
    else if (hacia !== 'pasillo') {
      // Por el pasillo hasta la altura de la puerta y luego derecho por la puerta.
      const py = puertaY(hacia);
      if (Math.abs(p.y - py) > 3 && !(desde !== 'pasillo' && dentro(CUARTOS[desde], PASILLO_X, py))) { wx = PASILLO_X; wy = py; }
      else { wy = py; }
    }
  }
  const v = VEL * (p.aguante < 20 ? 0.5 : 1) * (e.gravedad > 0 ? 0.55 : 1);
  p.x += Math.max(-v, Math.min(v, wx - p.x)); p.y += Math.max(-v, Math.min(v, wy - p.y));
  p.cuarto = cuartoDe(p.x, p.y) || 'pasillo';
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.eventos = []; e.ultimo = null;
  const nivel = 1 + Math.floor(e.paso / NIVEL_CADA);
  if (nivel > e.nivel) { e.nivel = nivel; e.eventos.push({ tipo: 'nivel' }); }
  // Eventos de la nave: lluvia, fuga de oxígeno o falla de gravedad.
  // Llegan cada 18 a 28 s, nunca dos juntos; en el nivel 1 todavía no falla la gravedad.
  // e.sinMeteoros: la nave va dentro de Tripulación 2, donde los meteoros llegan en oleadas por la artillería
  // (aquí no caen desde arriba ni hay lluvia); e.pausaEventos detiene los eventos durante la alerta y la oleada.
  if (e.paso >= e.proxEvento && !e.lluvia && !e.fuga && !e.gravedad && !e.pausaEventos) {
    const t = e.r(); e.evento = e.sinMeteoros ? (e.nivel < 2 || t < 0.6 ? 'fuga' : 'gravedad') : e.nivel < 2 ? (t < 0.55 ? 'lluvia' : 'fuga') : t < 0.4 ? 'lluvia' : t < 0.7 ? 'fuga' : 'gravedad';
    if (e.evento === 'lluvia') e.lluvia = 420;
    else if (e.evento === 'fuga') { e.fuga = 150; e.fugaEn = FUGAS[Math.floor(e.r() * FUGAS.length)]; }
    else e.gravedad = 500;
    e.proxEvento = e.paso + 1100 + Math.floor(e.r() * 600);
    e.eventos.push({ tipo: e.evento });
  }
  if (e.lluvia > 0) e.lluvia -= 1;
  if (e.gravedad > 0) e.gravedad -= 1;
  if (e.golpe > 0) e.golpe -= 1;
  // Lo que pidió cada quien: ir a un punto, o empezar / dejar de usar.
  for (let j = 0; j < e.n; j += 1) {
    const p = e.jug[j]; const a = acciones[j];
    if (a === USAR) p.usar = true;
    else if (a === SOLTAR) p.usar = false;
    else if (a >= MIRA && a < MIRA + COLS * FILAS) { const k = a - MIRA; p.meta = caminable((k % COLS) * CELDA + CELDA / 2, Math.floor(k / COLS) * CELDA + CELDA / 2); }
  }
  // Caminar y operar: quien está en un cuarto con USAR lo opera; si el cuarto se incendió, lo repara primero.
  const activos = {};
  e.jug.forEach((p) => {
    caminar(e, p);
    p.aguante = Math.max(0, p.aguante - (e.oxigeno <= 0 ? 0.05 : 0.012));
    if (!p.usar || !CUARTOS[p.cuarto]) return;
    if (e.fuegos[p.cuarto]) { e.fuegos[p.cuarto] -= 1; p.reparo += 1; if (e.fuegos[p.cuarto] <= 0) { delete e.fuegos[p.cuarto]; p.apago += 1; e.apagados += 1; e.eventos.push({ tipo: 'reparado', cuarto: p.cuarto }); } return; }
    activos[p.cuarto] = (activos[p.cuarto] || 0) + 1; p.hizo += 1; p.por[p.cuarto] = (p.por[p.cuarto] || 0) + 1;
    if (p.cuarto === 'comedor') p.aguante = Math.min(100, p.aguante + 0.6);
  });
  e.activos = activos;
  const luz = e.energia > 0;
  // Energía, calor y oxígeno.
  e.energia = Math.max(0, Math.min(100, e.energia - 0.012 - 0.006 * Object.keys(activos).length + (activos.electrico ? 0.22 * activos.electrico : 0)));
  e.calor = Math.max(0, Math.min(100, e.calor + 0.03 + (activos.piloto ? 0.02 : 0) - (activos.mecanico ? 0.3 * activos.mecanico : 0)));
  if (e.calor >= 100) { e.casco -= 0.012; if (e.paso % 30 === 0) e.eventos.push({ tipo: 'calor' }); }
  if (e.fuga > 0) { e.oxigeno = Math.max(0, e.oxigeno - 0.09); if (activos.trajes) { e.fuga -= activos.trajes; if (e.fuga <= 0) { e.fuga = 0; e.fugaEn = null; e.jug.forEach((q) => { if (q.usar && q.cuarto === 'trajes') q.tapo += 1; }); e.eventos.push({ tipo: 'fuga-tapada' }); } } }
  else e.oxigeno = Math.min(100, e.oxigeno + 0.05);
  if (e.oxigeno <= 0) e.casco -= 0.012;
  // Avanzar: con piloto, el doble.
  e.distancia += activos.piloto ? 2 : 1;
  // Artillería: las torretas disparan al meteoro más cercano a la nave (con radar, más rápido).
  if (activos.artilleria && luz) {
    const cada = Math.max(4, Math.round((activos.radar ? 10 : 20) / activos.artilleria));
    if (e.paso % cada === 0) {
      let mejor = null; let dist = 0;
      for (const m of e.meteoros) {
        if (m.hp <= 0 || m.y < -10) continue;
        const d = Math.abs(m.x - ANCHO / 2) + Math.abs(m.y - ALTO / 2);
        if (!mejor || d < dist) { mejor = m; dist = d; }
      }
      if (mejor) {
        const t = TORRETAS[(e.paso / cada) % 4 | 0];
        e.rayos.push({ ox: t[0], oy: t[1], x: mejor.x, y: mejor.y, vida: 6 });
        mejor.hp -= 1; mejor.golpe = 5;
        if (mejor.hp <= 0) { e.rotos += 1; e.eventos.push({ tipo: 'boom', x: mejor.x }); for (let k = 0; k < 8; k += 1) e.chispas.push({ x: mejor.x, y: mejor.y, dx: ((k * 7) % 9) - 4, dy: ((k * 5) % 9) - 4, vida: 20 }); }
      }
    }
  }
  // Meteoros nuevos y los que llegan.
  const cada = Math.max(22, Math.round((210 - e.nivel * 12) / (e.lluvia > 0 ? 2.5 : 1) / (0.8 + 0.1 * e.n)));
  if (!e.sinMeteoros && e.paso >= 120 && e.paso % cada === 0) lanzar(e);
  for (const m of e.meteoros) {
    if (m.hp <= 0) continue;
    m.x += m.dx; m.y += m.dy; if (m.golpe > 0) m.golpe -= 1;
    if (m.x > CASCO.x && m.x < CASCO.x + CASCO.w && m.y > CASCO.y && m.y < CASCO.y + CASCO.h && m.y >= CUARTOS.piloto.y - 10) {
      m.hp = 0;
      if (activos.piloto && e.r() < 0.5) { e.eventos.push({ tipo: 'esquiva', x: m.x }); continue; }
      e.casco -= 3 * m.tam; e.golpe = 14; e.eventos.push({ tipo: 'impacto', x: m.x, y: m.y, tam: m.tam });
      e.marcas.push({ x: Math.round(m.x), y: Math.round(m.y), tam: m.tam, vida: 300 });
      if (e.r() < 0.3) incendiar(e);
    }
  }
  e.meteoros = e.meteoros.filter((m) => m.hp > 0 && m.y < ALTO + 40 && m.x > -60 && m.x < ANCHO + 60);
  for (const g of e.marcas) g.vida -= 1;
  e.marcas = e.marcas.filter((g) => g.vida > 0);
  for (const r of e.rayos) r.vida -= 1;
  e.rayos = e.rayos.filter((r) => r.vida > 0);
  for (const s of e.chispas) { s.x += s.dx; s.y += s.dy; s.vida -= 1; }
  e.chispas = e.chispas.filter((s) => s.vida > 0);
  e.puntos = Math.floor(e.distancia / 20) + e.rotos * 5;
  e.ultimo = e.eventos.length ? e.eventos[e.eventos.length - 1].tipo : null;
  e.paso += 1;
  if (e.casco <= 0 || e.paso >= PASOS_MAX) { e.casco = Math.max(0, e.casco); e.fin = true; }
}

export const NOMBRE_CORTO = { piloto: 'piloto', radar: 'radar', comedor: 'comedor', electrico: 'eléctrico', trajes: 'trajes', artilleria: 'artillería', mecanico: 'reactor' };
const reloj = (pasos) => { const s = Math.floor(pasos / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function resumen(e, nombres) {
  const lineas = [`La nave aguantó ${reloj(e.paso)} y llegó al nivel ${e.nivel}.`, `${e.puntos} puntos en equipo · ${e.rotos} meteoros rotos · ${e.apagados} incendios apagados.`, ''];
  e.jug.forEach((p, j) => {
    const top = Object.entries(p.por).sort((a, b) => b[1] - a[1])[0];
    const partes = [top ? `más tiempo en ${NOMBRE_CORTO[top[0]]} (${Math.round(top[1] / 60)} s)` : 'casi no operó estaciones'];
    if (p.apago) partes.push(`apagó ${p.apago} ${p.apago === 1 ? 'incendio' : 'incendios'}`);
    if (p.tapo) partes.push(`tapó ${p.tapo} ${p.tapo === 1 ? 'fuga' : 'fugas'}`);
    lineas.push(`${nombres[j] || `Jugador ${j + 1}`}: ${partes.join(', ')}.`);
  });
  return lineas.join('\n');
}

// Lo que más urge en la nave para el jugador j (la flecha lo señala), o null si todo va bien.
export function urgente(e, j) {
  const p = e.jug[j]; if (!p) return null;
  const fuegos = LISTA.filter((k) => e.fuegos[k]);
  if (fuegos.length) return fuegos.reduce((a, b) => (Math.abs(CUARTOS[b].y - p.y) < Math.abs(CUARTOS[a].y - p.y) ? b : a));
  if (e.fuga > 0 && !e.activos.trajes) return 'trajes';
  if (p.aguante < 25) return 'comedor';
  if (e.calor > 70 && !e.activos.mecanico) return 'mecanico';
  if (e.energia < 25 && !e.activos.electrico) return 'electrico';
  if (e.lluvia > 0 && !e.activos.artilleria) return 'artilleria';
  return null;
}

// Bot de práctica: cada uno tiene su puesto; apaga incendios, tapa fugas y va a comer cuando está cansado.
const PUESTO = ['piloto', 'artilleria', 'electrico', 'mecanico'];
export function bot(e, j) {
  const p = e.jug[j];
  let destino = PUESTO[(j + (e.n === 1 ? 1 : 0)) % 4];
  const fuegos = LISTA.filter((k) => e.fuegos[k]);
  if (fuegos.length && (j % Math.max(1, Math.min(e.n, 2))) === 0) destino = fuegos[0];
  if (e.fuga > 0 && j === e.n - 1) destino = 'trajes';
  if (p.aguante < 25 || (destino !== 'comedor' && p.cuarto === 'comedor' && p.aguante < 90)) destino = 'comedor';
  if (e.calor > 80 && j === (e.n > 1 ? 1 : 0)) destino = 'mecanico';
  if (e.energia < 20 && j === 0 && e.n > 2) destino = 'electrico';
  const [ex, ey] = CUARTOS[destino].estacion;
  if (p.cuarto !== destino && (Math.abs(p.meta[0] - ex) > CELDA || Math.abs(p.meta[1] - ey) > CELDA)) {
    if ((e.paso + j * 3) % 10) return 0;
    return apuntar(ex / ANCHO, ey / ALTO);
  }
  if (!p.usar) return USAR;
  return 0;
}
