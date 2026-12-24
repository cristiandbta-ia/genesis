// Persever Z · ajustes de este teléfono: palanca, música, efectos, vibración, gráficos y consejos ya vistos. No cambian las reglas ni las repeticiones.
import { TEMPORADA } from '../garaje.js';
const CLAVE = 'genesis.rutaneon.ajustes', NACE = () => ({ palanca: 1, musica: 2, efectos: 2, vibra: true, finura: 0, auto: 0, visto: {}, temporada: 1 }); // auto: lo que aprendió la finura automática (día × 10 + nivel)
export const AJ = NACE(); let telefono = null;
export function cargarAjustes(tel) { telefono = tel; const g = tel.leer(CLAVE, null); if (g && typeof g === 'object') for (const k of Object.keys(AJ)) if (typeof g[k] === typeof AJ[k]) AJ[k] = g[k]; if (AJ.temporada !== TEMPORADA) { AJ.temporada = TEMPORADA; AJ.visto = {}; } } // al empezar de cero, los consejos salen otra vez; el volumen y la palanca se quedan
export const guardarAjustes = () => { if (telefono) telefono.escribir(CLAVE, AJ); };
export const PALANCAS = ['SUAVE', 'NORMAL', 'DIRECTA'], CURVA = [2.5, 1.9, 1.4]; // qué tan rápido llega al tope al alejarse del centro
export const NIVEL = [0, 0.5, 1], VOLUMEN = ['NO', 'BAJA', 'ALTA'], FINURAS = ['AUTO', 'FINOS', 'LIGEROS'];
export const vibrar = (p) => { if (AJ.vibra && typeof navigator !== 'undefined' && navigator.vibrate) try { navigator.vibrate(p); } catch (_) { /* sin vibración */ } };
// ¿Toca mostrar este consejo? Solo una vez en cada teléfono (y solo si hay dónde anotarlo).
export function consejoNuevo(k) { if (!telefono || AJ.visto[k]) return false; AJ.visto[k] = 1; guardarAjustes(); return true; }
