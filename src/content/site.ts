/**
 * Conteúdo do site (textos, links e fotos).
 * Para mudar um texto ou trocar uma foto, edite aqui: os componentes só exibem.
 * Fotos ficam em public/images; o caminho começa em "/images/...".
 *
 * Provisório: lote, eventos e parceiros ainda são fixos. Quando o banco estiver no ar,
 * eles passam a vir da API (/api/loja, /api/patrocinadores) e este arquivo encolhe.
 */

export const navegacao = [
  { href: "/", label: "Início" },
  { href: "/loja", label: "Loja" },
  { href: "/eventos", label: "Eventos" },
  { href: "/calouro", label: "Calouro" },
  { href: "/esportes", label: "Esportes" },
  { href: "/sobre", label: "Sobre" },
  { href: "/contato", label: "Contato" },
] as const;

export const rodape = {
  /** Celular: navegação em duas colunas, nesta ordem (coluna 1 de cima para baixo, depois a 2). */
  navCelular: [
    { href: "/", label: "Início" },
    { href: "/loja", label: "Loja" },
    { href: "/eventos", label: "Eventos" },
    { href: "/seja-membro", label: "Seja membro" },
    { href: "/calouro", label: "Calouro" },
    { href: "/esportes", label: "Esportes" },
    { href: "/sobre", label: "Sobre" },
    { href: "/contato", label: "Contato" },
  ],
  frase: "A maior torcida da medicina em Maceió.",
  instituicao: "A.A.A. Medicina UNIMA.",
  redes: [
    { label: "Instagram da Alfa", href: "https://www.instagram.com/atleticaalfaadrenergica", icone: "/icons/instagram.svg" },
    { label: "TikTok da Alfa", href: "https://www.tiktok.com/", icone: "/icons/tiktok.svg" },
  ],
  /** Link discreto da diretoria, na linha do copyright */
  diretoria: { href: "/admin", label: "Área da diretoria" },
  colunas: [
    {
      titulo: "Navegação",
      links: [
        { href: "/", label: "Início" },
        { href: "/loja", label: "Loja" },
        { href: "/eventos", label: "Eventos" },
        { href: "/esportes", label: "Esportes" },
      ],
    },
    {
      titulo: "A Alfa",
      links: [
        { href: "/seja-membro", label: "Seja membro" },
        { href: "/calouro", label: "Calouro" },
        { href: "/sobre", label: "Sobre" },
        { href: "/contato", label: "Contato" },
      ],
    },
    {
      titulo: "Parceiros",
      links: [
        { href: "/parceiros", label: "Patrocinadores" },
        { href: "/parceiros#seja-parceiro", label: "Seja um parceiro" },
        { href: "/transparencia", label: "Transparência" },
      ],
    },
  ],
} as const;

/** Lote aberto (faixa amarela). Provisório: depois vem de /api/loja. */
export const loteAtual = {
  aberto: true,
  nome: "Lote 01/2027",
  prazo: "Encerra em 3 dias",
  faltam: "faltam 18 peças para fechar",
  retirada: "Retirada prevista: 15/03, na faculdade",
  resumoCelular: "Pagamento antecipado e retirada na faculdade, em dia fixo.",
};

export const abertura = {
  chamada: "Somos Alfa!",
  titulo: "A maior torcida",
  texto: "Produtos, eventos e jogos da Alfa num lugar só. Sem fila, sem perguntar preço.",
  foto: { src: "/images/fotos/hero-torcida.png", alt: "Torcida da Alfa reunida, de camisa preta e amarela, com pompons" },
};

type Acao = { label: string; href: string; estilo?: "primary" | "secondary" | "dark" };

export type Destaque = {
  id: string;
  chamada: string;
  titulo: string;
  texto: string;
  /** "baixo" = texto embaixo do card; "cima" = texto no topo */
  posicaoTexto: "baixo" | "cima";
  acoes: Acao[];
  foto?: { src: string; srcCelular?: string; alt: string };
  /** Card amarelo sem foto (Seja Alfa) */
  amarelo?: boolean;
  grafite?: boolean;
  imagemExtra?: { src: string; alt: string };
};

export const destaques: Destaque[] = [
  {
    id: "loja",
    chamada: "Pré-venda aberta",
    titulo: "Vista a Alfa",
    texto: "Peças oficiais por lote. Pague agora e retire na faculdade.",
    posicaoTexto: "baixo",
    acoes: [
      { label: "Ver loja", href: "/loja" },
      { label: "Como funciona", href: "/loja#como-funciona", estilo: "secondary" },
    ],
    foto: {
      src: "/images/fotos/vista-a-alfa.png",
      srcCelular: "/images/fotos/vista-a-alfa-celular.png",
      alt: "Torcedora da Alfa com a camisa oficial, tocando chocalho na arquibancada",
    },
  },
  {
    id: "esportes",
    chamada: "14 modalidades",
    titulo: "Domine as quadras",
    texto: "Do futsal à natação: escolha sua modalidade e entre no time.",
    posicaoTexto: "cima",
    acoes: [{ label: "Ver modalidades", href: "/esportes" }],
    foto: { src: "/images/fotos/esportes.png", alt: "Atletas da Alfa comemorando em quadra" },
  },
  {
    id: "calouro",
    chamada: "Chegou agora?",
    titulo: "Bem-vindo à família",
    texto: "O guia da faculdade e da atlética, o kit calouro e o jeito mais fácil de entrar.",
    posicaoTexto: "cima",
    acoes: [{ label: "Guia do calouro", href: "/calouro" }],
    foto: { src: "/images/fotos/calouro.png", alt: "Calouros da Alfa reunidos com a torcida" },
  },
  {
    id: "seja-alfa",
    chamada: "Em breve · abre em 2027",
    titulo: "Seja Alfa",
    texto: "Preço de membro nos lotes, desconto nas festas e benefícios com parceiros.",
    posicaoTexto: "cima",
    amarelo: true,
    grafite: true,
    acoes: [{ label: "Entrar na lista de espera", href: "/seja-membro", estilo: "dark" }],
    imagemExtra: { src: "/images/marca/mascote.png", alt: "" },
  },
];

export type Evento = {
  quando: string;
  nome: string;
  onde: string;
  foto: { src: string; alt: string };
  /** Com link: "À venda" (botão Ingressos). Sem link: "Ingressos em breve". */
  ingressoUrl?: string;
};

export const eventos: Evento[] = [
  {
    quando: "Sáb · 14 de março",
    nome: "Calourada 2027.1",
    onde: "Local a confirmar · Maceió",
    foto: { src: "/images/eventos/calourada.png", alt: "Torcida da Alfa na arquibancada" },
    ingressoUrl: "#",
  },
  {
    quando: "Abril",
    nome: "Copa Sertão",
    onde: "Datas e sede a confirmar",
    foto: { src: "/images/eventos/copa-sertao.png", alt: "Atleta da Alfa em jogo de vôlei" },
  },
  {
    quando: "Verão",
    nome: "Rapina na Areia",
    onde: "Beach tennis, futevôlei e vôlei de praia",
    foto: { src: "/images/eventos/rapina-na-areia.png", alt: "Jogo de vôlei com atletas da Alfa" },
  },
];

export const comunidade = {
  titulo: "Mais que uma atlética",
  texto: "A casa de quem vive a medicina com a mesma intensidade dentro e fora das quadras.",
  fotos: [
    { src: "/images/fotos/comunidade-1.png", alt: "Time feminino da Alfa posando em quadra" },
    { src: "/images/fotos/comunidade-2.png", alt: "Atletas da Alfa com camisa número 01" },
    { src: "/images/fotos/comunidade-3.png", alt: "Jogadoras da Alfa em quadra" },
  ],
};

export type Parceiro = {
  categoria: string;
  nome: string;
  descricao: string;
  site: string;
  logo: { src: string; alt: string };
  /** Logo branco precisa de fundo escuro (ex.: Master). */
  fundoEscuro?: boolean;
};

export const parceiros: Parceiro[] = [
  {
    categoria: "Preparatório para residência",
    nome: "Grupo MedCof",
    descricao: "Cursos para residência médica, Revalida e ENAMED. Parceira da Alfa nos kits de premiação do Intermed.",
    site: "https://www.grupomedcof.com.br",
    logo: { src: "/images/parceiros/medcof.png", alt: "Logo do Grupo MedCof" },
  },
  {
    categoria: "Formaturas",
    nome: "Master Formaturas",
    descricao: "Planejamento e produção de formaturas: baile, foto, vídeo e estrutura do evento.",
    site: "https://masterformaturas.com.br",
    logo: { src: "/images/parceiros/master.png", alt: "Logo da Master Formaturas" },
    fundoEscuro: true,
  },
  {
    categoria: "Turmas e atléticas",
    nome: "Heppi",
    // Provisório: confirmar com a diretoria o que a Heppi faz e trocar o logo.
    descricao: "Plataforma para turmas e atléticas organizarem seus projetos.",
    site: "https://www.heppi.com.br",
    logo: { src: "/images/parceiros/heppi-provisorio.png", alt: "Logo da Heppi (provisório)" },
  },
];

export const comoFunciona = [
  {
    titulo: "Escolha e pague",
    texto: "Pix ou cartão, direto no site, enquanto o lote estiver aberto.",
  },
  {
    titulo: "O lote fecha",
    texto: "Quando acaba o prazo, a Alfa faz o pedido ao fornecedor e acompanha a produção.",
  },
  {
    titulo: "Retire na faculdade",
    texto: "Você recebe o aviso com o código e retira no ponto da Alfa, em dia fixo.",
  },
];
