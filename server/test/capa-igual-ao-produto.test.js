const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "capa-"));
process.env.DB_PATH = path.join(pasta, "teste.db");
const db = require("../lib/db.js");
const catalogo = require("../lib/catalogo.js");
const estampas = require("../lib/estampas.js");
const regras = require("../js/regras-produto.js");
const dados = require("../lib/loja-dados.js");
const lojaSsr = require("../lib/loja-ssr.js");
const { PRONTAS, PASTA, assinatura, semearEstampasProntas } = require("../lib/estampas-prontas.js");

before(() => semearEstampasProntas());
after(() => fs.rmSync(pasta, { recursive: true, force: true }));

const todos = () => {
  const mapa = catalogo.getProductOverridesMap();
  return catalogo.getAllProductIds().map(id => ({ id, produto: estampas.comEstampas(catalogo.effectiveProduct(id, mapa)) }));
};
const aceitar = escolhas => ({ ...escolhas, personalizacao: { ...escolhas.personalizacao, aceite: regras.VERSAO_DOS_TERMOS } });

test("a capa mostra a mesma estampa, letra e nome com que o produto abre", () => {
  const resumos = new Map(dados.paginaBusca("").pagina.produtos.map(p => [p.id, p]));
  for(const { id, produto } of todos()){
    const capa = resumos.get(id), aberto = regras.escolhasPadrao(produto).personalizacao;
    if(!capa) continue;
    assert.equal(capa.estampaVitrine?.id, aberto.estampa, produto.name);
    if(produto.config.personalizacao.ativa) assert.equal(capa.letra, aberto.letra || "cursiva", produto.name);
    assert.equal(capa.nomeDeExemplo, produto.config.capa?.nome || "", produto.name);
  }
  assert.equal(resumos.size, 77);
});

test("toda estampa de capa existe e serve na peça", () => {
  for(const { produto } of todos()){
    const pedida = produto.config.capa?.estampa;
    if(pedida) assert.ok(produto.estampasDisponiveis.some(e => e.id === pedida), `${produto.name}: ${pedida}`);
  }
});

test("todo produto que recebe nome tem capa com nome de exemplo", () => {
  for(const { produto } of todos()) if(produto.config.personalizacao.campos.nome?.ativo) assert.ok(produto.config.capa?.nome, produto.name);
});

test("o pedido guarda a estampa da capa e nunca o nome de exemplo", () => {
  for(const { produto } of todos()){
    const { escolhas } = regras.validarEscolhas(produto, aceitar(regras.escolhasPadrao(produto)), produto.config.qtdMinima || 1);
    assert.equal(escolhas.personalizacao.nome, undefined, produto.name);
    assert.equal(escolhas.personalizacao.estampa, regras.escolhasPadrao(produto).personalizacao.estampa, produto.name);
  }
});

test("a arte de produção e a cena do pedido saem sem o nome de exemplo", () => {
  const { produto } = todos()[0];
  const escolhas = regras.escolhasPadrao(produto);
  const comum = { config: produto.config, escolhas, lado: "frente", fotos: {} };
  assert.doesNotMatch(lojaSsr.svgDoItem({ ...comum, tipo: "arte" }), /Helena/);
  assert.doesNotMatch(lojaSsr.cenaDoItem({ ...comum, nome: produto.name, cena: "cartao" }), /Helena/);
  assert.match(lojaSsr.svgDoItem({ ...comum, tipo: "arte", escolhas: { ...escolhas, personalizacao: { ...escolhas.personalizacao, nome: "Theo" } } }), /<rect[^>]*fill="#FFFFFF"[\s\S]*Theo/);
});

test("a cor do nome é escolhida contra o fundo da estampa, não contra a peça", () => {
  const garrafa = todos().find(({ produto }) => produto.name === "Garrafa de alumínio 2 bicos").produto;
  const escolhas = regras.escolhasPadrao(garrafa);
  assert.equal(regras.fundoDoNome(escolhas), "#1E6B4A");
  assert.ok(regras.tintaClara(regras.tintaDoTexto(garrafa.config, escolhas)));
  const clara = { ...escolhas, personalizacao: { ...escolhas.personalizacao, corTexto: "clara", fundoDaEstampa: "#FFFFFF" } };
  const { escolhas: limpas } = regras.validarEscolhas(garrafa, aceitar(clara), 1);
  assert.equal(limpas.personalizacao.fundoDaEstampa, "#1E6B4A", "o fundo vem da estampa, não do navegador");
  assert.equal(limpas.personalizacao.corTexto, "clara");
});

test("as estampas prontas entram uma vez só e a que ela apagar não volta", async () => {
  assert.equal(db.listarEstampas().length, PRONTAS.length);
  db.apagarEstampa("mosaico");
  assert.equal(await semearEstampasProntas(), 0);
  assert.equal(db.lerEstampa("mosaico"), null);
  const { produto } = todos()[0];
  assert.equal(regras.escolhasPadrao(produto).personalizacao.estampa, undefined, "sem a estampa, o produto abre sem ela");
});

test("produto salvo no painel antes da capa existir ganha a capa, e o que ela escolher vence", () => {
  const base = catalogo.PRODUCTS[4].config;
  const { capa, ...antiga } = base;
  assert.ok(capa.estampa);
  const salvar = config => catalogo.effectiveProduct(4, new Map([[4, { config_json: JSON.stringify(config) }]])).config;
  assert.equal(salvar({ ...antiga, estampas: { ativa: false } }).capa.estampa, "coracoes");
  assert.equal(salvar({ ...antiga, estampas: { ativa: false } }).estampas.ativa, true);
  assert.equal(salvar({ ...antiga, capa: { estampa: null, nome: "Ana" }, estampas: { ativa: false } }).estampas.ativa, false);
});

test("as imagens guardadas das estampas prontas são do desenho atual", () => {
  const guardadas = JSON.parse(fs.readFileSync(path.join(PASTA, "assinaturas.json"), "utf8"));
  assert.deepEqual(guardadas, Object.fromEntries(PRONTAS.map(p => [p.id, assinatura(p)])), "rode node scripts/gerar-estampas-prontas.js");
});
