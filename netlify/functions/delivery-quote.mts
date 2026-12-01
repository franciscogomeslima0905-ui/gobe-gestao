/**
 * GB GOBÊ · Cálculo da taxa de entrega pela distância
 *
 * Recebe o endereço do cliente, acha o ponto no mapa (OpenStreetMap, grátis),
 * mede a distância de carro a partir da GOBÊ (OSRM, grátis) e calcula a taxa.
 *
 * Variáveis de ambiente (Netlify > Project configuration > Environment variables):
 *   GOBE_ORIGEM        endereço de onde saem as entregas (ex.: "Rua X, 123, Zona Nova, Tramandaí")
 *                      ou as coordenadas "-29.98,-50.13". Fica só no servidor (não aparece no site).
 *   ENTREGA_POR_KM     opcional, padrão 0.80
 *   ENTREGA_MINIMA     opcional, padrão 0 (taxa mínima)
 */

declare const process: { env: Record<string, string | undefined> };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const UA = 'GBGobeConfeitaria/1.0 (pedidos do site; contato pelo WhatsApp da loja)';
// Região de Tramandaí e Imbé (para não achar uma rua com o mesmo nome em outra cidade)
const VIEWBOX = '-50.30,-29.85,-50.00,-30.10';

type Point = { lat: number; lon: number };
let originCache: { key: string; point: Point } | null = null;

async function geocode(q: string, bounded = true): Promise<Point | null> {
  const url =
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&accept-language=pt-BR` +
    (bounded ? `&viewbox=${VIEWBOX}&bounded=1` : '') +
    `&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) return null;
  const list = (await r.json()) as { lat: string; lon: string }[];
  return list[0] ? { lat: Number(list[0].lat), lon: Number(list[0].lon) } : null;
}

async function origin(): Promise<Point | null> {
  const raw = (process.env.GOBE_ORIGEM ?? '').trim();
  if (!raw) return null;
  if (originCache?.key === raw) return originCache.point;
  const m = raw.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  const point = m ? { lat: Number(m[1]), lon: Number(m[2]) } : await geocode(`${raw}, RS, Brasil`, false);
  if (point) originCache = { key: raw, point };
  return point;
}

const haversineKm = (a: Point, b: Point) => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};

async function drivingKm(a: Point, b: Point): Promise<number> {
  try {
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false`, {
      headers: { 'User-Agent': UA },
    });
    if (r.ok) {
      const d = (await r.json()) as { routes?: { distance: number }[] };
      if (d.routes?.[0]) return d.routes[0].distance / 1000;
    }
  } catch {
    /* sem rota: usa a distância em linha reta + 30% */
  }
  return haversineKm(a, b) * 1.3;
}

export default async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  let body: { address?: string; zone?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Envio inválido.' }, 400);
  }
  const address = String(body.address ?? '').trim().slice(0, 200);
  const zone = String(body.zone ?? '').trim().slice(0, 60);
  if (address.length < 4) return json({ error: 'Digite a rua e o número para calcular.' }, 400);

  const from = await origin();
  if (!from) return json({ error: 'not_configured' }, 501);

  // "Centro (Imbé)" -> bairro "Centro", cidade "Imbé"
  const zm = zone.match(/^(.*?)\s*\((.+)\)\s*$/);
  const bairro = zone && zone !== 'Outro bairro' ? (zm ? zm[1] : zone) : '';
  const cidade = zm ? zm[2] : /imb[eé]/i.test(address) ? 'Imbé' : 'Tramandaí';
  const semNumero = address.replace(/,?\s*\d+[a-zA-Z]?\b(?!.*\d)/, '').trim();

  // tenta do mais completo para o mais simples
  const tentativas = [
    [address, bairro, cidade, 'RS'],
    [address, cidade, 'RS'],
    [semNumero, bairro, cidade, 'RS'],
    [semNumero, cidade, 'RS'],
  ].map((p) => p.filter(Boolean).join(', '));

  let to: Point | null = null;
  for (const q of [...new Set(tentativas)]) {
    to = await geocode(q);
    if (to) break;
  }
  if (!to) return json({ error: 'Não encontramos esse endereço no mapa. Confira a rua ou escolha o bairro; a taxa a gente combina pelo WhatsApp.' }, 404);

  const km = Math.round((await drivingKm(from, to)) * 10) / 10;
  if (km > 40) return json({ error: 'Esse endereço fica fora da nossa área de entrega. Fale com a gente pelo WhatsApp.' }, 400);

  const porKm = Number(process.env.ENTREGA_POR_KM ?? '0.8') || 0.8;
  const minima = Number(process.env.ENTREGA_MINIMA ?? '0') || 0;
  const fee = Math.max(minima, Math.round(km * porKm * 100) / 100);
  return json({ km, fee, perKm: porKm });
};
