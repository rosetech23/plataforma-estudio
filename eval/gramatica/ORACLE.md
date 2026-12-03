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
