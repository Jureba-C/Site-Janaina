import { useEffect, useRef, useState } from "react";
import { pecasComVerso } from "../compartilhado";
import { svgComoImagem } from "../estado/arteEmImagem";
import { urlDaFotoEnviada } from "../estado/fotos";
import type { Escolhas, EstampaPublica, Loja, Produto } from "../tipos";
import { Folhas, RamoDeIpe } from "./Enfeites";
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
  const legenda = nome ? `feita para ${nome}` : "feita para você";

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
        <Icone nome="envio" tamanho={20} /><span>Mandar a prévia para alguém</span>
      </button>
      {aberta ? (
        <dialog ref={janela} className="janela-previa" aria-labelledby="titulo-mandar" onClose={() => setAberta(false)} onClick={e => { if (e.target === janela.current) janela.current?.close(); }}>
          <div className="janela-previa-dentro">
            <header>
              <h2 id="titulo-mandar">{pronta ? "Sua prévia está pronta" : "Montando sua prévia"}</h2>
              <button type="button" className="botao-icone" onClick={() => janela.current?.close()} aria-label="Fechar"><Icone nome="fechar" /></button>
            </header>
            <div className="janela-previa-imagem">
              {pronta ? <img src={pronta.url} width={LARGURA} height={ALTURA} alt={`Prévia de ${produto.nome}, ${legenda}`} /> : null}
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
            <rect width={LARGURA} height={ALTURA} fill="#F6E1DE" />
            <rect x="36" y="36" width="1008" height="1848" fill="none" stroke="#DFA1AC" strokeWidth="3" />
            <image href="/img/logo.svg" x="335" y="110" width="410" height="242" />
            <g transform="rotate(12 900 470)"><svg x="812" y="236" width="190" height="353" viewBox="0 0 70 130"><Folhas /></svg></g>
            <g transform="rotate(-2 540 960)">
              <rect x="146" y="492" width="800" height="1000" rx="8" fill="#9E4A18" opacity="0.1" />
              <rect x="136" y="472" width="808" height="1008" rx="8" fill="#9E4A18" opacity="0.08" />
              <rect x="140" y="460" width="800" height="1000" rx="6" fill="#FFFCF8" />
              <rect x="176" y="496" width="728" height="769" fill="#F3EBDF" />
              {peca ? (
                <svg x="176" y="496" width="728" height="769" viewBox="-14 -9 123.7 130.67">
                  <image href="/img/prateleira/cartao_rosa.webp" x="-22" y="-9" width="139" height="131" preserveAspectRatio="xMidYMax slice" />
                  <image href={imagemDaPeca(verso ? "verso" : "larga", peca)} x={anda} y="0" width="150" height="130" />
                  <g transform={`translate(${anda} 0)`} style={{ mixBlendMode: misturaDaArte(peca, coresDaPeca(produto.config, escolhas, true).tinta) }}>
                    <ArteNaPeca peca={peca} config={produto.config} escolhas={escolhas} lado={lado} aquecida urlDaFoto={urlDaFotoEnviada} estampa={estampa} medir={medir} />
                  </g>
                </svg>
              ) : (
                <svg x="176" y="496" width="728" height="769" viewBox="0 0 360 380">
                  <PecaSvg config={produto.config} escolhas={escolhas} lado={lado} aquecida urlDaFoto={urlDaFotoEnviada} estampa={estampa} medir={medir} />
                </svg>
              )}
              <text x="560" y="1390" textAnchor="middle" fontFamily="Allura" fontSize={Math.min(98, 1560 / legenda.length)} fill="#9E4A18">{legenda}</text>
              <g transform="rotate(-3 540 462)">
                <rect x="410" y="404" width="260" height="70" fill="#E9B9C0" opacity="0.9" />
                {[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${420 + i * 42} 474l22-70h18l-22 70z`} fill="#FFFCF8" opacity="0.4" />)}
              </g>
            </g>
            <g transform="rotate(-14 180 1440)"><svg x="40" y="1296" width="180" height="292" viewBox="0 0 80 130"><RamoDeIpe /></svg></g>
            <text x="540" y="1668" textAnchor="middle" fontFamily="Fraunces" fontWeight="700" fontSize={Math.min(58, 1500 / produto.nome.length)} fill="#323230">{produto.nome}</text>
            <text x="540" y="1746" textAnchor="middle" fontFamily="Josefin Sans" fontWeight="600" fontSize="44" fill="#9E4A18">@{loja.instagram.replace(/^@/, "")}</text>
            <text x="540" y="1808" textAnchor="middle" fontFamily="Josefin Sans" fontSize="30" fill="#6B4A36">prévia ilustrativa</text>
          </svg>
        </dialog>
      ) : null}
    </>
  );
}
