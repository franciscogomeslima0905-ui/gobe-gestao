import { CheckCircle2, Lock, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Card, PageHeader, Segmented, cx } from '../components/ui';
import { useData } from '../context/DataContext';
import { brl } from '../lib/format';
import { CELEBRATIONS, LEVELS, PERIOD_LABEL, type GoalPeriod, goalStatus } from '../lib/goals';

const TABS: { value: GoalPeriod; label: string }[] = [
  { value: 'semana', label: 'Semanal' },
  { value: 'mes', label: 'Mensal' },
  { value: 'ano', label: 'Anual' },
];

/** Metas em níveis: R$ 1.000, 2.000, 5.000... cada nível com uma comemoração */
export default function Goals() {
  const { orders } = useData();
  const [period, setPeriod] = useState<GoalPeriod>('mes');
  const all = useMemo(() => ({ semana: goalStatus('semana', orders), mes: goalStatus('mes', orders), ano: goalStatus('ano', orders) }), [orders]);
  const s = all[period];

  return (
    <div className="space-y-5">
      <PageHeader title="Metas" subtitle="Cada nível batido libera uma comemoração para vocês dois." />

      {/* Resumo das três metas */}
      <div className="grid gap-3 sm:grid-cols-3">
        {TABS.map((t) => {
          const x = all[t.value];
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setPeriod(t.value)}
              className={cx(
                'rounded-3xl p-4 text-left ring-1 transition',
                period === t.value ? 'bg-cereja text-white ring-cereja shadow-lg shadow-cereja/20' : 'bg-white text-bordo ring-bordo/10 hover:ring-cereja/30',
              )}
            >
              <p className={cx('text-xs font-bold uppercase tracking-wider', period === t.value ? 'text-white/80' : 'text-bordo/50')}>{PERIOD_LABEL[t.value]}</p>
              <p className="mt-1 font-display text-2xl font-semibold">{brl(x.revenue)}</p>
              <p className={cx('text-xs', period === t.value ? 'text-white/80' : 'text-bordo/55')}>
                {x.next ? `Próximo nível: ${brl(x.next)}` : 'Todos os níveis batidos! 🏆'}
              </p>
              <div className={cx('mt-2 h-2 overflow-hidden rounded-full', period === t.value ? 'bg-white/25' : 'bg-bordo/10')}>
                <div className={cx('h-full rounded-full', period === t.value ? 'bg-white' : 'bg-cereja')} style={{ width: `${Math.round(x.progress * 100)}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-center">
        <Segmented value={period} onChange={(v) => setPeriod(v as GoalPeriod)} options={TABS} />
      </div>

      {/* Escada de níveis */}
      <Card className="p-0">
        <ul className="divide-y divide-bordo/5">
          {LEVELS.map((lvl, i) => {
            const done = i < s.reached;
            const current = i === s.reached;
            const falta = Math.max(0, lvl - s.revenue);
            return (
              <li key={lvl} className={cx('flex items-center gap-4 px-4 py-3.5', current && 'bg-rosa-50/60')}>
                <span
                  className={cx(
                    'grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-sm font-bold',
                    done ? 'bg-emerald-500 text-white' : current ? 'bg-cereja text-white' : 'bg-bordo/5 text-bordo/40',
                  )}
                >
                  {done ? <CheckCircle2 className="h-5 w-5" /> : current ? <Trophy className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cx('font-semibold', done || current ? 'text-bordo' : 'text-bordo/45')}>
                    Nível {i + 1} · {brl(lvl)}
                  </p>
                  <p className={cx('text-sm', done ? 'text-emerald-700' : current ? 'text-bordo/70' : 'text-bordo/40')}>{CELEBRATIONS[period][i]}</p>
                  {current && (
                    <div className="mt-1.5">
                      <div className="h-2 overflow-hidden rounded-full bg-bordo/10">
                        <div className="h-full rounded-full bg-cereja" style={{ width: `${Math.round(s.progress * 100)}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-bordo/55">Faltam {brl(falta)}</p>
                    </div>
                  )}
                </div>
                {done && <span className="shrink-0 text-xs font-bold text-emerald-600">Batida!</span>}
              </li>
            );
          })}
        </ul>
      </Card>
      <p className="text-center text-xs text-bordo/45">Conta o faturamento dos pedidos pela data de entrega (sem os cancelados).</p>
    </div>
  );
}
