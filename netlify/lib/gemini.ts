/** Chamada ao Gemini com modelos reserva e mensagens de erro claras */

type Body = Record<string, unknown>;
const API = 'https://generativelanguage.googleapis.com/v1beta';

/** Lista os modelos "flash" que esta chave pode usar, do mais novo para o mais antigo */
async function availableFlashModels(key: string): Promise<string[]> {
  try {
    const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
    if (!r.ok) return [];
    const d = (await r.json()) as { models?: { name?: string; supportedGenerationMethods?: string[] }[] };
    const names = (d.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => (m.name ?? '').replace(/^models\//, ''))
      .filter((n) => /flash/i.test(n) && !/image|tts|audio|live|thinking|exp|preview/i.test(n));
    const ver = (n: string) => parseFloat(n.match(/(\d+(?:\.\d+)?)/)?.[1] ?? '0');
    // mais novo primeiro; "lite" depois do normal da mesma versão
    return names.sort((a, b) => ver(b) - ver(a) || Number(/lite/.test(a)) - Number(/lite/.test(b)));
  } catch {
    return [];
  }
}

/** Tenta o modelo escolhido na Netlify e, se ele estiver ocupado ou não existir, tenta outros */
export async function callGemini(key: string, makeBody: (model: string) => Body) {
  const tried = new Set<string>();
  let queue = [process.env.GEMINI_MODEL, 'gemini-2.5-flash'].map((m) => (m ?? '').trim()).filter(Boolean);
  let listed = false;
  let busy = false;
  let last = { status: 0, detail: '', model: queue[0] ?? '' };

  while (tried.size < 5) {
    const model = queue.find((m) => !tried.has(m));
    if (!model) {
      if (listed) break;
      listed = true;
      queue = await availableFlashModels(key);
      continue;
    }
    tried.add(model);
    const r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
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
    if (r.status === 503 || r.status === 500 || r.status === 429) busy = true;
    // modelo inexistente, sobrecarregado (503/500) ou com limite (429): tenta o próximo
    const tryNext =
      [404, 429, 500, 503].includes(r.status) || (r.status === 400 && /model/i.test(detail) && !/API key/i.test(detail));
    if (!tryNext) break;
  }
  if (busy && last.status === 404) last = { ...last, status: 503 };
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
  if (status === 503 || status === 500)
    return 'O Gemini está muito ocupado agora (muita gente usando ao mesmo tempo). Espere 1 ou 2 minutos e tente de novo.';
  if (status === 429) return 'Limite gratuito do Gemini atingido por agora. Aguarde alguns minutos e tente de novo.';
  if (status === 404) return `Nenhum modelo do Gemini disponível para esta chave (último testado: ${model}).`;
  return google ? `O Gemini respondeu com erro (${status}): ${google}` : '';
}
