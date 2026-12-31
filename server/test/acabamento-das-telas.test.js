const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const BANCO = path.join(os.tmpdir(), `plc-acabamento-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = BANCO;
const dados = require("../lib/loja-dados.js");
const { renderizarPagina } = require("../loja-ssr/entrada-servidor.cjs");

const RAIZ = path.join(__dirname, "..");
const paginas = fs.readdirSync(RAIZ).filter(f => f.endsWith(".html"));
const ler = arquivo => fs.readFileSync(path.join(RAIZ, arquivo), "utf8");

after(() => {
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(BANCO + s); } catch {} }
});

test("etiqueta preta no cartão só quando muda a decisão da cliente", () => {
  const html = renderizarPagina(dados.paginaCategoria("canecas", {}));
  const selos = [...html.matchAll(/<span class="selo[^"]*">([^<]+)<\/span>/g)].map(m => m[1]);
  assert.ok(selos.includes("Mais pedida"));
  for(const selo of selos) assert.ok(["Mais pedida", "Novidade", "Últimas peças", "Esgotado"].includes(selo), selo);
  assert.ok(html.includes("cartao-produto-medida\">325 ml · 11 cores<"), "as cores aparecem junto da medida");
});

test("toda página fora da loja deixa pular direto para o conteúdo", () => {
  assert.ok(paginas.length >= 15);
  for(const pagina of paginas){
    assert.match(ler(pagina), /<body[^>]*>\s*<a class="pular" href="#conteudo">/, pagina);
    assert.equal(ler(pagina).match(/id="conteudo"/g)?.length, 1, pagina);
  }
});

test("nenhum texto provisório aparece para a cliente", () => {
  for(const pagina of paginas) assert.doesNotMatch(ler(pagina), /\[[^\]\n]*(confirmar|Janaina)[^\]\n]*\]/i, pagina);
});

test("os endereços das partes de trocas e prazos continuam valendo", () => {
  const politica = ler("politica.html");
  for(const parte of ["arrependimento", "trocas", "prazos", "pagamento", "privacidade", "fotos", "quem-somos"]) assert.ok(politica.includes(`id="${parte}"`), parte);
  assert.match(politica, /js\/politica\.js/);
});

test("a categoria se chama Bottons e o endereço antigo continua", () => {
  assert.equal(dados.paginaCategoria("botons", {}).pagina.total, 5);
  assert.match(renderizarPagina(dados.paginaCategoria("botons", {})), />Bottons</);
});

test("a imagem só perde o borrão depois de pronta para aparecer", () => {
  assert.match(ler("js/rede.js"), /decode\(\)\.catch\(\(\) => \{\}\)\.then\([^\n]*dataset\.pronta = ""/);
});
