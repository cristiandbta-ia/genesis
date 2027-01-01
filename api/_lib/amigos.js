// Seguidores (fans), seguidos (siguiendo), amigos y recientes de una cuenta.
// Amigos: dos cuentas que se siguen entre sí (tabla seguidores); siguen contando como seguidor y seguido. Solo los ve su dueño. Recientes: con quién jugaste en línea (tabla partidas_juntos).
// Nadie puede inventar un reciente: cada teléfono avisa, con su propia cuenta, la partida que terminó, y solo cuenta
// si otra cuenta avisó la misma partida (mismo juego, misma sala y misma semilla) a la misma hora.
// Las cuentas de niño no se guardan, no aparecen en las listas de otros y no muestran las suyas. Los invitados tampoco.
import { createHash } from 'node:crypto';
import { sb } from './supabase.js';
import { conexiones, lineaDe, PERSONA } from './avisos.js';
import { nivelDe } from '../../comun/progreso.js';
import { MULTI } from '../../multi/catalogo.js';

const TOPE = 60; const TOPE_RECIENTES = 20; const DIAS = 90; const MISMA_HORA = 30 * 60e3;
export const claveDe = (juego, partida) => createHash('sha256').update(`${juego}|${partida}`).digest('hex');
export const partidaValida = (x) => /^[A-Z]{4}-[0-9a-z]{4,24}$/.test(String(x || ''));

// Guarda que esta cuenta terminó una partida en línea. Nunca detiene el pago de la experiencia: si algo falla, se ignora.
export async function anotarPartida(u, juego, partida) {
  if (!partidaValida(partida) || !MULTI.some((m) => m.id === juego && m.max > 1)) return false;
  try {
    const [yo] = await sb(`perfiles?select=tipo&id=eq.${u.id}`); if (!yo || yo.tipo === 'nino') return false;
    await sb('partidas_juntos?on_conflict=partida,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ partida: claveDe(juego, partida), usuario_id: u.id, juego }) });
    await sb(`partidas_juntos?usuario_id=eq.${u.id}&creado=lt.${new Date(Date.now() - DIAS * 864e5).toISOString()}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    return true;
  } catch (_) { return false; }
}

// Con quién jugaste, la última vez con cada quien. null si la tabla aún no existe.
async function recientesDe(id) {
  let mias; try { mias = await sb(`partidas_juntos?select=partida,juego,creado&usuario_id=eq.${id}&order=creado.desc&limit=40`); } catch (_) { return null; }
  if (!mias.length) return [];
  const otras = await sb(`partidas_juntos?select=partida,usuario_id,creado&partida=in.(${mias.map((m) => m.partida).join(',')})&usuario_id=neq.${id}`);
  const lista = []; const vistos = new Set();
  for (const m of mias) {
    const info = MULTI.find((x) => x.id === m.juego); const juntas = otras.filter((o) => o.partida === m.partida && Math.abs(new Date(o.creado) - new Date(m.creado)) <= MISMA_HORA);
    if (!info || juntas.length > info.max - 1) continue; // más cuentas que lugares en la sala: no cuenta
    for (const o of juntas) {
      if (vistos.has(o.usuario_id)) continue; vistos.add(o.usuario_id);
      lista.push({ id: o.usuario_id, juego: m.juego, como: info.tipo === 'duelo' ? 'rival' : 'companero', fecha: m.creado });
    }
  }
  return lista;
}

// Todo lo que pinta la sección. id: de quién son las listas. yo: quién mira (o null).
export async function socialDe(id, yo = null) {
  const [p] = await sb(`perfiles?select=id,tipo&id=eq.${id}`); if (!p) return null;
  if (p.tipo === 'nino') return { nino: true, amigos: [], fans: [], siguiendo: [], recientes: null, totales: { amigos: 0, fans: 0, siguiendo: 0 }, personas: {}, sigo: [] };
  const mio = yo === id;
  const [fans, siguiendo, recientes, sigo] = await Promise.all([
    sb(`seguidores?select=seguidor&seguido=eq.${id}&order=creado.desc&limit=1000`).then((l) => l.map((x) => x.seguidor)),
    sb(`seguidores?select=seguido&seguidor=eq.${id}&order=creado.desc&limit=1000`).then((l) => l.map((x) => x.seguido)),
    mio ? recientesDe(id) : null,
    yo && !mio ? sb(`seguidores?select=seguido&seguidor=eq.${yo}&limit=1000`).then((l) => l.map((x) => x.seguido)) : null,
  ]);
  const suyos = new Set(siguiendo); const amigos = mio ? fans.filter((x) => suyos.has(x)) : [];
  const corta = (l) => l.slice(0, TOPE);
  const ids = [...new Set([...corta(amigos), ...corta(fans), ...corta(siguiendo), ...(recientes || []).slice(0, TOPE_RECIENTES + 10).map((x) => x.id)])];
  const personas = {};
  if (ids.length) {
    const en = `in.(${ids.join(',')})`;
    const [perfiles, progreso, linea] = await Promise.all([sb(`perfiles?select=id,nombre_visible,tipo&id=${en}`), sb(`progreso?select=${PERSONA}&usuario_id=${en}`), conexiones(ids)]);
    for (const x of perfiles) {
      if (x.tipo === 'nino') continue;
      const s = progreso.find((y) => y.usuario_id === x.id);
      personas[x.id] = { nombre: x.nombre_visible, nivel: nivelDe(s ? s.xp : 0).nivel, avatar: (s && s.avatar) || null, linea: lineaDe(x.id, s, linea) };
    }
  }
  const hay = (x) => Boolean(personas[x]);
  return {
    amigos: corta(amigos).filter(hay), fans: corta(fans).filter(hay), siguiendo: corta(siguiendo).filter(hay),
    recientes: recientes && recientes.filter((x) => hay(x.id)).slice(0, TOPE_RECIENTES),
    totales: { amigos: amigos.length, fans: fans.length, siguiendo: siguiendo.length },
    personas, sigo: (mio ? siguiendo : sigo || []).filter(hay),
  };
}
