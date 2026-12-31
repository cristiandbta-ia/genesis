// Redes oficiales del perfil: Instagram y YouTube, las dos opcionales. Las cuentas de niño no tienen.
// En la cuenta solo se guarda el usuario (o el canal); el enlace siempre lo arma Génesis. Nadie comprueba que la cuenta sea suya.
export const REDES = {
  instagram: { nombre: 'Instagram', ejemplo: '@tuusuario', error: 'Instagram: escribe tu usuario o el enlace de tu perfil en instagram.com.' },
  youtube: { nombre: 'YouTube', ejemplo: '@tucanal', error: 'YouTube: escribe el @ de tu canal o su enlace en youtube.com.' },
};
const NO_SON_USUARIOS = ['p', 'reel', 'reels', 'explore', 'stories', 'accounts', 'tv', 'direct', 'about', 'legal', 'developer', 'web', 'share'];
const usuarioInstagram = (x) => { const u = x.replace(/^@/, '').toLowerCase(); return /^[a-z0-9_](?:[a-z0-9._]{0,28}[a-z0-9_])?$/.test(u) && !u.includes('..') && !NO_SON_USUARIOS.includes(u) ? u : null; };
// @canal (admite acentos y otros alfabetos), channel/UC…, c/… o user/…
const canalYouTube = (x) => (/^@[\p{L}\p{N}][\p{L}\p{N}\p{M}._·-]{2,29}$/u.test(x) || /^channel\/UC[\w-]{22}$/.test(x) || /^(c|user)\/[\p{L}\p{N}][\p{L}\p{N}\p{M}._-]{0,99}$/u.test(x) ? x : null);

// Lo que escribió la persona → lo que se guarda. '' si lo dejó vacío; null si no es de esa red.
export function usuarioDeRed(red, valor) {
  const t = String(valor ?? '').trim(); if (!t) return '';
  if (t.length > 200) return null;
  if (!/[/:]/.test(t)) { // solo el usuario; con dominio y sin ruta («instagram.com») no dice de quién es
    if (/\.(com|net|org)$/i.test(t)) return null;
    return red === 'instagram' ? usuarioInstagram(t) : red === 'youtube' ? canalYouTube(t.startsWith('@') ? t : `@${t}`) : null;
  }
  let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`); } catch (_) { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port) return null;
  const sitio = u.hostname.toLowerCase().replace(/^(www|m)\./, '');
  let partes; try { partes = decodeURIComponent(u.pathname).split('/').filter(Boolean); } catch (_) { return null; }
  if (red === 'instagram') return sitio === 'instagram.com' && partes.length === 1 ? usuarioInstagram(partes[0]) : null;
  if (red === 'youtube') return sitio === 'youtube.com' && partes.length ? canalYouTube(partes[0].startsWith('@') ? partes[0] : partes.slice(0, 2).join('/')) : null;
  return null;
}
// Lo que manda el formulario → { redes, error }. Lo vacío se borra.
export function leerRedes(b) {
  const redes = {};
  for (const [red, r] of Object.entries(REDES)) { const u = usuarioDeRed(red, b && b[red]); if (u === null) return { error: r.error }; if (u) redes[red] = u; }
  return { redes };
}
// Lo guardado → lo que se muestra: [{ red, nombre, usuario, url }].
export function enlacesDeRedes(g) {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return [];
  return Object.entries(REDES).map(([red, r]) => {
    const u = typeof g[red] === 'string' ? usuarioDeRed(red, red === 'youtube' && !g[red].startsWith('@') ? `youtube.com/${g[red]}` : g[red]) : null; if (!u) return null;
    return { red, nombre: r.nombre, usuario: red === 'instagram' ? `@${u}` : u.startsWith('@') ? u : r.nombre, valor: u, url: red === 'instagram' ? `https://www.instagram.com/${u}/` : `https://www.youtube.com/${encodeURI(u)}` };
  }).filter(Boolean);
}
