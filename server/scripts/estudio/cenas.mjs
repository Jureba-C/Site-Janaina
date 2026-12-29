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
const LEO = ["caneca-azul", "pronta|corrida,Léo,,#FFFFFF"], AZUL = ["caneca-azul", "pronta|corrida,Rafael,,#FFFFFF"], AMARELA = ["caneca-amarela", "pronta|sol,Júlia,,#2E2A28"];
const VERDE = ["caneca-verde", "pronta|brasilia-verde,Marcos,,#FFFFFF"];
const MOSAICO = ["caneca-branca", "azulejo"], TERRA = ["caneca-branca", "marcaTerra"], PRETA = ["caneca-preta", "marcaEscura"];
const VAGA_AMARELA = ["caneca-branca", "suaMarca|#EDB02A,#171717"], VAGA_CLARA = ["caneca-branca", "suaMarca|#F1E4D3,#171717"];
const SUMIDA = 0.25, ALTO = 3;
const virar = (quando, qual, junto) => [[quando, 1.15, { qual, vira: 1, pulo: 0.2, ...junto }]];
const acenar = (quando, { z, e }) => [[quando, 0.5, { z: z + 0.5, e: e * 1.1 }], [quando + 0.1, 1, { acena: 0.17, pulo: 0.26 }], [quando + 0.85, 0.55, { z, e }]];
const pulinho = quando => [[quando, 0.7, { acena: 0.09, pulo: 0.2 }]];
const soltar = (quando, { x, z, e }, lugar) => [[quando - 0.1, 0.01, { x, z, y: 0.1 }], [quando - 0.02, 0.01, { e: 0.4 * e }], [quando, 0.2, { y: 1.1 * e }], [quando + 0.12, 0.85, { y: 0, pulo: 0.3, ...lugar }]];
const recuar = (quando, x) => [[quando, 0.55, { x, z: -1.6, e: SUMIDA }]];
const caixaQueDesce = ({ x, z, e }) => ({ artes: [["presente", ""]], comeco: { x, z, e, y: ALTO }, passos: [[8.55, 0.95, { y: 0 }], [9.6, 0.35, { abre: 1 }], [10.75, 0.4, { abre: 0 }], [12.65, 0.95, { y: ALTO }]] });
const KIT_D = { x: 0.61, z: 0.5, e: 0.86 }, KIT_M = { x: 0.56, z: 0.1, e: 0.54 };
const ESQUERDA = { x: 0.55, z: 0.05, e: 0.78 }, CENTRO = { x: 0.72, z: 0.3, e: 0.8 }, DIREITA = { x: 0.89, z: 0.05, e: 0.78 }, ESCONDIDA = { x: 0.75, z: -1.3, e: 0.42 };
const SO = { x: 0.7, z: 0.2, e: 0.74 }, DUPLA = { x: 0.632, z: 0.4, e: 0.6 }, ATRAS = { x: 0.885, z: -0.7, e: 0.45 };
const HISTORIA = {
  segundos: 14, fotos: { grafite: 0, terra: 8.42, ambar: 11.8 }, cores: [[0, "grafite"], [4.05, "terra"], [8.55, "ambar"], [12.75, "grafite"]],
  animaD: [
    { artes: [MOSAICO, VAGA_AMARELA, PRETA, AZUL], comeco: ESQUERDA, passos: [...virar(0.35, 1), ...virar(2.3, 2), ...virar(4, 3), ...acenar(5.25, ESQUERDA), ...pulinho(7.45), [8.4, 0.65, ESCONDIDA], [9.5, 0.01, { qual: 0 }], [12.95, 0.9, ESQUERDA]] },
    { artes: [TERRA, MOSAICO, VAGA_CLARA, AMARELA], comeco: CENTRO, passos: [...virar(0.53, 1), ...virar(2.48, 2), ...virar(4.15, 3), ...acenar(5.9, CENTRO), ...pulinho(7.57), [8.4, 0.8, { x: 0.755, e: 0.76 }], ...virar(12.6, 0, CENTRO)] },
    { artes: [PRETA, TERRA, MOSAICO, VERDE], comeco: DIREITA, passos: [...virar(0.71, 1), ...virar(2.66, 2), ...virar(4.3, 3), ...acenar(6.55, DIREITA), ...pulinho(7.69), [8.5, 0.9, { x: 1.3 }], [9.6, 0.01, { qual: 0 }], [12.8, 1, DIREITA]] },
    { artes: [["termica-breu", "marcaAltaEscura"]], comeco: { e: SUMIDA }, passos: [...soltar(9.75, KIT_D, { x: 0.505, z: 0.2, e: 0.68 }), ...recuar(12.1, 0.6)] },
    { artes: [["inox", "marcaPreta"]], comeco: { e: SUMIDA }, passos: [...soltar(9.95, KIT_D, { x: 0.9, z: 0.2, e: 0.7 }), ...recuar(12.2, 0.77)] },
    caixaQueDesce(KIT_D),
  ],
  animaM: [
    { artes: [TERRA, VAGA_AMARELA, MOSAICO, AMARELA], comeco: SO, passos: [...virar(0.4, 1), ...virar(2.35, 2), ...virar(4, 3, DUPLA), ...acenar(5.35, DUPLA), ...pulinho(7.45), [8.45, 0.9, { x: 0.825, z: 0.2, e: 0.46 }], ...virar(12.65, 0, SO)] },
    { artes: [LEO], comeco: { ...ATRAS, x: 1.4 }, passos: [[4.05, 1.1, { x: ATRAS.x }], ...acenar(6.3, ATRAS), ...pulinho(7.57), ...recuar(8.5, 0.77), [11, 0.01, { ...ATRAS, x: 1.4, e: SUMIDA }], [11.5, 0.01, { e: ATRAS.e }]] },
    { artes: [["termica-breu", "marcaAltaEscura"]], comeco: { e: SUMIDA }, passos: [...soltar(9.8, KIT_M, { x: 0.69, z: 0.2, e: 0.54 }), ...recuar(12.1, 0.57)] },
    caixaQueDesce(KIT_M),
  ],
};
const QUADROS = 30;
const TOM = { equipe: "marinho", eventos: "grafite", clientes: "terra", empresa: "grafite" };

const SERVIDOR = path.join(import.meta.dirname, "../.."), PRATELEIRA = path.join(SERVIDOR, "img/prateleira"), ESTUDIO = path.join(SERVIDOR, "img/estudio"), PAINEL = path.join(SERVIDOR, "img/painel");
const ARQUIVO_DAS_CAIXAS = path.join(SERVIDOR, "loja/src/modelo/caixas.json");
const pedir = createRequire(path.join(SERVIDOR, "package.json")), { PECAS_3D, PECAS_COM_VERSO } = pedir("./js/pecas-3d.js");
const so = new RegExp(process.argv[2] || "."), pedida = nome => so.test(nome);

const fila = [
  ...Object.keys(CENAS).filter(pedida).map(nome => ({ nome, pecas: CENAS[nome] })),
  ...["animaD", "animaM"].map(nome => ({ nome, historia: true })),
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
async function filmar(pagina, vista) {
  const [L, A, base, PX] = TELA_ANIMADA[vista], filme = path.join(ESTUDIO, `${vista}_historia.mp4`);
  await pagina.evaluate(a => window.montarHistoria(...a), [L, A, base, PX, [vista === "animaD" ? 0.72 : 0.68, 0.55, vista === "animaD" ? 1.4 : 0.75, 0.5], HISTORIA.cores.map(([quando, tom]) => [quando, TONS[tom]]), HISTORIA[vista], HISTORIA.segundos]);
  const instantes = process.env.AMOSTRA?.split(",").map(Number) ?? Array.from({ length: Math.round(QUADROS * HISTORIA.segundos) }, (_, i) => i / QUADROS);
  const foto = async t => Buffer.from((await pagina.evaluate(a => window.quadro(...a), [t, 1 / QUADROS])).split(",")[1], "base64");
  if (process.env.AMOSTRA) { for (const t of instantes) fs.writeFileSync(path.join(process.env.PASTA, `${vista}-${t}.jpg`), await foto(t)); return; }
  const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(QUADROS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryslow", "-crf", "25", "-profile:v", "high", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1", "-movflags", "+faststart", "-an", filme], { stdio: ["pipe", "inherit", "inherit"] });
  const fim = new Promise((certo, errado) => ffmpeg.on("close", c => c ? errado(new Error(`ffmpeg saiu com ${c} em ${vista}`)) : certo()));
  for (const [cena, t] of Object.entries(HISTORIA.fotos)) await sharp(await foto(t)).webp({ quality: 88 }).toFile(path.join(ESTUDIO, `${vista}_${cena}.webp`));
  for (const t of instantes) {
    const quadro = await foto(t);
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
    if (vez.historia) { await filmar(pagina, nome); continue; }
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
