const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-pecas3d-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const catalogo = require("../lib/catalogo.js");
const lojaDados = require("../lib/loja-dados.js");
const { montarDocumento } = require("../lib/loja-ssr.js");
const regras = require("../js/regras-produto.js");
const { PECAS_3D, PECAS_COM_VERSO, COM_COR_EXATA, semCor, pecaEm3d } = require("../js/pecas-3d.js");
const sharp = require("sharp");
const { imagemNaCor, pedidoValido } = require("../lib/cor-exata.js");

after(() => {
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

const produto = (id) => catalogo.effectiveProduct(id, catalogo.getProductOverridesMap());
const peca = (nome, molde, corPeca, corAlca, formato = "") => pecaEm3d({ nome, molde, formato, corPeca, corAlca });

test("toda peça 3D tem a imagem grande e a pequena, e o verso quando tem alça", () => {
  const pasta = path.join(__dirname, "..", "img", "prateleira");
  const nomes = [...PECAS_3D.flatMap(p => [`larga-${p}`, `mini-${p}`]), ...PECAS_COM_VERSO.map(p => `verso-${p}`), "cartao_rosa", "cartao_creme", "palco_rosa", "trio_azul", ...["creme", "salvia"].flatMap(c => [`pedidoD_${c}`, `pedidoM_${c}`])];
  assert.deepEqual(nomes.filter(n => !fs.existsSync(path.join(pasta, `${n}.webp`))), []);
});

test("todo produto vira a peça dele em qualquer cor, modelo ou temperatura", () => {
  for(const id of catalogo.getAllProductIds()){
    const { name, config } = produto(id);
    const cores = [null, ...config.variacoes.flatMap(g => g.opcoes.filter(o => o.hex).map(o => ({ onde: g.previa, hex: o.hex })))];
    const modelos = [undefined, ...config.variacoes.filter(g => g.id === "modelo").flatMap(g => g.opcoes.map(o => o.id))];
    for(const cor of cores) for(const modelo of modelos) for(const quente of config.magica ? [false, true] : [false]){
      const nome = pecaEm3d({
        nome: name, molde: config.molde, formato: config.formato, magica: config.magica, modelo,
        corPeca: quente ? "#FFFFFF" : config.magica ? "#1E1E1E" : cor?.onde === "peca" ? cor.hex : config.corPeca,
        corAlca: cor?.onde === "alca" ? cor.hex : config.corAlca,
      });
      assert.ok(PECAS_3D.includes(semCor(nome)), `${name}: ${nome}`);
    }
  }
});

test("todo produto monta a página com a arte na peça", () => {
  for(const id of catalogo.getAllProductIds()){
    const html = montarDocumento({ dados: lojaDados.paginaProduto(id), meta: { titulo: "", descricao: "", canonico: "/", imagem: "" } });
    assert.match(html, /class="galeria/, produto(id).name);
  }
});

test("peça que recebe arte mostra a arte, e peça esgotada não vira sugestão", () => {
  const { renderizarCenaDaPeca } = require("../loja-ssr/entrada-servidor.cjs");
  assert.equal(typeof renderizarCenaDaPeca, "function");
  for(const id of catalogo.getAllProductIds()){
    const dados = lojaDados.paginaProduto(id);
    const { config, name } = produto(id);
    if(config.personalizacao.ativa && !config.magica){
      const html = montarDocumento({ dados, meta: { titulo: "", descricao: "", canonico: "/", imagem: "" } });
      assert.match(html, /class="arte-entra"/, name);
    }
    assert.ok(dados.pagina.extras.every(p => !p.esgotado), name);
  }
});

test("produto editado no painel antes dos formatos continua com a peça certa", () => {
  const { config, ...resto } = produto(4);
  const mapa = new Map([[4, { config_json: JSON.stringify({ ...config, formato: "" }), name: resto.name }]]);
  assert.equal(catalogo.effectiveProduct(4, mapa).config.formato, "mini");
});

test("a cor e o modelo escolhidos levam à peça certa", () => {
  assert.equal(peca("Caneca", "caneca", "#FFFFFF", "#F2A7BE"), "caneca-rosa");
  assert.equal(peca("Caneca", "caneca", "#1E1E1E", null), "caneca-preta");
  assert.equal(peca("Caneca", "caneca", "#FFFFFF", null, "vidro"), "vidro");
  assert.equal(peca("Torre", "xicara", "#FFFFFF", null, "torre"), "torre");
  assert.equal(peca("Copo", "copo", "#FFFFFF", null, "chopp"), "chopp");
  assert.equal(peca("Caixa de presente", "caixa", "#FFFFFF", null), "caixinha");
  assert.equal(peca("Ipê Brasília", "flor", "#FFFFFF", null), "ipe-amarelo");
  assert.equal(peca("Ipê Brasília", "flor", "#6A48D0", null, "ipe"), "ipe-roxo");
  const porModelo = id => { const p = produto(id); return p.config.variacoes.find(g => g.id === "modelo").opcoes.map(o => pecaEm3d({ nome: p.name, molde: p.config.molde, formato: p.config.formato, corPeca: p.config.corPeca, modelo: o.id })); };
  assert.deepEqual(porModelo(55), ["chaveiro", "chaveiro-borla"]);
  assert.deepEqual(porModelo(58), ["quebra-24", "quebra-48", "quebra-60"]);
  assert.deepEqual(porModelo(59), ["mousepad-retangular", "mousepad-ergonomico", "mousepad-apoio"]);
  assert.deepEqual(porModelo(70), ["coador-madeira", "coador-metal"]);
  const inox = produto(40).config;
  assert.equal(pecaEm3d({ nome: "Garrafa inox prata", molde: "garrafa", formato: inox.formato, corPeca: inox.corPeca }), "garrafa-inox");
  const modelos = produto(23).config.variacoes.find(g => g.id === "modelo").opcoes.map(o => pecaEm3d({ nome: "Caneca de vidro", molde: "caneca", formato: "vidro", corPeca: "#EEF1F2", modelo: o.id }));
  assert.deepEqual(modelos, ["vidro", "vidro-coracao", "vidro-jateado"]);
  const kits = produto(33).config.variacoes.find(g => g.id === "modelo").opcoes.map(o => pecaEm3d({ nome: "Kit", molde: "xicara", formato: "kit", corPeca: "#FFFFFF", modelo: o.id }));
  assert.equal(new Set(kits).size, kits.length);
});

test("a caneca com colher só mostra as cores que existem em cada base", () => {
  const { config } = produto(10);
  const cor = config.variacoes.find(g => g.id === "cor");
  const daBase = modelo => cor.opcoes.filter(o => regras.opcaoExiste(config, { modelo }, cor, o)).map(o => o.id);
  assert.deepEqual(daBase("conica"), ["laranja", "amarelo", "vermelho-escuro", "azul-escuro", "preto"]);
  assert.deepEqual(daBase("reta"), ["laranja", "amarelo", "azul", "verde-claro", "vermelho", "rosa"]);
  assert.deepEqual(regras.trocarVariacao(config, { modelo: "conica", cor: "preto" }, "modelo", "reta"), { modelo: "reta", cor: "laranja" });
  assert.deepEqual(regras.trocarVariacao(config, { modelo: "conica", cor: "amarelo" }, "modelo", "reta"), { modelo: "reta", cor: "amarelo" });
});

test("alça preta não vira a caneca toda preta", () => {
  assert.equal(peca("Caneca", "caneca", "#FFFFFF", "#1E1E1E"), "caneca-alcapreta");
});

test("cor nova cadastrada no painel pinta a peça no tom exato", async () => {
  const nome = peca("Caneca", "caneca", "#FFFFFF", "#7A4DFF");
  assert.equal(nome, "caneca-base~7a4dff");
  const imagem = await imagemNaCor(`mini-${nome}.webp`);
  const { data } = await sharp(imagem).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let parecidos = 0;
  for(let i = 0; i < data.length; i += 4) if(data[i + 3] > 250 && Math.abs(data[i] - 122) < 14 && Math.abs(data[i + 1] - 77) < 14 && Math.abs(data[i + 2] - 255) < 14) parecidos++;
  assert.ok(parecidos > 800, `só ${parecidos} pontos na cor escolhida`);
});

test("toda família de cor tem as imagens que pintam o tom exato", () => {
  const pasta = path.join(__dirname, "..", "img", "prateleira");
  assert.deepEqual(COM_COR_EXATA.flatMap(f => ["base", "breu"].map(t => `mini-${f}-${t}.webp`)).filter(n => !fs.existsSync(path.join(pasta, n))), []);
});

test("só monta imagem colorida de peça que existe", () => {
  for(const ruim of ["larga-nada-base~ff0000.webp", "larga-caneca-base~zz0000.webp", "larga-../caneca-base~ff0000.webp", "cartao_rosa~ff0000.webp"]) assert.equal(pedidoValido(ruim), null, ruim);
});
