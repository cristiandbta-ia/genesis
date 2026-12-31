// Hype y wishlist de los juegos de Génesis (los del Salón). Vive en el progreso de la cuenta, sin tablas propias:
//   cont.hypeSalon   { juego: fecha } → Hype a juegos de «Muy pronto»; cuando salen completos se avisa en el Salón
//   cont.hypeJuegos  { juego: fecha } → Hype a los demás juegos
//   cont.hypeXP      { juego: fecha } → ya recibió la experiencia de ese juego (se da una sola vez, aunque quite y vuelva a dar Hype)
//   cont.sinDeseo    { juego: fecha } → lo quitó de su wishlist sin quitar su Hype
//   cont.gusto       { juego: fecha } → ya vio «¿Te gustó?» de ese juego
// Dar Hype es gratis y agrega el juego a la wishlist. La wishlist solo la ve su dueño: nunca va en el perfil público.
import { sb, enlaceLectura } from './supabase.js';
import { MULTI } from '../../multi/catalogo.js';
import { esJuego } from './cifras.js';
import { HYPE } from '../../comun/progreso.js';

const de = (s, k) => (s.cont[k] && typeof s.cont[k] === 'object' ? s.cont[k] : (s.cont[k] = {}));
export const esPronto = (id) => MULTI.some((m) => m.id === id && m.pronto);
export const misHypes = (s) => ({ hype: Object.keys((s.cont || {}).hypeSalon || {}), hypeJuegos: Object.keys((s.cont || {}).hypeJuegos || {}), gusto: Object.keys((s.cont || {}).gusto || {}) });

// salio: el juego ya se lanzó por la Incubadora, aunque el catálogo lo tenga en «Muy pronto».
// Cambia el estado y devuelve la experiencia ganada, o null si no hubo cambio.
export function darHype(s, juego, fecha, salio = false) {
  const donde = de(s, esPronto(juego) && !salio ? 'hypeSalon' : 'hypeJuegos');
  if (Object.hasOwn(de(s, 'hypeSalon'), juego) || Object.hasOwn(de(s, 'hypeJuegos'), juego)) {
    if (!Object.hasOwn(de(s, 'sinDeseo'), juego)) return null;
    delete s.cont.sinDeseo[juego]; return 0; // ya tenía su Hype: vuelve a la wishlist
  }
  donde[juego] = fecha; delete de(s, 'sinDeseo')[juego];
  if (Object.hasOwn(de(s, 'hypeXP'), juego)) return 0;
  s.cont.hypeXP[juego] = fecha; s.xp += HYPE.xp; return HYPE.xp;
}
export function quitarHype(s, juego) {
  const habia = [de(s, 'hypeSalon'), de(s, 'hypeJuegos')].filter((t) => Object.hasOwn(t, juego)); if (!habia.length) return null;
  for (const t of habia) delete t[juego];
  delete de(s, 'sinDeseo')[juego]; return 0;
}
// «Ya salió completo»: se cierra el aviso del Salón y el Hype se conserva.
export function cerrarAviso(s, juego) {
  const t = de(s, 'hypeSalon'); if (!Object.hasOwn(t, juego)) return null;
  de(s, 'hypeJuegos')[juego] = t[juego]; delete t[juego]; return 0;
}

// Tu wishlist: los juegos del Salón y los proyectos de la Incubadora, lo más nuevo primero.
export async function wishlistDe(u, s) {
  const sin = (s.cont || {}).sinDeseo || {};
  const juegos = Object.entries({ ...((s.cont || {}).hypeJuegos || {}), ...((s.cont || {}).hypeSalon || {}) }).filter(([id]) => esJuego(id) && !Object.hasOwn(sin, id)).map(([id, fecha]) => ({ tipo: 'juego', id, desde: fecha, hype: true }));
  const w = await sb(`inc_wishlist?select=proyecto,creado&usuario_id=eq.${u.id}&order=creado.desc&limit=100`);
  if (!w.length) return juegos.sort((a, b) => (a.desde < b.desde ? 1 : -1));
  const ids = w.map((x) => x.proyecto).join(',');
  const [proy, nov, dados] = await Promise.all([
    sb(`inc_proyectos?select=id,titulo,resumen,etapa,portada,fecha_demo,fecha_lanzamiento&id=in.(${ids})`),
    sb(`inc_comentarios?select=proyecto,texto,creado&tipo=eq.novedad&proyecto=in.(${ids})&order=creado.desc&limit=300`),
    sb(`inc_hype?select=proyecto&usuario_id=eq.${u.id}&proyecto=in.(${ids})`),
  ]);
  const proyectos = await Promise.all(proy.map(async (p) => {
    const n = nov.find((x) => x.proyecto === p.id);
    return { tipo: 'proyecto', id: p.id, titulo: p.titulo, lema: String(p.resumen || '').slice(0, 120), etapa: p.etapa, portada: p.portada ? await enlaceLectura('obras', p.portada).catch(() => null) : null, desde: w.find((x) => x.proyecto === p.id).creado, hype: dados.some((x) => x.proyecto === p.id), novedad: n ? { texto: String(n.texto || '').slice(0, 160), fecha: n.creado } : null, demo: p.fecha_demo || null, lanzamiento: p.fecha_lanzamiento || null };
  }));
  return [...juegos, ...proyectos].sort((a, b) => (String(a.desde) < String(b.desde) ? 1 : -1));
}
