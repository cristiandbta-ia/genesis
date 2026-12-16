#!/usr/bin/env node
// Genesis · programa de comandos del kit privado para desarrolladores.
// Uso (desde la raíz del repositorio):
//   node kit/genesis-kit.mjs guia                      muestra la guía
//   node kit/genesis-kit.mjs nuevo <id> "<Nombre>"     crea juegos/<id>/ desde la plantilla
//   node kit/genesis-kit.mjs probar <id>               revisa que el juego cumple las reglas
//   node kit/genesis-kit.mjs ficha <id>                arma la ficha para «Iniciar una idea» en la Incubadora
// No publica nada, no usa la red y no toca la base de datos.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { probar, informe, infoDe } from './probador.mjs';

export const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const KIT = join(RAIZ, 'kit');
// Géneros que acepta la Incubadora (api/incubadora.js).
export const GENEROS = ['Arcade', 'Acción', 'Aventura', 'Plataformas', 'Puzzle', 'Ritmo', 'Estrategia', 'Deportes', 'Carreras', 'RPG', 'Simulación', 'Narrativo', 'Multijugador', 'Otro'];

export const guia = () => readFileSync(join(KIT, 'GUIA.md'), 'utf8');
const variable = (id) => id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
export const idValido = (id) => /^[a-z][a-z0-9-]{1,23}$/.test(id || '');

// Lo que hay que agregar a mano para que el salón y el servidor conozcan el juego.
export function pasosRegistro(id, entrada) {
  const v = variable(id);
  return [
    `1. juegos/catalogo.js: agrega a JUEGOS esta entrada:\n  ${JSON.stringify(entrada)},`,
    `2. api/_lib/juegos.js: agrega\n  import * as ${v} from '../../juegos/${id}/sim.js';\n  y suma ${id === v ? v : `'${id}': ${v}`} a SIMS y ${id === v ? id : `'${id}'`}: { 1: ${v} } a VERSIONES.`,
    `3. Prueba: node kit/genesis-kit.mjs probar ${id}  y  npm run probar`,
    '4. Juega en la vista previa (rama de tu avance). Nada pasa a main sin el sí de Cristian.',
  ].join('\n');
}

export function nuevo(id, nombre, genero = 'Arcade') {
  if (!idValido(id)) throw new Error('El id va en minúsculas, con números o guiones, de 2 a 24 letras y sin acentos. Ej.: esquiva-neon');
  if (!nombre || nombre.length > 24) throw new Error('Ponle un nombre corto al juego (hasta 24 letras).');
  if (!GENEROS.includes(genero)) throw new Error(`Género: uno de ${GENEROS.join(', ')}.`);
  const destino = join(RAIZ, 'juegos', id);
  if (existsSync(destino)) throw new Error(`Ya existe juegos/${id}. Elige otro id.`);
  mkdirSync(destino, { recursive: true });
  const sim = readFileSync(join(KIT, 'plantilla/sim.js'), 'utf8').replace("export const ID = 'plantilla'", `export const ID = '${id}'`);
  writeFileSync(join(destino, 'sim.js'), sim);
  writeFileSync(join(destino, 'dibujo.js'), readFileSync(join(KIT, 'plantilla/dibujo.js'), 'utf8'));
  // La página sale de una máquina actual (Torre), con la barra de arriba de hoy.
  const pagina = readFileSync(join(RAIZ, 'juegos/torre/index.html'), 'utf8')
    .replace(/data-juego="torre"/g, `data-juego="${id}"`).replace(/TORRE/g, nombre.toUpperCase()).replace(/Torre/g, nombre);
  writeFileSync(join(destino, 'index.html'), pagina);
  const entrada = { ...JSON.parse(readFileSync(join(KIT, 'plantilla/catalogo.json'), 'utf8')), id, nombre, genero };
  // Copia de la entrada mientras no está en el catálogo: la usan «probar» y «ficha».
  writeFileSync(join(destino, 'catalogo.json'), `${JSON.stringify(entrada, null, 2)}\n`);
  return { carpeta: `juegos/${id}`, archivos: ['sim.js', 'dibujo.js', 'index.html', 'catalogo.json'], entrada, pasos: pasosRegistro(id, entrada) };
}

export async function probarJuego(objetivo) {
  const ruta = objetivo.includes('/') ? objetivo : `juegos/${objetivo}`;
  const plantilla = resolve(RAIZ, ruta) === join(KIT, 'plantilla');
  const id = ruta.split('/').filter(Boolean).pop();
  const info = plantilla ? JSON.parse(readFileSync(join(KIT, 'plantilla/catalogo.json'), 'utf8')) : await infoDe(id);
  return probar(ruta, { info, plantilla });
}

// Ficha para el formulario «Iniciar una idea» (Incubadora). Se llena a mano en Genesis: el kit no la envía.
export async function ficha(id, extra = {}) {
  const info = await infoDe(id);
  const genero = extra.genero || info?.genero;
  return {
    nombre: extra.nombre || info?.nombre || id,
    frase: extra.frase || '(la idea en una frase: de 10 a 160 letras)',
    comoSeJuega: extra.comoSeJuega || info?.ayuda || '(cómo se juega: de 10 a 1500 letras)',
    genero: GENEROS.includes(genero) ? genero : `(elige uno: ${GENEROS.join(', ')})`,
    inspiracion: extra.inspiracion || '(ninguna, un juego de Genesis o el nombre de un juego externo)',
    dondeSePublica: extra.dondeSePublica || 'genesis',
    buscoEquipo: extra.buscoEquipo || false,
    roles: extra.roles || '',
    nota: 'Pégala en Genesis › Incubadora › Iniciar una idea, con tu cuenta. El kit no envía nada.',
  };
}

const AYUDA = `Kit de desarrolladores de Genesis (privado)
  guia                       muestra la guía de trabajo
  nuevo <id> "<Nombre>" [Género]   crea juegos/<id>/ desde la plantilla
  probar <id | ruta>         revisa las reglas (repetición idéntica, partida corta, formato, arte propio)
  ficha <id>                 arma la ficha para «Iniciar una idea» en la Incubadora`;

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2);
  try {
    if (cmd === 'guia') console.log(guia());
    else if (cmd === 'nuevo') { const r = nuevo(args[0], args[1], args[2]); console.log(`Listo: ${r.carpeta}/ con ${r.archivos.join(', ')}.\n\nFalta registrarlo:\n${r.pasos}`); }
    else if (cmd === 'probar') { if (!args[0]) throw new Error('Dime qué juego: probar <id>'); const r = await probarJuego(args[0]); console.log(informe(r)); process.exit(r.ok ? 0 : 1); }
    else if (cmd === 'ficha') { if (!args[0]) throw new Error('Dime qué juego: ficha <id>'); console.log(JSON.stringify(await ficha(args[0]), null, 2)); }
    else console.log(AYUDA);
  } catch (err) { console.error(err.message); process.exit(1); }
}
