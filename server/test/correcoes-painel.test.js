const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");

const TMP_DB = path.join(os.tmpdir(), `arte-correcoes-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const db = require("../lib/db.js");
const catalogo = require("../lib/catalogo.js");

after(() => {
  for (const sufixo of ["", "-wal", "-shm"]) {
    try { fs.unlinkSync(TMP_DB + sufixo); } catch {}
  }
});

test("editar um produto do catálogo não mexe no esgotado", () => {
  assert.equal(db.upsertProductOverride(1, { price: 50 }).sold_out ?? null, null);
  assert.equal(db.upsertProductOverride(1, { soldOut: true }).sold_out, 1);
  assert.equal(db.upsertProductOverride(1, { price: 51 }).sold_out, 1);
});

test("gravar o rastreio de novo não desfaz a entrega", () => {
  db.createOrder({
    externalReference: "ref-entregue", paymentMethod: "pix", items: [{ id: 1, qty: 1, price: 40 }],
    address: { nome: "A", rua: "R", numero: "1", bairro: "B", cidade: "Bsb", uf: "DF", cep: "70040020" },
    shipping: null, shippingPrice: 0, subtotal: 40, discount: 0, total: 40,
  });
  db.updateOrderTracking("ref-entregue", "BR123");
  db.markOrderDelivered("ref-entregue");
  db.updateOrderTracking("ref-entregue", "BR123");
  assert.equal(db.getOrderByExternalReference("ref-entregue").fulfillment_status, "entregue");
});

test("produto novo de botons nasce com molde de botton", () => {
  const config = catalogo.configPadrao("botons");
  assert.equal(config.molde, "botton");
  assert.equal((config.faixas || []).length, 0);
});
