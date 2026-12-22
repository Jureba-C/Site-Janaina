import { useDeferredValue, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { dinheiro, linkWhatsApp } from "../compartilhado";
import { useNome } from "../estado/nome";
import { animarPrateleira, decodificar } from "../estado/prateleira";
import type { Loja, Ocasiao } from "../tipos";
import { recorteCirculo } from "./Enfeites";
import { Icone } from "./Icone";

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

interface LugarDoNome { arco?: string; posicao?: string; largura: number; letra: number; claro?: boolean }

const NA_CANECA: LugarDoNome = { arco: "M14 58.5A31 6.4 0 0 0 76 58.5", largura: 54, letra: 25 };
const NA_XICARA: LugarDoNome = { arco: "M22 71A28 5.8 0 0 0 78 71", largura: 48, letra: 21 };
const NA_GARRAFA: LugarDoNome = { arco: "M36.5 67A18.5 3.8 0 0 0 73.5 67", largura: 34, letra: 19 };

const LUGARES: Record<string, LugarDoNome[]> = {
  "caneca-preta": [{ ...NA_CANECA, claro: true }],
  "caneca-coracao": [{ ...NA_CANECA, arco: "M12 58.5A31 6.4 0 0 0 74 58.5" }],
  "xicara": [NA_XICARA],
  "xicara-branca": [NA_XICARA],
  "xicara-marrom": [{ ...NA_XICARA, claro: true }],
  "torre": [
    { arco: "M24.6 33.3A25.8 5.3 0 0 0 76.200 33.300", largura: 44, letra: 19 },
    { arco: "M24.6 72.9A25.8 5.3 0 0 0 76.200 72.900", largura: 44, letra: 19 },
  ],
  "azulejo": [{ posicao: "translate(55 57) skewY(3.9) scale(.95 .98)", largura: 54, letra: 25 }],
  "garrafa-inox": [NA_GARRAFA],
  "garrafa-rosa": [NA_GARRAFA],
  "copo": [{ arco: "M34.5 65A20.5 4.2 0 0 0 75.500 65", largura: 38, letra: 20 }],
  "chopp": [{ arco: "M23 65A24 4.900 0 0 0 71 65", largura: 42, letra: 22 }],
  "botton": [{ posicao: "translate(55 71)", largura: 50, letra: 24 }],
};

function emLinhas(nome: string): string[] {
  const palavras = nome.split(" ");
  if (nome.length <= 10 || palavras.length < 2) return [nome];
  const cortes = palavras.slice(1).map((_, i) => [palavras.slice(0, i + 1).join(" "), palavras.slice(i + 1).join(" ")]);
  return cortes.reduce((melhor, corte) => (Math.max(...corte.map(l => l.length)) < Math.max(...melhor.map(l => l.length)) ? corte : melhor));
}

function larguraEmLetras(linha: string): number {
  return Array.from(linha).reduce((soma, letra) => soma + (/[MW]/.test(letra) ? 2.6 : /[mw]/.test(letra) ? 1.7 : /\p{Lu}/u.test(letra) ? 1.7 : /[iljt' ]/.test(letra) ? 0.75 : 1), 0);
}

function NomeNaPeca({ peca, nome }: { peca: string; nome: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const linhas = emLinhas(nome);
  const letras = Math.max(...linhas.map(larguraEmLetras));
  return (
    <svg viewBox="0 0 150 130" aria-hidden="true" focusable="false">
      {(LUGARES[peca] ?? [NA_CANECA]).map((lugar, k) => {
        const tamanho = Math.min(lugar.letra, lugar.largura / (letras * 0.4));
        return (
          <g key={k} className={lugar.claro ? "pr-nome pr-nome-claro" : "pr-nome"} transform={lugar.posicao} style={{ fontSize: `${tamanho.toFixed(2)}px` }}>
            {lugar.arco ? <path id={`${id}-${k}`} d={lugar.arco} fill="none" /> : null}
            {linhas.map((linha, i) => {
              const desce = (i - (linhas.length - 1) / 2) * tamanho * 0.95 - (linhas.length > 1 ? tamanho * 0.12 : 0);
              return (
                <text key={i} transform={`translate(0 ${desce.toFixed(2)})`}>
                  {lugar.arco ? <textPath href={`#${id}-${k}`} startOffset="50%">{linha}</textPath> : linha}
                </text>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

const imagemDaPeca = (modo: "larga" | "estreita", peca: string) => `/img/prateleira/${modo}-${peca}.webp`;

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
    const modo = window.matchMedia("(max-width: 899px)").matches ? "estreita" : "larga";
    await decodificar(ocasiao.ideias.map(ideia => Object.assign(new Image(), { src: imagemDaPeca(modo, ideia.peca) })));
    if (pedida.current !== ocasiao.slug) return;
    trocou.current = true;
    setMostrada(ocasiao.slug);
  };

  return (
    <section className="secao envolve" aria-labelledby="momentos">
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
        <picture className="pr-fundo">
          <source media="(max-width: 899px)" srcSet="/img/prateleira/estreita.webp" width={1080} height={1620} />
          <img src="/img/prateleira/larga.webp" alt="" width={2464} height={1680} loading="lazy" decoding="async" />
        </picture>
        <p className="pr-titulo cursiva" aria-live="polite" style={{ ["--letras" as string]: atual.para.length }}>{atual.para}</p>
        <div className="pr-grade" key={atual.slug} style={{ ["--ideias" as string]: atual.ideias.length }}>
          {atual.ideias.map(({ peca, cor, produto }) => (
            <a key={produto.id} className="pr-item" href={cor ? `${produto.endereco}?cor=${cor}` : produto.endereco}>
              <span className="pr-peca">
                <picture>
                  <source media="(max-width: 899px)" srcSet={imagemDaPeca("estreita", peca)} />
                  <img src={imagemDaPeca("larga", peca)} alt="" width={789} height={684} loading="lazy" decoding="async" />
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
