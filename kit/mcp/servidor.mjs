#!/usr/bin/env node
// Genesis · servidor MCP privado del kit. Corre en la computadora del desarrollador por stdio:
// no abre puertos, no usa la red y no toca la base de datos. Lo arranca el agente (Claude Code, Codex, Cursor).
// Claude Code, desde la raíz del repositorio:  claude mcp add genesis -- node kit/mcp/servidor.mjs
import { createInterface } from 'node:readline';
import { guia, nuevo, probarJuego, ficha, GENEROS } from '../genesis-kit.mjs';
import { informe } from '../probador.mjs';

const VERSION_PROTOCOLO = '2025-06-18';
const HERRAMIENTAS = [
  {
    name: 'genesis_guia',
    description: 'Lee la guía de trabajo de Genesis: filosofía, reglas de diseño y cómo hacer una máquina arcade. Léela antes de crear o cambiar un juego.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'genesis_nuevo_juego',
    description: 'Crea juegos/<id>/ (sim.js, dibujo.js e index.html) desde la plantilla, que ya trae puntaje, sonido y todo lo que el motor común necesita para moneda, moneda dorada, repetición y XP. Devuelve los pasos para registrarlo.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'minúsculas, números o guiones, sin acentos' }, nombre: { type: 'string' }, genero: { type: 'string', enum: GENEROS } }, required: ['id', 'nombre'] },
  },
  {
    name: 'genesis_probar',
    description: 'Revisa que un juego cumple las reglas de Genesis: repetición idéntica, sin Math.random ni seno o coseno, partida corta, pantalla vertical 360×640, controles registrados, solo arte propio y peso.',
    inputSchema: { type: 'object', properties: { juego: { type: 'string', description: 'id del juego o ruta de su carpeta' } }, required: ['juego'] },
  },
  {
    name: 'genesis_ficha',
    description: 'Arma la ficha para «Iniciar una idea» en la Incubadora. No la envía: el creador la pega en Genesis con su cuenta.',
    inputSchema: { type: 'object', properties: { juego: { type: 'string' }, frase: { type: 'string' }, inspiracion: { type: 'string' }, dondeSePublica: { type: 'string', enum: ['genesis', 'externo', 'exclusivo'] } }, required: ['juego'] },
  },
];

async function llamar(nombre, a = {}) {
  if (nombre === 'genesis_guia') return guia();
  if (nombre === 'genesis_nuevo_juego') { const r = nuevo(a.id, a.nombre, a.genero || 'Arcade'); return `Listo: ${r.carpeta}/ con ${r.archivos.join(', ')}.\n\nFalta registrarlo:\n${r.pasos}`; }
  if (nombre === 'genesis_probar') return informe(await probarJuego(String(a.juego || '')));
  if (nombre === 'genesis_ficha') return JSON.stringify(await ficha(a.juego, a), null, 2);
  throw new Error(`Herramienta desconocida: ${nombre}`);
}

const enviar = (m) => process.stdout.write(`${JSON.stringify(m)}\n`);
async function atender(m) {
  const { id, method, params } = m;
  if (id === undefined) return; // avisos (notifications/initialized y demás)
  try {
    if (method === 'initialize') return enviar({ jsonrpc: '2.0', id, result: { protocolVersion: params?.protocolVersion || VERSION_PROTOCOLO, capabilities: { tools: {} }, serverInfo: { name: 'genesis-kit', version: '0.1.0' }, instructions: 'Kit privado de Genesis. Lee genesis_guia antes de crear un juego y corre genesis_probar antes de darlo por terminado.' } });
    if (method === 'ping') return enviar({ jsonrpc: '2.0', id, result: {} });
    if (method === 'tools/list') return enviar({ jsonrpc: '2.0', id, result: { tools: HERRAMIENTAS } });
    if (method === 'tools/call') {
      try { return enviar({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: await llamar(params?.name, params?.arguments) }] } }); }
      catch (err) { return enviar({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: err.message }], isError: true } }); }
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
