import { useDeferredValue, useState } from "react";
import { dinheiro, parcelas, precoNoPix, regras } from "../compartilhado";
import type { ConfigProduto, ProdutoResumo } from "../tipos";
import { Foto } from "./Foto";
import { Icone } from "./Icone";
import { CenaPequena } from "./Peca3d";
import { useFavoritos } from "../estado/favoritos";
import { useNome } from "../estado/nome";

export function configDeVitrine(p: Pick<ProdutoResumo, "molde" | "corPeca" | "corAlca" | "magica" | "formato" | "personalizavel" | "recebeNome" | "arte" | "letra" | "nomeDeExemplo">): ConfigProduto {
  return {
    categorias: [], medida: "", codigo: "", cuidados: "", aviso: null,
    molde: p.molde, formato: p.formato, corPeca: p.corPeca, corAlca: p.corAlca, magica: p.magica,
    capa: { estampa: null, nome: p.nomeDeExemplo, letra: null, arte: null },
    moldeFoto: null, variacoes: [], adicionais: [], faixas: [], qtdMinima: 1,
    personalizacao: { ativa: p.personalizavel, campos: p.recebeNome ? { nome: { ativo: true, rotulo: "Nome", limite: 20, obrigatorio: false } } : {}, letras: [p.letra], artes: [p.arte], fotos: { min: 0, max: p.recebeNome ? 0 : 1, formato: "quadrado" }, verso: false },
  };
}

export function CenaDoResumo({ produto, nome = "", fatias = 12, prioridade = false }: { produto: ProdutoResumo; nome?: string; fatias?: number; prioridade?: boolean }) {
  return (
    <CenaPequena nome={produto.nome} config={configDeVitrine(produto)} escolhas={{ variacoes: {}, adicionais: [], personalizacao: regras.comEstampaEscolhida({ arte: produto.arte, letra: produto.letra, nome }, produto.estampaVitrine) }} lado="frente" aquecida={produto.magica} urlDaFoto={() => null} medir={false} fatias={produto.estampaVitrine ? 16 : fatias} estampa={produto.estampaVitrine} prioridade={prioridade} />
  );
}

const SELOS_CURTOS: Record<string, string> = { "Preferida dos padrinhos": "Para padrinhos" }, SELOS_FORTES = ["Mais pedida", "Novidade"];

export function CartaoProduto({ produto, prioridade = false, exemplo = "" }: { produto: ProdutoResumo; prioridade?: boolean; exemplo?: string }) {
  const { favoritos, alternar } = useFavoritos();
  const [pulso, setPulso] = useState(0);
  const nomeDaPessoa = useDeferredValue(useNome());
  const comNome = produto.recebeNome && Boolean(nomeDaPessoa);
  const comFoto = Boolean(produto.foto) && !comNome;
  const soTexto = !comFoto && produto.molde === "nenhum";
  const emParcelas = !parcelas(produto.precoMinimo).startsWith("à vista");
  const favorito = favoritos.includes(produto.id);
  const pix = precoNoPix(produto.precoMinimo);
  const selo = produto.esgotado ? "Esgotado" : produto.aviso === "ultimas" ? "Últimas peças" : produto.selos.find(s => SELOS_FORTES.includes(s));
  const detalhe = produto.selos.find(s => !SELOS_FORTES.includes(s)) || (produto.qtdEstampas > 1 ? `${produto.qtdEstampas} estampas` : "");
  const medida = [produto.medida, SELOS_CURTOS[detalhe] || detalhe].filter(Boolean).join(" · ");
  return (
    <article className={`cartao-produto${produto.esgotado ? " esgotado" : ""}${soTexto ? " cartao-so-texto" : ""}`} data-tipo={produto.tipo || undefined}>
      <a className={`cartao-produto-foto${comFoto || soTexto ? "" : " tem-cena"}`} href={produto.endereco} tabIndex={-1} aria-hidden="true">
        {comFoto && produto.foto ? (
          <Foto src={produto.foto} alt={produto.nome} sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 290px" prioridade={prioridade} />
        ) : soTexto ? (
          <span className="cartao-titulo-solto">{produto.nome}</span>
        ) : (
          <>
            <CenaDoResumo produto={produto} nome={nomeDaPessoa || (produto.recebeNome ? exemplo : "")} prioridade={prioridade} />
            {produto.magica ? <span className="cartao-calor"><Icone nome="calor" tamanho={14} />aparece com o calor</span> : null}
          </>
        )}
      </a>
      {selo ? <span className={`selo${produto.esgotado ? " selo-esgotado" : ""}`}>{selo}</span> : null}
      <button type="button" className={`botao-favorito${favorito ? " ativo" : ""}`} aria-pressed={favorito} aria-label={favorito ? `Tirar ${produto.nome} dos favoritos` : `Favoritar ${produto.nome}`} onClick={() => { if (!favorito) setPulso(p => p + 1); alternar(produto.id); }}>
        <span key={pulso} className={pulso ? "coracao-pulsa" : undefined}><Icone nome="coracao" tamanho={20} /></span>
      </button>
      <div className="cartao-produto-corpo">
        <h3 className={`cartao-produto-nome${soTexto ? " visualmente-oculto" : ""}`}><a href={produto.endereco}>{produto.nome}</a></h3>
        {medida ? <p className="cartao-produto-medida">{medida}</p> : null}
        {produto.cores?.length > 1 ? (
          <p className="cartao-cores" role="img" aria-label={`Disponível em ${produto.cores.length} cores`}>
            {produto.cores.map(hex => <span key={hex} style={{ background: hex }} />)}
          </p>
        ) : null}
        <p className="cartao-produto-pix">
          {produto.aPartirDe ? <span className="a-partir">a partir de</span> : null}
          <strong>{dinheiro(pix)}</strong> <span>no Pix</span>
        </p>
        <p className="cartao-produto-cartao">{emParcelas ? <><span className="cartao-preco-cheio">{dinheiro(produto.precoMinimo)} </span>ou {parcelas(produto.precoMinimo).replace(" sem juros", "")}<span className="cartao-preco-cheio"> sem juros</span></> : <>ou {dinheiro(produto.precoMinimo)} no cartão</>}</p>
        <a className="botao botao-escuro botao-bloco cartao-produto-acao" href={produto.endereco}>
          <Icone nome={produto.personalizavel ? "lapis" : "sacola"} tamanho={18} traco={1.8} />
          {produto.esgotado ? "Ver detalhes" : produto.personalizavel ? "Personalizar" : "Ver produto"}
          <span className="visualmente-oculto"> {produto.nome}</span>
        </a>
      </div>
    </article>
  );
}
