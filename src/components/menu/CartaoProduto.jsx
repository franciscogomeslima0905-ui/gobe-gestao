import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import IconeWhatsApp from '../ui/IconeWhatsApp';
import { formatarPreco, linkPedido, linkPedidoCombo, linkProduto } from '../../utils/whatsapp';

export default function CartaoProduto({ produto, grande = false }) {
  const [reais, centavos] = formatarPreco(produto.preco).replace('R$', '').trim().split(',');

  return (
    <article className="group flex h-full flex-col bg-creme-50">
      {/* Foto em círculo, no estilo do cardápio impresso — arquivo em /public/images */}
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-creme-200">
        <div className="relative aspect-square w-[62%]">
          <span aria-hidden="true" className="absolute inset-0 translate-x-[5%] translate-y-[6%] rounded-full bg-rosa-300" />
          <div className="relative h-full w-full overflow-hidden rounded-full">
            {produto.imagem ? (
              <img
                src={produto.imagem}
                alt={`${produto.nome} — GOBÊ Confeitaria`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-[1200ms] ease-suave group-hover:scale-[1.08]"
              />
            ) : (
              // Produto novo, ainda sem foto: selo com o monograma da marca
              <div className="flex h-full w-full flex-col items-center justify-center bg-cacau-900 text-creme-100">
                <span className="font-display text-[3.2rem] font-light italic leading-none text-rosa-300">{produto.combo ? '🎁' : 'GB'}</span>
                <span className="mt-2 text-[10px] font-bold uppercase tracking-[0.3em] text-creme-200/70">{produto.combo ? 'Combo' : 'GOBÊ'}</span>
              </div>
            )}
          </div>
        </div>
        {produto.destaque && (
          <span className="absolute left-4 top-4 bg-cereja-500 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-creme-50">
            {produto.destaque}
          </span>
        )}
      </div>

      <div className={`flex flex-1 flex-col ${grande ? 'p-5 sm:p-8' : 'p-5 sm:p-6'}`}>
        <div className="flex items-start justify-between gap-4 border-b border-cacau-900/10 pb-4">
          <h4
            className={`font-display font-normal leading-tight tracking-[-0.01em] text-cacau-900 ${
              grande ? 'text-[1.75rem] sm:text-[2rem]' : 'text-[1.45rem]'
            }`}
          >
            {produto.nome}
          </h4>

          {/* Preço em destaque */}
          <p className="shrink-0 whitespace-nowrap text-right text-cereja-500" aria-label={`Preço: ${produto.aPartirDe ? 'a partir de ' : ''}${formatarPreco(produto.preco)}`}>
            {produto.aPartirDe && <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-cacau-500">a partir de</span>}
            {produto.precoNormal && (
              <s className="block text-[12px] font-semibold text-cacau-500/80">{formatarPreco(produto.precoNormal)}</s>
            )}
            <span className="mr-0.5 align-top text-[12px] font-bold">R$</span>
            <span className={`font-display font-semibold leading-none ${grande ? 'text-[2.1rem]' : 'text-[1.8rem]'}`}>
              {reais}
            </span>
            <span className="align-top text-[13px] font-bold">,{centavos}</span>
          </p>
        </div>

        <div className="mt-4 flex-1">
          <p className="text-[14.5px] leading-relaxed text-cacau-700">{produto.descricao}</p>
          {produto.opcoes && (
            <p className="mt-2 text-[13.5px] font-semibold leading-snug text-cereja-600">{produto.opcoes}</p>
          )}
        </div>

        <a
          href={produto.combo ? linkPedidoCombo(produto.id) : linkPedido(produto.id)}
          className={`btn-primario mt-6 w-full justify-between whitespace-nowrap ${grande ? '!px-5 !tracking-[0.1em] sm:!px-7 sm:!tracking-[0.14em]' : '!px-5 !tracking-[0.1em] xl:justify-center'}`}
          aria-label={`Pedir ${produto.nome} pelo site`}
        >
          <span className="flex items-center gap-2.5">
            <ShoppingBag size={18} strokeWidth={2} />
            Pedir agora
          </span>
          <ArrowUpRight size={18} strokeWidth={1.75} className={`seta ${grande ? '' : 'xl:hidden'}`} />
        </a>
        <a
          href={linkProduto(produto)}
          data-produto={produto.nome}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center justify-center gap-2 text-[12.5px] font-semibold text-cacau-600 transition-colors hover:text-[#1F9D55]"
        >
          <IconeWhatsApp className="h-4 w-4" />
          ou peça pelo WhatsApp
        </a>
      </div>
    </article>
  );
}
