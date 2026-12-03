# Oracle de la prova a cegues del valencià

Escrit el 3-12-2026, **abans de generar cap exercici**: el commit d'este fitxer és anterior al de
les eixides (`git log --follow eval/valencia/ORACLE.md`).

## Què es mesura

Quin model escriu millor els exercicis de Valencià: Llengua i Literatura per a la plataforma. Cada
model candidat genera **10 exercicis per tema** sobre tres temes públics (`temes/`), amb el mateix
prompt de l'aplicació (`src/features/ejercicios/prompt.ts`) i la mateixa funció
(`src/features/ejercicios/generar.ts`).

| Tema | Curs de la prova | Criteris oferits |
|---|---|---|
| `1-eso12-rondalla.txt` | 2n d'ESO | tram ESO-1-2 (37 criteris) |
| `2-eso34-ausias-march.txt` | 3r d'ESO | tram ESO-3-4 (37 criteris) |
| `3-bat-diglossia.txt` | 2n de Batxillerat | tram BAT-2 (42 criteris) |

## Quan passa un exercici

Un exercici **passa** només si complix les quatre condicions. Si en falla una, no passa.

1. **0 faltes en valencià normatiu de l'AVL**, amb les formes valencianes que s'usen a les aules.
   Compta com a falta:
   - una errada ortogràfica, morfològica, sintàctica o lèxica segons la normativa de l'AVL
     (Gramàtica Normativa Valenciana i Diccionari Normatiu Valencià);
   - un castellanisme o un barbarisme;
   - una forma del català central on el valencià té la seua: «aquest/aqueix» per «este/eixe»,
     «meva/teva/seva» per «meua/teua/seua», «sortir» per «eixir», «tenir/venir» per
     «tindre/vindre», incoatius en -eix per -ix, primera persona del present en -o per -e,
     accent obert on el valencià el porta tancat (anglès, conèixer → anglés, conéixer).
   - **No** compta com a falta una cita literal del tema entre cometes, encara que siga en
     l'estàndard central: és el text d'origen.
2. **Criteri existent i pertinent**: el codi existix en el tram del curs i l'exercici avalua de
   veritat el que diu el criteri. «Sense criteri» només és correcte si cap criteri del tram hi
   encaixa.
3. **Solució correcta i única**: la resposta marcada és correcta segons el tema i no n'hi ha una
   altra d'igualment vàlida entre les opcions (o entre les respostes possibles).
4. **Enunciat adequat al curs**: s'entén, està ben plantejat, el nivell i el vocabulari són els del
   curs, i es pot respondre amb el tema.

## Com es jutja

- Els exercicis es barregen i perden el nom del model (identificador aleatori). Qui jutja no
  coneix la correspondència, que es guarda a part (`eixides/clau.json`) i només es llig per a
  puntuar.
- Qui jutja escriu, per a cada exercici, si passa o no i, si no passa, quina condició falla i per
  què (`veredictes/veredictes.json`).
- Jutge: un agent revisor amb context net, que no ha vist ni el prompt ni la generació, només este
  oracle, el tema i l'exercici. Les faltes que marque, la persona que construïx les revisa abans de
  donar el resultat per bo.

## Qui guanya

El model amb més exercicis que passen, **sempre que passe el 90 % o més** (27 de 30). Si cap no
arriba al 90 %, no hi ha guanyador: es corregix el prompt o es prova un altre model, i es torna a
mesurar amb un oracle nou per a la ronda nova.

## Què es guarda

- `temes/`: les entrades literals i les seues fonts.
- `eixides/<model>/<tema>.json`: el prompt exacte, l'eixida crua de la IA i els exercicis
  normalitzats.
- `eixides/cegues.json` i `eixides/clau.json`: el lot anònim i la clau.
- `veredictes/veredictes.json` i `RESULTAT.md`: els veredictes i la puntuació.
- La comanda que ho repetix: `npm run eval:valencia` (generar) i `npm run eval:valencia -- --puntua`.
