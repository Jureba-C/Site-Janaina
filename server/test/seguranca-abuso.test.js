const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const { spawn } = require("node:child_process");

const PORT = 39684;
const ORIGIN = `http://localhost:${PORT}`;
const TMP_DB = path.join(os.tmpdir(), `plc-abuso-${process.pid}-${Date.now()}.db`);

process.env.DB_PATH = TMP_DB;
const db = require("../lib/db.js");
const { effectiveProduct, getProductOverridesMap } = require("../lib/catalogo.js");
const { imagemDoLink, cenaDoProduto } = require("../lib/imagem-do-link.js");
const filaDeImagens = require("../lib/fila-de-imagens.js");

let child;

before(async () => {
  child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server.js"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, DB_PATH: TMP_DB, PORT: String(PORT), CLIENT_ORIGIN: ORIGIN, NODE_ENV: "test", MP_ACCESS_TOKEN: "TEST-fake", SMTP_HOST: "", OWNER_EMAIL: "" },
    stdio: "ignore",
  });
  const limite = Date.now() + 15000;
  for(;;){
    try { if((await fetch(ORIGIN + "/api/saude")).ok) break; } catch {}
    if(Date.now() > limite) throw new Error("servidor de teste não subiu");
    await new Promise(r => setTimeout(r, 200));
  }
});

after(() => {
  if(child) child.kill();
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

test("várias imagens de link com cor nova ao mesmo tempo não travam a fila nem a foto da cliente", { timeout: 20000 }, async () => {
  const original = effectiveProduct(2, getProductOverridesMap());
  const produto = { ...original, config: structuredClone(original.config) };
  const grupo = produto.config.variacoes.find(g => g.opcoes.some(o => o.hex));
  grupo.opcoes = ["#12ab34", "#ab12cd", "#3412ef", "#0f9a77"].map((hex, i) => ({ id: `nova${i}`, nome: `Nova ${i}`, preco: 0, hex }));
  assert.match(cenaDoProduto(produto, { [grupo.id]: "nova0" }).peca, /~12ab34/);
  const pinturas = Promise.all(grupo.opcoes.map(o => imagemDoLink(produto, { [grupo.id]: o.id })));
  assert.equal(await filaDeImagens.comVaga(async () => "passou"), "passou");
  for(const imagem of await pinturas) assert.ok(imagem.length > 5000);
});

test("o cupom de boas-vindas vai uma vez por dia para cada e-mail, e volta a valer se o envio falhar", () => {
  const email = "alvo@test.com";
  db.addNewsletterSubscriber(email);
  const agora = Date.now();
  assert.equal(db.reservarCupomDeBoasVindas(email, agora), true);
  assert.equal(db.reservarCupomDeBoasVindas(email, agora + 60000), false);
  assert.equal(db.reservarCupomDeBoasVindas(email, agora + 25 * 3600 * 1000), true);
  db.soltarCupomDeBoasVindas(email);
  assert.equal(db.reservarCupomDeBoasVindas(email, agora), true);
});

test("cadastro de novidades e contato juntos param em 20 por 15 minutos do mesmo endereço", async () => {
  const pedir = (rota, corpo) => fetch(ORIGIN + rota, { method: "POST", headers: { "Content-Type": "application/json", Origin: ORIGIN }, body: JSON.stringify(corpo) });
  for(let i = 0; i < 20; i++){
    const res = i % 2
      ? await pedir("/api/newsletter", { email: `pessoa${i}@test.com` })
      : await pedir("/api/contact", { nome: "Ana", telefone: "61900000000", mensagem: "Oi" });
    assert.equal(res.status, 200);
  }
  assert.equal((await pedir("/api/newsletter", { email: "mais-uma@test.com" })).status, 429);
  assert.equal((await pedir("/api/contact", { nome: "Ana", telefone: "61900000000", mensagem: "Oi" })).status, 429);
});
