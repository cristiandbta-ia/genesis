// El modo decorar en 3D: elegir una pieza, arrastrarla y girarla, con la cámara de frente. Las reglas de dónde cabe están en decora.js.
import { THREE, B, clamp } from '../perfil3d/formas.js';
import { toon, contorno, pieza, ambiente } from '../perfil3d/toon.js';
import { LOTES } from './mapa.js';
import { objeto } from './objetos.js';
import { dibuja } from './objetos-dibujo.js';
import { acomoda, libres, primera, nueva, vaEn, bultosDe } from './decora.js';
import { aro, LUCES } from './sala.js';

const pinta = (b, p, zona) => { const o = objeto(p.id); if (zona === 'fachada' && o.va === 'azotea') { b.caja(1.3, .1, 1.3, p.x, p.y - .05, p.z, '#A8663F', { r: 0 }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.caja(.1, .8, .1, p.x + s * .55, p.y - .45, p.z + t * .55, '#7A452A', { r: 0 }); } if (zona === 'fachada' && o.va === 'techo') { b.barra(p.x, p.y, p.z + .05, p.x, p.y, p.z - 1.3, .035, '#2A1A4E', { seg: 5, m: 0 }); b.barra(p.x, p.y - .5, p.z - 1.25, p.x, p.y, p.z - .5, .025, '#2A1A4E', { seg: 4, m: 0 }); } dibuja(b, p); };
/** Todas las piezas de una fachada o de un club, en un solo dibujo. */
export function monta(piezas, zona, mat, lin) { if (!piezas.length) return null; const b = new B({ jit: .012 }); for (const p of piezas) pinta(b, p, zona); return pieza(b.geo(), mat, lin, { sombra: true }); }

export function creaDecorador({ E, cam, R, medidas, enPantalla, alElegir, alCambiar }) {
  let z = null; let piezas = []; const dibujos = new Map(); let sel = null; let raiz = null; let mat = null; let lin = null; let gira = 0; let sube = 0; let toque = null; const marca = aro(.8); const v = new THREE.Vector3(); const rayo = new THREE.Raycaster(); const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const tgt = new THREE.Vector3(); let dist = 14; let base = 0; let inc = .4;
  const redibuja = (p) => { const v0 = dibujos.get(p.n); if (v0) { v0.removeFromParent(); v0.traverse((m) => m.geometry && m.geometry.dispose()); } const b = new B({ jit: .012 }); pinta(b, { ...p, x: 0, z: 0 }, z.zona); const d = pieza(b.geo(), mat, lin, { sombra: true }); d.position.set(p.x, 0, p.z); raiz.add(d); dibujos.set(p.n, d); R.shadowMap.needsUpdate = true; };
  const mundo = (p, y = 0) => { v.set(p.x, p.y + y, p.z); raiz.localToWorld(v); return v; };
  const medio = (p) => { const o = objeto(p.id); const va = vaEn(o, z.zona); return va === 'techo' ? -.9 : va === 'pared' ? 0 : o.r ? .55 : 0; };
  const elige = (p) => { if (sel !== p && sel && sel.nueva && p) quita(sel); sel = p; marca.visible = Boolean(p); if (p) sitioMarca(); alElegir(p); };
  const sitioMarca = () => { const o = objeto(sel.id); const w = mundo(sel, vaEn(o, z.zona) === 'piso' ? .04 : medio(sel)); marca.position.copy(w); const e = Math.max(.7, (o.ancho || o.r || .5) + .2) / .8; marca.scale.set(e, 1, e); };
  function quita(p) { const d = dibujos.get(p.n); if (d) { d.removeFromParent(); d.traverse((m) => m.geometry && m.geometry.dispose()); dibujos.delete(p.n); } const k = piezas.indexOf(p); if (k >= 0) piezas.splice(k, 1); if (sel === p) { sel = null; marca.visible = false; } R.shadowMap.needsUpdate = true; }
  const otras = (p) => piezas.filter((q) => q !== p);
  function mueve(p, cx, cy) {
    const o = objeto(p.id); const [W, H] = medidas(); const L = libres(z.zona, z.nivel, o, otras(p)); let d = null;
    if (L) { let md = 1e9; for (const c of L) { const w = mundo(c, medio(p)); const [a, b] = enPantalla(w.x, w.y, w.z); const q = Math.hypot(a - cx, b - cy); if (q < md) { md = q; d = c; } } } else { rayo.setFromCamera({ x: cx / W * 2 - 1, y: 1 - cy / H * 2 }, cam); if (rayo.ray.intersectPlane(plano, v)) { const w = v.clone(); raiz.worldToLocal(w); d = acomoda(o, w.x, w.z, otras(p)); } }
    if (!d || (d.x === p.x && d.z === p.z && (d.y === undefined || d.y === p.y))) return; p.x = d.x; p.z = d.z; const otro = d.y !== undefined && (d.y !== p.y || d.ry !== p.ry); if (d.y !== undefined) { p.y = d.y; if (vaEn(o, z.zona) !== 'piso') p.ry = d.ry; } if (otro) redibuja(p); else dibujos.get(p.n).position.set(p.x, 0, p.z); R.shadowMap.needsUpdate = true; sitioMarca(); alCambiar(p);
  }
  const cual = (cx, cy) => { let m = null; let md = 46; for (const p of piezas) { const w = mundo(p, medio(p)); const [a, b] = enPantalla(w.x, w.y, w.z); const d = Math.hypot(a - cx, b - cy); if (d < md) { md = d; m = p; } } return m; };
  const api = {
    activo: () => Boolean(z), zona: () => z && z.zona, piezas: () => piezas, elegida: () => sel,
    abre({ zona, nivel, lote = 0, padre, lista, materiales }) { z = { zona, nivel, lote }; piezas = lista; raiz = padre; [mat, lin] = materiales; for (const p of piezas) redibuja(p); E.add(marca); marca.visible = false; marca.material.uniforms.uK.value = 1; gira = 0; if (zona === 'club') { tgt.set(0, 1.5, -.2); base = 0; dist = 15.5; sube = .36; inc = .7; } else { const l = LOTES[lote]; const y = nivel >= 3 ? 3.7 : 2.5; tgt.set(l.x + l.fx * 2.4, y, l.z + l.fz * 2.4); base = l.ry; dist = nivel >= 3 ? 12.4 : 9.6; sube = .12; inc = .95; } },
    cierra() { for (const p of piezas.filter((q) => q.nueva)) quita(p); for (const d of dibujos.values()) { d.removeFromParent(); d.traverse((m) => m.geometry && m.geometry.dispose()); } dibujos.clear(); marca.removeFromParent(); sel = null; z = null; const r = piezas; piezas = []; return r; },
    /** Pone un objeto nuevo, sin pagar todavía. */
    pon(id, datos = {}) { if (sel && sel.nueva) quita(sel); const o = objeto(id); const d = primera(z.zona, z.nivel, o, piezas); if (!d) return null; const p = Object.assign(nueva(id, d), datos); piezas.push(p); redibuja(p); elige(p); return p; },
    girar() { if (!sel) return; sel.ry = (sel.ry + Math.PI / 4) % (Math.PI * 2); redibuja(sel); sitioMarca(); alCambiar(sel); }, sePuedeGirar: (p) => vaEn(objeto(p.id), z.zona) === 'piso',
    quita: (p) => quita(p), suelta() { elige(null); }, fija(p) { delete p.nueva; delete p.guardada; elige(null); }, bultos: () => bultosDe(piezas.filter((p) => !p.nueva), z.zona),
    baja(id, x, y) { const p = cual(x, y); toque = { id, x, y, x0: x, y0: y, p, movio: false }; if (p && p !== sel) elige(p); },
    mueve(id, x, y) { if (!toque || toque.id !== id) return; const dx = x - toque.x; const dy = y - toque.y; toque.x = x; toque.y = y; if (Math.hypot(x - toque.x0, y - toque.y0) > 7) toque.movio = true; if (!toque.movio) return; if (toque.p && toque.p === sel) { const w = mundo(sel, medio(sel)); void w; mueve(sel, x, y); } else { gira = clamp(gira - dx * .005, -inc, inc); sube = clamp(sube + dy * .004, .04, 1.1); } },
    sube(id) { if (!toque || toque.id !== id) return; const q = toque; toque = null; if (!q.movio && !q.p && sel && !sel.nueva) elige(null); },
    camara() { const [W, H] = medidas(); const a = W / H; const d = dist * Math.max(1, (z.zona === 'club' ? 1.25 : 1.02) / a * .9); if (z.zona === 'club') tgt.x = clamp(-gira * (a < 1.2 ? 12 : 5), -6, 6); const y = base + (z.zona === 'club' ? gira * .5 : gira); cam.position.set(tgt.x + Math.sin(y) * Math.cos(sube) * d, tgt.y + Math.sin(sube) * d, tgt.z + Math.cos(y) * Math.cos(sube) * d); cam.lookAt(tgt); if (marca.visible) marca.rotation.y += .01; },
  };
  return api;
}

/** Retratos chicos de los objetos, para la lista. */
export function fotografo(R) {
  const L = 176; let S = null; const hechas = new Map();
  const foto = (id) => {
    if (hechas.has(id)) return hechas.get(id);
    if (!S) { const A = ambiente({ ...LUCES, sol: [.4, .75, .55], ks: 0, nd: [90, 200] }); S = { e: new THREE.Scene(), cam: new THREE.PerspectiveCamera(24, 1, .1, 60), rt: new THREE.WebGLRenderTarget(L, L), mat: toon(A) }; S.e.add(new THREE.DirectionalLight('#fff', 1)); void contorno; }
    const b = new B({ jit: .01 }); dibuja(b, { id, x: 0, y: 0, z: 0, ry: objeto(id).va === 'pared' ? .3 : .5 }); const g = b.geo(); g.computeBoundingSphere(); const { center: c, radius: r } = g.boundingSphere; const p = pieza(g, S.mat, null, { sombra: false }); S.e.add(p);
    const d = r / Math.sin(12 * Math.PI / 180) * .92; S.cam.position.set(c.x, c.y + d * .3, c.z + d * .954); S.cam.lookAt(c); const color = new THREE.Color(); R.getClearColor(color); const alfa = R.getClearAlpha(); const auto = R.shadowMap.needsUpdate; R.setRenderTarget(S.rt); R.setClearColor('#000000', 0); R.clear(); R.render(S.e, S.cam); const datos = new Uint8Array(L * L * 4); R.readRenderTargetPixels(S.rt, 0, 0, L, L, datos); R.setRenderTarget(null); R.setClearColor(color, alfa); R.shadowMap.needsUpdate = auto; S.e.remove(p); g.dispose();
    const l = document.createElement('canvas'); l.width = l.height = L; const x = l.getContext('2d'); const im = x.createImageData(L, L); for (let y = 0; y < L; y++) im.data.set(datos.subarray((L - 1 - y) * L * 4, (L - y) * L * 4), y * L * 4); x.putImageData(im, 0, 0); const u = l.toDataURL('image/webp', .9); hechas.set(id, u); return u;
  };
  foto.hecha = (id) => hechas.get(id) || ''; return foto;
}
