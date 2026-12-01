/** Calcula a taxa de entrega pela distância (função delivery-quote na Netlify) */
export interface DeliveryQuote {
  km: number;
  fee: number;
}

export type QuoteResult = { ok: true; quote: DeliveryQuote } | { ok: false; unavailable: boolean; error: string };

export async function quoteDelivery(address: string, zone?: string): Promise<QuoteResult> {
  try {
    const res = await fetch('/.netlify/functions/delivery-quote', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address, zone: zone || '' }),
    });
    const body = (await res.json().catch(() => ({}))) as Partial<DeliveryQuote> & { error?: string };
    if (res.status === 501 || res.status === 404 && !body.error) return { ok: false, unavailable: true, error: '' };
    if (!res.ok || typeof body.fee !== 'number' || typeof body.km !== 'number')
      return { ok: false, unavailable: false, error: body.error || 'Não foi possível calcular agora.' };
    return { ok: true, quote: { km: body.km, fee: body.fee } };
  } catch {
    return { ok: false, unavailable: false, error: 'Sem conexão. Tente de novo.' };
  }
}
