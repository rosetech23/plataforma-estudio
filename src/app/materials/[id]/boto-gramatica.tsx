'use client';

import { useTranslations } from 'next-intl';
import { useActionState } from 'react';
import { TIPUS_GRAMATICA } from '@/features/ejercicios/esquema';
import { generarGramatica, type EstatAccio } from '../actions';

// Genera exercicis de gramàtica (pronoms febles o accentuació). Tria el tipus i encarrega.
export function BotoGramatica({ materialId, senseTema }: { materialId: string; senseTema: boolean }) {
  const t = useTranslations('material');
  const tx = useTranslations('exercici');
  const [estat, accio, pendent] = useActionState<EstatAccio, FormData>(generarGramatica, null);
  return (
    <form action={accio} className="space-y-3" data-testid="form-gramatica">
      <input type="hidden" name="material" value={materialId} />
      <div>
        <h2 className="font-semibold">{t('gramatica_titol')}</h2>
        <p className="mt-1 text-sm text-stone-600">{t('gramatica_ajuda')}</p>
        <p className="mt-1 text-xs text-stone-500">{senseTema ? t('repas_sense_tema') : t('gramatica_sobre_tema')}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={`tipus-gramatica-${materialId}`} className="etiqueta">
            {t('gramatica_tipus')}
          </label>
          <select id={`tipus-gramatica-${materialId}`} name="tipus" className="camp" defaultValue="pronoms_febles" data-testid="tipus-gramatica">
            {TIPUS_GRAMATICA.map((x) => (
              <option key={x} value={x}>
                {tx(`tipus_${x}`)}
              </option>
            ))}
          </select>
        </div>
        <button className="boto" disabled={pendent} data-testid="generar-gramatica">
          {pendent ? t('encarregant') : t('gramatica_generar')}
        </button>
      </div>
      {estat?.error && (
        <p role="alert" className="text-sm text-red-700">
          {t.has(`error_${estat.error}`) ? t(`error_${estat.error}`) : t('error_generacio')}
        </p>
      )}
    </form>
  );
}
