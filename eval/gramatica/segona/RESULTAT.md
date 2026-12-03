# Banc del comprovador (segona comprovació)

Executat el 2026-12-03 20:49 UTC sobre els 32 casos de `casos.json`.

| Model | Encerts | Tria una forma dolenta (deixaria passar un buit dolent) | Dubta en un cas clar (es torna a generar) | Temps | Cost |
|---|---|---|---|---|---|
| gemini-3.8-flash | 32/32 | 0 | 0 | 14.4 s | 0.0089 $ |
| gemini-3.1-pro-preview | 32/32 | 0 | 0 | 13.5 s | 0.0294 $ |

El detall de cada cas és en `resultats-<model>.json`.

## Notes posteriors (3-12-2026, 23:25)

- **p10** («costa d'entendre'l»): a7 observa que amb «costar de + infinitiu» el normatiu sol ser sense
  pronom («L'argument costa d'entendre»). No canvia el resultat (els dos models van triar «'l» entre les
  opcions donades), però no és un cas clar i no s'hauria d'haver posat com a tal.
- **Model triat**: el criteri escrit abans deia que, en empat, guanya el més barat (Flash). S'usa
  **gemini-3.1-pro-preview** (i Flash si falla), a proposta d'a7: el generador és Flash, i un altre model
  fa que els errors del comprovador no vagen correlacionats amb els del generador. La diferència de
  cost és de 0,02 $ per 32 buits. Queda en `GEMINI_MODELS_COMPROVACIO`.
