// El alebrije suelto por el Perfil. El cuerpo está en alebrije-cuerpo.js; aquí va cómo se mueve: posturas de gato y perro,
// resortes para que nada se vea tieso, y un andar donde la pata apoyada no resbala.
import { THREE, lerp, clamp, suave, TAU } from './formas.js';
import { Cuerpo } from './alebrije-cuerpo.js';
const BASE = { y: 0, rx: 0, rz: 0, cy: 0, cz: 0, c: 0, cw: 0, cr: 0, p: 0, pw: 0, n: 0, nw: 0, h: 0, hw: 0, hr: 0, ala: .36, bate: 0, oD: 0, oI: 0, q1: 0, q2: 0, q3: 0, q4: 0, qw: .06, sq: 0,
  ax: .06, ay: .1, az: .112, ag: 0, bx: .06, by: .1, bz: .112, bg: 0, ex: .07, ey: .09, ez: -.185, eg: 0, fx: .07, fy: .09, fz: -.185, fg: 0 }; // a, b: manos derecha e izquierda · e, f: patas
const los = (o, m, e) => ({ ...o, ax: m[0], ay: m[1], az: m[2], ag: m[3], bx: m[0], by: m[1], bz: m[2], bg: m[3], ex: e[0], ey: e[1], ez: e[2], eg: e[3], fx: e[0], fy: e[1], fz: e[2], fg: e[3] });
export const POSES = {
  pie: {},
  sentado: los({ cy: -.128, c: -.66, p: -.06, n: .28, h: .02, q1: -.62, q2: .1, q3: .05, qw: .3, ala: .3 }, [.05, .1, .1, 0], [.088, .087, -.085, 0]),
  echado: los({ cy: -.13, c: -.05, p: -.04, n: -.1, h: .04, q1: .55, q2: .3, q3: .25, qw: .42, ala: .2 }, [.062, .046, .2, -1.35], [.1, .087, -.08, 0]),
  bollo: los({ cy: -.142, c: -.04, cw: -.3, p: .06, pw: .4, n: .8, nw: .42, h: .12, hr: .3, q1: .6, q2: .5, q3: .35, q4: .2, qw: .8, ala: .1 }, [.062, .046, .16, -1.35], [.1, .087, -.06, 0]),
  bajo: los({ cy: -.062, c: .2, p: -.1, n: .34, h: -.02, q1: .5, q2: .1, q3: -.15, ala: .16, oD: -.25, oI: -.25 }, [.068, .085, .15, -.25], [.085, .087, -.13, 0]),
  estira: los({ cy: .01, c: .46, p: .1, n: -.62, h: -.25, q1: -.7, q2: -.35, q3: -.2, ala: 1.25 }, [.066, .06, .27, -1.05], [.07, .09, -.17, 0]),
  estira2: los({ cy: .015, cz: .05, c: -.16, p: .04, n: -.2, h: -.12, q1: .3, q2: -.2, ala: .7 }, [.06, .1, .15, 0], [.074, .075, -.3, .5]),
  salta: los({ c: -.05, p: .02, n: -.12, h: 0, q1: .5, q2: .1, q3: -.1, ala: 1.2 }, [.055, .17, .25, -1.1], [.062, .13, -.29, 1.1]),
  cae: los({ c: .02, p: .06, n: -.1, h: .12, q1: -.35, q2: -.2, ala: 1.35 }, [.062, .085, .19, -.35], [.07, .13, -.1, .3]),
  lava: los({ cy: -.128, c: -.66, p: -.06, n: .5, h: .42, hr: .25, nw: .1, q1: -.62, q2: .1, q3: .05, qw: .3, ala: .28 }, [.05, .1, .1, 0], [.088, .087, -.085, 0]),
  rasca: los({ cy: -.128, c: -.62, cr: .12, p: -.02, n: .55, h: .2, hr: .62, nw: .25, q1: -.62, q2: .1, qw: .3, ala: .24 }, [.055, .1, .1, 0], [.088, .087, -.085, 0]),
  juega: los({ cy: .02, c: .5, p: .08, n: -.6, h: -.1, q1: -.75, q2: -.1, ala: .7 }, [.075, .055, .2, -1.2], [.075, .09, -.16, 0]),
  panza: los({ y: -.04, rz: 2.0, c: .05, p: .12, n: .42, h: -.25, hr: -.5, q1: .3, q2: .25, qw: .2, ala: .12 }, [.06, .12, .16, -1.7], [.09, .13, -.15, .7]),
};
const ND = ['y', 'rx', 'rz', 'cy', 'cz', 'c', 'cw', 'cr', 'p', 'pw', 'n', 'nw', 'h', 'hw', 'hr', 'ala', 'bate', 'oD', 'oI', 'q1', 'q2', 'q3', 'q4', 'qw', 'sq', 'ax', 'ay', 'az', 'ag', 'bx', 'by', 'bz', 'bg', 'ex', 'ey', 'ez', 'eg', 'fx', 'fy', 'fz', 'fg'];
const RAP = { ala: [24, .42], oD: [26, .4], oI: [26, .4], q1: [8, .5], q2: [7, .42], q3: [6.4, .38], q4: [6, .36], qw: [6.5, .5], sq: [30, .38], hr: [15, .6], hw: [13, .8], h: [15, .7], rx: [16, .8], rz: [10, .72] };
// [rapidez m/s, medio paso, parte del ciclo en el suelo, alzada, desfases: mano izq., pata der., mano der.]
const ANDAR = { camina: [.42, .08, .64, .05, .25, .5, .75], trota: [1.05, .11, .5, .06, .5, .5, 1], corre: [2.3, .165, .34, .075, .52, .1, .64] };
const EJE = [[.028, -.12], [.1, -.095], [.13, -.015], [.125, .11]].map(([y, z]) => new THREE.Vector3(0, -z, y).normalize()); // de lado para cada tramo de la cola
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), R0 = {};
const REP = { dD: [-.055, .205, .105, -.06, .1, .112], dI: [.055, .205, .105, .06, .1, .112], tD: [-.068, .205, -.135, -.07, .09, -.185], tI: [.068, .205, -.135, .07, .09, -.185] }, CAD = [0, .235, -.125];

export class Alebrije extends Cuerpo {
  constructor(o) { super(o); this.t = Math.random() * 20; this.m = { ...BASE }; this.p = { ...BASE }; this.vv = {}; for (const n of ND) this.vv[n] = 0; this.vc = 1; this.ry = .5; this.ryA = .5; this.ryV = 0; this.fase = 0; this.anda = 0; this.vm = 0; this.g3 = [...ANDAR.camina]; this.par = 2; this.ojo = 'abierta'; this.zz = false; this.onda = 1; }
  /** Pone una postura; lo que no se dice vuelve a su lugar */
  postura(n, extra) { Object.assign(this.m, BASE, POSES[n], extra); this.nombre = n; }
  ya() { Object.assign(this.p, this.m); for (const n of ND) this.vv[n] = 0; this.ry = this.ryA; }
  /** v: rapidez en m/s sobre el suelo; aire: si va en salto */
  avanza(dt, v = 0, aire = false) {
    this.t += dt; const { m, p, vv, h, t } = this; const n = Math.max(1, Math.ceil(dt / .012)), d = dt / n;
    for (let i = 0; i < n; i++) { for (const q of ND) { const [w0, z] = RAP[q] || [14, .78], w = w0 * this.vc; vv[q] += ((m[q] - p[q]) * w * w - vv[q] * 2 * z * w) * d; p[q] += vv[q] * d; } this.ryV += ((this.ryA - this.ry) * 110 - this.ryV * 17) * d; this.ry += this.ryV * d; }
    this.vm = v; this.anda += ((v > .03 && !aire ? 1 : 0) - this.anda) * Math.min(1, dt * 11); const k = this.anda;
    // el andar cambia con la rapidez: paso, trote o carrera
    const A = v < .75 ? ANDAR.camina : v < 1.6 ? ANDAR.trota : ANDAR.corre, G = this.g3; for (let i = 0; i < 7; i++) G[i] += (A[i] - G[i]) * Math.min(1, dt * 9); const [, LZ, D, AL, f1, f2, f3] = G, corre = clamp((G[0] - 1.05) / 1.25, 0, 1); this.fase = (this.fase + dt * v * D / (2 * LZ)) % 1;
    const la = -clamp(Math.sin(this.ry) * 3, -1, 1), F = this.fase * TAU, res = Math.sin(t * (this.zz ? 1.7 : 2.5)) * (this.zz ? 1.5 : 1), sen = Math.sin(F), sen2 = Math.sin(F * 2), sg = Math.sin(F + .9);
    // cuerpo
    const sq = p.sq, sy = 1 - sq * .3 + res * .006 * (1 - k); this.fig.parent.rotation.y = this.ry; h.raiz.rotation.set(p.rx, 0, p.rz * la - clamp(this.ryV, -9, 9) * .012); h.raiz.scale.set(1 + sq * .17, sy, 1 + sq * .13); V.set(0, .24, 0).applyEuler(h.raiz.rotation); h.raiz.position.set(-V.x, .24 + p.y - V.y, -V.z);
    const bote = k * (lerp(Math.abs(sen2) * .011, Math.max(0, sg) * .055 - .012, corre)); h.cadera.position.set(0, CAD[1] + p.cy + bote, CAD[2] + p.cz); h.cadera.rotation.set(p.c + k * corre * sg * .24 + k * (1 - corre) * sen2 * .025, p.cw * la + k * (1 - corre) * sen * .1, p.cr + k * (1 - corre) * -sen * .06);
    h.pecho.rotation.set(p.p - k * corre * sg * .34 - k * (1 - corre) * sen2 * .035 + res * .012, p.pw * la - k * (1 - corre) * sen * .13, k * (1 - corre) * sen * .05); h.cuello.rotation.set(p.n - k * .06 + k * corre * .2, p.nw * la, 0);
    const suma = h.cadera.rotation.x + h.pecho.rotation.x + h.cuello.rotation.x; h.cabeza.rotation.set(p.h - suma * .93 + k * sen2 * .03 + res * .012, p.hw * la, p.hr * la + Math.sin(t * .9) * .025 * this.onda, 'YXZ');
    this.g.updateMatrixWorld(true);
    // patas: la apoyada va al ritmo del suelo y la otra vuelve por el aire
    const pata = (nom, l, x, y, z, g, u) => {
      const r = REP[nom]; u = ((this.fase + u) % 1 + 1) % 1; let dz, dy = 0, dg = 0; if (u < D) dz = lerp(LZ, -LZ, u / D); else { const q = (u - D) / (1 - D), s = q * q * (3 - 2 * q); dz = lerp(-LZ, LZ, s); dy = Math.sin(q * Math.PI) * AL; dg = Math.sin(q * Math.PI) * .75 - Math.sin(q * TAU) * .3; } if (u > D - .14 && u < D) dg = (u - D + .14) / .14 * .35;
      V.set(l * x, y + dy * k + res * .0, z + dz * k); const gi = g + dg * k; if (aire) V.y += Math.sin(t * 7 + z * 20) * .008; V.applyMatrix4(h.raiz.matrixWorld);
      const U_ = h[nom], L = h[nom + '2']; U_.parent.worldToLocal(V); V.sub(U_.position); W.set(r[3] - r[0], r[4] - r[1], r[5] - r[2]); const lr = W.length(), ld = Math.min(V.length(), lr * 2.05); W.divideScalar(lr); Q.setFromUnitVectors(W, V.normalize()); U_.quaternion.copy(Q); L.position.copy(W).multiplyScalar(ld);
      Q2.copy(h.cadera.quaternion); if (nom[0] === 'd') Q2.multiply(h.pecho.quaternion); Q2.multiply(Q).invert(); E.set(gi, 0, 0); L.quaternion.copy(Q2).multiply(Q.setFromEuler(E)); };
    pata('dD', -1, p.ax, p.ay, p.az, p.ag, f3); pata('dI', 1, p.bx, p.by, p.bz, p.bg, f1); pata('tD', -1, p.ex, p.ey, p.ez, p.eg, f2); pata('tI', 1, p.fx, p.fy, p.fz, p.fg, 0);
    // cola: cada tramo sigue al de atrás con retraso; al girar se queda
    const lento = this.zz ? .7 : 1.7, am = (this.zz ? .06 : .2) * this.onda, vira = clamp(this.ryV * -.05, -.6, .6); for (let i = 0; i < 4; i++) { E.set(-p['q' + (i + 1)] + Math.sin(t * 1.25 - i * .75) * .06 + k * .1 * corre * sg, 0, 0); Q.setFromAxisAngle(EJE[i], -p.qw * la * (.75 + i * .12) + Math.sin(t * lento - i * .65) * am * (.5 + i * .2) + vira * (.35 + i * .2) + k * (1 - corre) * -sen * .1); h['co' + (i + 1)].quaternion.setFromEuler(E).multiply(Q); }
    // alas
    const ab = p.ala + p.bate * Math.sin(t * 30) + res * .03 + k * (.05 + corre * .25 * Math.max(0, sg)), ci = clamp(1 - ab / .4, 0, 1); for (const [q, l] of [['aD', -1], ['aI', 1]]) { h[q].rotation.set(-ci * .75 - .12 - Math.max(0, -p.c) * .7, 0, -l * ab); h[q + '2'].rotation.set(-ci * .5, 0, -l * (p.bate * Math.sin(t * 30 - .9) * .55 + .06)); }
    // orejas: un tic de vez en cuando
    if (Math.random() < dt * .35) vv[Math.random() < .5 ? 'oD' : 'oI'] -= 9; h.oD.rotation.set(p.oD - corre * k * .35, 0, res * .02 - Math.max(0, -p.oD) * .2); h.oI.rotation.set(p.oI - corre * k * .35, 0, -res * .02 + Math.max(0, -p.oI) * .2);
    this.par -= dt; const u = this.mat.uniforms.uCara; u.value = this.ojo !== 'abierta' ? this.P[this.ojo] : this.par < 0 ? this.P.cierra : this.P.abierta; if (this.par < -.12) this.par = Math.random() < .2 ? .16 : 1.6 + Math.random() * 3.6;
  }
}
