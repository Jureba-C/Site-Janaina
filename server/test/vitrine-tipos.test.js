const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-vitrine-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const dados = require("../lib/loja-dados.js");

after(() => {
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

test("Mais pedidas mistura os tipos em vez de mostrar só canecas", () => {
  const { pagina } = dados.paginaInicio();
  const maisPedidas = pagina.vitrines.find(v => v.id === "mais-pedidas");
  const tipos = new Set(maisPedidas.produtos.map(p => p.tipo));
  assert.ok(tipos.size >= 4, `só ${tipos.size} tipo(s) na vitrine`);
  assert.equal(maisPedidas.produtos[0].nome, "Caneca porcelana branca", "o selo Mais pedida vem primeiro");
});

test("as abas da vitrine são por tipo e cada aba só tem aquele tipo", () => {
  const { pagina } = dados.paginaInicio();
  for(const aba of pagina.vitrines.filter(v => v.id !== "mais-pedidas")){
    assert.ok(aba.produtos.length > 0, `aba ${aba.id} vazia`);
    const daCategoria = new Set(dados.paginaCategoria(aba.id, {}).pagina.produtos.map(p => p.id));
    assert.ok(aba.produtos.every(p => daCategoria.has(p.id)), `aba ${aba.id} com produto de outro tipo`);
  }
  assert.deepEqual(pagina.vitrines.map(v => v.id), ["mais-pedidas", "canecas", "garrafas-e-termicos", "xicaras-e-kits", "vidros-e-copos", "botons"]);
});

test("o cartão leva as cores do produto quando ele tem variação de cor", () => {
  const { pagina } = dados.paginaInicio();
  const todos = pagina.vitrines.flatMap(v => v.produtos);
  const colorida = todos.find(p => p.nome === "Caneca alça e dentro colorida");
  assert.ok(colorida.cores.length >= 2);
  for(const hex of colorida.cores) assert.match(hex, /^#[0-9A-F]{6}$/i);
  const branca = todos.find(p => p.nome === "Caneca porcelana branca");
  assert.deepEqual(branca.cores, []);
});

test("Combina com você também traz outros tipos além do mesmo tipo", () => {
  const { pagina } = dados.paginaProduto(1);
  assert.equal(pagina.relacionados.length, 4);
  assert.ok(new Set(pagina.relacionados.map(p => p.tipo)).size >= 2);
  assert.ok(pagina.relacionados.every(p => p.id !== 1));
});

test("a página de categoria conta os produtos do tipo", () => {
  assert.equal(dados.paginaCategoria("botons", {}).pagina.total, 5);
});

test("a busca acha masculino, feminino, singular e plural da mesma palavra", () => {
  const total = (q) => dados.paginaBusca(q).pagina.produtos.length;
  assert.ok(total("professora") > 0, "professora acha os produtos de Professores");
  assert.equal(total("professora"), total("professores"));
  assert.equal(total("caneca"), total("canecas"));
  assert.equal(total("xicaras"), total("xícara"));
  assert.ok(total("caneca preta") >= 1);
  assert.equal(total("palavrasemsentido"), 0);
});

test("cada aba da vitrine tem a sua peça 3D na prateleira", () => {
  const { pagina } = dados.paginaInicio();
  const raiz = path.join(__dirname, "..");
  const mapa = fs.readFileSync(path.join(raiz, "loja/src/paginas/Inicio.tsx"), "utf8").match(/PECA_DA_ABA[^=]*= \{([\s\S]*?)\n\};/)[1];
  const pecas = Object.fromEntries([...mapa.matchAll(/"([\w-]+)": \{ peca: "([\w-]+)"/g)].map(([, aba, peca]) => [aba, peca]));
  for(const { id } of pagina.vitrines) assert.ok(fs.existsSync(path.join(raiz, `img/prateleira/fita-${pecas[id]}.webp`)), id);
});

test("o realce azul do Android ao tocar fica desligado em todas as páginas", () => {
  const raiz = path.join(__dirname, "..");
  for(const folha of ["css/style.css", "loja/src/estilos/loja.css"]) assert.match(fs.readFileSync(path.join(raiz, folha), "utf8"), /html\s*\{\s*-webkit-tap-highlight-color:\s*transparent/);
  for(const pagina of fs.readdirSync(raiz).filter(f => f.endsWith(".html"))) assert.match(fs.readFileSync(path.join(raiz, pagina), "utf8"), /css\/style\.css/, pagina);
});
