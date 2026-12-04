/**
 * GB GOBÊ · Assistente de descontos e preços (IA)
 *
 * Recebe a pergunta da equipe + os números dos produtos (preço, custo, vendas)
 * e devolve uma resposta curta, em português, sem nunca sugerir vender no prejuízo.
 *
 * Usa a mesma chave da leitura de notinhas:
 *   GEMINI_API_KEY   (grátis em aistudio.google.com/apikey)  ou  ANTHROPIC_API_KEY
 * Só aceita usuários logados e liberados na tabela `staff`.
 */

declare const process: { env: Record<string, string | undefined> };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const cleanKey = (k?: string) => (k ?? '').trim().replace(/^GEMINI_API_KEY\s*=\s*/i, '').replace(/^["']|["']$/g, '').trim();

function geminiError(status: number, detail: string, model: string, key: string) {
  if (!key.startsWith('AIza')) return 'A chave GEMINI_API_KEY colada na Netlify não é do Gemini (ela começa com "AIza"). Gere uma em aistudio.google.com/apikey.';
  if (/API_KEY_INVALID|API key not valid|API key expired/i.test(detail)) return 'Chave do Gemini inválida ou apagada. Gere uma nova em aistudio.google.com/apikey e troque na Netlify.';
  if (status === 403) return 'A chave do Gemini não tem permissão. Gere uma nova em aistudio.google.com/apikey.';
  if (status === 404) return `Modelo "${model}" não encontrado. Apague a variável GEMINI_MODEL na Netlify.`;
  if (status === 429) return 'Limite gratuito atingido por agora. Aguarde alguns minutos e tente de novo.';
  return '';
}

const SYSTEM = `Você é o consultor financeiro da GB GOBÊ, uma confeitaria artesanal pequena de Tramandaí (RS) que vende brownies.
Quem pergunta são os donos (Francisco e Lívia). Responda em português do Brasil, de forma curta, simples e prática, como numa conversa de WhatsApp.

Regras:
- Use SOMENTE os números enviados em "DADOS". Custo = ingredientes + embalagem por unidade, calculado pelo sistema.
- Nunca sugira preço final abaixo do custo. Se a pessoa pedir um desconto que dá prejuízo, avise claramente e ofereça uma alternativa.
- Lembre que o custo não inclui gás, luz, entrega e o tempo de trabalho: recomende manter uma folga (idealmente lucro de pelo menos 40% do preço com desconto).
- Mostre a conta em reais: preço normal, preço com desconto, custo, lucro por unidade e no total.
- Se um produto estiver sem custo cadastrado, diga que não dá para calcular com segurança e peça para cadastrar a receita em "Receitas e custos".
- Para pedidos grandes, pode sugerir desconto progressivo (ex.: a partir de 10 unidades) ou brinde em vez de desconto em dinheiro.
- Seja direto: comece pela resposta (ex.: "Dá para dar até 15%"), depois a conta em poucas linhas. Sem tabelas grandes, sem markdown pesado.`;

const SYSTEM_ESTUDOS = `Você é o mentor de estudos da GB GOBÊ, uma confeitaria artesanal pequena de Tramandaí (RS), tocada por um casal jovem.
Responda em português do Brasil, de forma didática, simples e animadora, como um bom professor explicando para quem está começando.
Assuntos: educação financeira, empreendedorismo, marketing, atendimento, psicologia, produtividade, tecnologia e programação.
Regras:
- Respostas curtas e práticas (até uns 12 parágrafos curtos ou uma lista), com exemplos do dia a dia de uma confeitaria quando fizer sentido.
- Sobre investimentos: explique como funcionam as opções (Tesouro Selic, CDB, poupança, fundos etc.), riscos e liquidez, mas deixe claro que não é recomendação personalizada. Não invente taxas ou números atuais: diga para conferir no site do Tesouro Direto ou do Banco Central.
- Sobre notícias e inflação: você não tem notícias em tempo real; explique os conceitos e indique onde conferir (IBGE para o IPCA, Banco Central para a Selic).
- Se recomendar livros, prefira os gratuitos ou de domínio público.
- Sem markdown pesado.`;

const SYSTEM_DICAS = `Você é um consultor de negócios da GB GOBÊ, confeitaria artesanal pequena de Tramandaí (RS) que vende brownies por encomenda, com site, WhatsApp e entregas.
Recebe os números do negócio em "DADOS". Responda em português do Brasil.
Dê de 4 a 6 dicas práticas e específicas para melhorar vendas, lucro ou organização, baseadas nesses números.
Cada dica: um título curto em uma linha e 1 ou 2 frases explicando o que fazer, citando os números quando ajudar.
Comece pelo que traz mais resultado rápido. Seja gentil e animador, sem enrolação, sem markdown pesado (pode usar emoji no título).`;

interface ProductCtx {
  name: string;
  price: number;
  cost: number | null;
  sold30: number;
}

export default async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  const geminiKey = cleanKey(process.env.GEMINI_API_KEY);
  const anthropicKey = (process.env.ANTHROPIC_API_KEY ?? '').trim();
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://vdsdamcucnpzrknfsaxn.supabase.co';
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_V5ThmjExYvuNF9JiW1iidA_3_lNuVsf';
  if (!geminiKey && !anthropicKey) return json({ error: 'A IA ainda não foi configurada (falta GEMINI_API_KEY na Netlify).' }, 500);

  // Só a equipe pode usar
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Faça login novamente.' }, 401);
  const headers = { Authorization: `Bearer ${token}`, apikey: anonKey };
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, { headers });
  if (!userRes.ok) return json({ error: 'Sessão expirada. Entre novamente.' }, 401);
  const user = (await userRes.json()) as { id?: string };
  const staffRes = await fetch(`${supabaseUrl}/rest/v1/staff?select=user_id&user_id=eq.${encodeURIComponent(user.id ?? '')}`, { headers });
  const staff = staffRes.ok ? ((await staffRes.json()) as unknown[]) : [];
  if (!Array.isArray(staff) || staff.length === 0) return json({ error: 'Usuário sem permissão.' }, 403);

  let body: { mode?: string; question?: string; summary?: unknown; products?: ProductCtx[]; history?: { role: 'user' | 'ai'; text: string }[] };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Envio inválido.' }, 400);
  }
  const mode = body.mode === 'estudos' || body.mode === 'dicas' ? body.mode : 'desconto';
  const question = (mode === 'dicas' ? String(body.question || 'Quais as melhores dicas para a GOBÊ agora?') : String(body.question ?? '')).trim().slice(0, 1200);
  if (question.length < 3) return json({ error: 'Escreva a sua pergunta.' }, 400);
  const products = (Array.isArray(body.products) ? body.products : []).slice(0, 60).map((p) => ({
    produto: String(p.name).slice(0, 80),
    preco: Number(p.price) || 0,
    custo: p.cost === null || p.cost === undefined ? 'sem custo cadastrado' : Number(p.cost),
    vendidos_ultimos_30_dias: Number(p.sold30) || 0,
  }));
  const history = (Array.isArray(body.history) ? body.history : []).slice(-6).map((h) => ({
    role: h.role === 'ai' ? 'ai' : 'user',
    text: String(h.text ?? '').slice(0, 1500),
  }));

  const dados =
    mode === 'estudos'
      ? 'DADOS: (nenhum, é uma pergunta de estudo)'
      : mode === 'dicas'
        ? `DADOS do negócio (valores em R$):\n${JSON.stringify(body.summary ?? {}).slice(0, 6000)}`
        : `DADOS (valores em R$, por unidade):\n${JSON.stringify(products)}`;
  const system = mode === 'estudos' ? SYSTEM_ESTUDOS : mode === 'dicas' ? SYSTEM_DICAS : SYSTEM;
  const maxTokens = mode === 'desconto' ? 900 : 1400;
  let answer = '';

  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const contents = [
      { role: 'user', parts: [{ text: dados }] },
      { role: 'model', parts: [{ text: 'Entendi os números. Pode perguntar.' }] },
      ...history.map((h) => ({ role: h.role === 'ai' ? 'model' : 'user', parts: [{ text: h.text }] })),
      { role: 'user', parts: [{ text: question }] },
    ];
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': geminiKey, 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: maxTokens,
          ...(/2\.5-flash/.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      }),
    });
    if (!r.ok) {
      const detail = await r.text();
      console.error('Gemini error', r.status, detail);
      return json({ error: geminiError(r.status, detail, model, geminiKey) || 'A IA não respondeu agora. Tente de novo.' }, 502);
    }
    const d = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    answer = (d.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('').trim();
  } else {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
        max_tokens: maxTokens,
        temperature: 0.3,
        system: `${system}\n\n${dados}`,
        messages: [
          ...history.map((h) => ({ role: h.role === 'ai' ? 'assistant' : 'user', content: h.text })),
          { role: 'user', content: question },
        ],
      }),
    });
    if (!r.ok) {
      console.error('Anthropic error', r.status, await r.text());
      return json({ error: r.status === 401 ? 'Chave da API inválida.' : 'A IA não respondeu agora. Tente de novo.' }, 502);
    }
    const d = (await r.json()) as { content?: { type: string; text?: string }[] };
    answer = (d.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('').trim();
  }

  if (!answer) return json({ error: 'A IA não respondeu agora. Tente de novo.' }, 502);
  return json({ answer });
};
