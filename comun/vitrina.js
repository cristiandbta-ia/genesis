// Vitrina del perfil: repisa de 6 lugares para objetos decorativos y el lugar del arma.
// Los objetos viven en progreso.estado: s.objetos = { decorativos: [{ id, nombre, icono }], armas: [...] }
// y lo que se muestra en s.vitrina = { decoracion: [id|null ×6], arma: id|null }. Aún no hay forma de conseguir objetos.
export const HUECOS = 6;
const lista = (s, k) => (s && s.objetos && Array.isArray(s.objetos[k]) ? s.objetos[k] : []);
const limpio = (o) => (o ? { id: String(o.id), nombre: String(o.nombre || '').slice(0, 40), icono: String(o.icono || '').slice(0, 8) } : null);

// Lo que se ve en el perfil (objetos completos, no solo ids).
export function vitrinaDe(s) {
  const v = (s && s.vitrina) || {}; const deco = lista(s, 'decorativos'); const armas = lista(s, 'armas');
  const ids = Array.isArray(v.decoracion) ? v.decoracion : [];
  return {
    decoracion: Array.from({ length: HUECOS }, (_, k) => limpio(deco.find((o) => o.id === ids[k]))),
    arma: limpio(armas.find((o) => o.id === v.arma)),
  };
}
// Lo que puedes poner (tus objetos).
export function inventarioDe(s) {
  return { decorativos: lista(s, 'decorativos').map(limpio), armas: lista(s, 'armas').map(limpio) };
}
// Guarda solo ids de objetos que son tuyos; cada objeto una vez.
export function normalizarVitrina(b, s) {
  const deco = lista(s, 'decorativos').map((o) => o.id); const armas = lista(s, 'armas').map((o) => o.id);
  const usados = new Set();
  const decoracion = Array.from({ length: HUECOS }, (_, k) => {
    const id = Array.isArray(b && b.decoracion) ? b.decoracion[k] : null;
    if (!id || !deco.includes(id) || usados.has(id)) return null;
    usados.add(id); return id;
  });
  const arma = b && armas.includes(b.arma) ? b.arma : null;
  return { decoracion, arma };
}
