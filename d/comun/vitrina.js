// Vitrina del perfil: repisa de 6 lugares para objetos decorativos y el lugar del arma.
// Los objetos viven en progreso.estado: s.objetos = { decorativos: [{ id, nombre, icono }] }
// y lo que se muestra en s.vitrina = { decoracion: [id|null ×6], arma: id|null }. Los que vienen de juegos se suman al leer (api/_lib/coleccion.js).
// Las armas no se guardan como objetos: salen de los Logros de la cuenta (comun/armas.js).
import { armasDe } from './armas.js';
export const HUECOS = 6;
const lista = (s, k) => (s && s.objetos && Array.isArray(s.objetos[k]) ? s.objetos[k] : []);
// Un objeto puede traer su dibujo (calabazas de Querencia con su medalla, trofeos de Persever Z y obras compradas en el Bazar) y su descripción.
export const TROFEOS = ['ruta-casco', 'ruta-copa']; // su imagen está en comun/img/trofeos/<tipo>.png
const dibujoLimpio = (d) => (d && d.tipo === 'calabaza' ? { tipo: 'calabaza', lugar: Math.max(1, Math.min(100, Math.round(Number(d.lugar)) || 50)), clase: String(d.clase || '').slice(0, 12) } : d && (TROFEOS.includes(d.tipo) || d.tipo === 'audio') ? { tipo: d.tipo } : d && d.tipo === 'arte' && Number.isInteger(d.obra) && d.obra > 0 ? { tipo: 'arte', obra: d.obra } : undefined);
const limpio = (o) => (o ? { id: String(o.id), nombre: String(o.nombre || '').slice(0, 40), icono: String(o.icono || '').slice(0, 8), dibujo: dibujoLimpio(o.dibujo), descripcion: o.descripcion ? String(o.descripcion).slice(0, 200) : undefined } : null);

// Lo que se ve en el perfil (objetos completos, no solo ids).
export function vitrinaDe(s) {
  const v = (s && s.vitrina) || {}; const deco = lista(s, 'decorativos');
  const ids = Array.isArray(v.decoracion) ? v.decoracion : [];
  return {
    decoracion: Array.from({ length: HUECOS }, (_, k) => limpio(deco.find((o) => o.id === ids[k]))),
    arma: armasDe(s).find((o) => o.id === v.arma) || null,
  };
}
// Lo que puedes poner (tus objetos).
export function inventarioDe(s) {
  return { decorativos: lista(s, 'decorativos').map(limpio), armas: armasDe(s) };
}
// Guarda solo ids de objetos que son tuyos; cada objeto una vez. «parte» dice qué se está cambiando ('repisa' o 'arma') y lo demás se queda
// como estaba, así dos pestañas no se borran lo puesto. Una página abierta desde antes no manda «parte» ni conoce las armas: no te quita la tuya.
export function normalizarVitrina(b, s) {
  const antes = (s && s.vitrina) || {};
  if (b && b.parte === 'arma') return { ...antes, arma: armasDe(s).some((o) => o.id === b.arma) ? b.arma : null };
  const deco = lista(s, 'decorativos').map((o) => o.id);
  const usados = new Set();
  const decoracion = Array.from({ length: HUECOS }, (_, k) => {
    const id = Array.isArray(b && b.decoracion) ? b.decoracion[k] : null;
    if (!id || !deco.includes(id) || usados.has(id)) return null;
    usados.add(id); return id;
  });
  return { ...antes, decoracion, ...(b && armasDe(s).some((o) => o.id === b.arma) ? { arma: b.arma } : {}) };
}
