'use client';

import { useTranslations } from 'next-intl';
import { useActionState, useState } from 'react';
import { MARCA_BUIT, type Exercici } from '@/features/ejercicios/esquema';
import { avisosValencia } from '@/features/ejercicios/lint-valencia';
import { desaExercici, type EstatAccio } from '../actions';

type Props = {
  id: string;
  numero: number;
  estat: 'propuesto' | 'aprobado' | 'descartado';
  model: string | null;
  exercici: Exercici;
  criteris: { codi: string; text: string }[];
};

const COLOR_ESTAT = {
  propuesto: 'bg-amber-100 text-amber-900',
  aprobado: 'bg-emerald-100 text-emerald-900',
  descartado: 'bg-stone-200 text-stone-600',
};

export function TargetaExercici({ id, numero, estat, model, exercici: e, criteris }: Props) {
  const t = useTranslations('exercici');
  const [resultat, accio, pendent] = useActionState<EstatAccio, FormData>(desaExercici, null);
  const s = e.solucio;
  const [correcta, setCorrecta] = useState('correcta' in s ? s.correcta : 0);
  const avisos = avisosValencia(
    e.enunciat,
    e.retroalimentacio,
    ...(e.opcions ?? []),
    ...('respostes' in s ? s.respostes : []),
    ...('buits' in s ? s.buits : []),
    ...('parelles' in s ? s.parelles.flatMap((p) => [p.esquerra, p.dreta]) : []),
  );
  const filesParelles = 'parelles' in s ? [...s.parelles, ...Array(Math.max(0, 6 - s.parelles.length)).fill({ esquerra: '', dreta: '' })] : [];

  return (
    <form
      action={accio}
      className={`targeta space-y-3 ${estat === 'descartado' ? 'opacity-60' : ''}`}
      data-testid="exercici"
      data-estat={estat}
      data-tipus={e.tipus}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="tipus" value={e.tipus} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">
          {numero}. {t(`tipus_${e.tipus}`)}
        </span>
        <span className={`rounded px-2 py-0.5 text-xs ${COLOR_ESTAT[estat]}`} data-testid="estat">
          {t(`estat_${estat}`)}
        </span>
        {model && <span className="ml-auto text-xs text-stone-400">{model}</span>}
      </div>

      <div>
        <label className="etiqueta" htmlFor={`criteri-${id}`}>
          {t('criteri')}
        </label>
        <select id={`criteri-${id}`} name="criteri" defaultValue={e.criteri ?? ''} className="camp" data-testid="criteri">
          <option value="">{t('sense_criteri')}</option>
          {criteris.map((c) => (
            <option key={c.codi} value={c.codi} title={c.text}>
              {c.codi} — {c.text.length > 110 ? `${c.text.slice(0, 110)}…` : c.text}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="etiqueta" htmlFor={`enunciat-${id}`}>
          {t('enunciat')}
        </label>
        <textarea id={`enunciat-${id}`} name="enunciat" defaultValue={e.enunciat} rows={3} className="camp" data-testid="enunciat" />
        {e.tipus === 'omplir_buits' && <p className="mt-1 text-xs text-stone-500">{t('ajuda_buits', { marca: MARCA_BUIT })}</p>}
      </div>

      {e.tipus === 'test' && e.opcions && (
        <fieldset className="space-y-2">
          <legend className="etiqueta">{t('opcions')}</legend>
          {e.opcions.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name="correcta"
                value={i}
                checked={correcta === i}
                onChange={() => setCorrecta(i)}
                aria-label={t('marca_correcta')}
              />
              <input name="opcio" defaultValue={o} className="camp" />
            </div>
          ))}
        </fieldset>
      )}

      {e.tipus === 'vertader_fals' && 'valor' in s && (
        <fieldset className="flex gap-6 text-sm">
          <legend className="etiqueta">{t('solucio')}</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name="valor" value="true" defaultChecked={s.valor} /> {t('vertader')}
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="valor" value="false" defaultChecked={!s.valor} /> {t('fals')}
          </label>
        </fieldset>
      )}

      {e.tipus === 'resposta_curta' && 'respostes' in s && (
        <div>
          <label className="etiqueta" htmlFor={`respostes-${id}`}>
            {t('respostes')}
          </label>
          <textarea id={`respostes-${id}`} name="respostes" defaultValue={s.respostes.join('\n')} rows={3} className="camp" />
          <p className="mt-1 text-xs text-stone-500">{t('una_per_linia')}</p>
        </div>
      )}

      {e.tipus === 'omplir_buits' && 'buits' in s && (
        <div>
          <label className="etiqueta" htmlFor={`buits-${id}`}>
            {t('buits')}
          </label>
          <textarea id={`buits-${id}`} name="buits" defaultValue={s.buits.join('\n')} rows={3} className="camp" />
          <p className="mt-1 text-xs text-stone-500">{t('una_per_linia_en_ordre')}</p>
        </div>
      )}

      {e.tipus === 'emparellar' && (
        <fieldset className="space-y-2">
          <legend className="etiqueta">{t('parelles')}</legend>
          {filesParelles.map((p, i) => (
            <div key={i} className="grid grid-cols-2 gap-2">
              <input name="esquerra" defaultValue={p.esquerra} className="camp" aria-label={`${t('esquerra')} ${i + 1}`} />
              <input name="dreta" defaultValue={p.dreta} className="camp" aria-label={`${t('dreta')} ${i + 1}`} />
            </div>
          ))}
        </fieldset>
      )}

      <div>
        <label className="etiqueta" htmlFor={`retro-${id}`}>
          {t('retroalimentacio')}
        </label>
        <textarea id={`retro-${id}`} name="retroalimentacio" defaultValue={e.retroalimentacio} rows={2} className="camp" />
      </div>

      {avisos.length > 0 && (
        <div role="note" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="avisos-llengua">
          <p className="font-medium">{t('avisos_llengua')}</p>
          <ul className="list-disc pl-5">
            {avisos.map((a) => (
              <li key={a.forma}>
                «{a.forma}» → {a.suggeriment}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button name="accio" value="desar" className="boto-secundari" disabled={pendent}>
          {t('desar')}
        </button>
        {estat !== 'aprobado' && (
          <button name="accio" value="aprovar" className="boto" disabled={pendent} data-testid="aprovar">
            {t('aprovar')}
          </button>
        )}
        {estat !== 'descartado' && (
          <button name="accio" value="descartar" className="boto-secundari" disabled={pendent} data-testid="descartar">
            {t('descartar')}
          </button>
        )}
        {estat !== 'propuesto' && (
          <button name="accio" value="proposar" className="boto-secundari" disabled={pendent}>
            {t('tornar_a_proposat')}
          </button>
        )}
        {resultat?.ok === false && (
          <p role="alert" className="text-sm text-red-700">
            {t.has(`error_${resultat.error}`) ? t(`error_${resultat.error}`) : t('error_servidor')}
          </p>
        )}
        {resultat?.ok && <p className="text-sm text-emerald-700">{t('desat')}</p>}
      </div>
    </form>
  );
}
