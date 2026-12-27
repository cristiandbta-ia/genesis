// Perfil gamer: la tarjeta grande del jugador (perfil público y Perfil › Cuenta).
// Avatar ilustrado, nombre, nivel, fans y siguiendo, qué está jugando, sus juegos más jugados con portada,
// actividad reciente, «Sobre mí» y accesos a sus juegos y repeticiones. Estilo neón violeta de Génesis.
import { cuenta } from './genesis.js';
import { etiquetaDe, ROLES, PERSONAJES, INTERESES, etapaDe } from './progreso.js';
import { COLOR_DIFICULTAD } from './progreso-cliente.js';
import { portadaJuego } from './arte.js';
import { avatarSVG } from './avatar.js';
import { dibujoObjeto } from './dibujo-objeto.js';
import { abrirEditorAvatar, abrirEditorVitrina } from './avatar-editor.js';
import { iconoPerfil } from './iconos-perfil.js';
import { nombreRed } from './redes.js';
import { pintarAmigos } from './amigos.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
const svg = (html, clase) => { const s = el('span', { className: clase }); s.innerHTML = html; return s; };

// La escena del perfil: repisa de 6 lugares a la izquierda, avatar al centro y el arma a la derecha, sin caja de fondo.
// Los objetos se ganan en los juegos; aún no hay armas. El hueco del arma es vertical, con la punta hacia arriba.
const ESPADA = '<svg viewBox="0 0 54 168" aria-hidden="true"><path d="M27 3 L36 20 V114 H18 V20 Z"/><path d="M3 114 Q27 106 51 114 L48 124 Q27 118 6 124 Z"/><path d="M23 123 H31 V149 H23 Z"/><circle cx="27" cy="157" r="8"/></svg>';
// Destellos en píxeles alrededor del avatar: cruz grande dorada o jade y punto chico.
const cruz = (x, y, c) => `<path d="M${x + 2} ${y}h2v2h2v2h-2v2h-2v-2h-2v-2h2z" fill="var(${c})"/>`;
const punto = (x, y, c) => `<path d="M${x} ${y}h2v2h-2z" fill="var(${c})"/>`;
const DESTELLOS = `<svg viewBox="0 0 120 140" shape-rendering="crispEdges" aria-hidden="true">${cruz(18, 22, '--p-3')}${cruz(96, 18, '--p-2')}${cruz(100, 78, '--p-3')}${cruz(16, 84, '--p-2')}${punto(32, 10, '--p-2')}${punto(90, 8, '--p-3')}${punto(16, 56, '--p-3')}${punto(104, 48, '--p-2')}</svg>`;
const VARITA = '<svg class="relleno" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><path d="M6 1h2v3h2v2h3v2h-3v2H8v3H6v-3H4V8H1V6h3V4h2z"/></svg>';
const PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7-4.5z" fill="currentColor"/></svg>';
const BOLSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
const ESPADA_ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3l2 0 0 2-10 10-2-2L19 3Z"/><path d="M6 13l5 5M8 16l-4 4M3 19l2 2"/></svg>';
const vitrina = (p, editable = false) => {
  const objetos = Array.isArray(p.decoracion) ? p.decoracion.slice(0, 6) : [];
  const repisa = el('div', { className: 'gamer-repisa' },
    ...Array.from({ length: 6 }, (_, k) => {
      const o = objetos[k];
      if (o && o.dibujo) { const h = el('span', { className: 'gamer-hueco lleno con-dibujo', title: o.descripcion || o.nombre }); h.innerHTML = dibujoObjeto(o.dibujo, 48); return h; }
      return el('span', { className: `gamer-hueco${o ? ' lleno' : ''}`, title: o?.descripcion || o?.nombre || 'Lugar vacío', textContent: o?.icono || '' });
    }));
  const arma = el('div', { className: `gamer-arma ${p.arma ? 'lleno' : 'vacia'}`, title: p.arma ? p.arma.descripcion || p.arma.nombre || 'Arma' : 'Aquí irá tu arma cuando consigas una' });
  if (p.arma && p.arma.icono && !p.arma.dibujo) arma.append(el('span', { className: 'icono', textContent: p.arma.icono }));
  else arma.innerHTML = p.arma && p.arma.dibujo ? dibujoObjeto(p.arma.dibujo, 160) : ESPADA;
  const cuarto = el('div', { className: 'gamer-cuarto' }, repisa, svg(DESTELLOS, 'gamer-destellos'), svg(avatarSVG(p.avatar, p.id), 'gamer-avatar'), arma);
  // En tu perfil, cada cosa tiene abajo su botón para cambiarla; en el de otros no hay nada que cambiar.
  const boton = (icono, texto, etiqueta, alTocar) => {
    const b = el('button', { type: 'button', className: `boton secundario${texto ? ' ancho' : ''}`, 'aria-label': etiqueta, title: etiqueta });
    b.innerHTML = icono; if (texto) b.append(el('span', { textContent: texto })); b.addEventListener('click', alTocar); return b;
  };
  const editar = (tipo) => () => abrirEditorVitrina(tipo, (v) => {
    p.decoracion = v.decoracion; p.arma = v.arma;
    const vieja = document.querySelector('.gamer-vitrina'); if (vieja) vieja.replaceWith(vitrina(p, editable));
  });
  const pies = editable
    ? el('div', { className: 'gamer-pies' }, boton(BOLSA, '', 'Editar repisa', editar('repisa')),
      boton(VARITA, 'Cambiar avatar', 'Cambiar avatar', () => abrirEditorAvatar(p.avatar, p.id, (nuevo) => {
        p.avatar = nuevo;
        document.querySelectorAll('.gamer-avatar').forEach((x) => { x.innerHTML = avatarSVG(nuevo, p.id); });
      }, viva)), boton(ESPADA_ICONO, '', 'Editar arma', editar('arma')))
    : null;
  const caja = el('div', { className: 'gamer-vitrina' }, cuarto, ...(pies ? [pies] : []));
  poner3D(caja, p, editable);
  return caja;
};
const fechaCorta = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Tu avatar en 3D (comun/perfil3d): llega después, encima del dibujo plano. Sin WebGL 2 o con ahorro de datos se queda el dibujo.
let viva = null;
function poner3D(caja, p, mia) {
  if (typeof WebGL2RenderingContext === 'undefined' || typeof IntersectionObserver === 'undefined' || navigator.connection?.saveData) return;
  const ojo = new IntersectionObserver((v) => {
    if (!v.some((x) => x.isIntersecting)) return;
    ojo.disconnect();
    import('./perfil3d/escena.js').then((m) => m.montar(caja, { avatar: p.avatar, id: p.id, propio: mia })).then((x) => { viva = x; }).catch(() => {});
  });
  ojo.observe(caja);
}

const juegoDe = (id) => [...JUEGOS, ...MULTI].find((j) => j.id === id);
const enlaceJuego = (id) => (MULTI.some((m) => m.id === id) ? `/multi/${id}/` : `/juegos/${id}/`);

// p: el perfil público (api/_lib/publico.js). acciones: botones (Seguir, Editar…): bajo la escena en el perfil de otra persona, bajo el letrero en el tuyo.
export function tarjetaGamer(p, { acciones = null, propio = false } = {}) {
  const etiqueta = etiquetaDe(p.titulo, p.elite); const mia = Boolean(propio || p.mio);
  const stats = el('div', { className: 'gamer-stats' },
    ...[[p.nivel, 'Nivel'], [p.insignias, 'Logros'], [p.mejorRacha, p.mejorRacha === 1 ? 'Día de racha' : 'Días de racha'], ...(p.nino ? [] : [[p.fama, 'Fama'], [p.fans, p.fans === 1 ? 'Fan' : 'Fans', 'fans'], [p.siguiendo, 'Siguiendo', 'siguiendo']])].map(([n, t, lista]) => el(lista ? 'button' : 'div', lista ? { type: 'button', 'data-lista': lista } : {}, el('b', { textContent: Number(n || 0).toLocaleString('es-MX') }), el('span', { textContent: t })))); // Fans y Siguiendo abren su lista (comun/amigos.js)
  const jugando = p.jugando && juegoDe(p.jugando.id);
  const estado = p.activoHoy ? el('p', { className: 'gamer-estado activo' }, el('span', { className: 'punto', 'aria-hidden': 'true' }), 'Activo hoy')
    : el('p', { className: 'gamer-estado' }, el('span', { className: 'punto', 'aria-hidden': 'true' }), p.visto ? `Visto el ${fechaCorta(p.visto)}` : 'Sin actividad');
  const nombre = el('h1', { className: 'gamer-nombre', textContent: p.nombre }); // un nombre largo se achica para caber en un renglón (--n)
  const lado = el('div', { className: 'gamer-lado' },
    etiqueta ? el('p', { className: 'gamer-titulo', textContent: etiqueta }) : null,
    nombre,
    el('p', { className: 'gamer-rol', textContent: `${p.personaje || PERSONAJES[p.rol] || 'Ninja'} · ${ROLES[p.rol] || 'Jugador'}` }),
    p.bio ? el('p', { className: 'gamer-frase', textContent: `«${p.bio}»` }) : null,
    stats,
    el('div', { className: 'gamer-escena' }, vitrina(p, mia)),
    mia ? null : acciones, // en el perfil de otra persona, «Hacerme fan» queda a la vista
    el('div', { className: 'gamer-ahora' },
      el('div', { className: 'gamer-ahora-datos' },
        el('p', { className: 'etiqueta', textContent: 'JUGANDO AHORA' }),
        jugando ? el('strong', { textContent: jugando.nombre }) : el('span', { className: 'sub', textContent: 'Aún no juega' }),
        estado),
      jugando ? el('a', { className: 'gamer-ahora-ir', href: enlaceJuego(jugando.id), 'aria-label': `Jugar ${jugando.nombre}` }, portadaJuego(jugando, 'gamer-portada'), svg(PLAY, 'gamer-ahora-play')) : null),
    el('div', { className: 'gamer-letrero' }, svg(iconoPerfil('arcade'), 'gamer-letrero-ico'),
      el('div', {},
        el('p', { className: 'gamer-letrero-titulo', textContent: `EL SALÓN DE ${p.nombre.toUpperCase()}` }),
        el('p', { className: 'gamer-letrero-sub', textContent: `Etapa: ${etapaDe(p.nivel)}` })),
      svg(iconoPerfil('coleccionables'), 'gamer-letrero-ico')));
  lado.style.setProperty('--n', String(p.nombre.length));
  if (acciones) acciones.classList.add('gamer-acciones');
  const centro = el('div', { className: 'gamer-centro' }, mia ? acciones : null);
  // Juegos más jugados, con la pantalla de su máquina como portada.
  const juegos = (p.juegos || []).filter((x) => juegoDe(x.id || ''));
  centro.append(el('p', { className: 'etiqueta', textContent: 'JUEGOS MÁS JUGADOS' }));
  if (juegos.length) {
    centro.append(el('div', { className: `gamer-juegos${juegos.length === 2 || juegos.length === 4 ? ' de-dos' : ''}` }, ...juegos.map((x) => {
      const a = el('a', { className: 'gamer-juego', href: enlaceJuego(x.id) }, portadaJuego(juegoDe(x.id), 'gamer-portada'), el('strong', { textContent: x.juego }), el('span', { textContent: `${x.partidas} ${x.partidas === 1 ? 'partida' : 'partidas'}${x.mejor && !x.enLinea ? ` · mejor ${x.mejor}` : ''}` }));
      return a;
    })));
  } else centro.append(el('p', { className: 'sub', textContent: propio ? 'Aquí verás tus favoritos.' : 'Aún no tiene partidas.' }));
  // Actividad reciente y Sobre mí.
  const actividad = el('div', { className: 'gamer-caja' }, el('p', { className: 'etiqueta', textContent: 'ACTIVIDAD RECIENTE' }));
  if ((p.actividad || []).length) {
    actividad.append(el('ul', { className: 'gamer-actividad' }, ...p.actividad.map((a) => {
      const li = el('li', {}, el('span', { className: 'gamer-ico', 'aria-hidden': 'true', textContent: '★' }), el('span', {}, el('strong', { textContent: `Logro: «${a.texto}»` }), el('small', { textContent: `${a.como} · ${fechaCorta(a.fecha)}` })));
      li.style.setProperty('--color', COLOR_DIFICULTAD[a.dificultad] || '#FF3DCB');
      return li;
    })));
  } else actividad.append(el('p', { className: 'sub', textContent: 'Todavía nada por aquí.' }));
  const sobre = el('div', { className: 'gamer-caja' }, el('p', { className: 'etiqueta', textContent: 'SOBRE MÍ' }),
    p.nino ? el('p', { className: 'sub', textContent: 'Cuenta de niño: solo se ve su juego.' }) : !p.bio ? el('p', { className: 'sub', textContent: propio ? 'Agrega tu frase en «Editar mi perfil».' : 'Sin frase todavía.' }) : null,
    (p.intereses || []).length ? el('div', { className: 'perfil-intereses' }, ...p.intereses.map((x) => el('span', { className: 'chip', textContent: (INTERESES.find(([k]) => k === x) || [x, x])[1] }))) : null,
    (p.redes || []).length ? el('div', { className: 'perfil-intereses gamer-redes' }, ...p.redes.map((u) => el('a', { className: 'chip', href: u, target: '_blank', rel: 'noopener noreferrer nofollow ugc', textContent: `${nombreRed(u)} ↗` }))) : null,
    el('p', { className: 'sub', textContent: `${p.partidas} ${p.partidas === 1 ? 'partida' : 'partidas'} · en Génesis desde ${new Date(p.desde).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}` }));
  centro.append(el('div', { className: 'gamer-dos' }, actividad, sobre));
  centro.append(el('div', { className: 'gamer-botones' },
    (p.proyectos || []).length ? el('a', { className: 'boton', href: propio ? `/jugador/?u=${p.id}#proyectos` : '#proyectos', textContent: propio ? 'Mis juegos' : 'Sus juegos' }) : el('a', { className: 'boton', href: '/#salon', textContent: 'Juegos' }),
    el('a', { className: 'boton secundario', href: '/#repeticiones', textContent: 'Repeticiones' })));
  return el('section', { className: 'tarjeta gamer' }, lado, centro);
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
    c.append(tarjetaGamer(d.perfil, { propio: true, acciones: el('div', {}, el('div', { className: 'acciones' }, el('a', { className: 'boton secundario', href: `/jugador/?u=${yo.id}`, textContent: 'Ver mi perfil público' }))) }));
    if (!d.perfil.nino) { const caja = el('div', { className: 'amigos-caja' }); c.append(caja); pintarAmigos(caja, yo.id, { propio: true }); }
    c.classList.remove('oculto');
  } catch (_) { c.classList.add('oculto'); }
}
