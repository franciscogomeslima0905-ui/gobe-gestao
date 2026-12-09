/**
 * Livros famosos (com direitos autorais) — aqui ficam só resumos e lições
 * escritos com nossas palavras, mais um link para encontrar o livro de forma legal.
 */
export interface FamousBook {
  id: string;
  title: string;
  author: string;
  emoji: string;
  tema: 'Dinheiro' | 'Hábitos e mente' | 'Negócios e pessoas';
  resumo: string;
  licoes: string[];
  gobe: string;
}

export const buyLink = (b: FamousBook) =>
  `https://www.amazon.com.br/s?k=${encodeURIComponent(`${b.title} ${b.author} livro`)}`;

export const FAMOUS_BOOKS: FamousBook[] = [
  {
    id: 'pai-rico',
    title: 'Pai Rico, Pai Pobre',
    author: 'Robert Kiyosaki',
    emoji: '💵',
    tema: 'Dinheiro',
    resumo:
      'O autor compara os conselhos de dois "pais": um com estudo e salário alto que vivia apertado, e outro, empresário, que fez o dinheiro trabalhar para ele. A ideia central é entender a diferença entre o que coloca dinheiro no seu bolso e o que tira.',
    licoes: [
      'Ativo é o que coloca dinheiro no seu bolso; passivo é o que tira.',
      'Pessoas ricas compram ativos primeiro e só depois os luxos.',
      'Educação financeira não se aprende na escola: é preciso buscar.',
      'Ganhar mais não resolve se os gastos sobem junto.',
      'Medo e ganância atrapalham as decisões com dinheiro.',
    ],
    gobe: 'Separe o dinheiro da GOBÊ do pessoal e reinvista parte do lucro em coisas que aumentam a produção (forma, batedeira, embalagens), antes de gastar com luxo.',
  },
  {
    id: 'mente-milionaria',
    title: 'Os Segredos da Mente Milionária',
    author: 'T. Harv Eker',
    emoji: '🧠',
    tema: 'Dinheiro',
    resumo:
      'O livro defende que cada pessoa tem um "modelo de dinheiro" na cabeça, formado pelo que ouviu e viveu na infância, e que esse modelo define os resultados financeiros. Para mudar os resultados, é preciso mudar crenças e atitudes.',
    licoes: [
      'Suas crenças sobre dinheiro influenciam o que você faz com ele.',
      'Pense grande e foque em oportunidades, não só em problemas.',
      'Admire quem tem sucesso em vez de sentir inveja.',
      'Cuide bem do dinheiro que você já tem, mesmo que seja pouco.',
      'Separe o dinheiro em "potes" com destinos diferentes.',
    ],
    gobe: 'Use o método dos potes: de cada venda, uma parte vai para custos, outra para reinvestir, outra para reserva e outra para vocês.',
  },
  {
    id: 'babilonia',
    title: 'O Homem Mais Rico da Babilônia',
    author: 'George S. Clason',
    emoji: '🏺',
    tema: 'Dinheiro',
    resumo:
      'Com histórias curtas passadas na antiga Babilônia, o livro ensina regras simples de dinheiro: guardar uma parte do que ganha, controlar gastos, fazer o dinheiro render e proteger o que foi guardado.',
    licoes: [
      'Guarde pelo menos 10% de tudo o que você ganha.',
      'Controle os gastos para não gastar mais do que entra.',
      'Faça o dinheiro guardado render e trabalhar por você.',
      'Proteja seu dinheiro de investimentos arriscados demais.',
      'Aumente sua capacidade de ganhar aprendendo sempre.',
    ],
    gobe: 'Separe 10% de cada semana de vendas para uma reserva da GOBÊ, que cobre semanas fracas ou um equipamento que quebrar.',
  },
  {
    id: 'psicologia-financeira',
    title: 'A Psicologia Financeira',
    author: 'Morgan Housel',
    emoji: '🧘',
    tema: 'Dinheiro',
    resumo:
      'Em capítulos curtos, o autor mostra que lidar bem com dinheiro depende mais de comportamento do que de inteligência. Paciência, humildade e saber quando já é "suficiente" valem mais que fórmulas complicadas.',
    licoes: [
      'Comportamento importa mais que conhecimento técnico.',
      'Juros compostos precisam de tempo: paciência é o segredo.',
      'Ficar rico é diferente de continuar rico.',
      'Ter uma reserva dá liberdade e tranquilidade.',
      'Saber o que é "suficiente" evita riscos desnecessários.',
    ],
    gobe: 'Não precisa crescer tudo de uma vez: crescer um pouco toda semana, sem dívidas, vale mais que apostas arriscadas.',
  },
  {
    id: 'me-poupe',
    title: 'Me Poupe!',
    author: 'Nathalia Arcuri',
    emoji: '🐷',
    tema: 'Dinheiro',
    resumo:
      'Livro brasileiro, direto e bem-humorado, que ensina a organizar as contas, sair das dívidas, criar uma reserva e começar a investir, mesmo ganhando pouco.',
    licoes: [
      'Anote tudo o que entra e sai para saber para onde vai o dinheiro.',
      'Defina sonhos com valor e prazo para ter motivação.',
      'Monte uma reserva de emergência antes de investir.',
      'Fuja de juros altos do cartão e do cheque especial.',
      'Investir é para todos, começando com pouco.',
    ],
    gobe: 'Coloquem um sonho com valor e data na aba Metas (por exemplo, uma viagem juntos) e acompanhem semana a semana.',
  },
  {
    id: 'mil-ao-milhao',
    title: 'Do Mil ao Milhão',
    author: 'Thiago Nigro',
    emoji: '📈',
    tema: 'Dinheiro',
    resumo:
      'O autor resume seu caminho para enriquecer em três pilares: gastar bem, investir melhor e ganhar mais. Explica de forma simples os investimentos mais comuns no Brasil.',
    licoes: [
      'Gaste bem: corte desperdícios, não a qualidade de vida.',
      'Invista melhor: entenda onde coloca o dinheiro.',
      'Ganhe mais: aumentar a renda acelera tudo.',
      'Diversifique para não depender de uma só aplicação.',
      'Comece cedo para os juros compostos trabalharem.',
    ],
    gobe: 'Os três pilares na confeitaria: reduzir desperdício de ingredientes, guardar a reserva num lugar que rende e vender mais com combos e encomendas.',
  },
  {
    id: 'habitos-atomicos',
    title: 'Hábitos Atômicos',
    author: 'James Clear',
    emoji: '⚛️',
    tema: 'Hábitos e mente',
    resumo:
      'Pequenas melhorias de 1% ao dia viram grandes resultados com o tempo. O livro ensina a criar bons hábitos deixando-os óbvios, atraentes, fáceis e satisfatórios, e a fazer o contrário com os maus hábitos.',
    licoes: [
      'Melhorar 1% por dia gera resultados enormes no longo prazo.',
      'Foque em quem você quer ser, não só no resultado.',
      'Deixe o bom hábito óbvio e fácil de começar.',
      'Ligue um hábito novo a um que você já tem.',
      'Ambiente organizado facilita os bons hábitos.',
    ],
    gobe: 'Criem uma rotina fixa: toda segunda conferir pedidos e estoque no sistema, e deixar a bancada pronta na noite anterior à produção.',
  },
  {
    id: 'poder-do-habito',
    title: 'O Poder do Hábito',
    author: 'Charles Duhigg',
    emoji: '🔁',
    tema: 'Hábitos e mente',
    resumo:
      'O livro explica que todo hábito segue um ciclo: uma deixa (gatilho), uma rotina e uma recompensa. Entendendo esse ciclo, dá para mudar hábitos de pessoas e até de empresas.',
    licoes: [
      'Todo hábito tem gatilho, rotina e recompensa.',
      'Para mudar um hábito, troque a rotina e mantenha o gatilho.',
      'Alguns "hábitos-chave" puxam vários outros.',
      'Acreditar que a mudança é possível ajuda a mudar.',
      'Empresas também têm hábitos que definem seus resultados.',
    ],
    gobe: 'Transformem o pós-entrega em hábito: entregou (gatilho) → mandar a mensagem de feedback (rotina) → ler o elogio do cliente (recompensa).',
  },
  {
    id: 'mindset',
    title: 'Mindset',
    author: 'Carol S. Dweck',
    emoji: '🌱',
    tema: 'Hábitos e mente',
    resumo:
      'A psicóloga mostra dois jeitos de pensar: o fixo, que acha que talento já vem pronto, e o de crescimento, que acredita que dá para melhorar com esforço e prática. Quem pensa em crescimento aprende mais com os erros.',
    licoes: [
      'Habilidades podem ser desenvolvidas com prática.',
      'Erros são parte do aprendizado, não um fracasso.',
      'Elogie o esforço e o processo, não só o talento.',
      'Desafios são oportunidades de crescer.',
      'A crítica construtiva ajuda a evoluir.',
    ],
    gobe: 'Quando uma fornada der errado ou um cliente reclamar, vejam o que dá para aprender e melhorar na próxima, sem se culpar.',
  },
  {
    id: 'amigos-influenciar',
    title: 'Como Fazer Amigos e Influenciar Pessoas',
    author: 'Dale Carnegie',
    emoji: '🤝',
    tema: 'Negócios e pessoas',
    resumo:
      'Um clássico sobre relacionamentos: como fazer as pessoas gostarem de você, convencer sem brigar e liderar sem ofender. Os conselhos valem muito para vendas e atendimento.',
    licoes: [
      'Não critique, não condene e não reclame.',
      'Demonstre interesse sincero pelas pessoas.',
      'Lembre e use o nome da pessoa.',
      'Ouça mais do que fala.',
      'Fale do que interessa à outra pessoa.',
    ],
    gobe: 'No WhatsApp, chamem o cliente pelo nome, lembrem o sabor favorito dele e agradeçam sempre o feedback.',
  },
  {
    id: 'startup-enxuta',
    title: 'A Startup Enxuta',
    author: 'Eric Ries',
    emoji: '🚀',
    tema: 'Negócios e pessoas',
    resumo:
      'O livro ensina a testar ideias de negócio rápido e barato antes de investir muito: criar uma versão simples, medir a reação dos clientes e aprender com isso para melhorar.',
    licoes: [
      'Construir, medir e aprender, num ciclo rápido.',
      'Comece com uma versão simples (produto mínimo).',
      'Teste com clientes reais antes de investir alto.',
      'Use números para decidir, não só a intuição.',
      'Mude de rumo se os dados mostrarem que é preciso.',
    ],
    gobe: 'Antes de lançar um sabor novo fixo, façam uma fornada pequena, avisem o grupo e vejam quantos pedem. Se vender bem, entra no cardápio.',
  },
  {
    id: 'rapido-devagar',
    title: 'Rápido e Devagar',
    author: 'Daniel Kahneman',
    emoji: '⚖️',
    tema: 'Hábitos e mente',
    resumo:
      'O autor, ganhador do Nobel, explica que temos dois modos de pensar: um rápido e automático, e outro lento e cuidadoso. O modo rápido economiza energia, mas leva a vários erros de julgamento.',
    licoes: [
      'O pensamento rápido é útil, mas comete erros previsíveis.',
      'Decisões importantes pedem o pensamento lento.',
      'A primeira informação que vemos influencia o resto (ancoragem).',
      'Sentimos mais a dor de perder do que a alegria de ganhar.',
      'Excesso de confiança engana até especialistas.',
    ],
    gobe: 'Ancoragem na prática: mostrar o preço "normal" riscado ao lado do preço do combo faz a economia parecer maior, como já está no site.',
  },
];
