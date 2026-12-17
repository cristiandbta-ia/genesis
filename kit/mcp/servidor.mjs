#!/usr/bin/env node
// Genesis · servidor MCP privado del kit. Corre en la computadora del desarrollador por stdio:
// no abre puertos, no usa la red y no toca la base de datos. Lo arranca el agente (Claude Code, Codex, Cursor).
// Claude Code, desde la raíz del repositorio:  claude mcp add genesis -- node kit/mcp/servidor.mjs
import { createInterface } from 'node:readline';
import { guia, nuevo, registrar, probarJuego, simular, ficha, GENEROS } from '../genesis-kit.mjs';

const VERSION_PROTOCOLO = '2025-06-18';
const HERRAMIENTAS = [
  {
    name: 'genesis_guia',
    description: 'Lee la guía de Genesis: filosofía, qué necesita un juego para ser compatible con el salón y cómo avanza en la Incubadora. Léela antes de crear o cambiar un juego.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'genesis_nuevo_juego',
    description: 'Crea juegos/<id>/ (sim.js, dibujo.js, piloto.js e index.html) desde la plantilla y lo registra en el catálogo y en el servidor. Devuelve JSON.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'minúsculas, números o guiones, sin acentos' }, nombre: { type: 'string' }, genero: { type: 'string', enum: GENEROS }, sinRegistrar: { type: 'boolean' } }, required: ['id', 'nombre'] },
  },
  {
    name: 'genesis_registrar',
    description: 'Agrega un juego ya creado a juegos/catalogo.js y a api/_lib/juegos.js, y comprueba que los dos coincidan. Devuelve JSON.',
    inputSchema: { type: 'object', properties: { juego: { type: 'string' } }, required: ['juego'] },
  },
  {
    name: 'genesis_probar',
    description: 'Revisa la compatibilidad con el salón (repetición idéntica para validar puntajes, lienzo 360×640, controles, registro). Devuelve JSON con un código por resultado y el estado de cada regla: obligatoria, recomendada, propuesta u opcional. No revisa estilo.',
    inputSchema: { type: 'object', properties: { juego: { type: 'string', description: 'id del juego o ruta de su carpeta' } }, required: ['juego'] },
  },
  {
    name: 'genesis_simular',
    description: 'Juega muchas partidas con juegos/<id>/piloto.js y también sin tocar nada. Devuelve JSON con puntajes, duración, eventos (e.ultimo), peor semilla y, si se pide, la traza de una semilla.',
    inputSchema: { type: 'object', properties: { juego: { type: 'string' }, partidas: { type: 'integer', minimum: 1, maximum: 500 }, traza: { type: 'integer', description: 'semilla para ver paso a paso' } }, required: ['juego'] },
  },
  {
    name: 'genesis_ficha',
    description: 'Arma la ficha para «Iniciar una idea» en la Incubadora. No la envía: el creador la pega en Genesis con su cuenta.',
    inputSchema: { type: 'object', properties: { juego: { type: 'string' }, frase: { type: 'string' }, inspiracion: { type: 'string' }, dondeSePublica: { type: 'string', enum: ['genesis', 'externo', 'exclusivo'] } }, required: ['juego'] },
  },
];

const json = (x) => JSON.stringify(x, null, 2);
async function llamar(nombre, a = {}) {
  if (nombre === 'genesis_guia') return guia();
  if (nombre === 'genesis_nuevo_juego') return json(await nuevo(a.id, a.nombre, a.genero || 'Arcade', { sinRegistrar: Boolean(a.sinRegistrar) }));
  if (nombre === 'genesis_registrar') return json(await registrar(String(a.juego || '')));
  if (nombre === 'genesis_probar') return json(await probarJuego(String(a.juego || '')));
  if (nombre === 'genesis_simular') return json(await simular(String(a.juego || ''), { partidas: a.partidas, traza: a.traza ?? null }));
  if (nombre === 'genesis_ficha') return json(await ficha(a.juego, a));
  throw new Error(`Herramienta desconocida: ${nombre}`);
}

const enviar = (m) => process.stdout.write(`${JSON.stringify(m)}\n`);
async function atender(m) {
  const { id, method, params } = m;
  if (id === undefined) return; // avisos (notifications/initialized y demás)
  try {
    if (method === 'initialize') return enviar({ jsonrpc: '2.0', id, result: { protocolVersion: params?.protocolVersion || VERSION_PROTOCOLO, capabilities: { tools: {} }, serverInfo: { name: 'genesis-kit', version: '0.2.0' }, instructions: 'Kit privado de Genesis. Lee genesis_guia antes de crear un juego; corre genesis_probar y genesis_simular antes de darlo por terminado.' } });
    if (method === 'ping') return enviar({ jsonrpc: '2.0', id, result: {} });
    if (method === 'tools/list') return enviar({ jsonrpc: '2.0', id, result: { tools: HERRAMIENTAS } });
    if (method === 'tools/call') {
      try { return enviar({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: await llamar(params?.name, params?.arguments) }] } }); }
      catch (err) { return enviar({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify({ ok: false, error: err.message }) }], isError: true } }); }
    }
    return enviar({ jsonrpc: '2.0', id, error: { code: -32601, message: `Método no disponible: ${method}` } });
  } catch (err) { return enviar({ jsonrpc: '2.0', id, error: { code: -32603, message: err.message } }); }
}

const lineas = createInterface({ input: process.stdin });
let cola = Promise.resolve();
lineas.on('line', (l) => {
  if (!l.trim()) return;
  let m; try { m = JSON.parse(l); } catch { return enviar({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }); }
  cola = cola.then(() => atender(m));
});
