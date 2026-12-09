import { BookOpen, ChevronDown, ExternalLink, Library as LibraryIcon, Lightbulb, Loader2, MessageCircleQuestion, Send, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, PageHeader, Segmented, cx } from '../components/ui';
import { useData } from '../context/DataContext';
import { useStock } from '../context/StockContext';
import { brl } from '../lib/format';
import { LIBRARY } from '../lib/library';
import { FAMOUS_BOOKS, buyLink, type FamousBook } from '../lib/famousBooks';
import { customerStats, productStats, summarize } from '../lib/stats';
import { supabase } from '../lib/supabase';
import type { OrderFull } from '../lib/types';

type Tab = 'perguntar' | 'biblioteca' | 'dicas';
interface Msg {
  role: 'user' | 'ai';
  text: string;
}

async function askAI(body: Record<string, unknown>): Promise<string> {
  try {
    const { data } = await supabase.auth.getSession();
    const res = await fetch('/.netlify/functions/ask-ai', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
      body: JSON.stringify(body),
    });
    const out = (await res.json().catch(() => ({}))) as { answer?: string; error?: string };
    return out.answer || `⚠️ ${out.error || 'A IA não respondeu agora. Tente de novo.'}`;
  } catch {
    return '⚠️ Sem conexão. Tente de novo.';
  }
}

const SUGESTOES = [
  'Como separar o dinheiro da GOBÊ do nosso dinheiro pessoal?',
  'O que é inflação e como ela afeta o preço dos brownies?',
  'Onde guardar a reserva de emergência com segurança?',
  'Como atender melhor os clientes pelo WhatsApp?',
  'Como começar a aprender programação do zero?',
];

/** Aba Estudos: perguntar à IA, biblioteca gratuita e dicas para a GOBÊ */
export default function Studies() {
  const [tab, setTab] = useState<Tab>('perguntar');
  const [askQ, setAskQ] = useState<{ q: string; n: number } | null>(null);
  const askAbout = (q: string) => {
    setAskQ((prev) => ({ q, n: (prev?.n ?? 0) + 1 }));
    setTab('perguntar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <div className="space-y-5">
      <PageHeader title="Estudos" subtitle="Aprender um pouco todo dia faz a GOBÊ crescer junto." />
      <div className="flex justify-center">
        <Segmented
          value={tab}
          onChange={(v) => setTab(v as Tab)}
          options={[
            { value: 'perguntar', label: 'Perguntar' },
            { value: 'biblioteca', label: 'Biblioteca' },
            { value: 'dicas', label: 'Dicas' },
          ]}
        />
      </div>
      {tab === 'perguntar' && <Ask key={askQ?.n ?? 0} initial={askQ?.q} />}
      {tab === 'biblioteca' && <Library onAsk={askAbout} />}
      {tab === 'dicas' && <Tips />}
    </div>
  );
}

/* ------------------------------ Perguntar ------------------------------ */
function Ask({ initial }: { initial?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const sentInitial = useRef(false);

  const send = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const history = msgs.slice(-6);
    setMsgs((m) => [...m, { role: 'user', text: question }]);
    setText('');
    setBusy(true);
    const answer = await askAI({ mode: 'estudos', question, history });
    setMsgs((m) => [...m, { role: 'ai', text: answer }]);
    setBusy(false);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  useEffect(() => {
    if (initial && !sentInitial.current) {
      sentInitial.current = true;
      send(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  return (
    <Card>
      <div className="space-y-3">
        {!msgs.length && (
          <div className="space-y-2 py-2">
            <p className="flex items-center gap-2 font-semibold text-bordo">
              <MessageCircleQuestion className="h-5 w-5 text-cereja" /> Pergunte o que quiser aprender
            </p>
            <p className="text-sm text-bordo/55">Finanças, empreendedorismo, atendimento, psicologia, tecnologia… A IA explica de um jeito simples.</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {SUGESTOES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-full bg-rosa-50 px-3 py-1.5 text-left text-xs font-semibold text-bordo ring-1 ring-rosa/40 hover:bg-rosa/30"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="max-h-[55vh] space-y-3 overflow-y-auto">
          {msgs.map((m, i) => (
            <div key={i} className={cx('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div
                className={cx(
                  'max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                  m.role === 'user' ? 'bg-cereja text-white' : 'bg-creme-50 text-bordo ring-1 ring-bordo/10',
                )}
              >
                {m.text}
              </div>
            </div>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-sm text-bordo/60">
              <Loader2 className="h-4 w-4 animate-spin text-cereja" /> Pensando…
            </p>
          )}
          <div ref={endRef} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
          className="flex items-end gap-2"
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(text);
              }
            }}
            rows={2}
            placeholder="Escreva sua pergunta…"
            className="min-h-[52px] flex-1 resize-none rounded-2xl border-0 bg-white px-4 py-3 text-sm text-bordo ring-1 ring-bordo/15 focus:outline-none focus:ring-2 focus:ring-cereja/40"
          />
          <button type="submit" disabled={busy || !text.trim()} className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl bg-cereja text-white disabled:opacity-40" aria-label="Enviar">
            <Send className="h-5 w-5" />
          </button>
        </form>
      </div>
    </Card>
  );
}

/* ------------------------------ Biblioteca ------------------------------ */
function Library({ onAsk }: { onAsk: (q: string) => void }) {
  const [open, setOpen] = useState('famosos');
  return (
    <div className="space-y-3">
      <Card className="p-0">
        <button type="button" onClick={() => setOpen(open === 'famosos' ? '' : 'famosos')} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
          <span className="text-2xl">⭐</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-bordo">Livros famosos</span>
            <span className="block text-xs text-bordo/50">Resumo, lições e como usar na GOBÊ</span>
          </span>
          <span className="text-xs text-bordo/45">{FAMOUS_BOOKS.length} livros</span>
        </button>
        {open === 'famosos' && (
          <div className="space-y-2 border-t border-bordo/5 p-3">
            {FAMOUS_BOOKS.map((b) => (
              <FamousBookCard key={b.id} book={b} onAsk={onAsk} />
            ))}
            <p className="px-1 pt-1 text-[11px] leading-relaxed text-bordo/45">
              Esses livros têm direitos autorais, por isso aqui ficam só resumos com nossas palavras. Para ler o livro completo, use o link de compra, um audiobook ou a biblioteca da cidade.
            </p>
          </div>
        )}
      </Card>
      <p className="pt-2 text-center text-xs text-bordo/50">
        Abaixo: livros de domínio público e materiais gratuitos. <b>EN</b> = em inglês (dá para pedir um resumo na aba Perguntar).
      </p>
      {LIBRARY.map((sec) => (
        <Card key={sec.id} className="p-0">
          <button type="button" onClick={() => setOpen(open === sec.id ? '' : sec.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
            <span className="text-2xl">{sec.emoji}</span>
            <span className="flex-1 font-semibold text-bordo">{sec.title}</span>
            <span className="text-xs text-bordo/45">{sec.items.length} itens</span>
          </button>
          {open === sec.id && (
            <ul className="divide-y divide-bordo/5 border-t border-bordo/5">
              {sec.items.map((it) => (
                <li key={it.title}>
                  <a href={it.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 px-4 py-3 hover:bg-creme-50">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-cereja" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-bordo">
                        {it.title}
                        {it.lang && <span className="ml-2 rounded bg-bordo/5 px-1.5 py-0.5 text-[10px] font-bold text-bordo/50">{it.lang}</span>}
                      </span>
                      <span className="block text-xs text-bordo/55">
                        {it.author ? `${it.author} · ` : ''}
                        {it.note}
                      </span>
                    </span>
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-bordo/30" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ))}
    </div>
  );
}

function FamousBookCard({ book, onAsk }: { book: FamousBook; onAsk: (q: string) => void }) {
  const [show, setShow] = useState(false);
  return (
    <div className="rounded-2xl bg-creme-50 ring-1 ring-bordo/10">
      <button type="button" onClick={() => setShow(!show)} className="flex w-full items-center gap-3 px-3 py-3 text-left" aria-expanded={show}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-xl ring-1 ring-bordo/10">{book.emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-bordo">{book.title}</span>
          <span className="block text-xs text-bordo/55">
            {book.author} · {book.tema}
          </span>
        </span>
        <ChevronDown className={cx('h-4 w-4 shrink-0 text-bordo/40 transition-transform', show && 'rotate-180')} />
      </button>
      {show && (
        <div className="space-y-3 border-t border-bordo/5 px-3 pb-3 pt-3 text-sm text-bordo">
          <p className="leading-relaxed text-bordo/80">{book.resumo}</p>
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-cereja">5 lições principais</p>
            <ol className="list-decimal space-y-1 pl-5 text-bordo/80">
              {book.licoes.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl bg-rosa-50 p-3 ring-1 ring-rosa/40">
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-cereja">🍫 Na GOBÊ</p>
            <p className="leading-relaxed text-bordo/85">{book.gobe}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              className="flex-1"
              onClick={() =>
                onAsk(`Me explique de forma simples as principais ideias do livro "${book.title}", de ${book.author}, e como aplicar na nossa confeitaria GOBÊ.`)
              }
            >
              <Sparkles className="h-4 w-4" /> Perguntar à IA sobre este livro
            </Button>
            <a
              href={buyLink(book)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-bordo ring-1 ring-bordo/15 hover:bg-creme-50"
            >
              <LibraryIcon className="h-4 w-4" /> Onde comprar / ler
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Dicas ------------------------------ */
/** Resumo dos números da GOBÊ que a IA usa para dar as dicas */
function useBusinessSummary() {
  const { orders, payments } = useData();
  const { sliceCost } = useStock();
  return useMemo(() => {
    const day = (n: number) => new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10);
    const between = (a: string, b: string) => orders.filter((o: OrderFull) => o.delivery_date >= a && o.delivery_date < b);
    const last30 = between(day(30), day(-1));
    const prev30 = between(day(60), day(30));
    const s30 = summarize(last30);
    const sp = summarize(prev30);
    const prods = productStats(last30).slice(0, 8);
    const customers = customerStats(orders);
    const recurring = customers.filter((c) => c.orders >= 2).length;
    const lapsed = customers.filter((c) => c.last < day(30)).length;
    const weekdays = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const byDay: Record<string, number> = {};
    last30.filter((o) => !o.cancelled).forEach((o) => {
      const d = weekdays[new Date(`${o.delivery_date}T12:00:00`).getDay()];
      byDay[d] = (byDay[d] ?? 0) + 1;
    });
    const site = last30.filter((o) => o.source === 'site' && !o.cancelled).length;
    const costs = Array.from(sliceCost.values());
    return {
      ultimos_30_dias: { pedidos: s30.orders, brownies: s30.slices, faturamento: s30.sales, recebido: s30.received, a_receber: s30.pending, ticket_medio: s30.orders ? Math.round((s30.sales / s30.orders) * 100) / 100 : 0 },
      trinta_dias_anteriores: { pedidos: sp.orders, faturamento: sp.sales },
      mais_vendidos: prods.map((p) => ({ produto: p.label, quantidade: p.qty, faturamento: p.revenue })),
      clientes: { total: customers.length, compraram_2_ou_mais_vezes: recurring, sem_pedir_ha_30_dias: lapsed },
      pedidos_por_dia_da_semana: byDay,
      pedidos_pelo_site: site,
      produtos_com_custo_cadastrado: costs.length,
      pagamentos_registrados: payments.length,
    };
  }, [orders, payments, sliceCost]);
}

function Tips() {
  const summary = useBusinessSummary();
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const s = summary.ultimos_30_dias;

  const generate = async () => {
    setBusy(true);
    setAnswer(await askAI({ mode: 'dicas', summary }));
    setBusy(false);
  };

  return (
    <div className="space-y-3">
      <Card>
        <p className="flex items-center gap-2 font-semibold text-bordo">
          <Lightbulb className="h-5 w-5 text-cereja" /> O que a GOBÊ pode melhorar
        </p>
        <p className="mt-1 text-sm text-bordo/55">
          A IA olha os números dos últimos 30 dias ({s.pedidos} pedidos · {brl(s.faturamento)} · ticket médio {brl(s.ticket_medio)}) e sugere o que fazer.
        </p>
        <Button icon={busy ? undefined : Sparkles} loading={busy} onClick={generate} className="mt-3 w-full sm:w-auto">
          {answer ? 'Gerar novas dicas' : 'Gerar dicas para nós'}
        </Button>
        {answer && <div className="mt-4 whitespace-pre-wrap rounded-2xl bg-creme-50 p-4 text-sm leading-relaxed text-bordo ring-1 ring-bordo/10">{answer}</div>}
      </Card>

      <Card>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-bordo/50">Dicas que sempre valem</p>
        <ul className="space-y-2 text-sm text-bordo/80">
          <li>📸 Poste foto dos pedidos do dia nos stories: quem vê, lembra e pede.</li>
          <li>💬 Use a aba <b>Chamar de volta</b> (Histórico) toda semana com quem sumiu.</li>
          <li>⭐ Peça feedback depois da entrega e repost os elogios com permissão.</li>
          <li>🧾 Cadastre as receitas para saber o lucro real de cada brownie.</li>
          <li>💰 Separe o dinheiro da GOBÊ do pessoal e pague um "salário" fixo para vocês.</li>
        </ul>
      </Card>
    </div>
  );
}
