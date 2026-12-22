import { useDeferredValue, useState } from "react";
import { dinheiro, parcelas, precoNoPix } from "../compartilhado";
import type { ConfigProduto, Molde, ProdutoResumo } from "../tipos";
import { Foto } from "./Foto";
import { Icone } from "./Icone";
import { PecaSvg } from "./Previa";
import { useFavoritos } from "../estado/favoritos";
import { useNome } from "../estado/nome";

export function configDeVitrine(p: Pick<ProdutoResumo, "molde" | "corPeca" | "corAlca" | "magica" | "formato" | "personalizavel" | "recebeNome" | "arte" | "letra">): ConfigProduto {
  return {
    categorias: [], medida: "", codigo: "", cuidados: "", aviso: null,
    molde: p.molde, formato: p.formato, corPeca: p.corPeca, corAlca: p.corAlca, magica: p.magica,
    moldeFoto: null, variacoes: [], adicionais: [], faixas: [], qtdMinima: 1,
    personalizacao: { ativa: p.personalizavel, campos: p.recebeNome ? { nome: { ativo: true, rotulo: "Nome", limite: 20, obrigatorio: false } } : {}, letras: [p.letra], artes: [p.arte], fotos: { min: 0, max: p.recebeNome ? 0 : 1, formato: "quadrado" }, verso: false },
  };
}

const QUADRO_DO_MOLDE: Partial<Record<Molde, string>> = {
  caneca: "22 50 326 306",
  xicara: "22 78 322 230",
  copo: "50 4 270 380",
  azulejo: "58 60 244 314",
  botton: "44 30 272 306",
  plano: "32 80 296 238",
  caixa: "50 78 260 262",
};

export function IlustracaoDaPeca({ produto, rotulo, nome = "" }: { produto: ProdutoResumo; rotulo: string; nome?: string }) {
  const comEstampa = Boolean(produto.estampaVitrine);
  const config = configDeVitrine(produto);
  return (
    <svg className="ilustracao-peca" viewBox={QUADRO_DO_MOLDE[produto.molde] ?? "0 0 360 380"} role="img" aria-label={rotulo}>
      <PecaSvg config={config} escolhas={{ variacoes: {}, adicionais: [], personalizacao: { arte: produto.arte, letra: produto.letra, nome } }} lado="frente" aquecida={produto.magica} urlDaFoto={() => null} medir={false} fatias={comEstampa ? 16 : 12} estampa={produto.estampaVitrine} />
    </svg>
  );
}

export function CartaoProduto({ produto, prioridade = false }: { produto: ProdutoResumo; prioridade?: boolean }) {
  const { favoritos, alternar } = useFavoritos();
  const [pulso, setPulso] = useState(0);
  const nomeDaPessoa = useDeferredValue(useNome());
  const comNome = produto.recebeNome && Boolean(nomeDaPessoa);
  const comFoto = Boolean(produto.foto) && !comNome;
  const soTexto = !comFoto && produto.molde === "nenhum";
  const favorito = favoritos.includes(produto.id);
  const pix = precoNoPix(produto.precoMinimo);
  const selo = produto.esgotado ? "Esgotado" : produto.aviso === "ultimas" ? "Últimas peças" : produto.selos[0] || (produto.qtdEstampas > 1 ? `${produto.qtdEstampas} estampas` : undefined);
  return (
    <article className={`cartao-produto${produto.esgotado ? " esgotado" : ""}${soTexto ? " cartao-so-texto" : ""}`} data-tipo={produto.tipo || undefined}>
      <a className="cartao-produto-foto" href={produto.endereco} tabIndex={-1} aria-hidden="true">
        {comFoto && produto.foto ? (
          <Foto src={produto.foto} alt={produto.nome} sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 290px" prioridade={prioridade} />
        ) : soTexto ? (
          <span className="cartao-titulo-solto">{produto.nome}</span>
        ) : (
          <>
            <IlustracaoDaPeca produto={produto} rotulo="" nome={nomeDaPessoa} />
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
        {produto.medida ? <p className="cartao-produto-medida">{produto.medida}</p> : null}
        {produto.cores?.length > 1 ? (
          <p className="cartao-cores" role="img" aria-label={`Disponível em ${produto.cores.length} cores`}>
            {produto.cores.map(hex => <span key={hex} style={{ background: hex }} />)}
          </p>
        ) : null}
        <p className="cartao-produto-pix">
          {produto.aPartirDe ? <span className="a-partir">a partir de</span> : null}
          <strong>{dinheiro(pix)}</strong> <span>no Pix</span>
        </p>
        <p className="cartao-produto-cartao"><span className="cartao-preco-cheio">{dinheiro(produto.precoMinimo)} </span>ou {parcelas(produto.precoMinimo).replace(" sem juros", "")}<span className="cartao-preco-cheio"> sem juros</span></p>
        <a className="botao botao-cheio botao-bloco cartao-produto-acao" href={produto.endereco}>
          <Icone nome={produto.personalizavel ? "lapis" : "sacola"} tamanho={18} traco={1.8} />
          {produto.esgotado ? "Ver detalhes" : produto.personalizavel ? "Personalizar" : "Ver produto"}
          <span className="visualmente-oculto"> {produto.nome}</span>
        </a>
      </div>
    </article>
  );
}
