# Oracle de la prova a cegues del valencià — ronda 2

Escrit el 3-12-2026, **abans de generar cap exercici de la ronda 2**: el commit d'este fitxer és
anterior al de les eixides de la ronda (`git log --follow eval/valencia/ronda-2/ORACLE.md`).

## Per què hi ha una ronda 2

En la ronda 1 (`../ORACLE.md`, `../RESULTAT.md`, `../REVISIO-RONDA-1.md`) cap model no va arribar al
90 %. El millor, gemini-3.8-flash, va fer 24 de 30: 24 dels 25 exercicis que va generar eren bons,
però en va perdre 5 perquè la IA tornava tests sense el camp de la resposta correcta. Els altres
models van fallar sobretot per formes del català central i per criteris mal triats.

## Què canvia respecte de la ronda 1

Tot és en `src/`, en la mateixa funció que usa l'aplicació en producció (`generaExercicis`, de
`src/features/ejercicios/generar.ts`). La prova la crida tal com és: no hi ha cap camí només per a
la prova.

1. **Esquema de l'eixida** (`esquema.ts`): tots els camps són obligatoris, i els que no toquen al
   tipus d'exercici van a null. Abans eren opcionals i la IA es podia deixar `opcio_correcta`.
2. **Prompt** (`prompt.ts`): regles generals, que no depenen de cap tema:
   - incoatius en -ix, amb dièresi els de -uir (produïx), i «llig, lligen»;
   - «per a» davant d'infinitiu de finalitat;
   - el complement directe sense «a»;
   - cap gerundi de posterioritat;
   - concordança;
   - cada element d'un emparellament amb una sola parella;
   - cap premissa falsa en l'enunciat;
   - el criteri es tria pel que ha de fer l'alumnat per a respondre, no pel tema del text.
3. **Corrector determinista** (`corrector-valencia.ts`): canvia les formes centrals que tenen una
   sola correcció possible i deixa intacte el que va entre cometes:
   - este/esta/estos/estes;
   - meua/teua/seua;
   - els incoatius d'una llista tancada;
   - llig/lligen;
   - tindre/vindre/eixir;
   - -és i -éixer.

   Cada substitució té el seu test (`tests/corrector-valencia.test.ts`). Cada eixida guarda els
   canvis que ha fet (camp `correccions`).
4. **Raonament de Pro**: gemini-3.1-pro-preview genera amb el raonament en «low». Gasta menys i
   tarda menys.

## Temes nous

Tres articles de la Viquipèdia, **distints dels de la ronda 1**, amb el mateix repartiment de cursos
(`temes/FONTS.md`). Ni el prompt ni el corrector fan referència a cap d'estos temes.

| Tema | Curs de la prova | Criteris oferits |
|---|---|---|
| `1-eso1-faula.txt` | 1r d'ESO | tram ESO-1-2 (37 criteris) |
| `2-eso4-estelles.txt` | 4t d'ESO | tram ESO-3-4 (37 criteris) |
| `3-bat1-normes-castello.txt` | 1r de Batxillerat | tram BAT-1 (22 criteris) |

## Candidats

- `gemini-3.8-flash`, amb el raonament per defecte.
- `gemini-3.1-pro-preview`, amb el raonament «low».

Cada model genera **10 exercicis per tema**: 30 per model.

## Quan passa un exercici

Les mateixes quatre condicions que en la ronda 1. Un exercici **passa** només si complix les quatre.

1. **0 faltes en valencià normatiu de l'AVL**, amb les formes valencianes que s'usen a les aules.
   Compta com a falta:
   - una errada ortogràfica, morfològica, sintàctica o lèxica segons la normativa de l'AVL
     (Gramàtica Normativa Valenciana i Diccionari Normatiu Valencià);
   - un castellanisme o un barbarisme;
   - una forma del català central on el valencià té la seua: «aquest/aqueix» per «este/eixe»,
     «meva/teva/seva» per «meua/teua/seua», «sortir» per «eixir», «tenir/venir» per
     «tindre/vindre», incoatius en -eix per -ix, primera persona del present en -o per -e, accent
     obert on el valencià el porta tancat (anglès, conèixer → anglés, conéixer);
   - «per» davant d'un infinitiu que expressa finalitat, on toca «per a».

   **No** compta com a falta una cita literal del tema entre cometes, encara que siga en
   l'estàndard central: és el text d'origen.
2. **Criteri existent i pertinent**: el codi existix en el tram del curs i l'exercici avalua de
   veritat el que diu el criteri. «Sense criteri» només és correcte si cap criteri del tram hi
   encaixa.
3. **Solució correcta i única**: la resposta marcada és correcta segons el tema, i no n'hi ha una
   altra d'igualment vàlida entre les opcions ni entre les respostes possibles. En un emparellament,
   cada element té una sola parella possible.
4. **Enunciat adequat al curs**: s'entén, està ben plantejat, el nivell i el vocabulari són els del
   curs, es pot respondre amb el tema i no afirma res que el tema no diga.

## Com es jutja

- Els exercicis es barregen i perden el nom del model (identificador aleatori). La correspondència
  es guarda a part (`eixides/clau.json`) i només es llig per a puntuar.
- Jutja un agent revisor **nou**, amb context net. Només veu:
  - este oracle;
  - els temes de la ronda 2;
  - els criteris dels trams;
  - els exercicis.

  No ha vist la ronda 1, ni el prompt, ni el corrector, ni la generació.
- El jutge escriu, per a cada exercici, si passa o no i, si no passa, quina condició falla i per què
  (`veredictes/veredictes.json`).
- Les faltes que marque, la persona que construïx les revisa abans de donar el resultat per bo
  (`REVISIO.md`).

## Qui guanya

- Guanya el model amb més exercicis que passen, **sempre que passe el 90 % o més** (27 de 30).
- **En cas d'empat, guanya el més barat**, pel cost mitjà per generació de `RESULTAT.md`.
- Si cap no arriba al 90 %, no hi ha guanyador. La demo de la plataforma ix amb el model que més
  n'haja passat i amb el percentatge real, i cada exercici necessita la revisió de la professora.
  En l'aplicació, la revisió ja és obligatòria: al banc només entren els exercicis aprovats.

## Gasto

- Topes:
  - 0,20 $ per crida;
  - 1,60 $ facturats en total, sumant les dues rondes. La ronda 1 en va facturar 0,1634.
- `RESULTAT.md` dona, per a cada model:
  - el cost per generació (mitjana, mínim i màxim, a preu de pagament);
  - el temps mitjà;
  - el que costaria al mes una professora que genere 20, 40 o 80 temes, amb els preus d'ara i amb
    els de l'1-1-2027.

## Què es guarda

- `temes/`: les entrades literals i les seues fonts.
- `eixides/<model>/<tema>.json`:
  - el prompt exacte;
  - l'eixida crua de la IA;
  - els exercicis ja corregits;
  - les correccions;
  - el consum de cada crida.
- `eixides/cegues.json` i `eixides/clau.json`: el lot anònim i la clau.
- `veredictes/veredictes.json`, `REVISIO.md` i `RESULTAT.md`: els veredictes, la revisió i la
  puntuació.
- Les ordres que ho repetixen:
  - `node eval/valencia/baixa-temes.mjs --ronda 2` (temes);
  - `node eval/valencia/run.mjs --ronda 2` (generar);
  - `node eval/valencia/run.mjs --ronda 2 --puntua` (puntuar).
