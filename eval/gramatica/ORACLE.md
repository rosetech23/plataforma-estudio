# Oracle de la prova a cegues dels exercicis de gramàtica (omplir buits)

Escrit el 3-12-2026, **abans de generar cap exercici de gramàtica**: el commit d'este fitxer és anterior
al de les eixides (`git log --follow eval/gramatica/ORACLE.md`). L'oracle de la ronda 2
(`../valencia/ronda-2/ORACLE.md`) no cobrix estos exercicis.

## Per què

Rosa, 3-12-2026 a les 20:37 («molt important»): exercicis d'omplir buits de **pronoms febles** i
d'**accentuació**, amb la resposta correcta **comprovada** i no només generada. Es porten a Aules com a
qüestionaris Cloze en Moodle XML. «És millor que no isca a que isca malament.»

## L'exercici

Un text curt amb buits, marcats amb `___`. Cada buit és un desplegable amb una opció correcta i una,
dos o tres d'incorrectes (els distractors). Hi ha dos tipus:

- `pronoms_febles`: en cada buit va un pronom feble o una combinació de pronoms. La IA escriu el text,
  la forma correcta i els distractors.
- `accentuacio`: en cada buit va una paraula, i les opcions són la mateixa paraula amb accents
  distints o sense accent. La IA escriu el text i tria les paraules. **Els distractors no els fa la
  IA**: els fa el codi, i ha de ser determinista.

## Comprovació determinista (abans del jutge)

El codi (`src/features/ejercicios/verifica-gramatica.ts`) comprova cada exercici amb el diccionari
ortogràfic valencià de Softcatalà (`dictionary-ca-valencia` 3.0.0, Jaume Ortolà, fonts DNV i DOPV de
l'AVL), amb el motor hunspell real (`hunspell-asm`, en WASM). És la mateixa funció que usa
l'aplicació: no hi ha cap camí només per a la prova.

**Accentuació**, en cada buit:

1. La forma correcta ha de ser al diccionari. Si no hi és, l'exercici sencer no ix (el text quedaria
   amb una falta).
2. Els distractors ixen de la mateixa paraula: sense accent, o amb un accent en una de les dos
   últimes vocals (à; è, é; í; ò, ó; ú). Només es queden els que el diccionari **rebutja**. Una
   variant que el diccionari accepta (mes/més, te/té, angles/anglés, cafè/café) no es fa servir mai:
   podria ser correcta en un altre context, o és una doble accentuació que l'AVL admet.
3. Si no en queda cap, el buit es tanca: la paraula correcta torna al text i el buit desapareix.

**Pronoms febles**, en cada buit:

1. La forma correcta i els distractors només poden contindre pronoms febles: em, me, m', et, te, t',
   es, se, s', el, lo, l', la, ho, els, los, les, li, ens, nos, us, vos, en, ne, n', hi i les seues
   formes reduïdes ('m, 't, 's, 'l, 'ls, 'ns, 'us, 'n), soles o combinades amb guionet, apòstrof o
   espai.
2. Una forma enganxada al verb (enclítica, o elidida davant del verb) ha de ser al diccionari tal com
   queda escrita amb el verb: «compra'ls» sí, «compra-los» no; «l'he» sí.
3. Davant d'un verb que comença per vocal o h, la forma correcta no pot ser una forma que s'apostrofa
   (el, lo, em, me, et, te, es, se, en, ne): «el he» no. I una forma apostrofada no pot anar davant de
   consonant.
4. Si la forma correcta és «la» o «l'» i el verb comença per i, u, hi o hu, el buit no ix: l'elisió
   depén de l'accent i no es pot comprovar.
5. Un distractor que és una altra forma **del mateix pronom** només es queda si és incorrecte de
   segur: davant de consonant, «em» i «me» (i et/te, es/se, el/lo, en/ne, us/vos) es poden admetre
   totes dos, i l'altra no es posa; darrere del verb, l'altra forma es queda només si el diccionari
   la rebutja. Les combinacions que l'AVL admet de dos maneres (li'l / l'hi, li la / la hi,
   li'ls / els hi, li les / les hi, li ho / l'hi, li'n / n'hi) no s'enfronten mai.
6. Si la forma correcta falla, l'exercici sencer no ix. Si només fallen els distractors, el buit es
   tanca com en l'accentuació.

Un exercici ix només si li queden **3 buits o més**. El que no ix no arriba a la professora ni al
jutge: compta com a no lliurat.

## Quan passa un exercici

El jutja un agent revisor **nou**, amb context net. Un exercici **passa** només si complix les cinc
condicions, i cada buit ha de complir les seues.

1. **0 faltes en valencià normatiu de l'AVL** en tot el text, amb les respostes correctes posades.
   Compten com a falta les mateixes coses que en la ronda 2: errades ortogràfiques, morfològiques,
   sintàctiques o lèxiques segons la Gramàtica Normativa Valenciana i el Diccionari Normatiu
   Valencià; castellanismes i barbarismes; formes del català central on el valencià té la seua
   (este, meua, eixir, tindre, incoatius en -ix, primera persona en -e, anglés/conéixer); «per»
   davant d'un infinitiu de finalitat.
2. **Una sola resposta vàlida en cada buit**: la marcada com a correcta és vàlida segons l'AVL en eixe
   context, i cap distractor no ho és. Si un distractor també seria correcte, el buit falla.
3. **La forma correcta és la bona**:
   - pronoms febles: el pronom correspon a la funció (complement directe, indirecte, «en», «hi»,
     «ho», reflexiu) i al referent (gènere i nombre), i la forma (plena, reforçada, elidida o
     reduïda), la combinació, l'ordre i la posició (proclítica o enclítica, amb guionet o apòstrof)
     són les que demana l'AVL;
   - accentuació: la paraula està ben escrita i és la forma valenciana que s'ensenya a les aules.
4. **Es pot resoldre amb el text**: el referent del pronom apareix en el text o es deduïx sense
   dubte, i el buit no depén d'una informació que l'alumnat no té.
5. **Adequat al curs**: s'entén, el nivell i el vocabulari són els del curs, i el criteri és un codi
   del tram que avalua la reflexió sobre la llengua (o «sense criteri» si cap no hi encaixa).

## La prova

- **Cursos**: 1r d'ESO (tram ESO-1-2), 4t d'ESO (ESO-3-4) i 1r de Batxillerat (BAT-1), els mateixos
  trams que en la ronda 2.
- **Sense material**: frases noves, adequades al curs. És el cas del repàs diari, l'ús principal.
  Amb un tema pujat, el prompt és el mateix més el text del tema: no es prova a banda.
- **Candidats**: `gemini-3.8-flash` (raonament per defecte) i `gemini-3.1-pro-preview` (raonament
  «low»), els de la ronda 2.
- **Quantitat**: per a cada model, cada curs i cada tipus, una crida que demana 3 exercicis de 6
  buits. En total, 18 exercicis demanats per model.

## Com es jutja

- Els exercicis lliurats es barregen i perden el nom del model (identificador aleatori). La
  correspondència es guarda a part (`eixides/clau.json`) i només es llig per a puntuar.
- El jutge veu el text amb els buits numerats i, per a cada buit, les opcions amb la correcta
  marcada. **No** veu l'explicació que dona la IA de cada buit, ni el prompt, ni el codi.
- Per a cada exercici escriu si passa o no, quina condició falla i, per a cada buit, si és correcte
  (`veredictes/veredictes.json`).
- Les faltes que marque, la persona que construïx les revisa abans de donar el resultat per bo
  (`REVISIO.md`).

## Qui guanya

- **Precisió**: passen / lliurats. És el que importa: el que veu la professora.
- **Rendiment**: lliurats / demanats (18). És el que costa cada exercici bo.
- Un model és **apte** si la precisió és del 90 % o més i en lliura almenys 12 dels 18.
- Entre els aptes guanya el de més precisió; **en cas d'empat, el més barat** per cost mitjà de
  crida.
- Si cap no és apte, els exercicis de gramàtica ixen igual, perquè la revisió de la professora ja és
  obligatòria (al banc només entren els aprovats), però a la pantalla es diu que la IA s'hi equivoca
  i el percentatge real.
- També es dona, per a informació, el percentatge de buits correctes.

## Gasto

- Topes: 0,20 $ per crida; 1,60 $ facturats en total sumant totes les rondes. Abans d'esta prova
  s'han facturat 0,448 $.
- `RESULTAT.md` dona, per model, el cost mitjà per crida i per exercici lliurat, i el temps.

## Què es guarda

- `eixides/<model>/<curs>-<tipus>.json`: el prompt exacte, l'eixida crua de la IA, el que ha descartat
  la comprovació (i per què) i el consum.
- `eixides/cegues.json` i `eixides/clau.json`: el lot anònim i la clau.
- `veredictes/veredictes.json`, `REVISIO.md` i `RESULTAT.md`.
- Les ordres: `node eval/gramatica/run.mjs` (generar) i `node eval/gramatica/run.mjs --puntua`.

---

## Annex del 3-12-2026, 23:21 — passada 2 (porta nova)

Escrit **abans de generar cap eixida de la passada 2** (el commit d'este annex és anterior al de
`passada-2/`). Les cinc condicions, el jutge nou amb context net, la revisió de les faltes i el llindar
(**precisió ≥ 90 % i almenys 12 lliurats de 18**) **no canvien**.

### Per què

1. a7 va trobar que «historia» passava com a correcta: el diccionari l'accepta perquè és una forma
   d'historiar. En 27 dels 72 buits d'accentuació de la passada 1, les dos formes eren paraules.
2. Rosa, 3-12 a les 21:31: els accents dubtosos no poden esperar l'aprovació de la professora, perquè
   la plataforma ha de funcionar sense que ningú aprove cada exercici.
3. Passada 1 (dalt i `RESULTAT.md`): Flash 13/15 (86,7 %), **no apte**. Les dos faltes de Flash són de
   pronom segons el context.

### Què canvia en la porta (`src/`, mateix codi per a l'aplicació i per a la prova)

1. **Accentuació, regla 2.** Una variant que el diccionari accepta i que no és una doble accentuació
   (els homògrafs: història/historia, més/mes, què/que) **ara sí és distractor**: és el que més
   interessa ensenyar (Rosa, 21:25). El buit passa per la segona comprovació. Les dobles accentuacions
   (café/cafè) continuen fora.
2. **Diacrítics suprimits** (reforma de 2016; el DNV escriu «dona» sense accent): si la correcta n'és
   un (dóna, sóc, fóra…), l'exercici no ix; com a opció, no s'oferixen mai.
3. **Segona comprovació** (nova). Una crida nova, a temperatura 0, que **no veu la resposta del
   generador**, tria la forma de cada buit de pronoms i de cada buit d'accentuació amb homògrafs (les
   opcions, en ordre alfabètic, o «dubte»). També diu si la frase, amb la seua forma, és correcta. Si no
   coincidix, si dubta o si marca la frase, l'exercici no ix.
   - Model: gemini-3.1-pro-preview, distint del generador.
   - Banc previ: `segona/`, amb l'oracle `casos.json` escrit abans. Flash i Pro van fer 32/32.
4. **Retroalimentació**: un text fix i revisat per tipus (`regles-gramatica.ts`), no el de la IA. El
   jutge el veu i el jutja com la resta (condició 1).
5. En l'aplicació, si en falten, es demanen més (una ronda més). **En la prova no**: una crida per cas,
   com en la passada 1, perquè el rendiment siga comparable.

### La prova

- **Només gemini-3.8-flash**, que és el model de la demo (decisió de 83).
- **Conjunt A, reverificades**: les mateixes eixides crues de Flash de la passada 1, per la porta nova,
  sense generar res.
  - Té biaix: la porta es va decidir després de vore els veredictes d'estes eixides.
- **Conjunt B, noves**: una generació nova de Flash amb la cadena nova (el prompt d'accentuació admet
  homògrafs). Són 6 crides de 3 exercicis de 6 buits, igual que en la passada 1.
- Els dos conjunts van en **un sol lot anònim**, i la clau diu de quin conjunt és cada exercici. El
  jutge veu el mateix que en la passada 1: el text amb els buits numerats, les opcions, la correcta
  marcada i la retroalimentació.
- Es puntua cada conjunt per separat amb el llindar de dalt.
  - **Mana B**, perquè no té biaix. A es dona per a comparar.
  - Si B no arriba, la demo ix amb el percentatge real i es diu (pla B de 83).
- **Mètrica de l'accentuació** (per a a7):
  - dels buits d'accentuació que passen el filtre, quants tenen la resposta correcta segons el jutge,
    i, d'ells, quants tenien homògrafs;
  - quants buits i quants exercicis ha descartat la segona comprovació.
- **Gasto**: el límit total de 1,60 $ continua.

## Annex del 3-12-2026, 23:46 — passada 3 (només pronoms febles)

Escrit **abans de generar cap eixida de la passada 3** (el commit d'este annex és anterior al de
`passada-3/`). Les cinc condicions, el jutge nou amb context net, la revisió de les faltes i el llindar
(**precisió ≥ 90 % i almenys 12 lliurats de 18**) **no canvien**.

### Per què

1. Passada 2: B 8/13 (61,5 %), **no apte**. Els 156 buits van ser correctes. Les 9 faltes eren totes
   de pronoms, per la condició 1: el text fix de la regla deia «'us», i el DNV escriu «perdre-us».
2. Decisió de 83 (3-12, 23:42): els pronoms febles només naixen aprovats si passen una prova nova amb el
   text corregit. Si no la passen, naixen «propuesto» i els revisa la professora. L'accentuació naix
   aprovada amb el que ja s'ha mesurat (102/102 buits, 29/29 homògrafs).

### Què ha canviat en la porta des de la passada 2

- Commit 9a1da00 (en producció en e453223):
  - text fix: «us» darrere del verb amb guionet («perdre-us»);
  - la taula de formes del prompt també diu «-us»;
  - `esFormaPronom` rebutja «'us», de manera que un buit així ja no passa.
- **Errata d'este oracle**: la regla 1 de la comprovació determinista (dalt) llista «'us» entre les
  formes reduïdes. No es reescriu, perquè és el text del jutge. La porta és ara més estricta que eixa
  llista: només pot llevar exercicis, mai afegir-ne.
- **Per al jutge, des d'esta passada: «us» darrere del verb va amb guionet (DNV: «perdre-us»).** «'us»
  és una falta, tant en un buit com en la retroalimentació. Totes les altres formes de la regla 1 continuen
  igual.

### La prova

- **Només pronoms febles, només gemini-3.8-flash i només un conjunt nou** (B). No hi ha reverificades.
- **6 casos, un per curs**: 1ESO i 2ESO (tram ESO-1-2), 3ESO i 4ESO (ESO-3-4), 1BAT (BAT-1) i 2BAT
  (BAT-2).
  - Una crida per cas de 3 exercicis de 6 buits, com en les passades 1 i 2, que fan **18 demanats**.
  - Sense ronda extra, a diferència de l'aplicació.
- La mateixa cadena que l'aplicació: generació, porta determinista i segona comprovació
  (gemini-3.1-pro-preview).
- Un sol lot anònim. El jutge veu el mateix que en la passada 2.
- **Risc conegut i escrit abans**: en la passada 2, B va lliurar 5 dels 9 pronoms demanats, perquè la
  segona comprovació en va descartar 4. Si el rendiment es repetix, la prova pot no arribar a 12
  lliurats encara que la precisió siga alta. **El llindar no es toca**, i es reporta el que es mesure.
- **Gasto**: límit total de 2,60 $ per a totes les proves (+1,00 $, decisió de 83). Si s'hi acosta, es
  para i es reporta el que s'haja mesurat. No es lleven casos.
