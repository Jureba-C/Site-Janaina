const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");

const PORT = 39587;
const ORIGIN = `http://localhost:${PORT}`;
const TMP_DB = path.join(os.tmpdir(), `imagem-da-peca-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const db = require("../lib/db.js");
const { PRODUCTS } = require("../lib/catalogo.js");

let child;
const REF = `PECA-${Date.now()}`;
let dona;
let outra;
let token;

function criarConta(email){
  const { id } = db.createUser({ name: "Marina", email, passwordHash: "x", cpf: null });
  const chave = crypto.randomBytes(32).toString("hex");
  db.createSession({ tokenHash: crypto.createHash("sha256").update(chave).digest("hex"), userId: id, expiresAt: Date.now() + 864e5 });
  return { id, cookie: `plc_session=${chave}` };
}

before(async () => {
  child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server.js"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, DB_PATH: TMP_DB, PORT: String(PORT), CLIENT_ORIGIN: ORIGIN, MP_ACCESS_TOKEN: "TEST-fake", NODE_ENV: "test" },
    stdio: "ignore",
  });
  const limite = Date.now() + 10000;
  for(;;){
    try { if((await fetch(ORIGIN + "/")).ok) break; } catch {}
    if(Date.now() > limite) throw new Error("servidor de teste não subiu");
    await new Promise(r => setTimeout(r, 200));
  }
  dona = criarConta("marina-peca@t.com");
  outra = criarConta("outra-peca@t.com");
  db.createOrder({
    externalReference: REF, userId: dona.id, status: "pago",
    items: [{ id: Number(Object.keys(PRODUCTS)[0]), qty: 1, price: 45, escolhas: { variacoes: {}, adicionais: [], personalizacao: { nome: "Bia" } } }],
    address: { nome: "Marina Souza", cidade: "Brasília", uf: "DF" },
    shipping: { service_id: "1", name: "PAC", price: 20, delivery_time: 5 },
    subtotal: 45, shippingPrice: 20, total: 65, customerPhone: "61999999999", customerEmail: "marina-peca@t.com",
  });
  token = db.garantirTokenDeAvaliacao(REF);
});

after(() => {
  child?.kill();
  for(const s of ["", "-wal", "-shm"]) { try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

const pedir = (url, headers = {}) => fetch(ORIGIN + url, { headers });

test("só a dona do pedido vê a imagem da peça em Meus pedidos", async () => {
  const url = `/api/orders/${REF}/itens/0/cena.html`;
  const certa = await pedir(url, { Cookie: dona.cookie });
  assert.equal(certa.status, 200);
  assert.match(await certa.text(), /<img/);
  assert.equal((await pedir(url, { Cookie: outra.cookie })).status, 404);
  assert.equal((await pedir(url)).status, 401);
  assert.equal((await pedir(`/api/orders/${REF}/itens/9/cena.html`, { Cookie: dona.cookie })).status, 404);
});

test("na avaliação, a imagem da peça só abre com o código do link", async () => {
  const url = `/api/avaliar/${REF}/itens/0/cena.html`;
  assert.equal((await pedir(url, { "X-Avaliar-Token": token })).status, 200);
  assert.equal((await pedir(url, { "X-Avaliar-Token": "errado" })).status, 404);
  assert.equal((await pedir(url)).status, 404);
});

test("o pedido chega com valores, etapa e peças para a tela de acompanhar", async () => {
  const pedido = await (await pedir(`/api/orders/${REF}`, { Cookie: dona.cookie })).json();
  assert.equal(pedido.subtotal, 45);
  assert.equal(pedido.total, 65);
  assert.ok(pedido.etapa);
  assert.equal(pedido.items[0].temCena, true);
  assert.equal(pedido.items[0].unitPrice, 45);
});

test("a lista de pedidos diz o que vai escrito em cada peça", async () => {
  const { orders } = await (await pedir("/api/orders", { Cookie: dona.cookie })).json();
  assert.equal(orders[0].items[0].escrito, "Bia");
  assert.equal(orders[0].items[0].temCena, true);
});
