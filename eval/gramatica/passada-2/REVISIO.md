# Revisió dels veredictes de la passada 2 (gramàtica)

Revisió feta el 3-12-2026 a les 23:41 per qui construïx la prova, com demana l'oracle. El jutge a cegues
(agent nou, context net) ha vist l'oracle amb el seu annex i el lot anònim de 26 exercicis (`cegues.json`):
13 de B (noves, és el que mana) i 13 d'A (reverificades, només per a comparar). En fa passar 17.
Puntuació en `RESULTAT.md`. **El resultat no es toca: B no és apte (8/13, 61,5 %).**

## Les 9 faltes marcades

Les confirme totes. Totes són de pronoms febles i totes per la condició 1, **pel text fix de la regla**,
no pels buits: en els 9 exercicis, els 54 buits són correctes segons el mateix jutge.

| Exercici | Conjunt | Condició | Falta | Revisió |
|---|---|---|---|---|
| 1d55c759 | B | 1 | La regla fixa llista «'us» entre les formes reduïdes; l'AVL escriu «-us». | Confirmada. |
| 59967cd6 | B | 1 | La mateixa. | Confirmada. |
| 8cb27ba9 | B | 1 | La mateixa. | Confirmada. |
| 931b6106 | B | 1 | La mateixa. | Confirmada. |
| cd386d97 | B | 1 | La mateixa. | Confirmada. |
| 3e07c1ed | A | 1 i 5 | La mateixa, i a més la consigna diu «segons els complements destacats anteriorment» i en el text no n'hi ha cap de destacat. | Confirmades. La 5 és lleu i la va escriure el model (no és text fix). |
| 411c6e42 | A | 1 | La mateixa. | Confirmada. |
| 5a92ca06 | A | 1 | La mateixa. | Confirmada. |
| c9066d0d | A | 1 | La mateixa. | Confirmada. |

**Comprovació de la falta, no creguda:** el DNV de l'AVL, entrada «us», dona l'exemple «Voleu perdre-us
de vista?», amb guionet (avl.gva.es/lexicval, consultat el 3-12-2026 a les 23:40). «'us» no apareix.

## Què s'ha corregit (després de la passada, sense tocar-ne el resultat)

Commit 9a1da00, desplegat en producció en e453223:

- el text fix de la regla de pronoms (`src/features/ejercicios/regles-gramatica.ts`): «us» darrere del verb
  amb guionet («perdre-us»);
- la taula de formes del prompt de generació (`prompt.ts`), que també deia «'us»;
- la porta determinista (`verifica-gramatica.ts`): `esFormaPronom` ja no accepta «'us». Abans, un buit amb
  «'us» passava el diccionari.

**No s'ha tocat `ORACLE.md`**, encara que la seua regla 1 de pronoms també nomena «'us». És el text del
jutge i no el modifica qui construïx la prova. Ho ha de decidir 8d o 83.

## El que el jutge va donar per bo amb dubte (no canvia cap veredicte)

- 59967cd6, buit 3: «l'entrena» és forçat; ell preferiria «s'entrena».
- 411c6e42, buit 5: «els ho» també cabria, però no és entre les opcions.
- 931b6106, buit 6: no admet «-ho» perquè el referent és masculí.
- c9066d0d, buit 1: «renunciar-hi».
- f8976087 (accentuació) passa, però el text diu «cinqué lloc» i després «eixa medalla». És una
  incoherència, no una falta de l'AVL.
- En 1BAT, els exercicis d'accents fan servir paraules molt bàsiques per al nivell.

## Què se n'aprén

- La segona comprovació i la porta funcionen en els buits: 156 de 156 correctes, amb els 29 homògrafs
  d'accentuació comprovats un a un. El que falla és un text fix escrit per nosaltres, que la passada 1
  no podia vore perquè llavors la regla l'escrivia la IA.
- Un text fix s'ha de comprovar contra el DNV o la GNV com qualsevol eixida del model: és el que més
  pesa, perquè ix en tots els exercicis d'eixe tipus.
- El jutge diu que, amb «-us», en passarien 8 dels 9. És la seua lectura, **no un veredicte**. En B
  serien 13 de 13, però per a saber-ho de debò cal una passada nova, i això ho decidixen 83 i 8d.
