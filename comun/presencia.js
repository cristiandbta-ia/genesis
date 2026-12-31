// «Sigo aquí»: mientras tienes Génesis abierto y a la vista, tu cuenta avisa cada 2 minutos. Con eso los demás ven
// «En línea» o tu última conexión, y tú te enteras de tus seguidores nuevos. Sin cuenta no hace nada.
import { cuenta, guardado, esNinos } from './genesis.js';
import { ponerSemana } from './rastro.js';

const CADA = 2 * 60e3; const VISTOS = 'genesis.avisos-vistos';
export const vistosAqui = () => guardado.leer(VISTOS, null);
export const verAqui = () => guardado.escribir(VISTOS, new Date().toISOString());

export async function pedirProgreso(cuerpo, ruta = '/api/progreso') {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.'); return j;
}

let ultima = 0; let guarda = true;
async function avisar() {
  if (document.hidden || !cuenta.actual() || esNinos() || Date.now() - ultima < CADA / 2) return;
  if (!guarda && ultima) return; // si no se pudo anotar, basta con una vez por página
  ultima = Date.now();
  try {
    const j = await pedirProgreso({ accion: 'aqui', desde: vistosAqui(), juego: (location.pathname.match(/^\/(?:juegos|multi)\/([a-z0-9-]+)/) || [])[1] }); if (!j.activo) return;
    guarda = Boolean(j.guarda); ponerSemana(j.tester); // semana de prueba de un tester: hasta cuándo se registra
    window.dispatchEvent(new CustomEvent('genesis:avisos', { detail: { nuevos: j.nuevos || 0 } }));
  } catch (_) {}
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  avisar(); const reloj = setInterval(avisar, CADA); if (reloj && reloj.unref) reloj.unref();
  document.addEventListener('visibilitychange', avisar);
}
// Juegos con página propia: cuentan a quien juega y pueden preguntar «¿Te gustó?» al terminar. Va aquí porque todas ya cargan este archivo.
if (typeof location !== 'undefined' && /^\/multi\/(ajedrez|descerebrados|mazmorras|querencia)\//.test(location.pathname)) import('./juego-propio.js').catch(() => {});
