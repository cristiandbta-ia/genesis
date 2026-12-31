// Reglas del Buzón de cartas, iguales en el teléfono y en el servidor. Los topes por día los cuida la base (supabase/cartas.sql).
export const LIMITES = { min: 10, max: 2000, imagenes: 3, peso: 1024 * 1024, lado: 2000, porDia: 5 };
// Quita lo invisible (controles y marcas que voltean el texto), conserva los renglones y junta los vacíos.
export const limpiarTexto = (t) => String(t || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, (c) => (c === '\t' ? ' ' : '')).replace(/\n{3,}/g, '\n\n').trim();
// Qué es el archivo por dentro, según sus primeros bytes.
export const tipoDe = (b) => (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'png' : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : null);
export const nombreSirve = (n) => /\.(png|jpe?g)$/i.test(String(n || ''));
