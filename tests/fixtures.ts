import type { ExerciciExport } from '@/features/export-aules/tipus';

// Exercicis d'exemple amb tots els tipus i amb els caràcters que GIFT i XML reserven.
const base = { curs: '2ESO' as const, departament: 'Valencià', retroalimentacio: '' };

export const EXERCICIS: ExerciciExport[] = [
  {
    ...base,
    id: '00000000-0000-4000-8000-000000000001',
    tipus: 'test',
    criteri: '3.2',
    enunciat: 'Quina forma és la valenciana preferent: {este} o «aquest»? Tria: 1 = este; 2 = aquest #',
    opcions: ['este', 'aquest', 'eixe ~ aqueix'],
    solucio: { correcta: 0 },
    retroalimentacio: 'Formes AVL: este, eixe, aquell.',
  },
  {
    ...base,
    id: '00000000-0000-4000-8000-000000000002',
    tipus: 'vertader_fals',
    criteri: '3.2',
    enunciat: 'La forma «eixir» és valenciana.',
    opcions: null,
    solucio: { valor: true },
    retroalimentacio: 'Sí: eixir, isc, ix.',
  },
  {
    ...base,
    id: '00000000-0000-4000-8000-000000000003',
    tipus: 'resposta_curta',
    criteri: '1.1',
    enunciat: 'Escriu la 1a persona del present de «parlar».',
    opcions: null,
    solucio: { respostes: ['parle', 'jo parle'] },
  },
  {
    ...base,
    id: '00000000-0000-4000-8000-000000000004',
    tipus: 'emparellar',
    criteri: null,
    enunciat: 'Relaciona cada forma amb la seua equivalent valenciana.',
    opcions: null,
    solucio: {
      parelles: [
        { esquerra: 'meva', dreta: 'meua' },
        { esquerra: 'sortir', dreta: 'eixir' },
        { esquerra: 'tenir <de>', dreta: 'tindre & co' },
      ],
    },
  },
  {
    ...base,
    id: '00000000-0000-4000-8000-000000000005',
    tipus: 'omplir_buits',
    criteri: '1.1',
    enunciat: 'Jo ___ a casa cada dia.',
    opcions: null,
    solucio: { buits: ['isc'] },
  },
  {
    ...base,
    id: '00000000-0000-4000-8000-000000000006',
    tipus: 'omplir_buits',
    criteri: '1.1',
    enunciat: 'Ells ___ i nosaltres ___ ]]> fi.',
    opcions: null,
    solucio: { buits: ['ixen', 'eixim / sortim'] },
  },
];

// Exercicis de gramàtica (desplegables), ja comprovats. Un amb tres buits i un amb un sol buit.
export const GRAMATICA: ExerciciExport[] = [
  {
    ...base,
    id: '00000000-0000-4000-8000-000000000007',
    tipus: 'pronoms_febles',
    criteri: '4.1',
    enunciat: "Tria el pronom. El llibre? ___he llegit. Vull regalar___ a Pau. Les claus? ___ porte jo.",
    opcions: null,
    solucio: {
      desplegables: [
        { correcta: "L'", distractors: ['El', 'La'], explicacio: 'CD masculí davant de vocal: forma elidida.' },
        { correcta: '-lo', distractors: ["'l", '-el'] },
        { correcta: 'Les', distractors: ['Els', "L'"] },
      ],
    },
    retroalimentacio: 'Davant de vocal o h, el pronom s’apostrofa.',
  },
  {
    ...base,
    id: '00000000-0000-4000-8000-000000000008',
    tipus: 'accentuacio',
    criteri: '4.1',
    enunciat: 'Cada matí prenc un ___ amb llet.',
    opcions: null,
    solucio: { desplegables: [{ correcta: 'café', distractors: ['cafe', 'càfe'] }] },
  },
];
