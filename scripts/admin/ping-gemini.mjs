#!/usr/bin/env node
// Comprova quins models de Gemini responen amb la clau de la plataforma, i si el pla és de pagament:
// en el gratuït, el model Pro torna 429 «free_tier»; sense saldo de prepagament, 402.
// Cada prova demana 16 tokens com a màxim (també de raonament): costa menys d'un cèntim.
//   node scripts/admin/ping-gemini.mjs [model ...]
import { env } from './_comu.mjs';

const models = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [process.env.GEMINI_MODEL_PRO ?? 'gemini-3.1-pro-preview', ...(process.env.GEMINI_MODELS ?? 'gemini-3.6-flash,gemini-3.8-flash,gemini-3.5-flash-lite').split(',')];
for (const m of models.map((x) => x.trim()).filter(Boolean)) {
  const t0 = Date.now();
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': env('GEMINI_API_KEY'), 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: 'Respon només: entesos' }] }], generationConfig: { maxOutputTokens: 16 } }),
  });
  const j = await r.json().catch(() => ({}));
  const ms = Date.now() - t0;
  if (j.error) console.log(`${m.padEnd(26)} ${r.status} ${j.error.status} ${String(j.error.message ?? '').slice(0, 140).replace(/\s+/g, ' ')}`);
  else console.log(`${m.padEnd(26)} ${r.status} OK · servit per ${j.modelVersion} · ${ms} ms · tokens ${JSON.stringify(j.usageMetadata ?? {})}`);
}
