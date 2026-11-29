// Paso 2: une cada vértice («id<TAB>dominio_al_revés<TAB>n_hosts») con su número de dominios
// que enlazan (de contar.js). Salida: «dominio_al_revés<TAB>enlaces<TAB>n_hosts», en el mismo
// orden que vertices (ordenado por dominio al revés, orden de bytes).
// Uso: gzip -dc vertices.txt.gz | node vertices.js <indeg.bin>
const fs = require('fs');
const readline = require('readline');
const buf = fs.readFileSync(process.argv[2]);
const indeg = new Uint32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const salida = [];
let n = 0;
rl.on('line', (l) => {
  const [id, rev, hosts] = l.split('\t');
  if (!rev) return;
  salida.push(rev + '\t' + (indeg[Number(id)] || 0) + '\t' + (hosts || 0));
  if (salida.length >= 10000) { const ok = process.stdout.write(salida.join('\n') + '\n'); salida.length = 0; if (!ok) { rl.pause(); process.stdout.once('drain', () => rl.resume()); } }
  n++;
});
rl.on('close', () => { if (salida.length) process.stdout.write(salida.join('\n') + '\n'); console.error(JSON.stringify({ vertices: n })); });
