// La cabina: jugar sin salir del Castillo ni del club. En computadora el juego se abre a un lado y el mundo 3D sigue a la vista;
// en teléfono el juego llena la pantalla. Usa la página de siempre de cada juego, así que monedas, XP y récords cuentan igual.
// En los juegos en línea la sala se abre sola: el código sale antes de empezar, para quien llega de fuera.
const el = (tag, props = {}, ...hijos) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; } for (const h of hijos.flat()) if (h != null && h !== false) n.append(h); return n; };
const TACTIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** Cabe el juego junto al mundo. Si no, el juego llena la pantalla. */
export const cabeAlLado = (w, h) => w >= 900 && w > h;
/** Ancho del juego, en pixeles, según la pantalla y si está agrandado. */
export function anchoDe(w, h, grande, ancho3d = false) { if (!cabeAlLado(w, h)) return w; const base = ancho3d ? Math.max(w * .56, 620) : Math.min(w * .5, Math.max(480, h * .62)); return Math.round(Math.min(w - 240, grande ? Math.max(base * 1.32, w * .68) : base)); }

// Lo que se acomoda dentro de la página del juego. Son del mismo sitio; no se toca su código.
const ESTILO = `
header.barra,.abajo-nav,nav.barra-abajo,#titulo,#volver,.solo-acostado{display:none!important}
body[data-juego]{background:transparent!important;min-height:0!important}
body[data-juego] main.juego{padding:8px 10px!important;min-height:100vh;justify-content:center;box-sizing:border-box}
body[data-juego]:not([data-tipo=multi]):not(.acostado) .pantalla{height:min(calc(100vh - 128px),calc((100vw - 20px)*16/9))!important}
body[data-tipo=multi] .pantalla{height:min(calc(100vh - 176px),calc((100vw - 20px)*16/9))!important}
body[data-tipo=multi] main.juego:has(#espera:not(.oculto)) .sala-codigo-grande{display:flex}
#sala label.campo,#sala #practicar,#sala a.boton,#sala .unirse{display:none!important}
#espera .etiqueta{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:15px}
#espera .codigo{font-size:46px;letter-spacing:10px;padding-left:10px}
#espera-texto{text-align:center}
main.juego #final:not(.oculto){position:sticky;bottom:6px;z-index:4;max-height:64vh;overflow-y:auto;box-shadow:0 -10px 30px rgba(15,6,34,.6)}
main.juego #final .acciones>*{flex:1 1 40%;text-align:center}
#final .genesis-volver{flex-basis:100%;order:9}
.pant.sala .bajo .btn.azul{display:none!important}
#lobby #lInicio{display:none!important}
#lobby .codigo{font-size:44px;letter-spacing:8px}
`;

export function creaCabina(raiz, { nombre = 'Jugador', alMedir = () => {}, alCerrar = () => {} } = {}) {
  let puesto = null; let marco = null; let grande = false; let enHistoria = false; let llena = false; let turno = 0; let vigila = null;
  const vibra = (p) => { const n = marco && marco.contentWindow && marco.contentWindow.navigator; try { if (TACTIL && n && n.vibrate) n.vibrate(p); } catch (_) { /* este teléfono no vibra */ } };
  const caja = el('section', { className: 'club-cabina', hidden: true, 'aria-label': 'Juego' });
  const vuelve = el('button', { type: 'button', className: 'club-vuelve', onclick: () => pideSalir() });
  const titulo = el('strong'); const codigo = el('button', { type: 'button', className: 'club-codigo', hidden: true, onclick: () => invita() });
  const agranda = el('button', { type: 'button', className: 'club-redondo club-agranda', onclick: () => { grande = !grande; mide(); foco(); } });
  const vidrio = el('div', { className: 'club-vidrio' }); const velo = el('div', { className: 'club-carga', role: 'status' }); const duda = el('div', { className: 'club-duda', hidden: true, role: 'alertdialog', 'aria-label': 'Salir de la partida' });
  caja.append(el('header', { className: 'club-cabina-arriba' }, vuelve, titulo, codigo, agranda), vidrio); vidrio.append(velo, duda); raiz.append(caja);
  const foco = () => { try { marco.focus({ preventScroll: true }); } catch (_) { /* aún no carga */ } };

  function mide() {
    if (!puesto) return; const w = raiz.clientWidth || innerWidth; const h = raiz.clientHeight || innerHeight; const lado = cabeAlLado(w, h); const a = anchoDe(w, h, grande, puesto.ancho);
    caja.classList.toggle('lado', lado); caja.style.width = lado ? `${a}px` : ''; raiz.style.setProperty('--cabina', lado ? `${a + 14}px` : '0px'); agranda.hidden = !lado; agranda.textContent = grande ? 'Reducir' : 'Agrandar'; alMedir({ lado, ancho: lado ? a + 14 : w });
  }
  addEventListener('resize', mide);
  addEventListener('popstate', () => { if (puesto && enHistoria) { enHistoria = false; cierra(); } });
  addEventListener('keydown', (e) => { if (puesto && e.key === 'Escape') { e.preventDefault(); pideSalir(); } });

  const dice = (texto, boton = null) => { velo.replaceChildren(el('i', { className: 'club-gira', hidden: Boolean(boton) }), el('span', { textContent: texto })); if (boton) velo.append(boton); velo.hidden = false; };
  const listo = () => { velo.hidden = true; foco(); };
  /** En plena partida pregunta antes; si no, sale directo. */
  function pideSalir() {
    if (!puesto) return; if (!puesto.enPartida()) { cierra(); return; }
    duda.replaceChildren(el('p', { textContent: '¿Salir de la partida?' }), el('button', { type: 'button', className: 'boton', textContent: puesto.volver, onclick: () => cierra() }), el('button', { type: 'button', className: 'boton secundario', textContent: 'Seguir jugando', onclick: () => { duda.hidden = true; foco(); } })); duda.hidden = false; duda.querySelector('button').focus();
  }
  async function invita() {
    const c = puesto && puesto.codigo; if (!c) return; const url = `${location.origin}${puesto.ruta}?sala=${c}`; const texto = `Juega ${puesto.nombre} conmigo en Genesis. Código ${c}: ${url}`;
    try { if (TACTIL && navigator.share) await navigator.share({ text: texto }); else { await navigator.clipboard.writeText(texto); codigo.classList.add('copiado'); setTimeout(() => codigo.classList.remove('copiado'), 1600); } } catch (_) { /* lo canceló */ }
  }
  const pon = (c) => { if (!puesto || puesto.codigo === c) return; puesto.codigo = c; codigo.hidden = !c; if (c) codigo.replaceChildren(el('span', { textContent: 'Código' }), el('b', { textContent: c })); codigo.setAttribute('aria-label', `Código ${c}. Copiar invitación`); };

  function cierra() {
    if (!puesto) return; const era = puesto; puesto = null; turno++; clearInterval(vigila); if (marco) { marco.remove(); marco = null; } caja.hidden = true; duda.hidden = true; codigo.hidden = true; raiz.classList.remove('jugando', 'jugando-lado'); raiz.style.setProperty('--cabina', '0px');
    if (llena && document.fullscreenElement) document.exitFullscreen().catch(() => {}); llena = false; if (enHistoria) { enHistoria = false; history.back(); } alCerrar(era);
  }

  /** ruta: la página del juego. tipo: 'maquina' o 'sala'. volver: el texto del botón de regreso. */
  function abre({ id, nombre: n, ruta, tipo = 'maquina', volver = 'Volver al Castillo', ancho = false, duelo = false }) {
    if (puesto) cierra(); const mio = ++turno; puesto = { id, nombre: n, ruta, tipo, volver, ancho, duelo, codigo: '', enPartida: () => false }; grande = false;
    vuelve.replaceChildren(el('i', { textContent: '‹', 'aria-hidden': 'true' }), el('span', { textContent: volver })); titulo.textContent = n; codigo.hidden = true; dice(tipo === 'sala' ? 'Abriendo la mesa…' : 'Encendiendo…');
    marco = el('iframe', { title: n, src: ruta, allow: 'autoplay; clipboard-write; web-share; gamepad' }); vidrio.prepend(marco); caja.hidden = false; raiz.classList.add('jugando'); mide(); raiz.classList.toggle('jugando-lado', caja.classList.contains('lado'));
    if (!enHistoria) { history.pushState({ cabina: id }, ''); enHistoria = true; }
    if (TACTIL && !caja.classList.contains('lado') && raiz.requestFullscreen && !document.fullscreenElement) raiz.requestFullscreen({ navigationUI: 'hide' }).then(() => { llena = true; }).catch(() => {});
    marco.onload = () => { if (mio === turno && puesto) prepara(mio); }; vuelve.focus({ preventScroll: true });
  }

  /** Acomoda la página recién cargada: la viste, abre la sala y cuida las salidas. */
  async function prepara(mio) {
    let d; let w; try { w = marco.contentWindow; d = marco.contentDocument; if (!d || !w.location.pathname.startsWith(puesto.ruta)) { cierra(); return; } } catch (_) { cierra(); return; } // el juego quiso irse a otra página
    const S = d.createElement('style'); S.textContent = ESTILO; d.head.append(S); d.documentElement.style.colorScheme = 'dark';
    const $ = (x) => d.getElementById(x); const ve = (x) => { const e = typeof x === 'string' ? $(x) : x; return Boolean(e && e.getClientRects().length); };
    // Respuesta al tacto: el teléfono vibra corto y el marco se enciende.
    let brillo = 0; const late = () => { clearTimeout(brillo); caja.classList.add('late'); brillo = setTimeout(() => caja.classList.remove('late'), 110); };
    d.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('button,canvas,.palanca,.acostado-palanca,.mandos')) { vibra(12); late(); } }, true); d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && puesto && !puesto.ancho) { pideSalir(); return; } if (!e.repeat) late(); }, true);
    // Los enlaces al Salón regresan aquí; los demás se abren aparte.
    const aSalon = (a) => { const u = new URL(a.href, w.location.href); return u.origin === w.location.origin && (u.pathname === '/' || u.pathname === '/index.html'); };
    d.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.hasAttribute('download') || a.protocol === 'blob:' || a.getAttribute('href').startsWith('#')) return; if (aSalon(a)) { e.preventDefault(); e.stopPropagation(); cierra(); } else if (new URL(a.href, w.location.href).pathname !== w.location.pathname) { a.target = '_blank'; a.rel = 'noopener'; } }, true);
    const texto = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
    const repasa = () => {
      if (mio !== turno || !puesto) return; for (const a of d.querySelectorAll('a[href]')) if (aSalon(a) && a.children.length < 2) { const s = a.querySelector('span') || a; if (/sal[oó]n/i.test(s.textContent)) texto(s, puesto.volver); }
      if (puesto.tipo === 'sala') { const c = ($('sala-codigo') || $('lCodigo') || d.querySelector('.sala .codigo') || {}).textContent || ''; if (/^[A-Z]{4}$/.test(c.trim()) && (!$('espera') || ve('espera'))) pon(c.trim()); }
      const fin = $('final') && d.body.dataset.juego && ve('final'); if (fin && !puesto.fin) { vibra([28, 50, 60]); duda.hidden = true; const acc = $('final').querySelector('.acciones'); if (acc && !$('al-salon') && !d.querySelector('#final .genesis-volver')) { const b = d.createElement('button'); b.type = 'button'; b.className = 'boton secundario genesis-volver'; b.textContent = puesto.volver; b.onclick = () => cierra(); acc.append(b); } }
      puesto.fin = Boolean(fin);
    };
    clearInterval(vigila); vigila = setInterval(repasa, 350); repasa();
    if (d.body.dataset.juego) puesto.enPartida = () => Boolean($('mandos') && ve('mandos') && !ve('final'));
    else { let va = false; w.addEventListener('genesis:inicio', () => { va = true; }); w.addEventListener('genesis:fin', () => { va = false; vibra([28, 50, 60]); }); const menus = $('menus'); puesto.enPartida = () => va || Boolean(menus && d.querySelector('canvas') && !menus.querySelector('.pant')); }
    if (puesto.tipo !== 'sala') { listo(); return; }
    const abrio = await (d.body.dataset.juego ? salaDeSiempre(d, $, mio) : puesto.id === 'ajedrez' ? salaAjedrez(d, $, mio) : salaDescerebrados(d, mio)).catch(() => false);
    if (mio !== turno) return; if (abrio) { repasa(); listo(); } else dice('No se pudo abrir la mesa.', el('span', { className: 'club-botones' }, el('button', { type: 'button', className: 'boton', textContent: 'Intentar otra vez', onclick: () => { dice('Abriendo la mesa…'); marco.contentWindow.location.reload(); } }), !d.body.dataset.juego && el('button', { type: 'button', className: 'boton secundario', textContent: 'Ver el juego', onclick: listo })));
  }
  /** Repite algo hasta que se cumpla, sin pasarse de tiempo. */
  async function hasta(f, mio, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (mio !== turno) return false; if (f()) return true; await espera(120); } return false; }
  const contra = (d, texto, f) => { const b = d.createElement('button'); b.type = 'button'; b.className = 'boton secundario'; b.textContent = texto; b.onclick = f; return b; };

  async function salaDeSiempre(d, $, mio) {
    const c = $('crear'); if (!await hasta(() => { if (!c.disabled) { $('nombre').value = nombre.slice(0, 16); c.click(); } return c.disabled; }, mio)) return false;
    if (!await hasta(() => !$('espera').classList.contains('oculto') || (!c.disabled && $('aviso').textContent), mio)) return false; if ($('espera').classList.contains('oculto')) return false;
    $('espera').querySelector('.etiqueta').firstChild.textContent = 'CÓDIGO PARA INVITADOS '; const s = $('salir'); s.textContent = 'Cancelar'; s.addEventListener('click', () => setTimeout(cierra, 60));
    if (puesto.duelo) $('espera').querySelector('.acciones').insertBefore(contra(d, 'Contra la máquina', () => { pon(''); $('espera').classList.add('oculto'); $('practicar').click(); }), $('invitar'));
    // Al terminar una práctica no hay sala a la cual volver: se abre otra.
    $('a-la-sala').textContent = 'Ver el código'; $('a-la-sala').addEventListener('click', () => { if (!$('sala').classList.contains('oculto')) c.click(); }); return true;
  }
  async function salaAjedrez(d, $, mio) {
    if (!await hasta(() => $('lCrear') && $('lCrear').onclick && $('mBot') && $('mBot').onclick && $('mOnline').onclick, mio, 25000)) return false; $('lNombre').value = nombre.slice(0, 16); $('mOnline').click(); $('lCrear').click();
    if (!await hasta(() => !$('lEspera').hidden || $('lAviso').textContent.startsWith('No '), mio) || $('lEspera').hidden) return false;
    const v = $('lVolver'); const suyo = v.onclick; v.textContent = 'Cancelar'; v.onclick = () => { suyo(); cierra(); }; $('lEspera').append(Object.assign(contra(d, 'Contra la máquina', () => { suyo(); $('mBot').click(); }), { className: '' })); return true;
  }
  async function salaDescerebrados(d, mio) {
    const con = (sel, re) => [...d.querySelectorAll(sel)].find((b) => re.test(b.textContent)); if (!await hasta(() => { const t = d.querySelector('.pant.carga.lista'); if (t) t.click(); return con('.portada .ficha', /EN LÍNEA/); }, mio, 40000)) return false; con('.portada .ficha', /EN LÍNEA/).click();
    if (!await hasta(() => { const n = d.querySelector('.linea input.campo:not(.cod)'); const b = con('.linea button', /Una batalla/); if (!n || !b || b.disabled) return false; n.value = nombre.slice(0, 12); n.dispatchEvent(new (marco.contentWindow.Event)('input', { bubbles: true })); b.click(); return true; }, mio)) return false;
    return hasta(() => d.querySelector('.sala .codigo'), mio);
  }
  return { abre, cierra, pideSalir, foco, abierta: () => Boolean(puesto), alLado: () => caja.classList.contains('lado') };
}
