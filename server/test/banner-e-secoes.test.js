const { test, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-banner-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const catalogo = require("../lib/catalogo.js");
const dados = require("../lib/loja-dados.js");
const { PAREDES_DO_BANNER } = require("../lib/cenas-do-banner.js");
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
const PERMITIDAS = ["canecas-alca-colorida", "xicaras-casamento", "garrafa-professores", "ipe-amarelo", "caneca-caixa-presente"].map(n => `/img/provisorias/${n}.jpg`);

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

test("a foto da loja troca o print no quadrinho do banner", () => {
  const ipes = () => inicio().destaques.find(d => d.link === "/categoria/ipes-brasilia");
  assert.equal(inicio().destaques.length, 5);
  assert.equal(ipes().src, "/img/provisorias/ipe-amarelo.jpg");
  mudancas[52] = { photos: ["/api/products/photos/9"] };
  assert.equal(ipes().src, "/api/products/photos/9");
});

test("todo banner tem a parede e as peças prontas no celular e no computador", () => {
  const existe = (nome) => fs.existsSync(path.join(__dirname, "..", "img", "prateleira", `${nome}.webp`));
  assert.deepEqual(PAREDES_DO_BANNER.filter(nome => !existe(nome)), []);
  for(const d of inicio().destaques){
    assert.ok(existe(`paredeD_${d.parede}`) && existe(`paredeC_${d.parede}`), d.parede);
    for(const { peca } of d.pecas) assert.ok(PECAS_3D.includes(peca) && existe(`mini-${peca}`) && existe(`larga-${peca}`), peca);
  }
});

test("a fita tem um papel para a cor de parede de cada banner", () => {
  const loja = path.join(__dirname, "..", "loja", "src");
  const fita = fs.readFileSync(path.join(loja, "componentes", "Desfile.tsx"), "utf8");
  const estilo = fs.readFileSync(path.join(loja, "estilos", "loja.css"), "utf8");
  for(const { parede } of inicio().destaques){
    assert.ok(fita.includes(`"${parede}"`), parede);
    assert.ok(estilo.includes(`.papel-${parede} {`) && estilo.includes(`.banner[data-parede="${parede}"] ~ .desfile .desfile-papel.papel-${parede}`), parede);
    assert.ok(estilo.includes(`.banner[data-parede="${parede}"] ~ .desfile :is(.desfile-galhos, .desfile-flores).papel-${parede}`) && ["galho", "flor"].every(n => fs.existsSync(path.join(__dirname, "..", "img", "prateleira", `${n}_${parede}.webp`))), `galho ${parede}`);
  }
});

test("nenhum print provisório sobra na loja, fora os cinco dos banners", () => {
  mudancas[1] = { photos: ["/img/provisorias/caneca-rostinhos.jpg", "/api/products/photos/7"] };
  const paginas = [dados.paginaInicio(), dados.paginaBusca(""), ...catalogo.getAllCategories().map(c => dados.paginaCategoria(c.slug, {})), ...catalogo.getAllProductIds().map(id => dados.paginaProduto(id)).filter(Boolean)];
  const achadas = new Set(paginas.flatMap(p => JSON.stringify(p).match(/\/img\/provisorias\/[^"]+/g) || []));
  assert.deepEqual([...achadas].sort(), [...PERMITIDAS].sort());
  assert.equal(dados.paginaProduto(1).pagina.produto.foto, "/api/products/photos/7", "a foto enviada pelo painel continua");
});
