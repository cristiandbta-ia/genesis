// Lo que se abre en cada lugar de la zona de guild: registro, casas, renombre, recepción, mesa de juego, cacerías y personas.
// Solo dibuja y pide cosas a «fuente»; el motor 3D está en club.js.
import { avatarSVG } from '../avatar.js';
import { textoConexion } from '../conexion.js';
import { ESCUDOS, DIBUJOS, COLORES_CLAN, emblemaSVG, normalizarEmblema } from './emblema.js';
import { creaCabina } from './cabina.js';
import { CON_REGRESO, enlaceIda, guardaIda } from './ida.js';
import { TEMAS } from './minis.js';
import { OBJETOS, RAREZA, TOPE, objeto } from './objetos.js';
import { PARTES, NIVELES, siguiente } from './renombre.js';

const el = (tag, props = {}, ...hijos) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; } for (const h of hijos.flat()) if (h != null && h !== false) n.append(h); return n; };
const p = (t, clase = 'sub') => el('p', { className: clase, textContent: t });
const emblema = (g, lado = 52) => el('span', { className: 'club-emblema', innerHTML: emblemaSVG(g.emblema, { lado }) });
const estrellas = (n) => el('span', { className: 'club-estrellas', role: 'img', 'aria-label': `Nivel ${n} de 5` }, '★'.repeat(n), el('i', { textContent: '★'.repeat(5 - n) }));
const cuantas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`;
const ENTRADA = { abierta: 'Entras directo', solicitud: 'Quien lidera te acepta', invitacion: 'Solo con invitación' };

export function creaPaneles(raiz, fuente) {
  let motor = null; let abierto = null; let antes = null; let guia = '';
  const hoja = el('section', { className: 'club-panel', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'club-panel-titulo', hidden: true });
  const arriba = el('div', { className: 'club-arriba' }); const abajo = el('div', { className: 'club-abajo' }); const accion = el('button', { type: 'button', className: 'boton club-accion', hidden: true, onclick: () => motor && motor.usa() });
  const avisos = el('div', { className: 'club-avisos', role: 'status', 'aria-live': 'polite' }); const pista = el('p', { className: 'club-pista' }); raiz.append(arriba, abajo, avisos, hoja);

  /* ---------- Avisos ---------- */
  const enEspera = []; const ocupado = () => abierto === 'decorar' || cabina.abierta();
  /** Mientras decoras o juegas, los avisos que te llevan a otra parte esperan a que termines. */
  const aparta = () => { for (const n of [...avisos.children]) if (n.pide) { n.remove(); enEspera.push(n.pide); } }; const devuelve = () => { if (!ocupado()) for (const [t, o] of enEspera.splice(0).slice(-2)) aviso(t, o); };
  function aviso(texto, { boton = '', hace = null, dura = 5200 } = {}) { if (boton && ocupado()) { enEspera.push([texto, { boton, hace, dura }]); return null; } const n = el('div', { className: 'club-aviso' }, el('span', { textContent: texto })); const quita = () => n.remove(); if (boton) n.append(el('button', { type: 'button', className: 'boton chico', textContent: boton, onclick: async () => { quita(); try { await hace(); } catch (e) { aviso(e.message); } } }), el('button', { type: 'button', className: 'club-x', 'aria-label': 'Cerrar aviso', textContent: '×', onclick: quita })); if (boton) n.pide = [texto, { boton, hace, dura }]; avisos.append(n); while (avisos.children.length > 2) avisos.firstChild.remove(); setTimeout(quita, boton ? 14000 : dura); return n; }
  /** Hace algo que puede fallar y muestra el motivo ahí mismo. */
  const hacer = (boton, f, nota) => async (ev) => { if (ev) ev.preventDefault(); boton.disabled = true; if (nota) nota.textContent = ''; try { await f(); } catch (e) { if (nota) nota.textContent = e.message; else aviso(e.message); } finally { boton.disabled = false; } };
  const boton = (texto, f, { sec = false, chico = false, nota = null } = {}) => { const b = el('button', { type: 'button', className: `boton${sec ? ' secundario' : ''}${chico ? ' chico' : ''}`, textContent: texto }); b.onclick = hacer(b, f, nota); return b; };

  /* ---------- La hoja ---------- */
  function muestra(titulo, cuerpo, { sobre = '', id = null, pie = null } = {}) {
    if (abierto === 'decorar' && id !== 'decorar') cierra(); if (hoja.hidden) antes = document.activeElement; hoja.textContent = ''; const x = el('button', { type: 'button', className: 'club-x', 'aria-label': 'Cerrar', textContent: '×', onclick: cierra });
    hoja.append(el('header', { className: 'club-cabeza' }, el('div', {}, sobre && el('span', { className: 'club-sobre', textContent: sobre }), el('h2', { id: 'club-panel-titulo', textContent: titulo, tabIndex: -1 })), x), el('div', { className: 'club-cuerpo' }, cuerpo)); if (pie) hoja.append(el('footer', { className: 'club-pie' }, pie));
    hoja.hidden = false; raiz.classList.add('con-panel'); abierto = id; if (motor) motor.conPanel(true); hoja.querySelector('h2').focus({ preventScroll: true });
  }
  function cierra() { if (hoja.hidden) return; if (abierto === 'decorar') { abierto = null; hoja.classList.remove('deco'); motor.dejaDecorar(); } hoja.hidden = true; abierto = null; raiz.classList.remove('con-panel'); if (motor) motor.conPanel(false); if (antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); devuelve(); }
  raiz.addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
  const pestanas = (lista, activa, elige) => el('div', { className: 'segmentos club-tabs', role: 'group' }, lista.map(([id, t]) => el('button', { type: 'button', className: `chip${id === activa ? ' activo' : ''}`, 'aria-pressed': String(id === activa), textContent: t, onclick: () => elige(id) })));

  /* ---------- Fichas que se repiten ---------- */
  const filaGuild = (g, extra = null) => el('button', { type: 'button', className: 'club-fila', onclick: () => guild(g) }, emblema(g, 44), el('span', { className: 'club-dato' }, el('strong', { textContent: g.nombre }), el('span', { className: 'sub', textContent: g.lema })), el('span', { className: 'club-lado' }, estrellas(g.nivel), el('span', { className: 'sub', textContent: extra || cuantas(g.total) })));
  const cara = (m, lado = 40) => el('span', { className: 'club-cara', innerHTML: avatarSVG(m.avatar, m.id), style: `width:${lado}px;height:${lado}px` });
  const filaPersona = (m, ...botones) => el('li', { className: 'club-fila' }, cara(m), el('span', { className: 'club-dato' }, el('strong', { textContent: m.yo ? `${m.nombre} (tú)` : m.nombre }), el('span', { className: `sub${m.linea.enLinea ? ' en-linea' : ''}`, textContent: textoConexion(m.linea) })), m.rol === 'lider' && el('span', { className: 'club-marca', textContent: 'Lidera' }), ...botones);
  function barraRenombre(g) { const s = siguiente(g.renombre); return el('div', { className: 'club-renombre' }, el('div', { className: 'club-reng' }, el('strong', { textContent: 'Renombre de la semana' }), el('span', { textContent: `${g.renombre} de 100` })), PARTES.map((q) => el('div', { className: 'club-parte' }, el('span', { textContent: q.nombre }), el('span', { className: 'club-barra', role: 'img', 'aria-label': `${g.partes[q.id]} de ${q.tope}` }, el('i', { style: `width:${g.partes[q.id] / q.tope * 100}%` })), el('span', { className: 'sub', textContent: `${g.partes[q.id]}/${q.tope}` }))), p(s ? `Con ${s.desde} su casa gana: ${s.casa.toLowerCase()}.` : 'Su casa ya tiene todo.')); }

  /* ---------- Registro ---------- */
  let borrador = null;
  function registro(cual = null) {
    const inv = fuente.invitaciones(); cual = cual || (inv.length && !fuente.mia() ? 'invita' : 'busca'); const caja = el('div', { className: 'club-cuerpo-int' });
    const tabs = [['busca', 'Buscar'], ['crea', 'Crear'], ['invita', `Invitaciones${inv.length ? ` (${inv.length})` : ''}`]];
    if (cual === 'busca') { const q = el('input', { type: 'search', placeholder: 'Nombre o siglas', 'aria-label': 'Buscar guild', maxLength: 24 }); const lista = el('div', { className: 'club-lista' }); const pinta = () => { const t = q.value.trim().toLowerCase(); const r = fuente.guilds().filter((g) => g && (!t || g.nombre.toLowerCase().includes(t) || g.etiqueta.toLowerCase().includes(t))); lista.replaceChildren(...(r.length ? r.map((g) => filaGuild(g)) : [p('No hay guilds con ese nombre.')])); }; q.oninput = pinta; pinta(); caja.append(el('div', { className: 'formulario' }, q), lista); }
    if (cual === 'invita') caja.append(...(inv.length ? inv.map((i) => { const g = fuente.guild(i.guild); const nota = p('', 'club-error'); return el('div', { className: 'club-tarjeta' }, el('div', { className: 'club-reng' }, emblema(g, 48), el('span', { className: 'club-dato' }, el('strong', { textContent: g.nombre }), p(`Te invita ${i.de}`))), nota, el('div', { className: 'club-botones' }, boton('Aceptar', async () => { await fuente.responderInvitacion(i.id, true); cierra(); motor.alClub(g.id); }, { nota }), boton('Rechazar', async () => { await fuente.responderInvitacion(i.id, false); registro('invita'); }, { sec: true, nota }))); }) : [p('No tienes invitaciones.')]));
    if (cual === 'crea') caja.append(crear());
    muestra('Registro de guilds', [pestanas(tabs, cual, registro), caja], { id: 'registro' });
  }
  function crear() {
    if (fuente.mia()) return p(`Ya estás en ${fuente.mia().nombre}. Sal de ella para crear otra.`); if (!fuente.lotesLibres()) return p('Este piso está lleno.');
    const b = borrador = borrador || { nombre: '', etiqueta: '', lema: '', entrada: 'solicitud', tema: TEMAS[Math.floor(Math.random() * TEMAS.length)].id, emblema: normalizarEmblema(null, String(Math.random())) }; const vista = el('div', { className: 'club-vista' }); const nota = p('', 'club-error'); nota.setAttribute('role', 'alert');
    const pinta = () => { vista.innerHTML = emblemaSVG(b.emblema, { lado: 104 }); for (const q of f.querySelectorAll('[data-pieza]')) { const [k, n] = q.dataset.pieza.split(':'); q.setAttribute('aria-pressed', String(b.emblema[k] === Number(n))); } };
    const fila = (titulo, k, lista, dibuja) => el('div', { className: 'club-piezas', role: 'group', 'aria-label': titulo }, el('span', { className: 'club-sobre', textContent: titulo }), el('div', {}, lista.map((x, n) => el('button', { type: 'button', 'data-pieza': `${k}:${n}`, 'aria-label': `${titulo} ${n + 1}`, className: 'club-pieza', ...dibuja(x, n), onclick: () => { b.emblema = { ...b.emblema, [k]: n }; pinta(); } }))));
    const svg = (d, tam) => ({ innerHTML: `<svg viewBox="0 0 100 100" width="${tam}" height="${tam}" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>` });
    const campo = (texto, k, props) => el('label', {}, texto, el('input', { value: b[k], autocomplete: 'off', ...props, oninput: (e) => { b[k] = e.target.value; } }));
    const entrada = el('select', { 'aria-label': 'Cómo se entra', onchange: (e) => { b.entrada = e.target.value; } }, Object.entries(ENTRADA).map(([v, t]) => el('option', { value: v, textContent: t, selected: v === b.entrada })));
    const tienda = el('select', { 'aria-label': 'Tu tienda', onchange: (e) => { b.tema = e.target.value; } }, TEMAS.map((t) => el('option', { value: t.id, textContent: t.nombre, selected: t.id === b.tema })));
    const enviar = el('button', { type: 'submit', className: 'boton', textContent: 'Crear mi guild' });
    const f = el('form', { className: 'formulario club-crear', noValidate: true }, vista, fila('Escudo', 'escudo', ESCUDOS, (x) => svg(x[1], 26)), fila('Dibujo', 'dibujo', DIBUJOS, (x) => svg(x[1], 26)), fila('Fondo', 'fondo', COLORES_CLAN, (c) => ({ style: `--c:${c}` })), fila('Color del dibujo', 'tinta', COLORES_CLAN, (c) => ({ style: `--c:${c}` })), campo('Nombre', 'nombre', { maxLength: 24, required: true }), campo('Siglas (de 2 a 5)', 'etiqueta', { maxLength: 5, autocapitalize: 'characters' }), campo('Lema', 'lema', { maxLength: 60 }), el('label', {}, 'Tu tienda', tienda), el('label', {}, 'Cómo se entra', entrada), nota, enviar);
    f.onsubmit = hacer(enviar, async () => { const g = await fuente.crear(b); borrador = null; cierra(); await motor.construye(g.lote); aviso(`${g.nombre} ya tiene casa.`, { boton: 'Decorar', hace: () => decorar('fachada') }); }, nota); setTimeout(pinta, 0); return f;
  }

  /* ---------- Una guild, vista desde su puerta ---------- */
  function guild(g) {
    if (!g) { muestra('Lote libre', [p('Aquí cabe una guild nueva.'), boton('Crear mi guild', () => registro('crea'))], { id: 'lote' }); return; }
    const mia = fuente.mia() === g; const nota = p('', 'club-error'); const b = []; if (!mia) b.push(boton(fuente.mia() ? 'Visitar' : g.entrada === 'abierta' ? 'Unirme' : fuente.pedidas().has(g.id) ? 'Cancelar solicitud' : 'Pedir entrar', async () => { if (fuente.mia()) { cierra(); motor.alClub(g.id); return; } const r = await fuente.entrar(g.id); if (r.dentro) { cierra(); motor.alClub(g.id); } else { aviso(r.pedida ? 'Listo. Quien lidera decide.' : 'Solicitud cancelada.'); guild(g); } }, { nota })); if (mia || !fuente.mia()) b.push(boton(mia ? 'Entrar al club' : 'Visitar', () => { cierra(); motor.alClub(g.id); }, { sec: !mia })); if (mia && !motor.dentroDe()) b.push(boton('Decorar', () => decorar('fachada'), { sec: true }));
    muestra(g.nombre, [el('div', { className: 'club-reng club-ficha' }, emblema(g, 76), el('div', { className: 'club-dato' }, estrellas(g.nivel), p(g.lema || 'Sin lema'), p(`${cuantas(g.total)} · hasta ${g.cupo}`), p(mia ? 'Es tu guild' : ENTRADA[g.entrada]))), barraRenombre(g), nota], { sobre: g.etiqueta, id: 'guild', pie: b });
  }
  function renombre() { const orden = fuente.guilds().filter(Boolean).sort((a, b) => b.renombre - a.renombre); muestra('Tablero de renombre', [p('Con más renombre, mejor casa.'), el('ol', { className: 'club-lista club-orden' }, orden.map((g) => el('li', {}, filaGuild(g, `${g.renombre} · ${cuantas(g.total)}`)))), el('h3', { textContent: 'Cómo crece una casa' }), el('ul', { className: 'club-niveles' }, NIVELES.map((n) => el('li', {}, estrellas(n.nivel), el('span', { textContent: n.casa }), el('span', { className: 'sub', textContent: `Desde ${n.desde}` })))), el('h3', { textContent: 'De qué se hace el renombre' }), el('ul', { className: 'club-niveles' }, PARTES.map((q) => el('li', {}, el('strong', { textContent: q.nombre }), el('span', { textContent: q.texto }), el('span', { className: 'sub', textContent: `Hasta ${q.tope}` }))))], { id: 'renombre' }); }
  function ascensor() { muestra('Ascensor', [p('Cada piso tiene 12 casas.'), el('ul', { className: 'club-niveles' }, el('li', {}, el('strong', { textContent: 'Piso 1' }), el('span', { textContent: `${12 - fuente.lotesLibres()} casas, ${fuente.lotesLibres()} lotes libres` }), el('span', { className: 'club-marca', textContent: 'Aquí estás' })), el('li', {}, el('strong', { textContent: 'Piso 2' }), el('span', { className: 'sub', textContent: 'Muy pronto' })))], { id: 'ascensor' }); }

  /* ---------- Dentro del club ---------- */
  const deEsta = () => fuente.guild(motor.dentroDe()); const visita = () => Boolean(motor.dentroDe()) && deEsta() !== fuente.mia();
  function puerta() { const g = deEsta(); return [p('Solo para quienes son de la guild.'), boton(fuente.mia() ? 'Ver la guild' : 'Quiero entrar', () => guild(g))]; }
  function recepcion(cual = 'gente') {
    const g = deEsta(); if (visita()) { muestra('Recepción', [el('ul', { className: 'club-lista' }, g.miembros.slice(0, 8).map((m) => filaPersona(m))), g.total > g.miembros.length && p(`Y ${g.total - g.miembros.length} más.`), ...puerta()], { sobre: g.nombre, id: 'recepcion' }); return; }
    const lider = fuente.soyLider(); const otra = () => recepcion(cual); const caja = el('div', { className: 'club-cuerpo-int' }); const nota = p('', 'club-error');
    if (cual === 'gente') {
      for (const q of lider ? g.pedidos : []) caja.append(el('div', { className: 'club-tarjeta' }, el('div', { className: 'club-reng' }, cara(q), el('span', { className: 'club-dato' }, el('strong', { textContent: q.nombre }), p(`Nivel ${q.nivel} · pide entrar`))), el('div', { className: 'club-botones' }, boton('Aceptar', async () => { await fuente.responderPedido(q.id, true); otra(); }), boton('Rechazar', async () => { await fuente.responderPedido(q.id, false); otra(); }, { sec: true }))));
      if (lider) { const q = el('input', { placeholder: 'Nombre del jugador', 'aria-label': 'Nombre del jugador', maxLength: 24 }); const b = el('button', { type: 'submit', className: 'boton', textContent: 'Invitar' }); const f = el('form', { className: 'club-invita formulario' }, q, b); f.onsubmit = hacer(b, async () => { const x = await fuente.invitar(q.value); q.value = ''; nota.textContent = ''; aviso(`Invitación enviada a ${x.nombre}.`); }, nota); caja.append(f, nota); }
      caja.append(el('ul', { className: 'club-lista' }, g.miembros.map((m) => filaPersona(m, lider && !m.yo && el('button', { type: 'button', className: 'club-x', 'aria-label': `Opciones de ${m.nombre}`, textContent: '⋯', onclick: () => opciones(m) })))), ...(g.total > g.miembros.length ? [p(`Y ${g.total - g.miembros.length} más.`)] : []), boton('Salir de la guild', () => salir(), { sec: true }));
    } else {
      const enUno = g.equipos.some((e) => e.miembros.some((m) => m.yo)); caja.append(p('Hasta 4 personas por equipo.'));
      for (const e of g.equipos) { const soy = e.miembros.some((m) => m.yo); caja.append(el('div', { className: 'club-tarjeta' }, el('div', { className: 'club-reng' }, el('strong', { textContent: e.nombre }), el('span', { className: 'sub', textContent: `${e.miembros.length} de 4` })), el('div', { className: 'club-lugares' }, [0, 1, 2, 3].map((k) => (e.miembros[k] ? el('span', { className: 'club-lugar-mesa' }, cara(e.miembros[k], 46), el('span', { textContent: e.miembros[k].yo ? 'Tú' : e.miembros[k].nombre })) : el('span', { className: 'club-lugar-mesa vacio' }, el('i'), el('span', { textContent: 'Libre' }))))), soy ? boton('Salir del equipo', async () => { await fuente.salirEquipo(); otra(); }, { sec: true }) : !enUno && e.miembros.length < 4 && boton('Entrar al equipo', async () => { await fuente.entrarEquipo(e.id); otra(); }))); }
      if (!enUno) { const q = el('input', { placeholder: 'Nombre del equipo', 'aria-label': 'Nombre del equipo', maxLength: 24 }); const b = el('button', { type: 'submit', className: 'boton', textContent: 'Formar equipo' }); const f = el('form', { className: 'club-invita formulario' }, q, b); f.onsubmit = hacer(b, async () => { await fuente.crearEquipo(q.value); otra(); }, nota); caja.append(f, nota); }
    }
    muestra('Recepción', [pestanas([['gente', `Personas (${g.total})`], ['equipos', 'Equipos']], cual, recepcion), caja], { sobre: g.nombre, id: `recepcion-${cual}` });
  }
  function opciones(m) { muestra(m.nombre, [el('div', { className: 'club-reng' }, cara(m, 72), p(textoConexion(m.linea))), boton('Pasarle el liderazgo', () => seguro(`¿Pasar el liderazgo a ${m.nombre}?`, 'Dejas de liderar la guild.', 'Pasar el liderazgo', async () => { await fuente.pasarLiderazgo(m.id); recepcion(); }), { sec: true }), boton('Sacar de la guild', () => seguro(`¿Sacar a ${m.nombre}?`, 'También sale de su equipo.', 'Sacar', async () => { await fuente.quitar(m.id); motor.saca(m.id); recepcion(); }), { sec: true })], { id: 'opciones', pie: [boton('Volver', () => recepcion(), { sec: true })] }); }
  const seguro = (titulo, texto, si, f) => muestra(titulo, [p(texto)], { id: 'seguro', pie: [boton(si, f), boton('No', () => recepcion(), { sec: true })] });
  function salir() { const g = fuente.mia(); const solo = g.miembros.length < 2; const otro = g.miembros.find((m) => !m.yo); seguro(`¿Salir de ${g.nombre}?`, solo ? 'Eres la última persona: la guild se cierra.' : fuente.soyLider() ? `${otro.nombre} quedará a cargo.` : 'Puedes volver a pedir entrar cuando quieras.', 'Salir', async () => { await fuente.salir(); cierra(); if (solo) await motor.construye(g.lote).catch(() => {}); motor.alHall({ frente: g.lote }); }); }
  function muro() { const g = deEsta(); muestra(g.nombre, [el('div', { className: 'club-reng club-ficha' }, emblema(g, 76), el('div', { className: 'club-dato' }, estrellas(g.nivel), p(g.lema || 'Sin lema'), p(cuantas(g.total)))), barraRenombre(g), el('h3', { textContent: 'Trofeos de cacería' }), p('Aún no hay trofeos.')], { sobre: 'Muro de la guild', id: 'muro' }); }
  function cacerias() { muestra('Tablero de cacerías', [el('div', { className: 'club-tarjeta' }, el('span', { className: 'club-sobre', textContent: 'Muy pronto' }), el('strong', { textContent: 'La cacería de la semana' }), p('Un jefe enorme contra ti y hasta 3 más de tu guild.')), el('ul', { className: 'club-niveles' }, el('li', {}, el('strong', { textContent: 'Tu guild gana' }), el('span', { textContent: 'Renombre y un trofeo' })))], { id: 'cacerias' }); }
  function maquina(l) { const j = fuente.miniatura(l.juego); muestra(l.nombre, [el('img', { className: 'club-mini', src: j.imagen, alt: '' }), p(l.texto)], { sobre: 'Máquina', id: 'maquina', pie: [boton('Jugar', () => jugar(l.juego, { lugar: l }))] }); }

  /* ---------- Decorar: comprar, colocar, mover y guardar ---------- */
  const precio = (n) => el('span', { className: 'cifra-moneda' }, el('i', { className: 'ico-moneda', 'aria-hidden': 'true' }), el('b', { textContent: String(n) }), el('span', { className: 'solo-lector', textContent: ' de plata' }));
  let deco = null;
  function decorar(zona) {
    cierra(); if (!motor.decorar(zona)) return; const bolsa = el('span', { className: 'club-bolsa' }); const lista = el('div', { className: 'club-estante' }); const cuenta = p(''); const pie = el('div', { className: 'club-pie-int' }); const tabs = el('div', { className: 'club-lados', role: 'tablist', 'aria-label': 'Objetos' });
    deco = { zona, ver: 'tienda', bolsa, lista, cuenta, pie, tabs, nota: '' }; muestra(zona === 'club' ? 'Decorar el club' : 'Decorar la fachada', [el('div', { className: 'club-reng club-deco-fila' }, tabs, bolsa), lista], { id: 'decorar', pie: [pie] }); hoja.classList.add('deco'); aparta(); pintaDeco(); acomodaHoja();
    // Los retratos se dibujan de uno en uno, para no trabar la entrada.
    const faltan = OBJETOS.filter((o) => o.donde === zona || o.donde === 'ambos'); const sigue = () => { const o = faltan.shift(); if (!o || abierto !== 'decorar') return; const u = motor.foto(o.id); for (const i of lista.querySelectorAll(`[data-objeto="${o.id}"] img`)) i.src = u; setTimeout(sigue, 0); }; sigue();
  }
  const acomodaHoja = () => { const lado = matchMedia('(min-width:901px)').matches; motor.tapa(lado ? 440 : 0, lado ? 0 : Math.max(0, hoja.offsetHeight - 14)); };
  function pintaDeco() {
    if (!deco) return; const { zona, ver, bolsa, lista, tabs } = deco; const cofre = fuente.cofre().filter((c) => { const o = objeto(c.id); return o.donde === zona || o.donde === 'ambos'; }); bolsa.replaceChildren(el('span', { className: 'sub', textContent: 'De prueba' }), precio(fuente.plata()));
    tabs.replaceChildren(...[['tienda', 'Tienda'], ['cofre', `Guardados${cofre.length ? ` (${cofre.length})` : ''}`]].map(([id, t]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(ver === id), className: `chip${ver === id ? ' activo' : ''}`, textContent: t, onclick: () => { deco.ver = id; pintaDeco(); } })));
    const carta = (o, extra, hace) => el('button', { type: 'button', className: 'club-objeto', 'data-objeto': o.id, onclick: hace }, el('img', { alt: '', src: motor.foto.hecha ? motor.foto.hecha(o.id) || VACIA : VACIA }), el('strong', { textContent: o.nombre }), el('span', { className: 'club-rareza', textContent: RAREZA[o.rareza][0], style: `color:${RAREZA[o.rareza][1]}` }), extra); const orden = Object.keys(RAREZA);
    const L = ver === 'tienda' ? OBJETOS.filter((o) => o.donde === zona || o.donde === 'ambos').sort((a, b) => orden.indexOf(a.rareza) - orden.indexOf(b.rareza) || a.precio - b.precio).map((o) => carta(o, precio(o.precio), () => elige(o.id))) : cofre.map((c) => carta(objeto(c.id), null, () => elige(c.id, c)));
    lista.replaceChildren(...(L.length ? L : [p('Aún no guardas nada.')])); if (ver === 'cofre') for (const i of lista.querySelectorAll('[data-objeto]')) i.querySelector('img').src = motor.foto(i.dataset.objeto); pintaPie();
  }
  const VACIA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  function elige(id, guardada = null) { deco.nota = ''; const q = motor.deco.pon(id, { nueva: true, guardada: Boolean(guardada) }); if (!q) { deco.nota = motor.deco.piezas().length >= TOPE[deco.zona] ? 'Ya no caben más objetos.' : 'No hay lugar libre para este objeto.'; pintaPie(); } }
  /** Los botones de abajo, según lo que tengas elegido. */
  function pintaPie() {
    if (!deco || abierto !== 'decorar') return; const q = motor.deco.elegida(); const { pie } = deco; if (!q) { pie.replaceChildren(p(deco.nota || 'Elige un objeto o toca uno para moverlo.', deco.nota ? 'club-error' : 'sub'), boton('Listo', () => cierra())); return; }
    const o = objeto(q.id); const giro = motor.deco.sePuedeGirar(q) && boton('Girar', () => motor.deco.girar(), { sec: true }); const nota = p(deco.nota || (q.nueva ? 'Arrástralo a su lugar.' : ''), deco.nota ? 'club-error' : 'sub');
    if (q.nueva) { const si = boton(q.guardada ? 'Colocar' : 'Comprar', async () => { try { if (!q.guardada) await fuente.comprar(q.id); else { const c = fuente.cofre(); c.splice(c.findIndex((x) => x.id === q.id), 1); } deco.nota = ''; motor.deco.fija(q); aviso(q.guardada ? `${o.nombre} en su lugar.` : `Compraste ${o.nombre}.`, { dura: 2200 }); pintaDeco(); } catch (e) { deco.nota = e.message; pintaPie(); } }); if (!q.guardada) si.append(' · ', precio(o.precio)); pie.replaceChildren(el('strong', { textContent: o.nombre }), nota, el('div', { className: 'club-botones' }, si, giro, boton('Quitar', () => { motor.deco.quita(q); deco.nota = ''; pintaPie(); }, { sec: true }))); return; }
    pie.replaceChildren(el('strong', { textContent: o.nombre }), el('div', { className: 'club-botones' }, boton('Dejar aquí', () => motor.deco.suelta()), giro, boton('Guardar', () => { fuente.cofre().push({ id: q.id }); motor.deco.quita(q); pintaDeco(); }, { sec: true })));
  }

  /* ---------- Jugar sin salir de aquí ---------- */
  let enMesa = false; let donde3d = null;
  const cabina = creaCabina(raiz, { nombre: fuente.yo.nombre, alMedir: (m) => { if (motor) motor.juega({ lugar: donde3d, ...m }); }, alCerrar: () => { motor.deja(); if (enMesa) { enMesa = false; if (fuente.mesa()) fuente.dejarMesa(); } devuelve(); } });
  function jugar(id, { lugar: l = null, sala = false } = {}) { const j = fuente.miniatura(id); cierra(); if (CON_REGRESO.includes(id)) { guardaIda({ dentro: motor.dentroDe(), maquina: l && l.id, ...motor.posicion() }, fuente.guarda ? fuente.guarda() : null); location.href = enlaceIda(j.ruta, location.pathname + location.search); return; } donde3d = l; enMesa = sala; cabina.abre({ id, nombre: j.nombre, ruta: j.ruta, tipo: sala ? 'sala' : 'maquina', duelo: j.duelo, ancho: j.ancho, volver: motor.dentroDe() ? 'Volver al club' : 'Volver al Castillo' }); aparta(); }

  /* ---------- Mesa de juego ---------- */
  function mesa() {
    if (visita()) { muestra('Mesa de juego', puerta(), { id: 'mesa' }); return; } const m = fuente.mesa();
    if (!m) { muestra('Elige un juego', [p('Quien esté aquí se sienta contigo. Quien venga de fuera entra con tu código.'), el('div', { className: 'club-juegos' }, fuente.juegos.map((j) => el('button', { type: 'button', className: 'club-juego', onclick: async () => { await fuente.abrirMesa(j.id); jugar(j.id, { sala: true }); } }, el('img', { src: fuente.miniatura(j.id).imagen, alt: '', loading: 'lazy' }), el('strong', { textContent: j.nombre }), el('span', { className: 'sub', textContent: j.max > 2 ? 'Hasta 4' : 'De 2' }))))], { sobre: 'Mesa de juego', id: 'mesa' }); return; }
    const faltan = m.max - m.sentados.length; const dentro = m.sentados.some((s) => s.yo); const nota = p('', 'club-error');
    muestra(m.juego.nombre, [el('div', { className: 'club-lugares' }, Array.from({ length: m.max }, (_, k) => (m.sentados[k] ? el('span', { className: 'club-lugar-mesa' }, cara(m.sentados[k], 56), el('span', { textContent: m.sentados[k].yo ? 'Tú' : m.sentados[k].nombre })) : el('span', { className: 'club-lugar-mesa vacio' }, el('i'), el('span', { textContent: 'Esperando' }))))), el('p', { className: 'sub', role: 'status', textContent: !faltan ? 'La mesa está completa.' : `${faltan === 1 ? 'Falta 1 persona' : `Faltan ${faltan} personas`}.` }), nota], { sobre: 'Mesa de juego', id: 'mesa', pie: dentro ? [boton('Jugar', () => jugar(m.juego.id, { sala: true })), boton('Dejar la mesa', async () => { await fuente.dejarMesa(); cierra(); }, { sec: true })] : [boton('Sentarme', async () => { await fuente.sentarme(); jugar(m.juego.id, { sala: true }); }, { nota })] });
  }

  /* ---------- Convivir ---------- */
  const lleno = () => aviso('Ya no hay lugares libres.'); const sienta = (sitio) => boton('Sentarme', () => { cierra(); if (!motor.siente(sitio)) lleno(); });
  const sodas = () => muestra('¿Qué vas a tomar?', [el('div', { className: 'club-gestos dos' }, motor.bebidas.map((b, k) => boton(b.nombre, () => { cierra(); if (!motor.pide(k)) lleno(); }, { sec: true })))], { sobre: 'Fuente de sodas', id: 'sodas', pie: [sienta('sodas')] });
  const platica = () => muestra('Mesa para platicar', [p('Siéntate y saluda.')], { id: 'platica', pie: [sienta('platica')] });
  const taller = () => muestra('Mesa de trabajo', [p('Aquí nacen los juegos nuevos.')], { id: 'taller', pie: [sienta('taller'), el('a', { className: 'boton secundario', href: '/#incubadora', textContent: 'Ver la Incubadora' })] });
  function portal(l) { const j = fuente.miniatura(l.juego); muestra(l.nombre, [j.imagen && el('img', { className: 'club-mini', src: j.imagen, alt: '' }), p(l.texto)], { sobre: 'Portal', id: 'portal', pie: [boton('Cruzar el portal', () => jugar(l.juego, { lugar: l }))] }); }

  /* ---------- Hablar: lo que escribes sale sobre tu personaje ---------- */
  const dilo = el('input', { type: 'text', maxLength: 80, placeholder: 'Di algo', 'aria-label': 'Di algo', autocomplete: 'off', enterKeyHint: 'send' }); const voz = el('form', { className: 'club-voz', hidden: true }, dilo, el('button', { type: 'submit', className: 'boton chico', textContent: 'Decir' }), el('button', { type: 'button', className: 'club-x', 'aria-label': 'Cerrar', textContent: '×', onclick: () => calla() })); raiz.append(voz);
  const calla = () => { voz.hidden = true; dilo.blur(); }; voz.onsubmit = (e) => { e.preventDefault(); const t = dilo.value.replace(/\s+/g, ' ').trim(); dilo.value = ''; if (t) motor.habla(t); else calla(); }; dilo.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); calla(); } };
  function hablar() { if (fuente.soloFrases) { gestos(); return; } cierra(); voz.hidden = false; dilo.focus({ preventScroll: true }); }

  /* ---------- Una persona ---------- */
  function persona(d, { sigue = false } = {}) { const g = fuente.mia(); const nota = p('', 'club-error'); const puedo = fuente.soyLider() && !g.miembros.some((m) => m.id === d.id); muestra(d.nombre, [el('div', { className: 'club-reng' }, cara(d, 84), el('div', { className: 'club-dato' }, p(`Nivel ${d.nivel}`), p(textoConexion(d.linea)))), d.inventada && el('div', { className: 'club-gestos dos' }, [['Chocar las manos', () => motor.choca(d.id)], ['Bailar juntos', () => motor.bailen(d.id)], [sigue ? 'Ya no me sigas' : 'Ven conmigo', () => motor.sigue(d.id, !sigue)]].map(([t, f]) => boton(t, () => { cierra(); f(); }, { sec: true }))), nota], { id: 'persona', pie: [boton('Saludar', () => { cierra(); motor.saluda(d.id); }), puedo && boton('Invitar a mi guild', async () => { await fuente.invitar(d.nombre); aviso(`Invitación enviada a ${d.nombre}.`); cierra(); }, { sec: true, nota }), !d.inventada && el('a', { className: 'boton secundario', href: `/jugador/?u=${d.id}`, textContent: 'Ver su perfil' })] }); }

  /* ---------- Gestos: sin escribir, solo gestos y frases ya hechas ---------- */
  const FRASES = ['¡Hola!', '¿Jugamos?', '¡Buena partida!', 'Voy a la mesa', 'Gracias', '¡Nos vemos!'];
  function gestos() { const g = (t, id) => boton(t, () => { cierra(); motor.gesto(id); }, { sec: true }); muestra('Gestos y frases', [el('div', { className: 'club-gestos' }, g('Saludar', 'saluda'), g('Festejar', 'festeja'), g('Bailar', 'baila')), el('div', { className: 'club-gestos' }, FRASES.map((t) => boton(t, () => { cierra(); motor.gesto('saluda', t); }, { sec: true })))], { id: 'gestos' }); }

  /* ---------- Barra de arriba y botón de acción ---------- */
  const donde = el('div', { className: 'club-donde' }); const atras = el('a', { className: 'club-atras', href: '/', 'aria-label': 'Salir a Genesis', textContent: '‹' }); arriba.append(atras, donde);
  const lista = el('button', { type: 'button', className: 'club-redondo', textContent: 'Lugares', onclick: () => lugares() }); const bg = el('button', { type: 'button', className: 'club-redondo', textContent: 'Gestos', onclick: gestos }); const bh = el('button', { type: 'button', className: 'club-redondo', textContent: 'Hablar', onclick: hablar }); const bd = el('button', { type: 'button', className: 'club-redondo', textContent: 'Decorar', hidden: true, onclick: () => decorar('club') }); abajo.append(accion, el('div', { className: 'club-par' }, bd, bh, bg, lista));
  function lugares() { const L = motor.lugares(); muestra('Lugares', [el('div', { className: 'club-lista' }, L.map((l) => { const g = l.casa !== undefined ? fuente.guilds()[l.casa] : null; return el('button', { type: 'button', className: 'club-fila', onclick: () => motor.voy(l) }, g && emblema(g, 32), el('span', { className: 'club-dato' }, el('strong', { textContent: l.casa === undefined ? l.nombre : g ? g.nombre : 'Lote libre' }), l.texto && el('span', { className: 'sub', textContent: l.texto }))); }))], { id: 'lugares' }); }

  addEventListener('resize', () => { if (abierto === 'decorar') acomodaHoja(); });
  fuente.oye((que, d) => {
    if (que === 'guild') bd.hidden = !(motor && motor.dentroDe() && fuente.mia() && fuente.mia().id === motor.dentroDe());
    if (que === 'mesa') { if (d && motor && d.lugar !== (motor.dentroDe() || 'hall')) return; if (motor) motor.sientaMesa(d); if (abierto === 'mesa') { if (d) mesa(); }  }
    if (que === 'pedido') aviso(`${d.persona.nombre} y ${d.cuantas - 1} más piden entrar.`, { boton: 'Ver', hace: () => (motor.dentroDe() === d.guild.id ? recepcion() : motor.alClub(d.guild.id).then(() => { if (motor.dentroDe() === d.guild.id) recepcion(); })) });
    if (que === 'entro') { aviso(`${d.persona.nombre} ya es de ${d.guild.nombre}.`); if (motor.dentroDe() === d.guild.id) motor.entraPersona({ ...d.persona, linea: { enLinea: true } }); if (abierto === 'recepcion-gente') recepcion(); }
    if (que === 'aceptada') aviso(`${d.nombre} te aceptó.`, { boton: 'Entrar', hace: () => motor.alClub(d.id) });
  });
  const api = {
    une(m) { motor = m; if (fuente.une) fuente.une(m); }, hablar, cierra, termina() { cierra(); cabina.cierra(); }, aviso, registro, jugar, decorar, pieza: () => pintaPie(), foco: () => cabina.foco(), mesa, abre(l) { if (l.casa !== undefined) return guild(fuente.guilds()[l.casa]); if (l.maquina) return maquina(l); if (l.portal) return portal(l); if (l.id === 'salida') return motor.alHall({ frente: deEsta() ? deEsta().lote : null }); return { registro: () => registro(), renombre, ascensor, recepcion: () => recepcion(), muro, mesa, juego: mesa, sodas, platica, taller, cacerias }[l.id](); }, persona,
    cerca(q) { accion.hidden = !q; if (!q) return; if (q.asiento || q.levanta || q.mesa) { accion.textContent = q.asiento ? 'Sentarme' : q.mesa ? 'Ver la mesa' : 'Levantarme'; return; } const g = q.casa !== undefined ? fuente.guilds()[q.casa] : null; accion.textContent = q.persona ? `Saludar a ${q.persona.nombre}` : q.casa !== undefined ? (g ? g.nombre : 'Lote libre') : q.nombre; },
    enLugar(id, g) { bd.hidden = !(g && fuente.mia() === g); donde.textContent = ''; if (g) donde.append(emblema(g, 30), el('strong', { textContent: g.nombre }), estrellas(g.nivel)); else donde.append(el('strong', { textContent: 'El Castillo' })); if (id === 'hall' && !guia) { guia = 'ya'; pista.textContent = matchMedia('(pointer: coarse)').matches ? 'Camina con el control. Toca una casa o a una persona.' : 'Camina con las flechas o WASD. También puedes tocar a dónde ir.'; raiz.append(pista); setTimeout(() => pista.remove(), 9000); } },
  };
  return api;
}
