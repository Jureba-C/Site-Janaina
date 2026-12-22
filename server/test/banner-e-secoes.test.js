const { test, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-banner-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const catalogo = require("../lib/catalogo.js");
const dados = require("../lib/loja-dados.js");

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
const PERMITIDAS = ["/img/provisorias/canecas-alca-colorida.jpg", "/img/provisorias/xicaras-casamento.jpg", "/img/provisorias/garrafa-professores.jpg"];

test("a caneca do banner é a de alça colorida, com quatro cores", () => {
  const { canecaDoBanner } = inicio();
  assert.equal(canecaDoBanner.produto.nome, "Caneca alça e dentro colorida");
  assert.deepEqual(canecaDoBanner.cores.map(c => c.id), ["rosa", "azul", "verde", "amarelo"]);
  assert.equal(canecaDoBanner.totalDeCores, 11);
});

test("cor esgotada dá lugar a outra no banner", () => {
  const p = original(2, catalogo.getProductOverridesMap());
  const variacoes = p.config.variacoes.map(g => ({ ...g, opcoes: g.opcoes.map(o => ({ ...o, esgotado: o.id === "rosa" })) }));
  mudancas[2] = { config: { ...p.config, variacoes } };
  const { canecaDoBanner } = inicio();
  assert.equal(canecaDoBanner.cores.length, 4);
  assert.ok(!canecaDoBanner.cores.some(c => c.id === "rosa"));
  assert.equal(canecaDoBanner.totalDeCores, 10);
});

test("caneca colorida esgotada ou oculta: entra outra caneca, sem cores", () => {
  for(const mudanca of [{ soldOut: true }, { hidden: true }]){
    mudancas[2] = mudanca;
    const { canecaDoBanner } = inicio();
    assert.notEqual(canecaDoBanner.produto.id, 2);
    assert.equal(canecaDoBanner.produto.molde, "caneca");
    assert.ok(canecaDoBanner.produto.recebeNome);
    assert.deepEqual(canecaDoBanner.cores, []);
  }
});

test("ipê e caixa de presente vão com desenho até ter foto da loja", () => {
  const doTopo = (link) => inicio().destaques.find(d => d.link === link);
  assert.equal(inicio().destaques.length, 5);
  assert.equal(doTopo("/categoria/ipes-brasilia").peca.molde, "flor");
  assert.equal(doTopo("/categoria/acessorios-e-embalagens").peca.molde, "caixa");
  mudancas[52] = { photos: ["/api/products/photos/9"] };
  const comFoto = doTopo("/categoria/ipes-brasilia");
  assert.equal(comFoto.src, "/api/products/photos/9");
  assert.equal(comFoto.peca, null);
});

test("nenhum print provisório sobra na loja, fora os três dos banners", () => {
  mudancas[1] = { photos: ["/img/provisorias/caneca-rostinhos.jpg", "/api/products/photos/7"] };
  const paginas = [dados.paginaInicio(), dados.paginaBusca(""), ...catalogo.getAllCategories().map(c => dados.paginaCategoria(c.slug, {})), ...catalogo.getAllProductIds().map(id => dados.paginaProduto(id)).filter(Boolean)];
  const achadas = new Set(paginas.flatMap(p => JSON.stringify(p).match(/\/img\/provisorias\/[^"]+/g) || []));
  assert.deepEqual([...achadas].sort(), [...PERMITIDAS].sort());
  assert.equal(dados.paginaProduto(1).pagina.produto.foto, "/api/products/photos/7", "a foto enviada pelo painel continua");
});

test("ipês e pedidos em quantidade usam peças da própria coleção", () => {
  const { ipes, pedidos } = inicio();
  assert.equal(ipes.length, 3);
  assert.equal(ipes[1].molde, "flor");
  assert.equal(pedidos.casamento.molde, "xicara");
  assert.equal(pedidos.empresas.molde, "garrafa");
  const tipos = inicio().tipos;
  assert.equal(tipos.find(t => t.slug === "ipes-brasilia").exemplo.molde, "flor");
  assert.equal(tipos.find(t => t.slug === "acessorios-e-embalagens").exemplo.molde, "caixa");
});
