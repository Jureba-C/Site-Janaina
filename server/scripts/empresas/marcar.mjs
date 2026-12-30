import path from "node:path";
import { createRequire } from "node:module";

const SERVIDOR = path.join(import.meta.dirname, "../.."), ENDERECO = process.argv[2] || "http://localhost:4620";
const pedir = createRequire(path.join(SERVIDOR, "package.json")), sharp = pedir("sharp"), { chromium } = pedir("playwright");
const LARGURAS = { equipe: 1100, eventos: 1100, clientes: 1100, fila: 1500 };
const salvar = (foto, nome, largura) => sharp(foto).removeAlpha().resize(largura).webp({ quality: 88, smartSubsample: true }).toFile(path.join(SERVIDOR, "img/empresas", `${nome}.webp`));

const navegador = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
async function abrir(viewport, deviceScaleFactor) {
  const pagina = await navegador.newPage({ viewport, deviceScaleFactor, reducedMotion: "reduce" });
  await pagina.goto(`${ENDERECO}/empresas`, { waitUntil: "networkidle" });
  await pagina.getByRole("button", { name: "Terracota" }).click();
  await pagina.locator(".pe-topo canvas[data-pronta]").waitFor();
  return pagina;
}

const larga = await abrir({ width: 2000, height: 880 }, 1);
await larga.addStyleTag({ content: "body * { visibility: hidden !important; } .pe-palco { position: fixed !important; inset: 0; z-index: 9999; } .pe-palco canvas { visibility: visible !important; opacity: 1 !important; transition: none !important; }" });
await larga.waitForTimeout(800);
const topo = await larga.screenshot();
await salvar(topo, "topo-marca", 2000);
await salvar(topo, "topo-marca-m", 1300);

const estreita = await abrir({ width: 758, height: 900 }, 2);
for (const quadro of await estreita.locator(".pe-foto").all()) {
  await quadro.scrollIntoViewIfNeeded();
  await quadro.locator("canvas[data-pronta]").waitFor();
  const { nome, foto } = await quadro.evaluate(q => ({ nome: q.querySelector("img").getAttribute("src").match(/([\w-]+)-marca/)[1], foto: q.querySelector("canvas").toDataURL("image/png") }));
  await salvar(Buffer.from(foto.split(",")[1], "base64"), `${nome}-marca`, LARGURAS[nome] ?? 640);
}
await navegador.close();
