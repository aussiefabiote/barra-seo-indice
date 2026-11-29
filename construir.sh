#!/usr/bin/env bash
# Índice abierto de autoridad a partir del grafo de dominios de Common Crawl.
# Uso: herramientas/indice/construir.sh <salida> [release] [min_enlaces]
#   release por defecto: cc-main-2026-sep-oct-nov. Con FUENTE_LOCAL=<carpeta> lee
#   <carpeta>/{vertices,edges,ranks}.txt.gz en vez de descargar (para las pruebas).
# Todo va en flujo: las aristas (7,1 GB) no se guardan en disco.
set -euo pipefail
SALIDA="${1:?carpeta de salida}"
REL="${2:-cc-main-2026-sep-oct-nov}"
MIN="${3:-1}"
DIR="$(cd "$(dirname "$0")" && pwd)"
TMP="${TMPDIR_INDICE:-$(mktemp -d)}"
export LC_ALL=C
base="https://data.commoncrawl.org/projects/hyperlinkgraph/$REL/domain/$REL-domain"
leer() { # leer vertices|edges|ranks → texto por la salida estándar
  if [ -n "${FUENTE_LOCAL:-}" ]; then gzip -dc "$FUENTE_LOCAL/$1.txt.gz"; else curl -sfL --retry 5 "$base-$1.txt.gz" | gzip -dc; fi
}

echo "· contando vértices" >&2
NV=$(leer vertices | wc -l | tr -d ' ')
echo "· $NV dominios; contando dominios que enlazan (aristas)" >&2
leer edges | node "$DIR/contar.js" "$NV" "$TMP/indeg.bin"
echo "· uniendo vértices" >&2
leer vertices | node "$DIR/vertices.js" "$TMP/indeg.bin" > "$TMP/vert.tsv"
# vertices viene ordenado por dominio; si una versión no lo estuviera, se ordena aquí (join lo necesita)
sort -c -t$'\t' -k1,1 "$TMP/vert.tsv" 2>/dev/null || sort -t$'\t' -k1,1 -S 1G --compress-program=gzip -T "$TMP" -o "$TMP/vert.tsv" "$TMP/vert.tsv"
echo "· ordenando ranks por dominio" >&2
leer ranks | awk -F'\t' 'NR>1 && $1 !~ /^#/ {print $5"\t"$1"\t"$3}' | sort -t$'\t' -k1,1 -S 1G --compress-program=gzip -T "$TMP" > "$TMP/ranks.tsv"
TOTAL=$(wc -l < "$TMP/ranks.tsv" | tr -d ' ')
echo "· uniendo ($TOTAL con puesto)" >&2
join -t$'\t' -a 1 -o 1.1,1.2,1.3,2.2,2.3 -e 0 "$TMP/vert.tsv" "$TMP/ranks.tsv" \
  | node "$DIR/trocear.js" marcar "$TOTAL" "$MIN" \
  | sort -t$'\t' -k1,1 -S 1G --compress-program=gzip -T "$TMP" \
  | node "$DIR/trocear.js" escribir "$SALIDA"
printf '{"release":"%s","dominios":%s,"conPuesto":%s,"minEnlaces":%s,"fecha":"%s"}\n' "$REL" "$NV" "$TOTAL" "$MIN" "$(date -u +%FT%TZ)" > "$SALIDA/meta.json"
du -sh "$SALIDA" >&2
