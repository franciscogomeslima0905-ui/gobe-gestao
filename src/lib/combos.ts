import type { Combo, Product } from './types';

/** Tira acento e tudo que não for letra/número (igual à função gobe_combo_tipo do banco) */
const key = (t: string) =>
  (t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

export type ComboKind = 'trad' | 'rech';

/** O produto conta como "tradicional" ou "recheadíssimo" nos combos? */
export function comboKind(name: string): ComboKind | null {
  const k = key(name);
  if (['brownie', 'brownietradicional', 'tradicional', 'browniesimples'].includes(k)) return 'trad';
  if (k.startsWith('recheadissimo') || k.startsWith('brownierecheadissimo')) return 'rech';
  return null;
}

/** Produtos ativos de cada tipo, do mais barato para o mais caro */
export function comboOptions(products: Product[], kind: ComboKind) {
  return products
    .filter((p) => p.active && comboKind(p.name) === kind)
    .sort((a, b) => a.price - b.price || a.sort_order - b.sort_order || (a.flavor ?? '').localeCompare(b.flavor ?? ''));
}

/** Preço normal do combo (soma dos brownies avulsos, pelo sabor mais barato) */
export function comboNormal(combo: Pick<Combo, 'trad' | 'rech'>, products: Product[]) {
  const trad = comboOptions(products, 'trad')[0]?.price ?? 0;
  const rech = comboOptions(products, 'rech')[0]?.price ?? 0;
  return Math.round((combo.trad * trad + combo.rech * rech) * 100) / 100;
}

/** "2 tradicionais + 1 recheadíssimo" */
export function comboDescription(combo: Pick<Combo, 'trad' | 'rech'>) {
  const parts: string[] = [];
  if (combo.trad) parts.push(`${combo.trad} ${combo.trad > 1 ? 'tradicionais' : 'tradicional'}`);
  if (combo.rech) parts.push(`${combo.rech} ${combo.rech > 1 ? 'recheadíssimos' : 'recheadíssimo'}`);
  return parts.join(' + ');
}

export const slugify = (t: string) =>
  (t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `combo-${Date.now()}`;
