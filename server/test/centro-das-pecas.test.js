const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const { PECAS_3D } = require("../js/pecas-3d.js");

const MODELO = path.join(__dirname, "..", "loja", "src", "modelo");
const caixas = JSON.parse(fs.readFileSync(path.join(MODELO, "caixas.json"), "utf8"));
const abrir = () => import(`data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(fs.readFileSync(path.join(MODELO, "formas.ts"), "utf8"))).toString("base64")}`);

test("toda peça 3D tem a medida da foto e fica no centro, com espaço para a alça", async () => {
  const { corposDaPeca, eixoDaPeca } = await abrir();
  for(const peca of PECAS_3D){
    assert.ok(caixas[peca], `${peca} sem medida: rode scripts/estudio/cenas.mjs`);
    const [esquerda, topo, direita, base] = caixas[peca], centro = (0.55 + eixoDaPeca(peca)) / 1.5;
    if(!corposDaPeca(peca) && peca !== "chaveiro-borla") assert.ok(Math.abs((esquerda + direita) / 2 - centro) < 0.014, `${peca} fora do centro`);
    const alcance = Math.max(direita - centro, centro - esquerda) * 1.5;
    assert.ok(alcance <= (peca.includes("coracao") ? 0.695 : 0.575), `${peca} passa do quadro: ${alcance.toFixed(3)}`);
    assert.ok(topo > 0 && base < 1 && esquerda >= 0 && direita < 1, `${peca} cortada na foto`);
  }
});
