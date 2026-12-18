// Perfil gamer: la tarjeta grande del jugador (perfil público y Perfil › Cuenta).
// Avatar ilustrado, nombre, nivel, fans y siguiendo, qué está jugando, sus juegos más jugados con portada,
// actividad reciente, «Sobre mí» y accesos a sus juegos y repeticiones. Estilo neón violeta de Genesis.
import { cuenta } from './genesis.js';
import { etiquetaDe, ROLES, PERSONAJES, INTERESES, etapaDe } from './progreso.js';
import { COLOR_DIFICULTAD } from './progreso-cliente.js';
import { portadaJuego } from './arte.js';
import { avatarSVG } from './avatar.js';
import { calabazaSVG } from '../multi/querencia/calabaza-svg.js';
import { abrirEditorAvatar, abrirEditorVitrina } from './avatar-editor.js';
import { nombreRed } from './redes.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
const svg = (html, clase) => { const s = el('span', { className: clase }); s.innerHTML = html; return s; };

// Repisa de 6 lugares (objetos decorativos) a la izquierda y el lugar del arma a la derecha. Aún no hay objetos ni armas: van vacíos.
const ESPADA = '<svg viewBox="0 0 40 150" aria-hidden="true"><path d="M20 2 L25 12 L25 100 L15 100 L15 12 Z" /><path d="M4 100 H36 Q38 104 36 108 H4 Q2 104 4 100 Z" /><rect x="17" y="108" width="6" height="26" rx="2" /><circle cx="20" cy="140" r="6" /></svg>';
// Íconos chicos para editar (solo en tu propio perfil).
const BOLSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none"/></svg>';
const ESPADA_ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3l2 0 0 2-10 10-2-2L19 3Z"/><path d="M6 13l5 5M8 16l-4 4M3 19l2 2" fill="none"/></svg>';
const vitrina = (p, editable = false) => {
  const objetos = Array.isArray(p.decoracion) ? p.decoracion.slice(0, 6) : [];
  const repisa = el('div', { className: 'gamer-repisa', title: 'Repisa: aquí van tus objetos decorativos' },
    ...Array.from({ length: 6 }, (_, k) => {
      const o = objetos[k];
      if (o && o.dibujo && o.dibujo.tipo === 'calabaza') { const h = el('span', { className: 'gamer-hueco lleno con-dibujo', title: o.descripcion || o.nombre }); h.innerHTML = calabazaSVG(o.dibujo, 40); return h; }
      return el('span', { className: `gamer-hueco${o ? ' lleno' : ''}`, title: o?.descripcion || o?.nombre || 'Lugar vacío', textContent: o?.icono || '' });
    }));
  const arma = p.arma
    ? el('div', { className: 'gamer-arma lleno', title: p.arma.nombre || 'Arma' })
    : svg(ESPADA, 'gamer-arma');
  if (!p.arma) arma.title = 'Aquí irá tu arma cuando consigas una';
  const lado = (cosa, icono, etiqueta, tipo) => {
    if (!editable) return cosa;
    const b = el('button', { type: 'button', className: 'gamer-icono', 'aria-label': etiqueta, title: etiqueta });
    b.innerHTML = icono;
    b.addEventListener('click', () => abrirEditorVitrina(tipo, (v) => {
      p.decoracion = v.decoracion; p.arma = v.arma;
      const vieja = document.querySelector('.gamer-vitrina'); if (vieja) vieja.replaceWith(vitrina(p, editable));
    }));
    return el('div', { className: 'gamer-columna' }, cosa, b);
  };
  return el('div', { className: 'gamer-vitrina' },
    lado(repisa, BOLSA, 'Editar repisa', 'repisa'), svg(avatarSVG(p.avatar, p.id), 'gamer-avatar'), lado(arma, ESPADA_ICONO, 'Editar arma', 'arma'));
};
const fechaCorta = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Ciudad neón del letrero de arriba.
const CIUDAD = '<svg viewBox="0 0 320 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60 V40 H18 V26 H34 V44 H48 V18 H66 V36 H80 V30 H96 V50 H110 V22 H124 V12 H140 V40 H156 V28 H172 V46 H186 V20 H204 V34 H220 V16 H236 V42 H252 V30 H268 V48 H284 V24 H300 V38 H320 V60 Z" fill="rgba(46,230,230,.16)" stroke="rgba(46,230,230,.5)" stroke-width="1"/></svg>';

const juegoDe = (id) => [...JUEGOS, ...MULTI].find((j) => j.id === id);
const enlaceJuego = (id) => (MULTI.some((m) => m.id === id) ? `/multi/${id}/` : `/juegos/${id}/`);

// p: el perfil público (api/_lib/publico.js). acciones: botones (Seguir, Editar…) que van bajo el letrero.
export function tarjetaGamer(p, { acciones = null, propio = false } = {}) {
  const etiqueta = etiquetaDe(p.titulo, p.elite);
  const stats = el('div', { className: `gamer-stats${p.nino ? '' : ' seis'}` },
    ...[[p.nivel, 'Nivel'], [p.insignias, 'Logros'], [p.mejorRacha, p.mejorRacha === 1 ? 'Día de racha' : 'Días de racha'], ...(p.nino ? [] : [[p.fama, 'Fama'], [p.fans, p.fans === 1 ? 'Fan' : 'Fans'], [p.siguiendo, 'Siguiendo']])].map(([n, t]) => el('div', {}, el('b', { textContent: Number(n || 0).toLocaleString('es-MX') }), el('span', { textContent: t }))));
  const jugando = p.jugando && juegoDe(p.jugando.id);
  const estado = p.activoHoy ? el('p', { className: 'gamer-estado activo' }, el('span', { className: 'punto', 'aria-hidden': 'true' }), 'Activo hoy')
    : el('p', { className: 'gamer-estado' }, el('span', { className: 'punto', 'aria-hidden': 'true' }), p.visto ? `Visto el ${fechaCorta(p.visto)}` : 'Sin actividad');
  const lado = el('div', { className: 'gamer-lado' },
    etiqueta ? el('p', { className: 'gamer-titulo', textContent: etiqueta }) : null,
    el('h1', { className: 'gamer-nombre', textContent: p.nombre }),
    el('p', { className: 'gamer-rol', textContent: `${p.personaje || PERSONAJES[p.rol] || 'Ninja'} · ${ROLES[p.rol] || 'Jugador'}` }),
    p.bio ? el('p', { className: 'gamer-frase', textContent: `«${p.bio}»` }) : null,
    stats,
    vitrina(p, Boolean(propio || p.mio)),
    propio || p.mio ? (() => {
      const bt = el('button', { type: 'button', className: 'boton secundario gamer-cambiar', textContent: 'Cambiar avatar' });
      bt.addEventListener('click', () => abrirEditorAvatar(p.avatar, p.id, (nuevo) => {
        p.avatar = nuevo;
        document.querySelectorAll('.gamer-avatar').forEach((x) => { x.innerHTML = avatarSVG(nuevo, p.id); });
      }));
      return bt;
    })() : null,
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
    (p.redes || []).length ? el('div', { className: 'perfil-intereses gamer-redes' }, ...p.redes.map((u) => el('a', { className: 'chip', href: u, target: '_blank', rel: 'noopener noreferrer nofollow ugc', textContent: `${nombreRed(u)} ↗` }))) : null,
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
