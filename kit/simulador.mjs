// Genesis · simulador para calibrar un juego: ¿es jugable y justo?
// Uso: node kit/simulador.mjs juegos/<id> [--partidas 50] [--traza <semilla>] [--json]
// Necesita juegos/<id>/piloto.js, que exporta piloto(e) → acción: un jugador automático que juega razonablemente.
// Juega muchas partidas con el piloto y también quieto (sin tocar nada) y resume puntajes, duración y eventos (e.ultimo).
import { existsSync } from 'node:fs';
import { resolve, join, basename } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const cuartil = (l, q) => l[Math.min(l.length - 1, Math.floor(q * (l.length - 1)))];
const resumen = (l) => { const o = [...l].sort((a, b) => a - b); return { min: o[0], p25: cuartil(o, 0.25), mediana: cuartil(o, 0.5), p75: cuartil(o, 0.75), max: o[o.length - 1], media: +(o.reduce((t, x) => t + x, 0) / o.length).toFixed(1) }; };

export async function simularJuego(rutaJuego, { partidas = 50, traza = null } = {}) {
  const dir = resolve(RAIZ, rutaJuego);
  const fallas = []; const avisos = [];
  const fallo = (codigo, texto) => fallas.push({ codigo, texto });
  const avisar = (codigo, texto) => avisos.push({ codigo, texto });
  const fin = (extra = {}) => ({ ok: !fallas.length, juego: basename(dir), fallas, avisos, ...extra });
  if (!existsSync(join(dir, 'piloto.js'))) { fallo('PILOTO_FALTA', 'falta piloto.js: exporta piloto(e) → acción. La plantilla trae uno de ejemplo'); return fin(); }
  const sim = await import(pathToFileURL(join(dir, 'sim.js')).href);
  const { piloto } = await import(pathToFileURL(join(dir, 'piloto.js')).href);
  if (typeof piloto !== 'function') { fallo('PILOTO_FALTA', 'piloto.js no exporta piloto(e)'); return fin(); }
  const { simular, entradasValidas } = await import(pathToFileURL(join(RAIZ, 'juegos/motor.js')).href);
  const n = Math.max(1, Math.min(500, Number(partidas) || 50));

  function jugar(semilla, conPiloto) {
    const e = sim.crear(semilla); const ent = []; const eventos = {}; const lineas = [];
    while (!e.fin && e.paso < sim.PASOS_MAX + 10) {
      let a = 0;
      if (conPiloto) {
        a = piloto(e);
        if (a !== 0 && !sim.ACCIONES.includes(a)) return { error: `el piloto devolvió ${a}, que no está en ACCIONES (paso ${e.paso})` };
      }
      if (a) ent.push([e.paso, a]);
      sim.avanzar(e, a);
      if (e.ultimo) { eventos[e.ultimo] = (eventos[e.ultimo] || 0) + 1; if (traza === semilla && conPiloto && lineas.length < 60) lineas.push(`paso ${e.paso} · ${e.ultimo} · ${e.puntos} puntos`); }
    }
    return { e, ent, eventos, lineas };
  }

  const pil = []; const quieto = []; const eventos = {}; let alLimite = 0; let lineas = [];
  for (let k = 0; k < n; k += 1) {
    const semilla = 1 + k * 7919;
    const r = jugar(semilla, true);
    if (r.error) { fallo('PILOTO_ACCION', r.error); return fin(); }
    if (!r.e.fin) { fallo('NO_TERMINA', `con el piloto la partida no termina en PASOS_MAX (semilla ${semilla})`); return fin(); }
    if (!entradasValidas(r.ent, sim) || simular(sim, semilla, r.ent).puntos !== r.e.puntos) { fallo('REPETICION', `la partida del piloto no se repite igual (semilla ${semilla})`); return fin(); }
    if (r.e.paso >= sim.PASOS_MAX) alLimite += 1;
    for (const [k2, v] of Object.entries(r.eventos)) eventos[k2] = (eventos[k2] || 0) + v;
    if (r.lineas.length) lineas = r.lineas;
    pil.push({ semilla, puntos: r.e.puntos, segundos: +(r.e.paso / 60).toFixed(1) });
    const q = jugar(semilla, false); quieto.push(q.e.puntos);
  }
  const puntos = resumen(pil.map((x) => x.puntos));
  const duracion = resumen(pil.map((x) => x.segundos));
  const sinTocar = resumen(quieto);
  if (duracion.max * 60 > sim.PASOS_MAX) fallo('DURACION', 'una partida pasó de PASOS_MAX');
  if (sinTocar.media >= puntos.media) avisar('QUIETO_GANA', `quedarse quieto da tanto o más (${sinTocar.media}) que jugar (${puntos.media}): revisa que no se premie no hacer nada`);
  if (puntos.min === puntos.max) avisar('SIN_VARIEDAD', 'todas las partidas dan el mismo puntaje: falta variedad o el piloto no reacciona');
  if (puntos.max === 0) avisar('SIN_PUNTOS', 'el piloto nunca hace puntos');
  const peor = pil.reduce((a, b) => (b.puntos < a.puntos ? b : a));
  return fin({
    partidas: n,
    puntos, sinTocar, duracionSegundos: duracion,
    terminaPorTiempo: +(alLimite / n).toFixed(2),
    eventos: Object.fromEntries(Object.entries(eventos).sort((a, b) => b[1] - a[1])),
    peorSemilla: peor.semilla,
    traza: lineas,
  });
}

export function informeSimulacion(r) {
  if (!r.puntos) return [`Simulador de Genesis · ${r.juego}`, ...r.fallas.map((x) => `✗ ${x.texto}`)].join('\n');
  const p = r.puntos, s = r.sinTocar, d = r.duracionSegundos;
  return [
    `Simulador de Genesis · ${r.juego} · ${r.partidas} partidas con el piloto`,
    `Puntos con piloto: mín ${p.min} · 25 % ${p.p25} · mediana ${p.mediana} · 75 % ${p.p75} · máx ${p.max} · media ${p.media}`,
    `Puntos sin tocar nada: media ${s.media} · máx ${s.max}`,
    `Duración: mediana ${d.mediana} s · máx ${d.max} s · ${Math.round(r.terminaPorTiempo * 100)} % llega al tope de tiempo`,
    `Eventos (e.ultimo): ${Object.entries(r.eventos).map(([k, v]) => `${k} ${v}`).join(' · ') || 'ninguno'}`,
    `Peor partida: semilla ${r.peorSemilla} (verla paso a paso: --traza ${r.peorSemilla})`,
    ...r.traza.map((x) => `  ${x}`),
    ...r.fallas.map((x) => `✗ ${x.texto}`), ...r.avisos.map((x) => `! ${x.texto}`),
    r.ok ? 'Listo.' : 'Hay que arreglar lo marcado con ✗.',
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const valor = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const ruta = args.find((x, i) => !x.startsWith('--') && !['--partidas', '--traza'].includes(args[i - 1]));
  if (!ruta) { console.log('Uso: node kit/simulador.mjs juegos/<id> [--partidas 50] [--traza <semilla>] [--json]'); process.exit(2); }
  const r = await simularJuego(ruta, { partidas: valor('--partidas'), traza: valor('--traza') ? Number(valor('--traza')) : null });
  console.log(args.includes('--json') ? JSON.stringify(r, null, 2) : informeSimulacion(r));
  process.exit(r.ok ? 0 : 1);
}
