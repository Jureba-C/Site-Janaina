const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-presentes-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const catalogo = require("../lib/catalogo.js");
const dados = require("../lib/loja-dados.js");
const { PECAS, ocasioesDePresente } = require("../lib/presentes.js");

after(() => {
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

const disponiveis = () => catalogo.getAllProductIds().map(id => ({ id, p: catalogo.effectiveProduct(id, catalogo.getProductOverridesMap()) }));
const ocasioes = (lista) => ocasioesDePresente(lista, dados.resumo);

test("oito ocasiões na ordem do desenho, cada uma com quatro ideias da própria categoria", () => {
  const { ocasioes: naPagina } = dados.paginaInicio().pagina;
  assert.deepEqual(naPagina.map(o => o.nome), ["Noivos", "Padrinhos", "Mãe", "Pai", "Professora", "Empresa", "Aniversário", "Namorados"]);
  const porId = new Map(disponiveis().map(i => [i.id, i.p]));
  for(const o of naPagina){
    assert.equal(o.ideias.length, 4, o.nome);
    assert.equal(new Set(o.ideias.map(i => i.produto.id)).size, 4, `${o.nome} repete produto`);
    for(const i of o.ideias){
      assert.ok(porId.get(i.produto.id).config.categorias.includes(o.slug), `${i.produto.nome} fora de ${o.nome}`);
      assert.ok(i.produto.recebeNome, `${i.produto.nome} não recebe nome`);
    }
  }
});

test("nenhum produto abre duas ocasiões", () => {
  const primeiras = ocasioes(disponiveis()).map(o => o.ideias[0].produto.id);
  assert.equal(new Set(primeiras).size, primeiras.length);
});

test("ideias de tipos diferentes quando a ocasião tem mais de um tipo", () => {
  for(const o of ocasioes(disponiveis()).filter(o => !["casamento", "padrinhos"].includes(o.slug))){
    assert.ok(new Set(o.ideias.map(i => i.produto.tipo)).size >= 3, o.nome);
  }
});

test("produto que some dá lugar a outro; ocasião com um produto só mostra uma ideia", () => {
  const semCopo = ocasioes(disponiveis().filter(i => i.id !== 27));
  const pai = semCopo.find(o => o.slug === "dia-dos-pais");
  assert.equal(pai.ideias.length, 4);
  assert.ok(!pai.ideias.some(i => i.peca === "chopp"));
  const soUma = ocasioes(disponiveis().filter(i => i.id === 32));
  assert.equal(soUma.find(o => o.slug === "casamento").ideias.length, 1);
  assert.ok(!soUma.some(o => o.slug === "dia-dos-pais"), "ocasião sem peça sai da lista");
});

test("cor esgotada não aparece na prateleira", () => {
  const lista = disponiveis().map(item => item.id !== 2 ? item : { ...item, p: { ...item.p, config: { ...item.p.config, variacoes: item.p.config.variacoes.map(g => ({ ...g, opcoes: g.opcoes.map(o => ({ ...o, esgotado: o.id === "rosa" })) })) } } });
  assert.ok(!ocasioes(lista).some(o => o.ideias.some(i => i.peca === "caneca-rosa")));
});

test("a página da ocasião começa pelo que lembra a pessoa, sem perder nem repetir produto", () => {
  const produtos = slug => {
    const { paginas } = dados.paginaCategoria(slug, {}).pagina;
    return Array.from({ length: paginas }, (_, i) => dados.paginaCategoria(slug, { pagina: i + 1 }).pagina.produtos.map(p => p.id)).flat();
  };
  assert.deepEqual(produtos("dia-dos-pais").slice(0, 3), [27, 3, 40]);
  assert.deepEqual(produtos("namorados").slice(0, 3), [13, 53, 25]);
  for(const { slug } of dados.paginaInicio().pagina.ocasioes){
    const lista = produtos(slug);
    const daCategoria = disponiveis().filter(({ p }) => p.config.categorias.includes(slug)).map(({ id }) => id);
    assert.deepEqual([...lista].sort((a, b) => a - b), daCategoria.sort((a, b) => a - b), slug);
  }
  assert.equal(dados.paginaCategoria("canecas", {}).pagina.produtos[0].id, 1, "categoria por tipo segue a ordem do painel");
});
