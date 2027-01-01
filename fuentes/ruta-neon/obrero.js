// Persever Z · hilo aparte que forja autos, edificios y fondos mientras juegas. Recibe un trabajo y devuelve el dibujo.
import { hacer } from './arte/almacen.js';
import { vaciarAutos } from './arte/autos.js';
self.onmessage = (ev) => {
  let r = null; try { r = hacer(ev.data); } catch (_) { self.postMessage(null); return; } // si no pudo, lo hace el hilo principal
  vaciarAutos(); const l = Array.isArray(r) ? r : [r]; self.postMessage(r, [...new Set(l.map((s) => s.d.buffer))]);
};
