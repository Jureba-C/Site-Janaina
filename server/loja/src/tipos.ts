export type IdCampo = "nome" | "frase" | "data" | "observacoes";
export type Molde = "caneca" | "xicara" | "garrafa" | "copo" | "azulejo" | "plano" | "botton" | "caixa" | "flor" | "foto" | "nenhum";

export interface Opcao {
  id: string;
  nome: string;
  preco: number;
  esgotado: boolean;
  hex?: string;
}

export interface GrupoVariacao {
  id: string;
  nome: string;
  previa: "alca" | "peca" | "tamanho" | null;
  opcoes: Opcao[];
}

export interface CampoTexto {
  ativo: boolean;
  obrigatorio: boolean;
  limite: number;
  rotulo: string;
}

export interface ConfigPersonalizacao {
  ativa: boolean;
  campos: Partial<Record<IdCampo, CampoTexto>>;
  letras: string[];
  coresTexto?: string[] | null;
  artes: string[];
  fotos: { min: number; max: number; formato: "circulo" | "quadrado" };
  verso: boolean;
}

export interface CombinacaoParada {
  variacoes: Record<string, string>;
  adicionais: string[];
  situacao: "esgotado" | "pausado" | "nao-existe";
}

export interface AreaMolde {
  x: number;
  y: number;
  w: number;
  h: number;
  curva: boolean;
}

export interface ConfigProduto {
  categorias: string[];
  medida: string;
  codigo: string;
  cuidados: string;
  aviso: "ultimas" | "consultar" | null;
  molde: Molde;
  formato: string;
  corPeca: string;
  corAlca: string | null;
  magica: boolean;
  moldeFoto: { foto: string | null; area: AreaMolde | null } | null;
  variacoes: GrupoVariacao[];
  adicionais: Opcao[];
  combinacoes?: CombinacaoParada[];
  faixas: { min: number; preco: number }[];
  qtdMinima: number;
  personalizacao: ConfigPersonalizacao;
  estampas?: { ativa: boolean; ids: string[]; obrigatoria: boolean; propria?: { padrao: boolean; imagem: boolean; preco: number } };
  tamanho?: { largura: number; altura: number } | null;
  capa?: CapaDoProduto | null;
}

export interface CapaDoProduto { estampa: string | null; nome: string; letra: string | null; arte: string | null }

export interface EstampaPublica {
  id: string;
  nome: string;
  colecao: string;
  preco: number;
  proporcao: number;
  miniatura: string;
  textura: string;
  leve?: string;
}

export interface ProdutoResumo {
  id: number;
  nome: string;
  preco: number;
  precoMinimo: number;
  aPartirDe: boolean;
  foto: string | null;
  selos: string[];
  esgotado: boolean;
  endereco: string;
  medida: string;
  molde: Molde;
  corPeca: string;
  corAlca: string | null;
  magica: boolean;
  formato: string;
  aviso: "ultimas" | "consultar" | null;
  personalizavel: boolean;
  recebeNome: boolean;
  arte: string;
  letra: string;
  qtdEstampas: number;
  cores: string[];
  tipo: string | null;
  estampaVitrine: EstampaPublica | null;
  nomeDeExemplo: string;
}

export interface Produto extends ProdutoResumo {
  fotos: string[];
  descricao: string | null;
  config: ConfigProduto;
  estampasDisponiveis: EstampaPublica[];
  categoriaPrincipal: { slug: string; nome: string } | null;
}

export interface Categoria {
  slug: string;
  nome: string;
  grupo: "tipo" | "ocasiao";
  quantidade: number;
}

export interface RegrasPagamento {
  pixDiscountPercent: number;
  maxInstallments: number;
  interestFreeInstallments: number;
  monthlyInterestRate: number;
  minInstallmentValue: number;
  regraDesconto?: string;
}

export interface Loja {
  nome: string;
  responsavel: string;
  whatsapp: string;
  whatsappFormatado: string;
  instagram: string;
  email: string;
  cnpj: string | null;
  razaoSocial: string;
  endereco: string;
  cidade: string;
  prazoProducao: number | null;
  freteGratisAcima: number | null;
  regrasPagamento: RegrasPagamento;
  categorias: Categoria[];
  retirada: boolean;
  gabaritoEm?: string[] | null;
}

export interface Destaque {
  cena: string;
  titulo: string;
  frase: string;
  botao: string;
  link: string;
}

export interface Avaliacao {
  nota: number;
  texto: string;
  quem: string;
}

export interface CartaoDeAvaliacao {
  tipo: "avaliacao" | "depoimento";
  nota: number;
  texto: string;
  quem: string;
  produto?: string;
  origem?: string;
  foto: string | null;
}

export interface CombinacaoDeCaneca {
  cor: { id: string; nome: string; hex: string };
  estampa: EstampaPublica;
}

export interface CanecaDoBanner {
  produto: ProdutoResumo;
  combinacoes: CombinacaoDeCaneca[];
}

export interface Ocasiao {
  slug: string;
  nome: string;
  para: string;
  exemplo: string;
  ideias: { peca: string; cor: string | null; produto: ProdutoResumo }[];
}

export interface PaginaInicio {
  tipo: "inicio";
  destaques: Destaque[];
  canecaDoBanner: CanecaDoBanner | null;
  ocasioes: Ocasiao[];
  vitrines: { id: string; nome: string; produtos: ProdutoResumo[] }[];
  avaliacoes: { total: number; media: number; itens: CartaoDeAvaliacao[] };
}

export interface FiltrosCategoria {
  ordem: string;
  preco: string;
  outra: string;
}

export interface PaginaCategoria {
  tipo: "categoria";
  categoria: Categoria;
  produtos: ProdutoResumo[];
  total: number;
  pagina: number;
  paginas: number;
  filtros: FiltrosCategoria;
  outras: Categoria[];
}

export type CenaDaPeca = "peca-branca" | "peca-alca" | "peca-preta" | "peca-inox" | "peca-basica" | "peca-termica" | "peca-mousepad" | "peca-botton";

export interface PecaParaEmpresas {
  cena: CenaDaPeca;
  nome: string;
  medida: string;
  preco: number;
  aPartirDe: boolean;
}

export interface PaginaEmpresas {
  tipo: "empresas";
  pecas: PecaParaEmpresas[];
}

export interface PaginaBusca {
  tipo: "busca";
  termo: string;
  favoritos: boolean;
  produtos: ProdutoResumo[];
}

export interface PaginaProduto {
  tipo: "produto";
  produto: Produto;
  extras: ProdutoResumo[];
  relacionados: ProdutoResumo[];
  avaliacoes: { total: number; media: number; itens: Avaliacao[] };
}

export type Pagina = PaginaInicio | PaginaCategoria | PaginaBusca | PaginaEmpresas | PaginaProduto;

export interface DadosDaPagina {
  loja: Loja;
  pagina: Pagina;
  caminho: string;
}

export interface FotoEnviada {
  id: string;
  chave: string;
  x: number;
  y: number;
  zoom: number;
  giro?: number;
  espelho?: boolean;
  largura?: number;
  altura?: number;
}

export interface FotoDaEstampa {
  id: string;
  chave: string;
  largura?: number;
  altura?: number;
}

export type EstampaPropria =
  | { tipo: "padrao"; motivo: string; cor: string; fundo: string; tamanho: number; espaco: number; xadrez: boolean; foto?: FotoDaEstampa }
  | { tipo: "imagem"; foto: FotoDaEstampa };

export interface Personalizacao {
  nome?: string;
  frase?: string;
  data?: string;
  observacoes?: string;
  letra?: string;
  corTexto?: string;
  aceite?: string;
  aceiteResolucao?: boolean;
  arte?: string;
  estampa?: string;
  fundoDaEstampa?: string;
  estampaPropria?: EstampaPropria;
  fotos?: FotoEnviada[];
  aprovarWhatsApp?: boolean;
}

export interface Escolhas {
  variacoes: Record<string, string>;
  adicionais: string[];
  personalizacao: Personalizacao;
}

export interface LinhaResumo {
  rotulo: string;
  valor: string;
}
