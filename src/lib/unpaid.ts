import type { OrderFull } from './types';
import { brl, fmtDate } from './format';

/** Número do Francisco, que recebe a lista "Falta pagar" */
export const OWNER_WHATSAPP = '5551994423535';

/** Pedidos não cancelados que ainda têm valor a receber */
export function unpaidOrders(orders: OrderFull[]): OrderFull[] {
  return orders
    .filter((o) => !o.cancelled && o.balance > 0.009)
    .sort((a, b) => a.delivery_date.localeCompare(b.delivery_date) || a.customer_name.localeCompare(b.customer_name));
}

/** Monta a mensagem "Falta pagar" com o nome de quem deve */
export function unpaidMessage(orders: OrderFull[]): string {
  const list = unpaidOrders(orders);
  if (!list.length) return '*Falta pagar*\n\nNinguém! Está tudo pago ✅';
  const lines = list.map((o) => {
    const parcial = o.netPaid > 0.009 ? ' (já pagou uma parte)' : '';
    return `• ${o.customer_name.trim()} – ${brl(o.balance)}${parcial} · ${fmtDate(o.delivery_date)}`;
  });
  const total = list.reduce((s, o) => s + o.balance, 0);
  return `*Falta pagar*\n\n${lines.join('\n')}\n\n*Total: ${brl(total)}* (${list.length} ${list.length === 1 ? 'pedido' : 'pedidos'})`;
}

export function unpaidLink(orders: OrderFull[]): string {
  return `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(unpaidMessage(orders))}`;
}
