import { useId, type CSSProperties, type ReactNode } from "react";
import { enderecoDaFoto, pecaEm3d, pecasComVerso, regras } from "../compartilhado";
import { borrao } from "../estado/borrao";

import { Arte, ArteCurva, EstampaCurva, PecaSvg, coresDaPeca, geometria, medidasDaEstampa, type PropsPeca } from "./Previa";
import type { ConfigProduto, Escolhas } from "../tipos";
import { corposNaTela, eixoDaPeca, escalaDaArte, type CorpoNaTela } from "../modelo/formas";

export const CENAS = {
  muralM: [4.1, 9.6, 2.72], cartao: [2.9, 2.75, 2.38], palco: [4.1, 3.56, 3.05], salao: [14, 6.9, 6.1],
} as const;

export type NomeDaCena = keyof typeof CENAS;
export type Posicao = readonly [centro: number, escala: number, frente?: number];

const DESCE_NA_FRENTE = Math.sin((12 * Math.PI) / 180);

function lugarNaCena(cena: NomeDaCena, [centro, escala, frente = 0]: Posicao): [string, string, string] {
  const [largura, altura, base] = CENAS[cena];
  const w = (3.945 * escala) / largura;
  return [centro - (w * 0.55) / 1.5, (base - 2.4985 * escala + frente * DESCE_NA_FRENTE) / altura, w].map(v => `${(v * 100).toFixed(2)}%`) as [string, string, string];
}

const ALCANCE_DA_ALCA = /coracao/;

export function noCentro(peca: string, cena: NomeDaCena, escala: number, verso = false): Posicao {
  const [largura] = CENAS[cena];
  const cabe = Math.min(escala, (0.46 * largura) / (2.63 * (ALCANCE_DA_ALCA.test(peca) ? 0.69 : 0.56)));
  return [0.5 - ((verso ? -1 : 1) * eixoDaPeca(peca) * 2.63 * cabe) / largura, cabe];
}

interface LugarDoNome { arco?: string; posicao?: string; largura: number; letra: number; claro?: boolean }

const LUGARES: Record<string, LugarDoNome[]> = {
  "azulejo": [{ posicao: "translate(55 57) skewY(3.9) scale(.95 .98)", largura: 54, letra: 25 }],
  "botton": [{ posicao: "translate(55 71)", largura: 50, letra: 24 }],
  "chaveiro": [{ posicao: "translate(55 75)", largura: 38, letra: 20 }],
  "presente": [],
  "buque": [],
  "ipe-amarelo": [],
  "ipe-rosa": [],
};
const ALTAS = /^(garrafa|copo|cerveja|compacta|termica|glitter|bicos|basica|esportiva|mosquetao|infantil|bambu|celular|grande|difusor|termico)/;
const ESCURAS = /^(caneca-preta|magica|colher-magica-\w+|xicara-preta)$/;

function lugaresDoNome(peca: string): LugarDoNome[] {
  const semTom = peca.split("~")[0];
  return LUGARES[semTom] ?? (corposNaTela(peca) ?? []).map(({ cx, cy, raio, queda, altura }) => {
    const letra = Math.min(26, 9 + raio * 0.54, altura * 0.62), y = cy - queda + letra * 0.2;
    return { arco: `M${cx - raio} ${y.toFixed(1)}A${raio.toFixed(1)} ${queda.toFixed(1)} 0 0 0 ${cx + raio} ${y.toFixed(1)}`, largura: raio * 1.72, letra, claro: ESCURAS.test(semTom) };
  });
}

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
      {lugaresDoNome(peca).map((lugar, k) => {
        const tamanho = Math.min(lugar.letra * 0.72, lugar.largura / (letras * 0.62));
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

export const imagemDaPeca = (modo: "larga" | "mini" | "verso", peca: string) => enderecoDaFoto("prateleira", `${modo}-${peca}`);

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
  const estilo = { "--x": x, "--y": y, "--w": w, "--xm": xm, "--ym": ym, "--wm": wm, "--eixo": `${(((50 - parseFloat(x)) / parseFloat(w)) * 100).toFixed(2)}%` } as CSSProperties;
  return <span className={`peca3d${classe ? ` ${classe}` : ""}`} style={estilo} data-peca={peca} role={rotulo ? "img" : undefined} aria-label={rotulo}>{children}</span>;
}

export function Peca({ modo = "mini", tamanhos, prioridade = false, children, ...lugar }: Lugar & {
  modo?: "mini" | "larga" | "verso";
  tamanhos?: string;
  prioridade?: boolean;
}) {
  const { peca } = lugar;
  const conjunto = modo === "larga" ? `${imagemDaPeca("mini", peca)} 560w, ${imagemDaPeca("larga", peca)} 1262w` : undefined;
  return (
    <LugarNaCena {...lugar}>
      <img src={imagemDaPeca(modo, peca)} srcSet={conjunto} sizes={conjunto ? tamanhos : undefined} alt="" width={789} height={684} loading={prioridade ? "eager" : "lazy"} decoding="async" style={modo === "verso" ? undefined : borrao(`mini-${peca}`)} />
      {children}
    </LugarNaCena>
  );
}

interface NaFace { matriz: string; largura: number; altura: number; canto: number }

const FACES: Record<string, NaFace> = {
  "azulejo": { matriz: "matrix(1 .069 -.044 1 55.1 53.4)", largura: 60.4, altura: 60.4, canto: 1 },
  "botton": { matriz: "translate(55 64.5)", largura: 59, altura: 59, canto: 29.5 },
  "abridor": { matriz: "translate(45 69)", largura: 50, altura: 50, canto: 25 },
  "chaveiro": { matriz: "translate(55 69.6)", largura: 45, altura: 45, canto: 2 },
  "chaveiro-borla": { matriz: "translate(55 69.6)", largura: 45, altura: 45, canto: 2 },
  "espelho": { matriz: "translate(45 66.1)", largura: 45, altura: 43, canto: 11 },
  "potinho": { matriz: "translate(55 81.5)", largura: 38, altura: 26, canto: 2 },
  "quebra-24": { matriz: "translate(55 67.4)", largura: 73, altura: 48, canto: 1 },
  "quebra-48": { matriz: "translate(55 64.3)", largura: 73, altura: 54, canto: 1 },
  "quebra-60": { matriz: "translate(55 69.9)", largura: 73, altura: 43, canto: 1 },
  "mousepad-retangular": { matriz: "translate(55 63.1)", largura: 77, altura: 62, canto: 4 },
  "mousepad-apoio": { matriz: "translate(55 48.6)", largura: 54, altura: 44, canto: 4 },
  "mousepad-ergonomico": { matriz: "translate(55 48)", largura: 48, altura: 40, canto: 12 },
  "toalhinha": { matriz: "translate(55 74.6)", largura: 53, altura: 25, canto: 0 },
  "mascara": { matriz: "translate(55 72.6) rotate(-1.7)", largura: 66, altura: 20, canto: 8 },
  "polaroid": { matriz: "matrix(.913 .004 0 1 52.1 55.6)", largura: 57, altura: 57, canto: 0 },
  "cesta": { matriz: "matrix(.971 .0495 0 .978 50.1 85.9)", largura: 76, altura: 18, canto: 0 },
  "aberta": { matriz: "matrix(.98 .041 -.04 1 28.9 67.8)", largura: 48, altura: 48, canto: 0 },
  "caixinha": { matriz: "matrix(.976 .045 0 .978 57 84.8)", largura: 42, altura: 26, canto: 0 },
  "presente": { matriz: "translate(50 82) skewY(3)", largura: 44, altura: 24, canto: 0 },
  "ipe-amarelo": { matriz: "translate(55 92.5)", largura: 30, altura: 9, canto: 0 },
  "buque": { matriz: "translate(55 66)", largura: 26, altura: 12, canto: 0 },
};

export function pecaDoProduto(nome: string, config: ConfigProduto, escolhas: Escolhas, aquecida: boolean): string | null {
  const cores = coresDaPeca(config, escolhas, aquecida);
  return pecaEm3d({ nome, molde: config.molde, formato: config.formato, corPeca: cores.peca, corAlca: cores.alca, magica: config.magica, modelo: escolhas.variacoes.modelo });
}

type PropsArteNaPeca = Omit<PropsPeca, "urlDaFotoDoMolde" | "comArte" | "noEstudio"> & { peca: string };

export function misturaDaArte(peca: string, tinta: string, comEstampa: boolean): CSSProperties["mixBlendMode"] {
  if (comEstampa) return "multiply";
  return regras.tintaClara(tinta) || peca === "ipe-amarelo" ? "normal" : "multiply";
}

export function ArteNaPeca({ peca, config, escolhas, lado, aquecida, urlDaFoto, medir, fotoSelecionada, aoTocarFoto, exemplos = true, fatias = 28, estampa = null }: PropsArteNaPeca) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const cores = coresDaPeca(config, escolhas, aquecida);
  const fria = config.magica && !aquecida;
  const { frenteDaArte: area } = geometria(config.molde, config, cores, lado, id, null);
  const comArte = config.personalizacao.ativa && area.largura > 0;
  const lugares: (CorpoNaTela | NaFace)[] = corposNaTela(peca) ?? (FACES[peca] ? [FACES[peca]] : []);
  if (fria) {
    const { cx, cy } = corposNaTela(peca)?.at(-1) ?? { cx: 55, cy: 60 };
    return comArte ? (
      <text x={lado === "verso" ? 110 - cx : cx} y={cy - 2} textAnchor="middle" fill="#F6F1EA" opacity={0.85} fontFamily="Josefin Sans, sans-serif" fontSize={3.5} letterSpacing="0.14em">
        A ARTE APARECE<tspan x={lado === "verso" ? 110 - cx : cx} dy={5.4}>COM O CALOR</tspan>
      </text>
    ) : null;
  }
  const tinta = peca === "ipe-amarelo" ? "#F6F1EA" : cores.tinta;
  const arte = (k: number, camadas: { camada?: "placa" | "conteudo"; curva?: { raio: number; queda: number } } = {}) => comArte ? (
    <Arte config={config} escolhas={escolhas} lado={lado} largura={area.largura} altura={area.altura} tinta={tinta} urlDaFoto={urlDaFoto} medir={medir} idBase={`${id}-a${k}`} fotoSelecionada={fotoSelecionada} aoTocarFoto={aoTocarFoto} exemplos={exemplos} comContorno={Boolean(estampa)} {...camadas} />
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
                  <image href={estampa.leve ?? estampa.textura} x={-l.largura / 2} y={-l.altura / 2} width={l.largura} height={l.altura} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}-face)`} />
                </>
              ) : null}
              <g key={chave} className="arte-entra" transform={`scale(${escala.toFixed(4)})`}>{arte(k)}</g>
            </g>
          );
        }
        const escala = escalaDaArte(l.raio, l.altura, area);
        const raio = l.raio / escala, queda = l.queda / escala, altura = l.altura / escala;
        const centro = lado === "verso" && pecasComVerso.includes(peca.split("~")[0]) ? 110 - l.cx : l.cx;
        return (
          <g key={k} transform={`translate(${centro} ${l.cy}) scale(${escala.toFixed(4)})`}>
            {estampa ? <EstampaCurva superficie={{ forma: l.contorno, escalaDaForma: 1 / escala, cx: 0, cy: 0, raio, altura, luz: null }} estampa={estampa} medidas={{ ...medidasDaEstampa(estampa, config.molde, lado, raio, altura), queda, lados: l.lados.map(([y, quanto]) => [y / escala, quanto]) }} idBase={`${id}-e${k}`} fatias={Math.max(fatias, 24)} /> : null}
            {comArte ? <g key={chave} className="arte-entra">{aoTocarFoto ? arte(k) : <>{arte(k, { camada: "placa", curva: { raio, queda } })}<ArteCurva id={`${id}-c${k}`} raio={raio} largura={area.largura} fatias={fatias} queda={queda}>{arte(k, { camada: "conteudo" })}</ArteCurva></>}</g> : null}
          </g>
        );
      })}
    </>
  );
}

export const COM_BRILHO = /^(caneca|cheia|colher|coracao|esmaltada|grande|imperial)-/;

function Brilho({ peca, verso }: { peca: string; verso: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const corpo = COM_BRILHO.test(peca) && corposNaTela(peca)?.[0], reta = corposNaTela("caneca-branca")![0];
  if (!corpo) return null;
  const lugar = `translate(${verso ? 110 - corpo.cx : corpo.cx} ${corpo.cy})`;
  return (
    <svg className="peca-brilho" viewBox="0 0 150 130" aria-hidden="true">
      <defs><clipPath id={id}><path d={corpo.contorno} transform={lugar} /></clipPath></defs>
      <g clipPath={`url(#${id})`}><image href={enderecoDaFoto("prateleira", "brilho-caneca")} width={150} height={130} transform={`${lugar} scale(${(corpo.raio / reta.raio).toFixed(4)} ${(corpo.altura / reta.altura).toFixed(4)}) translate(${-reta.cx} ${-reta.cy})`} /></g>
    </svg>
  );
}

export function PecaDoProduto({ nome, rotulo, cena, escala, modo, classe, prioridade, tamanhos, ...arte }: Omit<PropsArteNaPeca, "peca"> & {
  nome: string;
  rotulo?: string;
  cena: NomeDaCena;
  escala?: number;
  modo?: "mini" | "larga";
  classe?: string;
  prioridade?: boolean;
  tamanhos?: string;
}) {
  const peca = pecaDoProduto(nome, arte.config, arte.escolhas, arte.aquecida);
  if (!peca) return null;
  const verso = arte.lado === "verso" && pecasComVerso.includes(peca.split("~")[0]);
  const tinta = coresDaPeca(arte.config, arte.escolhas, arte.aquecida).tinta;
  return (
    <Peca peca={peca} cena={cena} em={noCentro(peca, cena, escala ?? (/^torre|coracao/.test(peca) ? 0.8 : ALTAS.test(peca) ? 0.92 : 0.85), verso)} modo={verso ? "verso" : modo} classe={classe} prioridade={prioridade} tamanhos={tamanhos} rotulo={rotulo}>
      <svg viewBox="0 0 150 130" style={{ mixBlendMode: misturaDaArte(peca, tinta, Boolean(arte.estampa)), filter: regras.tintaClara(tinta) && !arte.estampa ? "drop-shadow(0 0 1px rgba(30,26,24,.75)) drop-shadow(0 0 2px rgba(30,26,24,.55))" : undefined }} aria-hidden={rotulo ? undefined : true}>
        <ArteNaPeca peca={peca} {...arte} />
      </svg>
      {arte.estampa && modo === "larga" ? <Brilho peca={peca} verso={verso} /> : null}
    </Peca>
  );
}

export function CenaPequena({ nome, prioridade = false, ...arte }: Omit<PropsArteNaPeca, "peca"> & { nome: string; prioridade?: boolean }) {
  if (!pecaDoProduto(nome, arte.config, arte.escolhas, arte.aquecida)) {
    return <svg className="ilustracao-peca" viewBox="0 0 360 380" aria-hidden="true"><PecaSvg {...arte} /></svg>;
  }
  return (
    <span className="cena cena-cartao">
      <img className="cena-fundo" src={enderecoDaFoto("prateleira", "cartao_cinza")} alt="" width={638} height={605} fetchPriority={prioridade ? "high" : undefined} loading={prioridade ? "eager" : "lazy"} decoding="async" style={borrao("cartao_cinza")} />
      <PecaDoProduto nome={nome} cena="cartao" prioridade={prioridade} {...arte} />
    </span>
  );
}

export function Vazio({ titulo, estreito = false, children }: { titulo: string; estreito?: boolean; children: ReactNode }) {
  const peca = "caneca-branca";
  const mural = enderecoDaFoto("prateleira", "muralM_cinza");
  return (
    <section className={`vazio${estreito ? " vazio-estreito" : ""}`}>
      <span className="vazio-cena" aria-hidden="true">
        <picture>
          {estreito ? null : <source media="(min-width: 760px)" srcSet={enderecoDaFoto("prateleira", "salao_cinza")} />}
          <img className="cena-fundo" src={mural} alt="" decoding="async" loading={estreito ? "lazy" : undefined} style={borrao("muralM_cinza")} />
        </picture>
        <LugarNaCena peca={peca} cena="salao" em={[0.29, 1.4]} noCelular={{ cena: "muralM", em: noCentro(peca, "muralM", 0.73) }}><img src={enderecoDaFoto("estudio", "recado_mosaico")} alt="" width={789} height={684} decoding="async" loading={estreito ? "lazy" : undefined} /></LugarNaCena>
      </span>
      <div className="vazio-texto">
        <h2>{titulo}</h2>
        {children}
      </div>
    </section>
  );
}
