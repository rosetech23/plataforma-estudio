// Ajudes de la prova de punta a punta: enllaç d'accés nou, neteja del departament de proves i
// fitxers de tema (PDF i DOCX) fets al moment a partir dels temes públics de la prova a cegues.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Browser } from '@playwright/test';
import JSZip from 'jszip';

export const ARREL = path.resolve(import.meta.dirname, '..');
export const CORREU_PROVA = process.env.E2E_EMAIL ?? 'prova-e2e@example.com';
export const DEPARTAMENT_PROVA = process.env.E2E_DEPARTAMENT ?? 'Proves E2E';

const node = (script: string, ...args: string[]) =>
  execFileSync(process.execPath, [path.join(ARREL, 'scripts/admin', script), ...args], { cwd: ARREL, encoding: 'utf8' });

// Torna només el testimoni de l'enllaç (la prova el fa servir sobre la seua pròpia baseURL).
export function testimoniNou(): string {
  const url = node('enllac.mjs', '--email', CORREU_PROVA, '--dies', '1').trim().split('\n').at(-1) ?? '';
  const t = new URL(url).searchParams.get('t');
  if (!t) throw new Error('No s\'ha pogut crear l\'enllaç d\'accés de prova');
  return t;
}

export function netejaDepartamentProva() {
  node('neteja-proves.mjs', '--departament', DEPARTAMENT_PROVA);
}

export const textTema = (fitxer: string) => fs.readFileSync(path.join(ARREL, 'eval/valencia/temes', fitxer), 'utf8');

const escapaXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function creaDocx(text: string, desti: string) {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  );
  zip.file(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  );
  const paragrafs = text
    .split(/\n+/)
    .filter((p) => p.trim())
    .map((p) => `<w:p><w:r><w:t xml:space="preserve">${escapaXml(p)}</w:t></w:r></w:p>`)
    .join('');
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragrafs}</w:body></w:document>`,
  );
  fs.mkdirSync(path.dirname(desti), { recursive: true });
  fs.writeFileSync(desti, await zip.generateAsync({ type: 'nodebuffer' }));
}

export async function creaPdf(browser: Browser, text: string, desti: string) {
  const pagina = await browser.newPage();
  const html = text
    .split(/\n+/)
    .filter((p) => p.trim())
    .map((p) => `<p>${escapaXml(p)}</p>`)
    .join('');
  await pagina.setContent(`<html lang="ca"><body style="font-family: sans-serif; font-size: 12pt">${html}</body></html>`);
  fs.mkdirSync(path.dirname(desti), { recursive: true });
  await pagina.pdf({ path: desti, format: 'A4' });
  await pagina.close();
}
