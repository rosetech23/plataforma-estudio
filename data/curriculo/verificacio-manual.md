# Verificació manual dels criteris (3-12-2026)

Deu criteris de `valencia-llengua-literatura.json`, comparats un per un amb la **imatge** de la
pàgina oficial del DOGV (renderitzada amb `pdftoppm -r 150`, no amb el text extret). Han de
coincidir lletra per lletra.

| # | Tram | Codi | Llengua | Font (pàgina del PDF) | Resultat |
|---|------|------|---------|-----------------------|----------|
| 1 | ESO-1-2 | 1.1 | va | Decret 107/2022, p. 458, columna esquerra (1r i 2n) | Idèntic |
| 2 | ESO-3-4 | 6.2 | va | Decret 107/2022, p. 461, columna dreta (3r i 4t) | Idèntic |
| 3 | ESO-1-2 | 3.3 | es | Decreto 107/2022, p. 1050, columna izquierda (1.º y 2.º) | Idèntic |
| 4 | ESO-3-4 | 9.2 | es | Decreto 107/2022, p. 1054, columna derecha (3.º y 4.º) | Idèntic |
| 5 | BAT-1 | 2.2 | va | Decret 103/2026 (va), p. 397 | Idèntic |
| 6 | BAT-1 | 8.3 | es | Decreto 103/2026 (es), p. 410 | Idèntic |
| 7 | BAT-2 | 4.1 | va | Decret 108/2022, p. 474, columna «2n curs» (text xifrat) | Idèntic |
| 8 | BAT-2 | 11.2 | va | Decret 108/2022, p. 479, columna «2n curs» (text xifrat) | Idèntic |
| 9 | BAT-2 | 12.1 | va | Decret 108/2022, p. 480, columna «2n curs» (text xifrat) | Idèntic |
| 10 | BAT-2 | 12.3 | es | Decreto 108/2022, p. 1062, columna «2º BACH.» (text xifrat) | Idèntic |

## El desxifratge del Decret 108/2022

La font del PDF de Batxillerat de 2022 no porta taula Unicode: el text extret és un codi
desplaçat. Els casos 7-10 comproven la correspondència de `extraer.mjs` contra la imatge, i a més
s'han ampliat a 400 ppp dos apòstrofs:

- el glif «¶» és l'apòstrof tipogràfic: «d’estil» (p. 479);
- l'U+0020 entre lletres és l'apòstrof recte: «comprendre'ls» (p. 480).

El script s'atura si troba un codi que no sap desxifrar o un caràcter fora del joc esperat.

## Diferències del text oficial que es conserven tal qual

No són errors d'extracció: la imatge de la pàgina diu exactament això. No es corregeixen, perquè
el criteri ha de ser el text oficial.

- **BAT-2 4.1 (va)** diu «de manera pautada» i no porta «i especialitzats». És el mateix text que
  el de 1r curs, mentre que la versió castellana de 2n diu «complejos y especializados».
- **BAT-2 12.1 (va)** diu «de manera guiada, i utilitzant el metallenguatge adequat». També és el
  text de 1r curs, mentre que la castellana de 2n diu «de manera progresivamente autónoma, y
  utilizando con precisión».
- **BAT-2 11.2 (va)** diu «entre etapes literàries y entre disciplines artístiques», amb una «y»
  castellana en el text valencià.

## Com es repeteix

```sh
node scripts/curriculo/extraer.mjs --descarregar   # baixa els PDF, en verifica el SHA-256 i extrau
DEPURA=bat2-va node scripts/curriculo/extraer.mjs  # mostra el tall de columnes de cada taula i les línies
```
