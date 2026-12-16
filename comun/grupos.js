// Equipos (máximo 4, el equipo competitivo) y clanes (grupo grande) en Perfil › Comunidad.
// Crear, invitar por nombre, pedir entrar, aceptar o rechazar, salir y quitar. Las cuentas de niño no participan.
import { cuenta } from './genesis.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
async function api(cuerpo, ruta = '/api/progreso') {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.');
  return j;
}
const tarjeta = (titulo, ...hijos) => el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: titulo }), ...hijos);
const NOMBRE = { equipo: 'equipo', clan: 'clan' };
const titulo = (g) => `${g.nombre}${g.etiqueta ? ` [${g.etiqueta}]` : ''}`;

export async function pintarGrupos(idCaja = 'grupos') {
  const c = document.getElementById(idCaja); if (!c) return;
  if (!cuenta.actual()) { c.textContent = ''; c.append(tarjeta('EQUIPOS Y CLANES', el('p', { className: 'sub', textContent: 'Entra a tu cuenta para formar un equipo o unirte a un clan.' }))); return; }
  let d;
  try { d = await api(null, '/api/progreso?grupos=1'); } catch (err) { c.textContent = ''; c.append(tarjeta('EQUIPOS Y CLANES', el('p', { className: 'sub', textContent: err.message }))); return; }
  c.textContent = '';
  if (d.nino) { c.append(tarjeta('EQUIPOS Y CLANES', el('p', { className: 'sub', textContent: 'Las cuentas de niño no pueden unirse a equipos ni clanes por ahora.' }))); return; }
  if (!d.activo) { c.append(tarjeta('EQUIPOS Y CLANES', el('p', { className: 'sub', textContent: d.error || 'No disponible ahora.' }))); return; }
  const aviso = el('p', { className: 'sub', role: 'status' });
  const hacer = async (boton, cuerpo, ok) => {
    boton.disabled = true; aviso.textContent = 'Un momento…';
    try { await api(cuerpo); aviso.textContent = ok || ''; await pintarGrupos(idCaja); } catch (err) { aviso.textContent = err.message; boton.disabled = false; }
  };
  const boton = (texto, cuerpo, ok, secundario = false) => { const b = el('button', { type: 'button', className: `boton${secundario ? ' secundario' : ''} chico`, textContent: texto }); b.addEventListener('click', () => hacer(b, cuerpo, ok)); return b; };

  // Invitaciones para ti.
  if (d.invitaciones.length) {
    c.append(tarjeta('TE INVITARON', ...d.invitaciones.map((i) => el('div', { className: 'grupo-fila' },
      el('span', { textContent: `${i.de} te invita a su ${NOMBRE[i.grupo.tipo] || 'grupo'} ${titulo(i.grupo)}` }),
      el('span', { className: 'grupo-botones' }, boton('Aceptar', { accion: 'grupo-responder', solicitud: i.id, aceptar: true }, '¡Ya estás dentro!'), boton('Rechazar', { accion: 'grupo-responder', solicitud: i.id, aceptar: false }, '', true))))));
  }
  for (const tipo of ['equipo', 'clan']) {
    const g = d[tipo];
    const nombreTarjeta = tipo === 'equipo' ? `TU EQUIPO · MÁXIMO ${d.cupo.equipo}` : `TU CLAN · HASTA ${d.cupo.clan}`;
    if (!g) {
      const nombre = el('input', { maxLength: 24, placeholder: tipo === 'equipo' ? 'Nombre del equipo' : 'Nombre del clan', 'aria-label': `Nombre del ${tipo}` });
      const etiqueta = el('input', { maxLength: 5, placeholder: 'Siglas (opcional)', autocapitalize: 'characters', 'aria-label': 'Siglas' });
      const f = el('form', { className: 'formulario grupo-crear' }, nombre, etiqueta, el('button', { type: 'submit', className: 'boton', textContent: tipo === 'equipo' ? 'Crear equipo' : 'Crear clan' }));
      f.addEventListener('submit', (ev) => { ev.preventDefault(); hacer(f.querySelector('button'), { accion: 'grupo-crear', tipo, nombre: nombre.value, etiqueta: etiqueta.value }, tipo === 'equipo' ? 'Equipo creado. Invita a tu gente.' : 'Clan creado. Invita a tu gente.'); });
      const pedida = d.pedidas.filter((p) => p.grupo.tipo === tipo);
      c.append(tarjeta(nombreTarjeta,
        el('p', { className: 'sub', textContent: tipo === 'equipo' ? 'Aún no tienes equipo. Crea uno o pide entrar a uno abajo.' : 'Aún no tienes clan. Crea uno o pide entrar a uno abajo.' }),
        ...pedida.map((p) => el('div', { className: 'grupo-fila' }, el('span', { textContent: `Pediste entrar a ${titulo(p.grupo)}` }), boton('Cancelar', { accion: 'grupo-cancelar', solicitud: p.id }, '', true))),
        f));
      continue;
    }
    const lista = el('ul', { className: 'grupo-miembros' }, ...g.miembros.map((m) => el('li', {},
      el('a', { href: `/jugador/?u=${m.id}`, textContent: m.nombre }), m.id === g.lider ? el('span', { className: 'chip', textContent: 'Líder' }) : null,
      g.esLider && m.id !== g.lider ? boton('Quitar', { accion: 'grupo-quitar', grupo: g.id, jugador: m.id }, '', true) : null)));
    const partes = [el('p', { className: 'grupo-nombre', textContent: `${titulo(g)} · ${g.miembros.length}/${g.cupo}` }), lista];
    if (g.esLider) {
      const porAceptar = d.porAceptar.filter((p) => p.grupo === g.id);
      for (const p of porAceptar) partes.push(el('div', { className: 'grupo-fila' }, el('span', { textContent: `${p.jugador.nombre} pide entrar` }),
        el('span', { className: 'grupo-botones' }, boton('Aceptar', { accion: 'grupo-responder', solicitud: p.id, aceptar: true }, 'Aceptado.'), boton('Rechazar', { accion: 'grupo-responder', solicitud: p.id, aceptar: false }, '', true))));
      if (g.miembros.length < g.cupo) {
        const quien = el('input', { maxLength: 24, placeholder: 'Nombre del jugador', 'aria-label': 'Nombre del jugador a invitar' });
        const f = el('form', { className: 'formulario grupo-crear' }, quien, el('button', { type: 'submit', className: 'boton', textContent: 'Invitar' }));
        f.addEventListener('submit', (ev) => { ev.preventDefault(); hacer(f.querySelector('button'), { accion: 'grupo-invitar', grupo: g.id, jugador: quien.value }, 'Invitación enviada.'); });
        partes.push(f);
      } else partes.push(el('p', { className: 'sub', textContent: tipo === 'equipo' ? 'Tu equipo está completo.' : 'Tu clan está completo.' }));
    }
    partes.push(boton(tipo === 'equipo' ? 'Salir del equipo' : 'Salir del clan', { accion: 'grupo-salir', grupo: g.id }, '', true));
    c.append(tarjeta(nombreTarjeta, ...partes));
  }
  // Buscar equipos y clanes para pedir entrar.
  const texto = el('input', { maxLength: 24, placeholder: 'Busca por nombre', 'aria-label': 'Buscar equipos y clanes' });
  const resultados = el('div', {});
  const f = el('form', { className: 'formulario grupo-crear' }, texto, el('button', { type: 'submit', className: 'boton secundario', textContent: 'Buscar' }));
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); resultados.textContent = 'Buscando…';
    try {
      const r = await api(null, `/api/progreso?grupos=1&buscar=${encodeURIComponent(texto.value)}`);
      resultados.textContent = '';
      if (!r.resultados.length) { resultados.append(el('p', { className: 'sub', textContent: 'No hay equipos ni clanes con ese nombre.' })); return; }
      for (const g of r.resultados) {
        const yaTengo = Boolean(d[g.tipo]); const lleno = g.miembros >= g.cupo;
        resultados.append(el('div', { className: 'grupo-fila' }, el('span', { textContent: `${g.tipo === 'equipo' ? 'Equipo' : 'Clan'} ${titulo(g)} · ${g.miembros}/${g.cupo}` }),
          yaTengo || lleno ? el('span', { className: 'sub', textContent: lleno ? 'Lleno' : `Ya tienes ${NOMBRE[g.tipo]}` }) : boton('Pedir entrar', { accion: 'grupo-pedir', grupo: g.id }, 'Solicitud enviada. Quien lidera decide.')));
      }
    } catch (err) { resultados.textContent = err.message; }
  });
  c.append(tarjeta('BUSCAR EQUIPOS Y CLANES', f, resultados), aviso);
}
