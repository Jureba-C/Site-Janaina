import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire, stripTypeScriptTypes } from "node:module";
import { desenhar } from "./artes.mjs";

const VISTAS = { bannerD: [11.2, 2.24, 2.03, 280], bannerM: [3.8, 2.34, 2.13, 280], cartao3: [4.4, 3.1, 2.92, 280], capa: [5.2, 3.4, 3.2, 280], cartao: [2.9, 2.75, 2.38, 220], palco: [4.1, 3.56, 3.05, 300], trio: [6.4, 3.8, 3.3, 200], salao: [14, 6.9, 6.1, 160], muralM: [4.1, 9.6, 2.72, 240] };
const TONS = { cinza: "#C6C6C4", claro: "#D6D6D4", grafite: "#1E1E20", terra: "#B7400F", ambar: "#EDA50E", marinho: "#17336B" };
const CENAS = {
  bannerD_claro: [["ipe-amarelo", 0.76, 0.84, 0, ""]],
  bannerM_claro: [["ipe-amarelo", 0.74, 0.7, 0, ""]],
  cartao3_equipe: [["termica-branca", 0.22, 0.8, -0.3, "marcaAlta"], ["caneca-branca", 0.6, 0.94, 0.2, "azulejo", 12]],
  cartao3_eventos: [["whisky", 0.28, 0.9, -0.2, "vidroPreto|Festa"], ["caneca-branca", 0.66, 0.86, 0.2, "marcaTerra", 12]],
  cartao3_clientes: [["presente", 0.3, 0.98, -0.3, ""], ["caneca-preta", 0.7, 0.86, 0.2, "marcaEscura", 12]],
  capa_empresa: [["garrafa-inox", 0.17, 0.92, -0.3, "marcaPreta"], ["caneca-branca", 0.42, 0.88, 0.1, "marcaTerra", 40], ["caneca-branca", 0.75, 0.94, 0.35, "azulejo", 12]],
};
const SOLTAS = { remessa_fundo: "remessa-fundo", remessa_frente: "remessa-frente", remessa_fechada: "remessa-fechada", fileira_marca: "caneca-preta|marcaEscura",
  recado_mosaico: "caneca-branca|azulejo", recado_laranja: "caneca-branca|marcaTerra", recado_sol: "caneca-amarela|sol| ", recado_azul: "caneca-azul|corrida| ", recado_verde: "caneca-verde|brasilia| " };
for (const vista of ["palco", "cartao", "trio", "salao", "muralM"]) CENAS[`${vista}_cinza`] = [];
const AZUL = ["caneca-azul", 0.78, "pronta|corrida,Rafael,,#FFFFFF"], VERMELHA = ["caneca-vermelha", 0.78, "pronta|coracoes,Bia,sim,#2E2A28"];
const AMARELA = ["caneca-amarela", 0.8, "pronta|sol,Júlia,,#2E2A28"], CLARA = ["caneca-clara", 0.8, "pronta|listras-terracota,Lucas,sim,#2E2A28"];
const VERDE = ["caneca-verde", 0.78, "pronta|brasilia-verde,Marcos,,#FFFFFF"], LARANJA = ["caneca-laranja", 0.78, "pronta|mosaico,Helena,sim,#2E2A28"];
const VAZIA = ["caneca-branca", 0.78, "suaMarca"];
const maior = ([peca, , arte], e = 0.74) => [peca, e, arte];
const ANIMADAS = {
  animaD_grafite: ["gira", [[0.55, 0.05, ["caneca-branca", 0.78, "azulejo"], VAZIA], [0.72, 0.3, ["caneca-branca", 0.8, "marcaTerra"], VAZIA], [0.89, 0.05, ["caneca-preta", 0.78, "marcaEscura"], VAZIA]]],
  animaM_grafite: ["gira", [[0.71, 0.2, ["caneca-branca", 0.74, "marcaTerra"], maior(VAZIA)]]],
  animaD_terra: ["gira", [[0.55, 0.05, AZUL, VERMELHA], [0.72, 0.3, AMARELA, CLARA], [0.89, 0.05, VERDE, LARANJA]]],
  animaM_terra: ["gira", [[0.71, 0.2, maior(AMARELA), maior(AZUL)]]],
  animaD_ambar: ["salta", [[0.51, 0, ["termica-breu", 0.68, "marcaAltaEscura"], ["termica-branca", 0.68, "marcaAlta"]], [0.62, 0.15, ["presente", 0.8, ""], ["caneca-preta", 0.7, "marcaEscura"]], [0.765, 0.3, ["caneca-branca", 0.78, "azulejo"], ["presente", 0.8, ""]], [0.905, 0, ["inox", 0.7, "marcaPreta"], ["caneca-branca", 0.7, "marcaTerra"]]]],
  animaM_ambar: ["salta", [[0.54, -0.1, ["presente", 0.56, ""], ["termica-branca", 0.56, "marcaAlta"]], [0.762, 0.3, ["caneca-branca", 0.62, "azulejo"], ["caneca-branca", 0.62, "marcaTerra"]]]],
};
const QUADROS = 30, SEGUNDOS = 7;
const TOM = { equipe: "marinho", eventos: "grafite", clientes: "terra", empresa: "grafite" };

const SERVIDOR = path.join(import.meta.dirname, "../.."), PRATELEIRA = path.join(SERVIDOR, "img/prateleira"), ESTUDIO = path.join(SERVIDOR, "img/estudio"), PAINEL = path.join(SERVIDOR, "img/painel");
const ARQUIVO_DAS_CAIXAS = path.join(SERVIDOR, "loja/src/modelo/caixas.json");
const pedir = createRequire(path.join(SERVIDOR, "package.json")), { PECAS_3D, PECAS_COM_VERSO } = pedir("./js/pecas-3d.js");
const so = new RegExp(process.argv[2] || "."), pedida = nome => so.test(nome);

const fila = [
  ...Object.keys(CENAS).filter(pedida).map(nome => ({ nome, pecas: CENAS[nome] })),
  ...Object.keys(ANIMADAS).map(nome => ({ nome, animacao: ANIMADAS[nome] })),
  ...Object.entries(SOLTAS).map(([nome, dados]) => { const [peca, ...arte] = dados.split("|"); return { nome, peca, arte: arte.join("|"), solta: true }; }),
  ...PECAS_3D.map(peca => ({ nome: `larga-${peca}`, peca })),
  ...PECAS_COM_VERSO.map(peca => ({ nome: `verso-${peca}`, peca, verso: true })),
  ...fs.readdirSync(PAINEL).filter(f => f.endsWith(".webp")).map(f => ({ nome: `painel-${f.slice(0, -5)}`, peca: f.slice(0, -5) })),
].filter(({ nome }) => pedida(nome));
const caixas = fs.existsSync(ARQUIVO_DAS_CAIXAS) ? JSON.parse(fs.readFileSync(ARQUIVO_DAS_CAIXAS, "utf8")) : {};
const playwright = pedir("playwright"), sharp = pedir("sharp");
const navegador = await playwright.chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const folha = await navegador.newPage({ viewport: { width: 2016, height: 800 } });
let vezDaFolha = Promise.resolve();
const fotografar = (arte, proporcao) => vezDaFolha = vezDaFolha.then(async () => {
  await folha.setViewportSize({ width: 2016, height: Math.round(2016 * proporcao) });
  await folha.setContent(`<body style="margin:0">${desenhar(arte, proporcao)}`);
  await folha.evaluate("document.fonts.ready");
  return folha.screenshot({ omitBackground: true });
});
const EXTRAS = ["prateleira/objetos-do-painel.js", "prateleira/lembrancas.js", "estudio/objetos.js"].map(a => fs.readFileSync(path.join(SERVIDOR, "scripts", a), "utf8")).join("\n");
function responder(rota) {
  const c = new URL(rota.request().url()).pathname;
  if (c.startsWith("/modelo/")) return rota.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(fs.readFileSync(path.join(SERVIDOR, "loja/src/modelo", `${path.basename(c)}.ts`), "utf8")) + (c.endsWith("/pecas") ? `\n${EXTRAS}` : "") });
  if (c.startsWith("/three/")) return rota.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(SERVIDOR, "node_modules", c)) });
  return rota.fulfill({ contentType: "text/html", body: fs.readFileSync(path.join(import.meta.dirname, "estudio.html"), "utf8") });
}
const imagem = url => sharp(Buffer.from(url.split(",")[1], "base64"));

const TELA_ANIMADA = { animaD: [11.2, 2.24, 2.03, 1920 / 11.2], animaM: [3.8, 912 / 1480 * 3.8, 2.13, 740 / 3.8] };
async function filmar(pagina, nome, [gesto, pecas]) {
  const [vista, tom] = nome.split("_"), [L, A, base, PX] = TELA_ANIMADA[vista], filme = path.join(ESTUDIO, `${nome}.mp4`);
  await pagina.evaluate(a => window.montarAnimacao(...a), [L, A, base, PX, TONS[tom], [vista === "animaD" ? 0.72 : 0.68, 0.55, vista === "animaD" ? 1.4 : 0.75, 0.5], gesto, pecas]);
  const instantes = process.env.AMOSTRA?.split(",").map(Number) ?? Array.from({ length: QUADROS * SEGUNDOS }, (_, i) => i / QUADROS);
  const foto = async t => Buffer.from((await pagina.evaluate(a => window.quadro(...a), [t, 1 / QUADROS])).split(",")[1], "base64");
  if (process.env.AMOSTRA) { for (const t of instantes) fs.writeFileSync(path.join(process.env.PASTA, `${nome}-${t}.jpg`), await foto(t)); return; }
  const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(QUADROS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryslow", "-crf", "25", "-profile:v", "high", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1", "-movflags", "+faststart", "-an", filme], { stdio: ["pipe", "inherit", "inherit"] });
  const fim = new Promise((certo, errado) => ffmpeg.on("close", c => c ? errado(new Error(`ffmpeg saiu com ${c} em ${nome}`)) : certo()));
  for (const t of instantes) {
    const quadro = await foto(t);
    if (!t) await sharp(quadro).webp({ quality: 88 }).toFile(path.join(ESTUDIO, `${nome}.webp`));
    if (!ffmpeg.stdin.write(quadro)) await new Promise(certo => ffmpeg.stdin.once("drain", certo));
  }
  ffmpeg.stdin.end();
  await fim;
}

async function trabalhar() {
  const pagina = await navegador.newPage(), erros = [];
  pagina.on("pageerror", e => erros.push(e.message));
  await pagina.exposeFunction("pintar", async (arte, proporcao) => `data:image/png;base64,${(await fotografar(arte, proporcao)).toString("base64")}`);
  await pagina.route("http://cena.local/**", responder);
  await pagina.goto("http://cena.local/");
  await pagina.waitForFunction("window.pronto", null, { timeout: 60000 }).catch(() => { throw new Error(erros.join("; ") || "o estúdio não abriu"); });
  for (let vez; (vez = fila.shift());) {
    const { nome, pecas, peca, verso = false, arte = "", solta = false } = vez;
    if (vez.animacao) { await filmar(pagina, nome, vez.animacao); continue; }
    if (pecas) {
      const [vista, resto] = nome.split("_"), tom = TOM[resto] || resto, vazia = !pecas.length;
      const foco = vazia ? [0.5, 1 - VISTAS[vista][2] / VISTAS[vista][1] + 0.9 / VISTAS[vista][1], vista === "salao" ? 0.7 : 0.42 * Math.max(1, VISTAS[vista][0] / VISTAS[vista][1]), 0.1] : [vista === "bannerD" ? 0.72 : 0.6, 0.6, vista === "bannerD" ? 1.5 : 0.8, 0.45];
      const foto = await pagina.evaluate(a => window.cena(...a), [...VISTAS[vista], TONS[tom], foco, pecas]);
      await imagem(foto).removeAlpha().webp({ quality: 90 }).toFile(path.join(vazia ? PRATELEIRA : ESTUDIO, `${nome}.webp`));
      continue;
    }
    const { png, caixa } = await pagina.evaluate(a => window.recorte(...a), [peca, verso, arte]);
    if (solta) await imagem(png).webp({ quality: 84, alphaQuality: 92 }).toFile(path.join(ESTUDIO, `${nome}.webp`));
    else if (nome.startsWith("larga-")) {
      caixas[peca] = caixa;
      await imagem(png).webp({ quality: 82, alphaQuality: 92 }).toFile(path.join(PRATELEIRA, `${nome}.webp`));
      await imagem(png).resize(560).webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(PRATELEIRA, `mini-${peca}.webp`));
    } else if (verso) await imagem(png).webp({ quality: 82, alphaQuality: 92 }).toFile(path.join(PRATELEIRA, `${nome}.webp`));
    else await imagem(png).resize(560).webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(nome.startsWith("painel-") ? PAINEL : PRATELEIRA, `${nome.replace("painel-", "")}.webp`));
  }
  if (erros.length) throw new Error(erros.join("; "));
}
await Promise.all([trabalhar(), trabalhar(), trabalhar()]);
await navegador.close();
fs.writeFileSync(ARQUIVO_DAS_CAIXAS, `{\n${Object.keys(caixas).sort().map(p => `  ${JSON.stringify(p)}: ${JSON.stringify(caixas[p])}`).join(",\n")}\n}\n`);
