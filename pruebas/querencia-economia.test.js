// Querencia, tanda 4 (21 dic): economía por paquetes, barco, agua, electricidad, plaza, calabazas y pausa.
import assert from 'node:assert/strict';
import * as L from '../multi/querencia/logica.js';
let seed = 7; L.setRandom(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
const nueva = lv => { const s = L.newGame(0); s.level = lv; s.coins = 99999; return s; };

// Trigo, caña y maíz dan 2 por parcela; la fresa 3. Si no cabe todo, lo demás espera en la parcela.
{ const s = nueva(5), p = s.ents.find(e => e.type === 'parcela' && !e.crop);
  L.plant(s, p.id, 'maiz'); p.prog = 1; const r = L.harvest(s, p.id); assert.equal(r.n, 2); assert.equal(s.inv.maiz, 2);
  L.plant(s, p.id, 'fresa'); p.prog = 1; s.inv.trigo = L.cap(s) - L.invCount(s) - 1 + (s.inv.trigo || 0); const r2 = L.harvest(s, p.id); assert.equal(r2.n, 1); assert.ok(r2.partial); assert.equal(p.crop, 'fresa');
  s.inv.trigo = 0; const r3 = L.harvest(s, p.id); assert.equal(r3.n, 2); assert.equal(p.crop, null); assert.equal(s.inv.fresa, 3); }
// Lo empacado ocupa un lugar por cada 12: 13 huevos son 2 lugares.
{ const s = nueva(5); s.inv = { huevo: 13, pan: 12, trigo: 3 }; assert.equal(L.invCount(s), 2 + 1 + 3); assert.equal(L.roomFor(s, 'huevo'), (L.cap(s) - 6) * 12 + 11); }
// Recetas por tanda: 2 trigo dan 4 harinas, 4 harinas dan 6 panes, 4 harinas de maíz dan 12 tortillas.
{ const s = nueva(6); const m = s.ents.find(e => e.type === 'molino'); m.broken = false; s.inv = { trigo: 2, maiz: 2 };
  assert.ok(L.queueRecipe(s, m.id, 'harina').ok); assert.ok(L.queueRecipe(s, m.id, 'harina_maiz').ok); m.queue.forEach(q => q.wait = false);
  for (let k = 0; k < 200; k++) L.tick(s, 1); L.collectGoods(s, m.id); assert.equal(s.inv.harina, 4); assert.equal(s.inv.harina_maiz, 4);
  assert.ok(L.queueRecipe(s, m.id, 'tortillas').ok); m.queue.forEach(q => q.wait = false); for (let k = 0; k < 100; k++) L.tick(s, 1); L.collectGoods(s, m.id); assert.equal(s.inv.tortillas, 12); }
// Electricidad: el doble por tanda; cada mañana del juego cobra el recibo, y sin dinero ese día trabaja sin luz.
{ const s = nueva(8); const m = s.ents.find(e => e.type === 'molino'); m.broken = false; assert.ok(L.buyLuz(s, 'molino').ok);
  s.inv = { trigo: 2 }; L.queueRecipe(s, m.id, 'harina'); m.queue[0].wait = false; for (let k = 0; k < 100; k++) L.tick(s, 1); L.collectGoods(s, m.id); assert.equal(s.inv.harina, 8);
  s.coins = 5; s.day = .999; L.tick(s, 1); assert.equal(s.luz.off, true); assert.equal(s.coins, 5);
  s.coins = 100; s.day = .999; L.tick(s, 1); assert.equal(s.luz.off, false); assert.equal(s.coins, 100 - L.LUZ.molino.bill); }
// Tienda por paquete: cada paquete es un lugar del estante y se vende completo.
{ const s = nueva(7); const t = s.ents.find(e => e.type === 'tienda'); t.broken = false; s.inv = { pan: 30 };
  assert.ok(L.shopPut(s, 'pan', 30).ok); assert.equal(L.shopUnits(s), 3); }
// Pedidos de lo empacado: media docena o docena.
{ const s = nueva(7); s.ents.find(e => e.type === 'molino').broken = false; let vistos = 0;
  for (let n = 0; n < 40; n++) { s.town = []; s.townWait = []; s.townSent = []; L.addXp(s, L.xpFor(s.level)); // al subir de nivel se llenan los pedidos del pueblo
    for (const o of s.town) for (const [k, q] of Object.entries(o.items)) if (L.packOf(k) > 1) { vistos++; assert.ok(q % 6 === 0, `${k} ×${q}`); } }
  assert.ok(vistos > 0, 'hubo pedidos de lo empacado'); }
// El barco no pide lo que vende en la misma visita, y siempre trae 2 insumos básicos.
{ for (let n = 0; n < 60; n++) { const s = nueva(6); s.pier.broken = false; s.ship.n = 3; s.ship.phase = 'fuera'; s.ship.t = L.SHIP.away; L.tick(s, .01);
    const vende = s.ship.market.map(o => L.MARKET.find(m => m.id === o.id)); assert.ok(vende.filter(m => m.basic).length >= 2);
    for (const r of s.ship.order.rows) assert.ok(!vende.some(m => m.kind === 'item' && m.k === r.k), `pide ${r.k} y lo vende`); } }
// Adornos del barco: tope de 3 por tipo, contando los colocados y los guardados.
{ const s = nueva(6); s.tokens.boya = 3; s.ship.phase = 'atracado'; s.ship.market = [{ id: 'boya', sold: false }]; assert.equal(L.buyMarket(s, 'boya').ok, false); }
// Agua: tinaco al doble de ritmo y +2 por depósito de agua; depósito con 4 cubetas, hasta 2.
{ const s = nueva(6); const w0 = L.waterMax(s); assert.ok(L.place(s, 'deposito', -20, -18, 0).ok); assert.equal(L.waterMax(s), w0 + 4);
  assert.ok(L.place(s, 'tinaco', -17, -18, 0).ok); assert.equal(L.waterMax(s), w0 + 4 + 2 + 2); assert.ok(L.waterEvery(s) < L.WATER_REFILL / 2 + 1e-9);
  assert.ok(L.place(s, 'deposito', -14, -18, 0).ok); assert.match(L.buyCheck(s, 'deposito'), /Máximo 2/); }
// Granja más grande y plaza de eventos fuera de lo que ya podías construir.
{ const s = nueva(1); assert.ok(L.inZone(-21, -18)); assert.ok(L.inZone(19, -18)); assert.ok(!L.inZone(-18, -6), 'la plaza no se construye');
  for (let i = -14; i < 14; i++) for (let j = -13; j <= 0; j++) assert.ok(!L.inPlaza(i, j), 'la plaza no pisa la zona vieja');
  assert.match(L.repairPlaza(s).msg, /nivel 5 o al minuto 35/); s.now = 2100; assert.ok(L.repairPlaza(s).ok); }
// Pausa: nada avanza.
{ const s = nueva(3); L.setPausa(s, true); const n0 = s.now, d0 = s.day; for (let k = 0; k < 50; k++) L.tick(s, 1); assert.equal(s.now, n0); assert.equal(s.day, d0); L.setPausa(s, false); L.tick(s, 1); assert.ok(s.now > n0); }
// Una granja de la versión 4 sube a la 5 sin perder nada.
{ const s = nueva(6); s.v = 4; delete s.plaza; delete s.luz; delete s.pausa; s.fest.stage = 'hecho'; const ents = s.ents.length; const t = L.leerPartida(JSON.stringify({ S: s, at: 1 }));
  assert.equal(t.S.v, 5); assert.equal(t.S.ents.length, ents); assert.equal(t.S.plaza.broken, false); assert.equal(t.S.pausa, false); }
// Calabazas: el girasol maduro (doble con abejas) la agranda mientras crece; rodeada de calabazas, se achica. El tamaño se fija al madurar.
{ const prom = (vecino) => { let h = 0; const N = 300; for (let k = 0; k < N; k++) { const s = nueva(6); s.ents = s.ents.filter(e => e.type !== 'parcela');
    const c = { id: s.nextId++, type: 'parcela', i: 0, j: -5, rot: 0, crop: null, prog: 0, watered: false }; s.ents.push(c);
    for (const [di, dj] of vecino) s.ents.push({ id: s.nextId++, type: 'parcela', i: di, j: -5 + dj, rot: 0, crop: vecino === CERCA ? 'calabaza' : 'girasol', prog: vecino === CERCA ? .2 : 1, watered: false });
    L.plant(s, c.id, 'calabaza'); for (let t = 0; t < 4000 && c.prog < 1; t += 5) L.tick(s, 5); assert.ok(c.cal.done); h += c.cal.h; } return h / N; };
  const SOL = [[1, 0]], CERCA = [[1, 0], [-1, 0], [0, 1]]; const g = prom(SOL), ch = prom(CERCA); assert.ok(g > ch * 1.5, `girasol ${g.toFixed(1)} cm, rodeada ${ch.toFixed(1)} cm`); }
console.log('querencia-economia ok · 2 por parcela, paquetes de 12, tandas, luz, tienda, barco, agua, plaza, pausa, v4→v5 y calabazas');
