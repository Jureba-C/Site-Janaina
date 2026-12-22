const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-pecas3d-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const catalogo = require("../lib/catalogo.js");
const { PECAS_3D, PECAS_COM_VERSO, pecaEm3d } = require("../js/pecas-3d.js");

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

test("todo produto com molde vira uma peça 3D, em qualquer cor que ele tenha", () => {
  for(const id of catalogo.getAllProductIds()){
    const { name, config } = produto(id);
    const cores = [null, ...config.variacoes.flatMap(g => g.opcoes.filter(o => o.hex).map(o => ({ onde: g.previa, hex: o.hex })))];
    for(const cor of cores){
      const nome = pecaEm3d({
        nome: name, molde: config.molde, formato: config.formato,
        corPeca: cor?.onde === "peca" ? cor.hex : config.corPeca,
        corAlca: cor?.onde === "alca" ? cor.hex : config.corAlca,
      });
      if(config.molde === "nenhum") assert.equal(nome, null, name);
      else assert.ok(PECAS_3D.includes(nome), `${name}: ${nome}`);
    }
  }
});

test("a cor escolhida leva à peça mais parecida", () => {
  assert.equal(peca("Caneca", "caneca", "#FFFFFF", "#F2A7BE"), "caneca-rosa");
  assert.equal(peca("Caneca", "caneca", "#1E1E1E", null), "caneca-preta");
  assert.equal(peca("Caneca de vidro", "caneca", "#FFFFFF", null), "vidro");
  assert.equal(peca("Torre de xícaras", "xicara", "#FFFFFF", null), "torre");
  assert.equal(peca("Copo", "copo", "#FFFFFF", null, "chopp"), "chopp");
  assert.equal(peca("Caixa de presente", "caixa", "#FFFFFF", null), "presente");
  assert.equal(peca("Ipê Brasília", "flor", "#FFFFFF", null), "ipe-amarelo");
});
