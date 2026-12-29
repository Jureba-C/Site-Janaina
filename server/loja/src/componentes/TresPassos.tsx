import { useEffect, useRef, useState, type CSSProperties } from "react";
import { enderecoDaFoto, regras } from "../compartilhado";
import { useDigitado } from "../estado/digitado";
import { useNome } from "../estado/nome";
import type { CanecaDoBanner, CombinacaoDeCaneca, Loja, ProdutoResumo } from "../tipos";
import { configDeVitrine } from "./CartaoProduto";
import { PecaDoProduto } from "./Peca3d";

const TEMPOS = [7200, 4800, 5200];
const TROCAS = [3000, 5000];

export function CanecaVestida({ produto, combinacao, nome, tamanhos }: { produto: ProdutoResumo; combinacao: CombinacaoDeCaneca; nome: string; tamanhos: string }) {
  return (
    <PecaDoProduto nome={produto.nome} cena="cartao" modo="larga" tamanhos={tamanhos} config={{ ...configDeVitrine(produto), corAlca: combinacao.cor.hex }}
      escolhas={{ variacoes: {}, adicionais: [], personalizacao: regras.comEstampaEscolhida({ arte: produto.arte, letra: produto.letra, nome }, combinacao.estampa) }}
      lado="frente" aquecida urlDaFoto={() => null} medir={false} exemplos={false} estampa={combinacao.estampa} />
  );
}

export function TresPassos({ loja, caneca }: { loja: Loja; caneca: CanecaDoBanner | null }) {
  const palco = useRef<HTMLDivElement>(null);
  const [passo, setPasso] = useState(0);
  const [escolhida, setEscolhida] = useState(0);
  const [pronto, setPronto] = useState(false);
  const [vendo, setVendo] = useState(false);
  const [anda, setAnda] = useState(false);
  const produto = caneca?.produto;
  const combinacoes = caneca?.combinacoes ?? [];
  const total = combinacoes.length;
  const nome = useNome() || produto?.nomeDeExemplo || "Beatriz";
  const escrito = useDigitado(nome, anda && vendo && passo === 0);

  useEffect(() => {
    if (!palco.current) return;
    const perto = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setPronto(true); perto.disconnect(); } }, { rootMargin: "600px" });
    const olho = new IntersectionObserver(([e]) => setVendo(e.isIntersecting), { threshold: 0.6 });
    perto.observe(palco.current);
    olho.observe(palco.current);
    setAnda(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => { perto.disconnect(); olho.disconnect(); };
  }, []);

  useEffect(() => {
    if (!anda || !vendo) return;
    const relogios = passo ? [] : TROCAS.map((quando, i) => setTimeout(() => setEscolhida(Math.min(i + 1, total - 1)), quando));
    relogios.push(setTimeout(() => { if (passo === 2) setAnda(false); setPasso((passo + 1) % 3); }, TEMPOS[passo]));
    return () => relogios.forEach(clearTimeout);
  }, [anda, vendo, passo, total]);

  const ver = (qual: number) => { setAnda(false); setPasso(qual); };
  const passos = [
    { titulo: "Você monta", texto: "Escolha a peça, a cor e a estampa e escreva o nome." },
    { titulo: `A ${loja.responsavel} confere`, texto: "Ela ajusta a arte à mão e, se você quiser, manda no WhatsApp antes de fazer." },
    { titulo: "Chega até você", texto: `Enviamos para todo o Brasil${loja.retirada ? ", ou você retira na Asa Norte" : ""}.` },
  ];
  const atual = combinacoes[escolhida];
  const link = produto ? `${produto.endereco}${atual ? `?cor=${atual.cor.id}&estampa=${atual.estampa.id}` : ""}` : "/categoria/canecas";
  return (
    <section className="secao passos" id="como-personalizar" aria-labelledby="como-titulo">
      <div className="passos-tela envolve">
        <div className="passos-texto">
          <h2 id="como-titulo">Do seu jeito, em três passos</h2>
          <ol data-anda={anda && vendo ? "" : undefined}>
            {passos.map((p, i) => (
              <li key={p.titulo} className={i === passo ? "ativo" : undefined} style={{ "--tempo": `${TEMPOS[i]}ms` } as CSSProperties} onClick={() => ver(i)}>
                <h3><button type="button" aria-current={i === passo ? "step" : undefined}>{p.titulo}</button></h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
          <a className="botao botao-cheio botao-grande" href={link}>Montar a minha caneca</a>
        </div>
        {produto && atual ? (
          <div ref={palco} className="passos-palco" data-passo={passo} style={{ "--cor": atual.cor.hex } as CSSProperties}>
            <div className="passos-dentro" aria-hidden="true">
              <div className="passos-celular">
                <div className="passos-celular-topo"><i /><span>{loja.nome}</span></div>
                <div className="passos-balao dela"><div className="passos-balao-foto" /><p>Olha como ficou, {nome}. Posso fazer?</p></div>
                <div className="passos-balao meu"><p>Pode fazer!</p></div>
              </div>
              {pronto ? <img className="passos-caixa-fundo" src={enderecoDaFoto("estudio", "remessa_fundo")} alt="" width={789} height={684} decoding="async" /> : null}
              <div className="passos-caneca">
                {combinacoes.map((c, i) => i === 0 || pronto ? (
                  <span key={c.estampa.id} className={`passos-camada${i === escolhida ? " ativa" : ""}`}>
                    <CanecaVestida produto={produto} combinacao={c} nome={i === escolhida ? escrito : nome} tamanhos="(max-width: 899px) 100vw, 600px" />
                  </span>
                ) : null)}
              </div>
              {pronto ? (
                <>
                  <img className="passos-caixa-frente" src={enderecoDaFoto("estudio", "remessa_frente")} alt="" width={789} height={684} decoding="async" />
                  <div className="passos-caixa-fechada">
                    <img src={enderecoDaFoto("estudio", "remessa_fechada")} alt="" width={789} height={684} decoding="async" />
                    <div className="passos-etiqueta"><b>{nome}</b><i /><i /><i /></div>
                  </div>
                </>
              ) : null}
            </div>
            <div className="passos-opcoes" role="group" aria-label="Trocar a estampa da caneca" inert={passo !== 0}>
              {combinacoes.map((c, i) => (
                <button key={c.estampa.id} type="button" aria-label={c.estampa.nome} aria-pressed={i === escolhida} onClick={() => { setAnda(false); setEscolhida(i); }}>
                  <span style={{ backgroundImage: `url("${c.estampa.miniatura}")` }} />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
