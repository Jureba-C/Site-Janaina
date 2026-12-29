import { useEffect, useRef, useState } from "react";
import { enderecoDaFoto, regras } from "../compartilhado";
import { useNome } from "../estado/nome";
import type { Loja, ProdutoResumo } from "../tipos";
import { configDeVitrine } from "./CartaoProduto";
import { PecaDoProduto } from "./Peca3d";

function Camada({ produto, nome, corAlca, estampa }: { produto: ProdutoResumo; nome: string; corAlca: string | null; estampa: ProdutoResumo["estampaVitrine"] }) {
  return (
    <span className="passos-camada">
      <PecaDoProduto nome={produto.nome} cena="cartao" modo="larga" tamanhos="(max-width: 899px) 100vw, 600px" config={{ ...configDeVitrine(produto), corAlca }}
        escolhas={{ variacoes: {}, adicionais: [], personalizacao: regras.comEstampaEscolhida({ arte: produto.arte, letra: produto.letra, nome }, estampa) }}
        lado="frente" aquecida urlDaFoto={() => null} medir={false} estampa={estampa} />
    </span>
  );
}

export function TresPassos({ loja, produto }: { loja: Loja; produto: ProdutoResumo | undefined }) {
  const secao = useRef<HTMLElement>(null);
  const [anda, setAnda] = useState(false);
  const nome = useNome() || produto?.nomeDeExemplo || "Beatriz";
  useEffect(() => {
    if (!produto || !secao.current || matchMedia("(prefers-reduced-motion: reduce), (max-height: 559px)").matches) return;
    if (secao.current.getBoundingClientRect().top > innerHeight) setAnda(true);
  }, [produto]);
  useEffect(() => {
    const raiz = secao.current;
    if (!anda || !raiz) return;
    let desfazer: (() => void) | undefined, saiu = false;
    import("../estado/rolagem-da-home").then(m => { if (!saiu) desfazer = m.animarPassos(raiz); }).catch(() => setAnda(false));
    return () => { saiu = true; desfazer?.(); };
  }, [anda]);
  const passos = [
    { titulo: "Você monta", texto: "Escolha a peça, a cor e a estampa e escreva o nome. A prévia muda na hora." },
    { titulo: `A ${loja.responsavel} confere`, texto: "Ela ajusta a arte à mão e, se você quiser, manda no WhatsApp antes de fazer." },
    { titulo: "Chega até você", texto: `Enviamos para todo o Brasil${loja.retirada ? ", ou você retira na Asa Norte" : ""}.` },
  ];
  const outraCor = produto?.cores?.at(-2) ?? null;
  return (
    <section ref={secao} className="secao passos" id="como-personalizar" aria-labelledby="como-titulo">
      <div className="passos-tela envolve">
        <div className="passos-texto">
          <h2 id="como-titulo">Do seu jeito, em três passos</h2>
          <ol>{passos.map(p => <li key={p.titulo}><h3>{p.titulo}</h3><p>{p.texto}</p></li>)}</ol>
          <a className="botao botao-cheio botao-grande" href={produto?.endereco ?? "/categoria/canecas"}>Montar a minha caneca</a>
        </div>
        {produto ? (
          <div className="passos-palco" aria-hidden="true">
            <div className="passos-dentro">
              {anda ? (
                <>
                  <div className="passos-celular">
                    <div className="passos-celular-topo"><i /><span>{loja.nome}</span></div>
                    <div className="passos-balao dela"><div className="passos-balao-foto" /><p>Olha como ficou, {nome}. Posso fazer?</p></div>
                    <div className="passos-balao meu"><p>Pode fazer!</p></div>
                  </div>
                  <img className="passos-caixa-fundo" src={enderecoDaFoto("estudio", "remessa_fundo")} alt="" width={789} height={684} loading="lazy" decoding="async" />
                </>
              ) : null}
              <div className="passos-caneca">
                {anda ? (
                  <>
                    <Camada produto={produto} nome={nome} corAlca={outraCor} estampa={null} />
                    <Camada produto={produto} nome={nome} corAlca={produto.corAlca} estampa={null} />
                  </>
                ) : null}
                <Camada produto={produto} nome={nome} corAlca={produto.corAlca} estampa={produto.estampaVitrine} />
              </div>
              {anda ? (
                <>
                  <img className="passos-caixa-frente" src={enderecoDaFoto("estudio", "remessa_frente")} alt="" width={789} height={684} loading="lazy" decoding="async" />
                  <div className="passos-caixa-fechada">
                    <img src={enderecoDaFoto("estudio", "remessa_fechada")} alt="" width={789} height={684} loading="lazy" decoding="async" />
                    <div className="passos-etiqueta"><b>{nome}</b><i /><i /><i /></div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
