import path from "node:path";
import { createRequire } from "node:module";

const SERVIDOR = path.join(import.meta.dirname, "../.."), ENDERECO = process.argv[2] || "http://localhost:4620";
const pedir = createRequire(path.join(SERVIDOR, "package.json")), sharp = pedir("sharp"), { chromium } = pedir("playwright");

const navegador = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const [nome, width, deviceScaleFactor] of [["vitrine-marca", 1800, 1], ["vitrineM-marca", 500, 2]]) {
  const pagina = await navegador.newPage({ viewport: { width, height: 900 }, deviceScaleFactor, reducedMotion: "reduce" });
  await pagina.goto(`${ENDERECO}/empresas`, { waitUntil: "networkidle" });
  await pagina.getByLabel("Nome da empresa").fill("Sua marca");
  const tela = pagina.locator(".pe-vitrine canvas[data-pronta]");
  await tela.waitFor();
  const foto = await tela.evaluate(t => t.toDataURL("image/png"));
  await sharp(Buffer.from(foto.split(",")[1], "base64")).removeAlpha().webp({ quality: 88, smartSubsample: true }).toFile(path.join(SERVIDOR, "img/empresas", `${nome}.webp`));
}
await navegador.close();
