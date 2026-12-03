# Revisió dels veredictes de la ronda 2

Revisió feta el 3-12-2026 per qui construïx la prova, com demana l'oracle («Les faltes que marque, la
persona que construïx les revisa abans de donar el resultat per bo»). Puntuació en `RESULTAT.md`.

El jutge, un agent nou amb context net, ha vist només l'oracle, els temes, els criteris i el lot
anònim. Fan passar 47 dels 60 exercicis.

## Les 13 faltes marcades

He revisat una per una les 13 contra el tema i l'exercici. **Les confirme totes** i no n'he canviat
cap veredicte. N'hi ha 10 de gemini-3.1-pro-preview i 3 de gemini-3.8-flash.

| Exercici | Condició | Falta | Revisió |
|---|---|---|---|
| b9c5a2b4 | 1 · llengua | «Foner a Burjassot» per «Forner». El tema parla d'una família de forners, i un foner és qui fon metalls. | Confirmada. |
| 842dd3f7 | 1 · llengua | «personatges animats com inanimats» en la retroalimentació, on cal «tant animats com inanimats». | Confirmada: sense «tant», la correlació no es tanca. |
| 6b700658 | 1 · llengua | «Asia Menor» entre les respostes acceptades, on cal «Àsia Menor». | Confirmada: acceptar-la dona per bona una falta d'accent. |
| 98c280e6 | 2 · criteri | 3.3 (gèneres i estructura) per a emparellar obres amb el gènere que diu el text. | Confirmada. És **la més discutible**: emparellar obra i gènere toca el gènere, però l'alumnat només copia el que diu el text. Si passara, Pro faria 21 de 30 i no canviaria res. |
| 1d1b0346 | 2 · criteri | 9.2 (interpretar obres) per a un vertader o fals literal del text biogràfic. | Confirmada. |
| 4813d0be | 2 · criteri | 9.2 per a una dada literal («així s'ancorava per sempre el tema de la mort»). | Confirmada. |
| 9787e11b | 2 · criteri | 1.1 (llengües i varietats) per a omplir buits de comprensió («República», «acord»). | Confirmada: el criteri s'ha triat pel tema del text, no pel que fa l'alumnat. |
| 8f44948f | 2 · criteri | 1.1 per a preguntar quin model ortogràfic es va seguir, que és una dada literal. | Confirmada, pel mateix motiu. |
| 98476bc9 | 3 · solució | En l'emparellament, «sense la llista d'entitats i personalitats signants» també val per a l'*Almanaque de Las Provincias*. | Confirmada: el tema ho diu de totes dos publicacions. |
| 838667ce | 3 · solució | Carles Salvador també encaixa amb «Redactor de les normes». | Confirmada: el tema diu que la redacció definitiva «fou obra de Lluís Revest i Carles Salvador». |
| d65a0110 | 3 · solució | En «com ara ___, cigonyals o cables» també valen «èmbols» i «grues», i només s'accepta «màquines». | Confirmada. |
| b02f3879 | 4 · enunciat | L'enunciat diu que Ovidi Montllor era «cantant i actor alcoià», però el tema no diu ni que fóra actor ni que fóra d'Alcoi. | Confirmada. És cert fora del text, però l'oracle no admet afirmacions que el tema no fa, i la pregunta diu «segons el text». |
| 1188f244 | 4 · enunciat | Diu que les Normes «es van publicar» al febrer de 1933, però el tema diu que la redacció «no estigué enllestida fins al febrer de 1933». | Confirmada. |

## Les que el jutge fa passar

Sobre els 47 exercicis que passen he executat tres comprovacions:

- el detector de l'aplicació (`lint-valencia.ts`), que des de hui també marca la primera persona dels incoatius en -eixo («serveixo» → «servisc»);
- una cerca de «per» seguit d'infinitiu;
- el diccionari valencià.

**El detector i la cerca no troben res.** El diccionari només marca paraules que no són faltes:

- noms propis (Andrés, Burns, Pizcueta, Matutano, Vandendorpe…);
- títols en una altra llengua (*Primera soledad*, *Disciplina clericalis*);
- l'«IEC»;
- «faulística», que és del tema original.

## Per què ara sí que n'hi ha un d'apte

- **gemini-3.8-flash** fa passar 27 dels 30: el 90 %, el llindar exacte de l'oracle. En la ronda 1 se li perdien 5 de 30 per l'esquema, i ara no se'n perd cap. Les tres faltes són d'un tipus que una revisió ràpida veu: dos enunciats que afirmen més que el text i una correlació mal tancada.
- **gemini-3.1-pro-preview** fa passar 20 dels 30. La meitat de les seues faltes són de criteri, i tres són de solució no única. Tria el criteri pel tema del text i no pel que fa l'alumnat.
- Que Flash quede just en el 90 % vol dir que la revisió de la professora continua sent necessària, i l'aplicació ja l'exigix: al banc només entren els exercicis aprovats.
