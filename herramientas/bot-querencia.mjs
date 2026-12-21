// Bot de Querencia: juega 20 granjas con 3 perfiles y mide en qué minuto llega a cada nivel y cuánto gana.
// Sirve para comparar la economía antes y después de un cambio. Uso: node herramientas/bot-querencia.mjs
import * as L from '../multi/querencia/logica.js';
const seedRand = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
function freeSpot(s, type) {
  const occ = L.occupied(s), [w, d] = L.footprint(type, 0);
  for (let j = 0; j >= -13; j--) for (let i = -13; i < 13; i++) {
    let ok = true;
    for (let a = 0; a < w && ok; a++) for (let b = 0; b < d && ok; b++) if (!L.inZone(i + a, j + b) || occ.has((i + a) + ',' + (j + b))) ok = false;
    if (ok) return [i, j];
  }
  return null;
}
function needs(s) { // productos que piden los pedidos y el barco
  const n = {};
  for (const o of [...s.town, ...s.shop]) for (const [k, q] of Object.entries(o.items)) n[k] = (n[k] || 0) + q;
  if (s.fest.stage === 'mision') for (const [k, q] of Object.entries(L.FEST.need)) n[k] = (n[k] || 0) + Math.max(0, q - (s.fest.given[k] || 0));
  if (s.receta?.stage === 'aqui') n.huevo = (n.huevo || 0) + L.RECETA.eggs - s.receta.eggs;
  if (s.ship.order && s.ship.phase !== 'fuera') for (const r of s.ship.order.rows) if (!r.loaded && !r.sent) n[r.k] = (n[r.k] || 0) + r.q;
  return n;
}
const seen = new Map();
function expand(s, N) { // lo que piden también pide sus ingredientes
  for (let pass = 0; pass < 3; pass++) for (const [k, q] of Object.entries({ ...N })) { const R = L.RECIPES[k]; if (!R) continue; const short = Math.max(0, q - (s.inv[k] || 0)); for (const [n, m] of Object.entries(R.needs)) N[n] = Math.max(N[n] || 0, Math.ceil(short / (R.n || 1)) * m); }
  return N;
}
function step(s, prof) {
  for (const o of [...s.town]) { if (!seen.has(o.id)) seen.set(o.id, s.now); if (s.now - seen.get(o.id) > 300) L.discardTown(s, o.id); }
  let taps = 0; const A = r => { if (r && r.ok) taps++; return r; };
  const plots = s.ents.filter(e => e.type === 'parcela');
  for (const p of plots) if (p.crop && p.prog >= 1) { const r = L.harvest(s, p.id); if (!r.ok) break; taps++; }
  for (const e of s.ents) { if (L.ANIMALS[e.type] && !e.broken && e.ready) A(L.collectEggs(s, e.id)); if (e.done?.length) A(L.collectGoods(s, e.id)); }
  if (s.pier.broken && s.level >= 2 && s.coins >= L.PIER.cost) A(L.repairPier(s));
  if (s.plaza?.broken && L.plazaReady(s) && s.coins >= L.PLAZA.cost + 30) A(L.repairPlaza(s));
  for (const k of ['molino', 'panaderia', 'casa']) if (L.LUZ && !s.luz?.has?.[k] && s.level >= L.LUZ.lv && s.coins > L.LUZ[k].cost + 300) A(L.buyLuz(s, k));
  if (s.ship.phase === 'atracado') s.ship.order.rows.forEach((r, k) => A(L.loadShip(s, k)));
  for (const o of [...s.town]) A(L.deliverTown(s, o.id));
  for (const o of [...s.shop]) A(L.deliverShop(s, o.id));
  { const t = s.ents.find(e => e.type === 'tienda'); if (t?.broken && s.level >= 7 && s.coins >= 300) A(L.repair(s, t.id)); if (t && !t.broken) for (const k of Object.keys(s.inv)) if (L.isOrg(k)) A(L.shopPut(s, k, 99)); }
  if (s.receta?.stage === 'aqui') { const g = s.ents.find(e => e.type === 'gallinero' && !e.broken); if (!s.receta.paid) A(L.recetaPay(s)); A(L.recetaEggs(s)); if (g && g.hens > 1) A(L.recetaHen(s)); if (g && s.receta.hens < L.RECETA.hens && s.coins >= L.ANIMALS.gallinero.price + 10) A(L.buyHen(s, g.id)); }
  for (const k of Object.keys(L.FEST.need)) if (s.fest.stage === 'mision' && s.ents.some(e => e.type === 'panaderia')) A(L.festGive(s, k));
  for (const e of s.ents) if (L.PRODUCERS[e.type] && e.ready) A(L.collectProd(s, e.id));
  for (const e of s.ents) if (e.type === 'estanque') { if (e.fish > L.FISH.min) A(L.collectFish(s, e.id)); if (e.prog === null) A(L.feedFish(s, e.id)); }
  if (!s.up.carretilla && s.coins > L.CARRETILLA.cost + 150) A(L.buyCarretilla(s));
  if (s.ship.phase === 'atracado' && s.ship.market) for (const o of s.ship.market) { const M = L.MARKET.find(m => m.id === o.id); if (M.kind === 'up' && !o.sold && s.coins > (M.coins || 0) + 200) A(L.buyMarket(s, o.id)); }
  for (const e of s.ents) if (e.broken && s.level >= L.TYPES[e.type].lv && s.coins >= L.TYPES[e.type].repair) A(L.repair(s, e.id));
  for (const t of ['panaderia', 'casita', 'deposito', 'tinaco', 'establo', 'colmena', 'queseria', 'estanque', 'tienda', 'manzano', 'naranjo', 'corral']) if (!L.buyCheck(s, t) && s.coins >= L.TYPES[t].cost + 40) { const sp = freeSpot(s, t); if (sp) A(L.place(s, t, ...sp, 0)); }
  const N = expand(s, needs(s));
  while (plots.length < L.maxPlots(s.level) && s.coins >= L.plotCost(plots.length) + 25) { const sp = freeSpot(s, 'parcela'); if (!sp) break; const r = A(L.place(s, 'parcela', ...sp, 0)); if (!r.ok) break; plots.push(r.ent); }
  for (const e of s.ents) if (L.ANIMALS[e.type] && !e.broken && (s.inv[L.ANIMALS[e.type].food] || 0) > (N[L.ANIMALS[e.type].food] || 0)) A(L.feed(s, e.id));
  for (const e of s.ents) if (L.MAKERS_AT[e.type] && !e.broken) {
    const recs = Object.entries(L.RECIPES).filter(([k, r]) => r.at === e.type && r.lv <= s.level).sort((a, b) => (N[b[0]] || 0) - (N[a[0]] || 0) || L.GOODS[b[0]].price - L.GOODS[a[0]].price);
    for (const [k] of recs) { if (e.type === 'molino' && (s.inv.trigo || 0) - 3 < (N.trigo || 0) && !(N.harina || prof.alwaysMill)) continue; A(L.queueRecipe(s, e.id, k)); }
  }
  // sembrar: lo que piden primero, si no lo de más valor por segundo (o por visita si es casual)
  const have = k => (s.inv[k] || 0) + plots.filter(p => p.crop === k).length;
  const crops = Object.keys(L.CROPS).filter(k => L.CROPS[k].lv <= s.level);
  for (const p of plots) if (!p.crop) {
    let best = crops.find(k => (N[k] || 0) > have(k) && s.coins >= L.CROPS[k].seed);
    if (!best && s.ents.some(e => e.type === 'molino' && !e.broken) && have('trigo') < 9) best = 'trigo';
    if (!best && (s.ents.some(e => e.type === 'establo') || s.ents.some(e => e.type === 'estanque')) && have('maiz') < 6) best = 'maiz';
    if (!best && s.level >= 3 && s.ents.some(e => e.type === 'casa' && s.level >= 7) && have('cana') < 4 && s.coins >= 1) best = 'cana';
    if (!best) best = crops.filter(k => s.coins >= L.CROPS[k].seed).sort((a, b) => prof.score(b) - prof.score(a))[0];
    if (best) A(L.plant(s, p.id, best));
  }
  for (const p of plots) if (p.crop && p.prog < 1 && !p.watered && (prof.water || L.CROPS[p.crop].thirsty)) A(L.water(s, p.id));
  const gr = s.ents.find(e => e.type === 'granero'); if (s.level >= 3 && (s.inv.cana || 0) >= 2 && (s.inv.azucar || 0) < 4) A(L.queueRecipe(s, gr.id, 'azucar'));
  for (const e of s.ents) if (L.ANIMALS[e.type] && !e.broken && s.coins > 160 + L.ANIMALS[e.type].price) A(L.buyHen(s, e.id));
  if (L.invCount(s) > L.cap(s) * .8) A(L.upgradeBarn(s));
  // vender lo que sobra
  if (L.invCount(s) > L.cap(s) * .6) for (const [k, q] of Object.entries({ ...s.inv })) { const keep = (N[k] || 0) + (k === 'trigo' ? 9 : k === 'maiz' || k === 'leche' ? 6 : k === 'harina' || k === 'huevo' ? 4 : 0); if (q > keep) A(L.sell(s, k, q - keep)); }
  // decorar con lo que sobra
  if (s.coins > 260) for (const t of ['frutal', 'banca', 'farol', 'macetas', 'espantapajaros']) { if (!L.buyCheck(s, t) && s.coins > 220) { const sp = freeSpot(s, t); if (sp) A(L.place(s, t, ...sp, 0)); } }
  for (const t of ['fuente', 'estatua']) if (!L.buyCheck(s, t)) { const sp = freeSpot(s, t); if (sp) A(L.place(s, t, ...sp, 0)); }
  return taps;
}
const PROFILES = {
  activo: { name: 'Activo (juega 3 h seguidas)', water: true, every: 3, sessions: [[0, 10800]], score: k => L.CROPS[k].price / L.CROPS[k].time },
  medio: { name: 'Medio (3 ratos de 15 min en 3 h)', water: true, every: 4, sessions: [[0, 900], [4500, 5400], [9000, 9900]], score: k => L.CROPS[k].price / L.CROPS[k].time },
  casual: { name: 'Casual (2 min cada 30 min, 6 h)', water: false, every: 5, sessions: Array.from({ length: 12 }, (_, k) => [k * 1800, k * 1800 + 120]), score: k => L.CROPS[k].price - L.CROPS[k].seed },
};
function run(prof, seed) {
  L.setRandom(seedRand(seed));
  const s = L.newGame(0), lv = { 1: 0 }, mile = {};
  let taps = 0, t = 0; const end = prof.sessions.at(-1)[1];
  while (t < end) {
    const playing = prof.sessions.some(([a, b]) => t >= a && t < b);
    if (playing) taps += step(s, prof);
    const dt = playing ? prof.every : 10; if (playing || process.env.ADELANTO) L.tick(s, dt); t += dt; // desde la v5 la granja no avanza cerrada (ADELANTO=1 mide como antes)
    for (const e of s.events) if (e.type === 'nivel') lv[e.level] = t;
    s.events.length = 0;
    for (const e of s.ents) { if (!e.broken && (e.type === 'gallinero' || e.type === 'molino') && !mile[e.type]) mile[e.type] = t; if (['panaderia', 'establo', 'queseria'].includes(e.type) && !mile[e.type]) mile[e.type] = t; }
    if (!s.pier.broken && !mile.muelle) mile.muelle = t;
    if (s.fest.stage === 'hecho' && !mile.festival) mile.festival = t;
    if (s.receta?.stage === 'hecho' && !mile.recetario) mile.recetario = t;
    for (const x of ['casita']) if (s.ents.some(e => e.type === x) && !mile[x]) mile[x] = t;
    if (L.shopOpen(s) && !mile.tienda) mile.tienda = t;
    if (s.stats.ships && !mile.barco) mile.barco = t;
  }
  return { s, lv, mile, taps };
}
const mm = x => x === undefined ? '—' : (x / 60).toFixed(1);
for (const [k, prof] of Object.entries(PROFILES)) {
  const R = Array.from({ length: Number(process.env.N || 20) }, (_, i) => run(prof, 1000 + i));
  const avg = f => { const v = R.map(f).filter(x => x !== undefined); return v.length < R.length / 2 ? undefined : v.reduce((a, b) => a + b, 0) / v.length; };
  console.log(`\n## ${prof.name}`);
  console.log('Nivel alcanzado (min promedio): ' + [2, 3, 4, 5, 6, 7, 8, 10, 12, 15].map(l => `N${l} ${mm(avg(r => r.lv[l]))}`).join(' · '));
  console.log('Hitos (min): ' + ['gallinero', 'molino', 'muelle', 'barco', 'recetario', 'panaderia', 'festival', 'casita', 'establo', 'queseria', 'tienda'].map(m => `${m} ${mm(avg(r => r.mile[m]))}`).join(' · '));
  const f = R[0].s;
  console.log(`Final (promedio): nivel ${avg(r => r.s.level).toFixed(1)}, monedas ganadas ${Math.round(avg(r => r.s.stats.coinsEarned))}, pedidos ${avg(r => r.s.stats.orders).toFixed(1)}, barcos ${avg(r => r.s.stats.ships).toFixed(1)}, doradas ${avg(r => r.s.stats.golden).toFixed(1)}, estrellas ${avg(r => r.s.stars).toFixed(1)}, parcelas ${avg(r => r.s.ents.filter(e => e.type === 'parcela').length).toFixed(1)}, encanto ${avg(r => L.charm(r.s)).toFixed(1)}, toques ${Math.round(avg(r => r.taps))}`);
}
