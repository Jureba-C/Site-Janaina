import fs from "node:fs";
import path from "node:path";
import { createRequire, stripTypeScriptTypes } from "node:module";
import { desenhar, desenharPlana } from "./artes.mjs";

const VISTAS = { bannerD: [11.2, 2.24, 2.03, 280], bannerM: [3.8, 2.34, 2.13, 280], cartao3: [4.4, 3.1, 2.92, 280], capa: [5.2, 3.4, 3.2, 280], cartao: [2.9, 2.75, 2.38, 220], palco: [4.1, 3.56, 3.05, 300], trio: [6.4, 3.8, 3.3, 200], salao: [14, 6.9, 6.1, 160], muralM: [4.1, 9.6, 2.72, 240] };
const TONS = { cinza: "#C6C6C4", claro: "#D6D6D4", grafite: "#1E1E20", terra: "#B7400F", ambar: "#EDA50E" };
const CENAS = {
  bannerD_grafite: [["termica-branca", 0.53, 0.66, -0.45, "marcaAlta"], ["caneca-branca", 0.617, 0.76, 0.05, "azulejo", 35], ["caneca-branca", 0.757, 0.8, 0.35, "marcaTerra", 35], ["caneca-branca", 0.895, 0.76, 0.05, "marca", 14]],
  bannerM_grafite: [["caneca-branca", 0.6, 0.5, -0.1, "azulejo", 60], ["caneca-branca", 0.838, 0.56, 0.2, "marcaTerra", 62]],
  bannerD_ambar: [["termica-breu", 0.53, 0.66, -0.4, "marcaAltaEscura"], ["caneca-preta", 0.617, 0.76, 0.05, "marcaEscura", 35], ["caneca-branca", 0.757, 0.8, 0.35, "azulejo", 35], ["inox", 0.89, 0.74, 0, "marcaPreta", 14]],
  bannerM_ambar: [["termica-breu", 0.585, 0.56, -0.35, "marcaAltaEscura"], ["caneca-branca", 0.79, 0.62, 0.25, "azulejo", 55]],
  bannerD_terra: [["caneca-azul", 0.572, 0.76, 0.05, "corrida|Rafael", 35], ["caneca-amarela", 0.722, 0.8, 0.35, "sol|Júlia", 35], ["caneca-verde", 0.875, 0.76, 0.05, "brasilia|Marcos", 14]],
  bannerM_terra: [["caneca-azul", 0.6, 0.5, -0.1, "corrida|Rafael", 60], ["caneca-amarela", 0.838, 0.56, 0.2, "sol|Júlia", 62]],
  bannerD_claro: [["ipe-amarelo", 0.76, 0.84, 0, ""]],
  bannerM_claro: [["ipe-amarelo", 0.74, 0.7, 0, ""]],
  cartao3_equipe: [["termica-branca", 0.22, 0.8, -0.3, "marcaAlta"], ["caneca-branca", 0.6, 0.94, 0.2, "azulejo", 12]],
  cartao3_eventos: [["whisky", 0.28, 0.9, -0.2, "vidroPreto|Festa"], ["caneca-branca", 0.66, 0.86, 0.2, "marcaTerra", 12]],
  cartao3_clientes: [["presente", 0.3, 0.98, -0.3, ""], ["caneca-preta", 0.7, 0.86, 0.2, "marcaEscura", 12]],
  capa_empresa: [["garrafa-inox", 0.17, 0.92, -0.3, "marcaPreta"], ["caneca-branca", 0.42, 0.88, 0.1, "marcaTerra", 40], ["caneca-branca", 0.75, 0.94, 0.35, "azulejo", 12]],
};
const VESTIDAS = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "../../loja/src/modelo/vestidas.json"), "utf8"));
for (const vista of ["palco", "cartao", "trio", "salao", "muralM"]) CENAS[`${vista}_cinza`] = [];
const TOM = { equipe: "ambar", eventos: "grafite", clientes: "terra", empresa: "grafite" };

const SERVIDOR = path.join(import.meta.dirname, "../.."), PRATELEIRA = path.join(SERVIDOR, "img/prateleira"), ESTUDIO = path.join(SERVIDOR, "img/estudio"), PAINEL = path.join(SERVIDOR, "img/painel");
const ARQUIVO_DAS_CAIXAS = path.join(SERVIDOR, "loja/src/modelo/caixas.json");
const pedir = createRequire(path.join(SERVIDOR, "package.json")), { PECAS_3D, PECAS_COM_VERSO } = pedir("./js/pecas-3d.js");
const FACES = Object.fromEntries([...fs.readFileSync(path.join(SERVIDOR, "loja/src/componentes/Peca3d.tsx"), "utf8").matchAll(/"([\w-]+)": \{ matriz: "([^"]+)", largura: ([\d.]+), altura: ([\d.]+), canto: ([\d.]+)/g)].map(([, peca, ...face]) => [peca, face]));
const so = new RegExp(process.argv[2] || "."), pedida = nome => so.test(nome);

const planas = Object.entries(VESTIDAS).filter(([peca]) => FACES[peca] && pedida(`vestida-${peca}`));
const fila = [
  ...Object.keys(CENAS).filter(pedida).map(nome => ({ nome, pecas: CENAS[nome] })),
  ...PECAS_3D.map(peca => ({ nome: `larga-${peca}`, peca })),
  ...PECAS_COM_VERSO.map(peca => ({ nome: `verso-${peca}`, peca, verso: true })),
  ...Object.entries(VESTIDAS).filter(([peca]) => !FACES[peca]).map(([peca, arte]) => ({ nome: `vestida-${peca}`, peca, arte })),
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

async function trabalhar() {
  const pagina = await navegador.newPage(), erros = [];
  pagina.on("pageerror", e => erros.push(e.message));
  await pagina.exposeFunction("pintar", async (arte, proporcao) => `data:image/png;base64,${(await fotografar(arte, proporcao)).toString("base64")}`);
  await pagina.route("http://cena.local/**", responder);
  await pagina.goto("http://cena.local/");
  await pagina.waitForFunction("window.pronto", null, { timeout: 60000 }).catch(() => { throw new Error(erros.join("; ") || "o estúdio não abriu"); });
  for (let vez; (vez = fila.shift());) {
    const { nome, pecas, peca, verso = false, arte = "" } = vez;
    if (pecas) {
      const [vista, resto] = nome.split("_"), tom = TOM[resto] || resto, vazia = !pecas.length;
      const foco = vazia ? [0.5, 1 - VISTAS[vista][2] / VISTAS[vista][1] + 0.9 / VISTAS[vista][1], vista === "salao" ? 0.7 : 0.42 * Math.max(1, VISTAS[vista][0] / VISTAS[vista][1]), 0.1] : [vista === "bannerD" ? 0.72 : 0.6, 0.6, vista === "bannerD" ? 1.5 : 0.8, 0.45];
      const foto = await pagina.evaluate(a => window.cena(...a), [...VISTAS[vista], TONS[tom], foco, pecas]);
      await imagem(foto).removeAlpha().webp({ quality: 90 }).toFile(path.join(vazia ? PRATELEIRA : ESTUDIO, `${nome}.webp`));
      continue;
    }
    const { png, caixa } = await pagina.evaluate(a => window.recorte(...a), [peca, verso, arte]);
    if (nome.startsWith("larga-")) {
      caixas[peca] = caixa;
      await imagem(png).webp({ quality: 82, alphaQuality: 92 }).toFile(path.join(PRATELEIRA, `${nome}.webp`));
      await imagem(png).resize(560).webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(PRATELEIRA, `mini-${peca}.webp`));
    } else if (verso) await imagem(png).webp({ quality: 82, alphaQuality: 92 }).toFile(path.join(PRATELEIRA, `${nome}.webp`));
    else await imagem(png).resize(560).webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(nome.startsWith("painel-") ? PAINEL : PRATELEIRA, `${nome.replace("painel-", "")}.webp`));
  }
  if (erros.length) throw new Error(erros.join("; "));
}
await Promise.all([trabalhar(), trabalhar(), trabalhar()]);
await folha.setViewportSize({ width: 560, height: 485 });
for (const [peca, arte] of planas) {
  const [matriz, largura, altura, canto] = FACES[peca], mini = fs.readFileSync(path.join(PRATELEIRA, `mini-${peca}.webp`)).toString("base64");
  await folha.setContent(`<body style="margin:0;background:none"><img src="data:image/webp;base64,${mini}" style="position:absolute;inset:0;width:560px;height:485px"><svg viewBox="0 0 150 130" style="position:absolute;inset:0;width:560px;height:485px;mix-blend-mode:multiply"><clipPath id="c"><rect x="${-largura / 2}" y="${-altura / 2}" width="${largura}" height="${altura}" rx="${canto}"/></clipPath><g transform="${matriz}"><g clip-path="url(#c)"><svg x="${-largura / 2}" y="${-altura / 2}" width="${largura}" height="${altura}" ${desenharPlana(arte, altura / largura)}</svg></g></g></svg>`);
  await folha.evaluate(() => document.fonts.ready);
  await sharp(await folha.screenshot({ omitBackground: true })).webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(PRATELEIRA, `vestida-${peca}.webp`));
}
await navegador.close();
fs.writeFileSync(ARQUIVO_DAS_CAIXAS, `{\n${Object.keys(caixas).sort().map(p => `  ${JSON.stringify(p)}: ${JSON.stringify(caixas[p])}`).join(",\n")}\n}\n`);
