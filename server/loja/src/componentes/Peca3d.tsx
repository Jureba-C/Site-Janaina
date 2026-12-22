import { useId, type CSSProperties, type ReactNode } from "react";
import { pecaEm3d, pecasComVerso } from "../compartilhado";
import { useNome } from "../estado/nome";
import { Arte, ArteCurva, EstampaCurva, PecaSvg, coresDaPeca, geometria, medidasDaEstampa, type PropsPeca } from "./Previa";
import type { ConfigProduto, Escolhas } from "../tipos";

export const CENAS = {
  bannerD: [11.2, 3.75, 3.25], bannerM: [3.8, 4.6, 2.95], pedidoD: [6.6, 7.6, 2.72], pedidoM: [4.1, 8, 2.72],
  trio: [6.4, 3.8, 3.3], cartao: [2.9, 2.75, 2.38], palco: [4.1, 3.56, 3.05],
} as const;

export type NomeDaCena = keyof typeof CENAS;
export type Posicao = readonly [centro: number, escala: number, frente?: number];

const DESCE_NA_FRENTE = Math.sin((12 * Math.PI) / 180);

function lugarNaCena(cena: NomeDaCena, [centro, escala, frente = 0]: Posicao): [string, string, string] {
  const [largura, altura, base] = CENAS[cena];
  const w = (3.945 * escala) / largura;
  return [centro - (w * 0.55) / 1.5, (base - 2.4985 * escala + frente * DESCE_NA_FRENTE) / altura, w].map(v => `${(v * 100).toFixed(2)}%`) as [string, string, string];
}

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
    { arco: "M24.6 33.3A25.8 5.3 0 0 0 76.2 33.3", largura: 44, letra: 19 },
    { arco: "M24.6 72.9A25.8 5.3 0 0 0 76.2 72.9", largura: 44, letra: 19 },
  ],
  "azulejo": [{ posicao: "translate(55 57) skewY(3.9) scale(.95 .98)", largura: 54, letra: 25 }],
  "garrafa-inox": [NA_GARRAFA],
  "garrafa-rosa": [NA_GARRAFA],
  "copo": [{ arco: "M34.5 65A20.5 4.2 0 0 0 75.5 65", largura: 38, letra: 20 }],
  "chopp": [{ arco: "M23 65A24 4.9 0 0 0 71 65", largura: 42, letra: 22 }],
  "botton": [{ posicao: "translate(55 71)", largura: 50, letra: 24 }],
  "presente": [],
  "buque": [],
  "ipe-amarelo": [],
  "ipe-rosa": [],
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

export function NomeNaPeca({ peca, nome }: { peca: string; nome: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const linhas = emLinhas(nome);
  const letras = Math.max(...linhas.map(larguraEmLetras));
  return (
    <svg className="nome-na-peca" viewBox="0 0 150 130" aria-hidden="true" focusable="false">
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

export const imagemDaPeca = (modo: "larga" | "estreita" | "mini" | "verso", peca: string) => `/img/prateleira/${modo}-${peca}.webp`;

interface Lugar {
  peca: string;
  cena: NomeDaCena;
  em: Posicao;
  noCelular?: { cena: NomeDaCena; em: Posicao };
  classe?: string;
  rotulo?: string;
  children?: ReactNode;
}

export function LugarNaCena({ peca, cena, em, noCelular, classe = "", rotulo, children }: Lugar) {
  const [x, y, w] = lugarNaCena(cena, em);
  const [xm, ym, wm] = noCelular ? lugarNaCena(noCelular.cena, noCelular.em) : [x, y, w];
  const estilo = { "--x": x, "--y": y, "--w": w, "--xm": xm, "--ym": ym, "--wm": wm } as CSSProperties;
  return <span className={`peca3d${classe ? ` ${classe}` : ""}`} style={estilo} data-peca={peca} role={rotulo ? "img" : undefined} aria-label={rotulo}>{children}</span>;
}

export function Peca({ modo = "mini", tamanhos, prioridade = false, children, ...lugar }: Lugar & {
  modo?: "mini" | "larga" | "verso";
  tamanhos?: string;
  prioridade?: boolean;
}) {
  const { peca } = lugar;
  const conjunto = modo === "larga" ? `${imagemDaPeca("mini", peca)} 560w, ${imagemDaPeca("larga", peca)} 789w` : undefined;
  return (
    <LugarNaCena {...lugar}>
      <img src={imagemDaPeca(modo, peca)} srcSet={conjunto} sizes={conjunto ? tamanhos : undefined} alt="" width={789} height={684} loading={prioridade ? "eager" : "lazy"} decoding="async" />
      {children}
    </LugarNaCena>
  );
}

interface NoCilindro { cx: number; cy: number; raio: number; queda: number; perfil: [number, number][] }
interface NaFace { matriz: string; largura: number; altura: number; canto: number }
type Corpo = NoCilindro[] | NaFace;

const PERFIL_DA_CANECA: [number, number][] = [[23, 30.7], [84, 30.9], [89, 30.4], [93, 29], [96.2, 26.4], [99, 18], [100.4, 6]];
const CORPOS: Record<string, Corpo> = {
  "caneca": [{ cx: 45, cy: 64.5, raio: 31, queda: 6.4, perfil: PERFIL_DA_CANECA }],
  "caneca-coracao": [{ cx: 43, cy: 64.5, raio: 31, queda: 6.4, perfil: PERFIL_DA_CANECA }],
  "vidro": [{ cx: 46.9, cy: 66, raio: 25.8, queda: 5.3, perfil: [[28.5, 26.1], [90, 25.4], [94, 24.5], [96.5, 21.5], [98.5, 15.5], [99.6, 5]] }],
  "xicara": [{ cx: 50, cy: 73, raio: 27.6, queda: 5.8, perfil: [[50.5, 29.1], [60.8, 28.5], [71.7, 27], [77, 25.9], [82, 23.8], [86, 20.5], [89, 14]] }],
  "torre": [
    { cx: 50.4, cy: 36.5, raio: 25.8, queda: 5.3, perfil: [[15, 26.9], [27, 26], [36, 24.6], [42, 21.5], [47, 14]] },
    { cx: 50.4, cy: 76, raio: 25.8, queda: 5.3, perfil: [[55, 26.9], [71.5, 25.3], [80, 22.8], [86, 15]] },
  ],
  "garrafa": [{ cx: 55, cy: 68, raio: 18.4, queda: 3.8, perfil: [[41, 18.4], [92, 18.3], [95, 16.5], [97, 13.5], [98.1, 6]] }],
  "copo": [{ cx: 55, cy: 67, raio: 21.4, queda: 4.3, perfil: [[35, 23.6], [52, 21.8], [70, 20.8], [89, 19.3], [94, 18.4], [97, 13.5], [98.3, 6]] }],
  "chopp": [{ cx: 46.9, cy: 62, raio: 25.4, queda: 5.1, perfil: [[24.5, 25.8], [83, 25.5], [92, 25.3], [95.6, 23.5], [98.5, 15.5], [99.6, 5]] }],
  "mason": [{ cx: 46.9, cy: 70, raio: 23.3, queda: 4.8, perfil: [[43, 22.6], [52, 23.4], [89, 23.3], [94, 22], [97.5, 15.3], [98.9, 6]] }],
  "cerveja": [{ cx: 55, cy: 58, raio: 19.6, queda: 4, perfil: [[20, 21.4], [48, 20.1], [64, 18.3], [81, 17], [93.7, 16.4], [96.6, 12.3], [97.9, 5]] }],
  "whisky": [{ cx: 55, cy: 76, raio: 26, queda: 5.4, perfil: [[48, 26.6], [71, 26], [94, 25], [97, 21.5], [99, 13]] }],
  "termico": [{ cx: 55, cy: 62, raio: 18.5, queda: 3.8, perfil: [[33, 20.8], [52, 18.3], [70, 16.7], [88.6, 15.9], [93.2, 15.5], [96.4, 12], [97.7, 5]] }],
  "azulejo": { matriz: "matrix(1 .069 -.044 1 55.1 53.4)", largura: 60.4, altura: 60.4, canto: 1 },
  "botton": { matriz: "translate(55 64.5)", largura: 59, altura: 59, canto: 29.5 },
  "chaveiro": { matriz: "translate(55 69.6)", largura: 45, altura: 45, canto: 2 },
  "placa": { matriz: "translate(55 57.3)", largura: 77, altura: 52.6, canto: 1.5 },
  "mdf": { matriz: "translate(49 81) skewY(3)", largura: 58, altura: 30, canto: 0 },
  "presente": { matriz: "translate(50 82) skewY(3)", largura: 44, altura: 24, canto: 0 },
  "ipe-amarelo": { matriz: "translate(55 92.5)", largura: 30, altura: 9, canto: 0 },
  "buque": { matriz: "translate(55 66)", largura: 26, altura: 12, canto: 0 },
};

function corpoDaPeca(peca: string): Corpo {
  return CORPOS[peca] ?? CORPOS[peca.split("-")[0]] ?? CORPOS.caneca;
}

function contorno({ cx, cy, queda, perfil }: NoCilindro, escala: number): string {
  const p = (x: number, y: number) => `${((x - cx) / escala).toFixed(1)} ${((y - cy) / escala).toFixed(1)}`;
  const [[topo, boca], ...resto] = perfil;
  const desce = resto.map(([y, m]) => `L${p(cx + m, y)}`).join("");
  const sobe = [...resto].reverse().map(([y, m]) => `L${p(cx - m, y)}`).join("");
  return `M${p(cx - boca, topo)}A${(boca / escala).toFixed(1)} ${(queda / escala).toFixed(1)} 0 0 0 ${p(cx + boca, topo)}${desce}${sobe}Z`;
}

export function pecaDoProduto(nome: string, config: ConfigProduto, escolhas: Escolhas, aquecida: boolean): string | null {
  const cores = coresDaPeca(config, escolhas, aquecida);
  return pecaEm3d({ nome, molde: config.molde, formato: config.formato, corPeca: cores.peca, corAlca: cores.alca });
}

type PropsArteNaPeca = Omit<PropsPeca, "urlDaFotoDoMolde" | "comArte" | "noEstudio"> & { peca: string };

export function misturaDaArte(peca: string, tinta: string): CSSProperties["mixBlendMode"] {
  return tinta === "#F6F1EA" || peca === "ipe-amarelo" ? "normal" : "multiply";
}

export function ArteNaPeca({ peca, config, escolhas, lado, aquecida, urlDaFoto, medir, fotoSelecionada, aoTocarFoto, exemplos = true, fatias = 28, estampa = null }: PropsArteNaPeca) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const cores = coresDaPeca(config, escolhas, aquecida);
  const fria = config.magica && !aquecida;
  const { frenteDaArte: area } = geometria(config.molde, config, cores, lado, id, null);
  const comArte = config.personalizacao.ativa && area.largura > 0;
  const corpo = corpoDaPeca(peca);
  const lugares = Array.isArray(corpo) ? corpo : [corpo];
  if (fria) {
    const { cx, cy } = Array.isArray(corpo) ? corpo[corpo.length - 1] : { cx: 55, cy: 60 };
    return comArte ? (
      <text x={lado === "verso" ? 110 - cx : cx} y={cy - 2} textAnchor="middle" fill="#F6F1EA" opacity={0.85} fontFamily="Josefin Sans, sans-serif" fontSize={3.5} letterSpacing="0.14em">
        A ARTE APARECE<tspan x={lado === "verso" ? 110 - cx : cx} dy={5.4}>COM O CALOR</tspan>
      </text>
    ) : null;
  }
  const tinta = peca === "ipe-amarelo" ? "#F6F1EA" : config.molde === "copo" ? "#2E2A28" : cores.tinta;
  const arte = (k: number) => comArte ? (
    <Arte config={config} escolhas={escolhas} lado={lado} largura={area.largura} altura={area.altura} tinta={tinta} urlDaFoto={urlDaFoto} medir={medir} idBase={`${id}-a${k}`} fotoSelecionada={fotoSelecionada} aoTocarFoto={aoTocarFoto} exemplos={exemplos} comContorno={Boolean(estampa)} />
  ) : null;
  const chave = `${escolhas.personalizacao.arte}-${escolhas.personalizacao.letra}`;
  return (
    <>
      {lugares.map((l, k) => {
        if ("matriz" in l) {
          const escala = Math.min((l.largura * 0.88) / (area.largura || 1), (l.altura * 0.9) / (area.altura || 1));
          return (
            <g key={k} transform={l.matriz}>
              {estampa ? (
                <>
                  <defs><clipPath id={`${id}-face`}><rect x={-l.largura / 2} y={-l.altura / 2} width={l.largura} height={l.altura} rx={l.canto} /></clipPath></defs>
                  <image href={estampa.textura} x={-l.largura / 2} y={-l.altura / 2} width={l.largura} height={l.altura} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}-face)`} />
                </>
              ) : null}
              <g key={chave} className="arte-entra" transform={`scale(${escala.toFixed(4)})`}>{arte(k)}</g>
            </g>
          );
        }
        const raio = area.raio ?? 110;
        const escala = l.raio / raio;
        const queda = l.queda / escala;
        const base = l.perfil[l.perfil.length - 1][0];
        const altura = (2 * Math.max(l.cy - l.perfil[0][0] - l.queda, base - l.cy)) / escala;
        const centro = lado === "verso" && pecasComVerso.includes(peca) ? 110 - l.cx : l.cx;
        return (
          <g key={k} transform={`translate(${centro} ${l.cy}) scale(${escala.toFixed(4)})`}>
            {estampa ? <EstampaCurva superficie={{ forma: contorno(l, escala), cx: 0, cy: 0, raio, altura, luz: null }} estampa={estampa} medidas={{ ...medidasDaEstampa(estampa, config.molde, lado, raio, altura), queda }} idBase={`${id}-e${k}`} fatias={Math.max(fatias, 24)} /> : null}
            {comArte ? <g key={chave} className="arte-entra">{aoTocarFoto ? arte(k) : <ArteCurva id={`${id}-c${k}`} raio={raio} largura={area.largura} fatias={fatias} queda={queda}>{arte(k)}</ArteCurva>}</g> : null}
          </g>
        );
      })}
    </>
  );
}

export function PecaDoProduto({ nome, rotulo, cena, em, modo, classe, prioridade, tamanhos, ...arte }: Omit<PropsArteNaPeca, "peca"> & {
  nome: string;
  rotulo?: string;
  cena: NomeDaCena;
  em?: Posicao;
  modo?: "mini" | "larga";
  classe?: string;
  prioridade?: boolean;
  tamanhos?: string;
}) {
  const peca = pecaDoProduto(nome, arte.config, arte.escolhas, arte.aquecida);
  if (!peca) return null;
  const verso = arte.lado === "verso" && pecasComVerso.includes(peca);
  const tinta = coresDaPeca(arte.config, arte.escolhas, arte.aquecida).tinta;
  return (
    <Peca peca={peca} cena={cena} em={em ?? [verso ? 0.53 : 0.47, peca === "torre" ? 0.74 : /^(garrafa|copo|cerveja)/.test(peca) ? 0.88 : 0.85]} modo={verso ? "verso" : modo} classe={classe} prioridade={prioridade} tamanhos={tamanhos} rotulo={rotulo}>
      <svg viewBox="0 0 150 130" style={{ mixBlendMode: misturaDaArte(peca, tinta) }} aria-hidden={rotulo ? undefined : true}>
        <ArteNaPeca peca={peca} {...arte} />
      </svg>
    </Peca>
  );
}

export function CenaPequena({ parede = "rosa", nome, ...arte }: Omit<PropsArteNaPeca, "peca"> & { parede?: "rosa" | "creme"; nome: string }) {
  if (!pecaDoProduto(nome, arte.config, arte.escolhas, arte.aquecida)) {
    return <svg className="ilustracao-peca" viewBox="0 0 360 380" aria-hidden="true"><PecaSvg {...arte} /></svg>;
  }
  return (
    <span className="cena cena-cartao">
      <img className="cena-fundo" src={`/img/prateleira/cartao_${parede}.webp`} alt="" width={638} height={605} loading="lazy" decoding="async" />
      <PecaDoProduto nome={nome} cena="cartao" {...arte} />
    </span>
  );
}

export function CenaVazia() {
  const nome = useNome() || "Seu nome";
  return (
    <span className="cena cena-cartao cena-vazia" aria-hidden="true">
      <img className="cena-fundo" src="/img/prateleira/cartao_rosa.webp" alt="" width={638} height={605} loading="lazy" decoding="async" />
      <Peca peca="caneca-rosa" cena="cartao" em={[0.47, 0.85]}><NomeNaPeca peca="caneca-rosa" nome={nome} /></Peca>
    </span>
  );
}

export function ParedeAteOFim({ larga, estreita, corte = 899 }: { larga: string; estreita: string; corte?: 759 | 899 }) {
  return (
    <>
      {["cena-comeco", "cena-fim"].map(classe => (
        <picture key={classe} className={classe}>
          <source media={`(max-width: ${corte}px)`} srcSet={`/img/prateleira/${estreita}.webp`} />
          <img src={`/img/prateleira/${larga}.webp`} alt="" loading="lazy" decoding="async" />
        </picture>
      ))}
    </>
  );
}
