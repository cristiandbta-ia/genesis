// Tu personaje parado frente a ti: carga el peso en una pierna, respira, te mira y hace gestos propios.
import { lerp, clamp, suave } from './formas.js';
import { Personaje } from './personaje.js';
const GESTOS = [['lentes', 1.9], ['espada', 2.6], ['piensa', 3], ['saluda', 1.6], ['magia', 2.2]];
export class Vivo extends Personaje {
  constructor(cfg, o) { super(cfg, o); this.base = -.26; this.ry = this.base; this.gA = this.base; this.vg = 0; this.lado = 1; this.pes = 1; this.sig = 3; this.prox = 3.5; this.pet = null; this.suelto = 0; this.alHacer = null; this.tam = 1; this.anima = (R, dt) => this.vive(R, dt); }
  /** a: hacia dónde queda el alebrije, visto desde él; null si está lejos */
  haz(g, dura) { if (this.gesto === 'acaricia' && this.gt < this.gd - .2) return; this.prox = 5 + Math.random() * 4; const x = GESTOS.find(q => q[0] === g); this.hace(g, dura || (x ? x[1] : 1.4)); this.alHacer && this.alHacer(g); }
  gira(d) { this.suelto = 2.6; this.ry += d; this.vg = d * 40; }
  vive(R, dt) {
    this.sig -= dt; if (this.sig < 0) { this.lado *= -1; this.sig = 4 + Math.random() * 5; } this.pes += (this.lado - this.pes) * Math.min(1, dt * 1.7); const w = this.pes, a = Math.max(0, w), b = Math.max(0, -w), t = this.t, quieto = this.gesto === 'acaricia' || this.gesto === 'tajo' ? 0 : 1, re = Math.sin(t * 1.9);
    if (quieto) { R.cadera[1] += .07 * w; R.cadera[2] += .08 * w; R.torso[1] -= .05 * w; R.torso[2] -= .125 * w; R.torso[0] += re * .012; R.cabeza[2] += .075 * w; for (const [n, k, f] of [['D', a, -1], ['I', b, 1]]) { R['mu' + n][0] -= .2 * k; R['mu' + n][2] += -.08 * w + f * .05 * k; R['mu' + n][1] = f * .22 * k; R['ro' + n][0] += .42 * k; } R.brI[0] += .1 * a - .04 * re; R.coI[0] -= .12 * b; R.brD[0] += re * .03 + .1 * b; R.maD[0] += Math.sin(t * 1.1) * .06; }
    if (!this.gesto) { this.prox -= dt; if (this.prox < 0) { const L = GESTOS.filter(([g]) => (g !== 'espada' || this.ar) && (g !== 'lentes' || this.cfg.cara === 5)); this.haz(L[Math.floor(Math.random() * L.length)][0]); } return; }
    const f = this.gt / this.gd, en = suave(0, .2, f) * (1 - suave(.8, 1, f)), m = (n, x, y, z) => { const q = R[n]; R[n] = [lerp(q[0], x, en), lerp(q[1], y, en), lerp(q[2], z, en)]; }; if (en < .02) return; const ab = this.ar?.abre || 0; // un arma ancha se levanta más lejos del sombrero
    if (this.gesto === 'lentes') { this.i = [.13, .5 + Math.sin(clamp(f * 2 - .5, 0, 1) * Math.PI) * .03, .27]; m('cabeza', .1, .08, .05); }
    else if (this.gesto === 'piensa') { this.i = [.075, .335 + Math.sin(t * 5) * .006, .2]; m('cabeza', -.08 + Math.sin(t * 1.3) * .03, .22, .13); }
    else if (this.gesto === 'espada') { m('brD', -1.35 + ab * .6, -.35, -.62 - ab); m('coD', -.85, 0, .1); m('maD', Math.sin(t * 2.2) * .12 + ab * .9, Math.sin(t * 1.6) * (.5 - ab), .2 + ab * 1.8); m('cabeza', -.14, -.42, -.05); m('torso', -.04, -.14, .05); }
    else if (this.gesto === 'festeja' && this.ar) { m('brD', -1.35 + ab * .6, -.35, -.62 - ab); m('coD', -.85, 0, .1); m('maD', Math.sin(t * 9) * .12, 0, .2 + ab * 1.5); } // el arma, a un lado del sombrero
    else if (this.gesto === 'saluda') { m('brI', -.2, 0, 1.55); m('coI', -.12, 0, .85 + Math.sin(this.gt * 10) * .42); m('cabeza', -.06, .05, .12); }
    else if (this.gesto === 'acaricia') { m('torso', .5, -.12, 0); m('cabeza', -.28, 0, .05); m('brD', .5, 0, -.42); m('coD', -.35, 0, 0); m('brI', -1.12 + Math.sin(this.gt * 5.2) * .14, 0, .02); }
    else if (this.gesto === 'magia') { m('brI', -1.05, 0, .75 + Math.sin(t * 3) * .08); m('coI', -.75, 0, 0); m('maI', -.9, 0, .1); m('cabeza', -.12, .42, .05); }
  }
  cuadro(dt) {
    this.suelto -= dt; const meta = this.gesto === 'acaricia' ? this.gA : this.base, r = this.suelto > 0 ? 0 : 1; let d = (meta - this.ry) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.vg += (d * 38 * r - this.vg * (r ? 10.5 : 4)) * dt; this.ry += this.vg * dt;
    if (this.ar) { const g = this.ar.g, q = this.gesto === 'acaricia' ? 0 : 1; this.guar = (this.guar ?? 1) + (q - (this.guar ?? 1)) * Math.min(1, dt * 12); g.visible = this.guar > .06; g.scale.setScalar(this.tam * Math.max(.06, this.guar)); } // guarda la espada para no estorbar
    const p = this.pet, libre = !this.gesto || this.gesto === 'acaricia'; let x = 0, y = 0;
    this.at = (this.at ?? 4) - dt; if (this.at < 0) { this.ve = !this.ve; this.at = this.ve ? 1.4 + Math.random() : 3.5 + Math.random() * 3; } // mira a la mascota por ratos y vuelve al frente
    if (p && this.gesto === 'acaricia') { x = clamp(p[0] - this.ry, -.95, .95); y = clamp(p[1], -.3, .2); }
    else if (p && libre && this.ve) { x = clamp(p[0] - this.ry, -.6, .6); y = clamp(p[1], -.3, .15); }
    else if (p && libre) { x = clamp(-this.ry * .6 + Math.sin(this.t * .37) * .15, -.6, .6); } else if (!p) x = clamp(-this.ry * .6 + Math.sin(this.t * .37) * .25, -.6, .6); this.miraA.set(x, y); this.g.rotation.y = this.ry; this.avanza(dt, 0, clamp(this.vg * .6, -4, 4));
  }
}
