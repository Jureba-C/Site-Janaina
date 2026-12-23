const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ler = arquivo => fs.readFileSync(path.join(__dirname, "..", arquivo), "utf8");

test("toda letra que a cliente pode escolher carrega nas telas de pedido e no painel", () => {
  const familias = [...ler("loja/src/componentes/Previa.tsx").matchAll(/familia: "([^",]+),/g)].map(m => m[1]);
  assert.ok(familias.length >= 5);
  const letras = ler("css/fonts.css");
  for (const familia of familias) assert.ok(letras.includes(`font-family: '${familia}'`), familia);
  for (const [, arquivo] of letras.matchAll(/url\((fonts\/[^)]+)\)/g)) assert.ok(fs.existsSync(path.join(__dirname, "..", "css", arquivo)), arquivo);
});
