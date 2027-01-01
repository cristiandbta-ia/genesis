// Génesis · que los juegos suenen en el teléfono. Va en el <head> de cada juego, antes que cualquier otro código:
//   <script src="/cristiandbta-ia/genesis/revision-portada/arcades2/comun/sonido.js"></script>
//   <script src="/cristiandbta-ia/genesis/revision-portada/arcades2/comun/sonido.js" data-ajustes="clave"></script>   clave donde el juego guarda sus volúmenes ({ sonido, musica, efectos }, sueltos o en .ajustes)
// No es un módulo a propósito: tiene que estar listo antes del primer toque. No toca la música ni los efectos; solo cuida que el audio del navegador siga vivo:
//   1. iPhone y iPad (iOS 16.4 en adelante): el interruptor de silencio calla el audio de las páginas, aunque el volumen esté alto. Se pide sonar
//      como un reproductor de música. Si el jugador apagó el sonido dentro del juego, no se pide, para no pararle la música que venga oyendo.
//   2. Un audio creado al apoyar el dedo nace detenido: en el teléfono solo cuenta levantarlo. Se arranca con el toque completo.
//   3. Una llamada, otra app o bloquear la pantalla lo detienen («suspended» o «interrupted»): vuelve al regresar o con el siguiente toque.
//   4. A veces iPhone dice que suena y el audio está congelado (bugs.webkit.org 263627 y 276687): se reinicia.
(() => {
  const Nativo = window.AudioContext || window.webkitAudioContext;
  if (!Nativo || window.genesisSonido) return;
  const clave = document.currentScript && document.currentScript.dataset.ajustes;
  const sesion = navigator.audioSession, movil = navigator.maxTouchPoints > 0;
  const vivos = new Set(), visto = new Map(), parado = new Map();
  let apagado = false, texto = null;
  const nada = () => {};

  function pedirSesion() { if (sesion) try { const t = apagado ? 'ambient' : 'playback'; if (sesion.type !== t) sesion.type = t; } catch (_) { /* este iOS no la deja cambiar */ } }
  function leerAjustes() {
    if (!clave) return;
    try {
      const t = localStorage.getItem(clave); if (t === texto) return; texto = t;
      const j = JSON.parse(t) || {}, a = j.ajustes || j; apagado = a.sonido === false || (a.musica === 0 && a.efectos === 0);
    } catch (_) { apagado = false; }
  }
  const alDia = () => { leerAjustes(); if (vivos.size) pedirSesion(); };

  class Contexto extends Nativo { constructor(...x) { super(...x); vivos.add(this); alDia(); } }
  window.AudioContext = Contexto; if (window.webkitAudioContext) window.webkitAudioContext = Contexto;

  const ahora = () => performance.now();
  const seguir = (c) => { const p = c.resume(); if (p && p.catch) p.catch(nada); };
  function reiniciar(c) { visto.delete(c); const p = c.suspend(); if (p && p.then) p.then(() => { if (!document.hidden) seguir(c); }, nada); else seguir(c); }
  // Congelado: dice que suena, pero su reloj no avanzó desde la última vez que se miró.
  function congelado(c) {
    const v = visto.get(c), t = c.currentTime, ms = ahora();
    if (!v || t !== v.t) { visto.set(c, { t, ms }); return false; }
    return ms - v.ms > 300;
  }
  function despertar() {
    if (document.hidden) return;
    for (const c of [...vivos]) {
      if (c.state === 'closed') { vivos.delete(c); visto.delete(c); parado.delete(c); }
      else if (c.state !== 'running') { visto.delete(c); seguir(c); }
      else if (congelado(c)) reiniciar(c);
    }
  }
  // Se escuchan todos porque cada navegador cuenta uno distinto como toque. En window y en captura: ningún juego puede taparlos.
  for (const t of ['touchstart', 'pointerdown', 'touchend', 'pointerup', 'mousedown', 'click', 'keydown']) window.addEventListener(t, despertar, { capture: true, passive: true });
  if (clave) window.addEventListener('click', () => setTimeout(alDia, 0), true);
  const volver = () => { if (document.hidden) return; despertar(); setTimeout(despertar, 400); };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { volver(); return; }
    // Como reproductor de música, iPhone lo dejaría sonando con la pantalla apagada: al salir del juego se calla.
    if (sesion && movil) for (const c of vivos) if (c.state === 'running') { const p = c.suspend(); if (p && p.catch) p.catch(nada); }
  });
  window.addEventListener('pageshow', volver);

  window.genesisSonido = {
    // El juego avisa si el jugador prendió o apagó el sonido.
    quiere(v) { apagado = !v; if (vivos.size) pedirSesion(); },
    get apagado() { return apagado; },
    // Un audio que ya suena en esta página, para no abrir otro sin toque.
    vivo() { for (const c of vivos) if (c.state === 'running') return c; return null; },
    // ¿Vale la pena mandarle notas? Detenido más de 0.4 s, se juntarían y sonarían todas de golpe al volver.
    listo(c) { if (c.state === 'running') { parado.delete(c); return true; } if (!parado.has(c)) parado.set(c, ahora()); return ahora() - parado.get(c) < 400; },
  };
})();
