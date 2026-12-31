// Persever Z · pausa: la partida se detiene, se pueden cambiar los ajustes y se retoma con 3, 2, 1.
import * as M from './marco.js';
import { rgb } from './marco.js';
import { C, CROMO, HIELO, panel, boton, icono, R, RA, texto, entra } from './ui.js';
import { oscurecer } from './tablas.js';
import { PAUSA_B, dibujaTrazo } from './tablero.js';
import { AJ, PALANCAS, VOLUMEN, FINURAS, guardarAjustes } from './ajustes.js';
import { volcar } from '../dibujo.js';
import { MAPAS } from '../datos.js';

const Z = { seguir: [60, 226, 240, 54], palanca: [40, 304, 280, 42], musica: [40, 352, 280, 42], efectos: [40, 400, 280, 42], vibra: [40, 448, 280, 42], dejar: [40, 512, 136, 44], salir: [184, 512, 136, 44] };
let foto = null, limpia = null, desde = 0, armado = '';
// Una fila de ajuste con su valor a la derecha (también la usa la pantalla de ajustes)
export function filaAjuste(x, y, w, h, ic, nombre, valor, t, c = C.cian) { panel(x, y, w, h, { f: [C.panel, C.noche], k: 32, b: C.sombra, g: 1.2, c: 5 }); icono(ic, x + 22, y + h / 2, 9, c); texto(nombre, x + 42, y + h / 2 - 5, { t: 10, g: 0.2, c: C.blanco }); texto(valor, x + w - 24, y + h / 2 - 5, { t: 10, g: 0.2, al: 'd', c }); icono('baja', x + w - 13, y + h / 2, 4, C.gris); }
export const valores = () => ({ palanca: PALANCAS[AJ.palanca], musica: VOLUMEN[AJ.musica], efectos: VOLUMEN[AJ.efectos], vibra: AJ.vibra ? 'SÍ' : 'NO', finura: FINURAS[AJ.finura] });
export function cambiarAjuste(k) { if (k === 'vibra') AJ.vibra = !AJ.vibra; else AJ[k] = (AJ[k] + 1) % 3; guardarAjustes(); }

export const pausa = {
  boton: PAUSA_B, lugar: 'SALÓN', // lugar: a dónde lleva «salir»; lo pone la página
  dibujar(g, e, ms, cuenta) {
    if (!foto || foto.length !== M.px.length || ms - desde > 400) { limpia = M.px.slice(); oscurecer(); foto = M.px.slice(); armado = ''; foto.nace = ms; } desde = ms; const t = (ms - foto.nace) * 0.06;
    if (cuenta) { M.px.set(limpia); RA(0, 0, 360, 640, C.tinta, 8); texto(String(cuenta), 180, 250, { t: 90, g: 0.2, al: 'c', c: CROMO, b: C.tinta, bg: 4, so: C.mag, sf: 4 }); texto('¡PREPÁRATE!', 180, 356, { t: 14, g: 0.2, al: 'c', c: HIELO, b: C.tinta, bg: 2 }); volcar(g); return; }
    M.px.set(foto); const m = MAPAS[e.mapa], u = entra(t, 0, 14), v = valores(); texto('PAUSA', 180, 60 - (1 - u) * 80, { t: 40, g: 0.23, i: 0.18, al: 'c', c: CROMO, b: C.tinta, bg: 3, so: C.morado, sf: 4 }); panel(60, 122, 240, 84, { f: C.noche, k: 28, b: C.cian, g: 1.4, c: 7 }); dibujaTrazo(m, 72, 130, 68, { g: 2.6 }); texto(m.nombre, 156, 136, { t: 14, g: 0.21, c: C.blanco }); texto(`VUELTA ${e.vuelta} DE ${m.vueltas}`, 156, 160, { t: 9, g: 0.19, c: C.cian }); texto(`VAS ${e.pos}º`, 156, 180, { t: 11, g: 0.2, c: C.oro });
    boton(...Z.seguir.slice(0, 3), 48, 'SEGUIR', { c: C.mag, tam: 18, sel: true, fase: t, icono: 'cuadros' }); filaAjuste(...Z.palanca, 'volante', 'PALANCA', v.palanca, t); filaAjuste(...Z.musica, 'nota', 'MÚSICA', v.musica, t, C.mag); filaAjuste(...Z.efectos, 'rayo', 'EFECTOS', v.efectos, t, C.nar); filaAjuste(...Z.vibra, 'llave', 'VIBRACIÓN', v.vibra, t, C.verde);
    for (const [k, tx] of [['dejar', 'IR AL MENÚ'], ['salir', `IR AL ${pausa.lugar}`]]) boton(...Z[k].slice(0, 3), 38, armado === k ? '¿SEGURO?' : tx, { c: armado === k ? C.rojo : C.morado, tam: 9.6 }); texto(armado ? 'PIERDES LA CARRERA. TOCA OTRA VEZ.' : 'LA CARRERA TE ESPERA AQUÍ', 180, 568, { t: 7.4, g: 0.18, al: 'c', c: armado ? rgb(255, 170, 160) : C.gris }); R(0, 0, 360, 2, C.mag); volcar(g);
  },
  zonas() { return Object.entries(Z).map(([k, [x, y, w, h]]) => ({ x, y, w, h, accion: (k === 'dejar' || k === 'salir') && armado !== k ? `armar:${k}` : k })); },
  tocar(a) { if (a.startsWith('armar:')) { armado = a.slice(6); return; } cambiarAjuste(a); },
};
