export interface Marca { cor: string; branca: string; preta: string; proporcao: number; tom: string | null }

const LADO = 720;

function vestir(tela: HTMLCanvasElement): Marca | null {
  const ctx = tela.getContext("2d", { willReadFrequently: true })!, { width: l, height: a } = tela;
  const pontos = ctx.getImageData(0, 0, l, a), d = pontos.data;
  const cantos = [0, l - 1, l * (a - 1), l * a - 1].map(i => i * 4);
  const fundoBranco = cantos.every(i => d[i + 3] > 250 && Math.min(d[i], d[i + 1], d[i + 2]) > 235);
  let x0 = l, x1 = 0, y0 = a, y1 = 0, soma = 0, peso = 0;
  const tons = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < d.length; i += 4) {
    if (fundoBranco) d[i + 3] = Math.min(255, (255 - Math.min(d[i], d[i + 1], d[i + 2])) * 4);
    if (d[i + 3] < 24) continue;
    const p = i / 4, x = p % l, y = Math.floor(p / l);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    soma += (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * d[i + 3]; peso += d[i + 3];
    if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 60) continue;
    const chave = (d[i] >> 5) * 64 + (d[i + 1] >> 5) * 8 + (d[i + 2] >> 5), t = tons.get(chave) ?? [0, 0, 0, 0];
    tons.set(chave, [t[0] + 1, t[1] + d[i], t[2] + d[i + 1], t[3] + d[i + 2]]);
  }
  if (!peso) return null;
  const [quantos, ...rgb] = [...tons.values()].sort((a, b) => b[0] - a[0])[0] ?? [0];
  const tom = quantos > 200 ? `#${rgb.map(v => Math.round(v / quantos).toString(16).padStart(2, "0")).join("")}` : null;
  const pintar = (tom: number | null) => {
    if (tom !== null) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = tom;
    ctx.putImageData(pontos, 0, 0);
    const saida = document.createElement("canvas");
    saida.width = x1 - x0 + 1; saida.height = y1 - y0 + 1;
    saida.getContext("2d")!.drawImage(tela, -x0, -y0);
    return saida.toDataURL("image/png");
  };
  const clara = soma / peso > 205;
  const cor = pintar(clara ? 23 : null);
  if (!clara) for (let i = 0; i < d.length; i += 4) d[i + 3] *= Math.min(1, Math.max(0, (245 - Math.min(d[i], d[i + 1], d[i + 2])) / 40));
  return { cor, branca: pintar(255), preta: pintar(23), proporcao: (x1 - x0 + 1) / (y1 - y0 + 1), tom };
}

export async function marcaDaImagem(endereco: string): Promise<Marca | null> {
  const imagem = new Image();
  imagem.src = endereco;
  await imagem.decode();
  const l = imagem.naturalWidth || LADO, a = imagem.naturalHeight || LADO, k = LADO / Math.max(l, a);
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(l * k)); tela.height = Math.max(1, Math.round(a * k));
  tela.getContext("2d")!.drawImage(imagem, 0, 0, tela.width, tela.height);
  return vestir(tela);
}

export async function marcaDoNome(nome: string): Promise<Marca | null> {
  const letra = "800 96px Archivo";
  await document.fonts.load(letra, nome);
  const palavras = nome.trim().split(/\s+/), linhas: string[] = [];
  for (const p of palavras) {
    const ultima = linhas.at(-1);
    if (ultima && `${ultima} ${p}`.length <= 11) linhas[linhas.length - 1] = `${ultima} ${p}`;
    else linhas.push(p);
  }
  const tela = document.createElement("canvas"), ctx = tela.getContext("2d")!;
  ctx.font = letra;
  tela.width = Math.ceil(Math.max(...linhas.map(t => ctx.measureText(t).width)) + 40);
  tela.height = linhas.length * 100 + 60;
  ctx.font = letra; ctx.textAlign = "center"; ctx.fillStyle = "#171717";
  linhas.forEach((t, i) => ctx.fillText(t, tela.width / 2, 100 + i * 100));
  return vestir(tela);
}
