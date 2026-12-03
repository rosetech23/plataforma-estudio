// Prova de punta a punta en PRODUCCIÓ (baseURL = APP_URL): entrar amb un enllaç d'un sol ús, pujar un
// tema en PDF i un altre en DOCX, generar exercicis lligats a criteris, editar-ne, aprovar-ne i
// descartar-ne, vore'ls al banc i exportar-los en GIFT i Moodle XML. Fa servir el departament de proves
// (material públic: temes de la Viquipèdia), que es buida en començar.
//   APP_URL=https://… COMMIT_ESPERAT=<sha> npx playwright test
import fs from 'node:fs';
import path from 'node:path';
import { DOMParser } from '@xmldom/xmldom';
import { expect, test, type Page } from '@playwright/test';
import { ARREL, creaDocx, creaPdf, DEPARTAMENT_PROVA, netejaDepartamentProva, testimoniNou, textTema } from './ajudes';

const FIXTURES = path.join(ARREL, 'test-results', 'fixtures');
const ARA = new Date().toISOString().slice(0, 16).replace('T', ' ');
const ESPERA_GENERACIO = 5 * 60_000;

async function pujaTema(page: Page, titol: string, curs: string, fitxer: string, frase: string) {
  await page.goto('/materials');
  const form = page.getByTestId('form-pujada');
  await form.getByLabel('Títol del tema').fill(titol);
  await form.getByLabel('Curs', { exact: true }).selectOption(curs);
  await form.getByLabel('Fitxer del tema').setInputFiles(fitxer);
  await form.getByRole('button', { name: 'Puja i extrau el text' }).click();
  await page.waitForURL(/\/materials\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(titol);
  await expect(page.getByTestId('text-extret')).toContainText(frase);
}

async function generaIEspera(page: Page): Promise<number> {
  await page.getByRole('button', { name: 'Genera exercicis', exact: true }).click();
  await expect(page.getByTestId('generant')).toBeVisible();
  // Els passos de la generació es veuen (llegint el tema → generant → comprovant) i el temps corre.
  await expect(page.getByTestId('generant')).toHaveAttribute('data-fase', /^(llegint|generant|comprovant)$/);
  await expect(page.getByTestId('pas-comprovant')).toBeVisible();
  await expect(page.getByTestId('generant')).toContainText('aprox. 1 minut');
  // La pàgina es refresca sola cada 3 s mentre genera.
  await expect(page.getByTestId('exercici').first()).toBeVisible({ timeout: ESPERA_GENERACIO });
  await expect(page.getByTestId('generant')).toHaveCount(0);
  return page.getByTestId('exercici').count();
}

test('flux complet en producció', async ({ page, browser, request }) => {
  const commit = process.env.COMMIT_ESPERAT;

  await test.step('la versió servida és la del commit desplegat', async () => {
    const r = await request.get('/api/version');
    expect(r.ok()).toBe(true);
    const { commit: servit } = (await r.json()) as { commit: string };
    console.log(`versió servida: ${servit}`);
    if (commit) expect(servit).toBe(commit);
  });

  await test.step('preparació: departament de proves buit i fitxers PDF i DOCX', async () => {
    netejaDepartamentProva();
    await creaPdf(browser, textTema('2-eso34-ausias-march.txt'), path.join(FIXTURES, 'ausias-march.pdf'));
    await creaDocx(textTema('3-bat-diglossia.txt'), path.join(FIXTURES, 'diglossia.docx'));
  });

  const testimoni = testimoniNou();
  await test.step('sense sessió, tot porta a /entrar', async () => {
    await page.goto('/materials');
    await expect(page).toHaveURL(/\/entrar$/);
  });

  await test.step('entrar amb l\'enllaç d\'un sol ús', async () => {
    await page.goto(`/acces?t=${testimoni}`);
    await page.getByRole('button', { name: 'Entra' }).click();
    await page.waitForURL(/\/materials$/);
    await expect(page.getByRole('heading', { name: 'Puja un tema' })).toBeVisible();
    if (commit) await expect(page.getByTestId('versio')).toHaveText(commit.slice(0, 7));
  });

  let exercicisPdf = 0;
  await test.step('PDF: pujar, generar i revisar', async () => {
    await pujaTema(page, `E2E PDF ${ARA}`, '3ESO', path.join(FIXTURES, 'ausias-march.pdf'), 'Ausiàs March');
    exercicisPdf = await generaIEspera(page);
    console.log(`PDF: ${exercicisPdf} exercicis`);
    expect(exercicisPdf).toBeGreaterThanOrEqual(3);

    // Exercicis lligats a criteris: quasi tots han de tindre'n un.
    const criteris = await page.getByTestId('criteri').evaluateAll((els) => els.map((e) => (e as HTMLSelectElement).value));
    const ambCriteri = criteris.filter(Boolean).length;
    console.log(`PDF: ${ambCriteri}/${criteris.length} amb criteri (${criteris.join(', ')})`);
    expect(ambCriteri / criteris.length).toBeGreaterThanOrEqual(0.8);

    // Editar el primer i desar.
    const primer = page.getByTestId('exercici').nth(0);
    const enunciat = primer.getByTestId('enunciat');
    const original = await enunciat.inputValue();
    await enunciat.fill(`${original} (revisat en la prova)`);
    await primer.getByRole('button', { name: 'Desa' }).click();
    await expect(page.getByTestId('exercici').nth(0).getByTestId('enunciat')).toHaveValue(/\(revisat en la prova\)$/);

    // Aprovar el primer i el segon; descartar el tercer.
    await page.getByTestId('exercici').nth(0).getByTestId('aprovar').click();
    await expect(page.getByTestId('exercici').nth(0).getByTestId('estat')).toHaveText('Aprovat');
    await page.getByTestId('exercici').nth(1).getByTestId('aprovar').click();
    await expect(page.getByTestId('exercici').nth(1).getByTestId('estat')).toHaveText('Aprovat');
    await page.getByTestId('exercici').nth(2).getByTestId('descartar').click();
    await expect(page.getByTestId('exercici').nth(2).getByTestId('estat')).toHaveText('Descartat');
    await expect(page.getByTestId('recompte')).toContainText('2 aprovats · 1 descartats');
  });

  // Un exercici del tema que es queda sense aprovar: no ha d'eixir en cap exportació.
  let docxSenseAprovar = '';
  await test.step('DOCX: pujar, generar i aprovar-ne un', async () => {
    await pujaTema(page, `E2E DOCX ${ARA}`, '2BAT', path.join(FIXTURES, 'diglossia.docx'), 'diglòssia');
    const n = await generaIEspera(page);
    console.log(`DOCX: ${n} exercicis`);
    expect(n).toBeGreaterThanOrEqual(3);
    // Els del tema naixen proposats: cal aprovar-los.
    await expect(page.getByTestId('exercici').nth(1).getByTestId('estat')).toHaveText('Per revisar');
    docxSenseAprovar = await page.getByTestId('exercici').nth(1).getByTestId('enunciat').inputValue();
    await page.getByTestId('exercici').nth(0).getByTestId('aprovar').click();
    await expect(page.getByTestId('exercici').nth(0).getByTestId('estat')).toHaveText('Aprovat');
    await expect(page.getByTestId('exercici').nth(1).getByTestId('estat')).toHaveText('Per revisar');
  });

  await test.step('banc del departament: només els 3 aprovats', async () => {
    await page.goto('/banc');
    await expect(page.getByTestId('banc-recompte')).toHaveText('3 exercicis aprovats');
    await expect(page.getByText('(revisat en la prova)')).toBeVisible();
  });

  await test.step('exportar en GIFT', async () => {
    const [baixada] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-gift').click()]);
    const fitxer = path.join(FIXTURES, baixada.suggestedFilename());
    await baixada.saveAs(fitxer);
    const gift = fs.readFileSync(fitxer, 'utf8');
    expect(baixada.suggestedFilename()).toMatch(/\.gift\.txt$/);
    expect(gift).toContain(`$CATEGORY: $course$/top/${DEPARTAMENT_PROVA} · 3ESO/`);
    expect(gift).toContain(`$CATEGORY: $course$/top/${DEPARTAMENT_PROVA} · 2BAT/`);
    expect(gift).toContain('(revisat en la prova)');
    expect((gift.match(/^::/gm) ?? []).length + (gift.match(/no caben en GIFT/) ? 1 : 0)).toBeGreaterThanOrEqual(3);
  });

  await test.step('exportar en Moodle XML', async () => {
    const [baixada] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-xml').click()]);
    const fitxer = path.join(FIXTURES, baixada.suggestedFilename());
    await baixada.saveAs(fitxer);
    const xml = fs.readFileSync(fitxer, 'utf8');
    const errors: string[] = [];
    const doc = new DOMParser({ errorHandler: { warning: () => {}, error: (m: string) => errors.push(m), fatalError: (m: string) => errors.push(m) } }).parseFromString(xml, 'text/xml');
    expect(errors).toEqual([]);
    const preguntes = Array.from(doc.getElementsByTagName('question')).filter((q) => q.getAttribute('type') !== 'category');
    expect(preguntes).toHaveLength(3);
    expect(xml).toContain('(revisat en la prova)');
  });

  // Decisió de Rosa (3-12): la gramàtica que passa el diccionari i la segona comprovació naix aprovada.
  let nGramatica = 0;
  await test.step('gramàtica: repàs sense tema, pronoms febles comprovats, naixen aprovats', async () => {
    await page.goto('/materials');
    const repas = page.getByTestId('repas-gramatica');
    await repas.getByLabel('Curs', { exact: true }).selectOption('1ESO');
    await repas.getByRole('button', { name: 'Crea el repàs' }).click();
    await page.waitForURL(/\/materials\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Repàs de gramàtica');
    await page.getByTestId('tipus-gramatica').selectOption('pronoms_febles');
    await page.getByTestId('generar-gramatica').click();
    await expect(page.getByTestId('generant')).toBeVisible();
    await expect(page.getByTestId('exercici').first()).toBeVisible({ timeout: ESPERA_GENERACIO });
    await expect(page.getByTestId('generant')).toHaveCount(0);
    nGramatica = await page.getByTestId('exercici').count();
    console.log(`gramàtica: ${nGramatica} exercicis de pronoms febles`);
    expect(nGramatica).toBeGreaterThanOrEqual(1);
    const primer = page.getByTestId('exercici').nth(0);
    // Cada buit és un desplegable, i la correcta ha passat la comprovació amb el diccionari.
    expect(await primer.getByTestId('vista-previa').locator('select').count()).toBeGreaterThanOrEqual(3);
    await expect(primer.getByTestId('solucions-gramatica')).toBeVisible();
    // Tots aprovats sense tocar res: cap no espera la professora.
    const estats = await page.getByTestId('exercici').getByTestId('estat').allTextContents();
    expect(estats).toEqual(Array(nGramatica).fill('Aprovat'));
  });

  await test.step('el Cloze de gramàtica ix en Moodle XML sense aprovar-lo a mà; el tema sense aprovar, no', async () => {
    await page.goto('/banc');
    await expect(page.getByTestId('banc-recompte')).toHaveText(`${3 + nGramatica} exercicis aprovats`);
    const [baixada] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-xml').click()]);
    const fitxer = path.join(FIXTURES, `gramatica-${baixada.suggestedFilename()}`);
    await baixada.saveAs(fitxer);
    const xml = fs.readFileSync(fitxer, 'utf8');
    const errors: string[] = [];
    const doc = new DOMParser({ errorHandler: { warning: () => {}, error: (m: string) => errors.push(m), fatalError: (m: string) => errors.push(m) } }).parseFromString(xml, 'text/xml');
    expect(errors).toEqual([]);
    const cloze = Array.from(doc.getElementsByTagName('question')).filter((q) => q.getAttribute('type') === 'cloze');
    const ambDesplegables = cloze.filter((q) => (q.getElementsByTagName('questiontext')[0]?.textContent ?? '').includes(':MULTICHOICE_S:='));
    expect(ambDesplegables.length).toBeGreaterThanOrEqual(1);
    expect(xml).toContain(`$course$/top/${DEPARTAMENT_PROVA} · 1ESO`);
    // Ixen els 3 del tema aprovats a mà i tots els de gramàtica; l'exercici del tema per revisar, no.
    const preguntes = Array.from(doc.getElementsByTagName('question')).filter((q) => q.getAttribute('type') !== 'category');
    expect(preguntes).toHaveLength(3 + nGramatica);
    expect(docxSenseAprovar.length).toBeGreaterThan(0);
    const enunciats = preguntes.map((q) => q.getElementsByTagName('questiontext')[0]?.textContent ?? '');
    expect(enunciats.some((t) => t.includes(docxSenseAprovar))).toBe(false);
  });

  await test.step('Repàs diari: una categoria per dia, només gramàtica', async () => {
    const [baixada] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-diari').click()]);
    expect(baixada.suggestedFilename()).toMatch(/^repas-diari-.*\.xml$/);
    const fitxer = path.join(FIXTURES, baixada.suggestedFilename());
    await baixada.saveAs(fitxer);
    const xml = fs.readFileSync(fitxer, 'utf8');
    const errors: string[] = [];
    const doc = new DOMParser({ errorHandler: { warning: () => {}, error: (m: string) => errors.push(m), fatalError: (m: string) => errors.push(m) } }).parseFromString(xml, 'text/xml');
    expect(errors).toEqual([]);
    const totes = Array.from(doc.getElementsByTagName('question'));
    const categories = totes.filter((q) => q.getAttribute('type') === 'category').map((q) => q.getElementsByTagName('category')[0]?.textContent?.trim() ?? '');
    console.log(`Repàs diari: ${categories.length} dies`);
    expect(categories.length).toBeGreaterThanOrEqual(1);
    expect(categories[0]).toContain(`$course$/top/${DEPARTAMENT_PROVA} · 1ESO/Repàs diari/Dia 01`);
    const preguntes = totes.filter((q) => q.getAttribute('type') !== 'category');
    // Tots els de gramàtica i cap del tema.
    expect(preguntes).toHaveLength(nGramatica);
    expect(preguntes.every((q) => q.getAttribute('type') === 'cloze')).toBe(true);
  });

  await test.step('canviar d\'idioma', async () => {
    await page.getByRole('button', { name: 'Castellano' }).click();
    await expect(page.getByRole('heading', { name: 'Banco de ejercicios' })).toBeVisible();
    await page.getByRole('button', { name: 'Valencià' }).click();
    await expect(page.getByRole('heading', { name: 'Banc d’exercicis' })).toBeVisible();
  });

  await test.step('eixir, i l\'enllaç ja gastat no torna a obrir', async () => {
    await page.getByRole('button', { name: 'Eixir' }).click();
    await page.waitForURL(/\/entrar$/);
    await page.goto(`/acces?t=${testimoni}`);
    await page.getByRole('button', { name: 'Entra' }).click();
    // Next.js afig el seu propi role=alert (l'avisador de rutes): es filtra pel text de l'error.
    await expect(page.getByRole('alert').filter({ hasText: 'ja s’ha fet servir o ha caducat' })).toBeVisible();
  });
});
