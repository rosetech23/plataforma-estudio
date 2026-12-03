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
