/** Links de navegação (Waze e Google Maps) a partir do endereço do pedido */

/** Deixa o endereço no formato que os apps de mapa entendem melhor:
 *  "Rua X, 123 · Centro (Imbé)" -> "Rua X, 123, Centro, Imbé, RS" */
export function fullAddress(address: string): string {
  let a = address.replace(/\s*·\s*/g, ', ').replace(/\s*\(([^)]+)\)/g, ', $1').trim();
  if (!/tramanda|imb[eé]/i.test(a)) a += ', Tramandaí';
  if (!/\bRS\b|rio grande do sul/i.test(a)) a += ', RS';
  return a;
}

/** Abre o Waze (app no celular) já buscando o endereço para iniciar a rota */
export function wazeLink(address: string): string {
  return `https://waze.com/ul?q=${encodeURIComponent(fullAddress(address))}&navigate=yes`;
}

export function mapsLink(address: string): string {
  return `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent(fullAddress(address))}`;
}
