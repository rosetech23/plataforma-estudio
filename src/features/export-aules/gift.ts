// Exportació en format GIFT de Moodle (Aules). https://docs.moodle.org/en/GIFT_format
import { MARCA_BUIT } from '../ejercicios/esquema.ts';
import { perCategoria, titol, type ExerciciExport } from './tipus.ts';

// Caràcters reservats de GIFT: ~ = # { } : i la barra invertida. Els salts de línia, com a \n.
// Moodle guarda el text GIFT en format Moodle (HTML): «<» i «>» van com a entitats, o «<de>» no es veu.
export function escapaGift(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/([~=#{}:])/g, '\\$1')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\r?\n/g, '\\n');
}

const retro = (e: ExerciciExport) => (e.retroalimentacio.trim() ? `\n\t####${escapaGift(e.retroalimentacio.trim())}` : '');

function pregunta(e: ExerciciExport, n: number): string | null {
  const cap = `::${escapaGift(titol(e, n))}::`;
  const s = e.solucio;
  switch (e.tipus) {
    case 'test': {
      if (!e.opcions || !('correcta' in s)) return null;
      const opcions = e.opcions.map((o, i) => `\t${i === s.correcta ? '=' : '~'}${escapaGift(o)}`).join('\n');
      return `${cap}${escapaGift(e.enunciat)} {\n${opcions}${retro(e)}\n}`;
    }
    case 'vertader_fals':
      if (!('valor' in s)) return null;
      return `${cap}${escapaGift(e.enunciat)} {${s.valor ? 'TRUE' : 'FALSE'}${retro(e).replace(/^\n\t/, '')}}`;
    case 'resposta_curta': {
      if (!('respostes' in s)) return null;
      const r = s.respostes.map((x) => `\t=${escapaGift(x)}`).join('\n');
      return `${cap}${escapaGift(e.enunciat)} {\n${r}${retro(e)}\n}`;
    }
    case 'emparellar': {
      if (!('parelles' in s)) return null;
      const p = s.parelles.map((x) => `\t=${escapaGift(x.esquerra)} -> ${escapaGift(x.dreta)}`).join('\n');
      return `${cap}${escapaGift(e.enunciat)} {\n${p}${retro(e)}\n}`;
    }
    case 'omplir_buits': {
      // GIFT només admet un buit per pregunta («paraula que falta»). Amb més d'un, cal Moodle XML.
      if (!('buits' in s) || s.buits.length !== 1) return null;
      const [abans, despres] = e.enunciat.split(MARCA_BUIT) as [string, string];
      return `${cap}${escapaGift(abans)}{=${escapaGift(s.buits[0] ?? '')}${retro(e).replace(/^\n\t/, '')}}${escapaGift(despres)}`;
    }
    case 'pronoms_febles':
    case 'accentuacio': {
      // Un sol buit: «paraula que falta» amb opcions. Amb més d'un, cal Moodle XML.
      if (!('desplegables' in s) || s.desplegables.length !== 1) return null;
      const d = s.desplegables[0]!;
      const [abans, despres] = e.enunciat.split(MARCA_BUIT) as [string, string];
      const opcions = [`=${escapaGift(d.correcta)}`, ...d.distractors.map((x) => `~${escapaGift(x)}`)].join(' ');
      return `${cap}${escapaGift(abans)}{${opcions}${retro(e).replace(/^\n\t/, ' ')}}${escapaGift(despres)}`;
    }
  }
}

export function exportaGift(es: ExerciciExport[], data = new Date()): { text: string; omesos: string[] } {
  const blocs = [`// Plataforma d'estudi · exportat el ${data.toISOString().slice(0, 10)} · ${es.length} exercicis`];
  const omesos: string[] = [];
  for (const [cat, llista] of perCategoria(es)) {
    blocs.push(`$CATEGORY: ${cat}`);
    llista.forEach((e, i) => {
      const q = pregunta(e, i + 1);
      if (q) blocs.push(q);
      else omesos.push(e.id);
    });
  }
  if (omesos.length) {
    blocs.splice(1, 0, `// ${omesos.length} exercicis amb més d'un buit no caben en GIFT: exporta'ls en Moodle XML.`);
  }
  return { text: `${blocs.join('\n\n')}\n`, omesos };
}
