const { test, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-banner-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const catalogo = require("../lib/catalogo.js");
const dados = require("../lib/loja-dados.js");
const { PECAS_3D } = require("../js/pecas-3d.js");

const original = catalogo.effectiveProduct;
let mudancas = {};
catalogo.effectiveProduct = (id, overrides) => {
  const p = original(id, overrides);
  return p && mudancas[id] ? { ...p, ...mudancas[id] } : p;
};

beforeEach(() => { mudancas = {}; });
after(() => {
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

const inicio = () => dados.paginaInicio().pagina;
const existe = (...partes) => fs.existsSync(path.join(__dirname, "..", "img", ...partes));

test("a caneca do banner é a de alça colorida; esgotada ou oculta, entra outra", () => {
  assert.equal(inicio().canecaDoBanner.produto.nome, "Caneca alça e dentro colorida");
  for(const mudanca of [{ soldOut: true }, { hidden: true }]){
    mudancas[2] = mudanca;
    const { produto } = inicio().canecaDoBanner;
    assert.notEqual(produto.id, 2);
    assert.equal(produto.molde, "caneca");
    assert.ok(produto.recebeNome);
  }
});

test("todo banner tem foto, e o filme que liga os três é leve, para o celular e para o computador", () => {
  assert.equal(inicio().destaques.length, 3);
  for(const [tela, limite] of [["M", 800], ["D", 1500]]){
    for(const { cena } of inicio().destaques) assert.ok(existe("estudio", `anima${tela}_${cena}.webp`), cena);
    const peso = fs.statSync(path.join(__dirname, "../img/estudio", `anima${tela}_historia.mp4`)).size / 1024;
    assert.ok(peso > 100 && peso < limite, `${tela}: ${Math.round(peso)} KB`);
  }
});

test("as canecas dos três passos são combinações que dá para comprar", async () => {
  await require("../lib/estampas-prontas.js").semearEstampasProntas();
  const { produto, combinacoes } = inicio().canecaDoBanner;
  const { config } = original(produto.id, catalogo.getProductOverridesMap());
  assert.ok(combinacoes.length >= 3);
  for(const { cor, estampa } of combinacoes){
    assert.ok(config.variacoes.some(g => g.opcoes.some(o => o.id === cor.id && o.hex === cor.hex)), cor.id);
    assert.ok(require("../lib/estampas.js").estampasDisponiveis(config).some(e => e.id === estampa.id), estampa.id);
  }
});

test("a página para empresas mostra nome e preço do catálogo, e só o que está à venda", () => {
  const todas = dados.paginaEmpresas().pagina.pecas;
  assert.equal(todas.length, 8);
  const vitrine = ["vitrine", "vitrineM"].flatMap(v => ["marca", "camadas", "mapa", "azul", "verde", "laranja", "vinho", "amarelo", "preto"].map(p => `${v}-${p}`));
  for(const foto of [...todas.map(p => p.cena), ...vitrine]) assert.ok(fs.existsSync(path.join(__dirname, "..", "img", "empresas", `${foto}.webp`)), foto);
  assert.doesNotMatch(JSON.stringify(todas), /chopp/i);
  mudancas[1] = { soldOut: true };
  mudancas[3] = { price: 57.5, name: "Caneca preta nova" };
  const { pecas } = dados.paginaEmpresas().pagina;
  assert.ok(!pecas.some(p => p.cena === "peca-branca"));
  const preta = pecas.find(p => p.cena === "peca-preta");
  assert.deepEqual([preta.nome, preta.preco], ["Caneca preta nova", 57.5]);
});

test("nenhum print provisório sobra na loja", () => {
  mudancas[1] = { photos: ["/img/provisorias/caneca-rostinhos.jpg", "/api/products/photos/7"] };
  const paginas = [dados.paginaInicio(), dados.paginaEmpresas(), dados.paginaBusca(""), ...catalogo.getAllCategories().map(c => dados.paginaCategoria(c.slug, {})), ...catalogo.getAllProductIds().map(id => dados.paginaProduto(id)).filter(Boolean)];
  const achadas = new Set(paginas.flatMap(p => JSON.stringify(p).match(/\/img\/provisorias\/[^"]+/g) || []));
  assert.deepEqual([...achadas], []);
  assert.equal(dados.paginaProduto(1).pagina.produto.foto, "/api/products/photos/7", "a foto enviada pelo painel continua");
});
