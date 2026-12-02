import { SITE } from '../config/site';

/** Monta o link do WhatsApp com a mensagem já codificada. */
export function linkWhatsApp(mensagem = SITE.mensagemPadrao) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

/** Mensagem automática personalizada para cada produto. */
export function linkProduto(produto) {
  const mensagem =
    `Olá! Vim pelo site da GOBÊ e quero ${produto.combo ? 'o combo' : 'experimentar'}: *${produto.nome}* ` +
    `(${produto.aPartirDe ? "a partir de " : ""}${formatarPreco(produto.preco)}). Pode me passar as informações para o pedido?`;
  return linkWhatsApp(mensagem);
}

/** Link para a página de pedidos online (opcionalmente já com o produto escolhido). */
export function linkPedido(produtoId) {
  return produtoId ? `${SITE.pedidoOnline}?item=${encodeURIComponent(produtoId)}` : SITE.pedidoOnline;
}

/** Link para a página de pedidos já com o combo no carrinho. */
export function linkPedidoCombo(comboId) {
  return `${SITE.pedidoOnline}?combo=${encodeURIComponent(comboId)}`;
}

export function formatarPreco(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
