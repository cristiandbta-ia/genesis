// Texto de la conexión: «En línea» o «Última conexión: hace 5 horas». Minutos si es menos de una hora, horas si es menos de un día, días si es menos de una semana
// y semanas si es menos de un mes. Después, «hace más de un mes».
const son = (n, uno, varios) => `hace\u00a0${n}\u00a0${n === 1 ? uno : varios}`;
export function hace(ms) {
  const min = Math.max(1, Math.floor(ms / 60e3)); if (min < 60) return son(min, 'minuto', 'minutos');
  const h = Math.floor(min / 60); if (h < 24) return son(h, 'hora', 'horas');
  const d = Math.floor(h / 24); if (d < 7) return son(d, 'día', 'días');
  return d < 30 ? son(Math.floor(d / 7), 'semana', 'semanas') : 'hace más de un\u00a0mes';
}
// linea: { enLinea, visto } (con hora), { fecha } (cuentas de las que solo se sabe el día) u { oculta }. «» si no hay nada que decir.
export function textoConexion(linea, ahora = new Date()) {
  if (!linea || linea.oculta) return '';
  if (linea.enLinea) return 'En línea';
  if (linea.visto && Number.isFinite(Date.parse(linea.visto))) return `Última conexión: ${hace(ahora - Date.parse(linea.visto))}`;
  if (!linea.fecha) return '';
  const dia = (d) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60e3) / 864e5); const dias = dia(ahora) - dia(new Date(`${linea.fecha}T12:00:00`));
  return `Última conexión: ${dias <= 0 ? 'hoy' : hace(dias * 864e5)}`;
}
