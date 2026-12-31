const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");
const sharp = require("sharp");

const RAIZ = path.join(__dirname, "..");
const PORTA = 3397;
const ORIGEM = `http://localhost:${PORTA}`;
const SAIDA = path.join(RAIZ, ".conferencia", "comparar-3d");
process.env.DB_PATH = path.join(os.tmpdir(), `comparar-3d-${process.pid}-${Date.now()}.db`);
const catalogo = require("../lib/catalogo.js");
const { caminhoDoProduto } = require("../js/produto-url.js");

const LARGURA = 410;
const ALTURA = 356;
const LIMITE_DE_PIXELS = 2;
const ESCONDER = ".galeria-lados,.galeria-acoes,.galeria-nota,.previa-3d-fechar,.previa-3d-dica,.aviso-cookies{visibility:hidden!important}";

async function subirServidor(){
  const filho = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server.js"], {
    cwd: RAIZ,
    env: { ...process.env, PORT: String(PORTA), CLIENT_ORIGIN: ORIGEM, NODE_ENV: "development", MAINTENANCE_MODE: "false" },
    stdio: "ignore",
  });
  const limite = Date.now() + 15000;
  for(;;){
    try{ if((await fetch(ORIGEM)).ok) return filho; }catch{}
    if(Date.now() > limite){ filho.kill(); throw new Error("o servidor não subiu em 15 s"); }
    await new Promise(ok => setTimeout(ok, 200));
  }
}

async function diferenca(a, b){
  const [x, y] = await Promise.all([a, b].map(foto => sharp(foto).resize(LARGURA, ALTURA, { fit: "fill" }).removeAlpha().raw().toBuffer()));
  let fortes = 0;
  const vizinhos = [-1, 0, 1].flatMap(linha => [-1, 0, 1].map(coluna => (linha * LARGURA + coluna) * 3));
  const parecido = (i, j) => (Math.abs(x[i] - y[j]) + Math.abs(x[i + 1] - y[j + 1]) + Math.abs(x[i + 2] - y[j + 2])) / 3 <= 45;
  for(let i = 0; i < x.length; i += 3) if(!vizinhos.some(d => parecido(i, i + d))) fortes++;
  return (fortes * 100) / (LARGURA * ALTURA);
}

async function comparar(contexto, id, nome, lado){
  const pagina = await contexto.newPage();
  const problemas = [];
  pagina.on("pageerror", erro => problemas.push(erro.message));
  try{
    await pagina.goto(ORIGEM + caminhoDoProduto(id, nome), { waitUntil: "networkidle" });
    const palco = pagina.locator(".galeria-palco");
    const botao = pagina.locator(".galeria-3d");
    if(!(await botao.count())) return problemas;
    const aba = pagina.locator(".galeria-lados [role=tab]").nth(1);
    if(lado === "verso"){
      if(!(await aba.count())) return problemas;
      await aba.click();
    }
    const campo = pagina.locator("#pers-nome");
    if(await pagina.locator("#aba-nome").count()) await pagina.locator("#aba-nome").click();
    if(await campo.count()) await campo.fill("Marina");
    await pagina.addStyleTag({ content: ESCONDER });
    await pagina.waitForTimeout(500);
    const previa = await palco.screenshot();
    await botao.evaluate(b => b.click());
    await pagina.locator(".previa-3d.pronta").waitFor({ timeout: 15000 });
    await pagina.waitForTimeout(700);
    const tresD = await palco.screenshot();
    const fortes = await diferenca(previa, tresD);
    const lados = await Promise.all([previa, tresD].map(foto => sharp(foto).resize(LARGURA * 2, ALTURA * 2, { fit: "fill" }).toBuffer()));
    await sharp({ create: { width: LARGURA * 4, height: ALTURA * 2, channels: 3, background: "#FFFFFF" } })
      .composite(lados.map((input, i) => ({ input, left: i * LARGURA * 2, top: 0 }))).jpeg({ quality: 85 }).toFile(path.join(SAIDA, `${id}-${lado}.jpg`));
    console.log(`${String(id).padStart(3)} ${lado.padEnd(6)} ${fortes.toFixed(2).padStart(5)}%  ${nome}`);
    if(fortes > LIMITE_DE_PIXELS) problemas.push(`o 3D está ${fortes.toFixed(1)}% diferente da prévia`);
  }catch(erro){
    problemas.push(erro.message.split("\n")[0]);
  }finally{
    await pagina.close();
  }
  return problemas;
}

async function principal(){
  fs.mkdirSync(SAIDA, { recursive: true });
  const overrides = catalogo.getProductOverridesMap();
  const pedidos = process.argv.slice(2).map(Number);
  const fila = (pedidos.length ? pedidos : catalogo.getAllProductIds()).flatMap(id => ["frente", "verso"].map(lado => [id, catalogo.effectiveProduct(id, overrides).name, lado]));
  const servidor = await subirServidor();
  const navegador = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const achados = [];
  try{
    await Promise.all([0, 1, 2, 3].map(async () => {
      const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
      while(fila.length){
        const [id, nome, lado] = fila.shift();
        for(const problema of await comparar(contexto, id, nome, lado)) achados.push(`${id} ${nome} (${lado}): ${problema}`);
      }
    }));
  }finally{
    await navegador.close();
    servidor.kill();
  }
  console.log(achados.length ? `\n${achados.join("\n")}` : "\nA prévia e o 3D estão iguais em todos os produtos.");
  process.exit(achados.length ? 1 : 0);
}

principal().catch(erro => { console.error(erro); process.exit(1); });
