// Ajedrez contrarreloj: reglas completas (perft en posiciones de referencia), jugadas especiales, tablas y la máquina.
import { Chess, bestMove } from '../multi/ajedrez/motor.js';
const ok = (c, m) => { if (!c) { console.error('FALLA ajedrez:', m); process.exit(1); } };
const perft = (g, d) => { if (!d) return 1; let n = 0; for (const m of g.moves()) { g.make(m); n += perft(g, d - 1); g.unmake(); } return n; };
for (const [fen, esperado] of [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902]],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039]],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264]],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486]],
]) { const g = new Chess(fen); esperado.forEach((n, i) => ok(perft(g, i + 1) === n, `perft ${i + 1} de ${fen}`)); ok(g.fen() === fen, 'fen ida y vuelta'); }
let g = new Chess(); for (const u of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) g.play(g.findUci(u));
ok(g.status().reason === 'mate' && g.log.at(-1).san === 'Dh4#', 'mate del loco');
ok(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').status().reason === 'stalemate', 'ahogado');
ok(new Chess('8/8/8/4k3/8/8/8/4KB2 w - - 0 1').status().reason === 'material', 'material insuficiente');
ok(new Chess('8/8/8/4k3/8/8/8/R3K2R w KQ - 99 60').moves().filter((m) => m.flag).length === 2, 'enroques');
g = new Chess('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1'); ok(g.san(g.moves().find((m) => m.flag === 'ep')) === 'exd6', 'al paso');
g = new Chess('4k3/1P6/8/8/8/8/8/4K3 w - - 0 1'); ok(g.moves().filter((m) => m.promo).length === 4, 'coronación');
g = new Chess(); for (const u of ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']) g.play(g.findUci(u)); ok(g.status().reason === 'repetition', 'triple repetición');
ok(new Chess('4k3/8/8/8/8/8/8/4K2R w K - 100 80').status().reason === 'fifty', '50 jugadas');
g = new Chess(); let fin = null;
for (let i = 0; i < 400 && !(fin = g.status()).over; i++) g.play(bestMove(g, 'facil', 3000));
ok(fin.over, 'la máquina termina una partida');
console.log(`ajedrez ok · perft, enroque, al paso, coronación, mate, ahogado y tablas; máquina contra máquina: ${fin.reason} en ${g.log.length} jugadas`);
