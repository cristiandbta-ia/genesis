// Juegos con su propia página a pantalla completa (Ajedrez, Descerebrados, Mazmorras Maker y Querencia). Cuenta a quien juega y, al terminar, puede preguntar «¿Te gustó?».
// Los que avisan solos lo hacen con window: «genesis:inicio» y «genesis:fin» { perdio, completo }. En los que vienen armados de su propio repositorio
// se lee su pantalla de fin (.pant.fin y su .titulo), sin tocar su código.
import { cuenta } from './genesis.js';
import { jugo, contarDeAntes } from './jugadores.js';
import { preguntar } from './te-gusto.js';

const juego = (location.pathname.match(/^\/multi\/([a-z0-9-]+)/) || [])[1];
// Título de su pantalla de fin → cómo terminó. En Descerebrados, completar es ganar el campeonato letal.
export const TITULOS = {
  descerebrados: [[/más letal/i, { completo: true }], [/^¡?ganaste/i, {}], [/^(perdi|gan[oó])/i, { perdio: true }]],
  mazmorras: [[/ojo es tuyo/i, { completo: true }], [/^¡?vencida/i, {}], [/^(ca[ií]ste|te gan[oó])/i, { perdio: true }]],
};
export const leerTitulo = (id, t) => { const x = (TITULOS[id] || []).find(([r]) => r.test(String(t || '').trim())); return x ? x[1] : null; };

const NIVEL_QUERENCIA = 15;
let empezo = false; let jugando = false;
const inicio = () => { jugando = true; if (!empezo) { empezo = true; jugo(juego); } };
const fin = (final) => { jugando = false; if (final && (final.perdio || final.completo)) setTimeout(() => { if (!jugando) preguntar(juego, final, null, () => !jugando).catch(() => {}); }, 1600); };
window.addEventListener('genesis:inicio', inicio);
window.addEventListener('genesis:fin', (ev) => fin(ev.detail));

if (TITULOS[juego] || juego === 'querencia') {
  contarDeAntes().catch(() => {});
  // Cuenta como jugador a los 20 segundos a la vista y con al menos 3 toques: abrir y salir no suma.
  let seg = 0; let toques = 0;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { toques += 1; }, true);
  const reloj = setInterval(() => { if (!document.hidden) seg += 1; if (seg >= 20 && toques >= 3) { clearInterval(reloj); if (!empezo) { empezo = true; jugo(juego); } } }, 1000);
  // Querencia no se pierde ni se acaba: se pregunta al llegar al nivel 15, donde se desbloquea lo último. Se lee de su partida guardada, sin tocar el juego.
  if (juego === 'querencia') {
    const mira = setInterval(() => {
      const yo = ((cuenta.actual() || {}).perfil || {}).id; let t = ''; try { t = localStorage.getItem(`genesis.querencia${yo ? `.u.${yo}` : ''}`) || ''; } catch (_) { /* sin memoria */ }
      if (Number((/"level":(\d+)/.exec(t) || [])[1]) >= NIVEL_QUERENCIA) { clearInterval(mira); preguntar(juego, { completo: true }).catch(() => {}); }
    }, 60e3);
  } else {
  let vista = null;
  new MutationObserver(() => {
    const p = document.querySelector('.pant.fin'); if (p === vista) return;
    vista = p; if (!p) { jugando = true; document.querySelector('.te-gusto.flota')?.remove(); return; } // salió del resultado: el aviso no se queda encima
    const t = p.querySelector('.titulo'); fin(leerTitulo(juego, t && t.textContent));
  }).observe(document.documentElement, { childList: true, subtree: true });
  }
}
