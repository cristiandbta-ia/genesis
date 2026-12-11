// Genesis · piezas de dibujo compartidas por las máquinas (solo navegador).
export const ANCHO = 360, ALTO = 640;
export function fondo(g, C) { g.fillStyle = C.fondo; g.fillRect(0, 0, ANCHO, ALTO); }
export function brillo(g, color, n = 10) { g.shadowColor = color; g.shadowBlur = n; }
export function sinBrillo(g) { g.shadowBlur = 0; }
export function puntos(g, C, f, n) {
  g.font = `22px ${f}`; g.textBaseline = 'top'; g.textAlign = 'left';
  g.fillStyle = C.acento; g.fillText(String(n), 14, 14);
}
export function cuadros(g, color, n) { g.fillStyle = color; for (let v = 0; v < n; v += 1) g.fillRect(ANCHO - 26 - v * 22, 18, 14, 14); }
export function texto(g, C, f, t, x, y, color, tam = 14, alinear = 'center') {
  g.font = `${tam}px ${f}`; g.textBaseline = 'top'; g.textAlign = alinear; g.fillStyle = color || C.tinta; g.fillText(t, x, y); g.textAlign = 'left';
}
