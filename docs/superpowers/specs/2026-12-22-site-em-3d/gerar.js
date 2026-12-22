const fs = require("node:fs");
const path = require("node:path");
const playwright = require("/Users/caio/Códigos/Janaina ( Canecas )/server/node_modules/playwright");
const sharp = require("/Users/caio/Códigos/Janaina ( Canecas )/server/node_modules/sharp");
const { PECAS } = {PECAS:[]};

const RAIZ = "/Users/caio/Códigos/Janaina ( Canecas )/server";
const DESTINO = path.join(__dirname,"img");
const MODOS = ["larga", "estreita"];

async function gerar(navegador, nome){
  const pagina = await navegador.newPage({ viewport: { width: 800, height: 600 } });
  const erros = [];
  pagina.on("pageerror", erro => erros.push(erro.message));
  await pagina.route("http://cena.local/**", rota => {
    const caminho = new URL(rota.request().url()).pathname;
    const arquivo = caminho.startsWith("/three/") ? path.join(RAIZ, "node_modules", caminho) : path.join(__dirname, "cena.html");
    rota.fulfill({ body: fs.readFileSync(arquivo), contentType: arquivo.endsWith(".js") ? "text/javascript" : "text/html" });
  });
  await pagina.goto(`http://cena.local/#${nome.replace("-", ":")}`);
  await pagina.waitForFunction("window.pronto", null, { timeout: 90000 }).catch(() => { throw new Error(`${nome}: ${erros.join("; ") || "a cena não terminou"}`); });
  const imagem = await pagina.evaluate("saida.toDataURL('image/png')");
  await pagina.close();
  await sharp(Buffer.from(imagem.split(",")[1], "base64")).webp({ quality: 82, alphaQuality: 92 }).toFile(path.join(DESTINO, `${nome}.webp`));
  console.log(nome);
}

(async () => {
  fs.mkdirSync(DESTINO, { recursive: true });
  const pedidas = process.argv.slice(2);
  const fila = pedidas.length ? pedidas : MODOS.flatMap(modo => [modo, ...PECAS.map(peca => `${modo}-${peca}`)]);
  const navegador = await playwright.chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  try {
    await Promise.all([0, 1].map(async () => { while(fila.length) await gerar(navegador, fila.shift()); }));
  } finally {
    await navegador.close();
  }
})().catch(erro => { console.error(erro.message); process.exit(1); });
