import { enderecoDaFoto } from "../../../../server/loja/src/compartilhado";
import { corposNaTela } from "../../../../server/loja/src/modelo/formas";
import type { Marca } from "./marca";

export type Arte = "mosaico" | "faixa" | "lisa" | "preta" | "repetida" | "rotulo" | "logo" | "logoClaro";
export interface Peca3d { peca: string; arte?: Arte }
type Corpo = NonNullable<ReturnType<typeof corposNaTela>>[number];
type Desenho = CanvasRenderingContext2D;

const LARGURA = 1400, PRETO = "#1B1B1D", PAPEL = "#F6F4EF";
const FACES: Record<string, { x: number; y: number; largura: number; altura: number; canto: number }> = {
  "botton": { x: 55, y: 64.5, largura: 59, altura: 59, canto: 29.5 },
  "mousepad-retangular": { x: 55, y: 63.1, largura: 77, altura: 62, canto: 4 },
};
const canais = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const claro = (hex: string) => canais(hex).reduce((s, v, i) => s + v * [0.3, 0.59, 0.11][i], 0) > 150;
const misturar = (a: string, b: string, quanto: number) => `#${canais(a).map((v, i) => Math.round(v + (canais(b)[i] - v) * quanto).toString(16).padStart(2, "0")).join("")}`;

const imagens = new Map<string, Promise<HTMLImageElement>>();
export function abrir(endereco: string) {
  let imagem = imagens.get(endereco);
  if (!imagem) {
    const i = new Image();
    i.src = endereco;
    imagem = i.decode().then(() => i);
    if (!endereco.startsWith("data:")) { imagens.set(endereco, imagem); imagem.catch(() => imagens.delete(endereco)); }
  }
  return imagem;
}

const novaTela = (l: number, a: number) => { const t = document.createElement("canvas"); t.width = Math.max(1, Math.round(l)); t.height = Math.max(1, Math.round(a)); return t; };

export function reduzir(foto: HTMLCanvasElement | HTMLImageElement, largura: number) {
  let atual = foto, l = foto instanceof HTMLImageElement ? foto.naturalWidth : foto.width, a = foto instanceof HTMLImageElement ? foto.naturalHeight : foto.height;
  const alvo = Math.max(1, Math.min(l, Math.round(largura))), proporcao = a / l;
  while (l > alvo) {
    l = Math.max(alvo, Math.round(l / 2)); a = l * proporcao;
    const menor = novaTela(l, a), x = menor.getContext("2d")!;
    x.imageSmoothingQuality = "high"; x.drawImage(atual, 0, 0, menor.width, menor.height);
    atual = menor;
  }
  return atual;
}

function mosaico(x: Desenho, l: number, a: number, cor: string) {
  const linhas = 4, colunas = Math.max(2, Math.round(l / (a / linhas))), w = l / colunas, h = a / linhas, r = Math.PI;
  const tons = [PRETO, cor, cor === "#C2521C" ? "#E9A53A" : misturar(cor, "#FFFFFF", 0.52), PRETO];
  let s = 7;
  const sorte = (n: number) => (s = (s * 16807) % 2147483647) % n;
  x.fillStyle = PAPEL; x.fillRect(0, 0, l, a);
  for (let i = 0; i < colunas; i++) for (let j = 0; j < linhas; j++) {
    const giro = sorte(4), tipo = sorte(5);
    x.save();
    x.translate((i + 0.5) * w, (j + 0.5) * h); x.scale(w, h); x.rotate((giro * r) / 2);
    x.fillStyle = tons[sorte(4)]; x.beginPath();
    if (tipo < 3) { x.moveTo(-0.5, -0.5); x.arc(-0.5, -0.5, 1.004, 0, r / 2); x.fill(); }
    else if (tipo === 3) { x.arc(0, -0.5, 0.5, 0, r); x.fill(); x.beginPath(); x.arc(0, 0.5, 0.5, r, 0); x.fill(); }
    else { x.fillRect(-0.502, -0.502, 1.004, 1.004); x.fillStyle = PAPEL; x.arc(0, 0, 0.25, 0, r * 2); x.fill(); }
    x.restore();
  }
}

async function pintarArte(marca: Marca, cor: string, arte: Arte, proporcao: number, frente: number) {
  const tela = novaTela(LARGURA, LARGURA * proporcao), x = tela.getContext("2d")!, { width: l, height: a } = tela, meio = l / 2;
  const por = async (versao: "cor" | "branca" | "preta", largura: number, altura: number, y = 0.5) => {
    const foto = await abrir(marca[versao]), w = Math.min(largura, altura * marca.proporcao), h = w / marca.proporcao;
    x.drawImage(reduzir(foto, w * 1.2), meio - w / 2, a * y - h / 2, w, h);
    return [w, h];
  };
  const encher = (tom: string, y = 0, h = 1) => { x.fillStyle = tom; x.fillRect(0, a * y, l, a * h + 1); };
  const sobre = claro(cor) ? "preta" as const : "branca" as const;
  if (arte === "mosaico") {
    mosaico(x, l, a, cor);
    const w = Math.min(frente * 0.62, a * 0.42 * marca.proporcao), h = w / marca.proporcao, folga = a * 0.075;
    x.fillStyle = "#fff"; x.fillRect(meio - w / 2 - folga, a / 2 - h / 2 - folga, w + folga * 2, h + folga * 2);
    await por("cor", w, h);
  } else if (arte === "faixa") {
    encher("#FFFFFF"); encher(cor, 0.74, 0.26); encher(PRETO, 0.69, 0.026);
    await por("cor", frente * 0.72, a * 0.44, 0.36);
  } else if (arte === "repetida") {
    encher(cor);
    const foto = await abrir(marca[sobre]), passo = l / 7, w = Math.min(passo * 0.68, a * 0.24 * marca.proporcao), h = w / marca.proporcao, linhas = Math.max(3, Math.round(a / Math.max(h * 1.7, a / 5))), menor = reduzir(foto, w * 1.2);
    for (let j = 0; j < linhas; j++) for (let i = -1; i < 8; i++) x.drawImage(menor, (i + (j % 2 ? 0.5 : 0)) * passo + passo / 2 - w / 2, (a * (j + 0.5)) / linhas - h / 2, w, h);
  } else if (arte === "rotulo") {
    encher(cor, 0.12, 0.74);
    await por(sobre, frente * 0.8, a * 0.42, 0.49);
  } else {
    if (arte === "lisa") encher(cor);
    if (arte === "preta") encher(PRETO);
    await por(arte === "lisa" ? sobre : arte === "logo" ? "cor" : "branca", frente * 0.78, a * 0.6);
  }
  return tela;
}

const prontas = new WeakMap<Marca, Map<string, Promise<HTMLCanvasElement>>>();
const doCorpo = (peca: string) => corposNaTela(peca.replace(/~.*/, ""))?.[0];
export function arteDaPeca(marca: Marca, cor: string, arte: Arte, peca: string) {
  const corpo = doCorpo(peca), face = FACES[peca], volta = corpo ? corpo.raio * Math.PI * 2 : face.largura, proporcao = (corpo?.altura ?? face.altura) / volta;
  const chave = [arte, cor, proporcao.toFixed(4)].join("|");
  let dela = prontas.get(marca);
  if (!dela) prontas.set(marca, dela = new Map());
  let feita = dela.get(chave);
  if (!feita) dela.set(chave, feita = pintarArte(marca, cor, arte, proporcao, corpo ? (LARGURA * 2 * 1.02) / (Math.PI * 2) : LARGURA * 0.8));
  return feita;
}

export function envolver(x: Desenho, corpo: Corpo, arte: HTMLCanvasElement | HTMLImageElement, cx: number, k: number, angulo = 0) {
  const volta = Math.PI * 2, r = corpo.raio, coluna = 1 / k, l = arte.width, borda = (v: number) => Math.asin(Math.max(-1, Math.min(1, v / r)));
  for (let v = -r; v < r; v += coluna) {
    const u0 = borda(v), u1 = borda(v + coluna), parte = ((((u0 - angulo) / volta + 0.5) % 1) + 1) % 1, de = parte * l;
    const y = corpo.cy - corpo.altura / 2 - corpo.queda * (1 - Math.cos((u0 + u1) / 2));
    x.drawImage(arte, Math.min(de, l - 1), 0, Math.max(0.6, Math.min(((u1 - u0) / volta) * l, l - de)), arte.height, (cx + v) * k, y * k, coluna * k + 0.5, corpo.altura * k);
  }
}

export async function vestirPeca(tela: HTMLCanvasElement, { peca, arte }: Peca3d, marca: Marca, cor: string, largura: number, vale: () => boolean) {
  const [foto, pintada] = await Promise.all([abrir(enderecoDaFoto("prateleira", `larga-${peca}`)), arte ? arteDaPeca(marca, cor, arte, peca) : null]);
  if (!vale()) return;
  const k = largura / 150, corpo = doCorpo(peca), face = FACES[peca], x = tela.getContext("2d")!;
  tela.width = Math.round(150 * k); tela.height = Math.round(130 * k);
  x.imageSmoothingQuality = "high"; x.drawImage(foto, 0, 0, tela.width, tela.height);
  if (!pintada) return;
  const camada = novaTela(tela.width, tela.height), c = camada.getContext("2d")!;
  if (corpo) {
    const forma = new Path2D(); forma.addPath(new Path2D(corpo.contorno), new DOMMatrix([k, 0, 0, k, corpo.cx * k, corpo.cy * k]));
    c.clip(forma);
    if (arte === "logoClaro") { c.fillStyle = "rgba(20, 20, 22, .42)"; c.fillRect(0, 0, tela.width, tela.height); }
    envolver(c, corpo, reduzir(pintada, corpo.raio * Math.PI * 2 * k * 1.3), corpo.cx, k);
  } else {
    c.beginPath(); c.roundRect((face.x - face.largura / 2) * k, (face.y - face.altura / 2) * k, face.largura * k, face.altura * k, face.canto * k); c.clip();
    c.drawImage(reduzir(pintada, face.largura * k * 1.3), (face.x - face.largura / 2) * k, (face.y - face.altura / 2) * k, face.largura * k, face.altura * k);
  }
  if (arte === "rotulo") x.globalAlpha = 0.84;
  else if (arte !== "logoClaro") x.globalCompositeOperation = "multiply";
  x.drawImage(camada, 0, 0);
}
export const centroDaPeca = (peca: string) => doCorpo(peca)?.cx ?? 55;
