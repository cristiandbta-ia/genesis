// Motor de avatares de Genesis: un jugador de medio cuerpo (cabeza, cuello y torso).
// Se arma por capas: ropa, accesorio de cuello, cara, cabello y sombrero, cada uno con su paleta.
// La configuración es un objeto chico de números (índices) que se guarda en la cuenta;
// sin configuración, el avatar sale de la cuenta (siempre el mismo para la misma persona).

export const PIELES = ['#FFE0C7', '#F5C9A6', '#E8B48C', '#D39B72', '#B97A56', '#9A6240', '#7A4A2E', '#5A3520'];
export const COLORES_PELO = ['#1A1230', '#4A2C1A', '#8A5A2B', '#E8C46A', '#F2F2F2', '#C0392B', '#FF3DCB', '#2EE6E6', '#7CFF4F', '#9B6BFF'];
export const COLORES = ['#7A55B5', '#3B2A6E', '#FF3DCB', '#2EE6E6', '#7CFF4F', '#FFD84A', '#FF8A1F', '#E74C3C', '#2C3E50', '#F3EAFF'];

export const CARAS = ['Alegre', 'Feliz', 'Guiño', 'Brillante', 'Decidido', 'Con lentes', 'Estrella', 'Gatuno', 'Tranquilo', 'Travieso'];
export const CABELLOS = ['Corto', 'Largo', 'Coleta', 'Mohicano', 'Rizado', 'Rapado', 'Flequillo', 'Chongo'];
export const SOMBREROS = ['Ninguno', 'Audífonos', 'Gorra', 'Gorra al revés', 'Gorro de lana', 'Sombrero de mago', 'Banda ninja', 'Corona', 'Orejas de gato'];
export const CUELLOS = ['Ninguno', 'Bufanda', 'Collar', 'Moño', 'Pañoleta', 'Cadena'];
export const ROPAS = ['Sudadera', 'Playera', 'Chamarra', 'Kimono', 'Armadura', 'Overol'];

// Las partes del editor: nombre, clave del estilo, lista de estilos, clave del color y su paleta.
export const PARTES = [
  { id: 'piel', nombre: 'Tono de piel', color: 'piel', paleta: PIELES },
  { id: 'cara', nombre: 'Cara', estilo: 'cara', estilos: CARAS },
  { id: 'cabello', nombre: 'Cabello', estilo: 'cabello', estilos: CABELLOS, color: 'cabelloColor', paleta: COLORES_PELO },
  { id: 'sombrero', nombre: 'Sombrero', estilo: 'sombrero', estilos: SOMBREROS, color: 'sombreroColor', paleta: COLORES },
  { id: 'cuello', nombre: 'Cuello', estilo: 'cuello', estilos: CUELLOS, color: 'cuelloColor', paleta: COLORES },
  { id: 'ropa', nombre: 'Ropa', estilo: 'ropa', estilos: ROPAS, color: 'ropaColor', paleta: COLORES },
  { id: 'luz', nombre: 'Brillo', color: 'luz', paleta: COLORES },
];
const TOPES = { piel: PIELES.length, cara: CARAS.length, cabello: CABELLOS.length, cabelloColor: COLORES_PELO.length, sombrero: SOMBREROS.length, sombreroColor: COLORES.length, cuello: CUELLOS.length, cuelloColor: COLORES.length, ropa: ROPAS.length, ropaColor: COLORES.length, luz: COLORES.length };

function semilla(id) { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; }
// El avatar de siempre de una cuenta que no ha elegido el suyo.
export function avatarInicial(id) {
  const h = semilla(id);
  return { piel: (h >> 7) % 4 + 1, cara: 0, cabello: 0, cabelloColor: [6, 7, 8, 5, 9, 3][h % 6], sombrero: 1, sombreroColor: [2, 3, 4, 5][(h >> 5) % 4], cuello: 0, cuelloColor: 3, ropa: 0, ropaColor: [0, 1, 0, 8][(h >> 3) % 4], luz: [2, 3, 4, 5, 6][(h >> 5) % 5] };
}
// Deja solo números válidos (lo que manda un teléfono se revisa así en el servidor).
export function normalizar(cfg, id = '') {
  const base = avatarInicial(id); const out = {};
  for (const [k, tope] of Object.entries(TOPES)) {
    const v = cfg && Number.isInteger(cfg[k]) ? cfg[k] : base[k];
    out[k] = Math.max(0, Math.min(tope - 1, v));
  }
  return out;
}
export function alAzar(azar = Math.random) {
  const out = {}; for (const [k, tope] of Object.entries(TOPES)) out[k] = Math.floor(azar() * tope); return out;
}

// ---------- Capas ----------
const OSCURO = '#1A1230';
function sombra(hex, f = 0.75) {
  const n = parseInt(hex.slice(1), 16); const c = (s) => Math.round(((n >> s) & 255) * f);
  return `#${((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1)}`;
}

function ropa(tipo, color, luz) {
  const s = sombra(color); const cuerpo = `<path d="M22 140 Q24 98 60 94 Q96 98 98 140 Z" fill="${color}"/>`;
  if (tipo === 0) return `${cuerpo}<path d="M44 96 Q60 110 76 96" stroke="${s}" stroke-width="4" fill="none"/><path d="M52 102 V114 M68 102 V114" stroke="${luz}" stroke-width="2"/><circle cx="52" cy="115" r="2" fill="${luz}"/><circle cx="68" cy="115" r="2" fill="${luz}"/>`;
  if (tipo === 1) return `${cuerpo}<path d="M48 95 Q60 104 72 95" stroke="${s}" stroke-width="3" fill="none"/><rect x="52" y="112" width="16" height="10" rx="2" fill="${luz}" opacity=".85"/>`;
  if (tipo === 2) return `${cuerpo}<path d="M60 98 V140" stroke="${s}" stroke-width="2"/><path d="M46 96 L58 112 L60 98 L62 112 L74 96" fill="${sombra(color, 0.6)}"/><rect x="58" y="114" width="4" height="6" fill="${luz}"/>`;
  if (tipo === 3) return `${cuerpo}<path d="M44 96 L66 132 M76 96 L54 132" stroke="${s}" stroke-width="5"/><path d="M28 128 H92" stroke="${luz}" stroke-width="5"/>`;
  if (tipo === 4) return `${cuerpo}<path d="M30 108 Q60 98 90 108 L90 116 Q60 106 30 116 Z" fill="#C9D3E0" opacity=".9"/><path d="M32 124 Q60 114 88 124" stroke="#C9D3E0" stroke-width="4" fill="none" opacity=".9"/><circle cx="60" cy="104" r="4" fill="${luz}"/>`;
  return `${cuerpo}<rect x="40" y="108" width="40" height="32" rx="4" fill="${sombra(color, 0.8)}"/><path d="M44 96 V110 M76 96 V110" stroke="${sombra(color, 0.6)}" stroke-width="5"/><circle cx="44" cy="110" r="2.5" fill="${luz}"/><circle cx="76" cy="110" r="2.5" fill="${luz}"/>`;
}

function cuello(tipo, color) {
  const s = sombra(color);
  if (tipo === 1) return `<path d="M44 92 Q60 102 76 92 L78 100 Q60 110 42 100 Z" fill="${color}"/><path d="M68 100 L72 124 L64 122 Z" fill="${s}"/>`;
  if (tipo === 2) return `<path d="M48 94 Q60 108 72 94" stroke="${color}" stroke-width="3" fill="none"/><path d="M60 104 L66 111 L60 118 L54 111 Z" fill="${color}" stroke="${s}" stroke-width="1.5"/>`;
  if (tipo === 3) return `<path d="M46 94 L58 100 L46 107 Z M74 94 L62 100 L74 107 Z" fill="${color}" stroke="${s}" stroke-width="1.5"/><circle cx="60" cy="100" r="4" fill="${s}"/>`;
  if (tipo === 4) return `<path d="M46 94 L74 94 L60 114 Z" fill="${color}"/><path d="M46 94 L74 94" stroke="${s}" stroke-width="3"/>`;
  if (tipo === 5) return `<path d="M46 94 Q60 112 74 94" stroke="#FFD84A" stroke-width="4" stroke-dasharray="4 2" fill="none"/><circle cx="60" cy="108" r="5" fill="${color}" stroke="#FFD84A" stroke-width="2"/>`;
  return '';
}

function cabelloAtras(tipo, color) {
  if (tipo === 1) return `<path d="M31 50 Q28 86 36 96 L46 92 L44 60 Z M89 50 Q92 86 84 96 L74 92 L76 60 Z" fill="${color}"/>`;
  if (tipo === 2) return `<circle cx="92" cy="44" r="9" fill="${color}"/><path d="M90 50 Q100 66 94 80" stroke="${color}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  if (tipo === 7) return `<circle cx="60" cy="24" r="11" fill="${color}"/>`;
  return '';
}
function cabelloFrente(tipo, color) {
  const s = sombra(color, 0.8);
  if (tipo === 0 || tipo === 2) return `<path d="M31 56 Q30 24 60 24 Q92 24 89 58 Q84 38 70 36 Q62 46 46 42 Q36 44 31 56 Z" fill="${color}"/>`;
  if (tipo === 1) return `<path d="M31 58 Q28 24 60 23 Q92 24 89 58 Q86 40 74 36 Q60 42 46 36 Q34 40 31 58 Z" fill="${color}"/>`;
  if (tipo === 3) return `<path d="M50 34 Q52 6 60 4 Q68 6 70 34 Q64 30 60 30 Q56 30 50 34 Z" fill="${color}"/><path d="M33 52 Q34 36 46 32 M87 52 Q86 36 74 32" stroke="${s}" stroke-width="2" fill="none"/>`;
  if (tipo === 4) return [[36, 44], [42, 34], [52, 28], [62, 26], [72, 28], [80, 34], [86, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${color}"/>`).join('');
  if (tipo === 5) return `<path d="M33 52 Q32 28 60 28 Q88 28 87 52 Q80 38 60 37 Q40 38 33 52 Z" fill="${color}" opacity=".7"/>`;
  if (tipo === 6) return `<path d="M31 56 Q30 24 60 24 Q90 24 89 56 L89 50 Q84 46 78 50 L72 44 L66 50 L60 44 L54 50 L48 44 L42 50 Q36 46 31 50 Z" fill="${color}"/>`;
  return `<path d="M31 56 Q30 26 60 26 Q90 26 89 56 Q82 40 60 38 Q38 40 31 56 Z" fill="${color}"/>`;
}

function ojos(tipo) {
  const ojo = (x) => `<ellipse cx="${x}" cy="60" rx="4" ry="5" fill="${OSCURO}"/><circle cx="${x + 1.5}" cy="58" r="1.4" fill="#fff"/>`;
  const feliz = (x) => `<path d="M${x - 5} 61 Q${x} 54 ${x + 5} 61" stroke="${OSCURO}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  if (tipo === 'feliz') return feliz(50) + feliz(70);
  if (tipo === 'guino') return ojo(50) + `<path d="M65 60 H75" stroke="${OSCURO}" stroke-width="3" stroke-linecap="round"/>`;
  if (tipo === 'grandes') return [50, 70].map((x) => `<ellipse cx="${x}" cy="60" rx="5.5" ry="7" fill="${OSCURO}"/><circle cx="${x + 2}" cy="57" r="2.2" fill="#fff"/><circle cx="${x - 1.5}" cy="63" r="1" fill="#fff"/>`).join('');
  if (tipo === 'decidido') return ojo(50) + ojo(70) + `<path d="M44 51 L55 54 M76 51 L65 54" stroke="${OSCURO}" stroke-width="3" stroke-linecap="round"/>`;
  if (tipo === 'lentes') return ojo(50) + ojo(70) + `<circle cx="50" cy="60" r="8" stroke="${OSCURO}" stroke-width="2.5" fill="rgba(46,230,230,.15)"/><circle cx="70" cy="60" r="8" stroke="${OSCURO}" stroke-width="2.5" fill="rgba(46,230,230,.15)"/><path d="M58 60 H62" stroke="${OSCURO}" stroke-width="2.5"/>`;
  if (tipo === 'estrella') return [50, 70].map((x) => `<path d="M${x} 54 L${x + 2} 58.5 L${x + 6} 59 L${x + 3} 62 L${x + 4} 66 L${x} 64 L${x - 4} 66 L${x - 3} 62 L${x - 6} 59 L${x - 2} 58.5 Z" fill="#FFD84A" stroke="${OSCURO}" stroke-width="1"/>`).join('');
  if (tipo === 'cerrados') return `<path d="M45 61 Q50 64 55 61 M65 61 Q70 64 75 61" stroke="${OSCURO}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return ojo(50) + ojo(70);
}
function boca(tipo) {
  if (tipo === 'abierta') return `<path d="M51 71 Q60 82 69 71 Z" fill="${OSCURO}"/><path d="M55 76 Q60 79 65 76" stroke="#FF7AB8" stroke-width="3" fill="none"/>`;
  if (tipo === 'gato') return `<path d="M52 72 Q56 76 60 72 Q64 76 68 72" stroke="${OSCURO}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  if (tipo === 'seria') return `<path d="M53 74 H67" stroke="${OSCURO}" stroke-width="3" stroke-linecap="round"/>`;
  if (tipo === 'lengua') return `<path d="M51 72 Q60 80 69 72" stroke="${OSCURO}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M58 76 Q62 84 66 76 Z" fill="#FF7AB8"/>`;
  return `<path d="M51 72 Q60 80 69 72" stroke="${OSCURO}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}
const CARA = [['puntos', 'sonrisa'], ['feliz', 'abierta'], ['guino', 'sonrisa'], ['grandes', 'sonrisa'], ['decidido', 'seria'], ['lentes', 'sonrisa'], ['estrella', 'abierta'], ['feliz', 'gato'], ['cerrados', 'seria'], ['guino', 'lengua']];

function sombrero(tipo, color) {
  const s = sombra(color);
  if (tipo === 1) return `<path d="M30 58 Q28 26 60 22 Q92 26 90 58" stroke="${OSCURO}" stroke-width="5" fill="none"/><rect x="22" y="50" width="12" height="20" rx="5" fill="${OSCURO}"/><rect x="86" y="50" width="12" height="20" rx="5" fill="${OSCURO}"/><rect x="24" y="54" width="8" height="12" rx="3" fill="${color}"/><rect x="88" y="54" width="8" height="12" rx="3" fill="${color}"/>`;
  if (tipo === 2) return `<path d="M29 47 Q28 16 60 16 Q92 16 91 47 Z" fill="${color}"/><path d="M60 45 Q88 40 106 49 Q88 52 60 49 Z" fill="${s}"/><circle cx="60" cy="17" r="3" fill="${s}"/>`;
  if (tipo === 3) return `<path d="M29 47 Q28 16 60 16 Q92 16 91 47 Z" fill="${color}"/><path d="M60 45 Q32 40 14 49 Q32 52 60 49 Z" fill="${s}"/><circle cx="60" cy="17" r="3" fill="${s}"/>`;
  if (tipo === 4) return `<path d="M29 47 Q28 14 60 14 Q92 14 91 47 Z" fill="${color}"/><rect x="27" y="40" width="66" height="10" rx="5" fill="${s}"/><circle cx="60" cy="12" r="7" fill="#F3EAFF"/>`;
  if (tipo === 5) return `<path d="M30 46 Q44 30 56 2 Q60 -2 63 4 Q76 30 90 46 Z" fill="${color}"/><path d="M36 38 Q60 32 84 38" stroke="${s}" stroke-width="4" fill="none"/><path d="M20 47 Q60 34 100 47 Q60 56 20 47 Z" fill="${s}"/><path d="M57 14 L59.5 18.5 L64.5 19 L60.8 22.3 L61.8 27.2 L57 24.8 L52.2 27.2 L53.2 22.3 L49.5 19 L54.5 18.5 Z" fill="#FFD84A"/>`;
  if (tipo === 6) return `<path d="M32 44 Q60 35 88 44 L88 52 Q60 43 32 52 Z" fill="${color}"/><rect x="50" y="40" width="20" height="10" rx="2" fill="#C9D3E0" stroke="${s}" stroke-width="1.5"/><path d="M56 45 H64" stroke="${OSCURO}" stroke-width="1.5"/><path d="M90 48 Q100 52 98 64 M90 50 Q104 50 106 60" stroke="${color}" stroke-width="3" fill="none"/>`;
  if (tipo === 7) return `<path d="M38 36 L40 16 L50 28 L60 12 L70 28 L80 16 L82 36 Z" fill="#FFD84A" stroke="#C9A227" stroke-width="1.5"/><circle cx="60" cy="27" r="3" fill="${color}"/><circle cx="46" cy="31" r="2" fill="${color}"/><circle cx="74" cy="31" r="2" fill="${color}"/>`;
  if (tipo === 8) return `<path d="M34 38 L36 12 L54 28 Z M86 38 L84 12 L66 28 Z" fill="${color}"/><path d="M38 32 L39 18 L49 27 Z M82 32 L81 18 L71 27 Z" fill="#FF7AB8"/>`;
  return '';
}

// Dibuja el avatar completo. cfg: la configuración (o null para el de la cuenta). id: la cuenta.
export function avatarSVG(cfg, id = '') {
  const c = normalizar(cfg, id); const h = semilla(id);
  const piel = PIELES[c.piel]; const pelo = COLORES_PELO[c.cabelloColor]; const luz = COLORES[c.luz];
  const [o, b] = CARA[c.cara];
  const tapa = [2, 3, 4, 5].includes(c.sombrero); // gorras, gorro y mago cubren la parte de arriba del cabello
  return `<svg viewBox="0 0 120 140" aria-hidden="true">
<defs><radialGradient id="aura${h}${c.luz}" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="${luz}" stop-opacity=".45"/><stop offset="1" stop-color="${luz}" stop-opacity="0"/></radialGradient></defs>
<circle cx="60" cy="62" r="58" fill="url(#aura${h}${c.luz})"/>
${tapa ? `<clipPath id="bajo${h}"><rect x="0" y="40" width="120" height="100"/></clipPath><g clip-path="url(#bajo${h})">${cabelloAtras(c.cabello, pelo)}</g>` : cabelloAtras(c.cabello, pelo)}
${ropa(c.ropa, COLORES[c.ropaColor], luz)}
<rect x="52" y="82" width="16" height="14" fill="${piel}"/><rect x="52" y="82" width="16" height="5" fill="${sombra(piel, 0.85)}"/>
${cuello(c.cuello, COLORES[c.cuelloColor])}
<ellipse cx="60" cy="58" rx="27" ry="29" fill="${piel}"/>
<ellipse cx="33" cy="60" rx="4" ry="6" fill="${piel}"/><ellipse cx="87" cy="60" rx="4" ry="6" fill="${piel}"/>
${tapa ? `<g clip-path="url(#bajo${h})">${cabelloFrente(c.cabello, pelo)}</g>` : cabelloFrente(c.cabello, pelo)}
${ojos(o)}${boca(b)}
<circle cx="43" cy="69" r="4" fill="#FF7AB8" opacity=".4"/><circle cx="77" cy="69" r="4" fill="#FF7AB8" opacity=".4"/>
${sombrero(c.sombrero, COLORES[c.sombreroColor])}
</svg>`;
}
