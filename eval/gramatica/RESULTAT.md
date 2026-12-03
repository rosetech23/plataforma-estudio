# Resultat de la prova a cegues de gramàtica (pronoms febles i accentuació)

Oracle: `ORACLE.md`. Veredictes: `veredictes/veredictes.json`, revisats en `REVISIO.md`. 18 exercicis demanats per model (6 crides de 3, de 6 buits).

| Model | Lliurats | Passen | Precisió | Rendiment | Buits bons | Falla 1 (llengua) | 2 (única) | 3 (forma) | 4 (resoluble) | 5 (curs) | Apte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gemini-3.8-flash | 15 | 13 | 86,7 % | 83,3 % | 88/90 (97,8 %) | 1 | 0 | 1 | 0 | 0 | no |
| gemini-3.1-pro-preview | 8 | 2 | 25,0 % | 44,4 % | 46/48 (95,8 %) | 4 | 1 | 1 | 0 | 0 | no |

## Per tipus

| Model | Pronoms febles (passen/lliurats) | Accentuació (passen/lliurats) |
|---|---|---|
| gemini-3.8-flash | 4/6 | 9/9 |
| gemini-3.1-pro-preview | 2/5 | 0/3 |

## El que la comprovació no ha deixat eixir

| Model | Exercicis rebutjats | Motius | Buits tancats |
|---|---|---|---|
| gemini-3.8-flash | 3 | elisio ×1, enllac ×2 | 0 |
| gemini-3.1-pro-preview | 10 | enllac ×1, mal_format ×9 | 0 |

## Cost

| Model | Crides | Cost total | Per crida | Per exercici lliurat | Temps mitjà |
|---|---|---|---|---|---|
| gemini-3.8-flash | 6 | 0,1318 $ | 0,0220 $ | 0,0088 $ | 72 s |
| gemini-3.1-pro-preview | 6 | 0,3989 $ | 0,0665 $ | 0,0499 $ | 62 s |

## Veredicte

Cap model no és apte (precisió ≥ 90 % i almenys 12 lliurats). Els exercicis de gramàtica ixen igual, amb la revisió de la professora obligatòria, i la pantalla ho diu.

Facturat en total en les proves (valencià i gramàtica): 1,0173 $.
