// Datos inventados para la prueba de concepto de la zona de guild. Nada de esto es de personas reales ni se guarda:
// al recargar la página, todo vuelve a empezar. Los métodos son los que tendría la versión con la base de datos.
import { alAzar } from '../../comun/avatar.js';
import { objeto } from '../../comun/club/objetos.js';
import { ejemplo } from '../../comun/club/decora.js';
import { MULTI } from '../../multi/catalogo.js';
import { renombreDe } from '../../comun/club/renombre.js';
import { normalizarEmblema } from '../../comun/club/emblema.js';
import { LOTES } from '../../comun/club/mapa.js';

const azar = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const NOMBRES = ['Lía', 'Tobías', 'Renata', 'Ikal', 'Maru', 'Bruno', 'Xóchitl', 'Dante', 'Nayeli', 'Gael', 'Pía', 'Citlali', 'Omar', 'Vera', 'Teo', 'Yatzil', 'Simón', 'Alma', 'Nico', 'Jimena', 'Ulises', 'Zoe', 'Rocco', 'Inés', 'Leo', 'Frida', 'Abril', 'Hugo'];
const LINEAS = [{ enLinea: true }, { enLinea: true }, { min: 12 }, { min: 180 }, { min: 60 * 26 }, { min: 60 * 24 * 9 }];
const linea = (k) => { const l = LINEAS[k % LINEAS.length]; return l.enLinea ? l : { visto: new Date(Date.now() - l.min * 60e3).toISOString() }; };
export const personas = NOMBRES.map((nombre, k) => { const r = azar(k * 977 + 131); for (let i = 0; i < 4; i++) r(); return { id: `demo-${k}`, nombre, nivel: 3 + Math.floor(r() * 30), avatar: alAzar(r), mascota: k % 4 === 0, linea: linea(k), inventada: true }; });

// nombre, siglas, lema, emblema, miembros, cómo se entra, y su semana (de ahí sale el renombre). El orden es el lote.
const G = [
  ['Los Faroleros', 'FARO', 'Siempre hay una luz prendida', [0, 0, 2, 7], 5, 'solicitud', { activas: 5, partidas: 48, dias: 7, entraron: 1, siguen: 1, caceria: true }],
  ['Tinta y Marea', 'MAR', 'Jugamos tranquilo, casi siempre de noche', [1, 1, 4, 8], 31, 'abierta', { activas: 22, partidas: 150, dias: 6, entraron: 5, siguen: 4, caceria: true }],
  ['Nopal Norte', 'NOP', 'Competitivos, pero primero la botana', [2, 2, 6, 2], 48, 'solicitud', { activas: 40, partidas: 150, dias: 5, entraron: 9, siguen: 5 }],
  ['Colibrí Azul', 'COLI', 'Rápidos y amables', [3, 3, 1, 8], 17, 'abierta', { activas: 12, partidas: 78, dias: 7, entraron: 4, siguen: 4 }],
  null,
  ['Casa Ceniza', 'CEN', 'Volvemos a empezar', [4, 4, 5, 2], 9, 'solicitud', { activas: 3, partidas: 6, dias: 2 }],
  ['Ajolotes de Luna', 'AJO', 'Nadie se queda atrás', [5, 5, 3, 0], 12, 'abierta', { activas: 9, partidas: 45, dias: 4, entraron: 3, siguen: 2, caceria: true }],
  null,
  ['Rayo Dormido', 'RAYO', 'Despertamos los viernes', [0, 6, 9, 7], 22, 'solicitud', { activas: 10, partidas: 26, dias: 3, entraron: 2, siguen: 1 }],
  ['Las Comadres', 'COMA', 'Puro cariño y pura estrategia', [1, 7, 0, 8], 14, 'solicitud', { activas: 13, partidas: 90, dias: 4, entraron: 2, siguen: 2 }],
  null,
  ['Medianoche', 'MED', 'Café y otra partida', [3, 8, 7, 1], 7, 'abierta', { activas: 6, partidas: 24, dias: 4, entraron: 2, siguen: 2 }],
];
const TEMA = ['faroles', 'libros', 'abarrotes', 'flores', '', 'cafe', 'peces', '', 'relojes', 'dulces', '', 'botica'];
const JUEGOS_MESA = MULTI.filter((j) => j.max > 1 && !j.prueba && !j.pronto);
const malo = (t) => { throw new Error(t); };
const limpia = (x) => String(x || '').replace(/\s+/g, ' ').trim();

export function fuenteDemo(yo) {
  let folio = 100; const oye = new Set(); const avisa = (que, datos) => { for (const f of oye) f(que, datos); };
  yo = { ...yo, linea: { enLinea: true }, yo: true, mascota: true };
  const guilds = G.map((x, k) => { if (!x) return null; const [nombre, etiqueta, lema, [escudo, dibujo, fondo, tinta], total, entrada, semana] = x; const m = []; for (let i = 0; i < Math.min(total, 9); i++) m.push({ ...personas[(k * 7 + i * 3) % personas.length], rol: i ? 'miembro' : 'lider' }); return { id: `g-${k}`, lote: k, nombre, etiqueta, lema, emblema: { escudo, dibujo, fondo, tinta }, tema: TEMA[k], total, cupo: 50, entrada, semana, ...renombreDe(semana), miembros: m, equipos: total > 4 ? [{ id: `e-${k}`, nombre: ['Turno nocturno', 'Los cuatro', 'La cuadra', 'Doble salto'][k % 4], miembros: m.slice(0, k % 2 ? 4 : 3) }] : [], pedidos: [] }; });
  let mia = null; let motor = null; const invitaciones = [{ id: 'i-1', guild: 'g-3', de: guilds[3].miembros[0].nombre }]; const pedidas = new Set(); let mesa = null;
  const una = (id) => guilds.find((g) => g && g.id === id) || null; const mi = () => una(mia); const soyLider = () => { const g = mi(); return Boolean(g && g.miembros.find((m) => m.id === yo.id && m.rol === 'lider')); };
  const cuenta = (g, d) => { g.total += d; };
  const entro = (g, rol = 'miembro') => { if (mia) malo('Ya estás en una guild. Sal de ella para entrar a otra.'); if (g.total >= g.cupo) malo('Esta guild está llena.'); g.miembros.unshift({ ...yo, rol }); cuenta(g, 1); mia = g.id; pedidas.clear(); invitaciones.length = 0; avisa('guild', g); return g; };
  const quita = (g, id) => { g.miembros = g.miembros.filter((m) => m.id !== id); cuenta(g, -1); for (const e of g.equipos) e.miembros = e.miembros.filter((m) => m.id !== id); g.equipos = g.equipos.filter((e) => e.miembros.length); };
  const mando = () => { if (!soyLider()) malo('Solo quien lidera puede hacer esto.'); return mi(); };
  // Decoración de prueba: las compras no tocan tus monedas.
  const decos = new Map(); const cofres = new Map(); let plata = 1500; const decoDe = (id) => { if (!decos.has(id)) { const g = una(id); decos.set(id, g && !g.nueva ? ejemplo(g.nivel) : { fachada: [], club: [] }); } return decos.get(id); };
  const f = {
    deco: decoDe, guardaDeco(id, zona, L) { decoDe(id)[zona] = L; }, plata: () => plata, cofre: () => { const g = mi(); if (!g) return []; if (!cofres.has(g.id)) cofres.set(g.id, []); return cofres.get(g.id); },
    async comprar(id) { if (!mi()) malo('Entra a una guild para decorar.'); const o = objeto(id); if (o.precio > plata) malo('Te falta plata.'); plata -= o.precio; return plata; },
    /** Para no perder tu guild de prueba al salir a jugar y volver: lo que hay, y cómo se vuelve a poner. */
    guarda: () => ({ guilds, mia, plata, invitaciones, decos: [...decos], cofres: [...cofres] }),
    recupera(d) { if (!d || !Array.isArray(d.guilds) || d.guilds.length !== guilds.length) return; guilds.splice(0, guilds.length, ...d.guilds); mia = una(d.mia) ? d.mia : null; plata = d.plata; invitaciones.splice(0, invitaciones.length, ...d.invitaciones); for (const [m, L] of [[decos, d.decos], [cofres, d.cofres]]) { m.clear(); for (const [k, v] of L) m.set(k, v); } },
    demo: true, une(m) { motor = m; }, yo, personas, juegos: JUEGOS_MESA, oye: (fn) => { oye.add(fn); return () => oye.delete(fn); },
    guilds: () => guilds, guild: una, mia: mi, soyLider, invitaciones: () => invitaciones, pedidas: () => pedidas, mesa: () => mesa,
    async crear({ nombre, etiqueta, lema, emblema, entrada, tema }) {
      nombre = limpia(nombre); etiqueta = limpia(etiqueta).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (mia) malo('Ya estás en una guild.'); if (nombre.length < 3 || nombre.length > 24) malo('El nombre lleva de 3 a 24 letras.'); if (guilds.some((g) => g && g.nombre.toLowerCase() === nombre.toLowerCase())) malo('Ese nombre ya lo tiene otra guild.'); if (etiqueta && (etiqueta.length < 2 || etiqueta.length > 5)) malo('Las siglas llevan de 2 a 5 letras.');
      const lote = guilds.findIndex((g) => !g); if (lote < 0) malo('Este piso está lleno.'); const semana = { activas: 1 };
      const g = { id: `g-${lote}`, lote, nombre, etiqueta, lema: limpia(lema).slice(0, 60), emblema: normalizarEmblema(emblema, nombre), tema: tema || 'abarrotes', total: 0, cupo: 50, entrada: entrada || 'solicitud', semana, ...renombreDe(semana), miembros: [], equipos: [], pedidos: [], nueva: true }; guilds[lote] = g; entro(g, 'lider');
      // Para poder verlo: al rato, dos personas inventadas piden entrar.
      setTimeout(() => { if (una(g.id) !== g || mia !== g.id) return; for (const p of [personas[4], personas[8]]) g.pedidos.push(p); avisa('pedido', { guild: g, persona: personas[4], cuantas: 2 }); }, 9000); return g;
    },
    async entrar(id) { const g = una(id); if (g.entrada === 'abierta') return { dentro: true, guild: entro(g) }; if (mia) malo('Ya estás en una guild. Sal de ella para entrar a otra.'); if (pedidas.has(id)) { pedidas.delete(id); return { cancelada: true }; } pedidas.add(id); setTimeout(() => { if (pedidas.has(id) && !mia) { entro(g); avisa('aceptada', g); } }, 6000); return { pedida: true }; },
    async responderInvitacion(id, si) { const k = invitaciones.findIndex((i) => i.id === id); if (k < 0) malo('Esa invitación ya no está.'); const [i] = invitaciones.splice(k, 1); return si ? entro(una(i.guild)) : null; },
    async invitar(nombre) { const g = mando(); const p = personas.find((q) => q.nombre.toLowerCase() === limpia(nombre).toLowerCase()); if (!p) malo('No hay nadie con ese nombre.'); if (g.miembros.some((m) => m.id === p.id)) malo(`${p.nombre} ya está en tu guild.`); setTimeout(() => { if (mia !== g.id || g.miembros.some((m) => m.id === p.id)) return; g.miembros.push({ ...p, linea: { enLinea: true }, rol: 'miembro' }); cuenta(g, 1); avisa('entro', { guild: g, persona: p }); }, 5000); return p; },
    async responderPedido(id, si) { const g = mando(); const p = g.pedidos.find((q) => q.id === id); g.pedidos = g.pedidos.filter((q) => q.id !== id); if (si && p) { g.miembros.push({ ...p, linea: { enLinea: true }, rol: 'miembro' }); cuenta(g, 1); avisa('entro', { guild: g, persona: p }); } },
    async quitar(id) { quita(mando(), id); avisa('cambio'); },
    async pasarLiderazgo(id) { const g = mando(); for (const m of g.miembros) m.rol = m.id === id ? 'lider' : 'miembro'; avisa('cambio'); },
    async salir() { const g = mi(); if (!g) return; const era = soyLider(); quita(g, yo.id); mia = null; mesa = null; if (!g.miembros.length) { guilds[g.lote] = null; avisa('vacia', g); return; } if (era) g.miembros[0].rol = 'lider'; avisa('guild', null); },
    async crearEquipo(nombre) { const g = mi(); nombre = limpia(nombre); if (nombre.length < 3) malo('El nombre lleva al menos 3 letras.'); if (g.equipos.some((e) => e.miembros.some((m) => m.id === yo.id))) malo('Ya estás en un equipo.'); g.equipos.push({ id: `e-${folio++}`, nombre: nombre.slice(0, 24), miembros: [g.miembros.find((m) => m.id === yo.id)] }); avisa('cambio'); },
    async entrarEquipo(id) { const g = mi(); const e = g.equipos.find((q) => q.id === id); if (g.equipos.some((q) => q.miembros.some((m) => m.id === yo.id))) malo('Ya estás en un equipo.'); if (e.miembros.length >= 4) malo('Este equipo ya tiene 4.'); e.miembros.push(g.miembros.find((m) => m.id === yo.id)); avisa('cambio'); },
    async salirEquipo() { const g = mi(); for (const e of g.equipos) e.miembros = e.miembros.filter((m) => m.id !== yo.id); g.equipos = g.equipos.filter((e) => e.miembros.length); avisa('cambio'); },
    /** Abre la mesa con un juego. Las personas inventadas van aceptando; en la versión real, cada quien toca «Unirme». */
    async abrirMesa(juego, { anfitrion = yo } = {}) { const lugar = (motor && motor.dentroDe()) || (motor ? 'hall' : mia); const g = una(lugar); const j = JUEGOS_MESA.find((q) => q.id === juego); mesa = { juego: j, max: Math.min(4, j.max), min: Math.max(2, j.min), sentados: [anfitrion], anfitrion: anfitrion.id, lugar }; const esta = mesa; avisa('mesa', mesa);
      const libres = (g ? g.miembros : motor ? motor.presentes() : personas).filter((m) => m.id !== yo.id && m.id !== anfitrion.id && m.linea.enLinea); let k = 0; const otro = () => { if (mesa !== esta || mesa.sentados.length >= mesa.max || !libres[k]) return; if (anfitrion !== yo && mesa.sentados.length >= mesa.max - 1 && !mesa.sentados.some((s) => s.id === yo.id)) return; mesa.sentados.push(libres[k++]); avisa('mesa', mesa); setTimeout(otro, 2600 + Math.random() * 2600); }; setTimeout(otro, 2800); return mesa; },
    async sentarme() { if (!mesa) malo('Esa mesa ya se cerró.'); if (mesa.sentados.length >= mesa.max) malo('La mesa ya se llenó.'); if (!mesa.sentados.some((s) => s.id === yo.id)) mesa.sentados.push(yo); avisa('mesa', mesa); return mesa; },
    async dejarMesa() { mesa = null; avisa('mesa', null); },
    lotesLibres: () => LOTES.length - guilds.filter(Boolean).length,
  };
  return f;
}
