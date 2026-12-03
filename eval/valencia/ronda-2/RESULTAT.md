# Resultat de la prova a cegues del valencià — ronda 2

Puntuat el 2026-12-03 20:18 UTC amb `node eval/valencia/run.mjs --ronda 2 --puntua`.
Un exercici que no s'ha generat (o que la IA ha tornat mal format) compta com a no aprovat.

| Model | Generats | Passen | % (sobre 30) | Falla 1 (llengua) | Falla 2 (criteri) | Falla 3 (solució) | Falla 4 (enunciat) | Sense veredicte |
|---|---|---|---|---|---|---|---|---|
| gemini-3.8-flash | 30 | 27 | 90 % | 1 | 0 | 0 | 2 | 0 |
| gemini-3.1-pro-preview | 30 | 20 | 66.7 % | 2 | 5 | 3 | 0 | 0 |

**Guanyador: gemini-3.8-flash** (arriba al 90 %).

## Gasto

Preus (USD per milió de tokens, pla de pagament; l'eixida inclou el raonament): https://aistudio.google.com/docs/pricing (llegida el 2026-12-03).
- gemini-3.8-flash: entrada 0.75 $, eixida 3.75 $, memòria cau 0.075 $.
- gemini-3.1-pro-preview: entrada 2 $, eixida 12 $, memòria cau 0.2 $.

| Model | Crides | Tokens d'entrada | Tokens d'eixida | Tokens de raonament | Cost a preu de pagament (USD) | Facturat (USD) | Crides amb raonament estimat |
|---|---|---|---|---|---|---|---|
| gemini-3.8-flash | 3 | 21024 | 6344 | 6886 | 0,0654 | 0,0654 | 0 |
| gemini-3.1-pro-preview | 3 | 21024 | 6555 | 8228 | 0,2194 | 0,2194 | 0 |
| **Total** | | | | | **0,2848** | **0,2848** | |

«Facturat» exclou les crides fetes amb el pla gratuït, abans que s'activara la facturació (camp `facturada: false` de cada crida).
Una crida sense el dada de raonament es va fer abans de registrar-lo: s'hi compten 8000 tokens de raonament, una cota alta (camp `estimat: true`).
Les crides que Google rebutja (429, 503) no es facturen i no hi apareixen; les que tornen un objecte mal format sí que es compten.

## Cost per generació i per mes

Una generació és un tema de 10 exercicis, amb tots els intents que haja calgut, a preu de pagament. El cost mensual és el d'una professora
que genere 20, 40, 80 temes al mes al cost mitjà; «des de l'1-1-2027» aplica el canvi de preu que anuncia la mateixa pàgina.

| Model | Generacions | Cost mitjà (USD) | Mínim | Màxim | Temps mitjà (s) | 20 al mes | 40 al mes | 80 al mes | 20 al mes des de l'1-1-2027 | 40 al mes des de l'1-1-2027 | 80 al mes des de l'1-1-2027 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gemini-3.8-flash | 3 | 0,0218 | 0,0157 | 0,0275 | 61 | 0,44 $ | 0,87 $ | 1,74 $ | 0,87 $ | 1,74 $ | 3,49 $ |
| gemini-3.1-pro-preview | 3 | 0,0731 | 0,0680 | 0,0766 | 29 | 1,46 $ | 2,93 $ | 5,85 $ | 1,46 $ | 2,93 $ | 5,85 $ |

## Corrector de formes

Exercicis en què el corrector determinista (`src/features/ejercicios/corrector-valencia.ts`) ha canviat alguna forma
central abans del jutge (el detall, en el camp `correccions` de cada eixida):

- gemini-3.8-flash: 0 exercicis, 0 canvis.
- gemini-3.1-pro-preview: 0 exercicis, 0 canvis.
