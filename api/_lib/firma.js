import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

const secreto = () => process.env.RETO_SECRETO || '';
export const hayServidorDeFirma = () => secreto().length >= 32;

export function hoy(zona = 'America/Mexico_City') {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const b64 = (s) => Buffer.from(s).toString('base64url');
// Huella de un código (40 letras): no deja volver al código original.
export const huella = (texto) => createHmac('sha256', secreto() || process.env.SUPABASE_SERVICE_ROLE_KEY || 'genesis').update(String(texto)).digest('hex').slice(0, 40);
const firmaDe = (datos) => createHmac('sha256', secreto()).update(datos).digest('base64url');

const marcaDe = (id) => (id ? huella(`partida:${id}`).slice(0, 16) : id === undefined ? undefined : '');
// ¿Esta partida se pidió desde esa cuenta? Las firmadas antes de que se anotara la cuenta no dicen de quién son y se aceptan.
export const esSuya = (t, id) => t.u === undefined || t.u === marcaDe(id);

// Semilla firmada para una partida. modo 'reto' (moneda dorada, 10 min) o 'libre' (30 min).
// v: versión de las reglas con que se juega. u: de qué cuenta es la partida ('' si es de un invitado, sin dato si no se dice).
// Las partidas sin límite de tiempo tienen más plazo para enviarse.
export function emitirPartida(juego, modo = 'reto', version = 1, plazoExtra = 0, cuenta = undefined) {
  const minutos = (modo === 'reto' ? 10 : 30) + plazoExtra;
  const cuerpo = { j: juego, m: modo, v: version, s: randomInt(1, 2 ** 31 - 1), f: hoy(), u: marcaDe(cuenta), exp: Date.now() + minutos * 60 * 1000 };
  const datos = b64(JSON.stringify(cuerpo));
  return { token: `${datos}.${firmaDe(datos)}`, semilla: cuerpo.s, fecha: cuerpo.f, juego, modo, version };
}

export function leerPartida(token) {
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
