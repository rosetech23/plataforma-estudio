# Plataforma d'estudi

Plataforma per a departaments didàctics d'instituts valencians: el professorat puja el material
d'un tema i rep exercicis lligats als criteris d'avaluació oficials del currículum valencià. Els
revisa, els guarda en el banc del departament i els exporta a Aules (GIFT o Moodle XML).

*Plataforma para departamentos didácticos de institutos valencianos: el profesorado sube el
material de un tema y recibe ejercicios ligados a los criterios de evaluación oficiales del
currículo valenciano. Los revisa, los guarda en el banco del departamento y los exporta a Aules
(GIFT o Moodle XML).*

Primera matèria: **Valencià: Llengua i Literatura**, de 1r d'ESO a 2n de Batxillerat.

## Fase 1 (desembre de 2026)

- Només professorat. Cap dada d'alumnat.
- Criteris d'avaluació extrets dels decrets oficials del DOGV, en valencià i en castellà, cada un
  de la versió oficial de la seua llengua (cap text traduït): `data/curriculo/`.
- Generació d'exercicis amb IA (Gemini), amb el criteri tancat a la llista del decret.
- Prova a cegues de la qualitat del valencià: `eval/valencia/`.

## Peces

| Peça | On |
|---|---|
| Aplicació (Next.js 16, React 19, TypeScript) | `src/` |
| Base de dades (Supabase autoallotjat, RLS en totes les taules) | `supabase/migrations/` |
| Criteris oficials i el script que els reproduïx | `data/curriculo/`, `scripts/curriculo/` |
| Administració (comptes, enllaços d'accés, càrrega de criteris) | `scripts/admin/` |
| Prova del valencià | `eval/valencia/` |

## Comandes

```sh
npm run curriculo -- --descarregar   # baixa els decrets, verifica el SHA-256 i extrau els criteris
npm run dev                          # aplicació en local (port 3100)
npm test                             # proves (exportadors, RLS)
npm run eval:valencia                # prova a cegues del valencià
```

Les claus van en `.env.local` (mai al repositori): vegeu `.env.example`.

## Llicència

[EUPL-1.2](LICENSE). Els temes de prova de `eval/valencia/temes/` són de la Viquipèdia (CC BY-SA 4.0).
