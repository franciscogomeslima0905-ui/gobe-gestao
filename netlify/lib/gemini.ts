/** Chamada ao Gemini com modelos reserva e mensagens de erro claras */

type Body = Record<string, unknown>;

/** Tenta o modelo escolhido na Netlify e, se ele não existir para a chave, tenta outros */
export async function callGemini(key: string, makeBody: (model: string) => Body) {
  const models = [process.env.GEMINI_MODEL, 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash']
    .map((m) => (m ?? '').trim())
    .filter((m, i, a) => m && a.indexOf(m) === i);
  let last = { status: 0, detail: '', model: models[0] ?? '' };
  for (const model of models) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify(makeBody(model)),
    });
    if (r.ok) {
      const d = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = (d.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
      return { ok: true as const, text, model };
    }
    const detail = await r.text();
    console.error('Gemini error', model, r.status, detail);
    last = { status: r.status, detail, model };
    // modelo inexistente, sobrecarregado (503/500) ou com limite (429): tenta o próximo
    const tryNext =
      [404, 429, 500, 503].includes(r.status) || (r.status === 400 && /model/i.test(detail) && !/API key/i.test(detail));
    if (!tryNext) break;
  }
  return { ok: false as const, error: geminiError(last.status, last.detail, last.model) };
}

export function geminiError(status: number, detail: string, model: string) {
  let google = '';
  try {
    google = String((JSON.parse(detail) as { error?: { message?: string } }).error?.message ?? '');
  } catch {
    google = detail;
  }
  google = google.replace(/\s+/g, ' ').slice(0, 160);
  if (/API_KEY_INVALID|API key not valid|API key expired|invalid authentication|UNAUTHENTICATED/i.test(detail) || status === 401)
    return 'A chave do Gemini (GEMINI_API_KEY) não foi aceita pelo Google. Gere uma nova em aistudio.google.com/apikey e troque na Netlify.';
  if (status === 403) return `O Google recusou a chave do Gemini (sem permissão). Detalhe: ${google}`;
  if (status === 404) return `Nenhum modelo do Gemini disponível (último testado: ${model}). Apague a variável GEMINI_MODEL na Netlify.`;
  if (status === 429) return 'Limite gratuito do Gemini atingido por agora. Aguarde alguns minutos e tente de novo.';
  if (status === 503 || status === 500)
    return 'O Gemini está muito ocupado agora (muita gente usando ao mesmo tempo). Espere 1 ou 2 minutos e tente de novo.';
  return google ? `O Gemini respondeu com erro (${status}): ${google}` : '';
}
