const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const playwright = require("playwright");
const sharp = require("sharp");
const { PECAS } = require("../../lib/presentes.js");
const { PAREDES_DO_BANNER } = require("../../lib/cenas-do-banner.js");
const { PECAS_3D, PECAS_COM_VERSO } = require("../../js/pecas-3d.js");

const { gerarBorradas } = require("./borradas.js");

const RAIZ = path.join(__dirname, "..", "..");
const MODELO = path.join(RAIZ, "loja", "src", "modelo");
const DESTINO = path.join(RAIZ, "img", "prateleira");
const CENAS = [
  "estreita_creme", "presente_creme", "trio_azul", "trio_rosa", "trio_creme", "trio_caramelo", "cartao_rosa", "cartao_creme", "mostra_rosa",
  ...["rosa", "azul", "creme", "caramelo"].flatMap(cor => [`salao_${cor}`, `palco_${cor}`]), "palco_salvia", "entradaD_barro", "entradaM_barro",
  ...["pedidoD", "pedidoM"].flatMap(v => [`${v}_creme`, `${v}_salvia`]), ...["rosa", "creme", "caramelo", "azul"].map(cor => `muralM_${cor}`),
  ...PAREDES_DO_BANNER, ...["rosa", "creme", "salvia", "azul", "caramelo"].flatMap(cor => [`galho_${cor}`, `flor_${cor}`]),
];
const LARGURA_DA_MINI = 560;
const OBJETOS_DO_PAINEL = ["prazo", "categorias", "depoimentos", "novidades", "mensagens", "avisos", "copia", "seguranca", "estampas", "clientes", "avaliacoes", "cupons", "vendas", "ajustes", "conferencia"];

const miniaturaDaFita = peca => sharp(path.join(DESTINO, `mini-${peca}.webp`)).resize(240).webp({ quality: 80, alphaQuality: 88 }).toFile(path.join(DESTINO, `fita-${peca}.webp`));

async function gerar(navegador, nome){
  if(nome.startsWith("fita-")) return miniaturaDaFita(nome.slice("fita-".length));
  const pagina = await navegador.newPage({ viewport: { width: 800, height: 600 } });
  const erros = [];
  const objeto = nome.startsWith("painel-") && nome.slice("painel-".length);
  pagina.on("pageerror", erro => erros.push(erro.message));
  await pagina.route("http://cena.local/**", rota => {
    const caminho = new URL(rota.request().url()).pathname;
    if(caminho.startsWith("/modelo/")) {
      const modelo = stripTypeScriptTypes(fs.readFileSync(path.join(MODELO, `${path.basename(caminho)}.ts`), "utf8"));
      const extra = caminho.endsWith("/pecas") ? ["objetos-do-painel.js", "lembrancas.js"].map(a => fs.readFileSync(path.join(__dirname, a), "utf8")).join("\n") : "";
      return rota.fulfill({ body: `${modelo}\n${extra}`, contentType: "text/javascript" });
    }
    const arquivo = caminho.startsWith("/three/") ? path.join(RAIZ, "node_modules", caminho) : path.join(__dirname, "cena.html");
    rota.fulfill({ body: fs.readFileSync(arquivo), contentType: arquivo.endsWith(".js") ? "text/javascript" : "text/html" });
  });
  const parede = PAREDES_DO_BANNER.includes(nome) && nome.replace("parede", "banner");
  await pagina.goto(`http://cena.local/#${parede ? `${parede}::vazia` : objeto ? `larga:${objeto}` : /^(galho|flor)_/.test(nome) ? `${nome}:solto` : nome.replace("-", ":")}`);
  await pagina.waitForFunction("window.pronto", null, { timeout: 90000 }).catch(() => { throw new Error(`${nome}: ${erros.join("; ") || "a cena não terminou"}`); });
  const imagem = await pagina.evaluate("saida.toDataURL('image/png')");
  await pagina.close();
  const png = Buffer.from(imagem.split(",")[1], "base64");
  if(objeto) await sharp(png).resize(LARGURA_DA_MINI).webp({ quality: 84, alphaQuality: 92 }).toFile(path.join(RAIZ, "img", "painel", `${objeto}.webp`));
  else if(nome.startsWith("flor_")) await sharp(await sharp(png).trim().resize(56, 56, { fit: "contain", background: "#0000" }).png().toBuffer()).extend({ top: 24, bottom: 24, left: 164, right: 164, background: "#0000" }).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(DESTINO, `${nome}.webp`));
  else if(nome.startsWith("galho_")) await sharp(png).resize(420).webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(DESTINO, `${nome}.webp`));
  else await sharp(png).webp({ quality: 82, alphaQuality: 92 }).toFile(path.join(DESTINO, `${nome}.webp`));
  if(nome.startsWith("larga-")) await sharp(png).resize(LARGURA_DA_MINI).webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(DESTINO, `${nome.replace("larga-", "mini-")}.webp`));
  if(nome.startsWith("larga-") && fs.existsSync(path.join(DESTINO, `${nome.replace("larga-", "fita-")}.webp`))) await miniaturaDaFita(nome.replace("larga-", ""));
  console.log(nome);
}

(async () => {
  fs.mkdirSync(DESTINO, { recursive: true });
  const pedidas = process.argv.slice(2);
  const fila = pedidas.length ? pedidas : [...CENAS, ...PECAS_3D.map(p => `larga-${p}`), ...PECAS_COM_VERSO.map(p => `verso-${p}`), ...PECAS.map(p => `estreita-${p}`), ...OBJETOS_DO_PAINEL.map(o => `painel-${o}`)];
  const navegador = await playwright.chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  try {
    await Promise.all([0, 1].map(async () => { while(fila.length) await gerar(navegador, fila.shift()); }));
  } finally {
    await navegador.close();
  }
  await gerarBorradas();
})().catch(erro => { console.error(erro.message); process.exit(1); });
