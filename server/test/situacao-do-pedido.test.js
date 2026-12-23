const { test } = require("node:test");
const assert = require("node:assert/strict");
const { situacaoDoPedido, passosDoPedido, nomesDasPecas, porExtenso } = require("../js/situacao-do-pedido.js");

const AGORA = Date.parse("2026-12-16T15:00:00Z");
const pedido = (etapa, extra = {}) => ({
  status: "pago", etapa, items: [{ qty: 1, name: "Caneca" }, { qty: 1, name: "Xícara" }],
  pagoEm: Date.parse("2026-12-15T15:00:00Z"),
  shipping: { pronto_ate: "2026-12-21", chega_ate: "2026-12-31", prazo_frete_dias_uteis: 8 }, ...extra,
});
const estados = p => passosDoPedido(p).map(x => x.estado || "-").join(" ");

test("cada etapa do pedido diz o que está acontecendo e quando", () => {
  const fazendo = situacaoDoPedido(pedido("produzir"), AGORA);
  assert.equal(`${fazendo.titulo}. ${fazendo.texto} ${fazendo.data}.`, "Estamos fazendo suas peças. Ficam prontas até 21 de dezembro.");
  const uma = situacaoDoPedido(pedido("produzir", { items: [{ qty: 1, name: "Caneca" }] }), AGORA);
  assert.equal(`${uma.titulo}. ${uma.texto}`, "Estamos fazendo sua peça. Fica pronta até");
  assert.equal(situacaoDoPedido(pedido("enviado"), AGORA).data, "31 de dezembro");
  assert.equal(situacaoDoPedido(pedido("entregue", { deliveredAt: AGORA }), AGORA).data, "16 de dezembro");
  assert.equal(situacaoDoPedido(pedido("aprovar"), AGORA).chave, "aprovar");
});

test("prazo que já passou nunca aparece como promessa", () => {
  const depois = Date.parse("2027-01-10T15:00:00Z");
  assert.equal(situacaoDoPedido(pedido("produzir"), depois).data, undefined);
  assert.match(situacaoDoPedido(pedido("produzir"), depois).texto, /mais que o previsto/);
  assert.equal(situacaoDoPedido(pedido("enviado"), depois).data, "");
});

test("pedido pronto tem etapa acesa, no envio e na retirada", () => {
  assert.equal(estados(pedido("pronto")), "feito agora - -");
  assert.equal(estados(pedido("pronto", { shipping: { retirada: true } })), "feito feito agora -");
  assert.equal(situacaoDoPedido(pedido("pronto", { shipping: { retirada: true } }), AGORA).chave, "retirar");
});

test("as etapas avançam na ordem", () => {
  assert.equal(estados(pedido("aprovar")), "feito agora - - -");
  assert.equal(estados(pedido("produzir")), "feito agora - -");
  assert.equal(estados(pedido("enviado", { shippedAt: AGORA })), "feito feito agora -");
  assert.equal(estados(pedido("entregue")), "feito feito feito feito");
  assert.deepEqual(passosDoPedido({ status: "pendente" }), []);
});

test("pedido sem pagamento não promete produção", () => {
  assert.equal(situacaoDoPedido({ status: "pendente", items: [] }).chave, "pagar");
  assert.equal(situacaoDoPedido({ status: "recusado", items: [] }).aberto, undefined);
  assert.equal(situacaoDoPedido({ status: "qualquer", items: [] }).titulo, "Pedido registrado");
});

test("nomes das peças e datas saem em português", () => {
  assert.equal(nomesDasPecas([{ qty: 3, name: "Caneca" }]), "3 de Caneca");
  assert.equal(nomesDasPecas([{ qty: 1, name: "Caneca" }, { qty: 2, name: "Xícara" }]), "Caneca e mais 2 peças");
  assert.equal(porExtenso(Date.parse("2026-12-20T01:00:00Z")), "19 de dezembro");
  assert.equal(porExtenso(null), "");
});
