// Paso 1: dominios que enlazan a cada dominio = veces que aparece como destino en las
// aristas del grafo de dominios de Common Crawl (una arista = un dominio enlaza a otro, sin
// repetir). Lee «id_origen<TAB>id_destino» por la entrada estándar (ya descomprimido) y
// escribe un Uint32 por id en <salida>. Medido: 3,7 M aristas/s → grafo entero en ~8 min.
// Uso: gzip -dc edges.txt.gz | node contar.js <n_vertices> <salida.bin>
const fs = require('fs');
const N = Number(process.argv[2]);
const salida = process.argv[3];
if (!N || !salida) { console.error('uso: node contar.js <n_vertices> <salida.bin>'); process.exit(2); }
const indeg = new Uint32Array(N);
let campo = 0;
let num = 0;
let aristas = 0;
let fuera = 0;
process.stdin.on('data', (b) => {
  for (let i = 0; i < b.length; i++) {
    const c = b[i];
    if (c === 9) { campo = 1; num = 0; } else if (c === 10) {
      if (campo === 1) { if (num < N) indeg[num]++; else fuera++; aristas++; }
      campo = 0; num = 0;
    } else if (c >= 48 && c <= 57) num = num * 10 + (c - 48);
  }
});
process.stdin.on('end', () => {
  fs.writeFileSync(salida, Buffer.from(indeg.buffer));
  console.error(JSON.stringify({ aristas, idsFueraDeRango: fuera }));
  if (fuera) process.exit(1); // n_vertices mal: no se da por bueno
});
