const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "link-")), "data.db");

const sharp = require("sharp");
const { PRODUCTS, effectiveProduct, getProductOverridesMap } = require("../lib/catalogo.js");
const { imagemDoLink, cenaDoProduto } = require("../lib/imagem-do-link.js");

test("toda peça sem foto tem imagem própria para o link, ou fica com a da loja", async () => {
  const produtos = Object.keys(PRODUCTS).map(id => effectiveProduct(Number(id), getProductOverridesMap())).filter(Boolean);
  const comCena = produtos.filter(p => p.config && cenaDoProduto(p));
  assert.ok(comCena.length > produtos.length / 2, `só ${comCena.length} de ${produtos.length}`);
  for(const p of comCena){
    const { peca, parede } = cenaDoProduto(p);
    for(const arquivo of [parede, peca.replace(/-base~[0-9a-f]{6}/, "-base")]) assert.ok(fs.existsSync(path.join(__dirname, "..", "img", "prateleira", arquivo)), `${p.name}: ${arquivo}`);
  }
  const info = await sharp(await imagemDoLink(comCena[0])).metadata();
  assert.deepEqual([info.width, info.height, info.format], [1200, 1138, "jpeg"]);
});

test("a imagem do link segue a cor escolhida e ignora opção que não existe", () => {
  const produto = effectiveProduct(10, getProductOverridesMap());
  const grupo = produto.config.variacoes.find(g => g.previa === "alca");
  const outra = cenaDoProduto(produto, { [grupo.id]: grupo.opcoes[1].id });
  assert.notEqual(outra.peca, cenaDoProduto(produto).peca);
  assert.equal(cenaDoProduto(produto, { [grupo.id]: "inventada", x: "y" }).peca, cenaDoProduto(produto).peca);
});

test("e-mail não usa mais o laço nem o texto da loja de laços", () => {
  const texto = fs.readFileSync(path.join(__dirname, "..", "lib", "email.js"), "utf8");
  for(const sobra of ["&#127872;", "mamães", "feita à mão"]) assert.ok(!texto.includes(sobra), sobra);
});

test("lembrete de carrinho leva a miniatura da peça na cor escolhida", () => {
  const { miniaturaParaEmail } = require("../lib/imagem-do-link.js");
  assert.equal(miniaturaParaEmail("https://loja.exemplo", "10", { variacoes: { alca: "azul" } }), "https://loja.exemplo/img/link/10.jpg?alca=azul");
  assert.match(fs.readFileSync(path.join(__dirname, "..", "scripts", "tarefas-periodicas.js"), "utf8"), /miniaturaParaEmail\(CLIENT_ORIGIN, item\.id, item\.escolhas\)/);
});
