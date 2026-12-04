/**
 * Biblioteca da aba Estudos.
 * Livros de domínio público (autores falecidos há mais de 70 anos) e materiais
 * gratuitos oficiais. Os links do Project Gutenberg são buscas, para sempre funcionar.
 */
export interface LibItem {
  title: string;
  author?: string;
  note: string;
  url: string;
  lang?: 'EN' | 'PT';
}

export interface LibSection {
  id: string;
  title: string;
  emoji: string;
  items: LibItem[];
}

const gut = (q: string) => `https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(q)}`;

export const LIBRARY: LibSection[] = [
  {
    id: 'financas',
    title: 'Educação financeira',
    emoji: '💰',
    items: [
      { title: 'Caderno de Educação Financeira – Gestão de Finanças Pessoais', author: 'Banco Central do Brasil', note: 'Grátis e em português: orçamento, poupança, crédito e investimentos.', url: 'https://www.bcb.gov.br/pre/pef/port/caderno_cidadania_financeira.pdf', lang: 'PT' },
      { title: 'Curso Gestão de Finanças Pessoais (online e gratuito)', author: 'Governo Federal / BCB', note: 'Curso com certificado na Escola Virtual de Governo.', url: 'https://www.gov.br/pt-br/servicos/aprender-a-administrar-suas-financas-pessoais', lang: 'PT' },
      { title: 'The Way to Wealth (O Caminho da Riqueza)', author: 'Benjamin Franklin', note: 'Clássico curtinho sobre economizar e trabalhar com constância.', url: gut('The Way to Wealth Franklin'), lang: 'EN' },
      { title: 'The Art of Money Getting', author: 'P. T. Barnum', note: 'Conselhos práticos de um grande vendedor sobre dinheiro e negócios.', url: gut('The Art of Money Getting'), lang: 'EN' },
      { title: 'The Science of Getting Rich', author: 'Wallace D. Wattles', note: 'Mentalidade de prosperidade e ação (1910).', url: gut('The Science of Getting Rich'), lang: 'EN' },
      { title: 'A Riqueza das Nações', author: 'Adam Smith', note: 'A base da economia: preço, trabalho e mercado.', url: gut('Wealth of Nations Adam Smith'), lang: 'EN' },
    ],
  },
  {
    id: 'psicologia',
    title: 'Psicologia e mentalidade',
    emoji: '🧠',
    items: [
      { title: 'As a Man Thinketh (O Homem é Aquilo que Pensa)', author: 'James Allen', note: 'Livrinho clássico sobre pensamentos, hábitos e resultados.', url: gut('As a Man Thinketh'), lang: 'EN' },
      { title: 'Talks to Teachers on Psychology', author: 'William James', note: 'Hábitos, atenção e memória, explicados de forma simples.', url: gut('Talks to Teachers on Psychology'), lang: 'EN' },
      { title: 'The Principles of Psychology', author: 'William James', note: 'Obra clássica da psicologia (para aprofundar).', url: gut('Principles of Psychology William James'), lang: 'EN' },
      { title: 'Meditações', author: 'Marco Aurélio', note: 'Estoicismo: calma, foco no que depende de você.', url: gut('Meditations Marcus Aurelius'), lang: 'EN' },
      { title: 'Self-Help (Ajuda-te a Ti Mesmo)', author: 'Samuel Smiles', note: 'Histórias de pessoas que cresceram com esforço e persistência.', url: gut('Self-Help Samuel Smiles'), lang: 'EN' },
      { title: 'Acres of Diamonds', author: 'Russell Conwell', note: 'As oportunidades costumam estar perto de você.', url: gut('Acres of Diamonds'), lang: 'EN' },
    ],
  },
  {
    id: 'tecnologia',
    title: 'Tecnologia e programação',
    emoji: '💻',
    items: [
      { title: 'Curso em Vídeo', author: 'Gustavo Guanabara', note: 'Cursos gratuitos em português: lógica, HTML, CSS, JavaScript, Python.', url: 'https://www.cursoemvideo.com/', lang: 'PT' },
      { title: 'freeCodeCamp em português', note: 'Aprenda a programar de graça, com certificados.', url: 'https://www.freecodecamp.org/portuguese/', lang: 'PT' },
      { title: 'MDN Web Docs', author: 'Mozilla', note: 'A referência mais completa de HTML, CSS e JavaScript.', url: 'https://developer.mozilla.org/pt-BR/', lang: 'PT' },
      { title: 'Eloquent JavaScript', author: 'Marijn Haverbeke', note: 'Livro gratuito e completo de JavaScript (licença livre).', url: 'https://eloquentjavascript.net/', lang: 'EN' },
    ],
  },
  {
    id: 'noticias',
    title: 'Inflação e notícias',
    emoji: '📰',
    items: [
      { title: 'O que é inflação (IPCA)', author: 'IBGE', note: 'Explica a inflação oficial do Brasil e mostra o último resultado.', url: 'https://www.ibge.gov.br/explica/inflacao.php', lang: 'PT' },
      { title: 'Boletim Focus', author: 'Banco Central', note: 'O que o mercado espera da inflação, juros e dólar (toda segunda).', url: 'https://www.bcb.gov.br/publicacoes/focus', lang: 'PT' },
      { title: 'Notícias de economia', author: 'g1', note: 'Notícias do dia sobre preços, juros e economia.', url: 'https://g1.globo.com/economia/', lang: 'PT' },
    ],
  },
  {
    id: 'investimentos',
    title: 'Investimentos',
    emoji: '📈',
    items: [
      { title: 'Tesouro Direto', author: 'Tesouro Nacional', note: 'Títulos públicos com taxas atualizadas e simulador oficial.', url: 'https://www.tesourodireto.com.br/', lang: 'PT' },
      { title: 'Portal do Investidor', author: 'CVM', note: 'Guias oficiais e gratuitos para começar a investir com segurança.', url: 'https://www.gov.br/investidor/pt-br', lang: 'PT' },
      { title: 'Calculadora do Cidadão', author: 'Banco Central', note: 'Simule juros, aplicações e correção pela inflação.', url: 'https://www3.bcb.gov.br/CALCIDADAO/', lang: 'PT' },
    ],
  },
];
