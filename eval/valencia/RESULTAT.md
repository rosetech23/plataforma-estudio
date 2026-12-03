# Resultat de la prova a cegues del valencià

Puntuat el 2026-12-03 19:37 UTC amb `node eval/valencia/run.mjs --puntua`.
Un exercici que no s'ha generat (o que la IA ha tornat mal format) compta com a no aprovat.

| Model | Generats | Passen | % (sobre 30) | Falla 1 (llengua) | Falla 2 (criteri) | Falla 3 (solució) | Falla 4 (enunciat) | Sense veredicte |
|---|---|---|---|---|---|---|---|---|
| gemini-3.8-flash | 25 | 24 | 80 % | 1 | 0 | 0 | 0 | 0 |
| gemini-3.5-flash-lite | 30 | 14 | 46.7 % | 11 | 5 | 0 | 0 | 0 |
| gemini-3.6-flash | 17 | 11 | 36.7 % | 4 | 2 | 0 | 0 | 0 |

**Cap model arriba al 90 %**: no hi ha guanyador.

## Gasto

Preus (USD per milió de tokens, pla de pagament; l'eixida inclou el raonament): https://aistudio.google.com/docs/pricing (llegida el 2026-12-03).
- gemini-3.6-flash: entrada 0.75 $, eixida 3.75 $, memòria cau 0.075 $.
- gemini-3.8-flash: entrada 0.75 $, eixida 3.75 $, memòria cau 0.075 $.
- gemini-3.5-flash-lite: entrada 0.3 $, eixida 2.5 $, memòria cau 0.03 $.

| Model | Crides | Tokens d'entrada | Tokens d'eixida | Tokens de raonament | Cost a preu de pagament (USD) | Facturat (USD) | Crides amb raonament estimat |
|---|---|---|---|---|---|---|---|
| gemini-3.8-flash | 4 | 26650 | 7847 | 20785 | 0,1274 | 0,1274 | 2 |
| gemini-3.5-flash-lite | 3 | 19949 | 4532 | 0 | 0,0173 | 0,0173 | 0 |
| gemini-3.6-flash | 3 | 19949 | 3305 | 19581 | 0,1008 | 0,0188 | 2 |
| **Total** | | | | | **0,2455** | **0,1634** | |

«Facturat» exclou les crides fetes amb el pla gratuït, abans que s'activara la facturació (camp `facturada: false` de cada crida).
Una crida sense el dada de raonament es va fer abans de registrar-lo: s'hi compten 8000 tokens de raonament, una cota alta (camp `estimat: true`).
Les crides que Google rebutja (429, 503) no es facturen i no hi apareixen; les que tornen un objecte mal format sí que es compten.

## Cost per generació i per mes

Una generació és un tema de 10 exercicis, amb tots els intents que haja calgut, a preu de pagament. El cost mensual és el d'una professora
que genere 20, 40, 80 temes al mes al cost mitjà; «des de l'1-1-2027» aplica el canvi de preu que anuncia la mateixa pàgina.

| Model | Generacions | Cost mitjà (USD) | Mínim | Màxim | Temps mitjà (s) | 20 al mes | 40 al mes | 80 al mes | 20 al mes des de l'1-1-2027 | 40 al mes des de l'1-1-2027 | 80 al mes des de l'1-1-2027 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gemini-3.8-flash | 3 | 0,0425 | 0,0211 | 0,0637 | 66 | 0,85 $ | 1,70 $ | 3,40 $ | 1,70 $ | 3,40 $ | 6,79 $ |
| gemini-3.5-flash-lite | 3 | 0,0058 | 0,0056 | 0,0060 | 4 | 0,12 $ | 0,23 $ | 0,46 $ | 0,12 $ | 0,23 $ | 0,46 $ |
| gemini-3.6-flash | 3 | 0,0336 | 0,0188 | 0,0421 | 41 | 0,67 $ | 1,34 $ | 2,69 $ | 1,34 $ | 2,69 $ | 5,38 $ |
