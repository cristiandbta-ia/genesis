// Ejemplo con datos inventados: el panel de Equipo y las redes del Perfil. No toca la base ni la sesión de nadie. Quitar antes de la oficial.
import { cuenta } from '/comun/genesis.js';
import { leerRedes, enlacesDeRedes } from '/comun/redes.js';
const q = new URLSearchParams(location.search); const c = document.getElementById('jugador'); const vista = q.get('vista') || 'equipo';
const YO = 'cccccccc-1111-4111-8111-111111111111';
if (q.get('marcos')) { // la misma página al ancho de un teléfono
  document.querySelector('main').className = 'marcos'; document.body.style.maxWidth = c.style.maxWidth = 'none'; c.style.width = 'auto';
  const ruta = q.get('ruta') || `/prueba-concepto/videos/?vista=${vista}`;
  for (const w of q.get('marcos').split(',')) { const f = document.createElement('iframe'); f.width = w; f.height = q.get('alto') || 780; f.title = `${w}px`; f.src = ruta; f.allowFullscreen = true; c.append(f); }
} else if (vista === 'equipo') {
  let n = 9; let videos = [['aqz-KE-bpKQ', 'oficial', 'Big Buck Bunny', 'Blender'], ['WhWc3b3KhnY', 'oficial', 'Un título largo para ver que baja de renglón y no se sale de la tarjeta en el teléfono', 'Blender Studio'], ['XRYU8oafqB0', 'creadores', 'Colorbound: tráiler de anuncio', '']].map(([youtube, fila, titulo, canal], i) => ({ id: i + 1, youtube, fila, titulo, canal, vertical: false }));
  const { panelVideos } = await import('/comun/videos-equipo.js');
  c.append(panelVideos(async (_, b) => {
    if (b.accion === 'video-agregar') { if (!/youtu/.test(b.enlace)) throw new Error('Pega el enlace de un video de YouTube.'); videos.unshift({ id: (n += 1), youtube: 'eRsGyueVLvQ', fila: b.fila, titulo: 'Video de ejemplo', canal: 'Canal', vertical: b.enlace.includes('/shorts/') }); }
    if (b.accion === 'video-quitar') videos = videos.filter((x) => x.id !== b.id);
    if (b.accion === 'video-primero' || b.accion === 'video-mover') { const x = videos.find((v) => v.id === b.id); if (b.fila) x.fila = b.fila; videos = [x, ...videos.filter((v) => v !== x)]; }
    return { activo: true, videos: [...videos] };
  }));
} else if (vista === 'nino') {
  cuenta.actual = () => ({ perfil: { tipo: 'nino' } }); cuenta.perfil = async () => ({ tipo: 'nino' });
  const { pintarVideos } = await import('/comun/videos.js'); const d = document.createElement('div'); c.append(d); await pintarVideos(d); c.append(d.className === 'oculto' && !d.childNodes.length ? 'Cuenta de niño: sin videos.' : 'MAL');
} else {
  let redes = q.get('vacio') ? {} : { instagram: 'genesis.ejemplo', youtube: '@GenesisDeEjemplo' }; const real = window.fetch;
  cuenta.actual = () => ({ perfil: { id: YO } }); cuenta.cabeceras = async () => ({}); cuenta.perfil = async () => ({ id: YO, tipo: 'adulto' });
  const perfil = () => ({ id: YO, nombre: 'EJEMPLO', nino: false, desde: '2026-12-01T00:00:00Z', nivel: 12, rol: 'jugador', titulo: null, partidas: 34, insignias: 7, mejorRacha: 5, fama: 0, fans: 3, siguiendo: 2, juegos: [], actividad: [], intereses: ['arte'], redes: enlacesDeRedes(redes), proyectos: [], productos: [], publicaciones: [], logros: [], avatar: null, bio: 'A rockear', mio: !q.get('otro') });
  window.fetch = async (u, o = {}) => {
    if (!String(u).startsWith('/api/')) return real(u, o);
    const b = o.body ? JSON.parse(o.body) : null; let r = { activo: false };
    if (b && b.accion === 'perfil-editar') { r = leerRedes(b.redes); if (!r.error) { redes = r.redes; r = { activo: true }; } } else if (String(u).includes('publico=')) r = { activo: true, perfil: perfil() };
    return new Response(JSON.stringify(r), { status: r.error ? 400 : 200 });
  };
  history.replaceState(null, '', `?vista=perfil&u=${YO}${q.get('otro') ? '&otro=1' : ''}`);
  await import('/comun/jugador.js');
}
