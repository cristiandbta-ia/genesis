// Perfil gamer: la tarjeta grande del jugador (perfil público y Perfil › Cuenta).
// Avatar ilustrado, nombre, nivel, fans y siguiendo, qué está jugando, sus juegos más jugados con portada,
// actividad reciente, «Sobre mí» y accesos a sus juegos y repeticiones. Estilo neón violeta de Genesis.
import { cuenta } from './genesis.js';
import { etiquetaDe, ROLES, PERSONAJES, INTERESES, etapaDe } from './progreso.js';
import { COLOR_DIFICULTAD } from './progreso-cliente.js';
import { portadaJuego } from './arte.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
const svg = (html, clase) => { const s = el('span', { className: clase }); s.innerHTML = html; return s; };
const fechaCorta = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Colores del avatar: salen del id, así cada jugador tiene el suyo y no cambia.
const PELO = ['#FF3DCB', '#2EE6E6', '#7CFF4F', '#FFD84A', '#C59BFF', '#FF8A1F'];
const SUDADERA = ['#7A55B5', '#3B2A6E', '#5B3FA0', '#2E2350'];
function semilla(id) { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; }
// Avatar ilustrado original: jugador con audífonos, sudadera con la G y control en las manos.
export function avatar(id) {
  const h = semilla(id); const pelo = PELO[h % PELO.length]; const sud = SUDADERA[(h >> 3) % SUDADERA.length]; const luz = PELO[(h >> 5) % PELO.length];
  const piel = ['#F5C9A6', '#E0A982', '#B97A56', '#8A5A3C'][(h >> 7) % 4];
  return `<svg viewBox="0 0 120 140" aria-hidden="true">
<defs><radialGradient id="aura${h}" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="${luz}" stop-opacity=".45"/><stop offset="1" stop-color="${luz}" stop-opacity="0"/></radialGradient></defs>
<circle cx="60" cy="62" r="58" fill="url(#aura${h})"/>
<path d="M22 140 Q24 98 60 94 Q96 98 98 140 Z" fill="${sud}"/>
<path d="M44 96 Q60 110 76 96" stroke="${luz}" stroke-width="3" fill="none"/>
<rect x="52" y="82" width="16" height="14" fill="${piel}"/>
<ellipse cx="60" cy="58" rx="27" ry="29" fill="${piel}"/>
<path d="M31 56 Q30 24 60 24 Q92 24 89 58 Q84 38 70 36 Q62 46 46 42 Q36 44 31 56 Z" fill="${pelo}"/>
<path d="M30 58 Q28 26 60 22 Q92 26 90 58" stroke="#1A1230" stroke-width="5" fill="none"/>
<rect x="22" y="50" width="12" height="20" rx="5" fill="#1A1230"/><rect x="86" y="50" width="12" height="20" rx="5" fill="#1A1230"/>
<rect x="24" y="54" width="8" height="12" rx="3" fill="${luz}"/><rect x="88" y="54" width="8" height="12" rx="3" fill="${luz}"/>
<ellipse cx="50" cy="60" rx="4" ry="5" fill="#1A1230"/><ellipse cx="70" cy="60" rx="4" ry="5" fill="#1A1230"/>
<circle cx="51.5" cy="58" r="1.4" fill="#fff"/><circle cx="71.5" cy="58" r="1.4" fill="#fff"/>
<path d="M51 72 Q60 80 69 72" stroke="#1A1230" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="43" cy="69" r="4" fill="#FF7AB8" opacity=".45"/><circle cx="77" cy="69" r="4" fill="#FF7AB8" opacity=".45"/>
<rect x="38" y="104" width="44" height="18" rx="9" fill="#1A1230" stroke="${luz}" stroke-width="2"/>
<rect x="45" y="111" width="8" height="3" fill="${luz}"/><rect x="47.5" y="108.5" width="3" height="8" fill="${luz}"/>
<circle cx="71" cy="110" r="2.5" fill="#FF3DCB"/><circle cx="76" cy="115" r="2.5" fill="#7CFF4F"/>
</svg>`;
}
// Ciudad neón del letrero de arriba.
const CIUDAD = '<svg viewBox="0 0 320 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60 V40 H18 V26 H34 V44 H48 V18 H66 V36 H80 V30 H96 V50 H110 V22 H124 V12 H140 V40 H156 V28 H172 V46 H186 V20 H204 V34 H220 V16 H236 V42 H252 V30 H268 V48 H284 V24 H300 V38 H320 V60 Z" fill="rgba(46,230,230,.16)" stroke="rgba(46,230,230,.5)" stroke-width="1"/></svg>';

const juegoDe = (id) => [...JUEGOS, ...MULTI].find((j) => j.id === id);
const enlaceJuego = (id) => (MULTI.some((m) => m.id === id) ? `/multi/${id}/` : `/juegos/${id}/`);

// p: el perfil público (api/_lib/publico.js). acciones: botones (Seguir, Editar…) que van bajo el letrero.
export function tarjetaGamer(p, { acciones = null, propio = false } = {}) {
  const etiqueta = etiquetaDe(p.titulo, p.elite);
  const stats = el('div', { className: 'gamer-stats' },
    ...[[p.nivel, 'Nivel'], [p.insignias, 'Insignias'], [p.mejorRacha, p.mejorRacha === 1 ? 'Día de racha' : 'Días de racha'], ...(p.nino ? [] : [[p.fans, p.fans === 1 ? 'Fan' : 'Fans'], [p.siguiendo, 'Siguiendo']])].map(([n, t]) => el('div', {}, el('b', { textContent: Number(n || 0).toLocaleString('es-MX') }), el('span', { textContent: t }))));
  const jugando = p.jugando && juegoDe(p.jugando.id);
  const estado = p.activoHoy ? el('p', { className: 'gamer-estado activo' }, el('span', { className: 'punto', 'aria-hidden': 'true' }), 'Activo hoy')
    : el('p', { className: 'gamer-estado' }, el('span', { className: 'punto', 'aria-hidden': 'true' }), p.visto ? `Visto el ${fechaCorta(p.visto)}` : 'Sin actividad');
  const lado = el('div', { className: 'gamer-lado' },
    etiqueta ? el('p', { className: 'gamer-titulo', textContent: etiqueta }) : null,
    el('h1', { className: 'gamer-nombre', textContent: p.nombre }),
    el('p', { className: 'gamer-rol', textContent: `${p.personaje || PERSONAJES[p.rol] || 'Ninja'} · ${ROLES[p.rol] || 'Jugador'}` }),
    p.bio ? el('p', { className: 'gamer-frase', textContent: `«${p.bio}»` }) : null,
    stats,
    svg(avatar(p.id), 'gamer-avatar'),
    el('div', { className: 'gamer-ahora' },
      el('p', { className: 'etiqueta', textContent: 'JUGANDO AHORA' }),
      jugando ? el('a', { href: enlaceJuego(jugando.id), textContent: jugando.nombre }) : el('span', { className: 'sub', textContent: 'Aún no juega' }),
      estado));
  const centro = el('div', { className: 'gamer-centro' },
    el('div', { className: 'gamer-banner' }, svg(CIUDAD, 'gamer-ciudad'),
      el('p', { className: 'gamer-banner-titulo', textContent: `EL SALÓN DE ${p.nombre.toUpperCase()}` }),
      el('p', { className: 'gamer-banner-sub', textContent: `Etapa: ${etapaDe(p.nivel)}` })),
    acciones);
  // Juegos más jugados, con la pantalla de su máquina como portada.
  const juegos = (p.juegos || []).filter((x) => juegoDe(x.id || ''));
  centro.append(el('p', { className: 'etiqueta', textContent: 'JUEGOS MÁS JUGADOS' }));
  if (juegos.length) {
    centro.append(el('div', { className: 'gamer-juegos' }, ...juegos.map((x) => {
      const a = el('a', { className: 'gamer-juego', href: enlaceJuego(x.id) }, svg(portadaJuego(juegoDe(x.id)), 'gamer-portada'), el('strong', { textContent: x.juego }), el('span', { textContent: `${x.partidas} ${x.partidas === 1 ? 'partida' : 'partidas'}${x.mejor && !x.enLinea ? ` · mejor ${x.mejor}` : ''}` }));
      return a;
    })));
  } else centro.append(el('p', { className: 'sub', textContent: propio ? 'Juega en el Salón y aquí salen tus favoritos.' : 'Aún no tiene partidas.' }));
  // Actividad reciente y Sobre mí.
  const actividad = el('div', { className: 'gamer-caja' }, el('p', { className: 'etiqueta', textContent: 'ACTIVIDAD RECIENTE' }));
  if ((p.actividad || []).length) {
    actividad.append(el('ul', { className: 'gamer-actividad' }, ...p.actividad.map((a) => {
      const li = el('li', {}, el('span', { className: 'gamer-ico', 'aria-hidden': 'true', textContent: '★' }), el('span', {}, el('strong', { textContent: `Logro: «${a.texto}»` }), el('small', { textContent: `${a.como} · ${fechaCorta(a.fecha)}` })));
      li.style.setProperty('--color', COLOR_DIFICULTAD[a.dificultad] || 'var(--a1)');
      return li;
    })));
  } else actividad.append(el('p', { className: 'sub', textContent: 'Todavía nada por aquí.' }));
  const sobre = el('div', { className: 'gamer-caja' }, el('p', { className: 'etiqueta', textContent: 'SOBRE MÍ' }),
    p.nino ? el('p', { className: 'sub', textContent: 'Cuenta de niño: solo se ve su juego.' }) : !p.bio ? el('p', { className: 'sub', textContent: propio ? 'Escribe tu frase favorita con «Editar mi perfil».' : 'Sin frase todavía.' }) : null,
    (p.intereses || []).length ? el('div', { className: 'perfil-intereses' }, ...p.intereses.map((x) => el('span', { className: 'chip', textContent: (INTERESES.find(([k]) => k === x) || [x, x])[1] }))) : null,
    el('p', { className: 'sub', textContent: `${p.partidas} ${p.partidas === 1 ? 'partida' : 'partidas'} · en Genesis desde ${new Date(p.desde).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}` }));
  centro.append(el('div', { className: 'gamer-dos' }, actividad, sobre));
  centro.append(el('div', { className: 'gamer-botones' },
    (p.proyectos || []).length ? el('a', { className: 'boton', href: propio ? `/jugador/?u=${p.id}#proyectos` : '#proyectos', textContent: propio ? 'Mis juegos' : 'Sus juegos' }) : el('a', { className: 'boton', href: '/#salon', textContent: 'Juegos' }),
    el('a', { className: 'boton secundario', href: '/#repeticiones', textContent: 'Repeticiones' })));
  return el('section', { className: 'tarjeta gamer' }, el('div', { className: 'gamer-hero' }, lado, centro));
}

// Tu tarjeta gamer en Perfil › Cuenta (con un acceso a tu perfil público).
export async function pintarMiGamer(idCaja = 'perfil-gamer') {
  const c = document.getElementById(idCaja); if (!c) return;
  const yo = cuenta.actual() ? await cuenta.perfil().catch(() => null) : null;
  if (!yo || !yo.id) { c.textContent = ''; c.classList.add('oculto'); return; }
  try {
    const r = await fetch(`/api/progreso?publico=${encodeURIComponent(yo.id)}`, { headers: await cuenta.cabeceras() });
    const d = await r.json();
    if (!d.perfil) throw new Error();
    c.textContent = '';
    c.append(tarjetaGamer(d.perfil, { propio: true, acciones: el('div', { className: 'acciones' }, el('a', { className: 'boton secundario', href: `/jugador/?u=${yo.id}`, textContent: 'Ver mi perfil público' })) }));
    c.classList.remove('oculto');
  } catch (_) { c.classList.add('oculto'); }
}
