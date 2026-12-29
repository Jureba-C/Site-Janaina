const { test, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-banner-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const catalogo = require("../lib/catalogo.js");
const dados = require("../lib/loja-dados.js");
const vestidas = require("../loja/src/modelo/vestidas.json");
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

test("todo banner tem a cena do celular e a do computador", () => {
  assert.equal(inicio().destaques.length, 3);
  for(const { cena } of inicio().destaques) assert.ok(existe("estudio", `bannerD_${cena}.webp`) && existe("estudio", `bannerM_${cena}.webp`), cena);
});

test("toda peça com arte de exemplo existe e tem a imagem pronta", () => {
  for(const peca of Object.keys(vestidas)) assert.ok(PECAS_3D.includes(peca) && existe("prateleira", `vestida-${peca}.webp`), peca);
});

test("a página para empresas traz só peças à venda da categoria empresas", () => {
  mudancas[1] = { soldOut: true };
  const { produtos } = dados.paginaEmpresas().pagina;
  assert.equal(produtos.length, 8);
  const daCategoria = new Set(catalogo.getAllProductIds().filter(id => original(id, catalogo.getProductOverridesMap()).config.categorias.includes("empresas")));
  assert.ok(produtos.every(p => p.id !== 1 && daCategoria.has(p.id)));
});

test("nenhum print provisório sobra na loja", () => {
  mudancas[1] = { photos: ["/img/provisorias/caneca-rostinhos.jpg", "/api/products/photos/7"] };
  const paginas = [dados.paginaInicio(), dados.paginaEmpresas(), dados.paginaBusca(""), ...catalogo.getAllCategories().map(c => dados.paginaCategoria(c.slug, {})), ...catalogo.getAllProductIds().map(id => dados.paginaProduto(id)).filter(Boolean)];
  const achadas = new Set(paginas.flatMap(p => JSON.stringify(p).match(/\/img\/provisorias\/[^"]+/g) || []));
  assert.deepEqual([...achadas], []);
  assert.equal(dados.paginaProduto(1).pagina.produto.foto, "/api/products/photos/7", "a foto enviada pelo painel continua");
});
