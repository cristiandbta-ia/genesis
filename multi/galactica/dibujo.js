import { ANCHO, ALTO, CARRILES, NAVE_Y, PISO_Y, CARGA_ESCUDO, REPARA, xCarril } from './sim.js';
import { brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { musica } from '../../comun/musica.js';

const COLOR = ['#FF3DCB', '#2EE6E6', '#7CFF4F', '#FF8A1F'];

// Una nave: casco en flecha, alas, cabina y la llama del motor (todas con el color de su piloto).
function nave(g, x, y, col, v, t, mia) {
  g.save(); g.translate(x, y);
  if (v.averiada) { g.globalAlpha = 0.45; g.rotate(0.35); }
  if (!v.averiada) { brillo(g, '#FFB347', 14); g.fillStyle = '#FFB347'; const l = 8 + ((t >> 2) % 3) * 3; g.beginPath(); g.moveTo(-6, 16); g.lineTo(0, 16 + l); g.lineTo(6, 16); g.fill(); sinBrillo(g); }
  brillo(g, col, mia ? 20 : 10);
  g.fillStyle = v.golpe % 4 > 1 ? '#FFFFFF' : col;
  g.beginPath(); g.moveTo(0, -26); g.lineTo(9, -6); g.lineTo(24, 10); g.lineTo(24, 16); g.lineTo(8, 12); g.lineTo(5, 18); g.lineTo(-5, 18); g.lineTo(-8, 12); g.lineTo(-24, 16); g.lineTo(-24, 10); g.lineTo(-9, -6); g.closePath(); g.fill();
  sinBrillo(g);
  g.fillStyle = '#0B0614'; g.beginPath(); g.ellipse(0, -6, 4, 8, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-1, -9, 1.5, 3, 0, 0, 7); g.fill();
  g.restore();
}

function roca(g, r, C) {
  const x = xCarril(r.c); const t = r.grande ? 34 : 11 + r.max * 4;
  g.save(); g.translate(x, r.y);
  brillo(g, r.grande ? '#FF5A3D' : C.a3, r.grande ? 18 : 8);
  g.fillStyle = r.golpe ? '#FFFFFF' : r.grande ? '#8A3A2A' : '#6B4A3A';
  g.beginPath();
  const puntas = r.grande ? 11 : 8;
  for (let k = 0; k < puntas; k += 1) { const a = (k / puntas) * Math.PI * 2; const rr = t * (0.82 + ((k * 37 + r.max * 13) % 7) / 30); (k ? g.lineTo : g.moveTo).call(g, Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fill(); sinBrillo(g);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.arc(-t * 0.3, -t * 0.2, t * 0.22, 0, 7); g.arc(t * 0.35, t * 0.25, t * 0.16, 0, 7); g.fill();
  if (r.max > 1) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(-t, t + 6, t * 2, 4); g.fillStyle = r.grande ? '#FF5A3D' : C.a3; g.fillRect(-t, t + 6, (t * 2 * r.hp) / r.max, 4); }
  g.restore();
}

export function dibujar(g, e, C, f, yo = 0, nombres = []) {
  const t = e.paso;
  const cielo = g.createLinearGradient(0, 0, 0, ALTO); cielo.addColorStop(0, '#05030C'); cielo.addColorStop(1, e.lluvia > 0 ? '#2A0A14' : '#120826');
  g.fillStyle = cielo; g.fillRect(0, 0, ANCHO, ALTO);
  // Estrellas en tres capas que se mueven a distinta velocidad.
  for (let k = 0; k < 60; k += 1) { const capa = 1 + (k % 3); g.fillStyle = capa === 3 ? '#F3EAFF' : capa === 2 ? '#9A86C8' : '#4A3A70'; g.fillRect((k * 97) % ANCHO, (k * 53 + t * capa * 0.6) % ALTO, capa === 3 ? 2 : 1, capa === 3 ? 2 : 1); }
  // Carriles muy suaves para saber dónde está cada quien.
  for (let c = 1; c < CARRILES; c += 1) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect((ANCHO / CARRILES) * c, 0, 1, PISO_Y); }
  // La Galactica, nave nodriza, abajo.
  const dano = 1 - e.base / e.baseMax;
  g.fillStyle = '#2A2140'; g.beginPath(); g.moveTo(0, PISO_Y + 6); g.lineTo(40, PISO_Y - 4); g.lineTo(ANCHO - 40, PISO_Y - 4); g.lineTo(ANCHO, PISO_Y + 6); g.lineTo(ANCHO, ALTO); g.lineTo(0, ALTO); g.closePath(); g.fill();
  g.fillStyle = '#3B2F5C'; g.fillRect(0, PISO_Y + 10, ANCHO, 6);
  for (let k = 0; k < 14; k += 1) { g.fillStyle = (k * 7 + (t >> 4)) % 5 < 2 + Math.round(dano * 3) && dano > 0.4 ? '#FF5A3D' : '#7CFFD8'; g.fillRect(14 + k * 25, PISO_Y + 24, 10, 4); }
  brillo(g, dano > 0.6 ? '#FF5A3D' : C.a2, 10); g.fillStyle = dano > 0.6 ? '#FF5A3D' : C.a2; g.fillRect(0, PISO_Y - 6, ANCHO, 2); sinBrillo(g);
  texto(g, C, f, 'GALACTICA', ANCHO / 2, PISO_Y + 32, C.suave, 11);
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(ANCHO / 2 - 60, ALTO - 14, 120, 6);
  g.fillStyle = dano > 0.6 ? '#FF5A3D' : C.acento; g.fillRect(ANCHO / 2 - 60, ALTO - 14, (120 * e.base) / e.baseMax, 6);
  // Meteoros, disparos y chispas.
  for (const r of e.rocas) roca(g, r, C);
  for (const b of e.balas) {
    const col = COLOR[b.j % 4]; brillo(g, b.equipo ? '#FFFFFF' : col, b.equipo ? 16 : 8);
    g.fillStyle = b.equipo ? '#FFFFFF' : col; g.fillRect(xCarril(b.c) - (b.equipo ? 3 : 2), b.y - 10, b.equipo ? 6 : 4, 16); sinBrillo(g);
  }
  for (const s of e.chispas) { g.globalAlpha = s.vida / 24; g.fillStyle = s.vida > 12 ? '#FFD84A' : '#FF8A1F'; g.fillRect(s.x - 2, s.y - 2, 4, 4); } g.globalAlpha = 1;
  // Naves de todos, con el nombre encima y la barra de reparación de las averiadas.
  // Si varias naves comparten carril, se acomodan una junto a otra (más chicas) para que se vean todas.
  const grupo = {}; e.naves.forEach((v, j) => { (grupo[v.c] = grupo[v.c] || []).push(j); });
  e.naves.forEach((nv, j) => {
    let v = nv; const mia = j === yo; const lista = grupo[v.c]; const k = lista.indexOf(j); const m = lista.length;
    const x = v.x + (m > 1 ? (k - (m - 1) / 2) * 15 : 0); const esc = m > 1 ? 0.7 : 1;
    g.save(); g.translate(x, NAVE_Y); g.scale(esc, esc); nave(g, 0, 0, COLOR[j % 4], v, t + j * 3, mia); g.restore();
    v = { ...v, x }; const ny = NAVE_Y - 46 - (m > 1 ? k * 11 : 0);
    if (v.escudo > 0 && !v.averiada) { brillo(g, C.a2, 16); g.strokeStyle = C.a2; g.globalAlpha = v.escudo < 40 && (t >> 2) % 2 ? 0.3 : 0.9; g.lineWidth = 2.5; g.beginPath(); g.arc(v.x, NAVE_Y - 2, 30, 0, 7); g.stroke(); g.globalAlpha = 1; sinBrillo(g); }
    texto(g, C, f, mia ? 'TÚ' : (nombres[j] || `J${j + 1}`).slice(0, 6), v.x, ny, mia ? '#FFFFFF' : COLOR[j % 4], 10);
    if (v.averiada) {
      texto(g, C, f, 'AVERIADA', v.x, NAVE_Y + 22, C.a3, 10);
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(v.x - 22, NAVE_Y + 36, 44, 4); g.fillStyle = C.acento; g.fillRect(v.x - 22, NAVE_Y + 36, (44 * v.reparando) / REPARA, 4);
    } else for (let k = 0; k < v.casco; k += 1) { g.fillStyle = COLOR[j % 4]; g.fillRect(v.x - 10 + k * 8, NAVE_Y + 24, 5, 5); }
  });
  // Marcador y tu estado.
  texto(g, C, f, String(e.puntos), 12, 10, C.acento, 20, 'left');
  texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO / 2, 12, C.a2, 14);
  const v = e.naves[Math.min(yo, e.n - 1)];
  texto(g, C, f, v.carga === 0 ? 'ESCUDO LISTO' : 'ESCUDO…', ANCHO - 12, 12, v.carga === 0 ? C.acento : C.suave, 11, 'right');
  if (v.carga > 0) { g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(ANCHO - 90, 28, 78, 3); g.fillStyle = C.a2; g.fillRect(ANCHO - 90, 28, 78 * (1 - v.carga / CARGA_ESCUDO), 3); }
  if (e.lluvia > 0) { const a = (t >> 3) % 2; texto(g, C, f, '¡LLUVIA DE METEOROS!', ANCHO / 2, 40, a ? '#FF5A3D' : '#FFD84A', 16); }
  const rota = e.naves.findIndex((o, k) => k !== yo && o.averiada);
  if (!v.averiada && rota >= 0) texto(g, C, f, `Ponte en el carril de ${nombres[rota] || `J${rota + 1}`} para repararla`, ANCHO / 2, 64, C.a3, 12);
  if (v.averiada) texto(g, C, f, 'Tu nave está averiada: un compañero puede repararla', ANCHO / 2, 64, C.a3, 12);
  if (t < 240) {
    texto(g, C, f, 'Tu nave dispara sola: muévete', ANCHO / 2, 250, C.tinta, 15);
    texto(g, C, f, 'Juntos en un carril = rayo doble', ANCHO / 2, 274, '#FFFFFF', 15);
    texto(g, C, f, 'Protejan a la Galactica', ANCHO / 2, 298, C.a2, 15);
  }
}

// Sonido: acompañamiento que se intensifica con el nivel y en la lluvia; golpes de taiko al romper meteoros.
const PULSO = 30;
export function sonar(e, audio, yo = 0) {
  const M = musica(audio); if (!M) return;
  const paso = e.paso - 1; const numero = Math.floor(paso / PULSO);
  if (e.oir !== 'oficial' && paso >= 0 && paso % PULSO === 0) M.pulso(numero, 120, Math.min(3, e.nivel - 1 + (e.lluvia > 0 ? 1 : 0)), e.lluvia > 0);
  for (const ev of e.eventos || []) {
    const pan = ev.c !== undefined ? (ev.c - 2.5) * 0.25 : 0;
    if (ev.tipo === 'boom') M.nota('taiko', ev.equipo ? 0 : 2, numero, ev.j === yo ? 'exacto' : 'bien', pan);
    else if (ev.tipo === 'grande') { M.nota('taiko', 0, numero, 'exacto', pan); M.efecto('estrella', numero, pan); }
    else if (ev.tipo === 'lluvia') M.efecto('seccion', numero);
    else if (ev.tipo === 'reparada') M.efecto('larga', numero);
    else if ((ev.tipo === 'golpe' || ev.tipo === 'averiada') && ev.j === yo) M.efecto('cortada', numero);
    else if (ev.tipo === 'nodriza') M.efecto('fallo', numero, pan);
    else if (ev.tipo === 'escudo' && ev.j === yo) M.efecto('moneda', numero);
  }
  if (e.fin) M.efecto('fin', numero);
}
