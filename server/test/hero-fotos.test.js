const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const { spawn } = require("node:child_process");

const PORT = 39574;
const ORIGIN = `http://localhost:${PORT}`;
const TMP_DB = path.join(os.tmpdir(), `plc-hero-${process.pid}-${Date.now()}.db`);

let child;

function limpar(){
  for(const s of ["", "-wal", "-shm"]) { try { fs.unlinkSync(TMP_DB + s); } catch {} }
}

before(async () => {
  child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server.js"], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env,
      DB_PATH: TMP_DB, PORT: String(PORT), CLIENT_ORIGIN: ORIGIN,
      MP_ACCESS_TOKEN: "TEST-fake", NODE_ENV: "test",
    },
    stdio: "ignore",
  });
  const limite = Date.now() + 30000;
  for(;;){
    try { if((await fetch(ORIGIN + "/")).ok) break; } catch {}
    if(Date.now() > limite) throw new Error("servidor de teste não subiu");
    await new Promise(r => setTimeout(r, 200));
  }
});

after(() => {
  if(child) child.kill();
  limpar();
});

test("a home usa as fotos fixas da loja no topo", async () => {
  const home = await (await fetch(ORIGIN + "/")).text();
  assert.match(home, /img\/provisorias\/canecas-alca-colorida\.jpg/);
});

test("só o cenário do primeiro banner vem adiantado, com um para o celular e outro para o computador", async () => {
  const home = await (await fetch(ORIGIN + "/")).text();
  const destaque = home.slice(home.indexOf('class="banner'), home.indexOf('class="desfile"'));
  const adiantadas = destaque.match(/<img[^>]*fetchpriority="high"[^>]*>/gi) || [];
  assert.equal(adiantadas.length, 1);
  assert.match(adiantadas[0], /prateleira\/paredeD_rosa\.webp/);
  assert.match(destaque, /<source media="\(max-width: 599px\)" srcSet="\/img\/prateleira\/paredeC_rosa\.webp"/);
  assert.equal((destaque.match(/class="banner-slide/g) || []).length, 5, "cinco slides no banner do topo");
  assert.ok((destaque.match(/loading="lazy"/g) || []).length >= 1);
});

test("os três passos chegam prontos do servidor, com o nome de exemplo na caneca e na conversa", async () => {
  const home = await (await fetch(ORIGIN + "/")).text();
  const secao = home.slice(home.indexOf('id="como-personalizar"'), home.indexOf('class="faixa-ipes"'));
  assert.ok(secao.length > 0, "os três passos sumiram da home");
  assert.equal((secao.match(/>Marina</g) || []).length, 2);
  assert.equal((secao.match(/<h3>/g) || []).length, 3);
});

test("a fita da página inicial mostra todos os tipos de produto e toda peça dela tem imagem", async () => {
  const home = await (await fetch(ORIGIN + "/")).text();
  const fita = home.slice(home.indexOf('class="desfile"'), home.indexOf('id="mais-pedidas"'));
  const pecas = [...new Set([...fita.matchAll(/prateleira\/fita-([\w-]+)\.webp/g)].map(m => m[1]))];
  for(const tipo of ["caneca", "garrafa", "xicara", "copo", "chopp", "azulejo", "botton", "chaveiro", "ipe", "buque", "presente"]) assert.ok(pecas.some(p => p.startsWith(tipo)), tipo);
  for(const peca of pecas) assert.equal((await fetch(`${ORIGIN}/img/prateleira/fita-${peca}.webp`)).status, 200, peca);
});
