import { describe, expect, it } from 'vitest';
import { avisosValencia } from '@/features/ejercicios/lint-valencia';

const formes = (...t: string[]) => avisosValencia(...t).map((a) => a.forma);

describe('detector de formes', () => {
  it('avisa de les formes que el corrector canviaria, amb la valenciana', () => {
    expect(avisosValencia('Aquest autor produeix')).toEqual([
      { forma: 'aquest', suggeriment: 'este' },
      { forma: 'produeix', suggeriment: 'produïx' },
    ]);
  });

  it('avisa de «per» + infinitiu, però no de «per sempre» ni de «per ordre»', () => {
    expect(formes('Va escriure per resoldre el problema')).toEqual(['per resoldre']);
    expect(formes('Per sempre, per ordre alfabètic, per primer cop')).toEqual([]);
    expect(formes('Ho fa per a tornar a casa')).toEqual([]);
  });

  it('avisa dels infinitius amb pronom, que el corrector no toca', () => {
    expect(formes('Cal tenir-ne cura')).toEqual(['tenir-ne']);
  });

  it('no avisa del que va entre cometes', () => {
    expect(formes('El text diu «aquest poema el va escriure per tornar»')).toEqual([]);
  });

  it('un text valencià net no té avisos', () => {
    expect(formes('Este poema produïx una emoció que definix l’obra de la seua autora.')).toEqual([]);
  });

  it('primera persona dels incoatius en -eixo: servisc, produïsc (a7); «deixo» no és incoatiu', () => {
    const a = avisosValencia('Jo serveixo la taula i produeixo el text. Deixo el llibre.');
    expect(a).toContainEqual({ forma: 'serveixo', suggeriment: 'servisc' });
    expect(a).toContainEqual({ forma: 'produeixo', suggeriment: 'produïsc' });
    expect(a.find((x) => x.forma === 'deixo')).toBeUndefined();
  });
});
