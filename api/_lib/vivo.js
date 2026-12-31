// Quién anda por Génesis: las cuentas que están en línea y las últimas que se conectaron (columna «En vivo» en computadora).
// Sale de «presencia», que ya es visible en cada perfil. Las cuentas de niño no aparecen ni se cuentan; los invitados tampoco.
import { sb } from './supabase.js';
import { conexiones, lineaDe, EN_LINEA, PERSONA } from './avisos.js';
import { nivelDe } from '../../comun/progreso.js';

export const DIAS_VIVO = 7; const TOPE = 60; const MUESTRA = 6;
export async function quienAnda(ahora = Date.now()) {
  const desde = new Date(ahora - DIAS_VIVO * 864e5).toISOString();
  const filas = await sb(`presencia?select=usuario_id,visto&visto=gte.${encodeURIComponent(desde)}&order=visto.desc&limit=${TOPE}`);
  if (!filas.length) return { enLinea: 0, personas: [] };
  const perfiles = await sb(`perfiles?select=id,nombre_visible,tipo&id=in.(${filas.map((f) => f.usuario_id).join(',')})`);
  const deQuien = (f) => perfiles.find((p) => p.id === f.usuario_id && p.tipo && p.tipo !== 'nino');
  const visibles = filas.filter(deQuien); const muestra = visibles.slice(0, MUESTRA); const ids = muestra.map((f) => f.usuario_id);
  const [progreso, linea] = ids.length ? await Promise.all([sb(`progreso?select=${PERSONA}&usuario_id=in.(${ids.join(',')})`), conexiones(ids, ahora)]) : [[], {}];
  return {
    enLinea: visibles.filter((f) => ahora - Date.parse(f.visto) < EN_LINEA).length,
    personas: muestra.map((f) => {
      const s = progreso.find((x) => x.usuario_id === f.usuario_id);
      return { u: f.usuario_id, nombre: deQuien(f).nombre_visible, nivel: nivelDe(s ? s.xp : 0).nivel, avatar: (s && s.avatar) || null, linea: lineaDe(f.usuario_id, s, linea) || { enLinea: false, visto: f.visto } };
    }),
  };
}
