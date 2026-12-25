// Todo lo que una cuenta puede poner en la repisa de su perfil y que viene de un juego: calabazas de Querencia y trofeos de Persever Z.
// Un juego nuevo con premios para el perfil se suma aquí.
import { decorativosDe } from './querencia.js';
import { trofeosDe } from './rutaneon.js';
export const coleccionDe = async (uid) => (await Promise.all([trofeosDe(uid), decorativosDe(uid)])).flat();
