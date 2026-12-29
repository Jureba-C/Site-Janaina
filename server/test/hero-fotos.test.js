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

test("só a cena do primeiro banner vem adiantada, com uma para o celular e outra para o computador", async () => {
  const home = await (await fetch(ORIGIN + "/")).text();
  const topo = home.slice(home.indexOf('class="banner"'), home.indexOf('id="mais-pedidas"'));
  const adiantadas = topo.match(/<img[^>]*fetchpriority="high"[^>]*>/gi) || [];
  assert.equal(adiantadas.length, 1);
  assert.match(adiantadas[0], /estudio\/bannerD_grafite\.webp/);
  assert.match(topo, /<source media="\(max-width: 699px\)" srcSet="\/img\/estudio\/bannerM_grafite\.webp\?v=\d+"/);
  assert.equal((topo.match(/class="banner-slide/g) || []).length, 3);
});

test("os três passos chegam prontos do servidor", async () => {
  const home = await (await fetch(ORIGIN + "/")).text();
  const secao = home.slice(home.indexOf('id="como-personalizar"'), home.indexOf('id="insta"'));
  assert.equal((secao.match(/<h3>/g) || []).length, 3);
});

test("a página para empresas abre com o formulário e entra no mapa do site", async () => {
  const resposta = await fetch(ORIGIN + "/empresas");
  assert.equal(resposta.status, 200);
  assert.match(await resposta.text(), /id="orcamento"/);
  assert.match(await (await fetch(ORIGIN + "/sitemap.xml")).text(), /\/empresas<\/loc>/);
});
