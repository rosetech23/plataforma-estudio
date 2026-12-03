'use client';

import { useTranslations } from 'next-intl';
import { useActionState } from 'react';
import { generar, type EstatAccio } from '../actions';

export function BotoGenerar({ materialId, hiHaExercicis }: { materialId: string; hiHaExercicis: boolean }) {
  const t = useTranslations('material');
  const [estat, accio, pendent] = useActionState<EstatAccio, FormData>(generar, null);
  return (
    <form action={accio} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="material" value={materialId} />
      <button className="boto" disabled={pendent}>
        {pendent ? t('encarregant') : hiHaExercicis ? t('generar_mes') : t('generar')}
      </button>
      {estat?.error && (
        <p role="alert" className="text-sm text-red-700">
          {t.has(`error_${estat.error}`) ? t(`error_${estat.error}`) : t('error_generacio')}
        </p>
      )}
    </form>
  );
}
