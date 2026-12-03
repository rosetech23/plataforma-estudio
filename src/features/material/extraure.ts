// Extracció del text d'un tema en PDF, DOCX o PPTX. El fitxer no es guarda: només el text.
import { extractText, getDocumentProxy } from 'unpdf';
import mammoth from 'mammoth';
import JSZip from 'jszip';

export const MIDA_MAXIMA = 10 * 1024 * 1024; // 10 MB
export const TEXT_MINIM = 200; // menys caràcters: segurament és un PDF escanejat
export const TEXT_MAXIM = 300_000;

export type TipusFitxer = 'pdf' | 'docx' | 'pptx';
export type ErrorExtraccio = 'format' | 'massa_gran' | 'sense_text' | 'massa_llarg' | 'illegible';

export class ExtraccioError extends Error {
  readonly codi: ErrorExtraccio;
  constructor(codi: ErrorExtraccio) {
    super(codi);
    this.name = 'ExtraccioError';
    this.codi = codi;
  }
}

export function netejaText(s: string): string {
  return s
    .normalize('NFC')
    .replace(/\u0000/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function tipusDe(nom: string, buf: Uint8Array): TipusFitxer | null {
  const ext = nom.toLowerCase().split('.').pop();
  const esPdf = buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46; // %PDF
  const esZip = buf[0] === 0x50 && buf[1] === 0x4b; // PK
  if (ext === 'pdf' && esPdf) return 'pdf';
  if (ext === 'docx' && esZip) return 'docx';
  if (ext === 'pptx' && esZip) return 'pptx';
  return null;
}

async function textPptx(buf: Uint8Array): Promise<string> {
  const zip = await JSZip.loadAsync(buf);
  const diapos = Object.keys(zip.files)
    .map((f) => ({ f, n: Number(f.match(/^ppt\/slides\/slide(\d+)\.xml$/)?.[1]) }))
    .filter((x) => Number.isInteger(x.n))
    .sort((a, b) => a.n - b.n);
  const parts: string[] = [];
  for (const { f, n } of diapos) {
    const xml = await zip.file(f)?.async('string');
    if (!xml) continue;
    const paragrafs = xml
      .split(/<\/a:p>/)
      .map((p) =>
        [...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)]
          .map((m) => m[1] ?? '')
          .join('')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/&amp;/g, '&'),
      )
      .filter((t) => t.trim());
    if (paragrafs.length) parts.push(`[Diapositiva ${n}]\n${paragrafs.join('\n')}`);
  }
  return parts.join('\n\n');
}

export async function extrauText(nom: string, dades: ArrayBuffer): Promise<{ tipus: TipusFitxer; text: string }> {
  if (dades.byteLength > MIDA_MAXIMA) throw new ExtraccioError('massa_gran');
  const buf = new Uint8Array(dades);
  const tipus = tipusDe(nom, buf);
  if (!tipus) throw new ExtraccioError('format');
  let text: string;
  try {
    if (tipus === 'pdf') {
      const pdf = await getDocumentProxy(buf);
      text = (await extractText(pdf, { mergePages: true })).text;
    } else if (tipus === 'docx') {
      text = (await mammoth.extractRawText({ buffer: Buffer.from(buf) })).value;
    } else {
      text = await textPptx(buf);
    }
  } catch {
    throw new ExtraccioError('illegible');
  }
  text = netejaText(text);
  if (text.length < TEXT_MINIM) throw new ExtraccioError('sense_text');
  if (text.length > TEXT_MAXIM) throw new ExtraccioError('massa_llarg');
  return { tipus, text };
}
