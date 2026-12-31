// Abre el hall con tu avatar de verdad y guilds y personas inventadas.
import { cuenta } from '../../comun/genesis.js';
import { fuenteDemo } from './datos.js';
import { creaPaneles } from '../../comun/club/paneles.js';
import { tomaIda } from '../../comun/club/ida.js';
import { miniaturaDe } from '../../comun/arte.js';
import { JUEGOS } from '../../juegos/catalogo.js';
import { MULTI } from '../../multi/catalogo.js';

export async function arranca(raiz) {
  const s = cuenta.actual(); const perfil = (s && s.perfil) || {}; let avatar = null; let nivel = 1; const nino = perfil.tipo === 'nino'; let nombre = perfil.nombre_visible || perfil.nombre || 'Tú';
  try { const j = await (await fetch(`/api/progreso?publico=${encodeURIComponent(perfil.id)}`, { headers: await cuenta.cabeceras() })).json(); if (j.perfil) { avatar = j.perfil.avatar; nivel = j.perfil.nivel && j.perfil.nivel.nivel ? j.perfil.nivel.nivel : j.perfil.nivel || 1; nombre = j.perfil.nombre || nombre; } } catch (_) { /* con el avatar inicial */ }
  const fuente = fuenteDemo({ id: perfil.id || 'yo', nombre, nivel, avatar });
  const ida = tomaIda(); const vuelta = ida && ida.donde; if (ida) fuente.recupera(ida.datos); // vienes de jugar
  addEventListener('pageshow', (e) => { if (e.persisted) tomaIda(); }); // «atrás» del navegador: la página sigue como la dejaste
  fuente.soloFrases = nino; // las cuentas de niño no escriben: eligen frases
  fuente.miniatura = (id) => { const j = JUEGOS.find((x) => x.id === id) || MULTI.find((x) => x.id === id); return { id, nombre: j.nombre, imagen: miniaturaDe(j), ruta: `/${MULTI.includes(j) ? 'multi' : 'juegos'}/${id}/`, duelo: j.tipo === 'duelo', ancho: Boolean(j.propia) }; };
  const paneles = creaPaneles(raiz, fuente);
  // De vez en cuando, alguien de tu guild abre una mesa y te invita.
  let invito = false; fuente.oye((que) => { if (que === 'mesa') invito = true; }); setInterval(async () => { const g = fuente.mia(); if (invito || !g || fuente.mesa() || !motor || motor.dentroDe() !== g.id || raiz.classList.contains('con-panel') || raiz.classList.contains('jugando')) return; const h = g.miembros.find((m) => !m.yo && m.linea.enLinea); if (!h) return; invito = true; await fuente.abrirMesa('vitral', { anfitrion: h }); paneles.aviso(`${h.nombre} abrió Vitral.`, { boton: 'Unirme', hace: async () => { await fuente.sentarme(); paneles.jugar(fuente.mesa().juego.id, { sala: true }); } }); }, 20000);
  let motor = null;
  try { const { abreClub } = await import('../../comun/club/club.js'); motor = await abreClub(raiz, fuente, { ...paneles, enLugar: (...a) => paneles.enLugar(...a) }, vuelta); paneles.une(motor); }
  catch (e) { console.error(e); const { sin3d } = await import('../../comun/club/sin3d.js'); motor = sin3d(raiz, fuente, paneles, vuelta); paneles.une(motor); }
  window.club = { motor, fuente, paneles };
  const sello = document.createElement('p'); sello.className = 'club-sello'; sello.textContent = 'Prueba de concepto · guilds inventadas'; raiz.append(sello);
}
