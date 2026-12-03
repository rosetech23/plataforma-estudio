# Resultat de la prova a cegues del valencià

Puntuat el 2026-12-03 19:23 UTC amb `node eval/valencia/run.mjs --puntua`.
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
