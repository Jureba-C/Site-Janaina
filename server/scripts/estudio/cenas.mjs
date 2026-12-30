import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire, stripTypeScriptTypes } from "node:module";
import { desenhar } from "./artes.mjs";

const VISTAS = { bannerD: [11.2, 2.24, 2.03, 280], bannerM: [3.8, 2.34, 2.13, 280], cartao3: [4.4, 3.1, 2.92, 280], capa: [5.2, 3.4, 3.2, 280], cartao: [2.9, 2.75, 2.38, 220], palco: [4.1, 3.56, 3.05, 300], trio: [6.4, 3.8, 3.3, 200], salao: [14, 6.9, 6.1, 160], muralM: [4.1, 9.6, 2.72, 240] };
const TONS = { cinza: "#C6C6C4", claro: "#D6D6D4", grafite: "#1E1E20", terra: "#B7400F", ambar: "#EDA50E" };
const CENAS = {
  bannerD_claro: [["ipe-amarelo", 0.76, 0.84, 0, ""]],
  bannerM_claro: [["ipe-amarelo", 0.74, 0.7, 0, ""]],
  cartao3_equipe: [["termica-branca", 0.22, 0.8, -0.3, "marcaAlta"], ["caneca-branca", 0.6, 0.94, 0.2, "azulejo", 12]],
  cartao3_eventos: [["whisky", 0.28, 0.9, -0.2, "vidroPreto|Festa"], ["caneca-branca", 0.66, 0.86, 0.2, "marcaTerra", 12]],
  cartao3_clientes: [["presente", 0.3, 0.98, -0.3, ""], ["caneca-preta", 0.7, 0.86, 0.2, "marcaEscura", 12]],
  capa_empresa: [["garrafa-inox", 0.15, 0.84, -0.3, "marcaPreta"], ["caneca-branca", 0.38, 0.76, 0.1, "marcaTerra", 30], ["caneca-branca", 0.69, 0.82, 0.35, "azulejo", 12]],
};
const SOLTAS = { remessa_fundo: "remessa-fundo", remessa_frente: "remessa-frente", remessa_fechada: "remessa-fechada", fileira_marca: "caneca-preta|marcaEscura",
  recado_mosaico: "caneca-branca|azulejo", recado_laranja: "caneca-branca|marcaTerra", recado_sol: "caneca-amarela|sol| ", recado_azul: "caneca-azul|corrida| ", recado_verde: "caneca-verde|brasilia| " };
for (const vista of ["palco", "cartao", "trio", "salao", "muralM"]) CENAS[`${vista}_cinza`] = [];
const LEO = ["caneca-azul", "pronta|corrida,Léo,,#FFFFFF"], AZUL = ["caneca-azul", "pronta|corrida,Rafael,,#FFFFFF"], AMARELA = ["caneca-amarela", "pronta|sol,Júlia,,#2E2A28"];
const VERDE = ["caneca-verde", "pronta|brasilia-verde,Marcos,,#FFFFFF"];
const MOSAICO = ["caneca-branca", "azulejo"], TERRA = ["caneca-branca", "marcaTerra"], PRETA = ["caneca-preta", "marcaEscura"];
const VAGA_AMARELA = ["caneca-branca", "suaMarca|#EDB02A,#171717"], VAGA_CLARA = ["caneca-branca", "suaMarca|#F1E4D3,#171717"];
const SUMIDA = 0.25, ALTO = 3, FORA = 0.75;
const virar = (quando, qual, junto) => [[quando, 1.15, { qual, vira: 1, pulo: 0.2, ...junto }]];
const sair = (quando, x) => [[quando, 0.95, { x: x + FORA }]];
const descer = (quando, lugar) => [[quando - 0.02, 0.01, { ...lugar, y: ALTO, qual: 0 }], [quando, 0.95, { y: 0 }]];
const subirDaCaixa = (quando, caixa, fundo, { x, z, e }) => ({ comeco: { x: caixa.x - caixa.folga, z: caixa.z, y: fundo, e: SUMIDA }, passos: [[9.22, 0.01, { e }], [quando, 0.8, { y: caixa.e * 1.12 }], [quando + 0.45, 0.95, { x, z }], [quando + 0.7, 0.9, { y: 0 }], ...sair(13.2, x), [14.3, 0.01, { e: SUMIDA }]] });
const caixaQueDesce = ({ x, z, e }) => ({ artes: [["presente", ""]], comeco: { x, z, e: SUMIDA, y: ALTO }, passos: [[8.28, 0.01, { e }], [8.3, 0.95, { y: 0 }], [9.25, 0.95, { abre: 1 }], ...sair(13.2, x), [14.3, 0.01, { y: ALTO, x, e: SUMIDA, abre: 0 }]] });
const KIT_D = { x: 0.65, z: -0.35, e: 1.25, folga: 0.012 }, KIT_M = { x: 0.7, z: -0.3, e: 0.86, folga: 0.024 };
const ESQUERDA = { x: 0.55, z: 0.05, e: 0.78 }, CENTRO = { x: 0.72, z: 0.3, e: 0.8 }, DIREITA = { x: 0.89, z: 0.05, e: 0.78 };
const SO = { x: 0.7, z: 0.2, e: 0.74 }, DUPLA = { x: 0.6, z: 0.2, e: 0.54 }, ATRAS = { x: 0.89, z: -0.1, e: 0.48 };
const HISTORIA = {
  segundos: 15, fotos: { grafite: 0, terra: 8.42, ambar: 12.95 }, cores: [[0, "grafite"], [4.05, "terra"], [8.55, "ambar"], [13.45, "grafite"]],
  cameraD: [[4.2, 1.6, { giro: -0.36, perto: 1.05, lente: 0.24, foco: 0.55, focoZ: 0.3 }], [5.5, 1.9, { giro: 0.36, foco: 0.89, focoZ: -0.35 }], [7.05, 1.3, { giro: 0, perto: 1, lente: 0 }], [8.5, 0.01, { x: KIT_D.x }], [9.1, 1.3, { sobe: 0.17, giro: -0.16 }], [10.3, 1.9, { sobe: 0.03, giro: 0.1 }], [13.2, 0.95, { sobe: 0, giro: 0 }]],
  cameraM: [[4.2, 1.6, { giro: -0.3, lente: 0.14, foco: DUPLA.x, focoZ: DUPLA.z }], [5.5, 1.9, { giro: 0.3, foco: ATRAS.x, focoZ: ATRAS.z }], [7.05, 1.3, { giro: 0, lente: 0 }], [8.5, 0.01, { x: KIT_M.x }], [9.1, 1.3, { sobe: 0.17, giro: -0.16 }], [10.3, 1.9, { sobe: 0.03, giro: 0.1 }], [13.2, 0.95, { sobe: 0, giro: 0 }]],
  animaD: [
    { artes: [MOSAICO, VAGA_AMARELA, PRETA, AZUL], comeco: ESQUERDA, passos: [...virar(0.35, 1), ...virar(2.3, 2), ...virar(4, 3, { z: 0.3, pulo: 0 }), ...sair(8.45, ESQUERDA.x), ...descer(13.25, ESQUERDA)] },
    { artes: [TERRA, MOSAICO, VAGA_CLARA, AMARELA], comeco: CENTRO, passos: [...virar(0.53, 1), ...virar(2.48, 2), ...virar(4.15, 3, { z: 0, pulo: 0 }), ...sair(8.45, CENTRO.x), ...descer(13.37, CENTRO)] },
    { artes: [PRETA, TERRA, MOSAICO, VERDE], comeco: DIREITA, passos: [...virar(0.71, 1), ...virar(2.66, 2), ...virar(4.3, 3, { z: -0.35, pulo: 0 }), ...sair(8.45, DIREITA.x), ...descer(13.49, DIREITA)] },
    { artes: [MOSAICO], ...subirDaCaixa(9.65, KIT_D, -0.15, { x: 0.725, z: 0.42, e: 0.64 }) },
    { artes: [["inox", "marcaPreta"]], ...subirDaCaixa(10, KIT_D, -0.1, { x: 0.87, z: 0.2, e: 0.62 }) },
    { artes: [["termica-breu", "marcaAltaEscura"]], ...subirDaCaixa(10.35, KIT_D, -0.5, { x: 0.575, z: 0.45, e: 0.68 }) },
    caixaQueDesce(KIT_D),
  ],
  animaM: [
    { artes: [TERRA, VAGA_AMARELA, MOSAICO, AMARELA], comeco: SO, passos: [...virar(0.4, 1), ...virar(2.35, 2), ...virar(4, 3, { ...DUPLA, pulo: 0 }), ...sair(8.45, DUPLA.x), ...descer(13.25, SO)] },
    { artes: [LEO], comeco: { ...ATRAS, x: 1.4 }, passos: [[4.05, 1.1, { x: ATRAS.x }], ...sair(8.45, ATRAS.x), [11, 0.01, { x: 1.4 }]] },
    { artes: [MOSAICO], ...subirDaCaixa(9.7, KIT_M, -0.1, { x: 0.8, z: 0.45, e: 0.44 }) },
    { artes: [["termica-breu", "marcaAltaEscura"]], ...subirDaCaixa(10.2, KIT_M, -0.35, { x: 0.59, z: 0.45, e: 0.46 }) },
    caixaQueDesce(KIT_M),
  ],
};
const QUADROS = 30, GIRO = { quadros: 36, colunas: 6, largura: 420, altura: 364 };
const PALCOS = {
  palcoD_empresa: [[24, 4.7, 3.8, 150], [[-2.72, -0.5, 1.15, 0.6, 1.1], [0.42, -0.25, 1.95, 0.4, 1.5]], [0.5, 0.55, 0.8, 0.26]],
  palcoM_empresa: [[9, 8.6, 7.7, 150], [[-1.78, -0.5, 1.05, 0.6, 1.1], [1.02, -0.25, 1.95, 0.4, 1.5]], [0.5, 0.3, 0.42, 0.2]],
};
const TOM = { equipe: "grafite", eventos: "cinza", clientes: "terra", empresa: "grafite" };

const SERVIDOR = path.join(import.meta.dirname, "../.."), PRATELEIRA = path.join(SERVIDOR, "img/prateleira"), ESTUDIO = path.join(SERVIDOR, "img/estudio"), PAINEL = path.join(SERVIDOR, "img/painel");
const ARQUIVO_DAS_CAIXAS = path.join(SERVIDOR, "loja/src/modelo/caixas.json");
const pedir = createRequire(path.join(SERVIDOR, "package.json")), { PECAS_3D, PECAS_COM_VERSO } = pedir("./js/pecas-3d.js");
const so = new RegExp(process.argv[2] || "."), pedida = nome => so.test(nome);

const fila = [
  ...Object.keys(CENAS).filter(pedida).map(nome => ({ nome, pecas: CENAS[nome] })),
  ...Object.entries(PALCOS).map(([nome, palco]) => ({ nome, palco })),
  { nome: "giro_caneca", giro: "caneca-branca" },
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
  await pagina.evaluate(a => window.montarHistoria(...a), [L, A, base, PX, [vista === "animaD" ? 0.72 : 0.68, 0.55, vista === "animaD" ? 1.4 : 0.75, 0.5], HISTORIA.cores.map(([quando, tom]) => [quando, TONS[tom]]), HISTORIA[vista], HISTORIA.segundos, HISTORIA[`camera${vista.at(-1)}`]]);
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

async function girar(pagina, nome, peca) {
  const { quadros, colunas, largura, altura } = GIRO, folhas = [[], []];
  for (let i = 0; i < quadros; i++) {
    const { png, mascara } = await pagina.evaluate(a => window.recorte(...a), [peca, false, "", [i / quadros, 0.6 / quadros]]);
    for (const [k, foto] of [png, mascara].entries()) folhas[k].push({ input: await imagem(foto).resize(largura, altura, { fit: "fill" }).png().toBuffer(), left: (i % colunas) * largura, top: Math.floor(i / colunas) * altura });
  }
  for (const [k, fim] of ["", "_area"].entries()) await sharp({ create: { width: colunas * largura, height: Math.ceil(quadros / colunas) * altura, channels: 4, background: "#0000" } }).composite(folhas[k]).webp({ quality: k ? 60 : 80, alphaQuality: 88 }).toFile(path.join(ESTUDIO, `${nome}${fim}.webp`));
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
    if (vez.giro) { await girar(pagina, nome, vez.giro); continue; }
    if (vez.palco) {
      const [quadro, blocos, foco] = vez.palco;
      await imagem(await pagina.evaluate(a => window.palco(...a), [...quadro, blocos, foco])).removeAlpha().greyscale().linear(1.3, -76).webp({ quality: 96 }).toFile(path.join(ESTUDIO, `${nome}.webp`));
      continue;
    }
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
