// Genesis · pantalla completa de los juegos avanzados (los de página propia). Basta con cargar este módulo en la página.
//   Android: entra con el primer toque (el navegador solo la permite con un toque) y vuelve sola si cambias de app.
//   iPhone: Safari no la permite en una página; solo sin barras desde un ícono en Inicio. Se explica una vez y queda en el botón.
//   iPad: con el botón, porque ahí deslizar hacia abajo la quita y estorbaría al jugar.
// En la página:
//   <body data-llena-giro="portrait">  fija la posición al entrar (opcional).
//   <body data-llena="propia">         el juego la pide por su cuenta; aquí solo queda la ayuda del iPhone.
//   <button data-llena-boton hidden>   la pone, la quita o abre la ayuda del iPhone. Sale solo donde sirve.
//   data-llena-aparte                  en lo que ya pide pantalla completa por su cuenta: su toque no se usa aquí.
const doc = document, raiz = doc.documentElement, CLAVE = 'genesis.llena', VISTA = 'genesis.llena.ayuda';
const leer = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const escribir = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* sin almacén */ } };

const iphone = /iPhone|iPod/.test(navigator.userAgent);
const ipad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = navigator.standalone === true;
const propia = doc.body.dataset.llena === 'propia';
export const puede = () => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
export const esta = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);

export async function pon(v) {
  if (!puede() || v === esta()) return;
  try {
    if (!v) { await (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen()); return; }
    await (raiz.requestFullscreen ? raiz.requestFullscreen({ navigationUI: 'hide' }) : raiz.webkitRequestFullscreen());
    const giro = doc.body.dataset.llenaGiro;
    if (giro && screen.orientation && screen.orientation.lock) await screen.orientation.lock(giro);
  } catch (_) { /* el navegador dijo que no: se juega igual */ }
}

// Android: el siguiente toque la pide. Los enlaces y los campos de texto conservan su toque.
const APARTE = 'a[href],input,select,textarea,[data-llena-boton],[data-llena-aparte]';
let espera = false, tenia = false;
function alToque(ev) {
  if (!espera || (ev.target.closest && ev.target.closest(APARTE))) return;
  espera = false; pon(true);
}
if (!propia && puede() && !ipad && matchMedia('(pointer: coarse)').matches) {
  espera = leer(CLAVE) !== 'no';
  doc.addEventListener('pointerup', alToque, true);
  // Si el teléfono la quita al cambiar de app, vuelve con un toque. Si la quitas tú con el gesto de atrás, se queda sin ella.
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) tenia = esta(); else if (tenia) setTimeout(() => { espera = !esta(); }, 400); });
}

// Ayuda del iPhone.
export function ayuda() {
  if (doc.getElementById('llena-ayuda')) return;
  const red = /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance/i.test(navigator.userAgent);
  const capa = doc.createElement('div'); capa.id = 'llena-ayuda';
  capa.innerHTML = `<style>
#llena-ayuda{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(10,4,24,.78);font:16px/1.4 Rubik,system-ui,sans-serif;touch-action:manipulation}
#llena-ayuda section{width:100%;max-width:350px;max-height:100%;overflow:auto;padding:18px;border:2px solid #2EE6E6;border-radius:14px;background:#2A1A4A;color:#F3EAFF;text-align:left}
#llena-ayuda h2{margin:0 0 10px;font:700 19px/1.25 Rubik,system-ui,sans-serif;color:#2EE6E6}
#llena-ayuda ol{margin:0 0 12px;padding-left:22px}#llena-ayuda li{margin:6px 0}
#llena-ayuda p{margin:0 0 14px;font-size:14px;color:#D9C8F5}
#llena-ayuda svg{width:18px;height:18px;vertical-align:-3px}
#llena-ayuda button{width:100%;min-height:46px;border:0;border-radius:9px;background:#FF3DCB;color:#1A0F2E;font:700 16px Rubik,system-ui,sans-serif}
</style><section role="dialog" aria-modal="true" aria-labelledby="llena-titulo"><h2 id="llena-titulo">Pantalla completa en iPhone</h2><ol>
${red ? '<li>Abre esta página en Safari.</li>' : ''}<li>Toca Compartir <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg> (si no lo ves, está en •••).</li>
<li>Elige <b>Agregar a Inicio</b>.</li><li>Abre Genesis desde su ícono.</li></ol>
<p>Ahí entra a tu cuenta. Lo que jugaste sin cuenta se queda en el navegador.</p><button type="button">Entendido</button></section>`;
  // Los juegos escuchan toques en toda la página: los de esta ventana no les llegan.
  for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown']) capa.addEventListener(t, (ev) => ev.stopPropagation());
  capa.querySelector('button').addEventListener('click', () => { escribir(VISTA, '1'); capa.remove(); });
  doc.body.append(capa); capa.querySelector('button').focus();
}
const falta = iphone && !instalada && !puede();
if (falta && !leer(VISTA)) setTimeout(ayuda, 600);
window.genesisLlena = { falta, ayuda }; // para los juegos que llegan ya armados de otro repositorio

// Botones de la página.
const botones = [...doc.querySelectorAll('[data-llena-boton]')];
const pintar = () => { raiz.classList.toggle('llena', esta() || instalada); for (const b of botones) { b.hidden = instalada || !(puede() || falta); b.setAttribute('aria-pressed', esta()); } };
for (const b of botones) b.addEventListener('click', (ev) => {
  ev.stopPropagation();
  if (falta) { ayuda(); return; }
  const v = !esta(); espera = false; escribir(CLAVE, v ? 'si' : 'no'); pon(v);
});
for (const t of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(t, pintar);
pintar();

// Desde el ícono, iPhone avisa del giro antes de tener el tamaño nuevo: se vuelve a medir ya que terminó.
if (instalada) addEventListener('orientationchange', () => { for (const ms of [250, 700]) setTimeout(() => dispatchEvent(new Event('resize')), ms); });
