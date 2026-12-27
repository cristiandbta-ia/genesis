// Dibujo de una calabaza del concurso con su medalla: el tamaño de la calabaza va con su clase
// y la medalla lleva el lugar que ganó. Lo usan el juego (la bolsa) y Genesis (Bazar, repisa del perfil).
const ESCALA = { pequena: .58, mediana: .7, grande: .8, gigante: .9, enorme: .98, magnifica: 1.06 };
export const NOMBRE_CLASE = { pequena: 'pequeña', mediana: 'mediana', grande: 'grande', gigante: 'gigante', enorme: 'enorme', magnifica: 'magnífica' };
// Color de la medalla: oro del 1º al 3º, plata del 4º al 10º, morado del 91º al 100º y bronce el resto.
export const colorMedalla = (l) => (l <= 3 ? '#f2c14e' : l <= 10 ? '#cfd6dc' : l > 90 ? '#9b7fd1' : '#d0905a');

export function calabazaSVG({ lugar = 50, clase = 'mediana' } = {}, tam = 64) {
  const l = Math.max(1, Math.min(100, Math.round(Number(lugar)) || 50));
  const k = ESCALA[clase] || .7, magnifica = clase === 'magnifica';
  const c1 = magnifica ? '#f5a623' : '#f28c28', c2 = magnifica ? '#ffc04d' : '#f7a046', borde = '#b3561a';
  // La calabaza se apoya en el suelo (y = 58) y crece hacia arriba según su clase.
  const r1 = (x) => Math.round(x * 10) / 10;
  const cx = 27, piso = 58, alto = r1(34 * k), ancho = r1(22 * k), cy = r1(piso - alto / 2);
  const brillo = magnifica ? `<g fill="#fff6c2"><path d="M8 12 l1.4 3 3 1.4 -3 1.4 -1.4 3 -1.4 -3 -3 -1.4 3 -1.4z"/><path d="M45 8 l1 2.2 2.2 1 -2.2 1 -1 2.2 -1 -2.2 -2.2 -1 2.2 -1z"/></g>` : '';
  return `<svg viewBox="0 0 64 64" width="${tam}" height="${tam}" role="img" aria-label="Calabaza ${NOMBRE_CLASE[clase] || ''}, ${l}º lugar">` +
    `<ellipse cx="${cx}" cy="${piso + 1}" rx="${r1(ancho * 1.1)}" ry="3" fill="rgba(0,0,0,.18)"/>` +
    `<ellipse cx="${r1(cx - ancho * .45)}" cy="${cy}" rx="${r1(ancho * .62)}" ry="${r1(alto / 2)}" fill="${c1}" stroke="${borde}" stroke-width="1.2"/>` +
    `<ellipse cx="${r1(cx + ancho * .45)}" cy="${cy}" rx="${r1(ancho * .62)}" ry="${r1(alto / 2)}" fill="${c1}" stroke="${borde}" stroke-width="1.2"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r1(ancho * .52)}" ry="${r1(alto / 2 + .5)}" fill="${c2}" stroke="${borde}" stroke-width="1.2"/>` +
    `<path d="M${cx} ${r1(cy - alto / 2 + 1)} q1 -6 5 -8" stroke="#5f8a2a" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M${cx + 2} ${r1(cy - alto / 2 - 3)} q6 -4 9 1 q-5 3 -9 -1z" fill="#7fb03a"/>` + brillo +
    // Medalla abajo a la derecha, con su listón; en tamaños chicos (repisa) crece para que el lugar se lea.
    (tam < 56
      ? `<path d="M44 22 L49 34 L54 22" stroke="#c0392b" stroke-width="5" fill="none"/><circle cx="48" cy="47" r="15" fill="${colorMedalla(l)}" stroke="#7a5a2a" stroke-width="2"/>` +
        `<text x="48" y="52.5" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${l >= 100 ? 11 : 15}" font-weight="900" fill="#3b2a1f">${l}º</text></svg>`
      : `<path d="M46 30 L50 40 L54 30" stroke="#c0392b" stroke-width="4" fill="none"/><circle cx="50" cy="48" r="11" fill="${colorMedalla(l)}" stroke="#7a5a2a" stroke-width="1.6"/>` +
        `<text x="50" y="52" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${l >= 100 ? 8 : 10}" font-weight="800" fill="#3b2a1f">${l}º</text></svg>`);
}

// Texto de la pieza: cuánto mide, quién la cultivó y en qué lugar quedó.
export function descripcionCalabaza({ lugar, altura, clase, concurso, granjero, granja } = {}) {
  const c = NOMBRE_CLASE[clase] ? ` ${NOMBRE_CLASE[clase]}` : '';
  return `Calabaza${c} de ${altura} cm${granjero ? `, cultivada por ${granjero}` : ''}${granja ? ` en la granja «${granja}»` : ''}. ${lugar}º lugar${concurso ? ` del concurso #${concurso}` : ''} de Querencia.`;
}
