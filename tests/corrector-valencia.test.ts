// Cada substitució del corrector té el seu cas, escrit a mà (no derivat de les taules del corrector),
// i el que no ha de tocar també: cites, formes que no són incoatives, «què» i «perquè».
import { describe, expect, it } from 'vitest';
import { corregixExercici, corregixValencia } from '@/features/ejercicios/corrector-valencia';
import type { Exercici } from '@/features/ejercicios/esquema';

const corregix = (s: string) => corregixValencia(s).text;

describe('demostratius, possessius i formes soltes', () => {
  it.each([
    ['aquest', 'este'],
    ['aquesta', 'esta'],
    ['aquests', 'estos'],
    ['aquestes', 'estes'],
    ['aqueix', 'eixe'],
    ['aqueixa', 'eixa'],
    ['aqueixos', 'eixos'],
    ['aqueixes', 'eixes'],
    ['meva', 'meua'],
    ['meves', 'meues'],
    ['teva', 'teua'],
    ['teves', 'teues'],
    ['seva', 'seua'],
    ['seves', 'seues'],
    ['avui', 'hui'],
    ['surt', 'ix'],
    ['surten', 'ixen'],
    ['llegeix', 'llig'],
    ['llegeixes', 'lliges'],
    ['llegeixen', 'lligen'],
  ])('%s → %s', (de, a) => {
    expect(corregix(de)).toBe(a);
  });
});

describe('infinitius', () => {
  it.each([
    ['tenir', 'tindre'],
    ['venir', 'vindre'],
    ['mantenir', 'mantindre'],
    ['obtenir', 'obtindre'],
    ['contenir', 'contindre'],
    ['retenir', 'retindre'],
    ['sostenir', 'sostindre'],
    ['detenir', 'detindre'],
    ['entretenir', 'entretindre'],
    ['prevenir', 'previndre'],
    ['convenir', 'convindre'],
    ['intervenir', 'intervindre'],
    ['provenir', 'provindre'],
    ['esdevenir', 'esdevindre'],
    ['sortir', 'eixir'],
  ])('%s → %s', (de, a) => {
    expect(corregix(de)).toBe(a);
  });

  it('no toca un infinitiu amb pronom darrere (ho avisa el detector)', () => {
    expect(corregix('cal tenir-ne cura')).toBe('cal tenir-ne cura');
    expect(corregix('pot venir-hi')).toBe('pot venir-hi');
  });
});

describe('incoatius: 3a persona del singular', () => {
  it.each([
    ['serveix', 'servix'],
    ['prefereix', 'preferix'],
    ['refereix', 'referix'],
    ['ofereix', 'oferix'],
    ['pateix', 'patix'],
    ['exigeix', 'exigix'],
    ['defineix', 'definix'],
    ['distingeix', 'distingix'],
    ['sorgeix', 'sorgix'],
    ['compleix', 'complix'],
    ['reflecteix', 'reflectix'],
    ['uneix', 'unix'],
    ['reuneix', 'reunix'],
    ['estableix', 'establix'],
    ['garanteix', 'garantix'],
    ['afegeix', 'afegix'],
    ['aplaudeix', 'aplaudix'],
    ['consisteix', 'consistix'],
    ['existeix', 'existix'],
    ['insisteix', 'insistix'],
    ['persisteix', 'persistix'],
    ['resisteix', 'resistix'],
    ['assisteix', 'assistix'],
    ['comparteix', 'compartix'],
    ['reparteix', 'repartix'],
    ['dirigeix', 'dirigix'],
    ['elegeix', 'elegix'],
    ['exerceix', 'exercix'],
    ['imprimeix', 'imprimix'],
    ['suprimeix', 'suprimix'],
    ['oprimeix', 'oprimix'],
    ['decideix', 'decidix'],
    ['adverteix', 'advertix'],
    ['diverteix', 'divertix'],
    ['converteix', 'convertix'],
    ['inverteix', 'invertix'],
    ['prohibeix', 'prohibix'],
    ['exhibeix', 'exhibix'],
    ['fingeix', 'fingix'],
    ['corregeix', 'corregix'],
    ['agredeix', 'agredix'],
    ['floreix', 'florix'],
    ['nodreix', 'nodrix'],
    ['repeteix', 'repetix'],
    ['competeix', 'competix'],
    ['requereix', 'requerix'],
    ['adquireix', 'adquirix'],
    ['suggereix', 'suggerix'],
    ['transfereix', 'transferix'],
    ['interfereix', 'interferix'],
    ['confereix', 'conferix'],
    ['infereix', 'inferix'],
    ['difereix', 'diferix'],
    ['acudeix', 'acudix'],
    ['presideix', 'presidix'],
    ['resideix', 'residix'],
    ['coincideix', 'coincidix'],
    ['dimiteix', 'dimitix'],
    ['afavoreix', 'afavorix'],
    ['segueix', 'seguix'],
    ['aconsegueix', 'aconseguix'],
    ['persegueix', 'perseguix'],
    ['prossegueix', 'prosseguix'],
    // amb dièresi
    ['obeeix', 'obeïx'],
    ['envaeix', 'envaïx'],
    ['traeix', 'traïx'],
    ['produeix', 'produïx'],
    ['reprodueix', 'reproduïx'],
    ['introdueix', 'introduïx'],
    ['construeix', 'construïx'],
    ['reconstrueix', 'reconstruïx'],
    ['destrueix', 'destruïx'],
    ['instrueix', 'instruïx'],
    ['tradueix', 'traduïx'],
    ['redueix', 'reduïx'],
    ['dedueix', 'deduïx'],
    ['condueix', 'conduïx'],
    ['sedueix', 'seduïx'],
    ['indueix', 'induïx'],
    ['contribueix', 'contribuïx'],
    ['distribueix', 'distribuïx'],
    ['atribueix', 'atribuïx'],
    ['constitueix', 'constituïx'],
    ['substitueix', 'substituïx'],
    ['restitueix', 'restituïx'],
    ['influeix', 'influïx'],
    ['dilueix', 'diluïx'],
    ['disminueix', 'disminuïx'],
    ['frueix', 'fruïx'],
  ])('%s → %s', (de, a) => {
    expect(corregix(de)).toBe(a);
  });
});

describe('incoatius: plural i segona persona', () => {
  it.each([
    ['serveixen', 'servixen'],
    ['segueixen', 'seguixen'],
    ['produeixen', 'produïxen'],
    ['construeixen', 'construïxen'],
    ['contribueixen', 'contribuïxen'],
    ['distribueixen', 'distribuïxen'],
    ['influeixen', 'influïxen'],
    ['destrueixen', 'destruïxen'],
    ['substitueixen', 'substituïxen'],
    ['serveixes', 'servixes'],
    ['produeixes', 'produïxes'],
  ])('%s → %s', (de, a) => {
    expect(corregix(de)).toBe(a);
  });
});

describe('accent tancat', () => {
  it.each([
    ['anglès', 'anglés'],
    ['francès', 'francés'],
    ['interès', 'interés'],
    ['progrès', 'progrés'],
    ['congrès', 'congrés'],
    ['accès', 'accés'],
    ['permès', 'permés'],
    ['cafès', 'cafés'],
    ['vostès', 'vostés'],
    ['cafè', 'café'],
    ['vostè', 'vosté'],
    ['comitè', 'comité'],
    ['mercè', 'mercé'],
    ['cinquè', 'cinqué'],
    ['sisè', 'sisé'],
    ['setè', 'seté'],
    ['vuitè', 'huité'],
    ['novè', 'nové'],
    ['desè', 'desé'],
    ['onzè', 'onzé'],
    ['dotzè', 'dotzé'],
    ['tretzè', 'tretzé'],
    ['catorzè', 'catorzé'],
    ['quinzè', 'quinzé'],
    ['setzè', 'setzé'],
    ['vintè', 'vinté'],
    ['conèixer', 'conéixer'],
    ['reconèixer', 'reconéixer'],
    ['desconèixer', 'desconéixer'],
    ['aparèixer', 'aparéixer'],
    ['desaparèixer', 'desaparéixer'],
    ['merèixer', 'meréixer'],
    ['parèixer', 'paréixer'],
    ['comparèixer', 'comparéixer'],
  ])('%s → %s', (de, a) => {
    expect(corregix(de)).toBe(a);
  });
});

describe('el que no es toca', () => {
  it.each([
    'què', 'perquè', 'per què', 'creix', 'creixen', 'coneix', 'coneixen', 'apareix', 'apareixen', 'mereix', 'pareix',
    'mateix', 'peix', 'deixen', 'queixen', 'època', 'sèrie', 'tècnica', 'també', 'més', 'això', 'aquell', 'aquella',
    'este', 'tindre', 'servix', 'produïx', 'francés',
  ])('%s', (s) => {
    expect(corregixValencia(s)).toEqual({ text: s, canvis: [] });
  });

  it('les cites entre cometes es queden com són', () => {
    expect(corregix('El poema diu «aquest dolor que produeix» i aquest vers ho explica.')).toBe(
      'El poema diu «aquest dolor que produeix» i este vers ho explica.',
    );
    expect(corregix('Segons el text, "la seva obra" és aquesta.')).toBe('Segons el text, "la seva obra" és esta.');
    expect(corregix('La cita “aquest any” no es toca, però aquest sí.')).toBe('La cita “aquest any” no es toca, però este sí.');
  });

  it('no toca paraules que només comencen igual (surtidor, seval, tenirs)', () => {
    expect(corregix('surtidor seval tenirs')).toBe('surtidor seval tenirs');
  });
});

describe('majúscules, apòstrofs i registre de canvis', () => {
  it('conserva la majúscula inicial i les majúscules senceres', () => {
    expect(corregix('Aquest text')).toBe('Este text');
    expect(corregix('AQUEST TEXT')).toBe('ESTE TEXT');
    expect(corregix('Produeix efectes')).toBe('Produïx efectes');
    expect(corregix('Francès')).toBe('Francés');
  });

  it("corregix darrere d'un apòstrof", () => {
    expect(corregix("d'aquest poema")).toBe("d'este poema");
    expect(corregix('d’aquesta obra')).toBe('d’esta obra');
    expect(corregix("l'anglès")).toBe("l'anglés");
  });

  it('apunta cada canvi', () => {
    expect(corregixValencia('Aquest autor produeix i defineix la seva obra.')).toEqual({
      text: 'Este autor produïx i definix la seua obra.',
      canvis: [
        { de: 'Aquest', a: 'Este' },
        { de: 'produeix', a: 'produïx' },
        { de: 'defineix', a: 'definix' },
        { de: 'seva', a: 'seua' },
      ],
    });
  });
});

describe('corregixExercici', () => {
  const base = { criteri: '3.2', retroalimentacio: 'Aquest fragment ho explica.' } as const;

  it('corregix enunciat, opcions i retroalimentació d\'un test', () => {
    const e: Exercici = {
      ...base,
      tipus: 'test',
      enunciat: 'Què produeix la faula?',
      opcions: ['Una moral', 'Aquesta rima', 'Res', 'Un vers'],
      solucio: { correcta: 0 },
    };
    const r = corregixExercici(e);
    expect(r.exercici).toEqual({
      ...e,
      enunciat: 'Què produïx la faula?',
      opcions: ['Una moral', 'Esta rima', 'Res', 'Un vers'],
      retroalimentacio: 'Este fragment ho explica.',
    });
    expect(r.canvis).toHaveLength(3);
  });

  it('en resposta curta afig la forma valenciana i conserva la del tema', () => {
    const e: Exercici = { ...base, tipus: 'resposta_curta', enunciat: 'Quin verb?', opcions: null, solucio: { respostes: ['produeix'] } };
    expect(corregixExercici(e).exercici.solucio).toEqual({ respostes: ['produïx', 'produeix'] });
  });

  it('en omplir buits corregix la resposta i deixa els buits', () => {
    const e: Exercici = { ...base, tipus: 'omplir_buits', enunciat: 'La faula ___ una moral i aquest final ___.', opcions: null, solucio: { buits: ['transmet', 'serveix'] } };
    const r = corregixExercici(e).exercici;
    expect(r.enunciat).toBe('La faula ___ una moral i este final ___.');
    expect(r.solucio).toEqual({ buits: ['transmet', 'servix'] });
  });

  it('en emparellar corregix els dos costats', () => {
    const e: Exercici = {
      ...base,
      tipus: 'emparellar',
      enunciat: 'Relaciona',
      opcions: null,
      solucio: { parelles: [{ esquerra: 'Isop', dreta: 'escriu en grec' }, { esquerra: 'La Fontaine', dreta: 'és francès' }, { esquerra: 'Fedre', dreta: 'segueix Isop' }] },
    };
    expect(corregixExercici(e).exercici.solucio).toEqual({
      parelles: [{ esquerra: 'Isop', dreta: 'escriu en grec' }, { esquerra: 'La Fontaine', dreta: 'és francés' }, { esquerra: 'Fedre', dreta: 'seguix Isop' }],
    });
  });

  it('un vertader o fals sense formes centrals no canvia', () => {
    const e: Exercici = { criteri: null, tipus: 'vertader_fals', enunciat: 'Isop és grec.', opcions: null, solucio: { valor: true }, retroalimentacio: 'Ho diu el text.' };
    expect(corregixExercici(e)).toEqual({ exercici: e, canvis: [] });
  });
});
