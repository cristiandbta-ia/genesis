import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

const secreto = () => process.env.RETO_SECRETO || '';
export const hayServidorDeFirma = () => secreto().length >= 32;

export function hoy(zona = 'America/Mexico_City') {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const b64 = (s) => Buffer.from(s).toString('base64url');
const firmaDe = (datos) => createHmac('sha256', secreto()).update(datos).digest('base64url');

export function emitirReto(juego) {
  const cuerpo = { j: juego, s: randomInt(1, 2 ** 31 - 1), f: hoy(), exp: Date.now() + 10 * 60 * 1000 };
  const datos = b64(JSON.stringify(cuerpo));
  return { token: `${datos}.${firmaDe(datos)}`, semilla: cuerpo.s, fecha: cuerpo.f };
}

export function leerReto(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [datos, firma] = token.split('.');
  const esperada = Buffer.from(firmaDe(datos));
  const recibida = Buffer.from(firma || '');
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;
  try {
    const cuerpo = JSON.parse(Buffer.from(datos, 'base64url').toString());
    if (Date.now() > cuerpo.exp) return null;
    return cuerpo;
  } catch { return null; }
}
