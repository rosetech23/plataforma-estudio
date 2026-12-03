// El material del professorat només es processa si la clau de Gemini té el pla de pagament (en el
// gratuït, Google pot fer servir el que s'envia per a millorar els seus productes). La prova: el
// model Pro respon. En el pla gratuït torna 429 amb «free_tier».
import { env } from '@/lib/env';

// «sense_saldo»: el pla és de pagament (prepagament) però el saldo s'ha acabat: Google torna 402.
export type EstatPla = 'pagament' | 'gratuit' | 'sense_saldo' | 'desconegut';
let memoria: { estat: EstatPla; quan: number } | null = null;
// Sense saldo es torna a mirar cada minut: quan algú recarrega, ha de tornar a funcionar de seguida.
const VIGENCIA_MS: Record<EstatPla, number> = { pagament: 10 * 60_000, gratuit: 10 * 60_000, sense_saldo: 60_000, desconegut: 0 };

export async function estatPla(): Promise<EstatPla> {
  if (memoria && Date.now() - memoria.quan < VIGENCIA_MS[memoria.estat]) return memoria.estat;
  let estat: EstatPla = 'desconegut';
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${env().GEMINI_MODEL_PRO}:generateContent`,
      {
        method: 'POST',
        headers: { 'x-goog-api-key': env().GEMINI_API_KEY, 'content-type': 'application/json' },
        // Prou per a saber si respon; maxOutputTokens limita també el raonament: costa menys d'un cèntim.
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Respon només: d’acord' }] }], generationConfig: { maxOutputTokens: 16 } }),
        signal: AbortSignal.timeout(30_000),
        cache: 'no-store',
      },
    );
    const cos = await r.text();
    if (r.ok) estat = 'pagament';
    else if (r.status === 402 || /prepayment credits are depleted/i.test(cos)) estat = 'sense_saldo';
    else if (r.status === 429 && /free_tier|quota/i.test(cos)) estat = 'gratuit';
  } catch {
    estat = 'desconegut';
  }
  // «desconegut» (Google saturat, xarxa) no es guarda: es torna a provar la pròxima vegada.
  memoria = estat === 'desconegut' ? null : { estat, quan: Date.now() };
  return estat;
}
