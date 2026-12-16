// BitQuest · la página de la cadena simulada de Genesis: minar, wallet, historial, red y monitoreo.
// El teléfono busca la prueba de trabajo con sus núcleos (Workers); la base la verifica y agrega el bloque.
import { cuenta } from './genesis.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null && h !== false) n.append(h);
  return n;
};
async function api(cuerpo, consulta = 'bq=1') {
  const r = await fetch(cuerpo ? '/api/biblioteca' : `/api/biblioteca?${consulta}`, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'No se pudo. Inténtalo de nuevo.'), j);
  return j;
}
export const bq = (x, dec = 4) => `${Number(x || 0).toLocaleString('es-MX', { maximumFractionDigits: dec })} BQ`;
const cifra = (x) => Number(x || 0).toLocaleString('es-MX');
const corto = (h) => (h ? `${h.slice(0, 10)}…${h.slice(-6)}` : '');
const fecha = (f) => (f ? new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
export function duracion(seg) {
  if (!Number.isFinite(seg)) return '—';
  if (seg < 1) return 'menos de 1 s';
  if (seg < 90) return `${Math.round(seg)} s`;
  if (seg < 5400) return `${Math.round(seg / 60)} min`;
  return `${(seg / 3600).toFixed(1)} h`;
}
const aviso = (t) => { $('bq-aviso').textContent = t || ''; };

let datos = null; let parte = 'minar';
const PARTES = [['minar', 'Minar'], ['wallet', 'Wallet'], ['historial', 'Historial'], ['red', 'Red']];

// Velocidad de este teléfono (hashes por segundo), medida al minar.
const VEL = 'genesis.bq.velocidad';
const velocidad = () => { try { return Number(localStorage.getItem(VEL)) || 0; } catch (_) { return 0; } };
const guardarVelocidad = (v) => { try { localStorage.setItem(VEL, String(Math.round(v))); } catch (_) { /* sin guardado */ } };

async function cargar() {
  try { datos = await api(); } catch (e) {
    const c = $('bq-cuerpo'); c.textContent = '';
    if (e.soloFundadores) { $('bq-pestanas').textContent = ''; c.append(tarjeta('BITQUEST', el('p', { textContent: 'BitQuest es solo para fundadores de Genesis por ahora. Más adelante se podrá minar dentro de un juego.' }), el('a', { className: 'boton', href: '/', textContent: 'Volver al salón' }))); return; }
    c.textContent = e.message; return;
  }
  pintar();
}
function pestanas() {
  const lista = datos && datos.admin ? [...PARTES, ['admin', 'Monitoreo']] : PARTES;
  const c = $('bq-pestanas'); c.textContent = ''; c.style.gridTemplateColumns = `repeat(${lista.length}, minmax(0, 1fr))`;
  for (const [v, t] of lista) {
    const b = el('button', { type: 'button', className: `chip${v === parte ? ' activo' : ''}`, textContent: t, role: 'tab' });
    b.setAttribute('aria-selected', String(v === parte));
    b.addEventListener('click', () => { if (minando) return; parte = v; location.hash = v; pintar(); });
    c.append(b);
  }
}
function pintar() {
  pestanas();
  const c = $('bq-cuerpo'); c.textContent = '';
  if (!datos || !datos.activo) { c.append(el('p', { className: 'sub', textContent: 'BitQuest aún no está encendido.' })); return; }
  if (parte === 'red') return pintarRed(c);
  if (parte === 'admin') return pintarAdmin(c);
  if (datos.nino) { c.append(tarjeta('BITQUEST', el('p', { textContent: 'Las cuentas de niño no usan BitQuest.' }))); return; }
  if (!datos.cuenta || !datos.wallet) { c.append(tarjeta('TU WALLET', el('p', { textContent: 'Entra a tu cuenta para tener tu wallet y minar BQ.' }), el('a', { className: 'boton', href: '/#perfil', textContent: 'Entrar' }))); pintarRed(c); return; }
  if (parte === 'wallet') return pintarWallet(c);
  if (parte === 'historial') return pintarHistorial(c);
  return pintarMinar(c);
}
const tarjeta = (titulo, ...hijos) => el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: titulo }), ...hijos);

// ---------- Minar ----------
let nivel = Number((() => { try { return localStorage.getItem('genesis.bq.nivel'); } catch (_) { return null; } })()) || 3;
let minando = null; let seguir = false; let reloj = null;
function pintarMinar(c) {
  const w = datos.wallet; const v = velocidad();
  c.append(el('section', { className: 'tarjeta bq-saldo' },
    el('div', {}, el('p', { className: 'etiqueta', textContent: 'TU SALDO' }), el('strong', { className: 'bq-cifra', textContent: bq(w.saldo) })),
    el('div', {}, el('p', { className: 'etiqueta', textContent: 'BLOQUES' }), el('strong', { className: 'bq-cifra', textContent: cifra(w.bloques) })),
    el('div', {}, el('p', { className: 'etiqueta', textContent: 'NÚCLEOS' }), el('strong', { className: 'bq-cifra', textContent: String(nucleos()) }))));
  if (datos.red.pausada) c.append(tarjeta('RED EN PAUSA', el('p', { textContent: 'El minado está en pausa por el equipo de Genesis. Tu saldo está a salvo.' })));
  const niveles = el('div', { className: 'bq-niveles', role: 'radiogroup', 'aria-label': 'Dificultad' });
  for (const n of datos.reglas.niveles) {
    const pago = (datos.pagos.find((p) => p.nivel === n.nivel) || {}).pago || 0;
    const b = el('button', { type: 'button', className: `bq-nivel${n.nivel === nivel ? ' activo' : ''}`, role: 'radio' },
      el('span', { className: 'bq-d', textContent: `D${n.nivel}` }),
      el('span', { className: 'bq-pago', textContent: bq(pago) }),
      el('span', { className: 'bq-ceros', textContent: `${'0'.repeat(n.ceros)}…` }),
      el('span', { className: 'bq-tiempo', textContent: v ? `≈ ${duracion(n.intentos / (v * nucleos()))}` : `${cifra(n.intentos)} intentos` }));
    b.setAttribute('aria-checked', String(n.nivel === nivel));
    b.disabled = Boolean(minando);
    b.addEventListener('click', () => { nivel = n.nivel; try { localStorage.setItem('genesis.bq.nivel', String(nivel)); } catch (_) { /* nada */ } pintar(); });
    niveles.append(b);
  }
  const zona = el('div', { className: 'bq-mina', id: 'bq-mina' });
  const boton = el('button', { type: 'button', className: 'boton bq-minar', id: 'bq-minar', textContent: minando ? 'Detener' : `Minar D${nivel}` });
  boton.disabled = datos.red.pausada;
  boton.addEventListener('click', () => (minando ? detener() : minar()));
  const auto = el('input', { type: 'checkbox', id: 'bq-seguir', checked: seguir });
  auto.addEventListener('change', () => { seguir = auto.checked; });
  c.append(tarjeta('ELIGE LA DIFICULTAD', niveles,
    el('p', { className: 'sub', textContent: 'Más ceros = más intentos y más BQ. Entre dos bloques tuyos el equipo descansa unos segundos.' }),
    boton, el('label', { className: 'bq-auto' }, auto, ' Seguir minando'), zona));
  pintarMina();
}
const nucleos = () => Math.max(1, Math.min((datos && datos.wallet && datos.wallet.nucleos) || 1, (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 1));
function pintarMina(estado = minando) {
  const z = $('bq-mina'); if (!z) return; z.textContent = '';
  if (!estado) {
    const e = datos.wallet && datos.wallet.espera;
    if (e > 0) z.append(el('p', { className: 'sub', textContent: `Tu equipo se está enfriando: ${e} s.` }));
    return;
  }
  const esperados = 16 ** estado.ceros; const parte2 = Math.min(1, estado.intentos / esperados);
  z.append(
    el('div', { className: 'bq-barra' }, el('span', { style: `width:${Math.round(parte2 * 100)}%` })),
    el('p', { className: 'bq-vivo' }, el('strong', { textContent: `${cifra(estado.intentos)} intentos` }), ` · ${cifra(Math.round(estado.vel))} por segundo`),
    el('code', { className: 'bq-hash', textContent: estado.ultimo || '…' }),
    el('p', { className: 'sub', textContent: estado.intentos > esperados ? 'Vas con mala suerte: sigue, cada intento tiene la misma probabilidad.' : `Se esperan unos ${cifra(esperados)} intentos.` }));
}
async function minar() {
  aviso('');
  let boleto;
  try { boleto = await api({ accion: 'bq-boleto', nivel }); }
  catch (e) {
    aviso(e.message);
    if (e.espera && seguir) { clearTimeout(reloj); reloj = setTimeout(minar, e.espera * 1000 + 300); }
    return;
  }
  const n = nucleos(); const workers = []; const porWorker = new Array(n).fill(0);
  minando = { boleto: boleto.boleto, ceros: boleto.ceros, intentos: 0, vel: 0, inicio: performance.now(), workers, ultimo: '' };
  pintar();
  for (let i = 0; i < n; i += 1) {
    const wk = new Worker('/comun/bq-minero.js', { type: 'module' });
    workers.push(wk);
    wk.onmessage = (ev) => {
      const m = ev.data; if (!minando || minando.boleto !== boleto.boleto) return;
      porWorker[i] = m.intentos; minando.intentos = porWorker.reduce((a, b) => a + b, 0);
      const seg = (performance.now() - minando.inicio) / 1000; minando.vel = seg > 0 ? minando.intentos / seg : 0;
      if (m.ultimo) minando.ultimo = m.ultimo;
      if (m.hallado) entregar(boleto, m);
      else pintarMina();
    };
    wk.postMessage({ semilla: boleto.semilla, direccion: boleto.direccion, ceros: boleto.ceros, inicio: i, paso: n });
  }
}
function pararWorkers() { if (minando) for (const w of minando.workers) { try { w.terminate(); } catch (_) { /* nada */ } } }
function detener() { seguir = false; clearTimeout(reloj); pararWorkers(); minando = null; pintar(); }
async function entregar(boleto, m) {
  const estado = minando; pararWorkers();
  if (estado.vel > 0 && estado.intentos > 5000) guardarVelocidad(estado.vel / nucleos());
  minando = null;
  try {
    const r = await api({ accion: 'bq-bloque', boleto: boleto.boleto, nonce: m.nonce });
    celebrar(r, m.prueba);
  } catch (e) { aviso(e.message); }
  try { datos = await api(); } catch (_) { /* sigue con lo que hay */ }
  pintar();
  if (seguir && parte === 'minar') { clearTimeout(reloj); reloj = setTimeout(minar, ((datos.wallet && datos.wallet.espera) || datos.reglas.valores.espera_segundos) * 1000 + 300); pintarMina(null); }
}
function celebrar(r, prueba) {
  const caja = el('div', { className: 'bq-bloque-nuevo', role: 'status' },
    el('p', { className: 'etiqueta', textContent: `BLOQUE #${r.altura} MINADO` }),
    el('strong', { className: 'bq-premio', textContent: `+${bq(Number(r.recompensa) + Number(r.comisiones), 8)}` }),
    Number(r.comisiones) ? el('p', { className: 'sub', textContent: `${bq(r.recompensa, 8)} de recompensa y ${bq(r.comisiones, 8)} de comisiones de ${r.txs} ${r.txs === 1 ? 'transacción' : 'transacciones'}.` }) : null,
    el('code', { className: 'bq-hash', textContent: prueba }));
  document.body.append(caja);
  setTimeout(() => caja.remove(), 3800);
  sonar();
}
let audio = null;
async function sonar() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!audio) audio = new AC(); if (audio.state === 'suspended') audio.resume();
    const { musica } = await import('./musica.js'); const M = musica(audio); if (M) M.efecto('moneda', 0);
  } catch (_) { /* sin sonido */ }
}

// ---------- Wallet ----------
function pintarWallet(c) {
  const w = datos.wallet;
  const copiar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Copiar' });
  copiar.addEventListener('click', async () => { try { await navigator.clipboard.writeText(w.direccion); copiar.textContent = 'Copiada'; } catch (_) { copiar.textContent = 'Cópiala a mano'; } });
  c.append(tarjeta('TU WALLET',
    el('p', { className: 'bq-cifra grande', textContent: bq(w.saldo, 8) }),
    w.pendiente ? el('p', { className: 'sub', textContent: `${bq(w.pendiente, 8)} esperan a que alguien mine el bloque que los confirma.` }) : null,
    el('p', { className: 'etiqueta', textContent: 'TU DIRECCIÓN' }),
    el('div', { className: 'bq-dir' }, el('code', { textContent: w.direccion }), copiar),
    el('p', { className: 'sub', textContent: `Tu cuenta de Genesis firma tus envíos: no hay claves que guardar. Hardware nivel ${w.hardware}: ${w.nucleos} ${w.nucleos === 1 ? 'núcleo' : 'núcleos'} minando a la vez.` })));
  const f = el('form', { className: 'bq-enviar' });
  const para = el('input', { name: 'para', required: true, maxLength: 40, placeholder: 'Nombre de jugador o dirección BQ…', autocomplete: 'off' });
  const monto = el('input', { name: 'monto', type: 'number', min: '0.00000001', step: 'any', required: true, placeholder: '0.0' });
  const minimo = datos.reglas.valores.comision_min;
  const comision = el('input', { name: 'comision', type: 'number', min: String(minimo), step: 'any', required: true, value: String(minimo) });
  const enviar = el('button', { type: 'submit', className: 'boton', textContent: 'Enviar' });
  f.append(el('label', {}, 'Para', para), el('label', {}, 'Monto', monto), el('label', {}, 'Comisión para quien mine', comision), enviar);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); enviar.disabled = true; aviso('Enviando…');
    try { const r = await api({ accion: 'bq-enviar', para: para.value, monto: Number(monto.value), comision: Number(comision.value) }); aviso(`Listo: ${bq(r.monto, 8)} van a ${r.para}. Llegan cuando alguien mine el siguiente bloque.`); datos = await api(); parte = 'historial'; pintar(); }
    catch (e) { aviso(e.message); enviar.disabled = false; }
  });
  c.append(tarjeta('ENVIAR BQ', f, el('p', { className: 'sub', textContent: `Mínimo ${bq(minimo)} de comisión. Se descuenta al enviar y puedes cancelar mientras siga pendiente.` })));
}

// ---------- Historial ----------
function pintarHistorial(c) {
  const lista = el('ul', { className: 'bq-lista' });
  for (const t of datos.historial) {
    const li = el('li', { className: `bq-tx ${t.tipo} ${t.estado}` },
      el('span', { className: 'bq-flecha', textContent: t.tipo === 'entrada' ? '↓' : '↑' }),
      el('span', { className: 'bq-quien' }, el('strong', { textContent: `${t.tipo === 'entrada' ? 'De' : 'Para'} ${t.con}` }), el('small', { textContent: `${t.estado === 'confirmada' ? `Bloque #${t.bloque}` : t.estado === 'pendiente' ? 'Pendiente' : 'Cancelada'} · ${fecha(t.creado)}${t.comision ? ` · comisión ${bq(t.comision, 8)}` : ''}` })),
      el('span', { className: 'bq-monto', textContent: `${t.tipo === 'entrada' ? '+' : '−'}${bq(t.monto, 8)}` }));
    if (t.tipo === 'salida' && t.estado === 'pendiente') {
      const b = el('button', { type: 'button', className: 'boton secundario', textContent: 'Cancelar' });
      b.addEventListener('click', async () => { b.disabled = true; try { await api({ accion: 'bq-cancelar', tx: t.id }); datos = await api(); pintar(); } catch (e) { aviso(e.message); b.disabled = false; } });
      li.append(b);
    }
    lista.append(li);
  }
  c.append(tarjeta('TUS TRANSACCIONES', datos.historial.length ? lista : el('p', { className: 'sub', textContent: 'Aún no envías ni recibes BQ.' })));
  c.append(tarjeta('TUS BLOQUES', datos.misBloques.length ? listaBloques(datos.misBloques) : el('p', { className: 'sub', textContent: 'Aún no minas ningún bloque. Empieza en Minar.' })));
}
function listaBloques(bloques) {
  const ul = el('ul', { className: 'bq-lista' });
  for (const b of bloques) {
    ul.append(el('li', { className: 'bq-bloque' },
      el('span', { className: 'bq-altura', textContent: `#${b.altura}` }),
      el('span', { className: 'bq-quien' }, el('strong', { textContent: `${b.minero}${b.altura ? ` · D${b.nivel}` : ''}` }), el('small', { textContent: `${corto(b.hash)} · ${b.txs} tx · ${fecha(b.creado)}` })),
      el('span', { className: 'bq-monto', textContent: b.altura ? `+${bq(b.recompensa + b.comisiones)}` : 'Génesis' })));
  }
  return ul;
}

// ---------- Red ----------
function pintarRed(c) {
  const r = datos.red; const v = datos.reglas.valores;
  const proximo = (Math.floor(r.altura / v.halving) + 1) * v.halving;
  c.append(tarjeta('LA RED',
    el('div', { className: 'bq-barra' }, el('span', { style: `width:${Math.max(0.5, (100 * r.emitido) / v.suministro_max).toFixed(2)}%` })),
    el('p', {}, el('strong', { textContent: bq(r.emitido) }), ` minados de ${cifra(v.suministro_max)} BQ que pueden existir.`),
    el('div', { className: 'bq-datos' },
      el('span', {}, el('b', { textContent: cifra(r.altura) }), ' bloques'),
      el('span', {}, el('b', { textContent: cifra(r.mempool) }), ' pendientes'),
      el('span', {}, el('b', { textContent: cifra(proximo) }), ' próximo halving')),
    r.pausada ? el('p', { className: 'sub', textContent: 'La red está en pausa.' }) : null));
  const t = el('table', { className: 'tabla' });
  t.append(el('tr', {}, el('th', { textContent: 'Dificultad' }), el('th', { textContent: 'Ceros' }), el('th', { textContent: 'Paga hoy' })));
  for (const n of datos.reglas.niveles) t.append(el('tr', {}, el('td', { textContent: `D${n.nivel}` }), el('td', { textContent: String(n.ceros) }), el('td', { textContent: bq((datos.pagos.find((p) => p.nivel === n.nivel) || {}).pago, 8) })));
  c.append(tarjeta('RECOMPENSAS', t, el('p', { className: 'sub', textContent: `Cada ${cifra(v.halving)} bloques la recompensa se divide entre 2.` })));
  c.append(tarjeta('ÚLTIMOS BLOQUES', listaBloques(datos.ultimos)));
  const reglas = el('ul', { className: 'bq-reglas' });
  for (const x of datos.reglas.lista) reglas.append(el('li', { textContent: x.descripcion }));
  c.append(tarjeta('REGLAS PERMANENTES', reglas, el('p', { className: 'sub', textContent: 'Nadie las puede cambiar, ni el equipo de Genesis.' })));
  c.append(tarjeta('CÓMO FUNCIONA',
    el('p', { textContent: 'Para minar pides un boleto con una semilla al azar. Tu teléfono prueba números (nonce) hasta que el hash SHA-256 de la semilla, tu dirección y el nonce empieza con los ceros de tu dificultad. El servidor revisa esa prueba de trabajo y agrega el bloque.' }),
    el('p', { textContent: 'Cada bloque guarda el hash del anterior. Si alguien cambiara un bloque viejo, su hash cambiaría y la cadena dejaría de cuadrar: así se nota cualquier trampa.' })));
}

// ---------- Monitoreo (fundadores) ----------
async function pintarAdmin(c) {
  c.append(el('p', { className: 'sub', textContent: 'Cargando el monitoreo…' }));
  let a; try { a = await api(null, 'bq=admin'); } catch (e) { c.textContent = e.message; return; }
  if (parte !== 'admin') return;
  c.textContent = '';
  const m = a.metricas;
  c.append(el('section', { className: 'tarjeta bq-metricas' }, ...[['Wallets', m.wallets], ['Bloques', m.bloques], ['Emitido', bq(m.emitido)], ['Pendientes', m.pendientes], ['Bloques 24 h', m.bloques24h], ['Mineros 24 h', m.mineros24h]]
    .map(([t, v]) => el('div', {}, el('small', { textContent: t }), el('strong', { textContent: typeof v === 'number' ? cifra(v) : v })))));
  const res = el('p', { className: 'sub', id: 'bq-validacion' });
  const validar = el('button', { type: 'button', className: 'boton', textContent: 'Validar la cadena' });
  validar.addEventListener('click', async () => { validar.disabled = true; res.textContent = 'Revisando cada bloque…'; try { const r = await api({ accion: 'bq-validar' }); res.textContent = r.ok ? `La cadena es válida: ${cifra(r.bloques)} bloques y ${bq(r.emitido)} emitidos.` : `Falla en el bloque #${r.en}: ${r.error}.`; } catch (e) { res.textContent = e.message; } validar.disabled = false; });
  const pausa = el('button', { type: 'button', className: 'boton secundario', textContent: a.red.pausada ? 'Reanudar el minado' : 'Pausar el minado' });
  pausa.addEventListener('click', async () => { pausa.disabled = true; try { await api({ accion: 'bq-pausa', pausar: !a.red.pausada }); datos = await api(); pintar(); } catch (e) { aviso(e.message); pausa.disabled = false; } });
  c.append(tarjeta('CONTROL', el('div', { className: 'acciones' }, validar, pausa), res, el('p', { className: 'sub', textContent: 'El equipo puede pausar y validar, pero no cambiar reglas, saldos ni bloques.' })));
  const tabla = (cabeza, filas) => { const t = el('table', { className: 'tabla bq-tabla' }); t.append(el('tr', {}, ...cabeza.map((h) => el('th', { textContent: h })))); for (const f of filas) t.append(el('tr', {}, ...f.map((x) => el('td', { textContent: String(x) })))); return el('div', { className: 'bq-desliza' }, t); };
  c.append(tarjeta('USUARIOS', tabla(['Jugador', 'Saldo', 'Bloques', 'Último', 'Dirección'], a.usuarios.map((u) => [u.nombre, bq(u.saldo), u.bloques, fecha(u.ultimo) || '—', u.direccion]))));
  c.append(tarjeta('TRANSACCIONES', tabla(['#', 'De', 'Para', 'Monto', 'Comisión', 'Estado', 'Bloque'], a.txs.map((t) => [t.id, t.de, t.para, bq(t.monto, 8), bq(t.comision, 8), t.estado, t.bloque ?? '—']))));
  c.append(tarjeta('BLOQUES', tabla(['#', 'Minero', 'D', 'Recompensa', 'Tx', 'Hash', 'Fecha'], a.bloques.map((b) => [b.altura, b.minero, b.altura ? b.nivel : '—', bq(b.recompensa, 8), b.txs, corto(b.hash), fecha(b.creado)]))));
  const NOMBRES = { wallet: 'Wallet creada', tx: 'Transacción', 'tx-cancelada': 'Transacción cancelada', bloque: 'Bloque minado', 'prueba-invalida': 'Prueba inválida', validacion: 'Validación', 'red-pausada': 'Red en pausa', 'red-reanudada': 'Red reanudada' };
  c.append(tarjeta('AUDITORÍA', tabla(['Cuándo', 'Evento', 'Quién', 'Detalle'], a.auditoria.map((x) => [fecha(x.creado), NOMBRES[x.evento] || x.evento, x.quien, Object.entries(x.detalle || {}).map(([k, v]) => `${k}: ${v}`).join(', ')]))));
}

if (typeof document !== 'undefined' && $('bq-cuerpo')) {
  const h = location.hash.slice(1); if (['minar', 'wallet', 'historial', 'red', 'admin'].includes(h)) parte = h;
  cargar();
}
