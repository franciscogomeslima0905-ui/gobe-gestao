import { useEffect, useState } from 'react';
import { CATEGORIAS } from '../data/produtos';
import { buscarCardapioSistema, chave } from '../utils/sistema';

/**
 * Junta o cardápio do site (fotos e descrições) com o do sistema (preços e o que está ativo).
 * - Preço sempre vem do sistema.
 * - Produto desativado no sistema some do site.
 * - Produto novo no sistema aparece sozinho (com um selo no lugar da foto).
 */
function juntar(sistema) {
  // Agrupa os produtos do sistema pelo nome (os sabores ficam juntos)
  const grupos = new Map();
  for (const p of sistema) {
    const k = chave(p.name);
    if (!grupos.has(k)) grupos.set(k, { nome: p.name, itens: [] });
    grupos.get(k).itens.push(p);
  }
  const usados = new Set();
  // Nomes dos cartões do site (um sabor com esse nome tem cartão próprio)
  const sabores = new Set(CATEGORIAS.flatMap((c) => c.produtos.flatMap((p) => [chave(p.nome), chave(p.id)])));

  const preco = (itens) => {
    const valores = itens.map((i) => i.price).filter((v) => v > 0);
    const menor = Math.min(...valores);
    return { preco: Number.isFinite(menor) ? menor : 0, aPartirDe: new Set(valores).size > 1 };
  };

  const categorias = CATEGORIAS.map((cat) => ({
    ...cat,
    produtos: cat.produtos
      .map((prod) => {
        const nomes = [chave(prod.nome), chave(prod.id)];
        // 1º: mesmo nome; 2º: um sabor com esse nome (ex.: Recheadíssimo · Nutella)
        let itens = [];
        for (const [k, g] of grupos)
          if (nomes.includes(k)) {
            usados.add(k);
            // ignora sabores que têm cartão próprio (ex.: Recheadíssimo · Nutella)
            const proprios = g.itens.filter((i) => !(i.flavor && sabores.has(chave(i.flavor))) || nomes.includes(chave(i.flavor)));
            itens = proprios.length ? proprios : g.itens;
          }
        if (!itens.length) {
          itens = sistema.filter((p) => p.flavor && (nomes.includes(chave(p.flavor)) || nomes.includes(chave(`${p.name}${p.flavor}`))));
        }
        if (!itens.length) return null; // desativado (ou não existe) no sistema
        return { ...prod, ...preco(itens) };
      })
      .filter(Boolean),
  }));


  const novos = [...grupos.entries()]
    .filter(([k, g]) => !usados.has(k) && !g.itens.every((i) => i.flavor && sabores.has(chave(i.flavor))))
    .map(([k, g]) => {
      const sab = g.itens.map((i) => i.flavor).filter(Boolean);
      return {
        id: k,
        nome: g.nome,
        imagem: null,
        descricao: 'Novidade da GOBÊ, feita com o mesmo carinho de sempre.',
        opcoes: sab.length ? `Sabores: ${sab.join(', ')}.` : undefined,
        destaque: 'Novidade',
        ...preco(g.itens),
      };
    });

  if (novos.length) {
    if (categorias.length) categorias[0] = { ...categorias[0], produtos: [...categorias[0].produtos, ...novos] };
    else categorias.push({ id: 'novidades', nome: 'Novidades', chamada: '', produtos: novos });
  }
  return categorias.filter((c) => c.produtos.length);
}

export function useCardapio() {
  const [categorias, setCategorias] = useState(CATEGORIAS);
  useEffect(() => {
    buscarCardapioSistema().then((d) => {
      if (!d || !d.produtos.length) return;
      const cats = juntar(d.produtos);
      // Combos (vêm do sistema, em Produtos e configurações › Combos)
      if (d.combos.length) {
        cats.unshift({
          id: 'combos',
          nome: 'Combos',
          chamada: 'Mais brownies, preço especial. Você escolhe os sabores dos recheadíssimos.',
          produtos: d.combos.map((c) => ({
            id: c.id,
            combo: true,
            nome: c.name,
            preco: c.price,
            precoNormal: c.normal > c.price ? c.normal : null,
            imagem: null,
            destaque: c.normal > c.price ? `Economize ${(c.normal - c.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : 'Combo',
            descricao: textoCombo(c),
          })),
        });
      }
      setCategorias(cats);
    });
  }, []);
  return categorias;
}

/** "2 tradicionais + 1 recheadíssimo" */
function textoCombo(c) {
  const partes = [];
  if (c.trad) partes.push(`${c.trad} ${c.trad > 1 ? 'brownies tradicionais' : 'brownie tradicional'}`);
  if (c.rech) partes.push(`${c.rech} ${c.rech > 1 ? 'recheadíssimos' : 'recheadíssimo'}`);
  return partes.join(' + ') + '.';
}
