// «Entra a tu cuenta» desde un juego o una repetición, sin perder dónde estabas: se guarda la página y, al entrar, vuelves a ella.
const CLAVE = 'genesis.volver'; const MINUTOS = 30;
export function guardarVuelta(url = location.pathname + location.search + location.hash) { try { sessionStorage.setItem(CLAVE, JSON.stringify({ url, t: Date.now() })); } catch (_) { /* sin memoria: se queda en el Perfil */ } }
export function tomarVuelta() {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); sessionStorage.removeItem(CLAVE);
    return v && Date.now() - v.t < MINUTOS * 60e3 && /^\/(juegos|multi|prueba-concepto)\/[a-z0-9-]+\/([?#].*)?$/.test(v.url) ? v.url : null; // solo páginas de aquí
  } catch (_) { return null; }
}
export function enlaceEntrar(texto, clase = 'boton secundario') {
  const a = document.createElement('a'); a.className = clase; a.href = '/#perfil'; a.textContent = texto; a.addEventListener('click', () => guardarVuelta()); return a;
}
