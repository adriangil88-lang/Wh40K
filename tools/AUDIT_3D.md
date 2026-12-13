# Auditoría de modelos 3D (13-dic-2026)

Fuente: mod ForceOrg (Steam Workshop 3753014527). El catálogo original de la app (8.300 ensamblajes) se extrajo solo de los objetos de primer nivel;
el mod trae en realidad ~33.700 nodos (28.400 mallas + 4.800 assetbundles de Unity) con bolsas anidadas -> 17.087 ensamblajes únicos (`tools/units_deep.py`).

Se han descargado e incorporado en máxima calidad (malla UV completa + textura WebP hasta 2048 px) 141 ensamblajes nuevos (106 de malla OBJ, 35 de assetbundle; `tools/add_deep.py`, `tools/abx2.py`):
catálogo 8.300 -> 8.441 entradas. Las fichas que siguen sin modelo propio en el mod llevan un sustituto marcado (`data/unit_alias.json`, `t:"B"`).

Criterios: *exacto* = el modelo del mod se llama como la ficha (o variante de singular/plural); *mismo modelo otro nombre* = alias verificado a mano;
*aproximado* = coincidencia por nombre parcial (p. ej. «TERMINATOR SQUAD» -> «Terminator»); *sustituto* = no hay modelo de esa unidad en el mod, se usa el del mismo chasis/rol (regla en `tools/alias_rules.json`).

| Ejército | Fichas | Modelo propio (exacto) | Mismo modelo otro nombre | Aproximado por nombre | Sustituto | Sin modelo |
|---|---|---|---|---|---|---|
| Adeptus Astartes | 235 | 130 | 4 | 63 | 38 | 0 |
| Astra Militarum | 133 | 80 | 1 | 24 | 28 | 0 |
| Heretic Astartes | 89 | 49 | 0 | 29 | 11 | 0 |
| Orks | 87 | 67 | 0 | 8 | 12 | 0 |
| Asuryani | 81 | 57 | 0 | 20 | 4 | 0 |
| Necrons | 64 | 46 | 0 | 15 | 3 | 0 |
| T’au Empire | 62 | 37 | 0 | 13 | 12 | 0 |
| Tyranids | 57 | 46 | 0 | 10 | 1 | 0 |
| Legiones Daemonica | 46 | 23 | 0 | 14 | 9 | 0 |
| Adeptus Mechanicus | 41 | 30 | 0 | 9 | 2 | 0 |
| Adeptus Custodes | 39 | 25 | 0 | 9 | 5 | 0 |
| Agents Of The Imperium | 38 | 13 | 1 | 12 | 12 | 0 |
| Adepta Sororitas | 38 | 21 | 0 | 14 | 3 | 0 |
| Drukhari | 30 | 20 | 0 | 8 | 2 | 0 |
| Genestealer Cults | 25 | 15 | 0 | 8 | 2 | 0 |
| Death Guard | 24 | 18 | 0 | 6 | 0 | 0 |
| Imperial Knights | 23 | 22 | 0 | 1 | 0 | 0 |
| Leagues Of Votann | 23 | 15 | 0 | 7 | 1 | 0 |
| Grey Knights | 22 | 12 | 0 | 9 | 1 | 0 |
| Chaos Knights | 20 | 13 | 0 | 7 | 0 | 0 |
| Unaligned Forces | 20 | 1 | 0 | 2 | 17 | 0 |
| Thousand Sons | 14 | 12 | 0 | 2 | 0 | 0 |
| World Eaters | 12 | 11 | 0 | 1 | 0 | 0 |
| YNNARI | 11 | 3 | 0 | 5 | 3 | 0 |
| Emperor’s Children | 9 | 6 | 0 | 3 | 0 | 0 |
| HARLEQUINS | 8 | 5 | 0 | 3 | 0 | 0 |
| Anathema Psykana | 6 | 1 | 0 | 4 | 1 | 0 |
| Plague Legions | 6 | 5 | 0 | 1 | 0 | 0 |
| Scintillating Legions | 6 | 6 | 0 | 0 | 0 | 0 |
| ? | 5 | 0 | 0 | 4 | 1 | 0 |
| Blood Legions | 5 | 4 | 0 | 1 | 0 | 0 |
| Adeptus Titanicus | 4 | 4 | 0 | 0 | 0 | 0 |
| Titanicus Traitoris | 4 | 0 | 0 | 4 | 0 | 0 |
| Aeldari | 1 | 1 | 0 | 0 | 0 | 0 |
| **Total** | 1288 | 798 | 6 | 316 | 168 | 0 |
