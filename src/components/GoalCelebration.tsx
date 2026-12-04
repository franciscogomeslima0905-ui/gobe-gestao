import { PartyPopper } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';
import { brl } from '../lib/format';
import { CELEBRATIONS, LEVELS, PERIOD_LABEL, type GoalPeriod, goalStatus, lastCelebrated, markCelebrated, pickMessage } from '../lib/goals';

interface Shown {
  title: string;
  message: string;
  celebration: string;
}

/**
 * Quando uma meta nova é batida, mostra uma mensagem de motivação assim que
 * vocês entram no sistema. Some sozinha depois de 4 segundos.
 */
export default function GoalCelebration() {
  const { orders, loading } = useData();
  const [shown, setShown] = useState<Shown | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (loading || checked) return;
    setChecked(true);
    // a maior conquista nova (ano > mês > semana)
    for (const period of ['ano', 'mes', 'semana'] as GoalPeriod[]) {
      const s = goalStatus(period, orders);
      const before = lastCelebrated(s);
      if (s.reached > before) {
        // marca todos os períodos já vistos, para não repetir
        (['ano', 'mes', 'semana'] as GoalPeriod[]).forEach((p) => {
          const x = goalStatus(p, orders);
          if (x.reached > lastCelebrated(x)) markCelebrated(x);
        });
        setShown({
          title: `${PERIOD_LABEL[period]}: ${brl(LEVELS[s.reached - 1])} batida! 🎉`,
          message: pickMessage(),
          celebration: CELEBRATIONS[period][s.reached - 1] ?? CELEBRATIONS[period][CELEBRATIONS[period].length - 1],
        });
        return;
      }
    }
  }, [loading, checked, orders]);

  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), 4000);
    return () => clearTimeout(t);
  }, [shown]);

  if (!shown) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-bordo/40 p-6 backdrop-blur-sm animate-fade-in" onClick={() => setShown(null)}>
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl animate-scale-in">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-cereja text-white">
          <PartyPopper className="h-8 w-8" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-cereja">{shown.title}</p>
        <p className="mt-2 font-display text-2xl font-semibold leading-snug text-bordo">{shown.message}</p>
        <div className="mt-4 rounded-2xl bg-rosa-50 px-4 py-3 text-sm text-bordo">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-bordo/50">Comemoração de vocês</span>
          {shown.celebration}
        </div>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-bordo/10">
          <div className="h-full origin-left animate-[shrink_4s_linear_forwards] bg-cereja" />
        </div>
      </div>
    </div>
  );
}
