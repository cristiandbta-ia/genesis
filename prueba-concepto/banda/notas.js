// Prueba de concepto · Banda en 3D: el camino de notas, en perspectiva, dibujado sobre el escenario.
// Las reglas son las de multi/banda/sim.js; aquí solo cambia dónde se ve cada nota y se traduce el toque.
import { ANCHO, CARRILES, LINEA_Y, INICIO, DOBLE_PASOS, multiplicador, yNota, yFin } from '../../multi/banda/sim.js';
import { COLOR } from './escenario.js';
const ORO = '#FFD84A', K = 1.45, FIN = 612; // K: cuánto se angosta hacia el fondo
const MENSAJE = { exacto: '¡EXACTO!', bien: 'BIEN', tomada: 'TOMADA', fallo: 'SE ESCAPÓ', mantener: '¡MANTÉN!', larga: '¡LARGA!', cortada: 'LA SOLTASTE', moneda: '+5', estrella: '¡×2!' };
const PIXEL = 'Silkscreen, monospace';

export class Camino {
  constructor(lienzo) { this.cv = lienzo; this.g = lienzo.getContext('2d'); }
  /** arriba: dónde nace el camino · linea: dónde se toca · ancho: medido en la línea */
  mide(w, h, dpr, { arriba, linea, ancho }) {
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.dpr = dpr; Object.assign(this, { w, h, linea, ancho }); const s0 = 1 / (1 + K); this.H = (arriba - s0 * linea) / (1 - s0);
  }
  escala(y) { return 1 / (1 + K * (1 - y / LINEA_Y)); }
  /** De la partida (360 × 640) a la pantalla */
  punto(x, y) { const s = this.escala(y); return [this.w / 2 + (x / ANCHO - .5) * this.ancho * s, this.H + (this.linea - this.H) * s, s]; }
  /** De la pantalla a la partida, entre 0 y 1; fuera del camino, null */
  toque(px, py) { const s = (py - this.H) / (this.linea - this.H); if (s < .3) return null; const y = Math.min(639, LINEA_Y * (1 - (1 / s - 1) / K)); if (y < 0) return null; const x = (px - this.w / 2) / (this.ancho * s) + .5; return x < -.12 || x > 1.12 ? null : [Math.min(.999, Math.max(0, x)), y / 640]; }
  texto(t, x, y, color, tam = 14, alinear = 'center') { const { g } = this; g.font = `${tam}px ${PIXEL}`; g.textAlign = alinear; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, tam / 4); g.strokeStyle = 'rgba(26,15,46,.85)'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); }
  cuadrilatero(x0, x1, y0, y1, relleno) { const { g } = this; const a = this.punto(x0, y0); const b = this.punto(x1, y0); const c = this.punto(x1, y1); const d = this.punto(x0, y1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fillStyle = relleno; g.fill(); }
  ficha(x, y, r, color, centro = '#1A0F2E') { const { g } = this; const [px, py, s] = this.punto(x, y); const u = this.ancho / ANCHO * s; const rx = r * 1.35 * u; const ry = r * .72 * u; g.fillStyle = 'rgba(26,15,46,.55)'; g.beginPath(); g.ellipse(px, py + ry * .5, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = color; g.strokeStyle = '#170A2C'; g.lineWidth = Math.max(1, 2.4 * u); g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 7); g.fill(); g.stroke(); if (centro) { g.fillStyle = centro; g.beginPath(); g.ellipse(px, py, rx * .4, ry * .4, 0, 0, 7); g.fill(); } }
  estrella(x, y, r) { const { g } = this; const [px, py, s] = this.punto(x, y); const u = this.ancho / ANCHO * s * r; g.fillStyle = ORO; g.strokeStyle = '#170A2C'; g.lineWidth = Math.max(1, u * .12); g.beginPath(); for (let k = 0; k < 10; k += 1) { const a = k / 10 * Math.PI * 2 - Math.PI / 2; const q = k % 2 ? u * .5 : u; g.lineTo(px + Math.cos(a) * q * 1.15, py + Math.sin(a) * q * .85); } g.closePath(); g.fill(); g.stroke(); }
  limpia() { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.cv.width, this.cv.height); }
  dibuja(e, yo) {
    const { g } = this; this.limpia(); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); const p = e.jug[yo]; const an = ANCHO / CARRILES; const xc = (c) => an * (c + .5); const sec = e.secciones[Math.max(0, e.seccion)];
    const [, yA] = this.punto(0, 0); const [, yB] = this.punto(0, FIN); const tono = (c, a, b) => { const q = g.createLinearGradient(0, yA, 0, yB); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.35, `rgba(${c},${b})`); q.addColorStop(1, `rgba(${c},${b})`); return q; };
    for (let c = 0; c < CARRILES; c += 1) this.cuadrilatero(an * c, an * (c + 1), 0, FIN, c % 2 ? tono('34,20,64', .22, .83) : tono('48,30,86', .22, .83));
    if (p.doble > 0) this.cuadrilatero(0, ANCHO, 0, FIN, tono('255,216,74', 0, .13));
    if (e.paso - p.toque < 10) this.cuadrilatero(an * p.toqueC, an * (p.toqueC + 1), 0, FIN, tono('243,234,255', 0, .16));
    // Una raya por cada tiempo, para sentir que el camino avanza
    if (e.paso >= INICIO - 110) for (let k = 0; k < 12; k += 1) { const n = sec.desde + (Math.ceil((e.paso - sec.desde) / sec.pulso) + k) * sec.pulso; const y = yNota({ p: n }, e.paso); if (y < 0) break; if (y < LINEA_Y) this.cuadrilatero(0, ANCHO, y - 1, y + 1, 'rgba(217,200,245,.16)'); }
    for (let c = 0; c <= CARRILES; c += 1) this.cuadrilatero(an * c - (c % 4 ? .6 : 2), an * c + (c % 4 ? .6 : 2), 0, FIN, c % 4 ? tono('217,200,245', .1, .28) : tono('240,207,142', .3, .9));
    const latido = e.paso >= INICIO && (e.paso - sec.desde) % sec.pulso < 6; this.cuadrilatero(0, ANCHO, LINEA_Y - (latido ? 3 : 2), LINEA_Y + (latido ? 3 : 2), '#F3EAFF');
    const acierto = e.paso - p.avisoPaso < 14 && !['fallo', 'cortada', 'fuera', 'seccion'].includes(p.aviso); const u = this.ancho / ANCHO;
    for (let c = 0; c < CARRILES; c += 1) { const [x, y] = this.punto(xc(c), LINEA_Y); const viva = (acierto && p.avisoC === c) || p.sosten[c]; g.fillStyle = viva ? COLOR[c] : 'rgba(26,15,46,.75)'; g.strokeStyle = COLOR[c]; g.lineWidth = 3.4 * u; g.beginPath(); g.ellipse(x, y, 33 * u, 18 * u, 0, 0, 7); g.fill(); g.stroke(); if (viva) { const k = p.sosten[c] ? .5 : (e.paso - p.avisoPaso) / 14; g.globalAlpha = 1 - k; g.lineWidth = 2.5 * u; g.beginPath(); g.ellipse(x, y, (33 + 22 * k) * u, (18 + 12 * k) * u, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } }
    for (let i = p.notas.length - 1; i >= 0; i -= 1) {
      const n = p.notas[i]; const y = yNota(n, e.paso); if (y < 0 && n.tipo !== 'larga') continue; if ([1, 2, 4, 6].includes(n.j) || y > FIN + 60) continue; const gris = n.j === 3 || n.j === 7; const x = xc(n.c); const col = gris ? '#7A55B5' : COLOR[n.c];
      if (n.tipo === 'larga') { const y0 = Math.min(FIN, n.j === 5 ? LINEA_Y : y); const y1 = Math.max(0, yFin(n, e.paso)); if (y0 <= 0 || y1 >= FIN || y1 > y0) continue; g.globalAlpha = n.j === 5 ? .9 : .5; this.cuadrilatero(x - 9, x + 9, y1, y0, col); g.globalAlpha = 1; if (yFin(n, e.paso) > 0) this.cuadrilatero(x - 20, x + 20, y1 - 4, y1 + 5, col); this.ficha(x, y0, 18, col, '#FFF6E6'); }
      else if (y > FIN) continue; else if (n.tipo === 'moneda') this.ficha(x, y, 13, ORO, '#B88A00'); else if (n.tipo === 'estrella') this.estrella(x, y, 24); else this.ficha(x, y, 18, col, '#FFF6E6');
    }
    const medio = this.w / 2; const hace = e.paso - p.avisoPaso; const alto = this.linea - (this.linea - yA) * .46;
    if (e.paso < INICIO) { this.texto(String(Math.ceil((INICIO - e.paso) / 50)), medio, alto - 30, '#FF8463', 54); this.texto('Toca cada nota en la línea', medio, alto + 22, '#F3EAFF', 14); }
    else if (p.fuera) { this.texto('SIN ENERGÍA', medio, alto - 12, '#FF8463', 22); this.texto('La banda sigue', medio, alto + 14, '#F3EAFF', 14); }
    else if (p.aviso === 'seccion' && hace < 90) this.texto('MÁS RÁPIDO', medio, alto, '#63D4AA', 20);
    else if (hace < 30 && MENSAJE[p.aviso]) { const [x] = this.punto(xc(p.avisoC), LINEA_Y); this.texto(MENSAJE[p.aviso], Math.max(56, Math.min(this.w - 56, x)), this.linea - 44 * u - hace * .8, ['fallo', 'cortada'].includes(p.aviso) ? '#FF8463' : ['moneda', 'estrella'].includes(p.aviso) ? ORO : COLOR[p.avisoC], 15); }
    if (p.doble > 0) { g.fillStyle = ORO; const [x0, y] = this.punto(0, FIN); g.fillRect(x0, y + 4, (this.punto(ANCHO, FIN)[0] - x0) * p.doble / DOBLE_PASOS, 4); }
    this.racha = p.combo; this.mult = multiplicador(p.combo) * (p.doble > 0 ? 2 : 1);
  }
}
