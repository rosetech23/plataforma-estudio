# Revisió dels veredictes de la ronda 1

Revisió feta el 3-12-2026 per qui construïx la prova, com demana l'oracle («Les faltes que marque, la
persona que construïx les revisa abans de donar el resultat per bo»). Puntuació en `RESULTAT.md`.

## Les 23 faltes marcades

He revisat una per una les 23 que el jutge no fa passar (16 de llengua, 7 de criteri) contra el text
de l'exercici. **Les confirme totes.** No n'he canviat cap veredicte.

- **Llengua.** Tota falta de llengua marcada és una de les que l'oracle nomena expressament o una falta
  gramatical clara:
  - incoatius en -eix: produeix, defineix, sorgeix, serveix, compleix;
  - «aquest/aquests/aquestes» per «este/estos/estes»;
  - «per» + infinitiu de finalitat per «per a»;
  - complement directe amb «a» («anomena Kloss a la variant»);
  - «francès» per «francés» i «ocupi» per «ocupe»;
  - concordança: «les varietats… són propencs» en lloc de «propenques»;
  - gerundi de posterioritat;
  - «Mantinguen» en una opció que contesta «Quina característica presenten…?», on toca l'indicatiu
    «Mantenen».
- **Criteri.** Les 7 decisions de criteri són raonables: preguntes de dades literals del text
  marcades amb 3.3 (tipologies i trets del gènere), 3.4 (contrast de fonts digitals), 5.1 (producció
  escrita), 12.1 (reflexió gramatical) o 1.4 (prejudicis), quan el criteri que avaluen és el de
  comprensió.
- **La decisió més discutible** és comptar com a falta «per» + infinitiu de finalitat. La mantinc: a
  les aules valencianes s'ensenya «per a» davant d'infinitiu final. Si no es comptara, només en
  canviaria un exercici (3bd0ecd1, de gemini-3.5-flash-lite), i no canviaria cap guanyador.

## Les que el jutge fa passar

He passat el detector determinista de l'aplicació (`src/features/ejercicios/lint-valencia.ts`) i
una cerca de formes en -eix i de «per» + infinitiu pels 49 exercicis que passen. **No n'ha eixit
cap.**

## Per què cap model arriba al 90 %

- **gemini-3.8-flash** fa 24 de 25 exercicis bons (96 % dels que genera), però en perd 5 dels 30
  perquè no arriben vius a la validació. En els cinc, la IA va tornar un exercici de tipus test sense
  el camp `opcio_correcta`. L'esquema de l'eixida el tenia com a opcional, i sense saber quina és la
  resposta correcta l'exercici es descarta. Ho mateix li passa a gemini-3.6-flash en 4 dels 13
  exercicis que li falten. Els altres 9 són del tema 1, on només va tornar un exercici (172 tokens
  d'eixida).
- **gemini-3.5-flash-lite** els genera tots, però en falla 16 de 30: 11 per llengua (sobretot formes
  centrals) i 5 per criteri.

## Què canvia per a la ronda 2

Ho fixa `ronda-2/ORACLE.md`, escrit i publicat abans de generar.
