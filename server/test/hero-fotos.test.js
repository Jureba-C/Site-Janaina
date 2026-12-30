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

test("só a foto do primeiro banner vem adiantada, e os outros banners esperam", async () => {
  const home = await (await fetch(ORIGIN + "/")).text();
  const topo = home.slice(home.indexOf('class="banner"'), home.indexOf('id="mais-pedidas"'));
  const adiantadas = topo.match(/<img[^>]*fetchpriority="high"[^>]*>/gi) || [];
  assert.equal(adiantadas.length, 1);
  assert.match(adiantadas[0], /estudio\/animaD_grafite\.webp/);
  assert.equal((topo.match(/class="banner-cena"/g) || []).length, 1);
  assert.doesNotMatch(topo, /<video/);
  assert.equal((topo.match(/class="banner-slide/g) || []).length, 3);
});

test("os três passos chegam prontos do servidor", async () => {
  const home = await (await fetch(ORIGIN + "/")).text();
  const inicio = home.indexOf('id="como-personalizar"');
  const secao = home.slice(inicio, home.indexOf("</section>", inicio));
  assert.equal((secao.match(/<h3>/g) || []).length, 3);
});

test("a página para empresas abre com o formulário e entra no mapa do site", async () => {
  const resposta = await fetch(ORIGIN + "/empresas");
  assert.equal(resposta.status, 200);
  const pagina = await resposta.text();
  assert.match(pagina, /id="orcamento"/);
  const adiantadas = pagina.match(/<img[^>]*fetchpriority="high"[^>]*>/gi) || [];
  assert.equal(adiantadas.length, 1);
  assert.match(adiantadas[0], /empresas\/topo-marca\.webp/);
  for(const endereco of new Set(pagina.match(/\/img\/empresas\/[\w-]+\.webp/g))) assert.equal((await fetch(ORIGIN + endereco)).status, 200, endereco);
  assert.match(await (await fetch(ORIGIN + "/sitemap.xml")).text(), /\/empresas<\/loc>/);
});
