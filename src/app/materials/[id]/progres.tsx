'use client';

import { useEffect, useState } from 'react';

export type Fase = 'llegint' | 'generant' | 'comprovant';
const FASES: Fase[] = ['llegint', 'generant', 'comprovant'];

// Els passos de la generació (83, 3-12-2026): perquè no parega que s'ha penjat. La fase la va escrivint
// el servidor en «materiales.progreso»; la pàgina es refresca cada 3 s i el comptador va cada segon.
export function Progres({
  fase,
  inici,
  textos,
}: {
  fase: Fase | null;
  inici: string | null;
  textos: { passos: Record<Fase, string>; aprox: string; temps: string; titol: string };
}) {
  const [ara, setAra] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAra(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const actual = FASES.indexOf(fase ?? 'llegint');
  const segons = inici ? Math.max(0, Math.round((ara - Date.parse(inici)) / 1000)) : null;
  return (
    <div role="status" aria-live="polite" className="w-full space-y-3 rounded-md border border-teal-200 bg-teal-50 p-4" data-testid="generant" data-fase={FASES[actual]}>
      <p className="text-sm font-medium text-teal-900">{textos.titol}</p>
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {FASES.map((f, i) => {
          const estat = i < actual ? 'fet' : i === actual ? 'actiu' : 'pendent';
          return (
            <li key={f} className="flex items-center gap-2" data-testid={`pas-${f}`} data-estat={estat}>
              <span
                aria-hidden
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                  estat === 'fet' ? 'bg-teal-700 text-white' : estat === 'actiu' ? 'animate-pulse bg-teal-500 text-white' : 'bg-stone-200 text-stone-500'
                }`}
              >
                {estat === 'fet' ? '✓' : i + 1}
              </span>
              <span className={estat === 'pendent' ? 'text-stone-500' : estat === 'actiu' ? 'font-semibold text-teal-900' : 'text-teal-900'}>
                {textos.passos[f]}
              </span>
              {i < FASES.length - 1 && <span aria-hidden className="text-stone-400">→</span>}
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-teal-900">
        {textos.aprox}
        {segons !== null && <span data-testid="temps-generacio"> · {textos.temps.replace('{s}', String(segons))}</span>}
      </p>
    </div>
  );
}
