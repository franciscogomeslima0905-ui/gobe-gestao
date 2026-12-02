// =============================================================
//  LIGAÇÃO COM O SISTEMA DA GOBÊ
//  O site lê do sistema (gobegestao) os produtos ativos, os preços
//  e os próximos dias de entrega. Assim você muda tudo num lugar só:
//  no sistema, em Produtos e configurações.
//  Se o sistema não responder, o site usa o cardápio de data/produtos.js.
// =============================================================

const SUPABASE_URL = 'https://vdsdamcucnpzrknfsaxn.supabase.co';
// Chave pública (pode ficar no site, só permite ver o cardápio e enviar pedidos)
const SUPABASE_KEY = 'sb_publishable_V5ThmjExYvuNF9JiW1iidA_3_lNuVsf';

let promessa = null;

/** Busca o cardápio do sistema uma única vez por visita. */
export function buscarCardapioSistema() {
  if (!promessa) {
    promessa = fetch(`${SUPABASE_URL}/rest/v1/rpc/get_site_menu`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
      body: '{}',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) =>
        d && Array.isArray(d.products)
          ? {
              produtos: d.products.map((p) => ({ ...p, price: Number(p.price) })),
              dias: Array.isArray(d.days) ? d.days : [],
              combos: Array.isArray(d.combos)
                ? d.combos.map((c) => ({ ...c, price: Number(c.price), normal: Number(c.normal), trad: Number(c.trad) || 0, rech: Number(c.rech) || 0 }))
                : [],
            }
          : null,
      )
      .catch(() => null);
  }
  return promessa;
}

/** Deixa o texto só com letras e números, sem acento (para comparar nomes). */
export const chave = (t = '') =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
