import { Loader2, Send, Sparkles } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useData } from '../context/DataContext';
import { useStock } from '../context/StockContext';
import { productLabel } from '../lib/calc';
import { brl } from '../lib/format';
import { supabase } from '../lib/supabase';
import { Modal, cx } from './ui';

interface Msg {
  role: 'user' | 'ai';
  text: string;
}

const SUGESTOES = [
  'Quanto de desconto posso dar em cada produto sem perder dinheiro?',
  'Um cliente quer 20 brownies. Que desconto posso fazer?',
  'Posso fazer 15% de desconto no Nutella?',
  'Monte uma promoção leve 3, pague menos que ainda dê lucro.',
];

/** Assistente de descontos: tabela rápida + perguntas livres para a IA */
export default function DiscountAIModal({ onClose }: { onClose: () => void }) {
  const { products, orders } = useData();
  const { sliceCost } = useStock();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Números que a IA recebe: preço, custo por unidade e vendas dos últimos 30 dias
  const rows = useMemo(() => {
    const since = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
    const sold = new Map<string, number>();
    for (const o of orders) {
      if (o.cancelled || o.delivery_date < since) continue;
      for (const it of o.items) if (it.product_id) sold.set(it.product_id, (sold.get(it.product_id) ?? 0) + it.quantity);
    }
    return products
      .filter((p) => p.active)
      .map((p) => {
        const cost = sliceCost.get(p.id) ?? null;
        return {
          id: p.id,
          name: productLabel(p.name, p.flavor),
          price: p.price,
          cost: cost !== null ? Math.round(cost * 100) / 100 : null,
          sold30: sold.get(p.id) ?? 0,
        };
      });
  }, [products, orders, sliceCost]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const history = msgs.slice(-6);
    setMsgs((m) => [...m, { role: 'user', text: question }]);
    setText('');
    setBusy(true);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch('/.netlify/functions/ask-ai', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
        body: JSON.stringify({ question, history, products: rows.map(({ id: _id, ...r }) => r) }),
      });
      const out = (await res.json().catch(() => ({}))) as { answer?: string; error?: string };
      setMsgs((m) => [...m, { role: 'ai', text: out.answer || `⚠️ ${out.error || 'A IA não respondeu agora. Tente de novo.'}` }]);
    } catch {
      setMsgs((m) => [...m, { role: 'ai', text: '⚠️ Sem conexão. Tente de novo.' }]);
    } finally {
      setBusy(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  return (
    <Modal open onClose={onClose} title="Assistente de descontos" size="lg">
      <div className="space-y-4">
        {/* Tabela rápida: quanto dá para descontar sem prejuízo */}
        <div className="overflow-hidden rounded-2xl ring-1 ring-bordo/10">
          <table className="w-full text-sm">
            <thead className="bg-creme-50 text-left text-[11px] uppercase tracking-wide text-bordo/50">
              <tr>
                <th className="px-3 py-2">Produto</th>
                <th className="px-3 py-2 text-right">Preço</th>
                <th className="px-3 py-2 text-right">Custo</th>
                <th className="px-3 py-2 text-right" title="Mantém pelo menos 40% de lucro sobre o preço com desconto">
                  Desconto seguro
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bordo/5">
              {rows.map((r) => {
                // desconto que ainda deixa 40% de lucro: preço mínimo = custo / 0,6
                const min = r.cost !== null ? r.cost / 0.6 : null;
                const safe = min !== null ? Math.max(0, r.price - min) : null;
                return (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-semibold text-bordo">{r.name}</td>
                    <td className="px-3 py-2 text-right">{brl(r.price)}</td>
                    <td className="px-3 py-2 text-right text-bordo/60">{r.cost !== null ? brl(r.cost) : '—'}</td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {safe === null ? (
                        <span className="text-xs font-normal text-bordo/40">sem receita</span>
                      ) : safe < 0.05 ? (
                        <span className="text-cereja">sem margem</span>
                      ) : (
                        <span className="text-emerald-700">
                          até {brl(safe)} <span className="text-xs font-normal text-bordo/50">({Math.floor((safe / r.price) * 100)}%)</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="-mt-2 text-[11px] text-bordo/45">
          "Desconto seguro" deixa pelo menos 40% de lucro, já que o custo não inclui gás, luz, entrega e o seu tempo.
        </p>

        {/* Conversa com a IA */}
        <div className="max-h-[38vh] space-y-3 overflow-y-auto">
          {!msgs.length && (
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-bordo">
                <Sparkles className="h-4 w-4 text-cereja" /> Pergunte para a IA:
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGESTOES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="rounded-full bg-rosa-50 px-3 py-1.5 text-left text-xs font-semibold text-bordo ring-1 ring-rosa/40 hover:bg-rosa/30"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={cx('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div
                className={cx(
                  'max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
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
            ask(text);
          }}
          className="flex items-end gap-2"
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                ask(text);
              }
            }}
            rows={2}
            placeholder="Ex.: Quanto posso cobrar por 30 mini brownies para uma festa?"
            className="min-h-[52px] flex-1 resize-none rounded-2xl border-0 bg-white px-4 py-3 text-sm text-bordo ring-1 ring-bordo/15 focus:outline-none focus:ring-2 focus:ring-cereja/40"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl bg-cereja text-white disabled:opacity-40"
            aria-label="Enviar pergunta"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </div>
    </Modal>
  );
}
