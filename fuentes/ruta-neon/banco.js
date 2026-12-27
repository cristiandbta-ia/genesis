// Persever Z · de quién es el garaje y dónde se guarda. Con cuenta, manda el servidor (api/_lib/rutaneon.js); sin cuenta, vive en este teléfono
// y pasa a la cuenta la primera vez que entres con una. Lo que haces se ve al instante: se aplica aquí con las mismas funciones de garaje.js y luego
// lo confirma el servidor. Si no cuadra o no hay señal, vuelve a lo último confirmado.
import * as G from './garaje.js';
import { lugarFinal } from './sim.js';

const CLAVE = `genesis.rutaneon.${G.LUGAR}`, copia = (p) => G.normalizar(JSON.parse(JSON.stringify(p))), hoy = () => Math.floor(Date.now() / 864e5);
export function banco(ctx) {
  const B = { p: G.nuevo(), donde: 'telefono', avisa: null, espera: 0 }; let quien = null, firme = null, fila = Promise.resolve(), vestido = null;
  const pedir = (accion, datos) => ctx.pedir(accion, { ...datos, temporada: G.TEMPORADA });
  const clave = () => (quien ? `${CLAVE}.${quien}` : CLAVE), guardar = () => ctx.telefono.escribir(clave(), B.p);
  const recibe = (g) => { B.p = G.normalizar(g); firme = copia(B.p); guardar(); };
  // Lee el garaje: al abrir el juego y cada vez que se vuelve al menú con otra cuenta
  B.cargar = async () => {
    const c = ctx.cuenta(), id = c ? c.id : null; if (id === quien && firme) return; quien = id; B.p = G.normalizar(ctx.telefono.leer(clave(), null)); firme = copia(B.p); B.donde = 'telefono'; if (!id) return;
    B.donde = 'cuenta'; B.espera += 1; const r = await pedir('ruta-leer'); B.espera -= 1; if (quien !== id) return; if (r && r.sinServidor) { B.donde = 'telefono'; return; } if (!r || !r.garaje) { B.avisa = 'SIN SEÑAL: VES TU GARAJE GUARDADO'; return; }
    const suelto = G.normalizar(ctx.telefono.leer(CLAVE, null)); if (r.nuevo && suelto.cont.carreras > 0 && G.cuadra(suelto)) { const a = await pedir('ruta-adoptar', { garaje: suelto }); if (a && a.garaje && !a.error) { ctx.telefono.escribir(CLAVE, null); recibe(a.garaje); B.avisa = 'TU GARAJE YA ESTÁ EN TU CUENTA'; return; } }
    recibe(r.garaje);
  };
  const mandar = (accion, datos) => { // uno por uno y en orden
    if (B.donde !== 'cuenta') { guardar(); firme = copia(B.p); return; } B.espera += 1; const de = quien;
    fila = fila.then(async () => { const r = await pedir(accion, datos); B.espera -= 1; if (quien !== de) return; if (!r || !r.garaje) { B.p = copia(firme); B.avisa = 'SIN SEÑAL: INTÉNTALO DE NUEVO'; } else if (r.error) { recibe(r.garaje); B.avisa = String(r.error).toUpperCase(); } else if (B.espera === 0) recibe(r.garaje); else firme = G.normalizar(r.garaje); }).catch(() => { B.p = copia(firme); });
  };
  const hacer = (f, accion, datos) => { const r = f(B.p); if (!r.error) mandar(accion, datos); return r; };
  B.comprar = (id) => hacer((p) => G.comprar(p, id, hoy()), 'ruta-comprar', { auto: id });
  B.elegir = (id) => (B.p.auto === id ? { auto: id } : hacer((p) => G.elegir(p, id), 'ruta-elegir', { auto: id }));
  B.abrir = (i) => hacer((p) => G.abrir(p, i), 'ruta-abrir', { caja: i });
  // Lleva un trofeo al perfil de Genesis: hace falta una cuenta, y se confirma con lo que diga el servidor
  B.llevar = (k) => { if (B.donde !== 'cuenta') { B.avisa = 'ENTRA CON TU CUENTA PARA LLEVARLO'; return { error: 'Sin cuenta.' }; } return hacer((p) => G.llevar(p, k, hoy()), 'ruta-perfil', { trofeo: k }); };
  // Ponerse algo se ve de una vez; se manda al servidor un momento después de dejar de probar
  B.poner = (id, ranura, n) => { const r = G.poner(B.p, id, ranura, n); if (r.error) return r; clearTimeout(vestido && vestido.t); const va = () => { vestido = null; mandar('ruta-vestir', { auto: id, look: G.lookDe(B.p, id) }); }; if (vestido && vestido.id !== id) vestido.va(); vestido = { id, va, t: setTimeout(va, 1200) }; return r; };
  B.asentar = () => { if (vestido) { clearTimeout(vestido.t); vestido.va(); } };
  // Cobra una partida terminada. Devuelve lo ganado; si la paga el servidor, confirma() avisa cuando llegó: true, o false si no se pudo.
  B.cobrar = ({ e, semilla, conCuenta, envio }) => {
    const antes = copia(B.p), r = G.cobrar(B.p, G.deLaPartida(e, lugarFinal(e)), semilla >>> 0, hoy()), servidor = B.donde === 'cuenta'; if (!servidor) { if (!r.error) { guardar(); firme = copia(B.p); } return { r, antes, confirma: Promise.resolve(true) }; }
    const confirma = conCuenta ? envio.then((v) => { const g = v && v.garaje && v.garaje.garaje; if (g) { recibe(g); return true; } B.p = copia(firme); return false; }) : Promise.resolve(false).then(() => { B.p = copia(firme); return false; }); return { r, antes, confirma };
  };
  return B;
}
