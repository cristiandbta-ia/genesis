// Perfil gamer: la tarjeta grande del jugador (perfil público y Perfil › Cuenta).
// Arriba, la ficha: nombre y cifras. En tu perfil siguen tu personaje con sus ranuras, arma y mascota y tu repisa;
// en el de otra persona, su escena (repisa, avatar y arma). Después, qué está jugando, sus juegos más jugados, actividad y «Sobre mí».
import { cuenta } from './genesis.js';
import { textoConexion } from './conexion.js';
import { etiquetaDe, ROLES, PERSONAJES, INTERESES, etapaDe } from './progreso.js';
import { COLOR_DIFICULTAD } from './progreso-cliente.js';
import { portadaJuego } from './arte.js';
import { avatarSVG } from './avatar.js';
import { dibujoObjeto } from './dibujo-objeto.js';
import { nombreRareza, NIVEL_MAX } from './armas.js';
import { armaSVG } from './armas-dibujo.js';
import { abrirEditorAvatar, abrirEditorVitrina, guardarAvatar } from './avatar-editor.js';
import { ranuras } from './ranuras.js';
import { iconoPerfil } from './iconos-perfil.js';
import { conIcono, ICONOS_REDES } from './iconos-persona.js';
import { pintarAmigos } from './amigos.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
// Instagram y YouTube de la persona. Sin palomita: Génesis no comprueba de quién es la cuenta.
const filaRedes = (redes) => el('div', { className: 'gamer-redes' }, ...redes.map((r) => conIcono(el('a', { className: 'gamer-red', href: r.url, target: '_blank', rel: 'noopener noreferrer nofollow ugc', 'aria-label': `${r.nombre}${r.usuario === r.nombre ? '' : `: ${r.usuario}`}. Se abre en otra pestaña` }), ICONOS_REDES[r.red], r.usuario)));
const svg = (html, clase) => { const s = el('span', { className: clase }); s.innerHTML = html; return s; };

// La escena de otra persona: repisa de 6 lugares a la izquierda, avatar al centro y el arma a la derecha, sin caja de fondo.
// En tu perfil el avatar comparte la escena con sus ranuras; el arma y la mascota tienen su ficha, y la repisa, su renglón.
// Los objetos y las armas se ganan en los juegos. El hueco del arma es vertical, con la punta hacia arriba.
const ESPADA = '<svg viewBox="0 0 54 168" aria-hidden="true"><path d="M27 3 L36 20 V114 H18 V20 Z"/><path d="M3 114 Q27 106 51 114 L48 124 Q27 118 6 124 Z"/><path d="M23 123 H31 V149 H23 Z"/><circle cx="27" cy="157" r="8"/></svg>';
// Destellos en píxeles alrededor del avatar: cruz grande dorada o jade y punto chico.
const cruz = (x, y, c) => `<path d="M${x + 2} ${y}h2v2h2v2h-2v2h-2v-2h-2v-2h2z" fill="var(${c})"/>`;
const punto = (x, y, c) => `<path d="M${x} ${y}h2v2h-2z" fill="var(${c})"/>`;
const DESTELLOS = `<svg viewBox="0 0 120 140" shape-rendering="crispEdges" aria-hidden="true">${cruz(18, 22, '--p-3')}${cruz(96, 18, '--p-2')}${cruz(100, 78, '--p-3')}${cruz(16, 84, '--p-2')}${punto(32, 10, '--p-2')}${punto(90, 8, '--p-3')}${punto(16, 56, '--p-3')}${punto(104, 48, '--p-2')}</svg>`;
const VARITA = '<svg class="relleno" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><path d="M6 1h2v3h2v2h3v2h-3v2H8v3H6v-3H4V8H1V6h3V4h2z"/></svg>';
const PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7-4.5z" fill="currentColor"/></svg>';
const BOLSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
const ESPADA_ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3l2 0 0 2-10 10-2-2L19 3Z"/><path d="M6 13l5 5M8 16l-4 4M3 19l2 2"/></svg>';
const HUELLA = '<svg viewBox="0 0 54 54" aria-hidden="true"><path d="M27 26C35 26 41 34 39 41C37 47 31 43 27 43C23 43 17 47 15 41C13 34 19 26 27 26Z"/><ellipse cx="12" cy="25" rx="4.500" ry="6"/><ellipse cx="42" cy="25" rx="4.500" ry="6"/><ellipse cx="21" cy="14" rx="4.500" ry="6.500"/><ellipse cx="33" cy="14" rx="4.500" ry="6.500"/></svg>';
// Los íconos de las colecciones, con la misma línea gruesa de los objetos.
const L = '#170A2C'; const R = 'stroke-linejoin="round" stroke-linecap="round"'; const G = `stroke="${L}" stroke-width="3" ${R}`;
const est5 = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180; const k = i % 2 ? r * 0.52 : r; d += `${i ? 'L' : 'M'}${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`; } return `${d}Z`; };
const COLECCIONES = [
  ['Maquinitas', `<path d="M15 6H39L41 20 38 28V48H16V28L13 20Z" fill="#7A55B5" ${G}/><path d="M15 6H39L40 13H14Z" fill="#FF8463" ${G}/><path d="M18 16H36V26H18Z" fill="#62E4E2" ${G}/><path d="M13 30H41L38 35H16Z" fill="#B694F0" ${G}/><circle cx="21" cy="32" r="1.800" fill="#FF6B7F"/><circle cx="33" cy="32" r="1.800" fill="#FFD84A"/><path d="M23 40H31V45H23Z" fill="#2A1A4A" stroke="${L}" stroke-width="2"/>`],
  ['Tesoros Salto', `<circle cx="27" cy="27" r="18" fill="#FFD84A" ${G}/><circle cx="27" cy="27" r="11" fill="#FFE98F" stroke="#C98A12" stroke-width="2.500"/><path d="${est5(27, 27, 7.5)}" fill="#C98A12"/>`],
  ['Logros', `<path d="M18 30 12 50 20 46 25 52 29 34ZM36 30 42 50 34 46 29 52 25 34Z" fill="#5FA8DC" ${G}/><circle cx="27" cy="21" r="15" fill="#F2B544" ${G}/><circle cx="27" cy="21" r="10" fill="#5B3A8C" stroke="${L}" stroke-width="2"/><path d="${est5(27, 21, 8)}" fill="#FFE28A"/>`],
  ['Mascotas', `<path d="M27 25C36 25 43 34 41 42C39 49 32 45 27 45C22 45 15 49 13 42C11 34 18 25 27 25Z" fill="#FFA45C" ${G}/><ellipse cx="11" cy="25" rx="5" ry="6.500" fill="#63D4AA" ${G}/><ellipse cx="43" cy="25" rx="5" ry="6.500" fill="#63D4AA" ${G}/><ellipse cx="20.500" cy="13" rx="5" ry="7" fill="#63D4AA" ${G}/><ellipse cx="33.500" cy="13" rx="5" ry="7" fill="#63D4AA" ${G}/>`],
  ['Objetos especiales', `<path d="M27 15C44 8 52 22 48 34C45 46 35 48 27 46C19 48 9 46 6 34C2 22 10 8 27 15Z" fill="#FF8A1F" ${G}/><path d="M18 14C12 22 13 38 20 46M36 14C42 22 41 38 34 46" fill="none" stroke="#C4570C" stroke-width="2.500" ${R}/><path d="M27 15C26 9 28 5 33 4" fill="none" stroke="${L}" stroke-width="7" ${R}/><path d="M27 15C26 9 28 5 33 4" fill="none" stroke="#4FA85A" stroke-width="3.500" ${R}/><path d="M15 25 23 28 16 31ZM39 25 31 28 38 31Z" fill="${L}"/><path d="M15 36Q27 45 39 36L34 38 31 36 27 39 23 36 20 38Z" fill="${L}"/>`],
].map(([n, d]) => [n, `<svg viewBox="0 0 54 54" aria-hidden="true">${d}</svg>`]);
// prueba: las piezas que estabas probando en las ranuras y aún no guardas.
const vitrina = (p, editable = false, prueba = null) => {
  const objetos = Array.isArray(p.decoracion) ? p.decoracion.slice(0, 6) : [];
  const repisa = el('div', { className: 'gamer-repisa' },
    ...Array.from({ length: 6 }, (_, k) => {
      const o = objetos[k];
      if (o && o.dibujo) { const h = el('span', { className: 'gamer-hueco lleno con-dibujo', title: o.descripcion || o.nombre }); h.innerHTML = dibujoObjeto(o.dibujo, 48); return h; }
      return el('span', { className: `gamer-hueco${o ? ' lleno' : ''}`, title: o?.descripcion || o?.nombre || 'Lugar vacío', textContent: o?.icono || '' });
    }));
  const arma = el('div', { className: `gamer-arma ${p.arma ? 'lleno' : 'vacia'}`, title: p.arma ? p.arma.descripcion || p.arma.nombre || 'Arma' : 'Aquí irá tu arma cuando consigas una' });
  const plana = p.arma && armaSVG(p.arma.id, p.arma.nivel); // un arma más nueva que esta página no tiene dibujo aquí: sale su ícono
  if (p.arma && !plana) arma.append(el('span', { className: 'icono', textContent: p.arma.icono || '⚔️' })); else arma.innerHTML = plana || ESPADA;
  const datosArma = p.arma ? [nombreRareza(p.arma.rareza), p.arma.nivel ? `Nivel ${p.arma.nivel} de ${NIVEL_MAX}` : ''].filter(Boolean) : [];
  const figura = svg(avatarSVG(p.avatar, p.id), 'gamer-avatar');
  if (!editable) {
    const lugar = p.arma ? el('div', { className: 'gamer-arma-suya' }, arma, el('strong', { textContent: p.arma.nombre }), ...datosArma.map((t, i) => el('span', { textContent: i ? t.replace(/ de \d$/, '') : t }))) : arma;
    const caja = el('div', { className: 'gamer-vitrina' }, el('div', { className: 'gamer-cuarto' }, repisa, svg(DESTELLOS, 'gamer-destellos'), figura, lugar));
    poner3D(caja, p, false); return caja;
  }
  // En tu perfil, cada cosa tiene su botón para cambiarla.
  const boton = (icono, texto, alTocar, clase = '') => {
    const b = el('button', { type: 'button', className: `boton secundario ${clase}` });
    b.innerHTML = icono; b.append(el('span', { textContent: texto })); b.addEventListener('click', alTocar); return b;
  };
  const editar = (tipo) => () => abrirEditorVitrina(tipo, (v, deprueba) => {
    p.decoracion = v.decoracion; p.arma = v.arma;
    const vieja = document.querySelector('.gamer-vitrina'); if (vieja) { const nueva = vitrina(p, editable, pies.contains(guardar) ? puesto.cfg : null); vieja.replaceWith(nueva); if (deprueba) nueva.querySelector('.gamer-equipo').after(el('p', { className: 'sub gamer-aviso', role: 'status', textContent: 'Vista previa: la ves aquí, pero no se guarda en tu cuenta.' })); }
  });
  const planos = (cfg) => document.querySelectorAll('.gamer-avatar').forEach((x) => { x.innerHTML = avatarSVG(cfg, p.id); });
  // Probar una pieza en las ranuras: el botón de abajo se vuelve «Guardar» o «Dejar como estaba».
  const aviso = el('p', { className: 'sub gamer-aviso', role: 'status' });
  const cambiar = boton(VARITA, 'Cambiar avatar', () => abrirEditorAvatar(puesto.cfg, p.id, listo, viva), 'ancho');
  const guardar = el('button', { type: 'button', className: 'boton', textContent: 'Guardar' });
  const dejar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Dejar como estaba' });
  const pies = el('div', { className: 'gamer-pies' }, cambiar);
  const probando = (si) => { const f = document.activeElement; const mudo = f === guardar || f === dejar; pies.replaceChildren(...(si ? [guardar, dejar] : [cambiar])); guardar.disabled = false; if (mudo && !si) cambiar.focus({ preventScroll: true }); };
  const listo = (nuevo) => { p.avatar = nuevo; puesto.pon(nuevo); planos(nuevo); aviso.textContent = ''; probando(false); };
  const puesto = ranuras(p.avatar, p.id, (cfg) => { planos(cfg); if (viva) viva.viste(cfg, p.id); aviso.textContent = ''; probando(true); });
  if (prueba) { puesto.pon(prueba); figura.innerHTML = avatarSVG(prueba, p.id); probando(true); }
  dejar.addEventListener('click', () => { listo(p.avatar); if (viva) viva.viste(p.avatar, p.id); });
  guardar.addEventListener('click', async () => {
    guardar.disabled = true; aviso.textContent = 'Guardando…';
    try { listo(await guardarAvatar(puesto.cfg)); aviso.textContent = 'Listo, ya es tu avatar.'; } catch (err) { aviso.textContent = err.message; guardar.disabled = false; }
  });
  // Arma: la que llevas o, si no tienes, cómo ganar la siguiente. Mascota: con 3D, comun/perfil3d/escena.js pone ahí el alebrije prestado.
  const sigue = p.armaSiguiente, sinArma = p.armas ? 'Elige una en «Mis armas»' : sigue ? `${sigue.nombre}: ${sigue.como} Llevas ${sigue.llevas}.` : 'Todavía no tienes';
  arma.classList.add('equipo-ico');
  const parte = (id, titulo, ico, nombre, nota, lleno, ...mas) => { const c = el('div', { className: 'equipo-parte' }, el('h3', { textContent: titulo }), el('div', { className: `equipo-base${lleno ? ' lleno' : ''}` }, ico, el('div', {}, el('strong', { textContent: nombre }), el('span', { className: 'sub', textContent: nota }))), ...mas); c.dataset.parte = id; return c; };
  const equipo = el('div', { className: 'gamer-equipo marco-g' }, el('div', { className: 'equipo-dos' },
    parte('arma', 'ARMA EQUIPADA', arma, p.arma ? p.arma.nombre || 'Tu arma' : 'Sin arma', datosArma.length ? datosArma.join(' · ') : p.arma ? p.arma.descripcion || '' : sinArma, Boolean(p.arma), boton(ESPADA_ICONO, 'Mis armas', editar('arma'), 'chico')),
    parte('mascota', 'MASCOTA ACTIVA', svg(HUELLA, 'equipo-ico vacia'), ALEBRIJE_PRESTADO ? 'Alebrije' : 'Sin mascota', ALEBRIJE_PRESTADO ? 'Prestado por ahora' : 'Muy pronto', false)));
  repisa.classList.add('fila');
  const caja = el('div', { className: 'gamer-vitrina' },
    seccion('PERSONAJE'), el('div', { className: 'gamer-cuarto propio' }, puesto.caja, figura), pies, aviso,
    seccion('ARMA Y MASCOTA'), equipo,
    el('div', { className: 'gamer-titular' }, seccion('TU REPISA'), boton(BOLSA, 'Editar repisa', editar('repisa'), 'chico')), repisa);
  poner3D(caja, p, true, () => puesto.cfg);
  return caja;
};
const seccion = (texto) => el('h2', { className: 'etiqueta gamer-seccion', textContent: texto });

// Colecciones del Multiverso: todavía no existen; solo se anuncia qué habrá, sin cifras.
const colecciones = () => el('div', { className: 'gamer-colecciones' },
  el('div', { className: 'gamer-titular' }, seccion('COLECCIONES DEL MULTIVERSO'), el('span', { className: 'gamer-pronto', textContent: 'Muy pronto' })),
  el('ul', { className: 'gamer-cole' }, ...COLECCIONES.map(([nombre, dibujo]) => el('li', {}, svg(dibujo, 'cole-ico'), el('span', { textContent: nombre })))));
const fechaCorta = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Por un tiempo, todos llevan un alebrije prestado. No es de su propiedad: no se guarda en ninguna cuenta. Para quitarlo a todos, false.
const ALEBRIJE_PRESTADO = true;
// Tu avatar en 3D (comun/perfil3d): llega después, encima del dibujo plano. Sin WebGL 2 o con ahorro de datos se queda el dibujo.
let viva = null;
function poner3D(caja, p, mia, puesto = () => p.avatar) {
  if (typeof WebGL2RenderingContext === 'undefined' || typeof IntersectionObserver === 'undefined' || navigator.connection?.saveData) return;
  const ojo = new IntersectionObserver((v) => {
    if (!v.some((x) => x.isIntersecting)) return;
    ojo.disconnect();
    import('./perfil3d/escena.js').then(async (m) => { const antes = puesto(); const x = await m.montar(caja, { avatar: antes, id: p.id, propio: mia, arma: p.arma, mascota: ALEBRIJE_PRESTADO }); viva = x; if (x && puesto() !== antes) x.viste(puesto(), p.id); }).catch(() => {});
  });
  ojo.observe(caja);
}

const juegoDe = (id) => [...JUEGOS, ...MULTI].find((j) => j.id === id);
const enlaceJuego = (id) => (MULTI.some((m) => m.id === id) ? `/multi/${id}/` : `/juegos/${id}/`);

// p: el perfil público (api/_lib/publico.js). acciones: botones (Seguir, Editar…): bajo la escena en el perfil de otra persona, bajo el letrero en el tuyo.
export function tarjetaGamer(p, { acciones = null, propio = false } = {}) {
  const etiqueta = etiquetaDe(p.titulo, p.elite); const mia = Boolean(propio || p.mio);
  const stats = el('div', { className: 'gamer-stats' },
    ...[[p.nivel, 'Nivel'], [p.insignias, 'Logros'], [p.mejorRacha, 'Racha'], ...(p.nino ? [] : [[p.fama, 'Fama'], [p.fans, p.fans === 1 ? 'Seguidor' : 'Seguidores', 'fans'], [p.siguiendo, 'Seguidos', 'siguiendo']])].map(([n, t, lista]) => el(lista ? 'button' : 'div', lista ? { type: 'button', 'data-lista': lista } : t === 'Racha' ? { title: 'Mejor racha de días seguidos' } : {}, el('b', { textContent: Number(n || 0).toLocaleString('es-MX') }), el('span', { textContent: t })))); // Seguidores y Seguidos abren su lista (comun/amigos.js)
  const jugando = p.jugando && juegoDe(p.jugando.id);
  // «En línea» o hace cuánto, junto al nombre. En tu perfil siempre estás en línea.
  const linea = mia && !p.nino ? { enLinea: true } : p.linea; const enLinea = Boolean(linea && linea.enLinea);
  const conexion = textoConexion(linea);
  const estado = conexion ? el('p', { className: `gamer-estado${enLinea ? ' activo' : ''}` }, el('span', { className: 'punto', 'aria-hidden': 'true' }), el('span', { textContent: conexion })) : null;
  const nombre = el('h1', { className: 'gamer-nombre', textContent: p.nombre }); // un nombre largo se achica para caber en un renglón (--n)
  const larga = p.bio && p.bio.length > 34; // una frase larga pasa a su propio renglón, debajo de las cifras
  const frase = p.bio ? el('p', { className: `gamer-frase${larga ? ' larga' : ''}`, textContent: `«${p.bio}»` }) : null;
  const ficha = el('div', { className: 'gamer-ficha marco-g' },
    el('div', { className: 'gamer-quien' },
      etiqueta ? el('p', { className: 'gamer-titulo', textContent: etiqueta }) : null,
      nombre,
      el('p', { className: 'gamer-rol', textContent: `${p.personaje || PERSONAJES[p.rol] || 'Ninja'} · ${ROLES[p.rol] || 'Jugador'}` }),
      estado,
      larga ? null : frase),
    stats, larga ? frase : null);
  const lado = el('div', { className: 'gamer-lado' },
    el('div', { className: 'gamer-escena' }, vitrina(p, mia)),
    mia ? null : acciones, // en el perfil de otra persona, «Seguir» queda a la vista
    el('div', { className: 'gamer-ahora' },
      el('div', { className: 'gamer-ahora-datos' },
        el('p', { className: 'etiqueta', textContent: jugando && enLinea && p.jugando.ahora ? 'JUGANDO AHORA' : 'ÚLTIMO JUEGO' }),
        jugando ? el('strong', { textContent: jugando.nombre }) : el('span', { className: 'sub', textContent: 'Aún no juega' })),
      jugando ? el('a', { className: 'gamer-ahora-ir', href: enlaceJuego(jugando.id), 'aria-label': `Jugar ${jugando.nombre}` }, portadaJuego(jugando, 'gamer-portada'), svg(PLAY, 'gamer-ahora-play')) : null),
    mia ? colecciones() : null,
    el('div', { className: 'gamer-letrero' }, svg(iconoPerfil('arcade'), 'gamer-letrero-ico'),
      el('div', {},
        el('p', { className: 'gamer-letrero-titulo', textContent: `EL SALÓN DE ${p.nombre.toUpperCase()}` }),
        el('p', { className: 'gamer-letrero-sub', textContent: `Etapa: ${etapaDe(p.nivel)}` })),
      svg(iconoPerfil('coleccionables'), 'gamer-letrero-ico')));
  ficha.style.setProperty('--n', String(p.nombre.length)); lado.style.setProperty('--n', String(p.nombre.length));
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
    el('p', { className: 'sub', textContent: `${p.partidas} ${p.partidas === 1 ? 'partida' : 'partidas'} · en Génesis desde ${new Date(p.desde).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}` }));
  centro.append(el('div', { className: 'gamer-dos' }, actividad, sobre));
  centro.append(el('div', { className: 'gamer-botones' },
    (p.proyectos || []).length ? el('a', { className: 'boton', href: propio ? `/jugador/?u=${p.id}#proyectos` : '#proyectos', textContent: propio ? 'Mis juegos' : 'Sus juegos' }) : el('a', { className: 'boton', href: '/#salon', textContent: 'Juegos' }),
    el('a', { className: 'boton secundario', href: '/#repeticiones', textContent: 'Repeticiones' })));
  return el('section', { className: `gamer${mia ? ' propio' : ''}` }, ficha, (p.redes || []).length ? filaRedes(p.redes) : null, lado, centro);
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
