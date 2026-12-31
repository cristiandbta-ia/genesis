// Todo lo que una cuenta puede poner en la repisa de su perfil y que no está en su estado: calabazas de Querencia, trofeos de Persever Z
// y las imágenes que compró en el Bazar. Un juego nuevo con premios para el perfil se suma aquí.
import { decorativosDe } from './querencia.js';
import { trofeosDe } from './rutaneon.js';
import { obrasDe } from './arte.js';
export const coleccionDe = async (uid) => (await Promise.all([trofeosDe(uid), decorativosDe(uid), obrasDe(uid)])).flat();
