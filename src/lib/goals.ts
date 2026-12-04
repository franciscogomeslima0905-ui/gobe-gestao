import { endOfMonth, endOfWeek, endOfYear, format, startOfMonth, startOfWeek, startOfYear } from 'date-fns';
import type { OrderFull } from './types';

/** Níveis das metas (faturamento em R$) */
export const LEVELS = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];

export type GoalPeriod = 'semana' | 'mes' | 'ano';

export const PERIOD_LABEL: Record<GoalPeriod, string> = { semana: 'Meta da semana', mes: 'Meta do mês', ano: 'Meta do ano' };

/** Uma comemoração diferente para cada nível, de cada tipo de meta */
export const CELEBRATIONS: Record<GoalPeriod, string[]> = {
  semana: [
    'Noite de pizza e filme no sofá 🍕',
    'Sorvete na beira da praia ao pôr do sol 🍦',
    'Café da manhã especial preparado um pro outro ☕',
    'Rodízio de sushi ou hambúrguer, vocês escolhem 🍣',
    'Noite de jogos com petiscos e música 🎲',
    'Cinema com pipoca grande 🎬',
    'Piquenique no parque com as coisas favoritas 🧺',
    'Jantar à luz de velas em casa 🕯️',
    'Day off: um dia inteiro sem trabalhar, só vocês dois 💑',
    'Escolham juntos um presentinho um pro outro 🎁',
  ],
  mes: [
    'Jantar num restaurante que vocês nunca foram 🍽️',
    'Passeio de um dia em uma cidade vizinha 🚗',
    'Sessão de fotos de vocês dois na praia 📸',
    'Comprar algo novo para a cozinha da GOBÊ e comemorar com um brinde 🥂',
    'Dia de spa / massagem para os dois 💆',
    'Show, festa ou evento que vocês queriam ir 🎶',
    'Fim de semana em uma pousada na serra 🏔️',
    'Viagem de fim de semana para Gramado ou Florianópolis ✈️',
    'Presente especial um pro outro + jantar chique 💎',
    'Uma viagem dos sonhos planejada juntos 🌎',
  ],
  ano: [
    'Jantar especial + carta escrita um pro outro sobre o ano 💌',
    'Viagem de fim de semana para um lugar novo 🧳',
    'Comprar um equipamento novo que vai fazer a GOBÊ crescer 🚀',
    'Viagem de uma semana pelo Brasil 🏖️',
    'Investir numa cozinha melhor para a GOBÊ e fazer uma festa 🎉',
    'Viagem internacional para comemorar 🌍',
    'Abrir um ponto físico da GOBÊ (ou um quiosque) 🏪',
    'Realizar um sonho grande que vocês escolherem juntos ⭐',
    'Uma viagem inesquecível de 15 dias 🗺️',
    'Comemorar o primeiro milhão em grande estilo 🏆',
  ],
};

/** Mensagens de motivação (sorteadas sem repetir as últimas) */
export const MESSAGES = [
  'Vocês provaram que doce feito com amor vende! Continuem assim! 💕',
  'Mais uma meta batida! A GOBÊ está crescendo junto com vocês. 🚀',
  'Cada brownie entregue é um sorriso a mais no mundo. Parabéns! 🍫',
  'Vocês são a prova de que dupla boa faz negócio bom. Bora pra próxima! 👊',
  'Meta batida! Hoje é dia de comemorar, amanhã de sonhar mais alto. ✨',
  'Quem planta carinho colhe clientes fiéis. Que orgulho de vocês! 🌱',
  'Do forno para o topo! Mais um nível conquistado. 🏆',
  'Vocês não vendem só brownie, vendem felicidade. E está dando certo! 😍',
  'Pequenos passos todo dia viram grandes conquistas. Olha onde vocês chegaram! 👣',
  'A GOBÊ subiu de nível! Continuem acreditando no sonho de vocês. 💫',
  'Trabalho em equipe, resultado de campeões. Parabéns, time GOBÊ! 🥇',
  'Cada meta batida mostra que o próximo sonho é possível. Vamos juntos! ❤️',
  'O sucesso tem cheirinho de brownie saindo do forno. Parabéns! 🧁',
  'Vocês transformaram receita em negócio e negócio em conquista! 🎉',
  'Mais uma vitória da GB GOBÊ! Que venham muitas outras. 🌟',
  'A dedicação de vocês está aparecendo nos números. Orgulho define! 💪',
  'Meta cumprida! Agora respira, comemora e bora para a próxima. 🎈',
  'Quem faz com amor faz melhor. E os clientes estão sentindo isso! 💗',
  'Vocês estão construindo algo lindo, um brownie de cada vez. 🍫❤️',
  'Novo nível desbloqueado! A GOBÊ está só começando. 🔓',
  'Sonhar junto é bom, realizar junto é melhor ainda. Parabéns! 👫',
  'O esforço de cada madrugada na cozinha valeu a pena! 🌙',
  'Hoje vocês bateram a meta. Amanhã, vocês inspiram outras pessoas! ✨',
  'Mais doce que brownie, só a sensação de meta batida! 🥳',
  'Persistência + carinho = GOBÊ crescendo. Continuem! 📈',
  'Vocês merecem cada conquista. Aproveitem a comemoração! 🎊',
  'De pedido em pedido, vocês estão chegando longe. Parabéns! 🛵',
  'A melhor receita é essa: amor, trabalho e parceria. Deu certo! 👩‍🍳👨‍🍳',
  'Mais uma meta no bolso! Que venha o próximo nível. 💼',
  'O mundo precisa de mais doces como os de vocês. Sigam firmes! 🌍',
];

export interface GoalStatus {
  period: GoalPeriod;
  /** identifica o período atual (ex.: 2026-12 para o mês) */
  key: string;
  label: string;
  revenue: number;
  /** quantos níveis já foram batidos (0 = nenhum) */
  reached: number;
  /** próxima meta (null se bateu todas) */
  next: number | null;
  /** meta anterior (base da barra de progresso) */
  prev: number;
  progress: number;
}

function range(period: GoalPeriod, now: Date) {
  if (period === 'semana') {
    const a = startOfWeek(now, { weekStartsOn: 1 });
    return { from: a, to: endOfWeek(now, { weekStartsOn: 1 }), key: format(a, 'yyyy-MM-dd'), label: `Semana de ${format(a, 'dd/MM')}` };
  }
  if (period === 'mes') return { from: startOfMonth(now), to: endOfMonth(now), key: format(now, 'yyyy-MM'), label: '' };
  return { from: startOfYear(now), to: endOfYear(now), key: format(now, 'yyyy'), label: format(now, 'yyyy') };
}

/** Faturamento do período (pedidos não cancelados, pela data de entrega) e em que nível está */
export function goalStatus(period: GoalPeriod, orders: OrderFull[], now = new Date()): GoalStatus {
  const r = range(period, now);
  const from = format(r.from, 'yyyy-MM-dd');
  const to = format(r.to, 'yyyy-MM-dd');
  const revenue = orders.filter((o) => !o.cancelled && o.delivery_date >= from && o.delivery_date <= to).reduce((s, o) => s + Number(o.total || 0), 0);
  const reached = LEVELS.filter((l) => revenue >= l).length;
  const next = LEVELS[reached] ?? null;
  const prev = reached > 0 ? LEVELS[reached - 1] : 0;
  const progress = next ? Math.min(1, Math.max(0, (revenue - prev) / (next - prev))) : 1;
  return { period, key: r.key, label: r.label, revenue, reached, next, prev, progress };
}

/* ---------- controle do que já foi comemorado (em cada aparelho) ---------- */
const seenKey = (s: GoalStatus) => `gobe:meta:${s.period}:${s.key}`;

export function lastCelebrated(s: GoalStatus): number {
  try {
    return Number(localStorage.getItem(seenKey(s)) || 0);
  } catch {
    return s.reached; // sem armazenamento: não mostra de novo
  }
}

export function markCelebrated(s: GoalStatus) {
  try {
    localStorage.setItem(seenKey(s), String(s.reached));
  } catch {
    /* ignora */
  }
}

/** Sorteia uma mensagem diferente das últimas mostradas neste aparelho */
export function pickMessage(): string {
  let used: number[] = [];
  try {
    used = JSON.parse(localStorage.getItem('gobe:msgs-usadas') || '[]') as number[];
  } catch {
    used = [];
  }
  const free = MESSAGES.map((_, i) => i).filter((i) => !used.includes(i));
  const pool = free.length ? free : MESSAGES.map((_, i) => i);
  const idx = pool[Math.floor(Math.random() * pool.length)];
  try {
    const keep = Math.floor(MESSAGES.length * 0.7);
    localStorage.setItem('gobe:msgs-usadas', JSON.stringify([...used, idx].slice(-keep)));
  } catch {
    /* ignora */
  }
  return MESSAGES[idx];
}
