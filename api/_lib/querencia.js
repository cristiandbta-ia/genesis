// Querencia → Genesis: la calabaza de una medalla del concurso pasa al perfil como coleccionable.
// El jugador paga en Querencia el oro que vale la medalla; aquí se crea la pieza en su inventario
// (objeto «querencia-calabaza-<lugar>», ejemplar numerado y código GEN-Q<lugar>-<n>), que se puede
// poner en la repisa del perfil o vender en el Bazar (2 % a Genesis y 5 % al granjero en cada reventa).
// Cada calabaza tiene una clave única: la misma no entra dos veces aunque la partida vuelva atrás o se copie.
//   POST /api/progreso { accion: 'querencia-exportar', clave, lugar, altura, clase, concurso, oro }
import { sb } from './supabase.js';
import { medalValue, CAL_CLASSES } from '../../multi/querencia/logica.js';
import { descripcionCalabaza } from '../../multi/querencia/calabaza-svg.js';

export const TOPE_DIA = 6; // calabazas por cuenta al día (un concurso cada 60 min de juego)
const CLASES = CAL_CLASSES.map((c) => c.k);
const err = (res, estado, error, extra = {}) => res.status(estado).json({ error, ...extra });

export async function exportarCalabaza(req, res, u) {
  const b = req.body || {};
  const clave = String(b.clave || '');
  const lugar = Number(b.lugar); const altura = Math.round(Number(b.altura) * 10) / 10; const concurso = Number(b.concurso);
  const clase = String(b.clase || '');
  const granja = String(b.granja || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) || null;
  if (!/^[A-Za-z0-9._:-]{4,80}$/.test(clave)) return err(res, 400, 'Calabaza desconocida.');
  if (!Number.isInteger(lugar) || lugar < 1 || lugar > 100) return err(res, 400, 'Lugar no válido.');
  if (!(altura > 0 && altura <= 300) || !CLASES.includes(clase) || !Number.isInteger(concurso) || concurso < 1 || concurso > 100000) return err(res, 400, 'Calabaza no válida.');
  const oro = medalValue(lugar);
  try {
    const [prog] = await sb(`progreso?select=estado&usuario_id=eq.${u.id}`);
    const jugo = prog && prog.estado && prog.estado.porJuego && prog.estado.porJuego.querencia;
    if (!jugo) return err(res, 400, 'Juega Querencia con tu cuenta para llevar calabazas a tu perfil.');
    const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const hoy = await sb(`exportes_juego?select=id&juego=eq.querencia&usuario_id=eq.${u.id}&creado=gte.${desde}`);
    const [ya] = await sb(`exportes_juego?select=usuario_id&juego=eq.querencia&clave=eq.${encodeURIComponent(clave)}`);
    if (!ya && hoy.length >= TOPE_DIA) return err(res, 429, `Puedes llevar hasta ${TOPE_DIA} calabazas al día. Tu medalla sigue en tu bolsa.`);
    const r = await sb('rpc/querencia_exportar', { method: 'POST', body: JSON.stringify({ p_usuario: u.id, p_clave: clave, p_lugar: lugar, p_altura: altura, p_clase: clase, p_concurso: concurso, p_oro: oro, p_granja: granja }) });
    if (r.repetida && !r.mia) return err(res, 409, 'Esa calabaza ya la llevó otra cuenta.', { otraCuenta: true, codigo: r.codigo });
    return res.status(200).json({ activo: true, ok: true, repetida: Boolean(r.repetida), codigo: r.codigo, ejemplar: r.ejemplar, rareza: r.rareza, oro });
  } catch (_) { return err(res, 500, 'No se pudo llevar. Inténtalo de nuevo.'); }
}

// Calabazas que tienes (en tu inventario) como objetos decorativos de la repisa: id «inv-<pieza>».
// Si la vendes en el Bazar, deja de ser tuya y sale de tu repisa sola.
export async function decorativosDe(uid) {
  try {
    const filas = await sb(`inventario?select=id,objeto,ejemplar,codigo&dueno=eq.${uid}&origen=eq.querencia&order=obtenido.desc&limit=100`);
    const exps = filas.length ? await sb(`exportes_juego?select=inventario,usuario_id,datos&inventario=in.(${filas.map((x) => x.id).join(',')})`) : [];
    const ids = [...new Set(exps.map((e) => e.usuario_id))];
    const nom = ids.length ? Object.fromEntries((await sb(`perfiles?select=id,nombre_visible&id=in.(${ids.join(',')})`)).map((p) => [p.id, p.nombre_visible])) : {};
    return filas.map((x) => {
      const e = exps.find((y) => y.inventario === x.id) || {}; const d = e.datos || {};
      const lugar = Number(d.lugar) || Number(String(x.objeto).split('-').pop());
      return { id: `inv-${x.id}`, nombre: `Calabaza ${lugar}º · ${d.altura || '?'} cm`, icono: '🎃', codigo: x.codigo,
        dibujo: { tipo: 'calabaza', lugar, clase: d.clase || null }, descripcion: descripcionCalabaza({ lugar, altura: d.altura, clase: d.clase, concurso: d.concurso, granjero: nom[e.usuario_id], granja: d.granja }) };
    });
  } catch (_) { return []; }
}
// El estado con tus coleccionables sumados a los decorativos (no se guarda: solo para la vitrina).
export const conColeccion = (s, extra) => (extra && extra.length ? { ...s, objetos: { ...(s.objetos || {}), decorativos: [...((s.objetos && Array.isArray(s.objetos.decorativos)) ? s.objetos.decorativos : []), ...extra] } } : s);
