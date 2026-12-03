import { describe, expect, it } from 'vitest';
import { escapaGift, exportaGift } from '@/features/export-aules/gift';
import { EXERCICIS, GRAMATICA } from './fixtures';

const DATA = new Date('2026-12-04T08:00:00Z');

describe('escapaGift', () => {
  it('escapa els caràcters reservats de GIFT i els salts de línia', () => {
    expect(escapaGift('a~b=c#d{e}f:g\\h\ni')).toBe('a\\~b\\=c\\#d\\{e\\}f\\:g\\\\h\\ni');
    // Moodle guarda el GIFT en format HTML: «<de>» no es veuria (a7, Moodle 4.5.16).
    expect(escapaGift('tenir <de>')).toBe('tenir &lt;de&gt;');
  });
});

describe('exportaGift', () => {
  const { text, omesos } = exportaGift(EXERCICIS, DATA);

  it('ometa només l\'omplir buits amb més d\'un buit, i ho avisa', () => {
    expect(omesos).toEqual(['00000000-0000-4000-8000-000000000006']);
    expect(text).toContain("1 exercicis amb més d'un buit no caben en GIFT");
  });

  it('agrupa per curs i criteri en categories de Moodle', () => {
    expect(text).toContain('$CATEGORY: $course$/top/Valencià · 2ESO/Criteri 1.1');
    expect(text).toContain('$CATEGORY: $course$/top/Valencià · 2ESO/Criteri 3.2');
    expect(text).toContain('$CATEGORY: $course$/top/Valencià · 2ESO/Sense criteri');
    expect(text.indexOf('Criteri 1.1')).toBeLessThan(text.indexOf('Criteri 3.2'));
    expect(text.indexOf('Criteri 3.2')).toBeLessThan(text.indexOf('Sense criteri'));
  });

  it('test: la correcta amb =, les altres amb ~, el text escapat i la retroalimentació general', () => {
    expect(text).toContain(
      '::3.2 · test · 01::Quina forma és la valenciana preferent\\: \\{este\\} o «aquest»? Tria\\: 1 \\= este; 2 \\= aquest \\# {\n\t=este\n\t~aquest\n\t~eixe \\~ aqueix\n\t####Formes AVL\\: este, eixe, aquell.\n}',
    );
  });

  it('vertader o fals', () => {
    expect(text).toContain('::3.2 · V/F · 02::La forma «eixir» és valenciana. {TRUE####Sí\\: eixir, isc, ix.}');
  });

  it('resposta curta amb totes les respostes acceptades', () => {
    expect(text).toContain("::1.1 · resposta curta · 01::Escriu la 1a persona del present de «parlar». {\n\t=parle\n\t=jo parle\n}");
  });

  it('emparellar', () => {
    expect(text).toContain('{\n\t=meva -> meua\n\t=sortir -> eixir\n\t=tenir &lt;de&gt; -> tindre & co\n}');
  });

  it('omplir un buit: paraula que falta enmig del text', () => {
    expect(text).toContain('::1.1 · omplir buits · 02::Jo {=isc} a casa cada dia.');
  });
});

describe('exportaGift: gramàtica', () => {
  const { text, omesos } = exportaGift(GRAMATICA, DATA);
  it('un sol buit: paraula que falta amb opcions; amb més d\'un, s\'ometa', () => {
    expect(omesos).toEqual(['00000000-0000-4000-8000-000000000007']);
    expect(text).toContain('::4.1 · accentuació · 02::Cada matí prenc un {=café ~cafe ~càfe} amb llet.');
  });
});

describe('ordre de les categories', () => {
  it('els cursos van en ordre escolar (ESO abans que Batxillerat) i els criteris en ordre numèric', () => {
    const fets = [
      { ...EXERCICIS[1]!, id: 'a', curs: '1BAT' as const, criteri: '10.1' },
      { ...EXERCICIS[1]!, id: 'b', curs: '2ESO' as const, criteri: '10.1' },
      { ...EXERCICIS[1]!, id: 'c', curs: '2ESO' as const, criteri: '2.1' },
    ];
    const { text } = exportaGift(fets, DATA);
    const ordre = [...text.matchAll(/^\$CATEGORY: (.*)$/gm)].map((m) => m[1]);
    expect(ordre).toEqual([
      '$course$/top/Valencià · 2ESO/Criteri 2.1',
      '$course$/top/Valencià · 2ESO/Criteri 10.1',
      '$course$/top/Valencià · 1BAT/Criteri 10.1',
    ]);
  });
});
