// Equipo › Testers (solo fundadores): crear códigos de la semana de prueba y ver qué hizo cada tester en sus 7 días.
import { resumen, grupo as deGrupo, nombreDe, duracion, DIAS, BONO, MAX_CODIGOS } from './testers.js';
import { hace } from './conexion.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null && h !== false) n.append(h);
  return n;
};
const campo = (t, c) => el('label', {}, t, c);
const sub = (t) => el('p', { className: 'sub', textContent: t });
const etiqueta = (t) => el('p', { className: 'etiqueta', textContent: t });
const cuantos = (n, uno, varios) => `${n.toLocaleString('es-MX')} ${n === 1 ? uno : varios}`;
const uno = (x) => x.toLocaleString('es-MX', { maximumFractionDigits: 1 });
const fecha = (x) => new Date(x).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Lo que da un código: ícono y número.
export function bono(c) {
  const p = el('span', { className: 'tester-bono' });
  const pon = (n, clase, voz) => { if (n) p.append(el('span', { className: 'cifra-moneda' }, el('span', { className: clase, 'aria-hidden': 'true' }), el('b', { textContent: String(n) }), el('span', { className: 'solo-lector', textContent: ` ${voz}` }))); };
  pon(c.monedas, 'ico-moneda', 'de plata'); pon(c.doradas, 'ico-moneda dorada-mini', 'doradas'); if (c.xp) p.append(el('b', { textContent: `${c.xp} XP` }));
  return p;
}
// Barras horizontales con su dato al lado: nombre, barra, texto.
function barras(filas, titulo) {
  const max = Math.max(1, ...filas.map((f) => f.valor));
  const l = el('ul', { className: 'tester-barras', 'aria-label': titulo });
  for (const f of filas) { const r = el('span', { className: 'tester-relleno' }); r.style.width = `${Math.max(f.valor ? 3 : 0, (100 * f.valor) / max)}%`; l.append(el('li', {}, el('span', { className: 'tester-nombre', textContent: f.nombre }), el('span', { className: 'tester-pista', 'aria-hidden': 'true' }, r), el('span', { className: 'tester-dato', textContent: f.texto }))); }
  return l;
}
// Los 7 días en una fila: lleno si entró, vacío si no, punteado si aún no llega.
function semana(dias) {
  const f = el('ol', { className: 'tester-dias', 'aria-label': 'Sus 7 días' });
  for (const d of dias) f.append(el('li', { className: d.entro ? 'si' : d.llego ? 'no' : 'falta', title: `Día ${d.dia}: ${d.entro ? duracion(d.segundos) : d.llego ? 'no entró' : 'aún no llega'}` }, el('span', { 'aria-hidden': 'true', textContent: String(d.dia) }), el('span', { className: 'solo-lector', textContent: `Día ${d.dia}: ${d.entro ? duracion(d.segundos) : d.llego ? 'no entró' : 'aún no llega'}` })));
  return f;
}
const lineaJuego = (j) => ({ nombre: nombreDe(j.c), valor: j.segundos, texto: [duracion(j.segundos), j.partidas === null ? null : cuantos(j.partidas, 'partida', 'partidas')].filter(Boolean).join(' · ') });

function tarjetaTester(x, ahora) {
  const estado = x.salio ? 'Salió de la prueba' : x.termino ? 'Terminó su semana' : `Día ${x.dia} de ${DIAS}`;
  const mas = el('button', { type: 'button', className: 'cuenta-mas', textContent: 'Ver más', 'aria-expanded': 'false', 'aria-label': `Ver más de ${x.nombre}` });
  const d = el('div', { className: 'cuenta-detalle', hidden: true });
  mas.addEventListener('click', () => { d.hidden = !d.hidden; mas.textContent = d.hidden ? 'Ver más' : 'Ver menos'; mas.setAttribute('aria-expanded', String(!d.hidden)); });
  const donde = x.ultimo ? `${x.termino || x.sinVolver ? 'Se quedó en' : 'Lo último'}: ${nombreDe(x.ultimo.c)}, ${hace(ahora - Date.parse(x.ultimo.en))}` : 'Aún no hay actividad.';
  d.append(sub(`Código ${x.codigo}${x.grupo ? ` · ${x.grupo}` : ''} · canjeó el ${fecha(x.inicio)}`));
  d.append(etiqueta('JUEGOS'), x.juegos.length ? barras(x.juegos.map(lineaJuego), 'Tiempo en cada juego') : sub('No abrió ningún juego.'));
  if (x.sinTerminar.length) d.append(sub(`Abrió y no terminó ninguna partida: ${x.sinTerminar.map(nombreDe).join(', ')}.`));
  d.append(etiqueta('SECCIONES'), x.secciones.length ? barras(x.secciones.map((s) => ({ nombre: nombreDe(s.c), valor: s.segundos, texto: `${duracion(s.segundos)} · ${cuantos(s.veces, 'vez', 'veces')}` })), 'Tiempo en cada sección') : sub('Sin secciones.'));
  d.append(etiqueta('ERRORES QUE REPORTÓ'));
  if (!x.errores.length) d.append(sub('Ninguno.'));
  for (const e of x.errores) d.append(el('div', { className: 'obra' }, el('p', { className: 'sub', textContent: `${nombreDe(e.donde)} · ${fecha(e.creado)}${e.estado === 'revisado' ? (e.valido ? ' · válido' : ' · no válido') : ' · por revisar'}` }), el('p', { textContent: e.texto })));
  d.append(etiqueta('HYPE Y CALIFICACIONES'), sub([x.hype.length ? `Hype a ${x.hype.map(nombreDe).join(', ')}` : null, Number(x.hypeProyectos) ? `Hype a ${cuantos(Number(x.hypeProyectos), 'proyecto', 'proyectos')} de la Incubadora` : null, x.calificaciones ? cuantos(x.calificaciones, 'calificación a libros', 'calificaciones a libros') : null].filter(Boolean).join(' · ') || 'Ninguno.'));
  d.append(el('a', { className: 'boton secundario', href: `/jugador/?u=${x.usuario}`, textContent: 'Ver perfil público' }));
  return el('div', { className: `cuenta-fila tester${x.sinVolver ? ' con-alerta' : ''}` },
    el('div', { className: 'tester-cabeza' }, el('strong', { textContent: x.nombre }), x.apodo ? el('span', { className: 'sub', textContent: x.apodo }) : null, el('span', { className: 'sub tester-estado', textContent: estado }), mas),
    semana(x.dias),
    el('p', { className: 'tester-cifras', textContent: [cuantos(x.diasActivos, 'día activo', 'días activos'), duracion(x.segundos), cuantos(x.partidas, 'partida', 'partidas'), x.errores.length ? cuantos(x.errores.length, 'error', 'errores') : null].filter(Boolean).join(' · ') }),
    el('p', { className: x.sinVolver ? 'alerta-cuenta' : 'sub', textContent: x.sinVolver && x.ultimo ? `${donde}. No ha vuelto.` : `${donde.replace(/\.$/, '')}.` }), d);
}

// El reporte con lo que respondió la base. «ahora» solo cambia en las pruebas.
export function reporte(filas, ahora = Date.now()) {
  const lista = filas.map((f) => resumen(f, ahora)); const caja = el('div', { className: 'tester-reporte' });
  if (!lista.length) { caja.append(el('section', { className: 'tarjeta' }, etiqueta('REPORTE DE LA SEMANA'), sub('Nadie ha canjeado un código todavía. Aquí verás a cada tester desde su primer minuto.'))); return caja; }
  const g = deGrupo(lista);
  const cifra = (n, t) => el('div', {}, el('b', { textContent: n }), el('span', { textContent: t }));
  const t = el('section', { className: 'tarjeta' }, etiqueta('EL GRUPO'),
    el('div', { className: 'tester-resumen' }, cifra(String(g.n), g.n === 1 ? 'tester' : 'testers'), cifra(uno(g.diasActivos), 'días activos por tester'), cifra(duracion(g.segundos), 'de uso por tester'), cifra(g.partidas.toLocaleString('es-MX'), 'partidas terminadas')),
    etiqueta('CUÁNTOS VOLVIERON CADA DÍA'), barras(g.porDia.filter((d) => d.llegaron).map((d) => ({ nombre: `Día ${d.dia}`, valor: d.entraron / d.llegaron, texto: `${d.entraron} de ${d.llegaron}` })), 'Testers que entraron cada día'));
  const juegos = g.juegos.map((j) => ({ nombre: nombreDe(j.c), valor: j.testers, texto: `${cuantos(j.testers, 'tester', 'testers')} · ${duracion(j.segundos)}` }));
  t.append(etiqueta('JUEGOS QUE ABRIERON'), juegos.length ? barras(juegos, 'Testers por juego') : sub('Ninguno todavía.'));
  if (g.sinTerminar.length) t.append(sub(`Abrieron y no terminaron ninguna partida: ${g.sinTerminar.map((x) => `${nombreDe(x.c)} (${x.testers})`).join(', ')}.`));
  if (g.sinAbrir.length) t.append(sub(`Nadie abrió: ${g.sinAbrir.map(nombreDe).join(', ')}.`));
  t.append(etiqueta('SECCIONES QUE VIERON'), barras(g.secciones.slice(0, 10).map((s) => ({ nombre: nombreDe(s.c), valor: s.testers, texto: `${cuantos(s.testers, 'tester', 'testers')} · ${duracion(s.segundos)}` })), 'Testers por sección'));
  if (g.ultimos.length) t.append(etiqueta('DÓNDE SE QUEDARON'), sub(`Lo último que abrieron quienes terminaron o no han vuelto en 2 días: ${g.ultimos.map((x) => `${nombreDe(x.c)} (${x.testers})`).join(', ')}.`));
  t.append(sub(`${cuantos(g.errores, 'error reportado', 'errores reportados')} · ${g.hypes} Hype · ${cuantos(g.calificaciones, 'calificación', 'calificaciones')}`));
  const p = el('section', { className: 'tarjeta' }, etiqueta('CADA TESTER'), el('div', { className: 'lista-cuentas' }, ...lista.map((x) => tarjetaTester(x, ahora))));
  caja.append(t, p); return caja;
}

function formulario(api, listo) {
  const f = el('form', { className: 'formulario' });
  const num = (name, max, value) => el('input', { name, type: 'number', min: 0, max, value, inputMode: 'numeric' });
  const cuantosC = el('input', { name: 'cuantos', type: 'number', min: 1, max: MAX_CODIGOS, value: 10, inputMode: 'numeric' });
  f.append(campo('Nombre del grupo', el('input', { name: 'grupo', required: true, maxLength: 40, placeholder: 'Primera tanda' })), campo(`Cuántos códigos (hasta ${MAX_CODIGOS})`, cuantosC),
    campo('Para quién (opcional): un apodo por renglón', el('textarea', { name: 'apodos', rows: 3, maxLength: 2100 })),
    campo('Plata', num('monedas', 500, BONO.monedas)), campo('Monedas doradas', num('doradas', 5, BONO.doradas)), campo('XP', num('xp', 2000, BONO.xp)), campo('Se puede canjear hasta (opcional)', el('input', { name: 'vence', type: 'date' })),
    sub('Cada código es de una sola persona. Con apodos se crea uno por renglón. Solo los fundadores los ven.'));
  const aviso = el('p', { className: 'sub', role: 'status' }); const b = el('button', { className: 'boton', type: 'submit', textContent: 'Crear códigos' });
  f.append(b, aviso);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); b.disabled = true; aviso.textContent = 'Creando…'; const d = Object.fromEntries(new FormData(f));
    try { const r = await api('/api/creadores', { accion: 'tester-crear', ...d }); if (!r.codigos) throw new Error(r.error || 'No se pudo. Inténtalo de nuevo.'); listo(d.grupo.trim()); } catch (err) { aviso.textContent = err.message; }
    b.disabled = false;
  });
  return f;
}
function listaCodigos(codigos, api, recargar) {
  const libres = codigos.filter((c) => !c.usos); const caja = el('div', {});
  if (!codigos.length) return caja;
  const aviso = el('p', { className: 'sub', role: 'status' });
  const copiar = async (t, b) => { try { await navigator.clipboard.writeText(t); const a = b.textContent; b.textContent = 'Copiado'; setTimeout(() => { b.textContent = a; }, 1500); } catch (_) { aviso.textContent = 'No se pudo copiar. Mantén presionado el código para copiarlo.'; } };
  caja.append(etiqueta('CÓDIGOS'), sub(`${cuantos(codigos.length - libres.length, 'canjeado', 'canjeados')} · ${libres.length} por canjear`), aviso);
  if (libres.length > 1) { const b = el('button', { type: 'button', className: 'boton secundario', textContent: 'Copiar los que faltan' }); b.addEventListener('click', () => copiar(libres.filter((c) => c.activo).map((c) => [c.codigo, c.descripcion].filter(Boolean).join('  ')).join('\n'), b)); caja.append(b); }
  for (const c of libres) {
    const cop = el('button', { type: 'button', className: 'boton secundario', textContent: 'Copiar' }); cop.addEventListener('click', () => copiar(c.codigo, cop));
    const alt = el('button', { type: 'button', className: 'boton secundario', textContent: c.activo ? 'Pausar' : 'Activar' });
    alt.addEventListener('click', async () => { alt.disabled = true; try { await api('/api/creadores', { accion: 'codigo-activo', codigo: c.codigo, activo: !c.activo }); recargar(); } catch (err) { aviso.textContent = err.message; alt.disabled = false; } });
    caja.append(el('div', { className: 'obra' }, el('p', { className: 'tester-codigo' }, el('strong', { textContent: c.codigo }), c.descripcion ? ` · ${c.descripcion}` : '', c.activo ? '' : ' · pausado'), el('p', { className: 'sub' }, bono(c), c.vence ? ` · hasta el ${fecha(c.vence)}` : ''), el('div', { className: 'acciones' }, cop, alt)));
  }
  return caja;
}

export function panelTesters(api) {
  const caja = el('div', { className: 'tester-panel', 'aria-live': 'polite' }); let elegido = '';
  const cargar = async () => {
    caja.textContent = ''; caja.append(el('section', { className: 'tarjeta' }, sub('Cargando…')));
    let r; try { r = await api('/api/creadores', { accion: 'tester-reporte', grupo: elegido }); if (r.activo === false) throw new Error(r.error); } catch (err) { r = { error: err.message }; }
    caja.textContent = '';
    if (r.error) { caja.append(el('section', { className: 'tarjeta' }, sub(r.error))); return; }
    if (r.pendiente) { caja.append(el('section', { className: 'tarjeta' }, etiqueta('EQUIPO · TESTERS'), sub('Falta crear las tablas de la semana de prueba en la base. Hasta entonces no se crean códigos ni se registra nada.'))); return; }
    const c = el('section', { className: 'tarjeta' }, etiqueta('EQUIPO · TESTERS'));
    if (r.grupos.length) {
      const s = el('select', {}, el('option', { value: '', textContent: 'Todos' }), ...r.grupos.map((g) => el('option', { value: g, textContent: g, selected: g === elegido })));
      s.addEventListener('change', () => { elegido = s.value; cargar(); }); c.append(el('div', { className: 'filtros filtros-cuentas' }, el('label', {}, 'Grupo', s)));
    }
    c.append(el('details', { className: 'tester-crear', open: !r.codigos.length }, el('summary', { textContent: 'Crear códigos' }), formulario(api, (g) => { elegido = g; cargar(); })), listaCodigos(r.codigos, api, cargar));
    caja.append(...(r.testers.length ? [reporte(r.testers), c] : [c, reporte([])])); // sin testers, primero los códigos
  };
  cargar(); return caja;
}
