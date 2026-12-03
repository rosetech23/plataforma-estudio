# Revisió dels veredictes de la passada 3 (gramàtica, només pronoms febles)

Revisió feta el 4-12-2026 a les 00:00 per qui construïx la prova, com demana l'oracle. El jutge a cegues
(agent nou, context net) ha vist l'oracle amb els seus annexos i el lot anònim d'11 exercicis
(`cegues.json`), tots de B (Flash amb el text «-us» corregit). En fa passar 5. Puntuació en `RESULTAT.md`.

**El resultat no es toca: B no és apte.** 11 lliurats de 18 demanats (cal arribar a 12) i 5 de 11 passen
(45,5 %; cal el 90 %). Encara que es girassen els dos veredictes dubtosos de baix, seria 7 de 11
(63,6 %) i continuaria sense arribar als 12: **no apte per les dos condicions**.

## Les 6 faltes marcades

| Exercici | Curs | Condició | Falta | Revisió |
|---|---|---|---|---|
| 25afd553 | 2ESO | 2 | Buit 2: «nosaltres la vam entregar» també és correcte (el complement indirecte es pot ometre). Buit 3: «ningú no el va entendre» (l'àrbitre) també té sentit. | Confirmada. El buit 2 sol ja el fa caure. |
| 285747c9 | 2ESO | 2 | Buit 2: «Sara les va dictar» també és correcte. | Confirmada. A més, el text no deixa clar a qui les dicta («ens va demanar»). |
| 977105a4 | 2ESO | 2 | Buit 3: «Mireia el va enviar per correu» també és correcte. | Confirmada. |
| ca4c9174 | 1BAT | 1 | «A l'actor protagonista, el públic va fer moltes preguntes»: un complement indirecte dislocat a l'esquerra demana el pronom que el reprén («li va fer»). | Confirmada. És text del model, no d'un buit. |
| 4c73955c | 2BAT | 2 | Buit 5: «comprovar-lo» (el disseny final) val tant com «comprovar-ho». | Dubtosa. «-ho» recull la pregunta («si agradaria al públic») i és la lectura més directa, però «comprovar el disseny» també es pot llegir. Es manté el veredicte del jutge: en Moodle, un alumne que tria «-lo» no s'equivoca. |
| 42e5be97 | 1BAT | 3 | Buit 5: «li la presentarem a la direcció del centre» duplica el complement indirecte, que ja va darrere del verb; en registre formal es diu «la presentarem», i «la» no és entre les opcions. | Dubtosa. El jutge cita la GNV de l'AVL; no l'he tornada a consultar. La duplicació és habitual en la llengua parlada i les gramàtiques no la condemnen igual en tots els registres. Es manté el veredicte del jutge. |

Les 6 faltes són dels buits o del text que escriu el model. **Cap no és del text fix**: la regla amb
«-us» (commit 9a1da00) no té cap falta en cap dels 11 exercicis, i cap còpia cega no conté «'us».

## El que el jutge va donar per bo amb dubte (no canvia cap veredicte)

- 4c73955c, buit 3: «-se» davant de «-nos». El subjecte és «l'equip de redacció» (tercera persona), per
  tant «-se» és el bo.
- 25afd553, buit 6: «n'oferí» davant de «les oferí». «Maduixes» va sense article, i per això la norma
  demana «en».
- ea6d89c9, buit 2: «-la» (la proposta) davant de «-lo» (el tema). L'antecedent immediat és la proposta.

## L'execució accidental

A les 23:44:55 es va executar el script sense voler, abans de l'annex definitiu (8894f66, 23:46:22). El
que va generar està en `descartada-accidental/` sense mirar ni puntuar, amb la nota i el cost comptat a
l'alça (`NOTA.md`). La passada que compta es va generar sencera després de l'annex: la primera crida és de
les 23:47:28.

## Què se n'aprén

- La fallada d'ara és una altra: ja no és la regla escrita per nosaltres, és l'**ambigüitat dels
  distractors** (condició 2). En tres exercicis de 2ESO, el distractor és la mateixa resposta sense el
  complement indirecte («la» davant de «li la»), i ometre'l també és correcte.
- La segona comprovació (Pro) i la porta determinista comproven que la correcta siga bona, però no que
  els distractors siguen dolents en eixe context. Per als pronoms febles caldria una comprovació que mire
  cada distractor dins del text.
- Rendiment: de 18 demanats en passen la porta 11. En l'aplicació se'n demanen més quan en falten; en la
  prova, no.
- Conseqüència (decisió de 83, 3-12 23:42): els pronoms febles naixen «propuesto», els revisa la
  professora, i el Repàs diari porta només accentuació (`src/features/ejercicios/aprovacio.ts`, commit
  d1d2667).
