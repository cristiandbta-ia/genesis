// Plantilla de Genesis · Esquiva. Cámbiala por tu juego: conserva las exportaciones y las reglas de abajo.
// Reglas de compatibilidad (las revisa el probador; el servidor repite la partida para validar el puntaje):
// - todo el azar sale de azar(semilla); nada de Math.random ni de la hora;
// - solo sumas, restas, multiplicaciones, divisiones y Math.floor/min/max/abs/round (sin seno ni coseno);
// - una acción como máximo por paso; 0 es «no hizo nada»;
// - el estado lleva paso, puntos, fin y ultimo (lo que pasó en este paso, para el dibujo y el sonido).
// Lo demás (moneda, moneda dorada, repetición, Gran Tabla, XP e insignias) lo pone el motor común (comun/maquina.js).
import { azar } from '../motor.js';

export const ID = 'plantilla', ACCIONES = [-1, 1];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 90; // vertical, 90 s como máximo
export const CARRILES = 3, JUGADOR_Y = 560, NIVEL_CADA = 60 * 10;
export const xCarril = (c) => (ANCHO / CARRILES) * c + ANCHO / CARRILES / 2;

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, puntos: 0, fin: false, ultimo: null, carril: 1, vidas: 3, nivel: 1, vel: 3, cada: 48, racha: 0, mejorRacha: 0, cosas: [] };
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (a === -1) e.carril = Math.max(0, e.carril - 1);
  if (a === 1) e.carril = Math.min(CARRILES - 1, e.carril + 1);

  // Cada 10 s sube el nivel: más rápido y más seguido.
  if (e.paso > 0 && e.paso % NIVEL_CADA === 0) { e.nivel += 1; e.vel += 0.5; e.cada = Math.max(20, e.cada - 6); e.ultimo = 'nivel'; }
  if (e.paso % e.cada === 0) e.cosas.push({ c: Math.floor(e.r() * CARRILES), y: -20, estrella: e.r() < 0.35 });

  const quedan = [];
  for (const x of e.cosas) {
    x.y += e.vel;
    if (x.c === e.carril && Math.abs(x.y - JUGADOR_Y) <= 18) {
      if (x.estrella) {
        e.racha += 1; e.mejorRacha = Math.max(e.mejorRacha, e.racha);
        e.puntos += e.racha % 5 === 0 ? 4 : 1; e.ultimo = e.racha % 5 === 0 ? 'racha' : 'estrella';
      } else { e.vidas -= 1; e.racha = 0; e.ultimo = 'golpe'; }
    } else if (x.y < ALTO + 20) quedan.push(x);
  }
  e.cosas = quedan;

  e.paso += 1;
  if (e.vidas <= 0 || e.paso >= PASOS_MAX) { e.fin = true; e.ultimo = 'fin'; }
}
