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

test("cada produto tem cartão próprio para o link, em 1200 × 630 e leve para o WhatsApp", async () => {
  const { cenaDoCartao, versaoDoCartao, cartaoDoLink } = require("../lib/cartao-do-link.js");
  const visiveis = Object.keys(PRODUCTS).map(id => ({ id: Number(id), p: effectiveProduct(Number(id), getProductOverridesMap()) }));
  const cenas = visiveis.map(({ id, p }) => cenaDoCartao({ nome: p.name, config: p.config }));
  assert.equal(new Set(cenas.map(versaoDoCartao)).size, visiveis.length);
  cenas.forEach((c, i) => assert.equal(c.titulo, visiveis[i].p.name));
  for(const cena of [cenas[0], cenaDoCartao({ nome: "Placa", config: { ...effectiveProduct(59, getProductOverridesMap()).config, formato: "" } }), { ...cenas[0], peca: undefined, foto: { id: "x", dados: await sharp({ create: { width: 90, height: 60, channels: 3, background: "#a33" } }).jpeg().toBuffer() } }]){
    const imagem = await cartaoDoLink(cena);
    const info = await sharp(imagem).metadata();
    assert.deepEqual([info.width, info.height, info.format], [1200, 630, "jpeg"]);
    assert.ok(imagem.length < 300 * 1024);
  }
});

test("nome comprido, com acento ou com sinal de código não quebra o cartão do link", async () => {
  const { cenaDoCartao, cartaoDoLink } = require("../lib/cartao-do-link.js");
  const { config } = effectiveProduct(1, getProductOverridesMap());
  for(const nome of ["Caneca <b>&\"'", "Paralelepipedopneumoultramicroscopico", "Caneca de porcelana com alça de coração para a madrinha e o padrinho do casamento", " "]){
    assert.equal((await sharp(await cartaoDoLink(cenaDoCartao({ nome, config }))).metadata()).width, 1200);
  }
});

test("o cartão do link mostra a mesma estampa e o mesmo nome da capa, com a imagem dentro", async () => {
  await require("../lib/estampas-prontas.js").semearEstampasProntas();
  const { estampasDisponiveis, comTexturasDentro } = require("../lib/estampas.js");
  const { cenaDoCartao } = require("../lib/cartao-do-link.js");
  const { name, config } = effectiveProduct(1, getProductOverridesMap());
  const { arte } = cenaDoCartao({ nome: name, config, estampasDisponiveis: estampasDisponiveis(config) });
  assert.ok(arte.includes(`/api/estampas/${config.capa.estampa}/textura`));
  assert.ok(arte.includes(config.capa.nome));
  const pronta = comTexturasDentro(arte);
  assert.doesNotMatch(pronta, /\/api\/estampas/);
  assert.match(pronta, /href="data:image\//);
});

test("a prévia que vai no pacote de produção usa o fundo cinza do estúdio", () => {
  const { config } = effectiveProduct(1, getProductOverridesMap());
  const escolhas = require("../js/regras-produto.js").escolhasPadrao({ config });
  const svg = require("../lib/loja-ssr.js").svgDoItem({ tipo: "previa", config, escolhas, lado: "frente", fotos: {} });
  assert.match(svg, /<rect width="360" height="380" fill="#E2E2E0"\/>/);
});
