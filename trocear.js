// Paso 4: de la tabla unida («dominio_al_revés, enlaces, hosts, pos_centralidad, pos_pagerank»)
// a trozos JSON pequeños que la extensión descarga por dominio.
//  - Solo dominios con al menos <min_enlaces> dominios que enlazan (los demás no aportan).
//  - Autoridad abierta 0–100: escala PROPIA (no es el DA de Moz), sale del puesto en
//    centralidad armónica de Common Crawl: 100·(1 − (log10(pos)/log10(total))^1,5).
//  - Clave de trozo: 3 cifras hex del FNV-1a del dominio → 4096 archivos.
// Entrada por la estándar, ya ORDENADA por clave de trozo (lo hace construir.sh), para escribir
// un archivo cada vez sin tenerlos todos en memoria.
// Uso: ... | node trocear.js marcar <total_rank> <min_enlaces>      → «clave<TAB>dominio<TAB>json»
//      ... | node trocear.js escribir <carpeta>                    → <carpeta>/<clave>.json.gz
const fs = require('fs');
const path = require('path');
const readline = require('readline');

function fnv1a(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function clave(dominio) { return (fnv1a(dominio) & 0xfff).toString(16).padStart(3, '0'); }
function autoridad(pos, total) {
  if (!pos || pos < 1) return 0;
  if (!(total > 1)) return pos <= 1 ? 100 : 0; // índice de un solo dominio: log10(1) = 0 daba NaN (verificador, 29/11)
  const r = Math.log10(pos) / Math.log10(total);
  return Math.max(0, Math.min(100, Math.round(100 * (1 - Math.pow(Math.min(1, r), 1.5)))));
}

const modo = require.main === module ? process.argv[2] : null; // importado (tests): no abre la entrada estándar
const rl = modo ? readline.createInterface({ input: process.stdin, crlfDelay: Infinity }) : null;
if (modo === 'marcar') {
  const total = Number(process.argv[3]);
  const min = Number(process.argv[4] || 1);
  let entran = 0;
  let fuera = 0;
  rl.on('line', (l) => {
    const [rev, enl, hosts, hc, pr] = l.split('\t');
    if (Number(enl) < min) { fuera++; return; }
    const dominio = rev.split('.').reverse().join('.');
    // [autoridad 0–100, dominios que enlazan, hosts, puesto centralidad, puesto PageRank]
    const datos = [autoridad(Number(hc), total), Number(enl), Number(hosts), Number(hc) || null, Number(pr) || null];
    // Si la salida va llena (el sort de después es más lento), se espera: sin esto Node acumula
    // la salida en memoria y revienta (pasó en la 1.ª ejecución con 145 M dominios).
    if (!process.stdout.write(clave(dominio) + '\t' + dominio + '\t' + JSON.stringify(datos) + '\n')) { rl.pause(); process.stdout.once('drain', () => rl.resume()); }
    entran++;
  });
  rl.on('close', () => console.error(JSON.stringify({ entran, fueraPorMinimo: fuera })));
} else if (modo === 'escribir') {
  const dir = process.argv[3];
  fs.mkdirSync(dir, { recursive: true });
  let actual = null;
  let trozo = [];
  let archivos = 0;
  const volcar = () => {
    if (actual === null) return;
    // Comprimido: el índice entero cabe así en 1 GB (GitHub Pages); la extensión lo abre con DecompressionStream.
    fs.writeFileSync(path.join(dir, actual + '.json.gz'), require('zlib').gzipSync('{' + trozo.join(',') + '}', { level: 9 }));
    archivos++;
    trozo = [];
  };
  rl.on('line', (l) => {
    const t1 = l.indexOf('\t');
    const t2 = l.indexOf('\t', t1 + 1);
    const k = l.slice(0, t1);
    if (k !== actual) { volcar(); actual = k; }
    trozo.push(JSON.stringify(l.slice(t1 + 1, t2)) + ':' + l.slice(t2 + 1));
  });
  rl.on('close', () => { volcar(); console.error(JSON.stringify({ archivos })); });
} else {
  module.exports = { fnv1a, clave, autoridad };
}
