# Revisió dels veredictes de la passada 1 (gramàtica)

Revisió feta el 3-12-2026 per qui construïx la prova, com demana l'oracle. El jutge (agent nou, context
net) ha vist l'oracle i el lot anònim de 23 exercicis (`eixides/cegues.json`). En fa passar 15.
Puntuació en `RESULTAT.md`.

## Les 8 faltes marcades

Les confirme totes. Dos són de gemini-3.8-flash; sis, de gemini-3.1-pro-preview.

| Exercici | Model | Condició | Falta | Revisió |
|---|---|---|---|---|
| cce3f1a3 | Flash | 3 | «costa d'entendre-ho» amb un antecedent masculí determinat («L'argument»): no va «ho». | Confirmada. És un error de context que el diccionari no pot vore. |
| ea5c247b | Flash | 1 | «la professora li va portar tres»: falta «en» amb el quantificador, i «li» no té referent. | Confirmada. Mateix tipus d'error. |
| 20c888f5 | Pro | 2 | «hi dediquem»: amb un CI inanimat, «li» també es pot defendre. | Confirmada, i és la més discutible: el buit no té una sola resposta segura. |
| c6254428 | Pro | 3 | «pregunta-li'l a la professora»: el que es pregunta no és «l'exercici»; va «pregunta-li-ho». | Confirmada. |
| f42343de | Pro | 1 | Oració que repetix la mateixa predicació i barreja perifràstic i perfet. | Confirmada. |
| 9ad0cd55 | Pro | 1 | La retroalimentació diu «-s» en compte de «vocal + s» en la regla de les planes. | Confirmada. Ensenyaria a escriure malament plurals comuns. |
| fc8759f6 | Pro | 1 | El mateix error de la regla, en les agudes. | Confirmada. |
| fcc9049d | Pro | 1 | «espere aprovar tot» (amb «tot» de CD cal «ho») i la retroalimentació diu que «exàmens» és esdrúixola. | Confirmada. |

## Què se n'aprén (i què canvia en la passada 2)

- Les faltes de Flash són de pronom segons el context: el diccionari diu que «entendre-ho» existix, però
  no que siga el que va. És el mateix problema que el d'«història/historia».
- Les regles de la retroalimentació escrites per la IA fallen (tres de les sis faltes de Pro).
- Per això la passada 2 (annex de l'`ORACLE.md`) afig la segona comprovació a tots els buits de pronoms i
  als d'accents amb homògrafs, i posa una regla fixa i revisada en lloc de la de la IA.
