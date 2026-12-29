const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "estampas-")), "vazio.db");
const { PRONTAS, PASTA, gerarPng, arquivoDaPronta, assinatura } = require("../lib/estampas-prontas.js");
const { prepararImagens } = require("../lib/estampas.js");

(async () => {
  fs.mkdirSync(PASTA, { recursive: true });
  const assinaturas = {};
  for (const pronta of PRONTAS) {
    const { original, textura, miniatura } = await prepararImagens(await gerarPng(pronta));
    fs.writeFileSync(arquivoDaPronta(pronta.id, "png"), original);
    fs.writeFileSync(arquivoDaPronta(pronta.id, "jpg"), textura);
    fs.writeFileSync(arquivoDaPronta(pronta.id, "webp"), miniatura);
    assinaturas[pronta.id] = assinatura(pronta);
  }
  fs.writeFileSync(path.join(PASTA, "assinaturas.json"), JSON.stringify(assinaturas, null, 2) + "\n");
  console.log(`${PRONTAS.length} estampas gravadas em lib/estampas-prontas/`);
})();
