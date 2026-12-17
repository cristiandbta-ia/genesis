// Tiempo activo, regreso al día siguiente y partidas seguidas en todos los juegos.
import assert from 'node:assert/strict';
import { estadoVacio, registrarPartida, registrarEnLinea, segundosActivos, XP, TIEMPO, JUEGOS_EN_LINEA, JUEGOS_CON_XP_EN_LINEA } from '../comun/progreso.js';

const PPS = 60;
const toquesCada = (seg, total) => { const t = []; for (let p = 0; p < total * PPS; p += seg * PPS) t.push([p, 1]); return t; };
const partida = (s, fecha, minutos, toques = toquesCada(2, minutos * 60)) =>
  registrarPartida(s, { juego: 'carrera', e: { puntos: 10, paso: minutos * 60 * PPS }, modo: 'libre', fecha, hora: 12, entradas: toques });
const xpDe = (r, txt) => r.detalle.filter(([t]) => t.includes(txt)).reduce((a, [, x]) => a + x, 0);

// Segundos activos: los tramos de más de 20 s sin tocar solo cuentan 20 s.
assert.equal(segundosActivos([[0, 1], [60 * PPS, 1]], 120 * PPS), 40);
assert.equal(segundosActivos([], 20 * 60 * PPS), 20);
assert.equal(segundosActivos(toquesCada(2, 1200), 1200 * PPS), 1200);

// Día 1: 20 minutos activos = 2 bloques = 10 XP. Sin tocar nada no da tiempo.
let s = estadoVacio();
assert.equal(xpDe(partida(s, '2026-12-16', 20), 'min activos'), 10);
assert.equal(xpDe(partida(s, '2026-12-16', 20, []), 'min activos'), 0);
// Una partida de 9 minutos no llega a un bloque.
assert.equal(xpDe(partida(s, '2026-12-16', 9), 'min activos'), 0);

// Día 2, mismo juego: bono pequeño por volver y los primeros 20 minutos valen doble.
let r = partida(s, '2026-12-17', 30);
assert.equal(xpDe(r, 'Volviste'), XP.regreso);
assert.equal(xpDe(r, 'min activos'), 5 * 2 + 5 * 2 + 5); // 2 bloques dobles + 1 normal
r = partida(s, '2026-12-17', 20);
assert.equal(xpDe(r, 'Volviste'), 0); // el bono es una vez al día
assert.equal(xpDe(r, 'min activos'), 10); // el doble ya se usó

// Tope: 3 horas al día. 10 partidas de 20 min el mismo día dan 18 bloques (90 XP) y luego nada.
s = estadoVacio(); let total = 0;
for (let k = 0; k < 10; k += 1) total += xpDe(partida(s, '2026-12-20', 20), 'min activos');
assert.equal(total, (TIEMPO.topeDia / TIEMPO.bloque) * XP.tiempo);
assert.equal(s.tiempoDia.segundos, TIEMPO.topeDia);

// Juegos en línea: también cuentan las partidas seguidas, el regreso y el tiempo.
s = estadoVacio(); let seguidas = 0;
for (let k = 0; k < 5; k += 1) { r = registrarEnLinea(s, { juego: 'galactica', personas: 2, segundos: 600, fecha: '2026-12-16', hora: 12 }); seguidas += xpDe(r, 'seguidas'); }
assert.equal(seguidas, XP.seguidas5);
assert.equal(s.cont.seguidas5, 1);
r = registrarEnLinea(s, { juego: 'galactica', personas: 2, segundos: 600, fecha: '2026-12-17', hora: 12 });
assert.equal(xpDe(r, 'Volviste'), XP.regreso);
assert.equal(xpDe(r, 'min activos'), 10);
// Cambiar de juego reinicia las seguidas.
registrarPartida(s, { juego: 'salto', e: { puntos: 1, paso: 60 }, modo: 'libre', fecha: '2026-12-17', hora: 12, entradas: [] });
assert.deepEqual(s.seguidas, { juego: 'salto', n: 1 });

// Todos los juegos en línea, en equipo y 1 vs 1 dan XP (también La nave, que no tiene logros propios).
for (const j of [...JUEGOS_EN_LINEA, 'nave']) {
  assert.ok(JUEGOS_CON_XP_EN_LINEA.includes(j), `${j} no da XP`);
  const r2 = registrarEnLinea(estadoVacio(), { juego: j, personas: 2, segundos: 0, fecha: '2026-12-16', hora: 12 });
  assert.ok(r2.xp >= XP.enLinea, `${j} da ${r2.xp} XP`);
}

// Practicar solo contra la máquina también da XP por partida.
{ const r3 = registrarEnLinea(estadoVacio(), { juego: 'rebote', personas: 1, segundos: 0, fecha: '2026-12-16', hora: 12 });
  assert.equal(r3.detalle.find(([t]) => t.startsWith('Práctica'))[1], XP.practica); }

// Ajedrez practicando solo: 5 seguidas dan el bono y una partida larga da XP por minutos.
{ const s4 = estadoVacio(); let seg = 0, min = 0;
  for (let k = 0; k < 5; k += 1) { const r4 = registrarEnLinea(s4, { juego: 'ajedrez', personas: 1, segundos: 30 * 60, fecha: '2026-12-16', hora: 12 }); seg += xpDe(r4, 'seguidas'); min += xpDe(r4, 'min activos'); }
  assert.equal(seg, XP.seguidas5); assert.equal(min, 5 * 3 * XP.tiempo); }

// Querencia manda tramos de 5 min: sin práctica ni seguidas por tramo; cada 2 tramos = 10 min = 5 XP.
{ const s5 = estadoVacio(); let xpT = 0;
  for (let k = 0; k < 12; k += 1) { const r5 = registrarEnLinea(s5, { juego: 'querencia', personas: 1, segundos: 300, fecha: '2026-12-16', hora: 12 });
    assert.equal(xpDe(r5, 'Práctica') + xpDe(r5, 'seguidas'), 0); xpT += xpDe(r5, 'min activos'); }
  assert.equal(xpT, 6 * XP.tiempo); assert.equal(s5.porJuego.querencia.partidas, 1); }

console.log('tiempo ok · 5 XP por 10 min, tope 3 h, doble al volver, seguidas en todos los juegos');
