import precosJs from "../../js/pricing.js";
import regrasJs from "../../js/regras-produto.js";
import estampaPropriaJs from "../../js/estampa-propria.js";
import pecas3dJs from "../../js/pecas-3d.js";
import type { NomeIcone } from "./componentes/Icone";
import type { CombinacaoParada, ConfigProduto, Escolhas, EstampaPropria, EstampaPublica, LinhaResumo, Molde, Personalizacao, Produto, RegrasPagamento } from "./tipos";

interface ProdutoDasRegras {
  price: number;
  config: ConfigProduto;
  estampasDisponiveis?: EstampaPublica[];
}

export interface VoltaDaPeca {
  cobertura: number;
  vao: number;
  centroDaFrente: number;
  centroDoVerso: number;
  inicioNaTextura: number;
}

export interface QualidadeDaFoto {
  id: string;
  onde: "foto" | "estampa";
  largura: number;
  altura: number;
  ppp: number;
  nivel: "ok" | "atencao" | "risco";
}

export interface GuiasDaPeca {
  largura: number;
  altura: number;
  corte: number;
  seguranca: number;
  redonda: boolean;
  volta: boolean;
  alca: boolean;
}

export interface Descontos {
  subtotal: number;
  descontoCupom: number;
  descontoPix: number;
  unitarios: number[];
  total: number;
  regra: string;
  ficouDeFora: "cupom" | "pix" | null;
}

interface PlanoParcelas {
  count: number;
  value: number;
  interestFree: boolean;
  totalWithInterest: number;
}

interface Precos {
  PAYMENT_RULES: RegrasPagamento;
  round2(n: number): number;
  formatMoney(n: number): string;
  pixDiscountFor(n: number): number;
  pixPriceFor(n: number): number;
  installmentPlanFor(n: number): PlanoParcelas;
  installmentLabelFor(n: number): string;
  calcularDescontos(p: { itens: { preco: number; qty: number }[]; percentualCupom?: number; pix?: boolean; regra?: string }): Descontos;
}

interface Regras {
  LETRAS: { id: string; nome: string }[];
  ARTES: { id: string; nome: string }[];
  MAX_FOTOS: number;
  QTD_MAXIMA: number;
  QTD_CONDICAO_ESPECIAL: number;
  precoUnitario(produto: ProdutoDasRegras, escolhas: Escolhas, qtd: number): number;
  escolhasPadrao(produto: ProdutoDasRegras): Escolhas;
  validarEscolhas(produto: ProdutoDasRegras, escolhas: Escolhas, qtd: number): { ok: boolean; erros: string[]; escolhas: Escolhas };
  resumoDasEscolhas(produto: ProdutoDasRegras, escolhas: Escolhas): LinhaResumo[];
  chaveDaLinha(id: number, escolhas: Escolhas): string;
  LIMITE_DO_NOME: number;
  limparNome(valor: string): string;
  avisoDeSinais(valor: string): string | null;
  nomeDaLetra(id: string): string;
  nomeDaArte(id: string): string;
  voltaDaPeca(molde: Molde): VoltaDaPeca;
  MOTIVOS_DA_ESTAMPA: { id: string; nome: string; plural: string }[];
  PALETA_DA_ESTAMPA: { hex: string; nome: string }[];
  LIMITES_DA_ESTAMPA: { tamanho: [number, number]; espaco: [number, number] };
  ESTAMPA_PROPRIA_PADRAO: Extract<EstampaPropria, { tipo: "padrao" }>;
  fundoDoNome(escolhas: Escolhas): string | null;
  comEstampaEscolhida(personalizacao: Personalizacao, estampa: EstampaPublica | null | undefined): Personalizacao;
  estampaPropriaPermitida(config: ConfigProduto): { padrao: boolean; imagem: boolean; preco: number };
  descreverEstampaPropria(e: EstampaPropria | undefined): string;
  medidaDaPeca(config: ConfigProduto, escolhas: Escolhas): { largura: number; altura: number; cilindro?: number };
  coresDoTexto(config: ConfigProduto, escolhas: Escolhas): { id: string; nome: string; hex: string }[];
  tintaDoTexto(config: ConfigProduto, escolhas: Escolhas): string;
  tintaPadrao(fundo: string): string;
  tintaClara(hex: string): boolean;
  areaDaArte(config: ConfigProduto): { largura: number; altura: number };
  milimetrosPorUnidade(config: ConfigProduto, escolhas: Escolhas): number;
  gradeDeFotos(quantidade: number): { colunas: number; linhas: number };
  ladoDaFoto(config: ConfigProduto, personalizacao: Personalizacao, quantidade: number, largura: number, altura: number): number;
  qualidadeDasFotos(config: ConfigProduto, escolhas: Escolhas): QualidadeDaFoto[];
  guiasDaPeca(config: ConfigProduto, escolhas: Escolhas): GuiasDaPeca;
  combinacaoParada(config: ConfigProduto, escolhas: Escolhas): CombinacaoParada | null;
  opcaoExiste(config: ConfigProduto, variacoes: Record<string, string>, grupo: ConfigProduto["variacoes"][number], opcao: { id: string }): boolean;
  trocarVariacao(config: ConfigProduto, variacoes: Record<string, string>, idDoGrupo: string, idDaOpcao: string): Record<string, string>;
  avisoDaCombinacao(config: ConfigProduto, combinacao: CombinacaoParada): string;
  cuidadosDaPeca(nome: string, config: ConfigProduto, escolhas: Escolhas): { avisos: { icone: NomeIcone; rotulo: string }[]; texto: string };
  VERSAO_DOS_TERMOS: string;
  precisaDeAceite(config: ConfigProduto): boolean;
  faltaAceite(config: ConfigProduto, escolhas: Escolhas): boolean;
  faltaAceitarResolucao(config: ConfigProduto, escolhas: Escolhas): boolean;
}

interface GeradorDeEstampa {
  svgDoPadrao(p: Extract<EstampaPropria, { tipo: "padrao" }>, largura: number, altura: number, hrefDaFoto: string | null): string;
  comoDataUrl(svg: string): string;
  desenhoDoMotivo(motivo: string, cor: string, fundo: string): string;
}

interface Pecas3d {
  PECAS_COM_VERSO: string[];
  enderecoDaFoto(pasta: "prateleira" | "estudio" | "empresas", nome: string): string;
  pecaEm3d(p: { nome: string; molde: Molde; formato: string; corPeca: string; corAlca: string | null; magica?: boolean; modelo?: string }): string | null;
}

export const { PECAS_COM_VERSO: pecasComVerso, pecaEm3d, enderecoDaFoto } = pecas3dJs as unknown as Pecas3d;
export const precos = precosJs as unknown as Precos;
export const regras = regrasJs as unknown as Regras;
export const geradorDeEstampa = estampaPropriaJs as unknown as GeradorDeEstampa;

function paraRegras(produto: Produto): ProdutoDasRegras {
  return { price: produto.preco, config: produto.config, estampasDisponiveis: produto.estampasDisponiveis };
}

export function precoUnitario(produto: Produto, escolhas: Escolhas, qtd: number): number {
  return regras.precoUnitario(paraRegras(produto), escolhas, qtd);
}

export function escolhasPadrao(produto: Produto): Escolhas {
  return regras.escolhasPadrao(paraRegras(produto));
}

export function validarEscolhas(produto: Produto, escolhas: Escolhas, qtd: number) {
  return regras.validarEscolhas(paraRegras(produto), escolhas, qtd);
}

export function resumoDasEscolhas(produto: Produto, escolhas: Escolhas): LinhaResumo[] {
  return regras.resumoDasEscolhas(paraRegras(produto), escolhas);
}

export function dinheiro(valor: number): string {
  return precos.formatMoney(valor).replace(/\B(?=(\d{3})+(?!\d),)/g, ".");
}

export function precoNoPix(valor: number): number {
  return precos.pixPriceFor(valor);
}

export function parcelas(valor: number): string {
  const plano = precos.installmentPlanFor(valor);
  if (plano.count <= 1) return "à vista no cartão";
  return `${plano.count}x de ${dinheiro(plano.value)}${plano.interestFree ? " sem juros" : ""}`;
}

export function linkWhatsApp(numero: string, texto = "Olá! Vim pelo site e queria uma ajuda."): string {
  return `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(texto)}`;
}
