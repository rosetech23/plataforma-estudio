// La comprovació determinista dels exercicis de gramàtica, amb el diccionari valencià real.
import { beforeAll, describe, expect, it } from 'vitest';
import { diccionari, paraulesDesconegudes, type Diccionari } from '@/features/ejercicios/diccionari';
import type { Desplegable, Exercici } from '@/features/ejercicios/esquema';
import { DIACRITICS_SUPRIMITS, esFormaPronom, HOMOGRAFS_CONEGUTS, variantsAccent, verificaGramatica } from '@/features/ejercicios/verifica-gramatica';

let d: Diccionari;
beforeAll(async () => {
  d = await diccionari();
});

const ex = (tipus: 'pronoms_febles' | 'accentuacio', enunciat: string, desplegables: Desplegable[]): Exercici => ({
  tipus,
  criteri: null,
  enunciat,
  opcions: null,
  solucio: { desplegables },
  retroalimentacio: '',
});
const b = (correcta: string, ...distractors: string[]): Desplegable => ({ correcta, distractors });

describe('diccionari valencià (Softcatalà, hunspell)', () => {
  it.each([
    ['café', true], ['cafe', false], ['també', true], ['tambe', false], ['història', true], ['examen', true],
    ['exàmen', false], ['exàmens', true], ['perquè', true], ['perqué', false], ['pel·lícula', true], ['pellícula', false],
    ["compra'l", true], ['compra-lo', false], ['comprar-lo', true], ["comprar'l", false], ['beu-lo', true], ["l'he", true],
    ["l’he", true], ["dona-li'l", true], ["compra'ls", true], ['compra-los', false],
  ])('%s → %s', (p, esperat) => {
    expect(d.correcta(p)).toBe(esperat);
  });

  it('paraulesDesconegudes avisa del que no hi és, sense mirar les cites', () => {
    expect(paraulesDesconegudes(d, 'El cafe és calent i la pellícula, llarga. «Tambe»')).toEqual(['cafe', 'pellícula']);
  });
});

describe('variantsAccent', () => {
  it.each([
    ['café', ['cafe', 'cafè', 'càfe']],
    ['examen', ['examèn', 'examén', 'exàmen']],
    ['història', ['historia']],
    // La tercera vocal per la cua, per a les esdrúixoles: «historia» ha de trobar «història».
    ['historia', ['historià', 'historía', 'història', 'história']],
  ])('%s', (p, primeres) => {
    expect(variantsAccent(p).slice(0, primeres.length)).toEqual(primeres);
  });
  it('conserva la majúscula inicial i no torna la pròpia paraula', () => {
    expect(variantsAccent('Àfrica')[0]).toBe('Africa');
    expect(variantsAccent('també')).not.toContain('també');
  });
});

describe('accentuació', () => {
  it('distractors: primer l’homògraf (que passa a la segona comprovació), després variants que el diccionari rebutja; mai la doble accentuació', () => {
    const v = verificaGramatica(d, ex('accentuacio', 'Prenc ___ amb llet. Parle ___ i ___. La ___ m’agrada.', [b('café'), b('anglés'), b('francés'), b('música')]));
    expect(v.ok).toBe(true);
    if (!v.ok || !('desplegables' in v.exercici.solucio)) return;
    const [cafe, angles, , musica] = v.exercici.solucio.desplegables;
    // café/cafè: l'AVL admet les dos. Ni distractor ni marca.
    expect(cafe?.distractors).toEqual(['cafe', 'càfe']);
    expect(cafe?.homografs).toBeUndefined();
    // anglés/angles (plural d'angle): les dos són paraules; quina va ho decidix la segona comprovació.
    expect(angles?.distractors[0]).toBe('angles');
    expect(angles?.distractors).not.toContain('anglès');
    expect(angles?.homografs).toEqual(['angles']);
    // «musicà» (pretèrit literari de musicar) existix: també es marca; «musica» no existix.
    expect(musica?.homografs).toEqual(['musicà']);
    expect(musica?.distractors).toContain('musica');
    // Cap distractor és la doble accentuació, i els que no són homògrafs no existixen.
    for (const x of v.exercici.solucio.desplegables)
      for (const y of x.distractors) if (!x.homografs?.includes(y)) expect(d.correcta(y), y).toBe(false);
    // Només anglés i música van a la segona comprovació (café/cafè no: l'AVL admet les dos).
    expect(v.exercici.solucio.desplegables.map((x) => (x.homografs?.length ?? 0) > 0)).toEqual([false, true, false, true]);
  });

  it('«historia» (forma d’historiar) passa el diccionari, però va a la segona comprovació amb «història» de distractor', () => {
    expect(d.correcta('historia')).toBe(true);
    const text = 'La ___ de València és llarga. La ___ és fàcil. El ___ és bo.';
    const v = verificaGramatica(d, ex('accentuacio', text, [b('historia'), b('lliçó'), b('cafè')]));
    expect(v.ok).toBe(true);
    if (!v.ok || !('desplegables' in v.exercici.solucio)) return;
    const [historia] = v.exercici.solucio.desplegables;
    expect(historia?.homografs?.[0]).toBe('història');
    expect(historia?.distractors[0]).toBe('història');
    // I al revés: amb «història» de correcta, també hi va.
    const w = verificaGramatica(d, ex('accentuacio', text, [b('història'), b('lliçó'), b('cafè')]));
    if (w.ok && 'desplegables' in w.exercici.solucio) {
      expect(w.exercici.solucio.desplegables[0]?.homografs?.[0]).toBe('historia');
      // I es queda l'error de timbre, que el diccionari rebutja.
      expect(w.exercici.solucio.desplegables[0]?.distractors).toContain('história');
    }
  });

  it('diacrítics que ja no es posen: «dóna» de correcta no ix; amb «dona», «dóna» no s’oferix mai', () => {
    expect(DIACRITICS_SUPRIMITS.has('dóna')).toBe(true);
    const text = 'Ella ___ un llibre. La ___ és fàcil. El ___ és bo.';
    expect(verificaGramatica(d, ex('accentuacio', text, [b('dóna'), b('lliçó'), b('cafè')]))).toMatchObject({ ok: false, motiu: 'diacritic_suprimit', buit: 0, forma: 'dóna' });
    const v = verificaGramatica(d, ex('accentuacio', text, [b('dona'), b('lliçó'), b('cafè')]));
    expect(v.ok).toBe(true);
    if (!v.ok || !('desplegables' in v.exercici.solucio)) return;
    const [dona] = v.exercici.solucio.desplegables;
    expect(dona?.distractors).not.toContain('dóna');
    expect(dona?.homografs ?? []).not.toContain('dóna');
    expect(v.distractorsLlevats).toContainEqual({ buit: 0, forma: 'dóna', motiu: 'diacritic_suprimit' });
    // I «sóc», «fóra»…: cap diacrític suprimit és un parell conegut.
    for (const [a, z] of HOMOGRAFS_CONEGUTS) expect(DIACRITICS_SUPRIMITS.has(a) || DIACRITICS_SUPRIMITS.has(z), a).toBe(false);
  });

  it('«pàis» i «exàmen» no són al diccionari: l’exercici no ix', () => {
    for (const mal of ['pàis', 'exàmen']) {
      const v = verificaGramatica(d, ex('accentuacio', 'El ___ és gran. La ___ és fàcil. El ___ és bo.', [b(mal), b('lliçó'), b('cafè')]));
      expect(v).toMatchObject({ ok: false, motiu: 'correcta_fora_diccionari', buit: 0, forma: mal });
    }
  });

  it('els parells coneguts són tots dos paraules del diccionari', () => {
    for (const [a, z] of HOMOGRAFS_CONEGUTS) {
      expect(d.correcta(a), a).toBe(true);
      expect(d.correcta(z), z).toBe(true);
    }
  });

  it('si la correcta no és al diccionari, l’exercici no ix', () => {
    const v = verificaGramatica(d, ex('accentuacio', 'A ___ hi ha ___ i ___.', [b('Valencia'), b('música'), b('història')]));
    expect(v).toMatchObject({ ok: false, motiu: 'correcta_fora_diccionari', buit: 0 });
  });

  it('un diacrític (més/mes) ix amb l’altra forma de distractor i va a la segona comprovació', () => {
    const v = verificaGramatica(d, ex('accentuacio', 'Vull ___ pa, ___ llet i ___ formatge.', [b('més'), b('més'), b('més')]));
    expect(v.ok).toBe(true);
    if (v.ok && 'desplegables' in v.exercici.solucio) {
      expect(v.exercici.solucio.desplegables[0]?.distractors).toEqual(['mes', 'mès']);
      expect(v.exercici.solucio.desplegables[0]?.homografs).toEqual(['mes']);
    }
  });

  it('el buit ha de ser una paraula sencera', () => {
    const v = verificaGramatica(d, ex('accentuacio', 'La ___a és ___ i ___.', [b('músic'), b('fàcil'), b('útil')]));
    expect(v).toMatchObject({ ok: false, motiu: 'enllac' });
  });

  it('amb menys de 3 buits no ix', () => {
    const v = verificaGramatica(d, ex('accentuacio', 'Prenc ___ i ___.', [b('café'), b('llet')]));
    expect(v).toMatchObject({ ok: false });
  });
});

describe('pronoms febles', () => {
  it('formes vàlides i no vàlides', () => {
    for (const f of ["l'", "'ls", '-lo', "li'l", "l'hi", 'li ho', "se n'", "-me'l", 'els hi', "n'hi", 'Li ho', "L'"]) expect(esFormaPronom(f)).toBe(true);
    for (const f of ['lol', 'li-x', 'compra', '', "l''", '-', 'el llibre']) expect(esFormaPronom(f)).toBe(false);
    // «us» darrere del verb, amb guionet (DNV: «perdre-us»); apostrofat, no (ho va trobar el jutge de la passada 2).
    expect(esFormaPronom('-us')).toBe(true);
    for (const f of ["'us", "'us-en"]) expect(esFormaPronom(f)).toBe(false);
  });

  const text = "He comprat el llibre i ___he llegit. Vull regalar___ a Pau. Compra___ tu també. Els fills? ___ he vist.";
  it('un exercici ben fet passa, amb els distractors que no poden ser vàlids', () => {
    const v = verificaGramatica(d, ex('pronoms_febles', text, [b("l'", 'el', 'la'), b('-lo', "'l", '-el'), b("'l", '-lo', '-el'), b('Els', 'Les', "L'")]));
    expect(v.ok).toBe(true);
    if (!v.ok || !('desplegables' in v.exercici.solucio)) return;
    expect(v.exercici.solucio.desplegables.map((x) => x.correcta)).toEqual(["l'", '-lo', "'l", 'Els']);
    // «compra-lo» el rebutja el diccionari: es queda de distractor.
    expect(v.exercici.solucio.desplegables[2]?.distractors).toContain('-lo');
  });

  it('enclític que el diccionari rebutja → l’exercici no ix', () => {
    const v = verificaGramatica(d, ex('pronoms_febles', text.replace('Compra___', 'Compra___'), [b("l'", 'el'), b('-lo', "'l"), b('-lo', "'l"), b('Els', 'Les')]));
    expect(v).toMatchObject({ ok: false, motiu: 'enllac', buit: 2 });
  });

  it('forma plena davant de vocal → no ix (havia de ser elidida)', () => {
    const v = verificaGramatica(d, ex('pronoms_febles', 'El llibre? ___ he llegit. Les claus? ___ porte jo. El pa? ___ compre jo.', [b('El', "L'"), b('Les', 'Els'), b('El', "L'")]));
    expect(v).toMatchObject({ ok: false, motiu: 'elisio', buit: 0 });
  });

  it('forma elidida davant de consonant → no ix', () => {
    const v = verificaGramatica(d, ex('pronoms_febles', 'El pa? ___compre jo. Les claus? ___ porte jo. El cafe? ___ prenc.', [b("L'", 'El'), b('Les', 'Els'), b('El', "L'")]));
    expect(v).toMatchObject({ ok: false, motiu: 'elisio', buit: 0 });
  });

  it('un distractor que també podria ser vàlid es lleva: em/me davant de consonant, li’l / l’hi', () => {
    const v = verificaGramatica(d, ex('pronoms_febles', 'Jo ___ pentine. El llibre, a Pau, ___ done. Les claus? ___ porte jo.', [b('em', 'me', "m'", 'et'), b("li'l", "l'hi", 'li la'), b('Les', 'Els', 'La')]));
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.distractorsLlevats.map((x) => x.forma)).toEqual(['me', "l'hi"]);
  });

  it('«la» davant d’i/u: el buit es tanca (no es pot comprovar l’elisió)', () => {
    const v = verificaGramatica(d, ex('pronoms_febles', 'La idea? ___ imagine bé. El pa? ___ compre. Les claus? ___ porte. Els fills? ___ veig.', [b('la', "l'"), b('El', "L'"), b('Les', 'Els'), b('Els', 'Les')]));
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.tancats).toEqual([{ buit: 0, correcta: 'la', motiu: 'la_davant_i_u' }]);
      expect(v.exercici.enunciat.startsWith('La idea? la imagine bé.')).toBe(true);
    }
  });

  it('una forma que no és un pronom → no ix', () => {
    const v = verificaGramatica(d, ex('pronoms_febles', '___ he vist. ___ compre. ___ porte.', [b('lol', 'el'), b('El', "L'"), b('Les', 'Els')]));
    expect(v).toMatchObject({ ok: false, motiu: 'correcta_no_es_pronom', buit: 0 });
  });

  it('el guionet o l’espai mal posats es corregixen sense canviar cap paraula', () => {
    const v = verificaGramatica(
      d,
      ex('pronoms_febles', 'Els llibres? Hem de portar-___ a la biblioteca. El pa? ___ he comprat. Compra ___ ara. El vi? ___compre jo.', [
        b('los', 'els', 'les'),
        b("L'", 'El', 'La'),
        b("'l", '-lo', '-el'),
        b('el', "l'", 'la'),
      ]),
    );
    expect(v.ok).toBe(true);
    if (!v.ok || !('desplegables' in v.exercici.solucio)) return;
    expect(v.exercici.enunciat).toBe('Els llibres? Hem de portar___ a la biblioteca. El pa? ___he comprat. Compra___ ara. El vi? ___ compre jo.');
    expect(v.exercici.solucio.desplegables.map((x) => x.correcta)).toEqual(['-los', "L'", "'l", 'el']);
    // «-els» és una forma reforçada darrere del verb: no és vàlida mai, es queda de distractor.
    expect(v.exercici.solucio.desplegables[0]?.distractors).toEqual(['-els', '-les']);
  });

  it('una forma elidida davant de consonant no passa encara que la IA hi deixe un espai («s’ van»)', () => {
    const v = verificaGramatica(d, ex('pronoms_febles', 'Van entrar al gimnàs i ___ van quedar. El pa? ___ compre. Les claus? ___ porte.', [b("s'", 'se', 'es'), b('El', "L'"), b('Les', 'Els')]));
    expect(v).toMatchObject({ ok: false, motiu: 'elisio', buit: 0 });
  });

  it('forma reforçada darrere del verb com a correcta → no ix (el diccionari no ho para: «compra-el»)', () => {
    expect(d.correcta('compra-el')).toBe(true);
    const v = verificaGramatica(d, ex('pronoms_febles', 'Compra___ ara. El pa? ___ compre. Les claus? ___ porte.', [b('-el', "'l"), b('El', "L'"), b('Les', 'Els')]));
    expect(v).toMatchObject({ ok: false, motiu: 'reforcada_darrere', buit: 0 });
  });

  it('combinacions equivalents en qualsevol grafia: mai una de correcta i l’altra de distractor', () => {
    const v = verificaGramatica(
      d,
      ex('pronoms_febles', 'L’exercici, pregunta___ a la professora. Els llibres, porta___ a Pau. Els llibres, portar___ a Pau. El llibre, a Pau, ___ done.', [
        b("-li'l", "-l'hi", '-li-ho', '-li-la'),
        b("'ls-hi", "-li'ls", '-los', '-li'),
        b('-los-hi', "-li'ls", '-les-hi'),
        b("li'l", "l'hi", 'li la'),
      ]),
    );
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.distractorsLlevats.filter((x) => x.motiu === 'equivalent').map((x) => x.forma)).toEqual(["-l'hi", "-li'ls", "-li'ls", "l'hi"]);
    // «'l» és masculí: «li la» és un altre pronom i es queda de distractor.
    if ('desplegables' in v.exercici.solucio) expect(v.exercici.solucio.desplegables[3]?.distractors).toEqual(['li la']);
  });

  it('el guionet no va mai davant del verb: «li-ho» no és una forma vàlida', () => {
    expect(esFormaPronom('li-ho')).toBe(false);
    expect(esFormaPronom('-li-ho')).toBe(true);
  });
});

