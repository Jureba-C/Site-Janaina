const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-nome-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const catalogo = require("../lib/catalogo.js");
const dados = require("../lib/loja-dados.js");
const regras = require("../js/regras-produto.js");

after(() => {
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

const todos = () => dados.paginaBusca("").pagina.produtos;

test("o nome sai sem emoji, sem espaço sobrando e com até 20 letras", () => {
  assert.equal(regras.limparNome("  Ana   Lú 🌸 "), "Ana Lú");
  assert.equal(regras.limparNome("José & D'Ávila"), "José & D'Ávila");
  assert.equal(regras.limparNome("👩‍🍳🇧🇷❤️"), "");
  assert.equal(regras.limparNome("   "), "");
  assert.equal(regras.limparNome(null), "");
  assert.equal(regras.limparNome("a".repeat(25)).length, 20);
  assert.equal(regras.limparNome("Turma 2027"), "Turma 2027");
});

test("só 12 produtos não recebem nome no cartão", () => {
  assert.deepEqual(todos().filter(p => !p.recebeNome).map(p => p.nome).sort(), [
    "Base de madeira com mini buquê", "Base para azulejo", "Caixa de presente", "Cesta de presente",
    "Difusor de chá com saquinho de algodão", "Ipê Brasília artesanal", "Mini buquê de flores secas",
    "Mini coador", "Mini polaroid de mesa", "Pires de madeira", "Tampa de bambu para caneca", "Tessel para chaveiro",
  ]);
});

test("o cartão usa a arte e a letra com que o produto abre", () => {
  for(const r of todos().filter(p => p.recebeNome)){
    const { config, price } = catalogo.effectiveProduct(r.id, catalogo.getProductOverridesMap());
    const padrao = regras.escolhasPadrao({ price, config }).personalizacao;
    assert.equal(r.arte, padrao.arte || "nome", r.nome);
    assert.equal(r.letra, padrao.letra || "cursiva", r.nome);
  }
});

test("acessório que não é caixa não usa o desenho da caixa", () => {
  const comCaixa = todos().filter(p => p.molde === "caixa").map(p => p.nome).sort();
  assert.deepEqual(comCaixa, ["Caixa de MDF com tampa personalizada", "Caixa de presente", "Potinho do amor"]);
  const { pagina } = dados.paginaInicio();
  const naHome = [...pagina.vitrines.flatMap(v => v.produtos), ...pagina.tipos.map(t => t.exemplo).filter(Boolean)];
  assert.ok(naHome.every(p => p.molde !== "nenhum"));
});

test("o cartão leva a primeira cor da variação", () => {
  const colorida = todos().find(p => p.nome === "Caneca alça e dentro colorida");
  assert.equal(colorida.corAlca, colorida.cores[0]);
});
