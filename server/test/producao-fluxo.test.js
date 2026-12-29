const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");
const { DatabaseSync } = require("node:sqlite");
const { melhorEnvioFalso } = require("./apoio/melhor-envio-falso.js");

const PORT = 39655;
const ORIGIN = `http://localhost:${PORT}`;
const ADMIN_EMAIL = "admin-fluxo@test.com";
const TMP_DB = path.join(os.tmpdir(), `arte-fluxo-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const db = require("../lib/db.js");
const etapas = require("../lib/etapas-pedido.js");

const envio = melhorEnvioFalso();
let child;
let admin;
let cliente;

function sessao(userId){
  const token = crypto.randomBytes(32).toString("hex");
  db.createSession({ tokenHash: crypto.createHash("sha256").update(token).digest("hex"), userId, expiresAt: Date.now() + 86400000 });
  return `plc_session=${token}`;
}

before(async () => {
  await new Promise(r => envio.servidor.listen(0, r));
  child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server.js"], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env, DB_PATH: TMP_DB, PORT: String(PORT), CLIENT_ORIGIN: ORIGIN, NODE_ENV: "test", ADMIN_2FA_REQUIRED: "false",
      ADMIN_EMAIL_HASHES: crypto.createHash("sha256").update(ADMIN_EMAIL).digest("hex"), MP_ACCESS_TOKEN: "TEST-fake", ORIGIN_CEP: "70297400",
      MELHOR_ENVIO_TOKEN: "teste", MELHOR_ENVIO_BASE_URL: `http://localhost:${envio.servidor.address().port}`, SMTP_HOST: "", OWNER_EMAIL: "",
    },
    stdio: "ignore",
  });
  const limite = Date.now() + 15000;
  for(;;){
    try { if((await fetch(ORIGIN + "/")).ok) break; } catch {}
    if(Date.now() > limite) throw new Error("servidor de teste não subiu");
    await new Promise(r => setTimeout(r, 200));
  }
  admin = sessao(db.createUser({ name: "Admin", email: ADMIN_EMAIL, passwordHash: "x", cpf: null }).id);
  cliente = sessao(db.createUser({ name: "Cliente", email: "cliente-fluxo@test.com", passwordHash: "x", cpf: "11144477735" }).id);
});

after(() => {
  child?.kill();
  envio.servidor.close();
  for(const s of ["", "-wal", "-shm"]) { try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

beforeEach(() => Object.assign(envio.estado, { chamadas: [], precoCotado: 21.9, precoNoCarrinho: 21.9, falhaNoPagamento: null, falhaAoGerar: false, falhaNaCotacao: null }));

const CANECA = {
  id: 2, qty: 2, price: 45, nome: "Caneca alça e dentro colorida",
  escolhas: { variacoes: { cor: "azul" }, adicionais: [], personalizacao: { nome: "Lara <3", frase: "com amor", data: "12/12/2026", letra: "cursiva", arte: "nome", fotos: [], observacoes: "Capricha!", aprovarWhatsApp: true } },
};
const SIMPLES = { ...CANECA, qty: 1, escolhas: { ...CANECA.escolhas, personalizacao: { ...CANECA.escolhas.personalizacao, nome: "Bia", aprovarWhatsApp: false } } };

function criar({ itens = [SIMPLES], retirada = false, status = "pago", pronto = false } = {}){
  const ref = crypto.randomUUID();
  db.createOrder({
    externalReference: ref, userId: null, status, items: itens, customerEmail: "maria@test.com",
    address: { nome: "Maria / Souza", telefone: "61999998888", cpf: "11144477735", rua: "SQN 210", numero: "101", bairro: "Asa Norte", cidade: "Brasília", uf: "DF", cep: "70862010" },
    shipping: retirada ? { service_id: "retirada", name: "Retirar", price: 0 } : { service_id: 1, name: "PAC", price: 22.5 },
    subtotal: 90, shippingPrice: retirada ? 0 : 22.5, total: 112.5,
  });
  if(status === "pago") db.markOrderInProduction(ref);
  if(pronto) db.marcarPronto(ref);
  return ref;
}

async function chamar(metodo, caminho, corpo, cookie = admin){
  const res = await fetch(`${ORIGIN}/api/admin/${caminho}`, { method: metodo, headers: { "Content-Type": "application/json", Origin: ORIGIN, Cookie: cookie }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  return { status: res.status, dados: await res.json().catch(() => null) };
}
const pedido = (ref, metodo, acao, corpo) => chamar(metodo, `orders/${ref}/${acao}`, corpo);
const noPainel = async ref => (await chamar("GET", "orders")).dados.orders.find(o => o.reference === ref);
const linha = ref => db.getOrderByExternalReference(ref);

function avisos(ref){
  const banco = new DatabaseSync(TMP_DB);
  try { return banco.prepare("SELECT id, text_body FROM email_outbox WHERE kind = 'pedido_postado' AND order_reference = ?").all(ref); } finally { banco.close(); }
}

function abrirZip(buffer){
  const arquivos = {};
  const fim = buffer.lastIndexOf(Buffer.from("504b0506", "hex"));
  let p = buffer.readUInt32LE(fim + 16);
  for(let n = buffer.readUInt16LE(fim + 10); n > 0; n--){
    const nome = buffer.subarray(p + 46, p + 46 + buffer.readUInt16LE(p + 28)).toString();
    const local = buffer.readUInt32LE(p + 42);
    const inicio = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    arquivos[nome] = zlib.inflateRawSync(buffer.subarray(inicio, inicio + buffer.readUInt32LE(p + 20)));
    p += 46 + buffer.readUInt16LE(p + 28);
  }
  return arquivos;
}

test("peças prontas: ficam salvas no servidor, uma por uma, e pedido antigo começa do zero", async () => {
  const ref = criar({ itens: [SIMPLES, CANECA, SIMPLES] });
  assert.deepEqual((await noPainel(ref)).andamento.prontas, []);
  await pedido(ref, "PATCH", "andamento", { peca: 2, pronta: true });
  const segunda = await pedido(ref, "PATCH", "andamento", { peca: 0, pronta: true });
  assert.deepEqual(segunda.dados.andamento.prontas, [0, 2]);
  await pedido(ref, "PATCH", "andamento", { peca: 2, pronta: false });
  assert.deepEqual((await noPainel(ref)).andamento.prontas, [0]);
  assert.equal((await pedido(ref, "PATCH", "andamento", { marco: "baixou", feito: true })).dados.andamento.baixou, true);
  assert.deepEqual((await noPainel(ref)).andamento.prontas, [0], "marcar um passo não apaga as peças");
});

test("andamento: recusa peça que não existe, passo inventado, pedido não pago e quem não é do painel", async () => {
  const ref = criar();
  for(const corpo of [{ peca: 5, pronta: true }, { peca: -1, pronta: true }, { peca: "0", pronta: true }, { peca: 0 }, { marco: "avisado", feito: true }, { marco: "baixou", feito: "sim" }]){
    assert.equal((await pedido(ref, "PATCH", "andamento", corpo)).status, 400, JSON.stringify(corpo));
  }
  assert.equal((await pedido(criar({ status: "pendente" }), "PATCH", "andamento", { peca: 0, pronta: true })).status, 409);
  assert.notEqual((await chamar("PATCH", `orders/${ref}/andamento`, { peca: 0, pronta: true }, cliente)).status, 200);
});

test("comprar a etiqueta guarda o rastreio, mas não posta nem avisa a cliente", async () => {
  const ref = criar({ pronto: true });
  assert.deepEqual((await pedido(ref, "GET", "frete-atual")).dados, { preco: 21.9, nome: "Correios · PAC", pagoPelaCliente: 22.5 });
  const compra = await pedido(ref, "POST", "generate-label", { preco: 21.9 });
  assert.equal(compra.status, 200, JSON.stringify(compra.dados));
  const depois = await noPainel(ref);
  assert.equal(depois.etapa, "pronto");
  assert.equal(depois.temEtiqueta, true);
  assert.match(depois.rastreioGuardado, /^ME\d+BR$/);
  assert.equal(depois.trackingCode, "");
  assert.equal(avisos(ref).length, 0);

  assert.equal((await pedido(ref, "POST", "generate-label", { preco: 21.9 })).dados.jaTemEtiqueta, true);
  assert.equal(envio.contar("POST shipment/checkout"), 1);

  const folha = await pedido(ref, "POST", "etiqueta");
  assert.match(folha.dados.url, /\/imprimir\/etiqueta-/);
  assert.equal((await noPainel(ref)).andamento.imprimiu, true);
});

test("dois cliques juntos em comprar pagam uma etiqueta só", async () => {
  const ref = criar({ pronto: true });
  const respostas = await Promise.all([1, 2, 3].map(() => pedido(ref, "POST", "generate-label", { preco: 21.9 })));
  assert.deepEqual(respostas.map(r => r.status).sort(), [200, 409, 409]);
  assert.equal(envio.contar("POST shipment/checkout"), 1);
});

test("etiqueta: sem saldo explica, não cobra, esvazia o carrinho e deixa tentar de novo", async () => {
  const ref = criar({ pronto: true });
  envio.estado.falhaNoPagamento = { status: 422, dados: { error: "Seu saldo é insuficiente para esta compra" } };
  const falhou = await pedido(ref, "POST", "generate-label", { preco: 21.9 });
  assert.equal(falhou.status, 502);
  assert.equal(falhou.dados.motivo, "saldo");
  assert.match(falhou.dados.error, /Nada foi comprado/);
  assert.equal(envio.estado.chamadas.filter(c => c.startsWith("DELETE cart/")).length, 1);
  assert.equal((await noPainel(ref)).temEtiqueta, false);
  envio.estado.falhaNoPagamento = null;
  assert.equal((await pedido(ref, "POST", "generate-label", { preco: 21.9 })).status, 200);
});

test("etiqueta: preço maior que o mostrado não é comprado", async () => {
  const ref = criar({ pronto: true });
  envio.estado.precoNoCarrinho = 30;
  const mudou = await pedido(ref, "POST", "generate-label", { preco: 21.9 });
  assert.equal(mudou.status, 409);
  assert.equal(mudou.dados.precoNovo, 30);
  assert.equal(envio.contar("POST shipment/checkout"), 0);
  assert.equal((await noPainel(ref)).temEtiqueta, false);
});

test("etiqueta: resposta perdida no pagamento não vira segunda compra; ao imprimir, o painel confere", async () => {
  const ref = criar({ pronto: true });
  envio.estado.falhaNoPagamento = { status: 500, dados: {} };
  const duvida = await pedido(ref, "POST", "generate-label", { preco: 21.9 });
  assert.equal(duvida.dados.compraIncerta, true);
  assert.equal((await pedido(ref, "POST", "generate-label", { preco: 21.9 })).dados.jaTemEtiqueta, true);
  envio.estado.falhaNoPagamento = null;
  const conferida = await pedido(ref, "POST", "etiqueta");
  assert.equal(conferida.dados.semEtiqueta, true, JSON.stringify(conferida.dados));
  assert.equal((await pedido(ref, "POST", "generate-label", { preco: 21.9 })).status, 200);
});

test("etiqueta paga que não gerou na hora é gerada ao imprimir", async () => {
  const ref = criar({ pronto: true });
  envio.estado.falhaAoGerar = true;
  assert.equal((await pedido(ref, "POST", "generate-label", { preco: 21.9 })).status, 200);
  assert.equal((await noPainel(ref)).rastreioGuardado, "");
  envio.estado.falhaAoGerar = false;
  const folha = await pedido(ref, "POST", "etiqueta");
  assert.equal(folha.status, 200);
  assert.match(folha.dados.rastreioGuardado, /^ME/);
});

test("Já postei: só aqui o pedido fica a caminho e a cliente é avisada, uma vez", async () => {
  const ref = criar({ pronto: true });
  assert.equal((await pedido(ref, "POST", "postei", {})).dados.precisaRastreio, true);
  assert.equal((await pedido(ref, "PUT", "rastreio-guardado", { codigo: " aa123456789br " })).status, 200);
  assert.equal((await noPainel(ref)).etapa, "pronto");
  assert.equal(avisos(ref).length, 0);

  assert.equal((await pedido(ref, "POST", "postei", {})).dados.avisou, true);
  assert.equal((await noPainel(ref)).trackingCode, "AA123456789BR");
  assert.equal((await pedido(ref, "POST", "postei", {})).dados.jaEstava, true);
  assert.equal(avisos(ref).length, 1);
});

test("voltar de A caminho não avisa de novo com o mesmo código, e avisa se o código mudou", async () => {
  const ref = criar({ pronto: true });
  await pedido(ref, "POST", "postei", { codigo: "AA111111111BR" });
  const [primeiro] = avisos(ref);
  assert.equal((await pedido(ref, "POST", "voltar-etapa", { de: "enviado" })).dados.etapa, "pronto");
  const voltou = await noPainel(ref);
  assert.equal(voltou.trackingCode, "");
  assert.equal(voltou.rastreioGuardado, "AA111111111BR");
  assert.equal(voltou.shippedAt, null);

  assert.equal((await pedido(ref, "POST", "postei", {})).dados.avisou, false);
  assert.deepEqual(avisos(ref).map(a => a.id), [primeiro.id]);

  await pedido(ref, "POST", "voltar-etapa", { de: "enviado" });
  await pedido(ref, "POST", "postei", { codigo: "BB222222222BR" });
  assert.equal(avisos(ref).length, 1);
  assert.match(avisos(ref)[0].text_body, /BB222222222BR/);
});

test("voltar etapa: uma por vez, sem mexer em pagamento, e recusa clique atrasado", async () => {
  const ref = criar({ itens: [CANECA] });
  db.marcarArteAprovada(ref);
  await pedido(ref, "POST", "pronto", {});
  const pago = linha(ref);
  assert.equal((await pedido(ref, "POST", "voltar-etapa", { de: "produzir" })).status, 409);
  assert.equal((await pedido(ref, "POST", "voltar-etapa", { de: "pronto" })).dados.etapa, "produzir");
  assert.equal((await pedido(ref, "POST", "voltar-etapa", { de: "produzir" })).dados.etapa, "aprovar");
  assert.equal((await pedido(ref, "POST", "voltar-etapa", { de: "aprovar" })).status, 409);
  const depois = linha(ref);
  for(const campo of ["status", "total", "pago_em", "payment_id"]) assert.equal(depois[campo], pago[campo], campo);
  assert.equal(avisos(ref).length, 0);
});

test("voltar com etiqueta paga pede confirmação e mantém a etiqueta", async () => {
  const ref = criar({ pronto: true });
  await pedido(ref, "POST", "generate-label", { preco: 21.9 });
  assert.equal((await pedido(ref, "POST", "voltar-etapa", { de: "pronto" })).dados.temEtiqueta, true);
  assert.equal(etapas.etapaDoPedido(linha(ref)), "pronto");
  assert.equal((await pedido(ref, "POST", "voltar-etapa", { de: "pronto", confirmado: true })).status, 200);
  assert.equal((await noPainel(ref)).temEtiqueta, true);
});

test("retirada: não aceita envio, e desfazer o Cliente retirou guarda as fotos de novo", async () => {
  const ref = criar({ retirada: true, pronto: true });
  assert.equal((await pedido(ref, "GET", "frete-atual")).status, 409);
  assert.equal((await pedido(ref, "POST", "postei", { codigo: "AA123456789BR" })).status, 409);
  assert.equal((await pedido(ref, "PATCH", "delivered", {})).status, 200);
  assert.equal((await pedido(ref, "POST", "voltar-etapa", { de: "entregue" })).dados.etapa, "pronto");
  assert.equal(linha(ref).delivered_at, null);
});

test("arquivos: um ZIP com pasta por pedido e por peça, com os dados que batem com o pedido", async () => {
  const refs = [criar({ itens: [CANECA, SIMPLES] }), criar({ retirada: true })];
  const res = await fetch(`${ORIGIN}/api/admin/producao/arquivos.zip?pedidos=${refs.join(",")}`, { headers: { Cookie: admin } });
  assert.equal(res.status, 200);
  const arquivos = abrirZip(Buffer.from(await res.arrayBuffer()));
  const numero = refs[0].slice(0, 8).toUpperCase();
  const pasta = `Pedido ${numero} - Maria Souza/1 - Caneca alça e dentro colorida (2 unidades)`;
  const ficha = arquivos[`${pasta}/LEIA - como fazer.txt`]?.toString();
  assert.ok(ficha, Object.keys(arquivos).join("\n"));
  for(const trecho of ["Quantidade: 2", "Cor ou modelo: Azul", "Nome: Lara <3", "Frase: com amor", "Recado da cliente: Capricha!", "Entrega: Envio"]) assert.ok(ficha.includes(trecho), trecho);
  for(const segredo of ["11144477735", "61999998888", "SQN 210", "112"]) assert.equal(ficha.includes(segredo), false, segredo);
  assert.ok(arquivos[`${pasta}/arte-para-producao.svg`]);
  assert.ok(arquivos[`${pasta}/previa/verso.png`]);
  assert.ok(Object.keys(arquivos).some(n => n.startsWith(`Pedido ${refs[1].slice(0, 8).toUpperCase()}`)));
  assert.equal(new Set(Object.keys(arquivos).map(n => n.split("/")[0])).size, 2);

  assert.equal((await chamar("GET", "producao/arquivos.zip?pedidos=")).status, 400);
  assert.equal((await chamar("GET", `producao/arquivos.zip?pedidos=${criar({ status: "pendente" })}`)).status, 404);
  assert.notEqual((await fetch(`${ORIGIN}/api/admin/producao/arquivos.zip?pedidos=${refs[0]}`, { headers: { Cookie: cliente } })).status, 200);
});

test("imagem da peça: a mesma cena da loja, com o texto da cliente escapado", async () => {
  const ref = criar({ itens: [CANECA] });
  const ler = async (consulta, cookie = admin) => fetch(`${ORIGIN}/api/admin/pedidos/${ref}/itens/${consulta}`, { headers: { Cookie: cookie } });
  const html = await (await ler("0/cena.html")).text();
  assert.match(html, /cartao_cinza\.webp/);
  assert.match(html, /Lara &lt;3/);
  assert.match(await (await ler("0/cena.html?cena=palco&lado=verso")).text(), /palco_cinza\.webp/);
  assert.equal((await ler("9/cena.html")).status, 404);
  assert.notEqual((await ler("0/cena.html", cliente)).status, 200);
});
