// Redes sociales del perfil: hasta 5 enlaces https que el jugador quiera mostrar. Las cuentas de niño no tienen.
export const MAX_REDES = 5;
const CONOCIDAS = [
  ['youtube.com', 'YouTube'], ['youtu.be', 'YouTube'], ['tiktok.com', 'TikTok'], ['instagram.com', 'Instagram'],
  ['x.com', 'X'], ['twitter.com', 'X'], ['twitch.tv', 'Twitch'], ['kick.com', 'Kick'], ['facebook.com', 'Facebook'],
  ['threads.net', 'Threads'], ['discord.gg', 'Discord'], ['discord.com', 'Discord'], ['bsky.app', 'Bluesky'], ['github.com', 'GitHub'], ['itch.io', 'itch.io'],
];
// Nombre que se muestra según el sitio (si no se conoce, el dominio).
export function nombreRed(url) {
  try {
    const h = new URL(url).hostname.toLowerCase().replace(/^www\.|^m\./, '');
    const c = CONOCIDAS.find(([d]) => h === d || h.endsWith(`.${d}`));
    return c ? c[1] : h;
  } catch (_) { return 'Enlace'; }
}
// Solo https, sin usuario ni contraseña en el enlace, sin repetir; máximo 5.
export function normalizarRedes(lista) {
  const fuera = new Set();
  return (Array.isArray(lista) ? lista : []).map((x) => String(x || '').trim()).filter(Boolean).map((x) => (/^[a-z]+:\/\//i.test(x) ? x : `https://${x}`))
    .filter((x) => {
      try {
        const u = new URL(x);
        if (u.protocol !== 'https:' || u.username || u.password || !u.hostname.includes('.') || x.length > 200) return false;
        const k = u.href.replace(/\/$/, ''); if (fuera.has(k)) return false; fuera.add(k); return true;
      } catch (_) { return false; }
    }).map((x) => new URL(x).href).slice(0, MAX_REDES);
}
