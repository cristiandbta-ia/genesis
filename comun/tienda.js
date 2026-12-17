// Tienda de Genesis: vitrina de productos y una ficha por producto con lo que contiene.
//   Pase de batalla común: 1 moneda dorada · Moneda dorada: 20 de plata · Protector de racha: 5 de plata.
//   Los precios se ven como el ícono de la moneda y el número (sin la palabra «de plata»).
// Al tocar un producto se abre su ficha (con su arte, lo que trae y el botón de compra). Atrás vuelve a la vitrina.
import { cuenta, monedasDeCuenta } from './genesis.js';
import { refrescarBarra } from './barra.js';
import { avisarProgreso } from './avisos.js';
import { PROTECTOR, PASES, PASE_PREMIO, RAREZAS_PASE } from './progreso.js';
import { tarjetaComprado, pintarPaseComprado } from './pase.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
export const PRECIO_DORADA = 20;
async function pedir(cuerpo) {
  const r = await fetch('/api/progreso', cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.');
  return j;
}

// Arte de cada producto (SVG dibujado aquí, con los colores del salón).
const ARTE = {
  pase: `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="tp1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF3DCB"/><stop offset="1" stop-color="#7B2CFF"/></linearGradient></defs><rect x="18" y="22" width="84" height="76" rx="10" fill="url(#tp1)"/><rect x="18" y="22" width="84" height="76" rx="10" fill="none" stroke="#FFD84A" stroke-width="3"/><path d="M18 46h84M18 74h84" stroke="#FFD84A" stroke-width="2" stroke-dasharray="4 4"/><circle cx="60" cy="60" r="16" fill="#160A2C" stroke="#FFD84A" stroke-width="3"/><path d="M60 50l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z" fill="#FFD84A"/><text x="60" y="40" text-anchor="middle" font-size="10" font-family="monospace" fill="#FFF">PASE</text></svg>`,
  dorada: `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="td1" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF6B0"/><stop offset=".45" stop-color="#FFD84A"/><stop offset="1" stop-color="#C98A00"/></radialGradient></defs><circle cx="60" cy="60" r="40" fill="url(#td1)" stroke="#8A5A00" stroke-width="4"/><circle cx="60" cy="60" r="29" fill="none" stroke="#8A5A00" stroke-width="3" stroke-dasharray="3 5"/><text x="60" y="72" text-anchor="middle" font-size="36" font-weight="700" font-family="monospace" fill="#8A5A00">G</text><path d="M30 34l6 2-2 6" stroke="#FFF" stroke-width="3" fill="none" opacity=".7"/></svg>`,
  protector: `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="tr1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2EE6E6"/><stop offset="1" stop-color="#1A5BFF"/></linearGradient></defs><path d="M60 16l38 14v26c0 26-17 40-38 48-21-8-38-22-38-48V30z" fill="url(#tr1)" stroke="#E6FBFF" stroke-width="3"/><path d="M60 38c8 9 14 14 14 24a14 14 0 0 1-28 0c0-5 3-9 6-12 1 5 3 7 6 8-2-8 0-14 2-20z" fill="#FF8A1F" stroke="#FFD84A" stroke-width="2"/></svg>`,
};
const PRODUCTOS = [
  { id: 'pase', nombre: 'Pase de batalla común', lema: '5 misiones con premio en cada una', precio: 1, moneda: 'dorada', etiqueta: 'Común', brillo: '#FF3DCB' },
  { id: 'dorada', nombre: 'Moneda dorada', lema: 'Juega la Gran Tabla competitiva', precio: PRECIO_DORADA, moneda: 'plata', brillo: '#FFD84A' },
  { id: 'protector', nombre: 'Protector de racha', lema: 'Tu racha sigue aunque faltes un día', precio: PROTECTOR.precio, moneda: 'plata', brillo: '#2EE6E6' },
];
const arte = (id, clase) => { const s = el('div', { className: clase }); s.innerHTML = ARTE[id]; return s; };
const ico = (m) => el('span', { className: m === 'dorada' ? 'ico-moneda dorada-mini' : 'ico-moneda', 'aria-hidden': 'true' });
// Un monto como se ve en la Tienda: el ícono de la moneda y el número (sin la palabra). Para lectores de pantalla dice la moneda.
const nombreDe = (n, m) => (m === 'dorada' ? (n === 1 ? 'moneda dorada' : 'monedas doradas') : 'de plata');
const cifra = (n, m) => el('span', { className: 'cifra-moneda' }, ico(m), el('b', { textContent: String(n) }), el('span', { className: 'solo-lector', textContent: ` ${nombreDe(n, m)}` }));
const textoCompra = (b, n, m) => { b.textContent = 'Comprar ahora · '; b.append(cifra(n, m)); };

let caja = null; let datos = null; let bolsa = null;
export async function pintarTienda(id = 'tienda-monedas') {
  caja = document.getElementById(id); if (!caja) return;
  const viejo = document.getElementById('tienda-pase'); if (viejo) viejo.textContent = '';
  [datos, bolsa] = cuenta.actual() ? await Promise.all([pedir().catch(() => null), monedasDeCuenta()]) : [null, null];
  vitrina();
}
// Para mercado.js (antes se llamaba así).
export const pintarTiendaMonedas = pintarTienda;

function cabecera() {
  const p = datos;
  return el('section', { className: 'tienda-hero' },
    el('p', { className: 'etiqueta', textContent: 'TIENDA DE GENESIS' }),
    el('h2', { className: 'tienda-titulo', textContent: 'Juega más, cuida tu racha y gana logros' }),
    cuenta.actual()
      ? el('div', { className: 'tienda-saldo' },
        el('span', { title: 'Tu plata' }, ico('plata'), el('b', { textContent: bolsa ? String(bolsa.saldo) : '—' }), el('span', { className: 'solo-lector', textContent: ' de plata' })),
        el('span', { title: 'Tus monedas doradas' }, ico('dorada'), el('b', { textContent: bolsa ? String(bolsa.doradas) : '—' }), el('span', { className: 'solo-lector', textContent: ' monedas doradas' })),
        el('span', {}, '🛡 ', el('b', { textContent: String((p && p.protectores) || 0) }), ' protectores'))
      : el('a', { className: 'boton secundario', href: '#perfil', textContent: 'Entra a tu cuenta para comprar' }));
}

function vitrina() {
  caja.textContent = '';
  const grilla = el('div', { className: 'tienda-grilla' });
  for (const p of PRODUCTOS) {
    const enCurso = p.id === 'pase' && datos && datos.pase && !datos.pase.completo;
    const b = el('button', { type: 'button', className: 'tienda-producto', 'aria-label': `Ver ${p.nombre}` },
      arte(p.id, 'tienda-arte'),
      p.etiqueta ? el('span', { className: 'tienda-insignia', textContent: p.etiqueta }) : null,
      el('strong', { className: 'tienda-nombre', textContent: p.nombre }),
      el('span', { className: 'tienda-lema', textContent: enCurso ? 'Tu pase está en curso' : p.lema }),
      el('span', { className: 'tienda-precio' }, cifra(p.precio, p.moneda)));
    b.style.setProperty('--brillo', p.brillo);
    b.addEventListener('click', () => ficha(p.id));
    grilla.append(b);
  }
  caja.append(cabecera(), grilla);
}

function ficha(id) {
  const p = PRODUCTOS.find((x) => x.id === id);
  caja.textContent = '';
  const volver = el('button', { type: 'button', className: 'boton secundario chico tienda-volver', textContent: '← Tienda' });
  volver.addEventListener('click', vitrina);
  const t = el('section', { className: 'tarjeta tienda-ficha' });
  t.style.setProperty('--brillo', p.brillo);
  t.append(volver, el('div', { className: 'tienda-ficha-cabeza' }, arte(id, 'tienda-arte grande'),
    el('div', {}, p.etiqueta ? el('span', { className: 'tienda-insignia', textContent: p.etiqueta }) : null,
      el('h2', { className: 'tienda-titulo', textContent: p.nombre }), el('p', { className: 'tienda-precio grande' }, cifra(p.precio, p.moneda)))));
  const contiene = el('ul', { className: 'tienda-contiene' });
  const aviso = el('p', { className: 'sub', role: 'status' });
  const compra = el('div', { className: 'tienda-compra' });
  if (id === 'pase') {
    const P = PASES.comun;
    t.append(el('p', { textContent: 'Cinco misiones de juegos del salón. Cada una que cumples te paga al momento, y al terminar las cinco ganas el logro del pase.' }));
    for (const m of P.misiones) contiene.append(el('li', { textContent: m.texto }));
    t.append(el('p', { className: 'etiqueta', textContent: 'QUÉ CONTIENE' }), contiene,
      el('p', { className: 'etiqueta', textContent: 'PREMIOS' }),
      el('ul', { className: 'tienda-contiene' }, el('li', {}, '+', cifra(PASE_PREMIO.monedas, 'plata'), ` y +${PASE_PREMIO.xp} XP por cada misión`), el('li', { textContent: 'Logro «Pase común» al completar las 5' }), el('li', { textContent: 'Suma a tus roles de Coleccionista y Mercader' })),
      el('p', { className: 'sub', textContent: `Pases por rareza: ${RAREZAS_PASE.map(([, n], k) => (k ? n : `${n} (ya disponible)`)).join(', ')}. Los demás llegan pronto.` }));
    if (datos && datos.pase && !datos.pase.completo) { t.append(el('p', { className: 'etiqueta', textContent: 'TU PASE EN CURSO' }), tarjetaComprado(datos.pase, { enlace: false })); caja.append(t); return; }
    botonCompra(compra, aviso, [1, 'dorada'], 'Se paga con una moneda dorada guardada; si no tienes, con la de hoy.', async () => {
      const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: 'pase-comprar', tipo: 'comun' }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo comprar. Inténtalo de nuevo.');
      try { avisarProgreso(j); } catch (_) {}
      datos = { ...(datos || {}), pase: j.pase }; pintarPaseComprado('perfil-pase'); pintarPaseComprado('salon-pase');
      ficha('pase'); return '';
    });
  } else if (id === 'dorada') {
    t.append(el('p', { textContent: 'La moneda dorada abre la Gran Tabla competitiva: cada partida con dorada entra al top de la temporada, con repetición y premios grandes.' }));
    for (const x of ['Una partida en el modo competitivo de cualquier máquina', 'Paga el pase de batalla', 'Se guarda en tu cuenta hasta que la uses', 'Además recibes una gratis cada día']) contiene.append(el('li', { textContent: x }));
    t.append(el('p', { className: 'etiqueta', textContent: 'PARA QUÉ SIRVE' }), contiene);
    const cuantas = el('input', { type: 'number', min: 1, max: 100, value: 1, 'aria-label': 'Cuántas monedas doradas' });
    const total = () => Math.max(1, Math.min(100, Math.round(Number(cuantas.value) || 1)));
    compra.append(el('label', { className: 'tienda-cantidad' }, 'Cuántas ', cuantas));
    const b = botonCompra(compra, aviso, [PRECIO_DORADA, 'plata'], null, async () => {
      const n = total(); await pedir({ accion: 'tienda-dorada', cantidad: n }); refrescarBarra(); bolsa = await monedasDeCuenta();
      return n === 1 ? 'Listo: tienes 1 moneda dorada más.' : `Listo: tienes ${n} monedas doradas más.`;
    });
    cuantas.addEventListener('input', () => textoCompra(b, total() * PRECIO_DORADA, 'plata'));
  } else {
    const tengo = (datos && datos.protectores) || 0;
    t.append(el('p', { textContent: 'Si un día no entras a Genesis, un protector se usa solo y tu racha sigue como si hubieras venido.' }));
    for (const x of ['Cubre un día sin entrar', 'Sirve para tu racha de visitas y para la de juego', `Puedes guardar hasta ${PROTECTOR.max}`, 'Se usa solo cuando lo necesitas']) contiene.append(el('li', { textContent: x }));
    const cuenta2 = el('p', { className: 'tienda-tengo', textContent: `Tienes ${tengo} de ${PROTECTOR.max}` });
    t.append(el('p', { className: 'etiqueta', textContent: 'CÓMO FUNCIONA' }), contiene, cuenta2);
    const b = botonCompra(compra, aviso, [PROTECTOR.precio, 'plata'], null, async () => {
      const r = await pedir({ accion: 'tienda-protector' }); datos = { ...(datos || {}), protectores: r.protectores }; refrescarBarra();
      cuenta2.textContent = `Tienes ${r.protectores} de ${PROTECTOR.max}`; if (r.protectores >= PROTECTOR.max) b.disabled = true;
      return 'Listo: tu racha está protegida un día más.';
    });
    if (tengo >= PROTECTOR.max) b.disabled = true;
  }
  t.append(compra, aviso);
  caja.append(t);
  if (caja.scrollIntoView) try { caja.scrollIntoView({ block: 'start' }); } catch (_) { /* sin desplazamiento */ }
}

// Botón de compra con confirmación.
function botonCompra(lugar, aviso, [monto, moneda], nota, comprar) {
  const b = el('button', { type: 'button', className: 'boton tienda-comprar' });
  textoCompra(b, monto, moneda);
  // Sin cuenta el botón está igual: al tocarlo te lleva a entrar y vuelves aquí para terminar la compra.
  if (!cuenta.actual()) {
    b.addEventListener('click', () => { aviso.textContent = 'Entra a tu cuenta y vuelve a la Tienda para terminar la compra.'; location.hash = '#perfil'; });
    lugar.append(b); return b;
  }
  const confirmar = el('div', { className: 'acciones oculto' }, el('button', { type: 'button', className: 'boton', textContent: 'Confirmar compra' }), el('button', { type: 'button', className: 'boton secundario', textContent: 'Cancelar' }));
  b.addEventListener('click', () => { b.classList.add('oculto'); confirmar.classList.remove('oculto'); aviso.textContent = nota || ''; });
  confirmar.lastChild.addEventListener('click', () => { confirmar.classList.add('oculto'); b.classList.remove('oculto'); aviso.textContent = ''; });
  confirmar.firstChild.addEventListener('click', async () => {
    confirmar.firstChild.disabled = true; aviso.textContent = 'Comprando…';
    try { const msg = await comprar(); aviso.textContent = msg || ''; } catch (err) { aviso.textContent = err.message; }
    confirmar.firstChild.disabled = false; confirmar.classList.add('oculto'); b.classList.remove('oculto');
  });
  lugar.append(b, confirmar);
  return b;
}
