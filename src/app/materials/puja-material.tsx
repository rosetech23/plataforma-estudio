'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { CURSOS, NOM_CURS, type Curs } from '@/features/curriculo/cursos';

type Unitat = { id: string; curso: Curs; numero: number; titulo: string };

export function PujaMaterial({ departamentId, unitats }: { departamentId: string; unitats: Unitat[] }) {
  const t = useTranslations('materials');
  const llengua = useLocale() === 'es-ES' ? 'es' : 'va';
  const router = useRouter();
  const [curs, setCurs] = useState<Curs>('2ESO');
  const [enganxar, setEnganxar] = useState(false);
  const [estat, setEstat] = useState<'inactiu' | 'pujant' | 'error'>('inactiu');
  const [error, setError] = useState('');
  const unitatsCurs = useMemo(() => unitats.filter((u) => u.curso === curs), [unitats, curs]);

  async function envia(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEstat('pujant');
    setError('');
    const dades = new FormData(e.currentTarget);
    dades.set('departament', departamentId);
    try {
      const r = await fetch('/api/materials', { method: 'POST', body: dades });
      const cos = (await r.json()) as { id?: string; error?: string };
      if (!r.ok || !cos.id) {
        setEstat('error');
        setError(t.has(`error_${cos.error}`) ? t(`error_${cos.error}`) : t('error_servidor'));
        return;
      }
      router.push(`/materials/${cos.id}`);
    } catch {
      setEstat('error');
      setError(t('error_servidor'));
    }
  }

  return (
    <form onSubmit={envia} className="grid gap-4 sm:grid-cols-2" data-testid="form-pujada">
      <div className="sm:col-span-2">
        <label htmlFor="titol" className="etiqueta">
          {t('camp_titol')}
        </label>
        <input id="titol" name="titol" required maxLength={200} className="camp" />
      </div>
      <div>
        <label htmlFor="curs" className="etiqueta">
          {t('camp_curs')}
        </label>
        <select id="curs" name="curs" className="camp" value={curs} onChange={(e) => setCurs(e.target.value as Curs)}>
          {CURSOS.map((c) => (
            <option key={c} value={c}>
              {NOM_CURS[c][llengua]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="unitat" className="etiqueta">
          {t('camp_unitat')}
        </label>
        <select id="unitat" name="unitat" className="camp" disabled={unitatsCurs.length === 0}>
          <option value="">{unitatsCurs.length ? t('unitat_cap') : t('unitat_no_n_hi_ha')}</option>
          {unitatsCurs.map((u) => (
            <option key={u.id} value={u.id}>
              {u.numero}. {u.titulo}
            </option>
          ))}
        </select>
      </div>
      {enganxar ? (
        <div className="sm:col-span-2">
          <label htmlFor="text" className="etiqueta">
            {t('camp_text')}
          </label>
          <textarea id="text" name="text" required rows={10} className="camp" />
        </div>
      ) : (
        <div className="sm:col-span-2">
          <label htmlFor="fitxer" className="etiqueta">
            {t('camp_fitxer')}
          </label>
          <input
            id="fitxer"
            name="fitxer"
            type="file"
            required
            accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            className="camp"
          />
          <p className="mt-1 text-xs text-stone-500">{t('fitxer_ajuda')}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button className="boto" disabled={estat === 'pujant'}>
          {estat === 'pujant' ? t('pujant') : t('boto_pujar')}
        </button>
        <button type="button" className="text-sm text-teal-800 underline" onClick={() => setEnganxar(!enganxar)}>
          {enganxar ? t('vull_fitxer') : t('vull_enganxar')}
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
