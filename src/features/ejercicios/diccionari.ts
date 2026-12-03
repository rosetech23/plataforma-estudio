// Diccionari ortogràfic valencià: el de Softcatalà (ca-valencia, Jaume Ortolà; fonts: DNV i DOPV de
// l'AVL), amb el motor hunspell real compilat a WASM. nspell (hunspell en JavaScript) no pot: el català
// té massa formes i rebenta el límit de propietats d'un objecte.
// Es carrega una vegada per procés (~45 ms, ~90 MB) i cada consulta tarda micres.
// Llicències: dictionary-ca-valencia, GPL-2.0 o LGPL-2.1 (s'usa com a dada, sense modificar-lo);
// hunspell-asm, MIT.
import dictionary from 'dictionary-ca-valencia';
import { loadModule } from 'hunspell-asm';
import { MARCA_BUIT, type Exercici } from './esquema.ts';

export type Diccionari = { correcta(paraula: string): boolean };

let promesa: Promise<Diccionari> | null = null;

export function diccionari(): Promise<Diccionari> {
  promesa ??= (async () => {
    const factory = await loadModule();
    const aff = factory.mountBuffer(dictionary.aff, 'ca-valencia.aff');
    const dic = factory.mountBuffer(dictionary.dic, 'ca-valencia.dic');
    const h = factory.create(aff, dic);
    // El diccionari espera l'apòstrof recte.
    return { correcta: (p: string) => h.spell(p.replace(/[’ʼ]/g, "'")) };
  })();
  return promesa;
}

const PARAULA = /[\p{L}·]+(?:['’-][\p{L}·]+)*/gu;

// Paraules d'un text que el diccionari no reconeix (sense repetir). Per a avisar, no per a decidir:
// un nom propi o un tecnicisme poden no ser-hi. El que va entre cometes no es mira (és una cita).
export function paraulesDesconegudes(d: Diccionari, ...textos: (string | null | undefined)[]): string[] {
  const fora = new Set<string>();
  for (const t of textos) {
    if (!t) continue;
    const net = t.replace(/«[^»]*»|"[^"]*"|“[^”]*”/g, ' ').replace(/_{3,}/g, ' ');
    for (const m of net.matchAll(PARAULA)) {
      const p = m[0];
      if (/\d/.test(p) || p.length < 2) continue;
      if (!d.correcta(p)) fora.add(p);
    }
  }
  return [...fora];
}

// Tots els textos d'un exercici que llig l'alumnat, amb les respostes correctes posades en els buits.
// Els distractors no hi entren: són incorrectes a posta.
export function textsPerAlDiccionari(e: Exercici): string[] {
  const s = e.solucio;
  const respostes = 'desplegables' in s ? s.desplegables.map((d) => d.correcta) : 'buits' in s ? s.buits : null;
  const enunciat = respostes
    ? e.enunciat
        .split(MARCA_BUIT)
        .map((x, i) => x + (respostes[i] ?? ''))
        .join('')
    : e.enunciat;
  return [
    enunciat,
    e.retroalimentacio,
    ...(e.opcions ?? []),
    ...('respostes' in s ? s.respostes : []),
    ...('parelles' in s ? s.parelles.flatMap((p) => [p.esquerra, p.dreta]) : []),
    ...('desplegables' in s ? s.desplegables.map((d) => d.explicacio ?? '') : []),
  ];
}
