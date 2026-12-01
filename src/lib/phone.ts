/**
 * Conferência de telefone (celular com WhatsApp) do Brasil.
 * Não existe um jeito gratuito e oficial de perguntar ao WhatsApp se um número
 * tem conta; então conferimos tudo o que dá: DDD real, celular com 9 na frente,
 * quantidade de dígitos e números "de mentira" (11111-1111, 12345-6789…).
 */

const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69,
  71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

export interface PhoneCheck {
  ok: boolean;
  /** só os 11 dígitos (DDD + número) quando ok */
  digits: string;
  /** (51) 99999-9999 */
  pretty: string;
  /** mensagem para mostrar quando não estiver ok (vazia se ainda está digitando) */
  error: string;
}

export function checkPhone(raw: string): PhoneCheck {
  let d = (raw || '').replace(/\D/g, '');
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2); // tirou o +55
  if (d.startsWith('0')) d = d.replace(/^0+/, ''); // 051…
  const pretty = d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : raw;
  const bad = (error: string): PhoneCheck => ({ ok: false, digits: d, pretty, error });

  if (!d) return bad('');
  if (d.length < 10) return bad(d.length < 8 ? '' : 'Número incompleto: coloque o DDD + o número.');
  const ddd = Number(d.slice(0, 2));
  if (!DDDS.has(ddd)) return bad(`O DDD ${d.slice(0, 2)} não existe. Confira o número.`);
  const num = d.slice(2);
  if (d.length === 10) {
    return bad(/^[6-9]/.test(num) ? 'Faltou o 9 na frente? Celular tem 9 dígitos depois do DDD.' : 'Esse parece um telefone fixo. Informe um celular com WhatsApp.');
  }
  if (d.length > 11) return bad('Número com dígitos a mais. Confira.');
  if (num[0] !== '9') return bad('Celular começa com 9 depois do DDD. Confira o número.');
  if (/^(\d)\1+$/.test(num.slice(1)) || /^9?(12345678|87654321|23456789)$/.test(num)) return bad('Esse número não parece real. Confira.');
  return { ok: true, digits: d, pretty, error: '' };
}

/** Link para abrir a conversa: se o número não tiver WhatsApp, o próprio app avisa. */
export const whatsappTestLink = (digits: string) => `https://wa.me/55${digits}`;
