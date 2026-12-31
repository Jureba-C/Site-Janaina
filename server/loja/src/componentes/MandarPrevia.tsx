import { useEffect, useRef, useState } from "react";
import { enderecoDaFoto, pecasComVerso } from "../compartilhado";
import { svgComoImagem } from "../estado/arteEmImagem";
import { urlDaFotoEnviada } from "../estado/fotos";
import type { Escolhas, EstampaPublica, Loja, Produto } from "../tipos";
import { Icone } from "./Icone";
import { ArteNaPeca, imagemDaPeca, misturaDaArte, pecaDoProduto } from "./Peca3d";
import { eixoDaPeca } from "../modelo/formas";
import { PecaSvg, coresDaPeca, useMedirTexto, type Lado } from "./Previa";

const LARGURA = 1080;
const ALTURA = 1920;

async function gerarImagem(svg: SVGSVGElement): Promise<File> {
  await document.fonts?.ready;
  const imagem = await svgComoImagem(svg, LARGURA, ALTURA);
  const tela = document.createElement("canvas");
  tela.width = LARGURA;
  tela.height = ALTURA;
  const contexto = tela.getContext("2d");
  if (!contexto) throw new Error("sem canvas");
  contexto.drawImage(imagem, 0, 0, LARGURA, ALTURA);
  await new Promise(pronto => setTimeout(pronto, 120));
  contexto.drawImage(imagem, 0, 0, LARGURA, ALTURA);
  const blob = await new Promise<Blob | null>(pronto => tela.toBlob(pronto, "image/jpeg", 0.92));
  if (!blob) throw new Error("a imagem não saiu");
  return new File([blob], "previa-arte-canecas.jpg", { type: "image/jpeg" });
}

function podeCompartilhar(arquivo: File): boolean {
  return Boolean(navigator.canShare?.({ files: [arquivo] }));
}

export function MandarPrevia({ produto, escolhas, lado, estampa, loja }: {
  produto: Produto;
  escolhas: Escolhas;
  lado: Lado;
  estampa: EstampaPublica | null;
  loja: Loja;
}) {
  const [aberta, setAberta] = useState(false);
  const [pronta, setPronta] = useState<{ arquivo: File; url: string; compartilha: boolean } | null>(null);
  const [erro, setErro] = useState("");
  const janela = useRef<HTMLDialogElement>(null);
  const cartaz = useRef<SVGSVGElement>(null);
  const medir = useMedirTexto();
  const peca = pecaDoProduto(produto.nome, produto.config, escolhas, true);
  const verso = Boolean(peca && lado === "verso" && pecasComVerso.includes(peca.split("~")[0]));
  const anda = 47.85 - 55 - (verso ? -1 : 1) * (100 * eixoDaPeca(peca ?? "") + (/coracao/.test(peca ?? "") ? 9 : 0));
  const nome = escolhas.personalizacao.nome?.trim();
  const legenda = nome ? `Feita para ${nome}` : "Feita para você";

  useEffect(() => {
    if (!aberta) return;
    let vale = true;
    let url = "";
    janela.current?.showModal();
    gerarImagem(cartaz.current!).then(arquivo => {
      if (!vale) return;
      url = URL.createObjectURL(arquivo);
      setPronta({ arquivo, url, compartilha: podeCompartilhar(arquivo) });
    }).catch(() => { if (vale) setErro("Não deu para montar a imagem agora. Mande o link pelo WhatsApp ou tente de novo."); });
    return () => {
      vale = false;
      if (url) URL.revokeObjectURL(url);
      setPronta(null);
      setErro("");
    };
  }, [aberta]);

  async function compartilhar() {
    if (!pronta) return;
    try {
      await navigator.share({ files: [pronta.arquivo] });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setPronta({ ...pronta, compartilha: false });
    }
  }

  const endereco = aberta ? `${window.location.origin}${produto.endereco}` : "";

  return (
    <>
      <button type="button" className="mandar-previa" onClick={() => setAberta(true)}>
        <Icone nome="envio" tamanho={20} /><span>Mandar a prévia</span>
      </button>
      {aberta ? (
        <dialog ref={janela} className="janela-previa" aria-labelledby="titulo-mandar" onClose={() => setAberta(false)} onClick={e => { if (e.target === janela.current) janela.current?.close(); }}>
          <div className="janela-previa-dentro">
            <header>
              <h2 id="titulo-mandar">{pronta ? "Sua prévia está pronta" : "Montando sua prévia"}</h2>
              <button type="button" className="botao-icone" onClick={() => janela.current?.close()} aria-label="Fechar"><Icone nome="fechar" /></button>
            </header>
            <div className="janela-previa-imagem">
              {pronta ? <img src={pronta.url} width={LARGURA} height={ALTURA} alt={`Prévia de ${produto.nome}. ${legenda}`} /> : null}
            </div>
            <p className="janela-previa-erro" role="alert">{erro}</p>
            {pronta?.compartilha ? <button type="button" className="botao botao-cheio" onClick={compartilhar}><Icone nome="envio" tamanho={20} />Compartilhar</button> : null}
            {pronta && !pronta.compartilha ? <a className="botao botao-cheio" href={pronta.url} download={pronta.arquivo.name}>Salvar imagem</a> : null}
            {pronta && !pronta.compartilha ? <p className="janela-previa-dica">Se não salvar, segure o dedo na imagem.</p> : null}
            {erro || (pronta && !pronta.compartilha) ? (
              <a className="pedir-whatsapp" href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Olha que lindo: ${produto.nome}\n${endereco}`)}`} target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" tamanho={20} /><span>Mandar o link no WhatsApp</span></a>
            ) : null}
          </div>
          <svg ref={cartaz} viewBox={`0 0 ${LARGURA} ${ALTURA}`} style={{ display: "none" }} aria-hidden="true">
            <rect width={LARGURA} height={ALTURA} fill="#DCDCDB" />
            {peca ? (
              <svg width={LARGURA} height={ALTURA} viewBox="-14 -47 123.7 219.9">
                <image href={enderecoDaFoto("prateleira", "cartao_cinza")} x="-22" y="-212" width="139" height="385" preserveAspectRatio="xMidYMax slice" />
                <image href={imagemDaPeca(verso ? "verso" : "larga", peca)} x={anda} y="0" width="150" height="130" />
                <g transform={`translate(${anda} 0)`} style={{ mixBlendMode: misturaDaArte(peca, coresDaPeca(produto.config, escolhas, true).tinta, Boolean(estampa)) }}>
                  <ArteNaPeca peca={peca} config={produto.config} escolhas={escolhas} lado={lado} aquecida urlDaFoto={urlDaFotoEnviada} estampa={estampa} medir={medir} />
                </g>
              </svg>
            ) : (
              <svg x="140" y="420" width="800" height="844" viewBox="0 0 360 380">
                <PecaSvg config={produto.config} escolhas={escolhas} lado={lado} aquecida urlDaFoto={urlDaFotoEnviada} estampa={estampa} medir={medir} />
              </svg>
            )}
            <image href="/img/logo.svg" x="365" y="110" width="350" height="207" />
            <text x="540" y="1500" textAnchor="middle" fontFamily="Archivo" fontWeight="740" fontSize={Math.min(92, 1560 / legenda.length)} letterSpacing="-1.5" fill="#151515">{legenda}</text>
            <text x="540" y="1580" textAnchor="middle" fontFamily="Figtree" fontWeight="500" fontSize={Math.min(44, 1700 / produto.nome.length)} fill="#4B4A47">{produto.nome}</text>
            <text x="540" y="1760" textAnchor="middle" fontFamily="Figtree" fontWeight="700" fontSize="44" fill="#151515">@{loja.instagram.replace(/^@/, "")}</text>
            <text x="540" y="1816" textAnchor="middle" fontFamily="Figtree" fontWeight="500" fontSize="28" fill="#5C5B58">prévia ilustrativa</text>
          </svg>
        </dialog>
      ) : null}
    </>
  );
}
