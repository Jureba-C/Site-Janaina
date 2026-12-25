import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from "react";
import { dinheiro, linkWhatsApp } from "../compartilhado";
import { borrao } from "../estado/borrao";
import { useNome } from "../estado/nome";
import { animarPrateleira, decodificar, sairPrateleira, voltarPrateleira } from "../estado/prateleira";
import { movimentoReduzido } from "../estado/revelar";
import type { Loja, Ocasiao } from "../tipos";
import { recorteCirculo } from "./Enfeites";
import { Icone } from "./Icone";
import { NomeNaPeca, ParedeAteOFim, imagemDaPeca } from "./Peca3d";

const GIROS = [-2, 1.5, -1, 2, -1.5];

const DESENHO_DA_OCASIAO: Record<string, string> = {
  "casamento": "M4 14a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M10 14a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M9 6l1.5-2.5h3L15 6",
  "padrinhos": "M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20M12 7.5c-4 0-5-4-2.500-4S12 7.500 12 7.500s0-4 2.500-4 1.500 4-2.500 4",
  "dia-das-maes": "M12 21v-8M7 5c0 4 2 7 5 8 3-1 5-4 5-8l-2.5 2L12 4 9.5 7zM12 17c-2 0-4-1-5-3M12 18c2 0 4-1 5-3",
  "dia-dos-pais": "M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5v3M12.5 3.5v3",
  "professores": "M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z",
  "empresas": "M3 8h18v11H3zM9 8V5h6v3M3 13h18",
  "aniversario": "M4 21h16M5 21v-8h14v8M5 16c2 1 3-1 4.7 0s3 1 4.6 0 3-1 4.7 0M12 13V9M12 6.5V6",
  "namorados": "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
};

export function PresenteGuiado({ ocasioes, loja }: { ocasioes: Ocasiao[]; loja: Loja }) {
  const inicial = ocasioes.find(o => o.slug === "dia-das-maes") ?? ocasioes[0];
  const [escolhida, setEscolhida] = useState(inicial?.slug ?? "");
  const [mostrada, setMostrada] = useState(inicial?.slug ?? "");
  const nome = useDeferredValue(useNome());
  const cenario = useRef<HTMLDivElement>(null);
  const adesivos = useRef<HTMLUListElement>(null);
  const pedida = useRef(escolhida);
  const trocou = useRef(false);
  const atual = ocasioes.find(o => o.slug === mostrada) ?? inicial;

  useLayoutEffect(() => (cenario.current ? animarPrateleira(cenario.current, trocou.current) : undefined), [mostrada]);

  useEffect(() => {
    const apontar = () => {
      const alvo = adesivos.current?.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
      const caixa = cenario.current?.getBoundingClientRect();
      if (alvo && caixa) cenario.current?.style.setProperty("--ponta", `${alvo.left + alvo.width / 2 - caixa.left}px`);
    };
    apontar();
    addEventListener("resize", apontar);
    return () => removeEventListener("resize", apontar);
  }, [escolhida]);

  if (!atual) return null;

  const escolher = async (ocasiao: Ocasiao) => {
    pedida.current = ocasiao.slug;
    setEscolhida(ocasiao.slug);
    cenario.current?.scrollIntoView({ block: "nearest", behavior: movimentoReduzido() ? "auto" : "smooth" });
    if (ocasiao.slug === mostrada) {
      if (cenario.current) voltarPrateleira(cenario.current);
      return;
    }
    const modo = window.matchMedia("(max-width: 899px)").matches ? "estreita" : "larga";
    await decodificar(ocasiao.ideias.map(ideia => Object.assign(new Image(), { src: imagemDaPeca(modo, ideia.peca) })));
    if (pedida.current !== ocasiao.slug) return;
    if (cenario.current) await sairPrateleira(cenario.current);
    if (pedida.current !== ocasiao.slug) return;
    trocou.current = true;
    setMostrada(ocasiao.slug);
  };

  return (
    <section className="secao envolve presente-lado" aria-labelledby="momentos">
      <div className="secao-topo"><h2 id="momentos">Para quem é o presente?</h2></div>
      <ul className="momentos" ref={adesivos}>
        {ocasioes.map((o, i) => (
          <li key={o.slug}>
            <button type="button" aria-pressed={o.slug === escolhida} onClick={() => escolher(o)} style={{ ["--giro" as string]: `${GIROS[i % GIROS.length]}deg`, ["--recorte-circulo" as string]: recorteCirculo(71 + i * 9, 4) }}>
              <span className="momento-adesivo">
                <span className={`momento-circulo${i % 2 ? " momento-creme" : ""}`}>
                  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={DESENHO_DA_OCASIAO[o.slug]} /></svg>
                </span>
              </span>
              <span className="momento-nome">{o.nome}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="pr" ref={cenario}>
        <div className="pr-fundo"><ParedeAteOFim larga="presente_creme" estreita="estreita_creme" /></div>
        <p className="pr-titulo cursiva" aria-live="polite" style={{ ["--letras" as string]: atual.para.length }}>{atual.para}</p>
        <div className="pr-grade" key={atual.slug} style={{ ["--ideias" as string]: atual.ideias.length }}>
          {atual.ideias.map(({ peca, cor, produto }) => (
            <a key={produto.id} className="pr-item" href={cor ? `${produto.endereco}?cor=${cor}` : produto.endereco}>
              <span className="pr-peca">
                <picture>
                  <source media="(max-width: 899px)" srcSet={imagemDaPeca("estreita", peca)} />
                  <img src={imagemDaPeca("larga", peca)} alt="" width={789} height={684} loading="lazy" decoding="async" data-corte={899} style={borrao(`mini-${peca}`, `estreita-${peca}`)} />
                </picture>
                <NomeNaPeca peca={peca} nome={nome || atual.exemplo} />
              </span>
              <span className="pr-cabo">
                <span className="pr-balanco">
                  <i className="pr-fio" />
                  <span className="pr-placa">
                    <i className="pr-papel" /><i className="pr-linha" /><i className="pr-ilhos" />
                    <strong><span>{produto.nome}</span></strong>
                    <em>{produto.aPartirDe ? <small>a partir de </small> : null}{dinheiro(produto.precoMinimo)}</em>
                  </span>
                </span>
              </span>
            </a>
          ))}
        </div>
        <div className="pr-botoes">
          <a className="botao pr-tudo" href={`/categoria/${atual.slug}`}>Ver tudo {atual.para}</a>
          {atual.slug === "empresas" ? <a className="botao pr-orcamento" href={linkWhatsApp(loja.whatsapp, "Olá! Quero um orçamento de brindes para empresa.")} target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" tamanho={20} />Pedir orçamento</a> : null}
        </div>
      </div>
    </section>
  );
}
