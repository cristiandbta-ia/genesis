// Génesis · el avance de un juego armado aparte sigue a la cuenta, sin tocar el juego. Va en su index, antes del código del juego:
//   <script src="/comun/avance-cuenta.js" data-juego="mazmorras" data-clave="mazmorras-maker-1"></script>
//   data-juego: nombre en la cuenta (api/_lib/nube.js)   data-clave: clave del teléfono donde el juego guarda todo (un JSON)
// No es un módulo a propósito: tiene que estar listo antes de que el juego lea su clave. El juego sigue usando su clave de siempre y aquí:
//   1. Con cuenta, esa clave lleva a la copia de esa cuenta («clave.u.cuenta»). Sin cuenta, todo igual que antes.
//   2. Lo jugado sin cuenta pasa una sola vez a la cuenta que entra. Si las dos tenían avance sigue el mayor y el otro queda como copia en la cuenta.
//   3. Lo que cambia sube solo (comun/nube.js). Si otro dispositivo va más adelante, carga eso y abre el juego de nuevo. Sin señal se juega con la copia de aquí.
//   4. Si aquí jugaron varias cuentas antes de este arreglo, no se sabe de quién es el avance suelto: se pregunta.
// Nunca cambia lo que guarda el juego: solo lo mueve entero, así que las versiones nuevas pueden agregar lo que quieran.
(() => {
  const yo = document.currentScript; const juego = yo && yo.dataset.juego; const clave = yo && yo.dataset.clave;
  if (!juego || !clave || window.genesisAvance) return;
  let caja; try { caja = window.localStorage; caja.getItem(clave); } catch (_) { return; } // sin almacén no hay nada que mover
  const P = Storage.prototype; const original = { leer: P.getItem, poner: P.setItem, quitar: P.removeItem };
  const leer = (k) => original.leer.call(caja, k);
  const poner = (k, v) => { try { original.poner.call(caja, k, v); return true; } catch (_) { return false; } };
  const quitar = (k) => original.quitar.call(caja, k);
  const json = (v) => { try { return JSON.parse(v); } catch (_) { return null; } };
  const perfil = (json(leer('genesis.sesion')) || {}).perfil; const uid = (perfil && perfil.id) || null;

  // Cuánto avance hay: tiempo jugado; si empatan, lo demás. 0 = partida sin empezar.
  const avance = (t) => { const g = json(t); if (!g || typeof g !== 'object') return 0; const h = g.hoja || {}; const n = (x) => Math.max(0, Number(x) || 0);
    return n(h.tiempo) * 1e3 + n(h.bajas) * 10 + n(h.descensos) * 10 + n(g.oro) + Object.keys(g.armas || {}).length - 1 + (Array.isArray(g.mapas) ? g.mapas.length * 100 : 0) + (g.descenso ? 1 : 0); };
  // Cuál sigue cuando hay dos distintos, y si el otro merece copia (una partida sin empezar, no).
  const elegir = (aqui, cuenta) => { const a = avance(aqui), c = avance(cuenta); return { aqui: a > c, copia: a > 0 && c > 0 }; };

  // ---------- De quién es lo que ya estaba suelto en este teléfono ----------
  const SIN_DUENO = `${clave}.sin-dueno`; const REPARTIDO = `${clave}.repartido`;
  const mia = (id) => `${clave}.u.${id}`;
  function recibir(id, v) { // lo suelto pasa a esa cuenta; si ya tenía avance, sigue el mayor y el otro queda como copia
    const ya = leer(mia(id)); if (ya == null) return poner(mia(id), v);
    if (ya === v) return true;
    const e = elegir(v, ya);
    if (e.copia && !poner(`${mia(id)}.copia.${Date.now().toString(36)}`, e.aqui ? ya : v)) return false;
    return !e.aqui || poner(mia(id), v);
  }
  if (!leer(REPARTIDO)) {
    const ids = new Set(uid ? [uid] : []);
    for (let i = 0; i < caja.length; i += 1) { const m = /^genesis\.nube\.([^.]+)\.([a-z0-9-]+)$/.exec(caja.key(i) || ''); if (m && m[2] !== 'dueno') ids.add(m[1]); }
    const dueno = leer('genesis.nube.genesis.dueno'); if (dueno) ids.add(dueno);
    const suelto = leer(clave);
    if (suelto != null && ids.size > 1) { if (avance(suelto) <= 0 || poner(SIN_DUENO, suelto)) quitar(clave); } else if (suelto != null && ids.size === 1 && recibir([...ids][0], suelto)) quitar(clave);
    poner(REPARTIDO, '1');
  }
  if (!uid) return;
  const MIA = mia(uid);
  { const suelto = leer(clave); if (suelto != null && recibir(uid, suelto)) quitar(clave); }

  // ---------- La clave del juego lleva a la copia de esta cuenta ----------
  let nube = null; let quieto = false; let saliendo = false;
  let enJuego = leer(MIA); // lo último que el juego leyó o guardó
  P.getItem = function (k) { return this === caja && String(k) === clave ? leer(MIA) : original.leer.call(this, k); };
  P.setItem = function (k, v) {
    if (this !== caja || String(k) !== clave) return original.poner.call(this, k, v);
    if (quieto) return undefined; // ya se cargó algo más nuevo: lo que el juego tiene en memoria no lo pisa
    enJuego = String(v); original.poner.call(caja, MIA, enJuego);
    if (nube) { nube.st.setItem(MIA, enJuego); if (saliendo) nube.empujar(true); }
    return undefined;
  };
  P.removeItem = function (k) {
    if (this !== caja || String(k) !== clave) return original.quitar.call(this, k);
    if (!quieto) { enJuego = null; quitar(MIA); if (nube) nube.st.removeItem(MIA); }
    return undefined;
  };
  // Al salir, el juego guarda en ese momento: eso también sube.
  const alSalir = () => { saliendo = true; if (nube && !quieto) nube.empujar(true); };
  addEventListener('pagehide', alSalir);
  document.addEventListener('visibilitychange', () => { if (document.hidden) alSalir(); else saliendo = false; });
  addEventListener('pageshow', () => { saliendo = false; });

  // ---------- Pantallas ----------
  const ESTILO = 'position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;padding:24px;background:#1A1230;color:#F6F0FF;font:17px/1.4 Rubik,system-ui,sans-serif;text-align:center';
  let tapa = null;
  function tapar(...hijos) {
    if (!tapa) { tapa = document.createElement('div'); tapa.id = 'avance-cuenta'; tapa.style.cssText = ESTILO; for (const t of ['pointerdown', 'pointerup', 'touchstart', 'keydown', 'click']) tapa.addEventListener(t, (ev) => ev.stopPropagation()); }
    const c = document.createElement('div'); c.style.cssText = 'max-width:340px;display:grid;gap:14px'; c.append(...hijos); tapa.replaceChildren(c);
    if (!tapa.isConnected) (document.body || document.documentElement).append(tapa);
  }
  const destapar = () => { if (tapa) tapa.remove(); tapa = null; };
  const texto = (t, grande) => { const p = document.createElement('p'); p.textContent = t; p.style.cssText = `margin:0${grande ? ';font-weight:700;font-size:21px;color:#63D4AA' : ''}`; return p; };
  const cargando = () => { const p = texto('Cargando tu avance…'); p.setAttribute('role', 'status'); tapar(p); };
  const boton = (t, principal, alTocar) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = `min-height:48px;border-radius:10px;font:700 17px Rubik,system-ui,sans-serif;cursor:pointer;border:2px solid ${principal ? '#FF8562;background:#FF8562;color:#2A0F08' : '#7B55C7;background:transparent;color:#F6F0FF'}`; b.addEventListener('click', alTocar); return b; };
  const abrirDeNuevo = () => { quieto = true; cargando(); location.reload(); };

  function preguntar() {
    const v = leer(SIN_DUENO); const NO = `${SIN_DUENO}.no.${uid}`; if (v == null || leer(NO)) return false;
    const h = (json(v) || {}).hoja || {}; const n = Number(h.descensos) || 0;
    return new Promise((listo) => {
      const si = boton('Sí, es mío', true, () => { if (recibir(uid, v)) { quitar(SIN_DUENO); } listo(true); });
      const no = boton('No es mío', false, () => { poner(NO, '1'); listo(false); });
      const t = texto('¿Este avance es tuyo?', true); t.id = 'avance-cuenta-titulo';
      tapar(t, texto(`En este dispositivo hay una partida guardada${n ? ` con ${n} ${n === 1 ? 'descenso' : 'descensos'}` : ''}.`), si, no);
      tapa.setAttribute('role', 'dialog'); tapa.setAttribute('aria-modal', 'true'); tapa.setAttribute('aria-labelledby', t.id); si.focus();
    });
  }

  // ---------- Con la cuenta ----------
  const primeraVez = !leer(`genesis.nube.${uid}.${juego}`); // aquí nunca se ha cargado lo de esta cuenta: se espera (4 s como mucho) antes de jugar
  if (primeraVez) cargando();
  const listo = (async () => {
    try {
      const pregunta = preguntar(); if (pregunta) { const suyo = await pregunta; if (suyo) { abrirDeNuevo(); return; } destapar(); if (primeraVez) cargando(); }
      const m = await import('/comun/nube.js');
      const q = await m.abrirNube(juego, clave, { soloTelefono: ['anterior'], elegir, alRecargar: () => { quieto = true; }, textoConflicto: 'Hay un avance más reciente en otro dispositivo. Cárgalo para seguir.' });
      if (!q.conCuenta || q.base !== MIA) return; // salió de la cuenta mientras tanto
      nube = q;
      if (leer(MIA) !== enJuego) { abrirDeNuevo(); return; } // el juego ya había leído otra cosa: se abre con lo de la cuenta
      if (saliendo) q.empujar(true);
    } catch (_) { /* sin señal: se juega con la copia de aquí y sube la próxima vez */ }
    finally { if (!quieto) destapar(); }
  })();
  window.genesisAvance = { listo, get nube() { return nube; } };
})();
