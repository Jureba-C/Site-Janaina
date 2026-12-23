const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `plc-desempenho-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const RAIZ = path.join(__dirname, "..");
const pacote = require("../loja-ssr/entrada-servidor.cjs");
const { renderizarPagina } = pacote;
let desenhos = 0;
Object.defineProperty(pacote, "renderizarPagina", { value: dados => { desenhos++; return renderizarPagina(dados); }, configurable: true });
const caminhoDoPacote = require.resolve("../loja-ssr/entrada-servidor.cjs");
const moduloDoPacote = require.cache[caminhoDoPacote];
require("node:module")._extensions[".cjs"] = modulo => { modulo.exports = moduloDoPacote.exports; };
const loja = require("../lib/loja-ssr.js");
const dados = require("../lib/loja-dados.js");
const meta = { titulo: "t", descricao: "d", canonico: "c", imagem: "i" };

after(() => {
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

test("a página igual é desenhada uma vez só, e a que mudou é refeita na hora", () => {
  const primeira = loja.montarDocumento({ dados: dados.paginaProduto(1), meta });
  assert.equal(loja.montarDocumento({ dados: dados.paginaProduto(1), meta }), primeira);
  assert.equal(desenhos, 1);
  const mudou = dados.paginaProduto(1);
  mudou.pagina.produto.nome = "Caneca com nome novo";
  assert.match(loja.montarDocumento({ dados: mudou, meta }), /<h1[^>]*>Caneca com nome novo/);
  assert.equal(desenhos, 2);
});

test("guarda no máximo 60 páginas", () => {
  desenhos = 0;
  for(let i = 0; i <= 60; i++) loja.montarDocumento({ dados: dados.paginaBusca(`nada ${i}`), meta });
  loja.montarDocumento({ dados: dados.paginaBusca("nada 60"), meta });
  assert.equal(desenhos, 61);
  loja.montarDocumento({ dados: dados.paginaBusca("nada 0"), meta });
  assert.equal(desenhos, 62);
});

test("o arquivo de letras do português cobre o alfabeto e o completo só vem para o resto", () => {
  for(const folha of ["css/fonts.css", "loja/src/estilos/loja.css"]){
    const letras = [...fs.readFileSync(path.join(RAIZ, folha), "utf8").matchAll(/@font-face \{[^}]+\}/g)].map(m => m[0]);
    const faixas = bloco => bloco.match(/unicode-range: ([^;]+);/)[1].split(", ").map(f => f.slice(2).split("-").map(n => parseInt(n, 16)));
    const tem = (bloco, letra) => faixas(bloco).some(([de, ate = de]) => letra.codePointAt(0) >= de && letra.codePointAt(0) <= ate);
    const portugues = letras.filter(b => b.includes("-pt.woff2"));
    assert.equal(portugues.length, 5, folha);
    for(const bloco of portugues){
      const completo = letras.find(b => b.includes(bloco.match(/fonts\/(.+)-pt\.woff2/)[1] + "-latin.woff2"));
      for(const letra of "azAZ09R$áàâãéêíóôõúüçÁÀÂÃÉÊÍÓÔÕÚÜÇ–—“”‘’…•ªº›") assert.ok(tem(bloco, letra), `${folha}: ${letra}`);
      for(const letra of "èñöÈÑÖ€") assert.ok(!tem(bloco, letra) && tem(completo, letra), `${folha}: ${letra}`);
    }
  }
});
