// Prueba de concepto · Banda en 3D: la cámara. Cada 8 tiempos cambia de toma; siempre se desliza, nunca corta. Una toma abierta entre cada dos cercanas.
import { lerp, clamp } from '../../comun/perfil3d/formas.js';
export const TOMAS = ['abierta', 'solista', 'grua', 'publico', 'bateria', 'vuelta', 'solista', 'baja'];
export class Camara {
  constructor(cam, calma) { this.cam = cam; this.calma = calma; this.p = null; this.v = null; this.toma = 'abierta'; this.quien = 0; this.lado = 1; this.bloque = -1; this.desde = 0; this.fija = null; this.saludo = 0; }
  /** Elige toma. orden: músicos del que mejor va al que peor */
  elige(e, compas, t, musicos) {
    const b = e ? Math.floor(compas / 8) : -1; if (this.fija) { this.toma = this.fija; return; } if (b === this.bloque) return; this.bloque = b; this.desde = t; this.lado *= -1; this.toma = e ? TOMAS[b % TOMAS.length] : 'abierta';
    if (e) { const vivos = musicos.map((_, j) => j).filter((j) => !e.jug[j].fuera).sort((x, y) => e.jug[y].combo - e.jug[x].combo); this.quien = vivos[Math.floor(b / 4) % Math.max(1, Math.min(2, vivos.length))] ?? 0; if (this.toma === 'bateria' && e.jug[2].fuera) this.toma = 'vuelta'; }
  }
  llega(j, t) { this.quien = j; this.saludo = t + 1.5; }
  destino({ D, cy, alto }, t, musicos, e, entrada) {
    const q = t - this.desde; const s = this.lado; const cerca = (m, k, ry, sube) => { const p = m.g.position; return [p.x * .9, p.y + .92, p.z, Math.max(3.1, D * k), ry, sube]; };
    const ancha = [0, cy, -.8, D, Math.sin(t * .23) * .09, .075];
    if (this.calma) return ancha; if (!e) { if (t < this.saludo && this.quien < 3 && this.quien !== 1) { const m = musicos[this.quien]; return [m.g.position.x * .45, cy * .92, -.5, D * .8, -Math.sign(m.g.position.x) * .16, .06]; } return [0, cy, -.8, D * .97, Math.sin(t * .35) * .2, .085 + Math.sin(t * .27) * .03]; }
    if (entrada < 1) return [0, lerp(.55, cy, entrada), -.8, lerp(D * 1.42, D, entrada), lerp(-.3, 0, entrada), lerp(.045, .075, entrada)];
    if (e.fin) return ancha;
    const m = musicos[this.quien];
    switch (this.toma) {
      case 'solista': return cerca(m, .5, s * (.42 - q * .11), .05 + q * .012);
      case 'bateria': return cerca(musicos[2], .55, s * (-.34 + q * .1), .13);
      case 'grua': return [0, cy * .8, -1, D * (.98 - q * .015), s * (.24 - q * .05), clamp(.42 - q * .05, .1, .42)];
      case 'publico': return [s * -.3, cy * .52, -.8, D * 1.32, s * (-.2 + q * .07), .05];
      case 'vuelta': return [0, cy * .86, -.7, D * .84, s * (-.46 + q * .16), .1];
      case 'baja': return [0, cy * .84, -.4, D * .8, s * (.26 - q * .07), -.01];
      default: return [0, cy, -.8, D * (1 - Math.min(.07, q * .012)), s * Math.sin(q * .3) * .12, .075];
    }
  }
  avanza(dt, base, t, musicos, e, entrada, golpe) {
    const d = this.destino(base, t, musicos, e, entrada); if (!this.p) { this.p = [...d]; this.v = d.map(() => 0); }
    // Resorte sin rebote: arranca y frena suave
    const w = 2.6; let r = dt; while (r > 0) { const h = Math.min(r, 1 / 60); for (let k = 0; k < 6; k += 1) { this.v[k] += (w * w * (d[k] - this.p[k]) - 2 * w * this.v[k]) * h; this.p[k] += this.v[k] * h; } r -= h; }
    const [x, y, z, D, ry, rx] = this.p; const L = D * (1 - (this.calma ? 0 : golpe * .008)); const c = Math.cos(rx); this.cam.position.set(x + Math.sin(ry) * c * L, Math.max(.35, y + Math.sin(rx) * L), z + Math.cos(ry) * c * L); this.cam.lookAt(x, y, z); this.cam.updateMatrixWorld();
  }
}
