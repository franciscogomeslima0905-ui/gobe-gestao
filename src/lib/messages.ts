import { checkPhone } from './phone';
import { productLabel } from './calc';
import { brl, capFirst, fmtLong, parseDay } from './format';
import { pixConfigured, pixPayload } from './pix';
import type { AppSettings, OrderFull } from './types';

const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;
const itemsText = (o: OrderFull) => o.items.map((i) => `• ${i.quantity}× ${productLabel(i.product_name, i.flavor)}`).join('\n');
const when = (o: OrderFull) => `${capFirst(fmtLong(parseDay(o.delivery_date)))}${o.delivery_time ? ` às ${o.delivery_time.slice(0, 5)}` : ''}`;

export type MessageKind = 'confirmado' | 'pronto' | 'saiu' | 'pagamento' | 'grupo';

export function buildMessage(kind: MessageKind, o: OrderFull, s: AppSettings) {
  const nome = first(o.customer_name);
  const retirada = o.fulfillment === 'retirada';
  switch (kind) {
    case 'grupo':
      return [
        `Oi, ${nome}! 💕 Que tal entrar no grupo da GB GOBÊ no WhatsApp?`,
        '',
        'Lá a gente avisa primeiro das novidades, dos combos e das promoções 🍫✨',
        '',
        `👉 É só tocar para entrar: ${WHATSAPP_GROUP}`,
      ].join('\n');
    case 'confirmado':
      return [
        `Olá, ${nome}! 💕 Seu pedido na GB GOBÊ está confirmado:`,
        '',
        itemsText(o),
        '',
        `*Total: ${brl(o.total)}*`,
        `${retirada ? 'Retirada' : 'Entrega'}: ${when(o)}`,
        o.balance > 0.004 && o.netPaid > 0 ? `Já recebido: ${brl(o.netPaid)} · falta ${brl(o.balance)}` : '',
        '',
        'Obrigado pela preferência! 🍫',
      ]
        .filter((l, i, a) => l !== '' || a[i - 1] !== '')
        .join('\n');
    case 'pronto':
      return retirada
        ? `Olá, ${nome}! Seu pedido da GB GOBÊ está prontinho e já pode ser retirado 🍫💕`
        : `Olá, ${nome}! Seu pedido da GB GOBÊ está prontinho e logo sai para entrega 🍫💕`;
    case 'saiu':
      return `Olá, ${nome}! Seu pedido da GB GOBÊ saiu para entrega e já já chega aí 🚗💕`;
    case 'pagamento': {
      const lines = [`Olá, ${nome}! Tudo bem? Passando para lembrar do valor de *${brl(o.balance)}* do seu pedido na GB GOBÊ.`];
      if (pixConfigured(s)) lines.push('', 'Pix copia e cola:', pixPayload(s, o.balance));
      lines.push('', 'Obrigado! 💕');
      return lines.join('\n');
    }
  }
}

/** Mensagem pedindo feedback depois da entrega ({nome} = primeiro nome do cliente) */
export const FEEDBACK_MESSAGE =
  'Oi, {nome}! 💕 Aqui é da GB GOBÊ. Seu pedido já chegou aí? Conta pra gente: o que você achou dos brownies? Seu feedback é muito importante pra nós! 🍫✨';

/** Link do WhatsApp com o pedido de feedback (null se o telefone não for válido) */
export function feedbackLink(customerName: string, phone: string | null | undefined): string | null {
  const ph = checkPhoneDigits(phone ?? '');
  if (!ph) return null;
  const first = (customerName || '').trim().split(/\s+/)[0] || '';
  return `https://wa.me/55${ph}?text=${encodeURIComponent(FEEDBACK_MESSAGE.split('{nome}').join(first))}`;
}

function checkPhoneDigits(raw: string) {
  const ph = checkPhone(raw);
  return ph.ok ? ph.digits : null;
}

/* ---------------- Novidades para o grupo do WhatsApp ---------------- */
/** Grupo de clientes da GOBÊ no WhatsApp */
export const WHATSAPP_GROUP = 'https://chat.whatsapp.com/G8nwCp2SlG03Bc7DqZdCkn';
const ORDER_PAGE = 'https://gobesistema.netlify.app/pedir';

const itemKey = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Texto do aviso de novidade (produto ou combo) */
export function novidadeText(item: { name: string; flavor?: string | null; price: number; detail?: string; combo?: string }) {
  const nome = item.flavor ? `${item.name} ${item.flavor}` : item.name;
  const link = item.combo ? `${ORDER_PAGE}?combo=${encodeURIComponent(item.combo)}` : `${ORDER_PAGE}?item=${itemKey(`${item.name}${item.flavor ?? ''}`)}`;
  return [
    '🍫✨ *NOVIDADE NA GB GOBÊ!* ✨🍫',
    '',
    `Chegou: *${nome}*${item.detail ? ` (${item.detail})` : ''} por *${brl(item.price)}*! 😍`,
    '',
    `👉 Peça pelo site: ${link}`,
    'Ou é só responder aqui que a gente anota seu pedido 💕',
  ].join('\n');
}

/** Abre o WhatsApp para escolher o grupo e enviar o aviso */
export function novidadeLink(item: Parameters<typeof novidadeText>[0]) {
  return `https://wa.me/?text=${encodeURIComponent(novidadeText(item))}`;
}

/** Por que o pedido teve desconto (lido das anotações que o site grava) */
export function discountReason(notes: string | null | undefined): string | null {
  const n = notes ?? '';
  const parts: string[] = [];
  if (n.includes('Primeira compra')) parts.push('1ª compra pelo site (5%)');
  const combo = n.match(/🎁 Combo: ([^\n]+)/);
  if (combo) parts.push(`Combo: ${combo[1]}`);
  return parts.length ? parts.join(' · ') : null;
}
