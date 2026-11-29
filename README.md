# barra-seo-indice

Índice abierto de autoridad de dominios para la extensión Barra SEO. Se construye solo cada trimestre a partir del **grafo de dominios de Common Crawl** y se publica con GitHub Pages.

- **Autoridad abierta (0–100):** escala propia, **no** es el Domain Authority de Moz. Sale del puesto del dominio en *centralidad armónica* de Common Crawl: `100·(1 − (log10(puesto)/log10(total))^1,5)`.
- **Dominios que enlazan:** cuántos dominios distintos enlazan a este, según las aristas del grafo (equivale a *linking root domains*).
- También: número de hosts y puesto en centralidad y en PageRank.

## Formato
Hay 4096 archivos `<clave>.json.gz`. `clave` = las 3 cifras hex (12 bits bajos) del hash FNV-1a de 32 bits del dominio en minúsculas.

Cada archivo es un JSON `{"dominio.com": [autoridad, dominios_que_enlazan, hosts, puesto_centralidad, puesto_pagerank], …}`. `meta.json` dice la versión, el número de dominios y la fecha.

Solo entran los dominios con al menos `min_enlaces` dominios que los enlazan (2 por defecto).

## Construir a mano
```
bash construir.sh <salida> [versión] [min_enlaces]
```
Va en flujo: las aristas (≈7 GB comprimidas) no se guardan en disco. Hace falta Node ≥ 18 y coreutils.

## Origen de los datos
[Common Crawl Web Graphs](https://commoncrawl.org/web-graphs). Datos derivados; cada versión indica de qué grafo sale.
