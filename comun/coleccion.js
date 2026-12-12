// Genesis · coleccionables: insignias que se ganan jugando. Se guardan en este teléfono.
import { logros } from './genesis.js';

export const COLECCIONABLES = [
  { id: 'primera', nombre: 'Primera ficha', como: 'Juega tu primera partida.', color: '--a1' },
  { id: 'dorada', nombre: 'Moneda dorada', como: 'Usa tu moneda dorada en un reto.', color: '--a2' },
  { id: 'carrera-5', nombre: 'Piloto', como: 'Llega al nivel 5 en Carrera.', color: '--a1' },
  { id: 'carrera-10', nombre: 'Leyenda del asfalto', como: 'Llega al nivel 10 en Carrera.', color: '--a3' },
  { id: 'meteoros-3', nombre: 'Guardián', como: 'Llega a la oleada 3 en Meteoros.', color: '--a3' },
  { id: 'meteoros-bomba', nombre: 'Bomba a tiempo', como: 'Rompe 5 meteoros con una sola bomba.', color: '--a1' },
  { id: 'ritmo-30', nombre: 'En el ritmo', como: 'Haz 30 notas seguidas en Ritmo.', color: '--acento' },
  { id: 'salto-50', nombre: 'Saltamontes', como: 'Haz 50 puntos en Salto.', color: '--a2' },
  { id: 'torre-30', nombre: 'Arquitecto', como: 'Haz 30 puntos en Torre.', color: '--acento' },
  { id: 'equipo', nombre: 'Trabajo en equipo', como: 'Juega una partida en equipo online.', color: '--a2' },
  { id: 'duelo', nombre: 'Duelista', como: 'Gana un duelo 1 vs 1.', color: '--a1' },
];

// Revisa una partida terminada y devuelve los coleccionables nuevos.
export function revisar(juego, e, extra = {}) {
  const ganados = [];
  const ganar = (id) => { if (logros.ganar(id)) ganados.push(COLECCIONABLES.find((c) => c.id === id)); };
  ganar('primera');
  if (extra.reto) ganar('dorada');
  if (juego === 'carrera' && e.nivel >= 5) ganar('carrera-5');
  if (juego === 'carrera' && e.nivel >= 10) ganar('carrera-10');
  if (juego === 'meteoros' && e.oleada >= 3) ganar('meteoros-3');
  if (juego === 'meteoros' && e.mejorBomba >= 5) ganar('meteoros-bomba');
  if (juego === 'ritmo' && e.mejorCombo >= 30) ganar('ritmo-30');
  if (juego === 'salto' && e.puntos >= 50) ganar('salto-50');
  if (juego === 'torre' && e.puntos >= 30) ganar('torre-30');
  if (extra.equipo) ganar('equipo');
  if (extra.duelo) ganar('duelo');
  return ganados.filter(Boolean);
}
