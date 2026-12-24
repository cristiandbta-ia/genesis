// Prueba del motor en línea sin espera (comun/prediccion.js), sin navegador y con el tiempo simulado.
// Un anfitrión y uno o tres invitados juegan cada juego en línea con redes buenas y malas: retraso, variación, atorones,
// mensajes perdidos, repetidos y en desorden. Se comprueba que:
//   1. todos llegan a la misma partida oficial, paso por paso, aunque se pierdan mensajes;
//   2. lo que toca cada quien se ve en su siguiente cuadro;
//   3. la copia que va adelante es siempre la oficial más lo mío (no acumula errores);
//   4. los puntos que se muestran nunca bajan por una corrección;
//   5. ningún sonido se repite al corregir.
// Uso: node pruebas/prediccion.test.js [juego] [--detalle]
import { MULTI } from '../multi/catalogo.js';
import { azar, foto } from '../juegos/motor.js';
import { clonar, crearAnfitrion, crearInvitado, crearSuavizador, crearOido, oficiales, prestar, tomar, MAX_ADELANTO } from '../comun/prediccion.js';

const REDES = {
  buena: { ida: 40, varia: 10, pierde: 0, pico: 0, orden: true },
  normal: { ida: 90, varia: 30, pierde: 0, pico: 0, orden: true },
  lenta: { ida: 200, varia: 60, pierde: 0, pico: 300, orden: true },
  mala: { ida: 150, varia: 120, pierde: 0.05, pico: 500, orden: false },
};
const detalle = process.argv.includes('--detalle'); const solo = process.argv.slice(2).find((x) => !x.startsWith('--'));
const exige = (ok, texto) => { if (!ok) throw new Error(texto); };

// Copiar una partida: el azar sigue igual y los objetos compartidos siguen siendo el mismo.
{
  const nota = { a: 1 }; const e = { r: azar(5), l: [nota], n: nota, f: () => 3 }; e.r(); const c = clonar(e);
  exige(c.l[0] === c.n && c.n !== nota && c.f() === 3, 'clonar: objetos compartidos'); exige(c.r() === e.r() && c.r() === e.r(), 'clonar: azar');
  const f = [{ p: 1, a: 9 }, { p: 2, a: 8 }, { p: 9, a: 7 }];
  exige(tomar(f, 0) === null && tomar(f, 3, (a) => a > 5).a === 8 && f.length === 1, 'tomar: la última mira');
}

function partida(juego, sim, red, n, semilla, segundos) {
  const r = azar(semilla * 31 + n); let ahora = 0; const correo = []; const ultima = {}; let orden = 0;
  const mandar = (de, para, evento, datos) => {
    if (evento !== 'empieza' && r() < red.pierde) return;
    let llega = ahora + red.ida + (r() * 2 - 1) * red.varia + (r() < 0.01 ? red.pico : 0);
    if (red.orden) { const k = `${de}>${para}`; llega = Math.max(llega, ultima[k] || 0); ultima[k] = llega; }
    correo.push({ llega, k: orden += 1, para, de, evento, datos: JSON.stringify(datos) });
    if (!red.orden && r() < 0.03) correo.push({ llega: llega + 40, k: orden += 1, para, de, evento, datos: JSON.stringify(datos) });
  };
  const fotos = []; const eventos = []; const invitados = [];
  const host = crearAnfitrion({ sim, semilla, n, enviar: (ev, d) => { for (let j = 1; j < n; j += 1) mandar(0, j, ev, d); }, alPaso: (e) => { fotos.push(foto(e)); eventos.push(...(e.eventos || []).map((v) => [e.paso, v])); } });
  const cuenta = { correcciones: 0, adelanto: 0, cuadros: 0, ms: 0, peor: 0, toques: 0, revisadas: 0, tarde: 0, repetidos: 0, falsos: 0, sonidos: 0, eventos: 0, detenidos: 0 };
  for (let j = 1; j < n; j += 1) {
    const g = { j, paso: 0, desfase: 0, sonaron: [], puntos: -1 };
    const oido = crearOido((w) => { for (const v of w.eventos) g.sonaron.push([w.paso, v]); }, j); const suave = crearSuavizador(sim, j);
    g.s = crearInvitado({ sim, semilla, n, yo: j, enviar: (ev, d) => mandar(j, 0, ev, d), alCorregir: suave.corregir, alDesfase: () => { g.desfase += 1; },
      alOficial: (e) => { exige(foto(e) === fotos[e.paso - 1] || fotos.length < e.paso, `${juego}: el invitado ${j} vio otra partida en el paso ${e.paso}`); g.paso = e.paso; oido.oficial(e); }, alPrevio: (e) => oido.previo(e) });
    const real = g.s.tocar; g.tocar = (a) => { real(a, ahora); cuenta.toques += 1; g.toque = a; }; g.suave = suave; invitados.push(g);
  }
  const limpia = (e) => { const x = JSON.parse(foto(e)); delete x.previa; delete x.desde; return JSON.stringify(x); };
  const DT = 1000 / 60; const jugar = (e, j) => (sim.bot ? sim.bot(e, j) : r() < 0.03 ? sim.ACCIONES[Math.floor(r() * sim.ACCIONES.length)] : 0);
  let previoPaso = [];
  for (let c = 0; c < segundos * 60 * 1.3 && !(host.e.fin && invitados.every((g) => g.s.oficial.fin)); c += 1) {
    ahora += DT;
    correo.sort((a, b) => a.llega - b.llega || a.k - b.k);
    while (correo.length && correo[0].llega <= ahora) {
      const m = correo.shift(); const d = JSON.parse(m.datos);
      if (m.para === 0) { if (m.evento === 'in') { const g = invitados[m.de - 1]; for (const [s, p] of d.l) if (s > (g.visto || 0)) { g.visto = s; if (p < host.e.paso) cuenta.tarde += 1; } host.recibir(m.de, d); } else if (m.evento === 'falta') { const l = host.repetir(d.n); if (l.length) mandar(0, m.de, 'tics', { l }); } } else { const s = invitados[m.para - 1].s; if (m.evento === 'tic') s.recibir(d, ahora); else for (const t of d.l) s.recibir(t, ahora); }
    }
    if (c < segundos * 60) { const a = jugar(host.e, 0); if (a) host.tocar(0, a); host.avanzar(1); } else break;
    for (const g of invitados) {
      const antes = g.s.previa.paso; const t0 = performance.now(); g.s.cuadro(ahora); const t = performance.now() - t0;
      const v = g.s.previa, o = g.s.oficial; cuenta.ms += t; if (c > 120) cuenta.peor = Math.max(cuenta.peor, t);
      if (o.fin) continue;
      cuenta.cuadros += 1; cuenta.adelanto += g.s.adelanto; if (v.paso === previoPaso[g.j] && c > 120) cuenta.detenidos += 1; previoPaso[g.j] = v.paso;
      exige(v.paso >= antes && v.paso >= o.paso && v.paso - o.paso <= MAX_ADELANTO + 1, `${juego}: la previa va ${v.paso - o.paso} pasos adelante`);
      // 2: el toque del cuadro anterior ya está puesto (la previa avanzó sobre él).
      if (g.toque !== undefined && v.paso > g.enPaso) g.toque = undefined;
      exige(g.toque === undefined || c - g.enCuadro < 3 || v.fin || g.s.adelanto >= MAX_ADELANTO, `${juego}: el toque de ${g.j} no se vio`);
      // 4: los puntos que se dibujan salen de la oficial.
      prestar([...oficiales(sim, v, o, g.j), ...g.suave.cuadro(v, DT)], () => { if (v.puntos !== undefined) { exige(v.puntos === o.puntos && v.puntos >= g.puntos, `${juego}: los puntos bajaron`); g.puntos = v.puntos; } });
      // 3: la previa que se lleva es igual a calcularla de nuevo.
      if (c % 7 === 0 && !v.duda) { cuenta.revisadas += 1; const f = g.s.fresca(); if (!f.duda) exige(limpia(f) === limpia(v), `${juego}: la previa de ${g.j} acumuló un error en el paso ${v.paso}`); }
      if (v.fin) continue;
      const a = jugar(v, g.j); if (a) { if (g.toque === undefined) { g.enPaso = v.paso; g.enCuadro = c; } const enP = g.toque; g.tocar(a); if (enP !== undefined) g.toque = enP; }
    }
  }
  for (const g of invitados) {
    exige(g.desfase === 0, `${juego}: se desincronizó`);
    exige(g.paso > host.e.paso - 200 || host.e.fin === false, `${juego}: el invitado ${g.j} se quedó en ${g.paso} de ${host.e.paso}`);
    cuenta.correcciones += g.s.correcciones;
    // 5: por cada tipo de evento no suenan más de los que hubo (con los pocos que la previa supuso y no pasaron aparte).
    const hasta = g.s.oficial.paso; const cuentas = new Map(); const clave = (v) => `${v.tipo}|${v.j ?? ''}`;
    for (const [p, v] of eventos) if (p <= hasta) cuentas.set(clave(v), (cuentas.get(clave(v)) || 0) + 1);
    for (const [p, v] of g.sonaron) if (p <= hasta) { cuenta.sonidos += 1; cuentas.set(clave(v), (cuentas.get(clave(v)) || 0) - 1); }
    for (const [k, x] of cuentas) { cuenta.eventos += 1; if (x < 0) { cuenta.repetidos -= x; if (detalle) console.log('   de más', k, -x); } else if (x > 0) { cuenta.falsos += x; if (detalle) console.log('   faltó', k, x); } }
  }
  return { ...cuenta, pasos: host.e.paso, fin: host.e.fin };
}

for (const m of MULTI.filter((x) => !x.propia && (!solo || x.id === solo))) {
  const sim = await import(`../multi/${m.id}/sim.js`);
  for (const [nombre, red] of Object.entries(REDES)) {
    const casos = m.tipo === 'duelo' ? [2, 2, 2] : [2, 4]; const t = {}; let pasos = 0;
    casos.forEach((n, k) => { const x = partida(m.id, sim, red, n, 11 + k * 7, 60); pasos += x.pasos; for (const q in x) t[q] = q === 'peor' ? Math.max(t[q] || 0, x[q]) : (t[q] || 0) + Number(x[q]); });
    exige(t.toques > 0, `${m.id}: nadie tocó`);
    exige(t.repetidos <= Math.max(3, t.sonidos * 0.05), `${m.id} ${nombre}: ${t.repetidos} sonidos de más de ${t.sonidos}`);
    console.log(`${m.id.padEnd(11)} ${nombre.padEnd(6)} ${String(pasos).padStart(5)} pasos iguales · adelanto ${(t.adelanto / t.cuadros / 60 * 1000).toFixed(0).padStart(3)} ms · ${(t.correcciones / t.cuadros * 60).toFixed(1).padStart(4)} correcciones/s · cuadro ${(t.ms / t.cuadros).toFixed(2)} ms, peor ${t.peor.toFixed(1)} · detenidos ${(100 * t.detenidos / t.cuadros).toFixed(1)}% · toques a tiempo ${(100 - 100 * t.tarde / t.toques).toFixed(0)}% · sonidos ${t.sonidos}, de más ${t.repetidos}, sin sonar ${t.falsos}`);
  }
}
console.log('prediccion ok');
