// Perfil en 3D: el dibujo plano sigue siendo la base, la muestra no toca la cuenta y todo usa el mismo three.js del sitio.
import { readFileSync, readdirSync } from 'node:fs';
const ok = (c, m) => { if (!c) throw new Error(m); };
const lee = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const modulos = readdirSync(new URL('../comun/perfil3d/', import.meta.url)).filter((f) => f.endsWith('.js'));
const todo = modulos.map((f) => lee(`comun/perfil3d/${f}`)).join('\n');

// Se carga aparte: ninguna página espera al 3D, y sin WebGL 2 no se descarga nada.
const tarjeta = lee('comun/perfil-gamer.js');
ok(!/^import .*perfil3d/m.test(tarjeta), 'la tarjeta no debe importar el 3D de entrada');
ok(/import\('\.\/perfil3d\/escena\.js'\)/.test(tarjeta) && /typeof WebGL2RenderingContext === 'undefined'/.test(tarjeta), 'el 3D entra después y solo con WebGL 2');
ok(/svg\(avatarSVG\(p\.avatar, p\.id\), 'gamer-avatar'\)/.test(tarjeta), 'el dibujo plano va siempre primero');

// El alebrije es prestado: un solo interruptor, para todos, y nada llega al servidor ni a la cuenta.
ok(/const ALEBRIJE_PRESTADO = true;/.test(tarjeta) && /mascota: ALEBRIJE_PRESTADO/.test(tarjeta), 'todos llevan el alebrije prestado, con un interruptor');
ok(!/alebrije/i.test(readdirSync(new URL('../api/_lib/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => lee(`api/_lib/${f}`)).join('')), 'el servidor no guarda alebrijes');
ok(!/\bfetch\(|\/api\/|XMLHttpRequest|sendBeacon/.test(todo), 'el 3D no debe llamar al servidor');

// Las piezas y los colores salen de comun/avatar.js; el personaje no trae listas propias.
ok(/from '\.\.\/avatar\.js'/.test(lee('comun/perfil3d/personaje.js')), 'las paletas vienen de avatar.js');

// Un solo three.js para todo el sitio, y todo lo que se importa existe.
const URL3 = /https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^'"]+/g;
const mia = [...new Set(todo.match(URL3))]; ok(mia.length === 1, 'una sola dirección de three.js');
ok(lee('multi/ajedrez/index.html').includes(mia[0]) || readdirSync(new URL('../multi/ajedrez/', import.meta.url)).some((f) => f.endsWith('.js') && lee(`multi/ajedrez/${f}`).includes(mia[0])), 'es el mismo three.js del ajedrez');
for (const f of modulos) for (const [, r] of lee(`comun/perfil3d/${f}`).matchAll(/(?:from|import\()\s*'(\.\/[^']+)'/g)) ok(modulos.includes(r.slice(2)), `${f} importa ${r}, que no existe`);
console.log(`Perfil en 3D: ${modulos.length} módulos, ${Math.round(todo.length / 1024)} KB, bien.`);
