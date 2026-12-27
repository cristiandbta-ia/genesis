// Genesis · pantalla acostada (opcional: «acostado: true» en el catálogo y dibujarAcostado() en el dibujo.js del juego).
// Con el teléfono o la tableta acostados, el juego llena la pantalla: el mundo de 360×640 se gira un cuarto de vuelta y queda de 640×360.
// La simulación no cambia: mismas reglas, mismas acciones, misma distancia a la vista. Por eso el puntaje y la repetición son los mismos.
// El lienzo mide la pantalla entera en unidades del mundo; lo que sobra a los lados es para el marcador y los controles transparentes.
const LARGO = 640, CORTO = 360;
const PRIMERA = 240, REPITE = 135; // milisegundos: mantener la palanca empujada repite el movimiento, parecido a tocar seguido

// Medidas del acomodo. Devuelve { W, H, ox, oy, escala }: tamaño del lienzo y dónde empieza el mundo (en unidades del mundo).
export function acomodo(ancho, alto) {
  const escala = Math.min(alto / CORTO, (ancho - alto * 0.2) / LARGO);
  const W = Math.round(ancho / escala), H = Math.round(alto / escala);
  return { W, H, ox: Math.round((W - LARGO) * 0.62), oy: Math.round((H - CORTO) / 2), escala }; // más espacio a la izquierda: ahí va la palanca
}

export function armarAcostado({ lienzo, info, accion, puede, alGirar }) {
  const caja = lienzo.parentElement, cuerpo = document.body;
  const forzada = new URLSearchParams(location.search).get('pantalla') === 'acostada'; // para probar en una computadora
  const tactil = () => forzada || Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const acostada = () => tactil() && window.innerWidth > window.innerHeight * 1.15;
  let activo = false, vertical = false, vista = null; // vertical: el clip para reels siempre se graba parado

  // ---------- Controles transparentes: palanca a la izquierda y botones a la derecha ----------
  const capa = document.createElement('div'); capa.className = 'acostado-mandos oculto';
  const base = document.createElement('div'); base.className = 'acostado-palanca'; base.setAttribute('role', 'slider'); base.setAttribute('aria-label', 'Mover arriba o abajo');
  const perilla = document.createElement('div'); perilla.className = 'acostado-perilla'; base.append(perilla);
  const botones = document.createElement('div'); botones.className = 'acostado-botones'; capa.append(base, botones); caja.append(capa);
  for (const c of info.controles.filter((x) => x.accion !== -1 && x.accion !== 1)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'acostado-boton'; b.textContent = c.etiqueta; b.setAttribute('aria-label', c.aria);
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); b.classList.add('apretado'); if (puede()) accion(c.accion); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => b.classList.remove('apretado'));
    b.addEventListener('contextmenu', (ev) => ev.preventDefault()); botones.append(b);
  }
  let dedo = null, lado = 0, espera = null;
  const quieto = () => { lado = 0; clearTimeout(espera); };
  const repetir = (ms) => { espera = setTimeout(() => { if (lado) { if (puede()) accion(lado); repetir(REPITE); } }, ms); };
  const mover = (ev) => {
    const r = base.getBoundingClientRect(), radio = r.height / 2 || 1;
    const f = Math.max(-1, Math.min(1, (ev.clientY - r.top - radio) / radio));
    perilla.style.transform = `translate(0, ${(f * radio * 0.62).toFixed(1)}px)`;
    const nuevo = f > 0.32 ? 1 : f < -0.32 ? -1 : 0;
    if (nuevo && nuevo !== lado) { quieto(); lado = nuevo; if (puede()) accion(lado); repetir(PRIMERA); } else if (lado && Math.abs(f) < 0.2) quieto();
  };
  const soltar = () => { dedo = null; perilla.style.transform = ''; base.classList.remove('activa'); quieto(); };
  base.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (dedo !== null) return; try { base.setPointerCapture(ev.pointerId); } catch (_) { /* sin captura */ } dedo = ev.pointerId; base.classList.add('activa'); mover(ev); });
  base.addEventListener('pointermove', (ev) => { if (ev.pointerId === dedo) { ev.preventDefault(); mover(ev); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) base.addEventListener(t, (ev) => { if (ev.pointerId === dedo) soltar(); });

  // ---------- Pantalla completa: se pide una sola vez, con un toque del jugador (el iPhone no la permite) ----------
  let pedida = false;
  function llenar() {
    if (!activo || pedida || forzada || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    pedida = true; try { document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (_) { /* sin permiso */ }
  }
  capa.addEventListener('pointerup', llenar);

  // ---------- Acomodo ----------
  function revisar() {
    const antes = activo; activo = acostada();
    if (activo !== antes) { cuerpo.classList.toggle('acostado', activo); soltar(); }
    alGirar(activo !== antes);
  }
  window.addEventListener('resize', revisar);
  activo = acostada(); cuerpo.classList.toggle('acostado', activo);

  return {
    activo: () => activo,
    llenar,
    vertical(si) { vertical = si; cuerpo.classList.toggle('grabando', si); }, grabando: () => vertical,
    mandos(si) { capa.classList.toggle('oculto', !si); if (!si) soltar(); },
    // Deja el lienzo del tamaño que toca y dice cómo dibujar: { W, H, ox, oy } acostado, o null si va parado.
    preparar(pantalla) {
      const si = activo && !vertical && Boolean(pantalla.dibujarAcostado);
      vista = si ? acomodo(caja.clientWidth || window.innerWidth, caja.clientHeight || window.innerHeight) : null;
      const w = si ? vista.W : CORTO, h = si ? vista.H : LARGO;
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
      return vista;
    },
    // Tocar el lienzo también mueve: mitad de arriba o de abajo. Lo que queda cerca de la palanca no cuenta, para que un toque chueco no mueva la nave.
    toque: (x, y) => (x < 0.34 ? 0 : y < 0.5 ? -1 : 1),
    teclas: { ArrowUp: -1, ArrowDown: 1, w: -1, s: 1, ' ': 2, ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 },
    // Al girar el teléfono a media partida: el juego espera 3, 2, 1 para que acomodes las manos.
    cuenta(g, n, C, fuente) {
      const w = lienzo.width, h = lienzo.height;
      g.fillStyle = 'rgba(10,4,24,.55)'; g.fillRect(0, 0, w, h);
      g.fillStyle = C.a2; g.font = `72px ${fuente}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2); g.textAlign = 'left'; g.textBaseline = 'top';
    },
    rotulo(g, t, C) {
      g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, vista.H - 30, vista.W, 30);
      g.fillStyle = C.tinta; g.font = '14px Rubik, sans-serif'; g.textBaseline = 'top'; g.textAlign = 'center'; g.fillText(`${t} · Toca para salir`, vista.W / 2, vista.H - 22); g.textAlign = 'left';
    },
  };
}
