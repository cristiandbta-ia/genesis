// Lógica de la granja: estado, economía y acciones. Sin gráficos: la usan el juego y la simulación.

export const CROPS = {
  trigo:     { name: 'Trigo',     seed: 1, time: 30,  price: 2,  n: 2, xp: 1, lv: 1, col: '#f2c14e' },
  zanahoria: { name: 'Zanahoria', seed: 2, time: 60,  price: 6,  xp: 1, lv: 1, col: '#f08a2c' },
  col:       { name: 'Col',       seed: 4, time: 120, price: 11, xp: 2, lv: 2, col: '#8fd16a' },
  maiz:      { name: 'Maíz',      seed: 3, time: 90,  price: 6,  n: 2, xp: 1, lv: 3, col: '#f5d547' },
  espinaca:  { name: 'Espinaca',  seed: 2, time: 75,  price: 7,  xp: 1, lv: 3, col: '#3f9b3a' },
  cana:      { name: 'Caña de azúcar', seed: 1, time: 45, price: 3, n: 2, xp: 1, lv: 4, col: '#9bcf5a', thirsty: true },
  fresa:     { name: 'Fresa',     seed: 7, time: 240, price: 11, n: 3, xp: 3, lv: 4, col: '#e8384f' },
  girasol:   { name: 'Girasol',   seed: 6, time: 180, price: 17, xp: 3, lv: 4, col: '#ffd23f', bloom: true },
  calabaza:  { name: 'Calabaza',  seed: 9, time: 300, price: 28, xp: 4, lv: 5, col: '#f28c28' },
  lavanda:   { name: 'Lavanda',   seed: 3, time: 100, price: 9,  xp: 2, lv: 5, col: '#9b7fd1', bloom: true },
  flor:      { name: 'Flores',    seed: 3, time: 100, price: 9,  xp: 2, lv: 6, col: '#ff7aa8', bloom: true },
};
export const GOODS = {
  huevo:  { name: 'Huevo',          price: 9,  xp: 2,  col: '#fff4dc', pack: 12 },
  harina: { name: 'Harina',         price: 3,  xp: .75, col: '#f3ead8' },
  harina_maiz: { name: 'Harina de maíz', price: 5, xp: .75, col: '#f5d98a' },
  azucar: { name: 'Azúcar',         price: 10, xp: 2,  col: '#ffffff' },
  pan:    { name: 'Pan',            price: 4.5, xp: 1, col: '#d99a4e', org: 1, pack: 12 },
  pastel: { name: 'Pastel',         price: 58, xp: 9,  col: '#ff9fb8', org: 1 },
  pay:    { name: 'Pay de calabaza', price: 92, xp: 12, col: '#e9873a', org: 1 },
  leche:  { name: 'Leche',          price: 16, xp: 3,  col: '#ffffff' },
  mantequilla: { name: 'Mantequilla', price: 50, xp: 6, col: '#ffe48a', org: 1 },
  queso:  { name: 'Queso',          price: 69, xp: 9,  col: '#ffc94a', org: 1 },
  tarta:  { name: 'Tarta de fresa', price: 118, xp: 15, col: '#ff6f8e', org: 1 },
  miel:   { name: 'Miel',           price: 20, xp: 3,  col: '#f2a71b' },
  pescado: { name: 'Pescado',       price: 34, xp: 4,  col: '#9fb6c8' },
  lana:   { name: 'Lana',           price: 30, xp: 4,  col: '#f7f3ea' },
  manzana: { name: 'Manzana',       price: 12, xp: 2,  col: '#d9473f' },
  naranja: { name: 'Naranja',       price: 14, xp: 2,  col: '#f5961f' },
  uva:    { name: 'Uva',            price: 16, xp: 2,  col: '#8e44ad' },
  canela: { name: 'Canela',         price: 26, xp: 1,  col: '#a0522d', rare: 1 },
  vainilla: { name: 'Vainilla',     price: 30, xp: 1,  col: '#e8d7a8', rare: 1 },
  tortillas: { name: 'Tortillas de maíz', price: 2.75, xp: .5, col: '#f0d27a', org: 1, pack: 12 },
  galletas: { name: 'Galletas', price: 10, xp: 1, col: '#d99a4e', org: 1, pack: 12 },
  palomitas: { name: 'Palomitas dulces', price: 9.5, xp: 1, col: '#fff1c2', org: 1, pack: 12 },
  ensalada: { name: 'Ensalada fresca', price: 50, xp: 6, col: '#7fd36b', org: 1 },
  pastel_zanahoria: { name: 'Pastel de zanahoria', price: 62, xp: 8, col: '#e89a4e', org: 1 },
  pastel_maiz: { name: 'Pastel de maíz', price: 64, xp: 8, col: '#f5d547', org: 1 },
  mermelada_manzana: { name: 'Mermelada de manzana', price: 66, xp: 7, col: '#d9473f', org: 1 },
  mermelada_fresa: { name: 'Mermelada de fresa', price: 70, xp: 8, col: '#e8384f', org: 1 },
  dulce_leche: { name: 'Dulce de leche', price: 56, xp: 7, col: '#b8763a', org: 1 },
  jugo_naranja: { name: 'Jugo de naranja', price: 63, xp: 7, col: '#f5961f', org: 1 },
  jugo_uva: { name: 'Jugo de uva', price: 72, xp: 8, col: '#8e44ad', org: 1 },
  pan_mantequilla: { name: 'Pan con mantequilla', price: 100, xp: 12, col: '#e9b45a', org: 1 },
  flan:   { name: 'Flan de vainilla', price: 112, xp: 12, col: '#f2c46a', org: 1 },
  pay_manzana: { name: 'Pay de manzana con canela', price: 107, xp: 13, col: '#c97a3a', org: 1 },
};
export const ITEMS = { ...CROPS, ...GOODS };
export const RECIPES = {
  azucar: { at: 'molino',    needs: { cana: 2 },                             time: 30,  lv: 4 }, // la caña se muele en el molino
  harina: { at: 'molino',    needs: { trigo: 2 },                            time: 60,  lv: 3, n: 4, xp: 3 },
  harina_maiz: { at: 'molino', needs: { maiz: 2 },                          time: 60,  lv: 5, n: 4, xp: 3 },
  tortillas: { at: 'molino', needs: { harina_maiz: 4 },                     time: 60,  lv: 5, n: 12, xp: 6 },
  galletas: { at: 'panaderia', needs: { harina: 2, huevo: 2, azucar: 2 },    time: 90,  lv: 6, n: 6, xp: 6 },
  palomitas: { at: 'casa',    needs: { maiz: 4, azucar: 2 },                 time: 45,  lv: 7, n: 6, xp: 6 },
  pan:    { at: 'panaderia', needs: { harina: 4 },                           time: 90,  lv: 4, n: 6, xp: 6 },
  pastel: { at: 'panaderia', needs: { harina: 2, huevo: 2, azucar: 1 },                 time: 150, lv: 4 },
  pay:    { at: 'panaderia', needs: { harina: 1, huevo: 1, calabaza: 1 },    time: 180, lv: 6 },
  tarta:  { at: 'panaderia', needs: { harina: 1, fresa: 3, leche: 1 },       time: 240, lv: 11 },
  pay_manzana: { at: 'panaderia', needs: { manzana: 2, harina: 1, azucar: 1, canela: 1 }, time: 240, lv: 14 },
  mantequilla: { at: 'queseria', needs: { leche: 2 },                        time: 120, lv: 8 },
  queso:  { at: 'queseria',  needs: { leche: 3 },                            time: 200, lv: 10 },
  ensalada: { at: 'casa', needs: { col: 1, zanahoria: 1, espinaca: 2 },      time: 60,  lv: 7 },
  pastel_zanahoria: { at: 'casa', needs: { harina: 2, zanahoria: 2, azucar: 1, huevo: 1 }, time: 150, lv: 7 },
  pastel_maiz: { at: 'casa', needs: { harina: 2, maiz: 3, azucar: 1, huevo: 1 }, time: 150, lv: 7 },
  mermelada_manzana: { at: 'casa', needs: { manzana: 3, azucar: 1 },         time: 120, lv: 8 },
  dulce_leche: { at: 'casa', needs: { leche: 2, azucar: 1 },                 time: 120, lv: 8 },
  mermelada_fresa: { at: 'casa', needs: { fresa: 3, azucar: 1 },             time: 120, lv: 9 },
  jugo_naranja: { at: 'casa', needs: { naranja: 3 },                         time: 60,  lv: 9 },
  pan_mantequilla: { at: 'casa', needs: { pan: 6, mantequilla: 1 },          time: 60,  lv: 10 },
  jugo_uva: { at: 'casa',     needs: { uva: 3 },                             time: 60,  lv: 11 },
  flan:   { at: 'casa',       needs: { huevo: 2, leche: 1, azucar: 1, vainilla: 1 }, time: 180, lv: 13 },
};
// Animales: comen un insumo y dan un producto. Usan los campos hens (cuántos) y eggs (avance de cada uno).
export const ANIMALS = {
  gallinero: { food: 'trigo', out: 'huevo', time: 90,  price: 40,  max: 12, early: 6, earlyLv: 5, one: 'gallina', many: 'gallinas', start: 2 },
  establo:   { food: 'maiz',  out: 'leche', time: 120, price: 90,  max: 4, early: 2, earlyLv: 8, one: 'vaca',    many: 'vacas',    start: 2 },
  corral:    { food: 'trigo', out: 'lana',  time: 180, price: 110, max: 4, early: 2, earlyLv: 14, one: 'oveja', many: 'ovejas',   start: 2 },
};
// Lo que da fruto solo: árboles y colmenas
export const PRODUCERS = {
  colmena: { out: 'miel',    time: 150, n: 1, max: 6 },
  manzano: { out: 'manzana', time: 200, n: 3, max: 6 },
  naranjo: { out: 'naranja', time: 220, n: 3, max: 6 },
  vid:     { out: 'uva',     time: 240, n: 3, max: 6 },
};
export const FISH = { start: 3, min: 8, max: 20, time: 180, perFood: 3 }; // estanque: comen maíz, crían y solo se vende lo que pasa del mínimo
export const EGG_TIME = 90, HEN_PRICE = 40, HEN_MAX = 12, QUEUE_MAX = 3;
export const BARN = [{ cap: 50 }, { cap: 100, cost: 80, lv: 2 }, { cap: 200, cost: 260, lv: 5 }, { cap: 300, cost: 700, lv: 12 }, { cap: 400, cost: 1200, lv: 15 }];
export const MAKERS_AT = { molino: 1, panaderia: 1, queseria: 1, casa: 1, granero: 1 };
const ANIMALS_OUT = new Set(['huevo', 'leche', 'lana', 'miel', 'manzana', 'naranja', 'uva', 'pescado']);
export const CLEANS = { gallinero: 1, establo: 1, colmena: 1, estanque: 1, corral: 1 };

// Tipos de objetos que se colocan en la cuadrícula
export const TYPES = {
  casa:      { name: 'Casa',        w: 3, d: 3, fixed: true },
  granero:   { name: 'Granero',     w: 3, d: 5, fixed: true },
  silo:      { name: 'Silo',        w: 2, d: 2, charm: 1 },
  pozo:      { name: 'Pozo',        w: 1, d: 1, charm: 1 },
  heno:      { name: 'Pacas de heno', w: 2, d: 2, charm: 1 },
  cajas:     { name: 'Cajas',       w: 1, d: 1 },
  molino:    { name: 'Molino',      w: 3, d: 3, repair: 150, lv: 3 },
  gallinero: { name: 'Gallinero',   w: 5, d: 3, repair: 30,  lv: 2 },
  panaderia: { name: 'Panadería',   w: 3, d: 3, cost: 250, lv: 4, cat: 'edificio', unique: true },
  casita:    { name: 'Casa del granjero', w: 2, d: 2, cost: 350, lv: 4, cat: 'edificio', unique: true, charm: 2 },
  establo:   { name: 'Establo',     w: 5, d: 3, cost: 400, lv: 5, cat: 'edificio', unique: true },
  deposito:  { name: 'Depósito de agua', w: 2, d: 2, cost: 150, lv: 4, cat: 'edificio', max: 2, grow: 1.2 },
  tinaco:    { name: 'Tinaco', w: 2, d: 2, cost: 400, lv: 6, cat: 'edificio', unique: true },
  colmena:   { name: 'Colmena',     w: 2, d: 2, cost: 250, lv: 6, cat: 'edificio', max: 3, grow: 1.4 },
  queseria:  { name: 'Quesería',    w: 3, d: 3, cost: 550, lv: 8, cat: 'edificio', unique: true },
  estanque:  { name: 'Estanque de peces', w: 4, d: 3, cost: 450, lv: 9, cat: 'edificio', unique: true, charm: 3 },
  tienda:    { name: 'Tienda',      w: 3, d: 3, repair: 150, lv: 7, charm: 3 },
  corral:    { name: 'Corral de ovejas', w: 5, d: 3, cost: 500, lv: 12, cat: 'edificio', unique: true },
  parcela:   { name: 'Parcela',     w: 1, d: 1, cost: 10, lv: 1, cat: 'campo' },
  manzano:   { name: 'Manzano',     w: 1, d: 1, cost: 60, lv: 7, cat: 'campo', charm: 2, grow: 1.2 },
  naranjo:   { name: 'Naranjo',     w: 1, d: 1, cost: 80, lv: 9, cat: 'campo', charm: 2, grow: 1.2 },
  vid:       { name: 'Vid de uvas', w: 2, d: 1, cost: 100, lv: 11, cat: 'campo', charm: 2, grow: 1.2 },
  arbol:     { name: 'Árbol',       w: 1, d: 1, charm: 1 },
  pino:      { name: 'Pino',        w: 1, d: 1, charm: 1 },
  frutal:    { name: 'Árbol de flores', w: 1, d: 1, cost: 35, lv: 1, charm: 3, cat: 'deco' },
  macetas:   { name: 'Macetas',     w: 1, d: 1, cost: 12, lv: 1, charm: 1, cat: 'deco' },
  banca:     { name: 'Banca',       w: 1, d: 1, cost: 20, lv: 1, charm: 2, cat: 'deco' },
  farol:     { name: 'Farol',       w: 1, d: 1, cost: 25, lv: 1, charm: 2, cat: 'deco' },
  espantapajaros: { name: 'Espantapájaros', w: 1, d: 1, cost: 30, lv: 2, charm: 3, cat: 'deco' },
  fuente:    { name: 'Fuente',      w: 2, d: 2, stars: 3, lv: 3, charm: 6, cat: 'deco' },
  estatua:   { name: 'Estatua de gallina', w: 1, d: 1, stars: 5, lv: 5, charm: 8, cat: 'deco' },
  ancla:     { name: 'Ancla antigua', w: 1, d: 1, charm: 5, cat: 'deco', token: true },
  barca:     { name: 'Barca de flores', w: 2, d: 1, charm: 7, cat: 'deco', token: true },
  farolmar:  { name: 'Farol marinero', w: 1, d: 1, charm: 4, cat: 'deco', token: true },
  kiosco:    { name: 'Kiosco del festival', w: 2, d: 2, charm: 12, cat: 'deco', token: true },
  boya:      { name: 'Boya', w: 1, d: 1, charm: 3, cat: 'deco', token: true },
  red:       { name: 'Red de pesca', w: 1, d: 1, charm: 4, cat: 'deco', token: true },
  caracolas: { name: 'Caracolas', w: 1, d: 1, charm: 3, cat: 'deco', token: true },
  timon:     { name: 'Timón', w: 1, d: 1, charm: 5, cat: 'deco', token: true },
  bancamar:  { name: 'Banca marinera', w: 2, d: 1, charm: 4, cat: 'deco', token: true },
  faro:      { name: 'Faro pequeño', w: 1, d: 1, charm: 9, cat: 'deco', token: true },
};
export const LEVEL_MAX = 1e6; // sin tope
const XP15 = Math.round(50 * Math.pow(15, 1.9));
export const xpFor = n => n <= 15 ? Math.round(50 * Math.pow(n, 1.9)) : Math.round(XP15 * Math.pow(1.07, n - 15)); // xp para pasar del nivel n al n+1
export const levelPrize = n => n > 15 ? { coins: 40 * n, stars: 1 + (n % 5 === 0 ? 2 : 0) } : null;
export const UNLOCKS = {
  2: ['col', 'gallinero', 'espantapajaros', 'barco', 'granero2'],
  3: ['maiz', 'espinaca', 'molino', 'fuente'],
  4: ['cana', 'azucar', 'girasol', 'fresa', 'panaderia', 'pastel', 'casita', 'carretilla'],
  5: ['calabaza', 'lavanda', 'concurso', 'harina_maiz', 'tortillas', 'establo', 'estatua', 'granero3'],
  6: ['flor', 'pay', 'colmena', 'galletas'],
  7: ['tienda', 'palomitas', 'cocina', 'ensalada', 'pastel_zanahoria', 'pastel_maiz', 'manzano'],
  8: ['queseria', 'mantequilla', 'mermelada_manzana', 'dulce_leche'],
  9: ['estanque', 'naranjo', 'jugo_naranja', 'mermelada_fresa'],
  10: ['queso', 'pan_mantequilla'],
  11: ['tarta', 'vid', 'jugo_uva'],
  12: ['corral', 'granero4'],
  13: ['flan'],
  14: ['pay_manzana'],
  15: ['granero5'],
};
export const UNLOCK_NAMES = { barco: 'Muelle y barco de carga', granero2: 'Granero nivel 2', granero3: 'Granero nivel 3', granero4: 'Granero nivel 4', granero5: 'Granero nivel 5', cocina: 'Cocina en tu casa', carretilla: 'Carretilla', concurso: 'Concurso de calabazas' };
export const maxPlots = (lv, s) => Math.min(30 + (s?.up?.tractor ? 6 : 0), 6 + 3 * (lv - 1));
export const plotCost = owned => 10 + Math.max(0, owned - 6) * 8;
export const charmBonus = charm => Math.min(.4, charm * .005);
export const GOLD_CHANCE = .02, SELL_RATE = .7, SHOP_RATE = 1.4;
export const WATER_MAX = 8, WATER_REFILL = 15;
export const SHIP = { arrive: 12, docked: 300, firstDock: 480, leave: 15, away: 60, first: 150 };
export const dockTime = s => s.ship.dock || SHIP.docked;
export const PIER = { cost: 10, lv: 2 };
export const TOWN_REFILL = 15;
export const CARRETILLA = { cost: 200, lv: 4 };
export const DAY_LEN = 480, NIGHT = [.66, .94], CLEAN_TIME = 8;
// Lo que vende el barco mientras espera su pedido (solo se compra con el barco atracado)
export const MARKET = [
  { id: 'trigo10', name: '10 trigo', kind: 'item', k: 'trigo', q: 10, coins: 6, lv: 2, basic: 1 },
  { id: 'maiz8', name: '8 maíz', kind: 'item', k: 'maiz', q: 8, coins: 14, lv: 3, basic: 1 },
  { id: 'cana10', name: '10 caña de azúcar', kind: 'item', k: 'cana', q: 10, coins: 10, lv: 4, basic: 1 },
  { id: 'azucar5', name: '5 azúcar', kind: 'item', k: 'azucar', q: 5, coins: 36, lv: 4, basic: 1 },
  { id: 'harina4', name: '8 harina', kind: 'item', k: 'harina', q: 8, coins: 18, lv: 4, basic: 1 },
  { id: 'harinamaiz8', name: '8 harina de maíz', kind: 'item', k: 'harina_maiz', q: 8, coins: 28, lv: 5, basic: 1 },
  { id: 'huevo6', name: '12 huevos', kind: 'item', k: 'huevo', q: 12, coins: 80, lv: 5 },
  { id: 'leche4', name: '4 leche', kind: 'item', k: 'leche', q: 4, coins: 48, lv: 6 },
  { id: 'canela', name: '2 canela (especia rara)', kind: 'item', k: 'canela', q: 2, coins: 60, lv: 12 },
  { id: 'vainilla', name: '2 vainilla (especia rara)', kind: 'item', k: 'vainilla', q: 2, coins: 70, lv: 11 },
  { id: 'ancla', name: 'Ancla antigua', kind: 'deco', k: 'ancla', coins: 70, lv: 2, desc: 'Adorno marinero, encanto +5' },
  { id: 'farolmar', name: 'Farol marinero', kind: 'deco', k: 'farolmar', coins: 55, lv: 3, desc: 'Adorno, encanto +4' },
  { id: 'barca', name: 'Barca de flores', kind: 'deco', k: 'barca', coins: 110, lv: 5, desc: 'Adorno, encanto +7' },
  { id: 'boya', name: 'Boya', kind: 'deco', k: 'boya', coins: 40, lv: 2, desc: 'Adorno marinero, encanto +3' },
  { id: 'red', name: 'Red de pesca', kind: 'deco', k: 'red', coins: 50, lv: 3, desc: 'Adorno marinero, encanto +4' },
  { id: 'caracolas', name: 'Caracolas', kind: 'deco', k: 'caracolas', coins: 35, lv: 3, desc: 'Adorno, encanto +3' },
  { id: 'timon', name: 'Timón', kind: 'deco', k: 'timon', coins: 65, lv: 4, desc: 'Adorno marinero, encanto +5' },
  { id: 'bancamar', name: 'Banca marinera', kind: 'deco', k: 'bancamar', coins: 60, lv: 4, desc: 'Adorno, encanto +4' },
  { id: 'faro', name: 'Faro pequeño', kind: 'deco', k: 'faro', coins: 140, lv: 6, desc: 'Adorno, encanto +9' },
  { id: 'regadera', name: 'Regadera grande', kind: 'up', k: 'regadera', coins: 120, lv: 3, desc: 'El pozo guarda 4 cubetas más' },
  { id: 'botas', name: 'Botas cómodas', kind: 'up', k: 'botas', coins: 150, lv: 4, desc: 'Los granjeros caminan 10 % más rápido' },
  { id: 'abono', name: 'Fertilizante', kind: 'up', k: 'abono', coins: 260, lv: 6, desc: 'Los cultivos crecen 20 % más rápido' },
  { id: 'tractor', name: 'Tractor', kind: 'up', k: 'tractor', coins: 420, lv: 8, desc: 'Puedes tener 6 parcelas más' },
  { id: 'selectas', name: 'Semillas selectas', kind: 'up', k: 'selectas', stars: 3, lv: 10, desc: 'Botín dorado +1 %' },
];
export const MARKET_NAMES = Object.fromEntries(MARKET.map(m => [m.k, m.name]));
// Festival de pasteles: misión de la primera hora
/* ---------- Tienda de productos orgánicos ---------- */
// Pones productos a la venta y la gente los compra a demanda: cada cierto tiempo se vende del 15 % al 30 % de lo que tienes.
// De vez en cuando un producto se pone de moda («furor») y se vende todo lo que pongas de él durante 2 minutos.
export const SHOPV = { cap: 24, kinds: 6, every: 40, min: .15, max: .30, trendLen: 120, trendFirst: 60, trendGap: [240, 360] };
export const shopOpen = s => s.ents.some(e => e.type === 'tienda' && !e.broken);
const SHOP_SPOTS = [[7, -4], [8, -6], [7, -8], [4, -4], [-1, -4], [9, -9], [-5, -11], [-12, -12]];
export const shopUnits = s => Object.entries(s.tienda?.stock || {}).reduce((a, [k, q]) => a + slotsOf(k, q), 0); // lugares ocupados del estante (un paquete = un lugar)
const shopRoom = (s, k) => { const pk = packOf(k), q = s.tienda.stock[k] || 0; return Math.max(0, (SHOPV.cap - shopUnits(s)) * pk + (q % pk ? pk - q % pk : 0)); };
export function shopItems(s) { // productos orgánicos que ya puedes hacer, del más barato al más caro
  return Object.entries(RECIPES).filter(([k, r]) => isOrg(k) && r.lv <= s.level && cakeOk(s, k) && !Object.keys(r.needs).some(n => GOODS[n]?.rare)).map(([k]) => k).sort((a, b) => ITEMS[a].price - ITEMS[b].price);
}
export function shopPut(s, k, q) {
  const T = s.tienda; if (!shopOpen(s) || !isOrg(k)) return { ok: false };
  if (!T.stock[k] && Object.keys(T.stock).length >= SHOPV.kinds) return { ok: false, msg: `La tienda exhibe hasta ${SHOPV.kinds} productos distintos` };
  q = Math.min(q, s.inv[k] || 0, shopRoom(s, k)); if (q <= 0) return { ok: false, msg: shopUnits(s) >= SHOPV.cap ? 'Los estantes están llenos' : 'No tienes de ese producto' };
  take(s, { [k]: q }); T.stock[k] = (T.stock[k] || 0) + q; return { ok: true, q };
}
export function shopTake(s, k) {
  const T = s.tienda, q = Math.min(T.stock[k] || 0, roomFor(s, k)); if (q <= 0) return { ok: false, msg: 'El granero está lleno' };
  give(s, k, q); T.stock[k] -= q; if (!T.stock[k]) delete T.stock[k]; return { ok: true, q };
}
export const shopPrice = (s, k) => Math.round(ITEMS[k].price * SHOP_RATE * (1 + charmBonus(charm(s))) * 100) / 100;
function shopSell(s, k, q, furor) {
  const T = s.tienda; q = Math.min(q, T.stock[k] || 0); if (q <= 0) return;
  T.stock[k] -= q; if (!T.stock[k]) delete T.stock[k];
  const coins = Math.round(shopPrice(s, k) * q); s.coins += coins; s.stats.coinsEarned += coins; T.sold += q; addXp(s, Math.max(1, Math.round(ITEMS[k].xp * q / 2)));
  logro(s, 'tienda', 'Primera venta en la tienda'); ev(s, { type: 'venta', k, q, coins, furor: !!furor });
}
function shopTick(s, dt) {
  const T = s.tienda; if (!T || !shopOpen(s)) return;
  // furor: empieza con los productos más baratos y poco a poco entran los demás, con algo de azar
  T.trendNext -= dt;
  if (T.trend) { T.trend.t -= dt; if (T.stock[T.trend.k]) shopSell(s, T.trend.k, T.stock[T.trend.k], true); if (T.trend.t <= 0) { ev(s, { type: 'furor_fin', k: T.trend.k }); T.trend = null; } }
  else if (T.trendNext <= 0) {
    const list = shopItems(s);
    if (list.length) { const win = Math.min(list.length, 2 + Math.floor(T.trendN / 2)), k = list[Math.floor(rng() * win)]; T.trend = { k, t: SHOPV.trendLen }; T.trendN++; ev(s, { type: 'furor', k }); }
    T.trendNext = SHOPV.trendGap[0] + rng() * (SHOPV.trendGap[1] - SHOPV.trendGap[0]);
  }
  T.next -= dt;
  if (T.next <= 0) {
    T.next += SHOPV.every; const n = shopUnits(s);
    if (n) { let sell = Math.max(1, Math.round(n * (SHOPV.min + rng() * (SHOPV.max - SHOPV.min)))); const got = {};
      const left = k => slotsOf(k, T.stock[k] - (got[k] || 0)); // se vende de lugar en lugar: un paquete completo o una pieza
      while (sell-- > 0) { const ks = Object.keys(T.stock).filter(k => left(k) > 0); if (!ks.length) break; let r = rng() * ks.reduce((a, k) => a + left(k), 0), i = 0; while (i < ks.length - 1 && r > left(ks[i])) { r -= left(ks[i]); i++; } const k = ks[i], rest = T.stock[k] - (got[k] || 0); got[k] = (got[k] || 0) + (rest % packOf(k) || Math.min(packOf(k), rest)); }
      for (const [k, q] of Object.entries(got)) shopSell(s, k, q, false); }
  }
}
function addShop(s) {
  if (s.ents.some(e => e.type === 'tienda')) return;
  let spot = SHOP_SPOTS.find(([i, j]) => canPlace(s, 'tienda', i, j, 0));
  for (let i = 10; !spot && i >= -14; i--) for (let j = -3; !spot && j >= -13; j--) if (canPlace(s, 'tienda', i, j, 0)) spot = [i, j];
  if (spot) s.ents.push({ id: s.nextId++, type: 'tienda', i: spot[0], j: spot[1], rot: 0, broken: true });
}
const newTienda = () => ({ stock: {}, next: SHOPV.every, trend: null, trendNext: SHOPV.trendFirst, trendN: 0, sold: 0 });

/* ---------- Calabazas y su concurso ---------- */
// Alturas reales: una calabaza de pay mide unos 15 a 20 cm y una de tallar unos 25 a 35 cm; las gigantes (Atlantic Giant) pesan
// de 70 kg a más de una tonelada y el récord de 2026 pesó 1,431 kg con 6.4 m de circunferencia (unos 1.7 m de alto, cálculo mío).
export const CAL = { lv: 5, first: 4500, every: 3600, announce: 600, open: 600, pantry: 6, xp: 30 };
// q = qué tan arriba está (fracción de calabazas más altas que ella). Lugar 1: 0.00001 % más alto; 10º: 10 % más alto; igual de raro abajo.
const TOP = [1e-7, 1e-5, 1e-3, .01, .02, .03, .04, .05, .08, .10];
export function calPlace(q) {
  for (let k = 0; k < 10; k++) if (q < TOP[k]) return k + 1;
  for (let k = 0; k < 10; k++) if (1 - q < TOP[k]) return 100 - k;
  return Math.min(90, 11 + Math.floor((q - .10) / .01));
}
export const CAL_CLASSES = [
  { k: 'magnifica', name: 'Magnífica', from: 1, to: 2, h: '140 a 180 cm', p: '0.001 %' },
  { k: 'enorme', name: 'Enorme', from: 3, to: 4, h: '100 a 140 cm', p: '1 %' },
  { k: 'gigante', name: 'Gigante', from: 5, to: 10, h: '60 a 100 cm', p: '9 %' },
  { k: 'grande', name: 'Grande', from: 11, to: 35, h: '35 a 60 cm', p: '25 %' },
  { k: 'mediana', name: 'Mediana', from: 36, to: 75, h: '20 a 35 cm', p: '40 %' },
  { k: 'pequena', name: 'Pequeña', from: 76, to: 100, h: '6 a 20 cm', p: '25 %' },
];
export const calClass = place => CAL_CLASSES.find(c => place >= c.from && place <= c.to);
const H_ANCH = [[-7, 180], [-5, 140], [-2, 100], [-0.954, 60], [-0.27, 35], [0.477, 20], [2, 12], [7, 6]];
export function calHeight(q) {
  q = Math.min(1 - 1e-9, Math.max(1e-9, q)); const x = Math.log10(q) - Math.log10(1 - q);
  if (x <= H_ANCH[0][0]) return H_ANCH[0][1];
  for (let k = 1; k < H_ANCH.length; k++) { const [x0, h0] = H_ANCH[k - 1], [x1, h1] = H_ANCH[k]; if (x <= x1) return Math.round((h0 + (h1 - h0) * (x - x0) / (x1 - x0)) * 10) / 10; }
  return H_ANCH[H_ANCH.length - 1][1];
}
export const calValue = h => Math.max(8, Math.round(28 * Math.pow(h / 27, 2)));
const MEDAL_TOP = [100000, 20000, 5000, 1500, 800, 600, 500, 400, 300, 250];
export function medalValue(place) { const r = Math.min(place, 101 - place), v = r <= 10 ? MEDAL_TOP[r - 1] : r <= 20 ? 120 : r <= 35 ? 80 : 50; return place > 50 ? Math.round(v / 2) : v; }
// tarda hasta 200 % más y pide más riegos mientras más grande
const calF = h => Math.min(1, Math.max(0, (h - 20) / 120));
export const calTimeMult = h => 1 + 2 * calF(h);
export const calWaters = h => 1 + Math.floor(calF(h) * 4.999);
export const cropTime = e => CROPS[e.crop].time * (e.crop === 'calabaza' && e.cal ? calTimeMult(e.cal.h) : 1);
const CAL_LATE = new Set(['calabaza', 'pay']); // los pedidos de calabaza llegan tarde y poco

// Misión del minuto 15: llega un vendedor con el recetario de pasteles. Lo compras con poco oro y te pide gallinas y huevos
export const RECETA = { at: 900, cost: 50, hens: 4, eggs: 8, henPay: 35, xp: 25 };
const CAKES = new Set(['pastel', 'pastel_zanahoria', 'pastel_maiz']); // se hacen solo con el recetario
export const cakeOk = (s, k) => !CAKES.has(k) || !!s.flags.recetario;
export function recetaPay(s) {
  const r = s.receta; if (r.stage !== 'aqui' || r.paid) return { ok: false };
  if (s.coins < RECETA.cost) return { ok: false, msg: 'Te faltan monedas' };
  s.coins -= RECETA.cost; r.paid = true; return recetaCheck(s);
}
export function recetaHen(s) {
  const r = s.receta; if (r.stage !== 'aqui' || r.hens >= RECETA.hens) return { ok: false };
  const e = s.ents.find(x => x.type === 'gallinero' && !x.broken && x.hens > 1);
  if (!e) return { ok: false, msg: 'Necesitas al menos 2 gallinas: compra más en el gallinero' };
  let k = e.eggs.indexOf(null); if (k < 0) k = e.eggs.findIndex(x => x !== -1); if (k < 0) return { ok: false, msg: 'Espera a que coman' };
  e.eggs.splice(k, 1); e.hens--; r.hens++; s.coins += RECETA.henPay; s.stats.coinsEarned += RECETA.henPay; return { ...recetaCheck(s), coins: RECETA.henPay };
}
export function recetaEggs(s) {
  const r = s.receta; if (r.stage !== 'aqui') return { ok: false };
  const q = Math.min(RECETA.eggs - r.eggs, s.inv.huevo || 0); if (q <= 0) return { ok: false, msg: 'Te faltan huevos' };
  take(s, { huevo: q }); r.eggs += q; const c = ITEMS.huevo.price * q; s.coins += c; s.stats.coinsEarned += c; return { ...recetaCheck(s), q, coins: c };
}
function recetaCheck(s) {
  const r = s.receta;
  if (r.paid && r.hens >= RECETA.hens && r.eggs >= RECETA.eggs) { r.stage = 'hecho'; s.flags.recetario = 1; addXp(s, RECETA.xp); logro(s, 'recetario', 'Recetario de pasteles'); ev(s, { type: 'receta_fin' }); }
  return { ok: true, done: r.stage === 'hecho' };
}

export const FEST = { need: { pan: 12, pastel: 2 }, decos: 3, party: 100, coins: 400, stars: 5 };

// Zona de construcción y caminos (en casillas)
export const PATHS = [[-6, -6, -6, 0], [3, -6, 3, 0], [-8, -4, -7, -4]];
// Faroles del camino: van del otro lado de la carretera, en la banqueta, para no estorbar la primera fila de la granja.
export const LAMPS = [[-12, 3.35], [-7.2, 3.35], [-1, 3.35], [4.6, 3.35], [10.5, 3.35]];
export const BOARD = { i: -5, j: 0 };
const pathSet = new Set();
for (const [i0, j0, i1, j1] of PATHS) for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) for (let j = Math.min(j0, j1); j <= Math.max(j0, j1); j++) pathSet.add(i + ',' + j);
export const isPath = (i, j) => pathSet.has(i + ',' + j);
const blocked = new Set([...LAMPS.map(([x, z]) => Math.floor(x) + ',' + Math.floor(z)), BOARD.i + ',' + BOARD.j]);
// Un solo límite para toda la granja (antes 28 × 14 repetido en varios lugares). La parte nueva rodea la vieja, así que ninguna granja pierde nada.
export const ZONA = { i0: -22, i1: 20, j0: -19, j1: 0 }; // i de i0 a i1 - 1, j de j0 a j1
export const ZONA_VIEJA = { i0: -14, i1: 14, j0: -13, j1: 0 };
// Plaza de eventos: fuera de lo que ya podías construir; ahí se hacen el festival y el concurso
export const PLAZA = { i0: -22, i1: -14, j0: -10, j1: -2, cost: 120, lv: 5, at: 2100 }; // casillas i0..i1-1, j0..j1-1; se repara en el nivel 5 o al minuto 35
export const inPlaza = (i, j) => i >= PLAZA.i0 && i < PLAZA.i1 && j >= PLAZA.j0 && j < PLAZA.j1;
export const plazaCenter = () => [(PLAZA.i0 + PLAZA.i1) / 2, (PLAZA.j0 + PLAZA.j1) / 2];
export const inBounds = (i, j) => i >= ZONA.i0 && i < ZONA.i1 && j >= ZONA.j0 && j <= ZONA.j1;
export const inZone = (i, j) => inBounds(i, j) && !inPlaza(i, j) && !pathSet.has(i + ',' + j) && !blocked.has(i + ',' + j);

/* ---------- Estado inicial ---------- */
let rng = Math.random;
export function setRandom(f) { rng = f; }
const pick = a => a[Math.floor(rng() * a.length)];

// Granjeros: viven en la casa y llevan los insumos caminando
export const FARMERS = [{ id: 'h', name: 'Beto' }, { id: 'm', name: 'Lupe' }, { id: 'r', name: 'Chuy' }];
export const WALK = 1.1, PICK = 1.2, DROP = 1.2, HAND = 3, TRUCK_ETA = 9;
export const PIER_END = [2, 12];
const PIER_T = new Set();
for (let j = 3; j <= 12; j++) PIER_T.add('1,' + j);
for (let i = 0; i <= 4; i++) PIER_T.add(i + ',12');
export const TRUCK_STOP = -4.6; // x donde se detiene el camión (su caja queda junto al tablero)

const farmer = (id, x, z) => ({ id, x, z, path: [], st: 'idle', t: 0, job: null, jobs: [], carry: null, home: true });
function newFarmers() { return [farmer('h', -6.5, -5.5), farmer('m', -5.5, -5.5)]; }

export function newGame(now = 0) {
  const s = {
    v: VERSION, now, jugado: 0, granja: null, coins: 50, stars: 0, xp: 0, level: 1, barnLv: 0, day: .12, night: false, up: {}, tokens: {},
    shop: [], shopWait: [], shopSent: [], shopName: '', fest: { stage: 'mision', given: {}, t: 0 },
    inv: { trigo: 4 }, water: WATER_MAX, waterT: 0, ents: [], nextId: 1,
    town: [], townWait: [], townSent: [], ship: { phase: 'fuera', t: 0, order: null, first: true },
    pier: { broken: true }, truck: { t: null }, farmers: newFarmers(), jobs: [], flags: { easy1: 1, easy2: 1, easy3: 1 },
    logros: [], stats: { harvests: 0, golden: 0, orders: 0, ships: 0, coinsEarned: 0 }, events: [],
    receta: { stage: 'espera', paid: false, hens: 0, eggs: 0 }, cals: [], alacena: [], medallas: [], concurso: { next: CAL.first, stage: 'espera', entry: null, n: 0, t: 0 },
    plaza: { broken: true }, luz: { has: {}, off: false, dia: 0 }, pausa: false,
  };
  const add = (type, i, j, extra = {}) => s.ents.push({ id: s.nextId++, type, i, j, rot: 0, ...extra });
  add('casa', -8, -9, { queue: [], done: [] }); add('pozo', -3, -7); add('granero', 2, -11, { queue: [], done: [] }); add('silo', 5, -10); add('heno', 0, -7); add('cajas', 6, -6);
  add('molino', -11, -6, { broken: true, queue: [], done: [] });
  add('gallinero', -11, -3, { broken: true, hens: 2, eggs: [null, null], ready: 0 });
  for (let i = -4; i <= -2; i++) for (let j = -3; j <= -2; j++) add('parcela', i, j, { crop: j === -3 ? 'trigo' : null, prog: j === -3 ? 1 : 0, watered: false });
  [[-13, -11, 'arbol'], [12, -12, 'arbol'], [-4, -12, 'pino'], [13, -5, 'pino']].forEach(([i, j, t]) => add(t, i, j)); // menos árboles: la granja empieza con espacio
  addShop(s); s.tienda = newTienda();
  fillTown(s);
  return s;
}
// Partidas de la versión anterior: se conservan y se les suma lo nuevo
// Versión actual de la partida guardada. Súbela solo junto con un paso nuevo en migrate().
export const VERSION = 5;

// Lee una partida guardada (el texto de localStorage) y la lleva a la versión actual.
// Acepta toda versión desde la 1 hasta VERSION; devuelve null si no se puede leer.
export function leerPartida(texto) {
  if (!texto) return null;
  let d; try { d = JSON.parse(texto); } catch (e) { return null; }
  const v = d && d.S && d.S.v;
  if (!Number.isInteger(v) || v < 1 || v > VERSION) return null;
  try { return { S: migrate(d.S), dayT: d.dayT ?? .12, at: d.at }; } catch (e) { return null; }
}

export function migrate(s) {
  if (s.v === 1) {
    s.v = 2; s.townSent = []; s.pier = { broken: true }; s.truck = { t: null }; s.farmers = newFarmers(); s.jobs = []; s.flags = {};
    s.ship = { phase: 'fuera', t: 0, order: null, first: true };
    for (const e of s.ents) if (e.queue) e.queue.forEach(q => { q.id = s.nextId++; q.wait = false; });
  }
  if (s.v === 2) {
    s.v = 3; Object.assign(s, { day: .12, night: false, up: {}, tokens: {}, shop: [], shopWait: [], shopSent: [], shopName: '', fest: { stage: 'mision', given: {}, t: 0 } });
    for (const f of s.farmers) f.jobs = f.job != null ? [f.job] : [];
    for (const e of s.ents) if ((e.type === 'casa' || e.type === 'granero') && !e.queue) Object.assign(e, { queue: [], done: [] });
    if (s.stats.orders > 0 && s.level >= 6) s.fest.stage = 'mision';
  }
  if (s.v === 3) {
    s.v = 4; Object.assign(s, { cals: [], alacena: [], medallas: [], concurso: { next: Math.max(CAL.first, s.now + CAL.announce + 30), stage: 'espera', entry: null, n: 0, t: 0 } });
    syncCals(s);
  }
  if (s.v === 4) { // v5: plaza de eventos, electricidad y pausa. Solo agrega cosas; nada de lo guardado cambia de forma
    s.v = 5; s.plaza = { broken: !(s.fest?.stage === 'hecho' || s.concurso?.n > 0) }; s.luz = { has: {}, off: false, dia: 0 }; s.pausa = false;
  }
  if (s.jugado == null) s.jugado = s.now || 0; // segundos jugados en esta granja (para pedir su nombre al minuto 1:30)
  if (s.granja === undefined) s.granja = null; // { id, nombre } cuando ya tiene nombre y su espacio en Mis granjas
  // pedidos más fáciles al inicio: rehace los pedidos que aún no envías
  if (!s.tienda) { s.tienda = newTienda(); addShop(s); s.shop = []; s.shopWait = []; } // la tienda nueva: estantes en vez de pedidos
  if (!s.receta) { s.receta = { stage: 'espera', paid: false, hens: 0, eggs: 0 }; if (s.fest?.stage !== 'mision') { s.receta.stage = 'hecho'; s.flags.recetario = 1; } }
  if (s.receta?.stage === 'aqui') recetaCheck(s); // por si ya cumpliste con 4 gallinas
  if (!s.flags.easy3) { s.flags.easy3 = 1; s.town = s.town.map(o => vehOf(o) === 'camion' ? { id: o.id, ...townOrder(s) } : o); }
  if (!s.flags.easy2) {
    s.flags.easy2 = 1; const first = !s.flags.easy1; s.flags.easy1 = 1;
    s.town = s.town.map(o => ({ id: o.id, ...townOrder(s) }));
    const sh = s.ship; if (first && sh.order && sh.order.rows.every(r => !r.loaded && !r.sent)) { sh.n = (sh.n ?? s.stats.ships); sh.n--; newShipOrder(s); }
    if (first && sh.phase === 'atracado') sh.t = Math.min(sh.t, 30);
  }
  // el primer concurso pasó del minuto 90 al 75: ajusta partidas que aún no lo han tenido
  if (s.concurso && s.concurso.n === 0 && s.concurso.stage === 'espera' && s.concurso.next === 5400) s.concurso.next = Math.max(CAL.first, s.now + 60);
  return s;
}

/* ---------- Utilidades ---------- */
export const ent = (s, id) => s.ents.find(e => e.id === id);
export const footprint = (type, rot) => { const T = TYPES[type]; return rot % 2 ? [T.d, T.w] : [T.w, T.d]; };
export const sellValue = (k, q = 1) => Math.max(1, Math.floor(ITEMS[k].price * SELL_RATE * q + 1e-9));
export const sellPrice = k => sellValue(k, 1);
// Paquetes: huevo, pan, tortillas, palomitas y galletas se guardan de 12 en 12; cada paquete ocupa un lugar
export const packOf = k => ITEMS[k]?.pack || 1;
export const slotsOf = (k, q) => Math.ceil((q || 0) / packOf(k));
export const invCount = s => Object.entries(s.inv).reduce((a, [k, q]) => a + slotsOf(k, q), 0);
export const cap = s => BARN[s.barnLv].cap;
// cuántas unidades de k caben todavía: lugares libres y lo que falta para llenar el último paquete
export const roomFor = (s, k) => { const pk = packOf(k), q = s.inv[k] || 0; return Math.max(0, (cap(s) - invCount(s)) * pk + (q % pk ? pk - q % pk : 0)); };
export const yieldOf = k => CROPS[k]?.n || 1;
export const batchOf = k => RECIPES[k]?.n || 1;
export const readyMax = e => Math.max(12, (e.hens || 0) * 2);
export const has = (s, needs) => Object.entries(needs).every(([k, q]) => (s.inv[k] || 0) >= q);
export const unlocked = (s, key) => { for (let l = 2; l <= s.level; l++) if (UNLOCKS[l]?.includes(key)) return true; return !Object.values(UNLOCKS).flat().includes(key); };
export function charm(s) { return s.ents.reduce((a, e) => a + (TYPES[e.type].charm || 0) * (e.broken ? 0 : 1), 0); }
const take = (s, needs) => { for (const [k, q] of Object.entries(needs)) { s.inv[k] -= q; if (!s.inv[k]) delete s.inv[k]; } };
const give = (s, k, q = 1) => { s.inv[k] = (s.inv[k] || 0) + q; };
const ev = (s, e) => s.events.push(e);
function logro(s, key, name) { if (s.logros.includes(key)) return; s.logros.push(key); ev(s, { type: 'logro', name }); }
export const animalCap = (s, e) => { const A = ANIMALS[e.type]; return s.level < A.earlyLv ? A.early : A.max; };
// Agua: el pozo guarda 8 (12 con regadera grande); cada depósito sencillo guarda 4 más y se rellena solo.
// Con tinaco, el pozo se rellena al doble de ritmo y cada uno (pozo y depósitos) guarda 2 cubetas más.
export const DEPOSITO = { water: 4 }, TINACO = { extra: 2, speed: 2 };
export const hasTinaco = s => s.ents.some(e => e.type === 'tinaco');
export const nDepositos = s => s.ents.filter(e => e.type === 'deposito').length;
export const waterMax = s => { const t = hasTinaco(s) ? TINACO.extra : 0; return WATER_MAX + (s.up?.regadera ? 4 : 0) + t + nDepositos(s) * (DEPOSITO.water + t); };
export const waterEvery = s => WATER_REFILL / ((hasTinaco(s) ? TINACO.speed : 1) * (1 + nDepositos(s) * .5)); // segundos por cubeta
export const goldFish = s => s.ents.reduce((a, e) => a + (e.type === 'estanque' ? e.gold || 0 : 0), 0);
export const lootChance = s => GOLD_CHANCE + .02 * goldFish(s) + (s.up?.selectas ? .01 : 0);
export const walkSpeed = s => WALK * (1 + Math.min(.3, Math.floor(charm(s) / 10) * .02)) * (s.up?.botas ? 1.1 : 1);
export const isOrg = k => !!GOODS[k]?.org;
const loot = (s, k, n = 1) => { let g = 0; for (let q = 0; q < n; q++) if (rng() < lootChance(s)) g++; if (g) { const c = ITEMS[k].price * 4 * g; s.coins += c; s.stats.coinsEarned += c; s.stats.golden += g; logro(s, 'oro', 'Botín dorado'); } return g; };

export function addXp(s, n) {
  if (s.level >= LEVEL_MAX) return;
  s.xp += n;
  while (s.level < LEVEL_MAX && s.xp >= xpFor(s.level)) {
    s.xp -= xpFor(s.level); s.level++;
    const pz = levelPrize(s.level); if (pz) { s.coins += pz.coins; s.stars += pz.stars; }
    ev(s, { type: 'nivel', level: s.level, unlocks: UNLOCKS[s.level] || [], prize: pz });
    fillTown(s); fillShop(s);
  }
}
function earn(s, coins, xp, stars = 0) { s.coins += coins; s.stats.coinsEarned += coins; s.stars += stars; addXp(s, xp); }

export function occupied(s, ignoreId) {
  const m = new Map();
  for (const e of s.ents) { if (e.id === ignoreId) continue; const [w, d] = footprint(e.type, e.rot); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) m.set((e.i + a) + ',' + (e.j + b), e.id); }
  return m;
}
export function canPlace(s, type, i, j, rot, ignoreId) {
  const occ = occupied(s, ignoreId), [w, d] = footprint(type, rot);
  for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) { const k = (i + a) + ',' + (j + b); if (!inZone(i + a, j + b) || occ.has(k)) return false; }
  return true;
}
export function priceOf(s, type) {
  const T = TYPES[type];
  if (type === 'parcela') return { coins: plotCost(s.ents.filter(e => e.type === 'parcela').length) };
  if (T.token) return { coins: 0, stars: 0, token: true };
  const n = T.cat === 'deco' || T.grow ? s.ents.filter(e => e.type === type).length : 0;
  return { coins: Math.round((T.cost || 0) * Math.pow(T.grow || 1.25, n)), stars: (T.stars || 0) + n * (T.stars ? 1 : 0) };
}
export function buyCheck(s, type) {
  const T = TYPES[type], p = priceOf(s, type);
  if (T.lv && s.level < T.lv) return `Se desbloquea en el nivel ${T.lv}`;
  if (type === 'parcela' && s.ents.filter(e => e.type === 'parcela').length >= maxPlots(s.level, s)) return `Máximo ${maxPlots(s.level, s)} parcelas en este nivel`;
  if (T.unique && s.ents.some(e => e.type === type)) return 'Ya tienes una';
  if (T.max && s.ents.filter(e => e.type === type).length >= T.max) return `Máximo ${T.max}`;
  if (T.token && !(s.tokens[type] > 0)) return type === 'kiosco' ? 'Se gana en el festival' : 'Se compra en el barco';
  if (s.coins < (p.coins || 0)) return 'Te faltan monedas';
  if (s.stars < (p.stars || 0)) return 'Te faltan estrellas';
  return null;
}

/* ---------- Caminar: casillas por donde pasan los granjeros ---------- */
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function walkable(i, j, occ) {
  const k = i + ',' + j;
  if (PIER_T.has(k)) return true;
  if (i < ZONA.i0 || i >= ZONA.i1) return false;
  if (j === 1 || j === 2) return true;
  if (j < ZONA.j0 || j > ZONA.j1 || blocked.has(k)) return false;
  if (inPlaza(i, j)) return true;
  return !occ || !occ.has(k);
}
function adjOf(e) {
  const [w, d] = footprint(e.type, e.rot), set = new Set();
  for (let a = -1; a <= w; a++) for (let b = -1; b <= d; b++) {
    const outA = a < 0 || a >= w, outB = b < 0 || b >= d;
    if (outA === outB) continue; // dentro o esquina
    set.add((e.i + a) + ',' + (e.j + b));
  }
  return set;
}
function goalOf(s, where) {
  if (where === 'pier') return (i, j) => i === PIER_END[0] && j === PIER_END[1];
  if (where === 'fest') { const [cx, cz] = plazaCenter(); return (i, j) => Math.abs(i + .5 - cx) <= 1.5 && Math.abs(j + .5 - cz) <= 1.5; } // al centro de la plaza
  if (where === 'tienda') { const t = s.ents.find(x => x.type === 'tienda'); if (t) { const set = adjOf(t); return (i, j) => set.has(i + ',' + j); } }
  if (where === 'board') { const set = new Set([(BOARD.i - 1) + ',' + BOARD.j, (BOARD.i + 1) + ',' + BOARD.j]); return (i, j) => set.has(i + ',' + j); }
  const e = where === 'barn' ? s.ents.find(x => x.type === 'granero') : where === 'home' ? s.ents.find(x => x.type === 'casa') : where === 'casita' ? s.ents.find(x => x.type === 'casita') : ent(s, where);
  if (!e) return () => true;
  if ((where === 'barn' || where === 'home') && !e.rot) { const [w, d] = footprint(e.type, 0), set = new Set(); for (let a = 0; a < w; a++) set.add((e.i + a) + ',' + (e.j + d)); return (i, j) => set.has(i + ',' + j); } // por la puerta
  const set = adjOf(e); return (i, j) => set.has(i + ',' + j);
}
export function route(s, from, goal) {
  const occ = occupied(s);
  for (const o of [occ, null]) {
    const start = from[0] + ',' + from[1], prev = new Map([[start, null]]), q = [from]; let end = null;
    for (let h = 0; h < q.length; h++) {
      const [i, j] = q[h]; if (goal(i, j)) { end = q[h]; break; }
      for (const [di, dj] of DIRS) { const a = i + di, b = j + dj, k = a + ',' + b; if (prev.has(k) || !walkable(a, b, o)) continue; prev.set(k, i + ',' + j); q.push([a, b]); }
    }
    if (end) { const path = []; let k = end[0] + ',' + end[1]; while (k && k !== start) { path.unshift(k.split(',').map(Number)); k = prev.get(k); } return path; }
  }
  return [];
}
const tileOf = f => [Math.floor(f.x), Math.floor(f.z)];

/* ---------- Trabajos de los granjeros ---------- */
function addJob(s, kind, items, to, ref) { const j = { id: s.nextId++, kind, items, to, ref, who: null }; s.jobs.push(j); return j; }
export const jobsFor = (s, kind, ref) => s.jobs.filter(j => j.kind === kind && (ref === undefined || j.ref === ref || j.ref?.e === ref));
export const shipPending = s => s.jobs.some(j => j.kind === 'ship');
function callTruck(s) { if (s.truck.t === null) { s.truck.t = TRUCK_ETA; ev(s, { type: 'camion' }); } }
function finishJob(s, j) {
  s.jobs = s.jobs.filter(x => x !== j);
  if (j.kind === 'town') {
    const o = s.townSent.find(x => x.id === j.ref); if (!o) return;
    s.townSent = s.townSent.filter(x => x !== o); s.townWait.push(TOWN_REFILL);
    earn(s, o.coins, o.xp, o.stars); s.stats.orders++;
    logro(s, 'pedido', 'Primer pedido entregado'); if (s.stats.orders === 10) logro(s, 'pedido10', '10 pedidos entregados');
    ev(s, { type: 'entrega', at: 'board', coins: o.coins, xp: o.xp, stars: o.stars });
  } else if (j.kind === 'mill') {
    const e = ent(s, j.ref.e), q = e?.queue.find(x => x.id === j.ref.q); if (q) q.wait = false;
    ev(s, { type: 'insumo', at: j.ref.e });
  } else if (j.kind === 'feed') {
    const e = ent(s, j.ref); if (!e) return;
    if (e.type === 'estanque') { e.prog = 0; ev(s, { type: 'comida', at: j.ref }); return; }
    let n = Object.values(j.items)[0];
    for (let k = 0; k < e.eggs.length && n; k++) if (e.eggs[k] === -1) { e.eggs[k] = 0; n--; }
    ev(s, { type: 'comida', at: j.ref });
  } else if (j.kind === 'shop') {
    const o = s.shopSent.find(x => x.id === j.ref); if (!o) return;
    s.shopSent = s.shopSent.filter(x => x !== o); s.shopWait.push(TOWN_REFILL * 1.5);
    earn(s, o.coins, o.xp, o.stars); s.stats.orders++; logro(s, 'tienda', 'Primera venta en la tienda');
    ev(s, { type: 'entrega', at: 'tienda', coins: o.coins, xp: o.xp, stars: o.stars });
  } else if (j.kind === 'fest') {
    for (const [k, q] of Object.entries(j.items)) s.fest.given[k] = (s.fest.given[k] || 0) + q;
    ev(s, { type: 'fest_item' });
    if (Object.entries(FEST.need).every(([k, q]) => (s.fest.given[k] || 0) >= q) && s.fest.stage === 'mision') { s.fest.stage = 'fiesta'; s.fest.t = 0; ev(s, { type: 'fiesta' }); }
  } else if (j.kind === 'clean') {
    const e = ent(s, j.ref); if (e) e.clean = s.now; ev(s, { type: 'limpio', at: j.ref });
  } else if (j.kind === 'ship') {
    const sh = s.ship, r = sh.order?.rows[j.ref]; if (!r) return;
    r.sent = false; r.loaded = true;
    const part = Math.round(ITEMS[r.k].price * r.q * 1.5 * (1 + charmBonus(charm(s)))); earn(s, part, Math.round(ITEMS[r.k].xp * r.q * 1.5));
    let done = false, stars = 0;
    if (sh.order.rows.every(x => x.loaded)) { done = true; stars = sh.order.stars; s.stars += stars; addXp(s, 10); s.stats.ships++; sh.phase = 'zarpando'; sh.t = 0; logro(s, 'barco', 'Primer barco completo'); ev(s, { type: 'zarpa' }); }
    ev(s, { type: 'carga', at: 'pier', coins: part, done, stars });
  }
}
function homeOf(s, f) { return f.id === 'r' && s.ents.some(e => e.type === 'casita') ? 'casita' : 'home'; }
function farmerTick(s, f, dt) {
  let left = dt, guard = 0; const sp = walkSpeed(s);
  if (!f.jobs) f.jobs = f.job != null ? [f.job] : [];
  while (left > 1e-9 && guard++ < 60) {
    if (f.st === 'home' && f.path.length > 1 && s.jobs.some(x => !x.who)) f.path.length = 1; // deja de volver a casa si hay trabajo
    if (f.path.length) {
      const [ti, tj] = f.path[0], tx = ti + .5, tz = tj + .5, dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), can = sp * left;
      if (d <= can) { f.x = tx; f.z = tz; left -= d / sp; f.path.shift(); } else { f.x += dx / d * can; f.z += dz / d * can; left = 0; }
      continue;
    }
    f.jobs = f.jobs.filter(id => s.jobs.some(x => x.id === id));
    f.job = f.jobs[0] ?? null;
    const j = f.job != null ? s.jobs.find(x => x.id === f.job) : null;
    if (!j && !['idle', 'home'].includes(f.st)) { f.carry = null; f.st = 'idle'; }
    switch (f.st) {
      case 'home': f.home = goalOf(s, homeOf(s, f))(...tileOf(f)); f.st = 'idle'; break;
      case 'idle': {
        const nj = s.jobs.find(x => !x.who);
        if (nj) {
          nj.who = f.id; f.jobs = [nj.id]; f.job = nj.id; f.home = false;
          if (nj.kind === 'clean') { f.st = 'toDest'; f.path = route(s, tileOf(f), goalOf(s, nj.to)); break; }
          if (s.up?.carretilla) { const nj2 = s.jobs.find(x => !x.who && x.kind !== 'clean'); if (nj2) { nj2.who = f.id; f.jobs.push(nj2.id); } } // con carretilla lleva dos encargos por viaje
          f.st = 'toBarn'; f.path = route(s, tileOf(f), goalOf(s, 'barn')); break;
        }
        if (!f.home) { f.st = 'home'; f.path = route(s, tileOf(f), goalOf(s, homeOf(s, f))); if (!f.path.length) { f.home = true; f.st = 'idle'; } break; }
        left = 0; break;
      }
      case 'toBarn': f.st = 'pick'; f.t = 0; break;
      case 'pick': {
        const r = Math.min(left, PICK - f.t); f.t += r; left -= r;
        if (f.t >= PICK - 1e-9) {
          const all = {}; for (const id of f.jobs) { const x = s.jobs.find(y => y.id === id); for (const [k, q] of Object.entries(x?.items || {})) all[k] = (all[k] || 0) + q; }
          f.carry = all; f.st = 'toDest'; f.path = route(s, tileOf(f), goalOf(s, j.to)); if (f.jobs.some(id => s.jobs.find(x => x.id === id)?.kind === 'town')) callTruck(s);
        }
        break;
      }
      case 'toDest': f.st = j.kind === 'town' ? 'hand' : 'drop'; f.t = 0; break;
      case 'hand': if (s.truck.t === null) callTruck(s); if (s.truck.t > 0) { left = 0; break; } // espera al camión
      // falls through
      case 'drop': {
        const need = f.st === 'hand' ? HAND : j.kind === 'clean' ? CLEAN_TIME : DROP, r = Math.min(left, need - f.t); f.t += r; left -= r;
        if (f.t >= need - 1e-9) {
          finishJob(s, j); f.jobs.shift(); f.job = f.jobs[0] ?? null;
          const nx = f.job != null && s.jobs.find(x => x.id === f.job);
          if (nx) { f.carry = { ...nx.items }; f.st = 'toDest'; f.path = route(s, tileOf(f), goalOf(s, nx.to)); }
          else { f.carry = null; f.job = null; f.jobs = []; f.st = 'idle'; }
        }
        break;
      }
      default: f.st = 'idle';
    }
  }
}
export const farmerName = id => FARMERS.find(f => f.id === id)?.name || '';

/* ---------- Acciones ---------- */
export function place(s, type, i, j, rot = 0) {
  const err = buyCheck(s, type); if (err) return { ok: false, msg: err };
  if (!canPlace(s, type, i, j, rot)) return { ok: false, msg: 'Ese lugar está ocupado' };
  const p = priceOf(s, type); s.coins -= p.coins || 0; s.stars -= p.stars || 0;
  if (TYPES[type].token) s.tokens[type]--;
  const e = { id: s.nextId++, type, i, j, rot };
  if (type === 'parcela') Object.assign(e, { crop: null, prog: 0, watered: false });
  if (MAKERS_AT[type]) Object.assign(e, { queue: [], done: [] });
  if (ANIMALS[type]) Object.assign(e, { hens: ANIMALS[type].start, eggs: Array(ANIMALS[type].start).fill(null), ready: 0 });
  if (PRODUCERS[type]) Object.assign(e, { prog: 0, ready: 0 });
  if (type === 'estanque') Object.assign(e, { fish: FISH.start, gold: 0, prog: null });
  s.ents.push(e); addXp(s, type === 'parcela' ? 1 : 3);
  if (type === 'tienda') fillShop(s);
  if (type === 'casita' && !s.farmers.some(f => f.id === 'r')) { s.farmers.push(farmer('r', i + 1.5, j + 2.5)); logro(s, 'chuy', 'Llegó Chuy, tu tercer granjero'); }
  if (TYPES[type].cat === 'deco') logro(s, 'deco', 'Primera decoración');
  return { ok: true, ent: e };
}
export function move(s, id, i, j, rot) {
  const e = ent(s, id); if (!e || TYPES[e.type].fixed) return { ok: false, msg: 'Este no se puede mover' };
  if (!canPlace(s, e.type, i, j, rot, id)) return { ok: false, msg: 'Ese lugar está ocupado' };
  e.i = i; e.j = j; e.rot = rot; return { ok: true };
}
export function remove(s, id) {
  const e = ent(s, id); const T = e && TYPES[e.type];
  if (!e || T.fixed || T.repair || T.unique) return { ok: false, msg: 'Este no se puede quitar' };
  if (e.type === 'parcela' && e.crop) return { ok: false, msg: 'Cosecha antes de quitarla' };
  if (T.token) { s.tokens[e.type] = (s.tokens[e.type] || 0) + 1; s.ents = s.ents.filter(x => x !== e); return { ok: true, token: true }; }
  if (PRODUCERS[e.type] && e.ready) return { ok: false, msg: 'Recoge la cosecha antes de quitarlo' };
  const p = priceOf(s, e.type); s.coins += Math.floor((p.coins || 0) / 2); s.stars += Math.floor((p.stars || 0) / 2);
  s.ents = s.ents.filter(x => x !== e); return { ok: true };
}
export function plant(s, id, crop) {
  const e = ent(s, id), C = CROPS[crop];
  if (!e || e.crop) return { ok: false };
  if (s.level < C.lv) return { ok: false, msg: `${C.name} se desbloquea en el nivel ${C.lv}` };
  if (s.coins < C.seed) return { ok: false, msg: 'Te faltan monedas para la semilla' };
  s.coins -= C.seed; e.crop = crop; e.prog = 0; e.watered = false; e.wUntil = null; e.cal = crop === 'calabaza' ? newCal(s, calMod(s, e)) : null; if (e.cal) Object.assign(e.cal, calProject(s, e)); return { ok: true };
}
export function water(s, id) {
  const e = ent(s, id); if (!e || !e.crop || e.prog >= 1 || e.watered) return { ok: false }; if (s.water < 1) return { ok: false, msg: 'El pozo se está llenando' };
  s.water--; e.watered = true; e.wUntil = e.cal ? Math.min(1, e.prog + 1 / calWaters(e.cal.h)) : null; return { ok: true };
}
// Vecinos de una calabaza en sus 4 lados (sin diagonales). Mientras crece, cada girasol o lavanda madura suma influencia por el
// tiempo que pasa junto a ella: el girasol la agranda, la lavanda la achica y cada calabaza vecina la achica. Sola, crece más.
// Con abejas cerca de la flor, esa flor cuenta doble. Al sembrar solo se guarda su suerte; el tamaño queda fijo al madurar.
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export function calNeighbors(s, e) {
  const n = { cal: 0, sol: 0, lav: 0 }, at = new Map(); for (const o of s.ents) if (o.type === 'parcela' && o.crop) at.set(o.i + ',' + o.j, o);
  for (const [di, dj] of SIDES) { const o = at.get((e.i + di) + ',' + (e.j + dj)); if (!o) continue;
    if (o.crop === 'calabaza') n.cal++;
    else if ((o.crop === 'girasol' || o.crop === 'lavanda') && o.prog >= 1) n[o.crop === 'girasol' ? 'sol' : 'lav'] += nearBees(s, o) ? 2 : 1; }
  return n;
}
export const calMod = (s, e) => { const n = calNeighbors(s, e); return (n.cal ? -n.cal : 1) + n.sol - n.lav; };
function calFrom(u, m) { // u: suerte base (0 a 1); m > 0 la empuja hacia arriba, m < 0 hacia abajo (como tomar la mejor o la peor de 1 + |m| tiradas)
  const v = m >= 0 ? Math.pow(u, 1 / (1 + m)) : 1 - Math.pow(1 - u, 1 / (1 - m));
  const q = Math.max(1e-12, 1 - v), h = calHeight(q), place = calPlace(q);
  return { q, h, m, place, cls: calClass(place).k };
}
function newCal(s, m = 0) { const u = rng(); return { id: s.nextId++, u, I: 0, ...calFrom(u, m) }; }
// Hacia dónde va la calabaza que crece, si sus vecinos siguen igual
export function calProject(s, e) { const c = e.cal; if (!c || c.u == null) return c; const m = c.done ? c.m : (c.I || 0) + calMod(s, e) * (1 - Math.min(1, e.prog)); return { ...c, ...calFrom(c.u, m) }; }
export const calTrend = (s, e) => { const p = calProject(s, e); return !p ? null : p.place <= 35 ? 'grande' : p.place >= 76 ? 'chica' : 'mediana'; };
// las calabazas del granero son una lista; si el granero gasta calabazas se van primero las más chicas
export function syncCals(s) {
  const n = s.inv.calabaza || 0;
  if (s.cals.length > n) { s.cals.sort((a, b) => a.h - b.h); s.cals.splice(0, s.cals.length - n); }
  while (s.cals.length < n) s.cals.push(newCal(s, 0));
}
export function storeCal(s, id) {
  syncCals(s); const c = s.cals.find(x => x.id === id); if (!c) return { ok: false };
  if (s.alacena.length >= CAL.pantry) return { ok: false, msg: `La alacena guarda hasta ${CAL.pantry} calabazas` };
  s.cals = s.cals.filter(x => x !== c); s.inv.calabaza--; if (!s.inv.calabaza) delete s.inv.calabaza; s.alacena.push(c); return { ok: true, c };
}
export function unstoreCal(s, id) {
  const c = s.alacena.find(x => x.id === id); if (!c) return { ok: false };
  if (roomFor(s, 'calabaza') < 1) return { ok: false, msg: 'El granero está lleno' };
  if (s.concurso.entry === id) s.concurso.entry = null;
  s.alacena = s.alacena.filter(x => x !== c); give(s, 'calabaza'); s.cals.push(c); return { ok: true };
}
export function sellCal(s, id) {
  syncCals(s); let c = s.cals.find(x => x.id === id), inPantry = false;
  if (!c) { c = s.alacena.find(x => x.id === id); inPantry = true; } if (!c) return { ok: false };
  if (inPantry) { s.alacena = s.alacena.filter(x => x !== c); if (s.concurso.entry === id) s.concurso.entry = null; }
  else { s.cals = s.cals.filter(x => x !== c); s.inv.calabaza--; if (!s.inv.calabaza) delete s.inv.calabaza; }
  const coins = calValue(c.h); s.coins += coins; s.stats.coinsEarned += coins; return { ok: true, coins };
}
export function enterCal(s, id) {
  const k = s.concurso; if (k.stage === 'espera') return { ok: false, msg: 'Aún no anuncian el concurso' };
  if (!s.alacena.some(x => x.id === id)) return { ok: false, msg: 'Solo concursan calabazas de la alacena' };
  k.entry = k.entry === id ? null : id; return { ok: true, on: k.entry === id };
}
// Llevar una medalla a Genesis: la calabaza pasa al perfil como coleccionable (se puede poner en la repisa o vender en el Bazar).
// Cuesta el oro que vale la medalla ahora. La clave la identifica para siempre: aunque la partida vuelva atrás o se copie,
// Genesis no deja exportar dos veces la misma calabaza.
const medalTok = () => 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
export const medalKey = m => m.tok || `v-${m.n}-${m.id}-${m.place}-${m.h}`;
export const exportCost = m => medalValue(m.place);
export function canExport(s, id) {
  const m = s.medallas.find(x => x.id === id); if (!m) return { ok: false };
  const cost = exportCost(m); if (s.coins < cost) return { ok: false, msg: `Te faltan monedas: llevarla cuesta ${cost}` };
  return { ok: true, m, cost };
}
// Ya la aceptó Genesis: sale de la bolsa, se cobra el oro y queda anotada en «En tu perfil».
export function exportMedal(s, id, info = {}) {
  const m = s.medallas.find(x => x.id === id); if (!m) return { ok: false };
  const cost = info.gratis ? 0 : Math.min(s.coins, exportCost(m)); s.coins -= cost;
  s.medallas = s.medallas.filter(x => x !== m);
  s.exportadas = [...(s.exportadas || []), { ...m, codigo: info.codigo || null, oro: cost }].slice(-50);
  return { ok: true, cost };
}
export function sellMedal(s, id) {
  const m = s.medallas.find(x => x.id === id); if (!m) return { ok: false };
  s.medallas = s.medallas.filter(x => x !== m); const coins = medalValue(m.place); s.coins += coins; s.stats.coinsEarned += coins; return { ok: true, coins };
}
// crece más rápido: fertilizante, abejas cerca (polinizan girasoles, flores y frutales)
export function nearBees(s, e) { return s.ents.some(b => b.type === 'colmena' && Math.abs(b.i + 1 - (e.i + .5)) <= 4.5 && Math.abs(b.j + 1 - (e.j + .5)) <= 4.5); }
export const bloomsNear = (s, b) => s.ents.filter(e => Math.abs(b.i + 1 - (e.i + .5)) <= 4.5 && Math.abs(b.j + 1 - (e.j + .5)) <= 4.5 && ((e.type === 'parcela' && CROPS[e.crop]?.bloom) || PRODUCERS[e.type] && e.type !== 'colmena')).length;
function growRate(s, e) {
  const C = CROPS[e.crop]; if (C.thirsty && !e.watered) return 0; // la caña solo crece si la riegas
  return (e.watered ? 2 : 1) * (s.up?.abono ? 1.2 : 1) * (C.bloom && nearBees(s, e) ? 1.25 : 1);
}
export function harvest(s, id) {
  const e = ent(s, id); if (!e || !e.crop || e.prog < 1) return { ok: false };
  const C = CROPS[e.crop], crop = e.crop, want = e.left || yieldOf(crop), got = Math.min(want, roomFor(s, crop));
  if (!got) return { ok: false, msg: 'El granero está lleno: vende o mejóralo' };
  if (e.left) { // ya se cosechó una parte: se recoge lo que faltaba, sin XP ni botín de nuevo
    give(s, crop, got); e.left = want - got; if (e.left) return { ok: true, crop, n: got, partial: true, gold: false, coins: 0, stars: 0, xp: 0 };
    e.crop = null; e.prog = 0; e.watered = false; e.wUntil = null; e.cal = null; e.left = 0; return { ok: true, crop, n: got, gold: false, coins: 0, stars: 0, xp: 0 };
  }
  const gold = rng() < lootChance(s);
  let cal = null;
  if (crop === 'calabaza') { syncCals(s); cal = e.cal || newCal(s, 0); }
  give(s, crop, got); s.stats.harvests++; addXp(s, C.xp);
  if (cal) { s.cals.push(cal); if (cal.place <= 10) { ev(s, { type: 'calgrande', cls: cal.cls, h: cal.h, id: cal.id }); logro(s, 'calgigante', 'Calabaza gigante'); } }
  let coins = 0, stars = 0;
  if (gold) { coins = C.price * 4; s.coins += coins; s.stats.golden++; logro(s, 'oro', 'Cosecha dorada'); }
  logro(s, 'h_' + crop, 'Primera cosecha de ' + C.name.toLowerCase());
  if (got < want) { e.left = want - got; return { ok: true, crop, n: got, partial: true, gold, coins, stars, xp: C.xp, cal }; } // no cupo todo: lo demás espera en la parcela
  e.crop = null; e.prog = 0; e.watered = false; e.wUntil = null; e.cal = null; e.left = 0;
  return { ok: true, crop, n: got, gold, coins, stars, xp: C.xp, cal };
}
export function repair(s, id) {
  const e = ent(s, id), T = TYPES[e.type]; if (!e.broken) return { ok: false };
  if (s.level < T.lv) return { ok: false, msg: `Se repara en el nivel ${T.lv}` };
  if (s.coins < T.repair) return { ok: false, msg: 'Te faltan monedas' };
  s.coins -= T.repair; e.broken = false; addXp(s, 10); logro(s, 'r_' + e.type, T.name + ' reparado');
  return { ok: true };
}
export function repairPier(s) {
  if (!s.pier.broken) return { ok: false };
  if (s.level < PIER.lv) return { ok: false, msg: `El muelle se repara en el nivel ${PIER.lv}` };
  if (s.coins < PIER.cost) return { ok: false, msg: 'Te faltan monedas' };
  s.coins -= PIER.cost; s.pier.broken = false; addXp(s, 5); logro(s, 'r_muelle', 'Muelle reparado');
  s.ship.phase = 'fuera'; s.ship.t = SHIP.away - SHIP.first; s.ship.order = null;
  return { ok: true };
}
// Plaza de eventos: empieza en ruinas y se repara en el nivel 5 o al minuto 35 de juego, lo que pase primero
export const plazaReady = s => s.level >= PLAZA.lv || s.now >= PLAZA.at;
export function repairPlaza(s) {
  if (!s.plaza?.broken) return { ok: false };
  if (!plazaReady(s)) return { ok: false, msg: `La plaza se repara en el nivel ${PLAZA.lv} o al minuto ${Math.round(PLAZA.at / 60)} de juego` };
  if (s.coins < PLAZA.cost) return { ok: false, msg: 'Te faltan monedas' };
  s.coins -= PLAZA.cost; s.plaza.broken = false; addXp(s, 10); logro(s, 'r_plaza', 'Plaza de eventos reparada'); return { ok: true };
}
// Electricidad (nivel 8): cada máquina eléctrica saca el doble por tanda. Cada mañana del juego llega el recibo de luz;
// si no alcanza el dinero, ese día las máquinas trabajan sin luz (sin deudas). Con la granja cerrada o en pausa no corre el día, así que no se cobra.
export const LUZ = { lv: 8,
  molino: { cost: 500, bill: 20, name: 'Motor eléctrico del molino' },
  panaderia: { cost: 700, bill: 30, name: 'Horno eléctrico de la panadería' },
  casa: { cost: 600, bill: 25, name: 'Horno eléctrico de la cocina' } };
export const luzBill = s => Object.keys(s.luz?.has || {}).reduce((a, k) => a + (LUZ[k]?.bill || 0), 0);
export const electric = (s, e) => !!(s.luz?.has?.[e.type] && !s.luz.off);
export function buyLuz(s, type) {
  const X = LUZ[type]; if (!X) return { ok: false }; s.luz ||= { has: {}, off: false, dia: 0 };
  if (s.luz.has[type]) return { ok: false, msg: 'Ya es eléctrico' };
  if (s.level < LUZ.lv) return { ok: false, msg: `La electricidad llega en el nivel ${LUZ.lv}` };
  if (s.coins < X.cost) return { ok: false, msg: 'Te faltan monedas' };
  s.coins -= X.cost; s.luz.has[type] = 1; s.luz.off = false; addXp(s, 10); logro(s, 'luz', 'Primera máquina eléctrica'); return { ok: true };
}
function luzMorning(s) {
  const bill = luzBill(s); if (!bill) return;
  if (s.coins >= bill) { s.coins -= bill; s.luz.off = false; ev(s, { type: 'luz_recibo', coins: bill }); }
  else { s.luz.off = true; ev(s, { type: 'luz_corte', coins: bill }); }
}
// Pausa: nada avanza (cultivos, animales, barco, camión, concurso, día y noche). Solo se usan menús.
export function setPausa(s, on) { s.pausa = !!on; return { ok: true, on: s.pausa }; }
export const shipIn = s => s.ship.phase === 'fuera' ? SHIP.away - s.ship.t : s.ship.phase === 'llegando' ? SHIP.arrive - s.ship.t : 0;
export function buyHen(s, id) {
  const e = ent(s, id), A = ANIMALS[e.type]; if (e.broken || e.hens >= A.max) return { ok: false, msg: `Ya no caben más ${A.many}` };
  if (e.hens >= animalCap(s, e)) return { ok: false, msg: `Más ${A.many} en el nivel ${A.earlyLv}` };
  if (s.coins < A.price) return { ok: false, msg: 'Te faltan monedas' };
  s.coins -= A.price; e.hens++; e.eggs.push(null); return { ok: true };
}
export function feed(s, id) {
  const e = ent(s, id); if (e.broken) return { ok: false };
  if (e.type === 'estanque') return feedFish(s, id);
  const A = ANIMALS[e.type], f = A.food; let n = 0;
  for (let k = 0; k < e.hens; k++) if (e.eggs[k] === null && (s.inv[f] || 0) > 0) { take(s, { [f]: 1 }); e.eggs[k] = -1; n++; }
  if (n) { addJob(s, 'feed', { [f]: n }, e.id, e.id); return { ok: true, n }; }
  return { ok: false, msg: e.eggs.some(x => x === null) ? `Necesitas ${ITEMS[f].name.toLowerCase()} para alimentarlas` : e.eggs.some(x => x === -1) ? 'La comida va en camino' : 'Ya comieron' };
}
export function collectEggs(s, id) {
  const e = ent(s, id); if (!e.ready) return { ok: false };
  const out = ANIMALS[e.type].out, room = roomFor(s, out); const n = Math.min(e.ready, room);
  if (!n) return { ok: false, msg: 'El granero está lleno' };
  e.ready -= n; give(s, out, n); addXp(s, GOODS[out].xp * n); logro(s, out, { huevo: 'Primer huevo', leche: 'Primera leche', lana: 'Primera lana' }[out] || 'Primer ' + out);
  const gold = loot(s, out, n);
  return { ok: true, n, out, gold, coins: gold * ITEMS[out].price * 4 };
}
// Árboles y colmenas
export function collectProd(s, id) {
  const e = ent(s, id), P = PRODUCERS[e?.type]; if (!P || !e.ready) return { ok: false };
  const n = Math.min(e.ready, roomFor(s, P.out)); if (!n) return { ok: false, msg: 'El granero está lleno' };
  e.ready -= n; give(s, P.out, n); addXp(s, GOODS[P.out].xp * n); logro(s, P.out, 'Primera cosecha de ' + GOODS[P.out].name.toLowerCase());
  const gold = loot(s, P.out, n);
  return { ok: true, n, out: P.out, gold, coins: gold * ITEMS[P.out].price * 4 };
}
// Estanque: comen poco maíz, crían despacio; solo se vende lo que pasa del mínimo
export function feedFish(s, id) {
  const e = ent(s, id); if (e.prog !== null) return { ok: false, msg: e.prog === -1 ? 'La comida va en camino' : 'Ya comieron' };
  const need = Math.ceil(e.fish / FISH.perFood); if ((s.inv.maiz || 0) < need) return { ok: false, msg: `Necesitas ${need} maíz` };
  take(s, { maiz: need }); e.prog = -1; addJob(s, 'feed', { maiz: need }, e.id, e.id); return { ok: true, n: need };
}
export function collectFish(s, id) {
  const e = ent(s, id), extra = e.fish - FISH.min; if (extra <= 0) return { ok: false, msg: `Se venden desde ${FISH.min + 1} peces` };
  const n = Math.min(extra, roomFor(s, 'pescado')); if (!n) return { ok: false, msg: 'El granero está lleno' };
  e.fish -= n; give(s, 'pescado', n); addXp(s, GOODS.pescado.xp * n); logro(s, 'pescado', 'Primer pescado');
  return { ok: true, n, out: 'pescado' };
}
export function queueRecipe(s, id, rec) {
  const e = ent(s, id), R = RECIPES[rec];
  if (e.broken) return { ok: false };
  if (s.level < R.lv) return { ok: false, msg: `Se desbloquea en el nivel ${R.lv}` };
  if (!cakeOk(s, rec)) return { ok: false, msg: 'Necesitas el recetario de pasteles' };
  if (e.queue.length + e.done.length >= QUEUE_MAX) return { ok: false, msg: 'La fila está llena' };
  if (!has(s, R.needs)) return { ok: false, msg: 'Te faltan ingredientes' };
  const inBarn = e.type === 'granero'; // el azúcar se saca en el mismo granero: nadie tiene que caminar
  take(s, R.needs); const q = { id: s.nextId++, rec, prog: 0, wait: !inBarn }; e.queue.push(q);
  if (!inBarn) addJob(s, 'mill', { ...R.needs }, e.id, { e: e.id, q: q.id });
  return { ok: true };
}
export function collectGoods(s, id) {
  const e = ent(s, id); if (!e.done.length) return { ok: false };
  const out = [];
  while (e.done.length) { // cada tanda sale completa (6 panes, 12 tortillas…); la XP es por tanda
    const d = e.done[0], k = typeof d === 'string' ? d : d.k, n = typeof d === 'string' ? batchOf(k) : d.n; if (roomFor(s, k) < n) break;
    e.done.shift(); give(s, k, n); addXp(s, RECIPES[k]?.xp ?? GOODS[k].xp * n); logro(s, 'g_' + k, 'Primera vez: ' + GOODS[k].name.toLowerCase()); out.push(k);
  }
  return out.length ? { ok: true, out } : { ok: false, msg: 'El granero está lleno' };
}
export function sell(s, k, q = 1) {
  if ((s.inv[k] || 0) < q) return { ok: false };
  take(s, { [k]: q }); const c = sellValue(k, q); s.coins += c; s.stats.coinsEarned += c; return { ok: true, coins: c };
}
export function upgradeBarn(s) {
  const nx = BARN[s.barnLv + 1]; if (!nx) return { ok: false, msg: 'Ya está al máximo' };
  if (s.level < nx.lv) return { ok: false, msg: `Se mejora en el nivel ${nx.lv}` };
  if (s.coins < nx.cost) return { ok: false, msg: 'Te faltan monedas' };
  s.coins -= nx.cost; s.barnLv++; addXp(s, 8); return { ok: true };
}

export function buyCarretilla(s) {
  if (s.up.carretilla) return { ok: false, msg: 'Ya la tienes' };
  if (s.level < CARRETILLA.lv) return { ok: false, msg: `Se compra en el nivel ${CARRETILLA.lv}` };
  if (s.coins < CARRETILLA.cost) return { ok: false, msg: 'Te faltan monedas' };
  s.coins -= CARRETILLA.cost; s.up.carretilla = 1; logro(s, 'carretilla', 'Carretilla nueva'); return { ok: true };
}
// Mercado del barco: trae siempre 2 insumos básicos (si ya hay), una mejora y lo demás al azar.
// Los adornos del barco tienen tope de 3 por tipo, contando los colocados y los guardados.
export const DECO_MAX = 3;
export const decoCount = (s, k) => s.ents.filter(e => e.type === k).length + (s.tokens?.[k] || 0);
function newMarket(s) {
  const pool = MARKET.filter(m => m.lv <= s.level && !(m.kind === 'up' && s.up[m.k]) && !(m.kind === 'deco' && decoCount(s, m.k) >= DECO_MAX));
  const pickN = [], ups = pool.filter(m => m.kind === 'up'), basics = pool.filter(m => m.basic), rest = pool.filter(m => m.kind !== 'up' && !m.basic);
  while (pickN.length < Math.min(2, basics.length)) { const m = pick(basics); if (!pickN.includes(m)) pickN.push(m); }
  if (ups.length) pickN.push(pick(ups));
  const want = Math.min(5, pool.length);
  for (let g = 0; pickN.length < want && g < 200; g++) { const m = pick(rest.length ? rest : pool); if (!pickN.includes(m)) pickN.push(m); }
  return pickN.map(m => ({ id: m.id, sold: false }));
}
export function buyMarket(s, id) {
  const sh = s.ship; if (sh.phase !== 'atracado') return { ok: false, msg: 'Solo se compra con el barco atracado' };
  const o = sh.market?.find(x => x.id === id), M = MARKET.find(m => m.id === id); if (!o || o.sold) return { ok: false };
  if (s.coins < (M.coins || 0)) return { ok: false, msg: 'Te faltan monedas' };
  if (s.stars < (M.stars || 0)) return { ok: false, msg: 'Te faltan estrellas' };
  if (M.kind === 'item' && roomFor(s, M.k) < M.q) return { ok: false, msg: 'No cabe en el granero' };
  if (M.kind === 'deco' && decoCount(s, M.k) >= DECO_MAX) return { ok: false, msg: `Ya tienes ${DECO_MAX}` };
  s.coins -= M.coins || 0; s.stars -= M.stars || 0; o.sold = true;
  if (M.kind === 'item') give(s, M.k, M.q);
  if (M.kind === 'deco') s.tokens[M.k] = (s.tokens[M.k] || 0) + 1;
  if (M.kind === 'up') { s.up[M.k] = 1; if (M.k === 'regadera') s.water += 4; }
  logro(s, 'mercado', 'Primera compra al barco');
  return { ok: true, M };
}
// Festival de pasteles
export function festGive(s, k) {
  if (s.fest.stage !== 'mision') return { ok: false };
  if (s.plaza?.broken) return { ok: false, msg: 'Primero repara la plaza de eventos' };
  const need = (FEST.need[k] || 0) - (s.fest.given[k] || 0) - s.jobs.filter(j => j.kind === 'fest').reduce((a, j) => a + (j.items[k] || 0), 0);
  if (need <= 0) return { ok: false, msg: 'Ya va completo' };
  const q = Math.min(need, s.inv[k] || 0); if (!q) return { ok: false, msg: 'Te faltan productos' };
  take(s, { [k]: q }); addJob(s, 'fest', { [k]: q }, 'fest', null); return { ok: true, q };
}
export const festSteps = s => [
  { k: 'recetario', txt: 'Consigue el recetario de pasteles', done: !!s.flags.recetario },
  { k: 'molino', txt: 'Repara el molino', done: s.ents.some(e => e.type === 'molino' && !e.broken) },
  { k: 'panaderia', txt: 'Construye la panadería', done: s.ents.some(e => e.type === 'panaderia') },
  { k: 'plaza', txt: 'Repara la plaza de eventos', done: !s.plaza?.broken },
  { k: 'decos', txt: `Pon ${FEST.decos} decoraciones`, done: s.ents.filter(e => TYPES[e.type].cat === 'deco').length >= FEST.decos },
  ...Object.entries(FEST.need).map(([k, q]) => ({ k, txt: `Lleva ${q} ${ITEMS[k].name.toLowerCase()}${q > 1 ? (k === 'pan' ? 'es' : 'es') : ''} al festival`, done: (s.fest.given[k] || 0) >= q, give: k, have: s.fest.given[k] || 0, q })),
];

/* ---------- Pedidos ---------- */
function available(s) {
  const a = Object.keys(CROPS).filter(k => CROPS[k].lv <= s.level);
  for (const [t, A] of Object.entries(ANIMALS)) if (s.ents.some(e => e.type === t && !e.broken) || (t === 'gallinero' && s.level >= 2)) a.push(A.out);
  for (const [k, r] of Object.entries(RECIPES)) if (r.lv <= s.level && cakeOk(s, k) && (r.at !== 'queseria' || s.ents.some(e => e.type === 'queseria')) && (!r.needs.leche || s.ents.some(e => e.type === 'establo')) && !Object.keys(r.needs).some(n => GOODS[n]?.rare) && !Object.keys(r.needs).some(n => ['manzana', 'naranja', 'uva'].includes(n) && !s.ents.some(e => PRODUCERS[e.type]?.out === n))) a.push(k);
  for (const [t, P] of Object.entries(PRODUCERS)) if (s.ents.some(e => e.type === t)) a.push(P.out);
  if (s.ents.some(e => e.type === 'estanque')) a.push('pescado');
  const shop = shopOpen(s); // con tienda: el camión pide ingredientes y la tienda productos orgánicos
  return [...new Set(a)].filter(k => !(shop && isOrg(k)));
}
function shopPool(s) {
  return Object.entries(RECIPES).filter(([k, r]) => isOrg(k) && cakeOk(s, k) && !(CAL_LATE.has(k) && s.level < 7) && r.lv <= s.level && (r.at !== 'queseria' || s.ents.some(e => e.type === 'queseria')) && (!r.needs.leche || s.ents.some(e => e.type === 'establo')) && !Object.keys(r.needs).some(n => GOODS[n]?.rare) && !Object.keys(r.needs).some(n => ['manzana', 'naranja', 'uva'].includes(n) && !s.ents.some(e => PRODUCERS[e.type]?.out === n))).map(([k]) => k);
}
// Lo empacado se pide por media docena o docena (las tortillas, por paquete de 12 o dos)
const packQ = (k, q) => !ITEMS[k]?.pack ? q : k === 'tortillas' ? (q >= 3 ? 24 : 12) : k === 'huevo' ? (q >= 3 ? 12 : 6) : (q >= 2 ? 12 : 6);
// XP de un pedido: los huevos van por docena, así que cuentan como antes (un pedido de 12 da lo que daban 4)
const orderXp = items => Object.entries(items).reduce((a, [k, q]) => a + ITEMS[k].xp * (k === 'huevo' ? q / 3 : q), 0);
const packAll = items => { for (const k of Object.keys(items)) items[k] = packQ(k, items[k]); return items; };
function makeShopOrder(s) {
  const pool = shopPool(s); if (!pool.length) return null;
  const kinds = 1 + (rng() < .45 && pool.length > 1 ? 1 : 0), items = {}, ch = [];
  while (ch.length < kinds) { const k = pick(pool); if (!ch.includes(k)) ch.push(k); }
  for (const k of ch) items[k] = 1 + Math.floor(rng() * 2);
  packAll(items);
  const value = Object.entries(items).reduce((a, [k, q]) => a + ITEMS[k].price * q, 0), xp = orderXp(items);
  return { id: s.nextId++, items, value, xp: Math.round(xp * 1.6), stars: rng() < .15 ? 1 : 0, who: pick(['Doña Rosa', 'Don Pepe', 'Mari', 'Toño', 'La maestra Ana', 'Don Lalo', 'Sofi', 'El cartero Memo']) };
}
function fillShop(s) { if (s.tienda) return; if (!s.ents.some(e => e.type === 'tienda')) return; while (s.shop.length + s.shopWait.length + s.shopSent.length < 3) { const o = makeShopOrder(s); if (!o) break; s.shop.push(o); } }
export function deliverShop(s, id) {
  const o = s.shop.find(x => x.id === id); if (!o) return { ok: false };
  if (!has(s, o.items)) return { ok: false, msg: 'Te faltan productos' };
  take(s, o.items); const coins = orderCoins(s, o, SHOP_RATE);
  s.shop = s.shop.filter(x => x !== o); s.shopSent.push({ ...o, coins });
  addJob(s, 'shop', { ...o.items }, 'tienda', o.id); return { ok: true, coins };
}
export function discardShop(s, id) { s.shop = s.shop.filter(x => x.id !== id); s.shopWait.push(TOWN_REFILL); return { ok: true }; }
export function setShopName(s, name) { s.shopName = String(name || '').replace(/[<>]/g, '').trim().slice(0, 24); return { ok: true }; }
function makeOrder(s, big) {
  const pool = available(s).filter(k => !(CAL_LATE.has(k) && s.level < 7)), kinds = big ? Math.min(pool.length, 2 + (rng() < .5 ? 1 : 0)) : 1 + Math.floor(rng() * Math.min(3, pool.length));
  const items = {}, chosen = [];
  while (chosen.length < kinds) { let k = pick(pool); if (CAL_LATE.has(k) && rng() < .75) k = pick(pool); if (!chosen.includes(k)) chosen.push(k); }
  for (const k of chosen) { const p = ITEMS[k].price; const base = p <= 8 ? 4 : p <= 22 ? 3 : 2; items[k] = k === 'calabaza' ? 1 + Math.floor(rng() * 2) : big ? Math.max(1, Math.round((base + Math.floor(rng() * 3)) * 1.3)) : Math.max(1, base - 1 + Math.floor(rng() * 2)); }
  if (!big) { // camión: de 6 a 8 unidades (unas 7), más de lo barato que de lo caro
    for (const k of chosen) items[k] = 1; const T = 6 + Math.floor(rng() * 3), w = chosen.map(k => k === 'calabaza' ? 0 : 1 / ITEMS[k].price), W = w.reduce((a, b) => a + b, 0) || 1;
    for (let n = chosen.length; n < T; n++) { let r = rng() * W, i = 0; while (i < w.length - 1 && r > w[i]) { r -= w[i]; i++; } items[chosen[i]]++; }
  }
  packAll(items);
  const value = Object.entries(items).reduce((a, [k, q]) => a + ITEMS[k].price * q, 0);
  const xp = orderXp(items);
  return { items, value, xp: Math.round(xp * (big ? 2 : 1.5)), stars: big ? 2 + (rng() < .4 ? 1 : 0) : (rng() < .12 ? 1 : 0) };
}
export const orderCoins = (s, o, mult) => Math.round(o.value * mult * (1 + charmBonus(charm(s))));
function fillTown(s) { while (s.town.length + s.townWait.length + (s.townSent?.length || 0) < 3) s.town.push({ id: s.nextId++, ...townOrder(s) }); }
export function deliverTown(s, id) {
  const o = s.town.find(x => x.id === id); if (!o) return { ok: false };
  if (!has(s, o.items)) return { ok: false, msg: 'Te faltan productos' };
  take(s, o.items); const coins = orderCoins(s, o, 1.35);
  s.town = s.town.filter(x => x !== o); s.townSent.push({ ...o, coins });
  addJob(s, 'town', { ...o.items }, 'board', o.id);
  return { ok: true, coins, xp: o.xp, stars: o.stars, sent: true };
}
export function discardTown(s, id) { s.town = s.town.filter(x => x.id !== id); s.townWait.push(TOWN_REFILL); return { ok: true }; }
// Pedidos de los vecinos: carritos con pocas cosas al inicio, para que la dificultad suba despacio
const NEIGHBORS = ['Doña Rosa', 'Don Pepe', 'Mari', 'Toño', 'Don Lalo', 'Sofi', 'Doña Chela', 'Memo'];
// El vehículo marca el volumen: carretilla (poco), auto (mediano) y camión (grande)
function makeVecino(s, veh = 'carretilla') {
  const car = veh === 'auto';
  let pool = car ? available(s).filter(k => !CAL_LATE.has(k)) : Object.keys(CROPS).filter(k => CROPS[k].lv <= s.level && !CAL_LATE.has(k) && !CROPS[k].bloom);
  if (!car && s.ents.some(e => e.type === 'gallinero' && !e.broken)) pool.push('huevo');
  if (!pool.length) pool = ['trigo'];
  // las tortillas son las favoritas de los vecinos: las piden más que cualquier otra cosa, sin estar de moda
  const tort = s.level >= RECIPES.tortillas.lv && s.ents.some(e => e.type === 'molino' && !e.broken);
  if (tort && !pool.includes('tortillas')) pool.push('tortillas');
  const kinds = Math.min(pool.length, car ? 1 + (rng() < .5 ? 1 : 0) : s.level >= 2 && rng() < .3 ? 2 : 1), items = {}, chosen = [];
  if (tort && rng() < .45) chosen.push('tortillas');
  for (let g = 0; chosen.length < kinds && g < 100; g++) { const k = pick(pool); if (!chosen.includes(k)) chosen.push(k); }
  for (const k of chosen) { const p = ITEMS[k].price; items[k] = car ? (p <= 8 ? 3 + Math.floor(rng() * 3) : p <= 22 ? 2 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * 2)) : (p <= 8 ? 2 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * 2)); }
  packAll(items);
  const value = Object.entries(items).reduce((a, [k, q]) => a + ITEMS[k].price * q, 0), xp = orderXp(items);
  return { items, value, xp: Math.round(xp * 1.5) + 1, stars: car && rng() < .08 ? 1 : 0, vecino: pick(NEIGHBORS), veh };
}
// Nivel 1: solo carretillas. Nivel 2: carretillas y autos. Nivel 3: también camiones. Nivel 4: solo camiones hasta que abras la tienda; con tienda vuelven todos
export function vehicleFor(s) {
  const r = rng(), shop = shopOpen(s);
  if (s.level <= 1) return 'carretilla';
  if (s.level === 2) return r < .5 ? 'carretilla' : 'auto';
  if (s.level === 3 || shop) return r < .3 ? 'carretilla' : r < .6 ? 'auto' : 'camion';
  return 'camion';
}
export const vehOf = o => o.veh || (o.vecino ? 'carretilla' : 'camion');
const townOrder = s => { const v = vehicleFor(s); return v === 'camion' ? { ...makeOrder(s, false), veh: 'camion' } : makeVecino(s, v); };
// Barco: el primero solo pide trigo y zanahorias; después 2 cosas fáciles y, ya con experiencia, a veces 3
function makeShipOrder(s, n, sells = new Set()) {
  if (n <= 1) return { items: { trigo: 6, zanahoria: 4 }, value: 6 * ITEMS.trigo.price + 4 * ITEMS.zanahoria.price, xp: 20, stars: 1 };
  let all = available(s).filter(k => !(CAL_LATE.has(k) && s.level < 7) && !sells.has(k)); // no pide lo que vende en esta visita
  if (!all.length) all = available(s).filter(k => !CAL_LATE.has(k));
  const simple = all.filter(k => CROPS[k] || ANIMALS_OUT.has(k));
  const pool = n <= 4 || rng() < .5 ? simple : all;
  const kinds = Math.min(pool.length, n <= 4 ? 2 : 2 + (rng() < .35 ? 1 : 0)), items = {}, chosen = [];
  while (chosen.length < kinds) { const k = pick(pool); if (!chosen.includes(k)) chosen.push(k); }
  const grow = Math.min(1.5, 1 + Math.max(0, s.level - 5) * .08);
  for (const k of chosen) { const p = ITEMS[k].price; const [a, b] = p <= 8 ? [4, 6] : p <= 22 ? [2, 4] : [1, 2]; items[k] = Math.max(1, Math.round((a + Math.floor(rng() * (b - a + 1))) * grow)); }
  packAll(items);
  const value = Object.entries(items).reduce((a, [k, q]) => a + ITEMS[k].price * q, 0), xp = orderXp(items);
  return { items, value, xp: Math.round(xp * 2), stars: n <= 3 ? 1 : 2 + (rng() < .3 ? 1 : 0) };
}
function newShipOrder(s) {
  const sh = s.ship; sh.n = (sh.n ?? s.stats.ships) + 1; sh.dock = sh.n <= 1 ? SHIP.firstDock : SHIP.docked;
  sh.market = sh.n <= 1 ? [] : newMarket(s); // primero lo que vende, para no pedir eso mismo
  const o = makeShipOrder(s, sh.n, new Set(sh.market.map(o => MARKET.find(m => m.id === o.id)).filter(m => m.kind === 'item').map(m => m.k))); s.ship.order = { rows: Object.entries(o.items).map(([k, q]) => ({ k, q, loaded: false, sent: false })), value: o.value, xp: o.xp, stars: o.stars }; }
export function loadShip(s, idx) {
  const sh = s.ship; if (sh.phase !== 'atracado') return { ok: false };
  const r = sh.order.rows[idx]; if (!r || r.loaded || r.sent) return { ok: false };
  if ((s.inv[r.k] || 0) < r.q) return { ok: false, msg: 'Te faltan productos' };
  take(s, { [r.k]: r.q }); r.sent = true;
  addJob(s, 'ship', { [r.k]: r.q }, 'pier', idx);
  return { ok: true, sent: true };
}

/* ---------- Tiempo ---------- */
export function tick(s, dt) {
  if (s.pausa) return;
  s.now += dt;
  const WM = waterMax(s);
  const WE = waterEvery(s); if (s.water < WM) { s.waterT += dt; while (s.waterT >= WE && s.water < WM) { s.waterT -= WE; s.water++; } } else s.waterT = 0;
  // día y noche: de noche los granjeros limpian los criaderos
  const d0 = s.day ?? .12; s.day = (d0 + dt / DAY_LEN) % 1;
  if (s.day < d0 && s.luz) { s.luz.dia = (s.luz.dia || 0) + 1; luzMorning(s); } // amaneció: recibo de luz
  const night = s.day >= NIGHT[0] && s.day < NIGHT[1];
  if (night && !s.night) for (const e of s.ents) if (CLEANS[e.type] && !e.broken && !s.jobs.some(j => j.kind === 'clean' && j.ref === e.id)) addJob(s, 'clean', {}, e.id, e.id);
  s.night = night;
  for (const e of s.ents) {
    if (e.type === 'parcela' && e.crop && e.prog < 1) {
      const p0 = e.prog; e.prog = Math.min(1, e.prog + dt * growRate(s, e) / cropTime(e));
      if (e.cal && e.cal.u != null && !e.cal.done) { // influencia de los vecinos durante lo que creció en este rato
        e.cal.I = (e.cal.I || 0) + calMod(s, e) * (e.prog - p0); e.cal.t = (e.cal.t || 0) + dt;
        if (e.cal.t >= 2 || e.prog >= 1) { e.cal.t = 0; Object.assign(e.cal, calProject(s, e)); } // la altura proyectada mueve su tiempo y sus riegos
        if (e.prog >= 1) { Object.assign(e.cal, calFrom(e.cal.u, e.cal.I)); e.cal.done = 1; } // al madurar se fija el tamaño
      } if (e.watered && e.wUntil != null && e.prog >= e.wUntil && e.prog < 1) { e.watered = false; e.wUntil = null; } }
    if (PRODUCERS[e.type] && e.ready < PRODUCERS[e.type].max) {
      const P = PRODUCERS[e.type], k = e.type === 'colmena' ? (bloomsNear(s, e) >= 3 ? 1.5 : 1) : (nearBees(s, e) ? 1.25 : 1);
      e.prog += dt * k / P.time; while (e.prog >= 1) { e.prog -= 1; e.ready = Math.min(P.max, e.ready + P.n); }
    }
    if (e.type === 'estanque' && e.prog !== null && e.prog >= 0) {
      e.prog += dt / FISH.time;
      if (e.prog >= 1) { e.prog = null; const born = Math.min(FISH.max - e.fish, Math.max(1, Math.floor(e.fish / 4))); let g = 0; for (let k = 0; k < born; k++) if (rng() < lootChance(s)) g++; e.fish += born - g; e.gold = (e.gold || 0) + g; if (born) ev(s, { type: 'peces', at: e.id, born, gold: g }); if (g) logro(s, 'pezdorado', 'Pez dorado'); }
    }
    if (ANIMALS[e.type] && !e.broken) { const T = ANIMALS[e.type].time; for (let k = 0; k < e.eggs.length; k++) if (e.eggs[k] !== null && e.eggs[k] >= 0) { e.eggs[k] += dt / T; if (e.eggs[k] >= 1) { e.eggs[k] = null; e.ready = Math.min(e.ready + 1, readyMax(e)); } } }
    if (MAKERS_AT[e.type] && !e.broken) {
      let left = dt;
      while (left > 0) {
        const q = e.queue.find(x => !x.wait); if (!q) break;
        const T = RECIPES[q.rec].time, need = (1 - q.prog) * T;
        if (left >= need) { left -= need; e.queue.splice(e.queue.indexOf(q), 1); e.done.push(electric(s, e) ? { k: q.rec, n: batchOf(q.rec) * 2, luz: 1 } : q.rec); } else { q.prog += left / T; left = 0; }
      }
    }
  }
  for (let k = 0; k < s.townWait.length; k++) s.townWait[k] -= dt;
  while (s.townWait.length && s.townWait[0] <= 0) { s.townWait.shift(); s.town.push({ id: s.nextId++, ...townOrder(s) }); }
  for (let k = 0; k < s.shopWait.length; k++) s.shopWait[k] -= dt;
  while (s.shopWait.length && s.shopWait[0] <= 0) { s.shopWait.shift(); fillShop(s); }
  if (s.fest.stage === 'fiesta') { s.fest.t += dt; if (s.fest.t >= FEST.party) { s.fest.stage = 'hecho'; earn(s, FEST.coins, 40, FEST.stars); s.tokens.kiosco = (s.tokens.kiosco || 0) + 1; logro(s, 'festival', 'Festival de pasteles'); ev(s, { type: 'fiesta_fin', coins: FEST.coins, stars: FEST.stars }); } }
  if (s.receta?.stage === 'espera' && s.now >= RECETA.at && s.ents.some(e => e.type === 'gallinero' && !e.broken)) { s.receta.stage = 'aqui'; ev(s, { type: 'receta_llega' }); }
  shopTick(s, dt);
  calTick(s, dt);
  // camión: llega, espera mientras haya pedidos en camino y se va
  if (s.truck.t > 0) s.truck.t = Math.max(0, s.truck.t - dt);
  for (const f of s.farmers) farmerTick(s, f, dt);
  if (s.truck.t === 0 && !s.townSent.length) { s.truck.t = null; ev(s, { type: 'camion_sale' }); }
  if (s.level >= 2 && !s.pier.broken) {
    const sh = s.ship; sh.t += dt;
    if (sh.phase === 'fuera' && sh.t >= SHIP.away) { sh.phase = 'llegando'; sh.t = 0; newShipOrder(s); sh.first = false; ev(s, { type: 'barco' }); }
    else if (sh.phase === 'llegando' && sh.t >= SHIP.arrive) { sh.phase = 'atracado'; sh.t = 0; ev(s, { type: 'atraca' }); }
    else if (sh.phase === 'atracado' && sh.t >= dockTime(s) && !shipPending(s)) { sh.phase = 'zarpando'; sh.t = 0; ev(s, { type: 'zarpa' }); }
    else if (sh.phase === 'zarpando' && sh.t >= SHIP.leave) { sh.phase = 'fuera'; sh.t = 0; sh.order = null; }
  }
}

// Concurso de calabazas: se anuncia al minuto 65, abre al minuto 75 de juego y se repite cada 60 min
function calTick(s, dt) {
  const k = s.concurso; if (!k) return;
  if (k.stage === 'espera' && s.now >= k.next - CAL.announce) {
    if (s.level < CAL.lv) k.next = s.now + CAL.announce + 1800; // aún sin calabazas: se pospone media hora
    else { k.stage = 'anunciado'; ev(s, { type: 'cal_anuncio', n: k.n + 1, en: k.next - s.now }); }
  } else if (k.stage === 'anunciado' && s.now >= k.next) { k.stage = 'abierto'; k.t = 0; ev(s, { type: 'cal_abre', n: k.n + 1 }); }
  else if (k.stage === 'abierto') {
    k.t += dt;
    if (k.t >= CAL.open) {
      const c = s.alacena.find(x => x.id === k.entry); k.n++;
      if (c) {
        s.alacena = s.alacena.filter(x => x !== c);
        const m = { id: s.nextId++, place: c.place, h: c.h, cls: c.cls, n: k.n, tok: medalTok() };
        s.medallas.push(m); addXp(s, CAL.xp); logro(s, 'concurso', 'Primer concurso de calabazas'); if (c.place <= 10) logro(s, 'top10', 'Top 10 del concurso'); if (c.place === 1) logro(s, 'campeon', 'Campeón de calabazas');
        ev(s, { type: 'cal_fin', place: c.place, h: c.h, cls: c.cls, n: k.n, value: medalValue(c.place) });
      } else ev(s, { type: 'cal_fin', none: true, n: k.n });
      k.stage = 'espera'; k.entry = null; k.t = 0; k.next += CAL.every; if (k.next < s.now) k.next = s.now + CAL.every;
    }
  }
  if ((s.inv.calabaza || 0) !== s.cals.length) syncCals(s);
}
