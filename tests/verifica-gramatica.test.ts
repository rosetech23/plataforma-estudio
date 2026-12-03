// La comprovació determinista dels exercicis de gramàtica, amb el diccionari valencià real.
import { beforeAll, describe, expect, it } from 'vitest';
import { diccionari, paraulesDesconegudes, type Diccionari } from '@/features/ejercicios/diccionari';
import type { Desplegable, Exercici } from '@/features/ejercicios/esquema';
import { esFormaPronom, variantsAccent, verificaGramatica } from '@/features/ejercicios/verifica-gramatica';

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
    ['història', ['historia', 'histórià', 'històrià'].slice(0, 0).concat(['historia'])],
  ])('%s', (p, primeres) => {
    expect(variantsAccent(p).slice(0, primeres.length)).toEqual(primeres);
  });
  it('conserva la majúscula inicial i no torna la pròpia paraula', () => {
    expect(variantsAccent('Àfrica')[0]).toBe('Africa');
    expect(variantsAccent('també')).not.toContain('també');
  });
});

describe('accentuació', () => {
  it('els distractors són variants que el diccionari rebutja: mai cafè (doble accentuació) ni angles', () => {
    const v = verificaGramatica(d, ex('accentuacio', 'Prenc ___ amb llet. Parle ___ i ___. La ___ m’agrada.', [b('café'), b('anglés'), b('francés'), b('música')]));
    expect(v.ok).toBe(true);
    if (!v.ok || !('desplegables' in v.exercici.solucio)) return;
    const [cafe, angles, , musica] = v.exercici.solucio.desplegables;
    expect(cafe?.distractors).toEqual(['cafe', 'càfe']);
    expect(angles?.distractors).not.toContain('anglès');
    expect(angles?.distractors).not.toContain('angles');
    expect(musica?.distractors[0]).toBe('musica');
    for (const x of v.exercici.solucio.desplegables) for (const y of x.distractors) expect(d.correcta(y)).toBe(false);
  });

  it('si la correcta no és al diccionari, l’exercici no ix', () => {
    const v = verificaGramatica(d, ex('accentuacio', 'A ___ hi ha ___ i ___.', [b('Valencia'), b('música'), b('història')]));
    expect(v).toMatchObject({ ok: false, motiu: 'correcta_fora_diccionari', buit: 0 });
  });

  it('una paraula amb un sentit per accent (més/mes) es queda només amb distractors inexistents', () => {
    const v = verificaGramatica(d, ex('accentuacio', 'Vull ___ pa, ___ llet i ___ formatge.', [b('més'), b('més'), b('més')]));
    expect(v.ok).toBe(true);
    if (v.ok && 'desplegables' in v.exercici.solucio) expect(v.exercici.solucio.desplegables[0]?.distractors).toEqual(['mès']);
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

