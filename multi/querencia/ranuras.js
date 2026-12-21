// Mis granjas: cada granja con nombre se guarda en su propio espacio del teléfono.
// El jugador le pone nombre al minuto 1:30 de juego; antes de eso no ocupa espacio.
// Se guardan hasta MAX granjas y cada una dura DIAS días desde la última vez que se jugó.
export const MAX = 5;
export const DIAS = 30;
export const MIN_SEG = 90; // 1:30 de juego antes de pedir el nombre
export const LARGO = 24;   // letras del nombre

const DIA_MS = 86400000;
const leer = (st, k) => { try { return st.getItem(k); } catch (e) { return null; } };
const escribir = (st, k, v) => { try { st.setItem(k, v); return true; } catch (e) { return false; } };
const quitar = (st, k) => { try { st.removeItem(k); } catch (e) { } };
const claveIndice = base => base + '.granjas';
const claveGranja = (base, id) => base + '.granja.' + id;

export function limpiarNombre(n) {
  return String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, LARGO);
}

// La lista de granjas guardadas, la más reciente primero (sin las vencidas).
export function lista(st, base, ahora = Date.now()) {
  let l; try { l = JSON.parse(leer(st, claveIndice(base)) || '[]'); } catch (e) { l = []; }
  if (!Array.isArray(l)) l = [];
  return l.filter(g => g && g.id && g.nombre && ahora - (g.at || 0) < DIAS * DIA_MS).sort((a, b) => b.at - a.at);
}

// Quita del teléfono las granjas que pasaron DIAS días sin jugarse.
export function limpiar(st, base, ahora = Date.now()) {
  let l; try { l = JSON.parse(leer(st, claveIndice(base)) || '[]'); } catch (e) { l = []; }
  if (!Array.isArray(l)) l = [];
  const vivas = lista(st, base, ahora), quitadas = l.filter(g => g && !vivas.some(v => v.id === g.id));
  for (const g of quitadas) if (g?.id) quitar(st, claveGranja(base, g.id));
  if (quitadas.length) escribir(st, claveIndice(base), JSON.stringify(vivas));
  return quitadas.map(g => g?.nombre).filter(Boolean);
}

// La granja que se quitaría para hacer espacio a una nueva (la jugada hace más tiempo), o null si hay espacio.
export function seQuitaria(st, base, ahora = Date.now()) {
  const l = lista(st, base, ahora); return l.length >= MAX ? l[l.length - 1] : null;
}

// Un nombre que no repite el de otra granja guardada.
export function nombreLibre(st, base, nombre, id, ahora = Date.now()) {
  const n = limpiarNombre(nombre) || 'Mi granja', usados = new Set(lista(st, base, ahora).filter(g => g.id !== id).map(g => g.nombre.toLowerCase()));
  if (!usados.has(n.toLowerCase())) return n;
  for (let k = 2; k < 100; k += 1) { const c = (n.slice(0, LARGO - 3) + ' ' + k); if (!usados.has(c.toLowerCase())) return c; }
  return n;
}

export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Guarda la partida d = { S, dayT, at } en el espacio de su granja (S.granja = { id, nombre }).
// Si ya hay MAX granjas, la nueva toma el lugar de la jugada hace más tiempo.
export function guardar(st, base, d, ahora = Date.now()) {
  const g = d?.S?.granja; if (!g?.id || !g?.nombre) return false;
  let l = lista(st, base, ahora).filter(x => x.id !== g.id);
  while (l.length >= MAX) { const vieja = l.pop(); quitar(st, claveGranja(base, vieja.id)); }
  if (!escribir(st, claveGranja(base, g.id), JSON.stringify(d))) return false;
  const S = d.S;
  l.unshift({ id: g.id, nombre: g.nombre, nivel: S.level || 1, monedas: Math.floor(S.coins || 0), estrellas: S.stars || 0, jugado: Math.floor(S.jugado || 0), creada: g.creada || ahora, at: ahora });
  return escribir(st, claveIndice(base), JSON.stringify(l));
}

// El texto guardado de una granja (para leerlo con leerPartida), o null.
export function cargar(st, base, id, ahora = Date.now()) {
  if (!lista(st, base, ahora).some(g => g.id === id)) return null;
  return leer(st, claveGranja(base, id));
}

// Lo que este teléfono jugó sin cuenta (inv = { actual, granjas: [texto] }) pasa a la cuenta (base) una sola vez:
// si la cuenta no tiene granja, es su granja; si ya tiene, entra a Mis granjas sin quitar ninguna.
// Devuelve true si todo entró (si no hubo lugar, lo que faltó se queda en el teléfono para jugar sin cuenta).
export function adoptar(st, base, inv, leerPartida, ahora = Date.now()) {
  let todo = true;
  const dentro = id => lista(st, base, ahora).some(g => g.id === id);
  const meter = d => { if (seQuitaria(st, base, ahora)) { todo = false; return; } guardar(st, base, d, ahora); };
  for (const t of inv?.granjas || []) { const d = leerPartida(t); if (d?.S?.granja?.id && !dentro(d.S.granja.id)) meter(d); }
  const d = inv?.actual && leerPartida(inv.actual);
  if (d) {
    if (!leer(st, base)) escribir(st, base, inv.actual);
    else if (!d.S.granja) { d.S.granja = { id: nuevoId(), nombre: nombreLibre(st, base, 'Granja de este teléfono', null, ahora), creada: ahora }; meter(d); }
    else if (!dentro(d.S.granja.id)) meter(d);
  }
  return todo;
}

export function borrar(st, base, id) {
  let l; try { l = JSON.parse(leer(st, claveIndice(base)) || '[]'); } catch (e) { l = []; }
  quitar(st, claveGranja(base, id));
  escribir(st, claveIndice(base), JSON.stringify((Array.isArray(l) ? l : []).filter(g => g && g.id !== id)));
}

// «hace 5 min», «hace 3 h», «hace 2 días»
export function hace(ms) {
  const s = Math.max(0, ms / 1000);
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < DIA_MS / 1000) return `hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400); return d === 1 ? 'hace 1 día' : `hace ${d} días`;
}
// Días que le quedan guardada a una granja
export const diasQuedan = (g, ahora = Date.now()) => Math.max(0, Math.ceil((g.at + DIAS * DIA_MS - ahora) / DIA_MS));
