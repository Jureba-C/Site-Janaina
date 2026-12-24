const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const http = require("node:http");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");
const sharp = require("sharp");

const PORT = 39701;
const ORIGIN = `http://localhost:${PORT}`;
const ADMIN_EMAIL = "admin-estudio@test.com";
const CRON = "cron-de-teste-do-estudio";
const TMP_DB = path.join(os.tmpdir(), `arte-estudio-${process.pid}-${Date.now()}.db`);

process.env.DB_PATH = TMP_DB;
const db = require("../lib/db.js");
const catalogo = require("../lib/catalogo.js");
const regras = require("../js/regras-produto.js");
const pricing = require("../js/pricing.js");
const etapas = require("../lib/etapas-pedido.js");

const CANECA = 2;
const PRODUTO_SALVO = 3;
const ENDERECO = { nome: "Ana Lima", telefone: "61999990000", cpf: "11144477735", rua: "Rua das Flores", numero: "100", bairro: "Centro", cidade: "Brasília", uf: "DF" };

const pagamentos = new Map();
let segurarCancelamento = null;
let mp;
let child;
let admin;
let cliente;

function sessao(userId){
  const token = crypto.randomBytes(32).toString("hex");
  db.createSession({ tokenHash: crypto.createHash("sha256").update(token).digest("hex"), userId, expiresAt: Date.now() + 86400000 });
  return `plc_session=${token}`;
}

async function chamar(metodo, caminho, corpo, cookie){
  const res = await fetch(ORIGIN + caminho, {
    method: metodo,
    headers: { "Content-Type": "application/json", Origin: ORIGIN, ...(cookie ? { Cookie: cookie } : {}) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  return { status: res.status, dados: await res.json().catch(() => null) };
}

async function esperar(condicao, limite = 5000){
  const fim = Date.now() + limite;
  while(Date.now() < fim){
    if(condicao()) return true;
    await new Promise(r => setTimeout(r, 50));
  }
  return false;
}

function abrirZip(buffer){
  const arquivos = {};
  let fim = buffer.lastIndexOf(Buffer.from("504b0506", "hex"));
  let p = buffer.readUInt32LE(fim + 16);
  for(let n = buffer.readUInt16LE(fim + 10); n > 0; n--){
    const tamanho = buffer.readUInt32LE(p + 20);
    const nome = buffer.subarray(p + 46, p + 46 + buffer.readUInt16LE(p + 28)).toString();
    const local = buffer.readUInt32LE(p + 42);
    const inicio = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    arquivos[nome] = zlib.inflateRawSync(buffer.subarray(inicio, inicio + tamanho));
    p += 46 + buffer.readUInt16LE(p + 28);
  }
  return arquivos;
}

async function enviarFoto(largura, altura){
  const foto = await sharp({ create: { width: largura, height: altura, channels: 3, background: "#C86E50" } }).jpeg().toBuffer();
  const form = new FormData();
  form.append("foto", new Blob([foto], { type: "image/jpeg" }), "foto.jpg");
  const res = await fetch(`${ORIGIN}/api/personalizacao/fotos`, { method: "POST", headers: { Origin: ORIGIN }, body: form });
  assert.equal(res.status, 201);
  return res.json();
}

function configDe(id){
  return structuredClone(catalogo.PRODUCTS[id].config);
}

function escolhasDaCaneca(personalizacao = {}){
  return { variacoes: { cor: "azul" }, adicionais: [], personalizacao: { nome: "Lara", letra: "moderna", arte: "nome", fotos: [], ...personalizacao } };
}

function compra(escolhas, extra = {}){
  return { items: [{ id: CANECA, qty: 1, escolhas }], cep: "70040020", shipping_service_id: "retirada", address: ENDERECO, paymentMethod: "pix", ...extra };
}

before(async () => {
  const antiga = configDe(PRODUTO_SALVO);
  antiga.personalizacao.letras = ["cursiva", "classica", "delicada"];
  db.upsertProductOverride(PRODUTO_SALVO, { name: catalogo.PRODUCTS[PRODUTO_SALVO].name, config: antiga });
  mp = http.createServer(async (req, res) => {
    if(req.method === "PUT" && segurarCancelamento) await segurarCancelamento();
    const url = new URL(req.url, "http://mp");
    const responder = (dados) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(dados)); };
    if(url.pathname === "/v1/payments/search"){
      return responder({ results: [...pagamentos.values()].filter(p => p.external_reference === url.searchParams.get("external_reference")) });
    }
    const p = pagamentos.get(url.pathname.split("/").pop());
    if(p) return responder(p);
    res.writeHead(404);
    res.end("{}");
  });
  await new Promise(r => mp.listen(0, "127.0.0.1", r));
  child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "--require", path.join(__dirname, "apoio", "mercado-pago-falso.js"), "server.js"], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env, DB_PATH: TMP_DB, PORT: String(PORT), CLIENT_ORIGIN: ORIGIN, NODE_ENV: "test",
      ADMIN_2FA_REQUIRED: "false", ADMIN_EMAIL_HASHES: crypto.createHash("sha256").update(ADMIN_EMAIL).digest("hex"),
      MP_ACCESS_TOKEN: "TEST-fake", MP_API_URL: `http://127.0.0.1:${mp.address().port}`, CRON_SECRET: CRON,
    },
    stdio: "ignore",
  });
  assert.ok(await (async () => {
    const fim = Date.now() + 15000;
    while(Date.now() < fim){
      try { if((await fetch(ORIGIN + "/")).ok) return true; } catch {}
      await new Promise(r => setTimeout(r, 200));
    }
    return false;
  })(), "servidor de teste não subiu");
  admin = sessao(db.createUser({ name: "Admin", email: ADMIN_EMAIL, passwordHash: "x", cpf: null }).id);
  cliente = sessao(db.createUser({ name: "Cliente", email: "cliente-estudio@test.com", passwordHash: "x", cpf: "11144477735" }).id);
});

after(() => {
  if(child) child.kill();
  if(mp) mp.close();
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

test("cor do texto: toda cor oferecida tem contraste, em todas as variações do catálogo", () => {
  for(const [id, produto] of Object.entries(catalogo.PRODUCTS)){
    const config = produto.config;
    if(!config.personalizacao.ativa) continue;
    const grupo = config.variacoes.find(g => g.previa) || { id: "-", opcoes: [{ id: "-" }] };
    for(const opcao of grupo.opcoes){
      const escolhas = { variacoes: { [grupo.id]: opcao.id }, adicionais: [], personalizacao: {} };
      const fundo = regras.corImpressa(config, escolhas);
      for(const cor of regras.coresDoTexto(config, escolhas)){
        assert.ok(regras.contraste(cor.hex, fundo) >= 3, `produto ${id}, ${opcao.id}: ${cor.nome} some no fundo ${fundo}`);
      }
    }
  }
});

test("cor do texto que não existe é recusada", () => {
  const produto = catalogo.PRODUCTS[CANECA];
  const boa = regras.validarEscolhas(produto, escolhasDaCaneca({ corTexto: "vinho" }), 1);
  assert.equal(boa.escolhas.personalizacao.corTexto, "vinho");
  const ruim = regras.validarEscolhas(produto, escolhasDaCaneca({ corTexto: "\"><script>" }), 1);
  assert.notEqual(ruim.escolhas.personalizacao.corTexto, "\"><script>");
});

test("letras novas entram nos produtos já salvos com as três antigas, uma vez só", () => {
  const letras = () => JSON.parse(db.listProductOverrides().find(o => o.product_id === PRODUTO_SALVO).config_json).personalizacao.letras;
  assert.deepEqual(letras(), ["cursiva", "classica", "delicada", "moderna", "limpa"], "a abertura do servidor completou");
  assert.equal(db.liberarLetrasNovas(), 0, "se a Janaina tirar uma letra depois, ela não volta");
});

test("upload ruim: a foto pequena acusa risco e só segue se a cliente aceitar", async () => {
  const produto = Object.values(catalogo.PRODUCTS).find(p => p.config.personalizacao.fotos.max > 0 && p.config.molde === "caneca");
  const id = Number(Object.keys(catalogo.PRODUCTS).find(k => catalogo.PRODUCTS[k] === produto));
  const montar = (foto, extra = {}) => ({
    variacoes: Object.fromEntries(produto.config.variacoes.map(g => [g.id, g.opcoes[0].id])), adicionais: [],
    personalizacao: { arte: "foto", fotos: [{ ...foto, x: 0, y: 0, zoom: 1 }], aceite: regras.VERSAO_DOS_TERMOS, ...extra },
  });
  const ruim = await enviarFoto(120, 90);
  assert.deepEqual([ruim.largura, ruim.altura], [120, 90]);
  assert.equal(regras.qualidadeDasFotos(produto.config, montar(ruim))[0].nivel, "risco");
  const mentira = montar({ ...ruim, largura: 6000, altura: 6000 });
  const conferir = (escolhas) => chamar("POST", "/api/carrinho/conferir", { items: [{ id, qty: 1, escolhas }] });
  assert.equal((await conferir(mentira)).dados.itens[0].faltaAceitarResolucao, true, "o servidor usa a medida real, não a que o navegador manda");
  const barrado = await chamar("POST", "/api/create-pix-payment", { ...compra(), items: [{ id, qty: 1, escolhas: mentira }] }, cliente);
  assert.equal(barrado.status, 409);
  assert.match(barrado.dados.error, /resolução baixa/);
  const aceito = await chamar("POST", "/api/create-pix-payment", { ...compra(), items: [{ id, qty: 1, escolhas: montar(ruim, { aceiteResolucao: true }) }] }, cliente);
  assert.equal(aceito.status, 200, JSON.stringify(aceito.dados));
  const boa = await enviarFoto(2400, 2400);
  assert.equal((await conferir(montar(boa))).dados.itens[0].faltaAceitarResolucao, false);
});

test("sem a conferência marcada não existe pedido; com ela, o pedido guarda hora e versão", async () => {
  const sem = await chamar("POST", "/api/create-pix-payment", compra(escolhasDaCaneca()), cliente);
  assert.equal(sem.status, 409);
  const velha = await chamar("POST", "/api/create-pix-payment", compra(escolhasDaCaneca({ aceite: "1999-01-01" })), cliente);
  assert.equal(velha.status, 409, "termo antigo não vale");
  const longa = await chamar("POST", "/api/create-pix-payment", compra(escolhasDaCaneca({ aceite: regras.VERSAO_DOS_TERMOS, observacoes: "x".repeat(241) })), cliente);
  assert.equal(longa.status, 400, "observação acima de 240 letras é recusada");
  const com = await chamar("POST", "/api/create-pix-payment", compra(escolhasDaCaneca({ aceite: regras.VERSAO_DOS_TERMOS, corTexto: "vinho", observacoes: "x".repeat(240) })), cliente);
  assert.equal(com.status, 200, JSON.stringify(com.dados));
  const [item] = JSON.parse(db.getOrderByExternalReference(com.dados.reference).items_json);
  assert.equal(item.aceite.terms_version, regras.VERSAO_DOS_TERMOS);
  assert.ok(Math.abs(Date.parse(item.aceite.accepted_terms_at) - Date.now()) < 60000);
  assert.equal(item.escolhas.personalizacao.observacoes.length, 240);
  assert.equal(item.escolhas.personalizacao.corTexto, "vinho");
  assert.ok(item.sku && item.config && item.resumo, "o retrato não depende do catálogo de amanhã");
});

test("combinação parada: a loja recusa só ela, no carrinho e no pagamento", async () => {
  const config = configDe(CANECA);
  config.combinacoes = [{ variacoes: { cor: "azul" }, adicionais: [], situacao: "esgotado" }];
  assert.equal((await chamar("PATCH", `/api/admin/products/${CANECA}`, { config }, admin)).status, 200);
  const azul = escolhasDaCaneca({ aceite: regras.VERSAO_DOS_TERMOS });
  const rosa = { ...azul, variacoes: { cor: "rosa" } };
  const { dados } = await chamar("POST", "/api/carrinho/conferir", { items: [{ id: CANECA, qty: 1, escolhas: azul }, { id: CANECA, qty: 1, escolhas: rosa }] });
  assert.match(dados.itens[0].erro, /esgotado/);
  assert.equal(dados.itens[1].erro, undefined);
  const pago = await chamar("POST", "/api/create-pix-payment", compra(azul), cliente);
  assert.ok([400, 409].includes(pago.status), "trocou para uma variante que esgotou: o pagamento não abre");
  assert.equal((await chamar("PATCH", `/api/admin/products/${CANECA}`, { config: configDe(CANECA) }, admin)).status, 200);
});

test("combinação com adicional só para quem marca o adicional", () => {
  const produto = Object.values(catalogo.PRODUCTS).find(p => p.config.adicionais.length);
  const [adicional] = produto.config.adicionais;
  const config = regras.normalizarConfig({ ...produto.config, combinacoes: [{ variacoes: {}, adicionais: [adicional.id], situacao: "pausado" }, { variacoes: { nada: "x" }, adicionais: [] }] });
  assert.equal(config.combinacoes.length, 1, "combinação vazia ou de opção que não existe é descartada");
  assert.equal(regras.combinacaoParada(config, { variacoes: {}, adicionais: [] }), null);
  assert.equal(regras.combinacaoParada(config, { variacoes: {}, adicionais: [adicional.id] }).situacao, "pausado");
});

test("Pix e cupom: as três regras dão o valor certo e a conta fecha", () => {
  const conta = (regra, percentualCupom, preco = 100) => pricing.calcularDescontos({ itens: [{ preco, qty: 1 }], percentualCupom, pix: true, regra });
  assert.deepEqual([conta("cumulativo", 10).total, conta("cumulativo", 10).ficouDeFora], [81, null]);
  assert.deepEqual([conta("excludente", 5).total, conta("excludente", 5).ficouDeFora], [95, "pix"]);
  assert.deepEqual([conta("maior", 5).total, conta("maior", 5).ficouDeFora], [90, "cupom"]);
  assert.deepEqual([conta("maior", 10).total, conta("maior", 10).ficouDeFora], [90, "pix"], "no empate o cupom é usado");
  for(const regra of ["cumulativo", "excludente", "maior"]){
    const c = pricing.calcularDescontos({ itens: [{ preco: 33.33, qty: 3 }, { preco: 49.9, qty: 2 }], percentualCupom: 10, pix: true, regra });
    assert.equal(pricing.round2(c.subtotal - c.descontoCupom - c.descontoPix), c.total);
    assert.equal(pricing.round2(c.unitarios[0] * 3 + c.unitarios[1] * 2), c.total, `${regra}: a soma dos itens cobrados é o total`);
  }
});

test("regra de desconto e guias: só o painel muda e só com valor conhecido", async () => {
  assert.equal((await chamar("PUT", "/api/admin/regra-desconto", { regra: "maior" }, cliente)).status, 403);
  assert.equal((await chamar("PUT", "/api/admin/regra-desconto", { regra: "tudo-de-graca" }, admin)).status, 400);
  assert.equal((await chamar("PUT", "/api/admin/regra-desconto", { regra: "maior" }, admin)).dados.regraDesconto, "maior");
  const comCupom = compra(escolhasDaCaneca({ aceite: regras.VERSAO_DOS_TERMOS }), { coupon: "BEMVINDA10" });
  const feito = await chamar("POST", "/api/create-pix-payment", comCupom, cliente);
  assert.equal(feito.status, 200, JSON.stringify(feito.dados));
  const pedido = db.getOrderByExternalReference(feito.dados.reference);
  assert.equal(pedido.regra_desconto, "maior");
  assert.equal(pedido.total, pricing.round2(pedido.subtotal * 0.9), "10% uma vez só");
  assert.equal((await chamar("PUT", "/api/admin/regra-desconto", { regra: "cumulativo" }, admin)).status, 200);
  assert.equal((await chamar("PUT", "/api/admin/gabarito-categorias", { categorias: ["nao-existe"] }, admin)).status, 400);
  assert.deepEqual((await chamar("PUT", "/api/admin/gabarito-categorias", { categorias: ["botons"] }, admin)).dados.gabaritoEm, ["botons"]);
  assert.equal((await chamar("PUT", "/api/admin/gabarito-categorias", { categorias: null }, admin)).dados.gabaritoEm, null);
});

test("prazos: produção e frete separados, e a data soma os dois", () => {
  const terca = Date.parse("2026-10-27T15:00:00-03:00");
  assert.deepEqual(etapas.previsaoDeEntrega(5, 3, terca), { prazo_producao_dias_uteis: 5, prazo_frete_dias_uteis: 3, data_estimada: "2026-11-09" });
  assert.deepEqual(etapas.previsaoDeEntrega(null, 3, terca), { prazo_producao_dias_uteis: null, prazo_frete_dias_uteis: 3, data_estimada: null }, "sem prazo cadastrado não promete data");
});

test("conciliação: pagamento aprovado cujo aviso se perdeu é achado, sem repetir efeito", async () => {
  const ref = crypto.randomUUID();
  db.createOrder({
    externalReference: ref, userId: null, status: "pendente", items: [{ id: 1, qty: 1 }], address: { nome: "Ana", cep: "70000000" },
    shipping: { service_id: "retirada", price: 0 }, subtotal: 50, total: 50, shippingPrice: 0, paymentMethod: "pix", customerEmail: "ana@test.com",
  });
  const { DatabaseSync } = require("node:sqlite");
  const direto = new DatabaseSync(TMP_DB);
  direto.prepare("UPDATE orders SET created_at = ? WHERE external_reference = ?").run(Date.now() - 3600000, ref);
  pagamentos.set("8801", { id: 8801, external_reference: ref, status: "approved", transaction_amount: 50, currency_id: "BRL", payment_method_id: "pix", payment_type_id: "bank_transfer" });
  const rodar = () => fetch(`${ORIGIN}/api/interno/tarefas-periodicas`, { method: "POST", headers: { Authorization: `Bearer ${CRON}` } });
  assert.equal((await rodar()).status, 200);
  assert.ok(await esperar(() => db.getOrderByExternalReference(ref).status === "pago"), "o pedido vira pago sem o aviso");
  assert.equal(db.pedidosParaConciliar(50).includes(ref), false, "pago sai da lista de conferência");
  const avisos = direto.prepare("SELECT COUNT(*) AS n FROM email_outbox WHERE order_reference = ? AND kind = 'pedido_confirmado'").get(ref).n;
  direto.close();
  assert.ok(avisos <= 1);
});

test("preço que mudou com o carrinho aberto: avisa e não cobra", async () => {
  const antes = db.listOrdersByUser(db.getUserByEmail("cliente-estudio@test.com").id).length;
  const escolhas = escolhasDaCaneca({ aceite: regras.VERSAO_DOS_TERMOS });
  const r = await chamar("POST", "/api/create-pix-payment", compra(escolhas, { total: 1 }), cliente);
  assert.equal(r.status, 409);
  assert.match(r.dados.error, /mudou de R\$\s1,00 para R\$/);
  assert.equal(db.listOrdersByUser(db.getUserByEmail("cliente-estudio@test.com").id).length, antes);
});

test("continuar o pagamento: dois cliques geram um Pix só", async () => {
  const escolhas = escolhasDaCaneca({ aceite: regras.VERSAO_DOS_TERMOS });
  const feito = await chamar("POST", "/api/create-pix-payment", compra(escolhas), cliente);
  assert.equal(feito.status, 200);
  const caminho = `/api/orders/${feito.dados.reference}/resume-payment`;
  let soltar;
  const solto = new Promise(r => { soltar = r; });
  const chegou = new Promise(r => { segurarCancelamento = () => { r(); return solto; }; });
  const primeiro = chamar("POST", caminho, {}, cliente);
  await chegou;
  const segundo = chamar("POST", caminho, {}, cliente);
  const respondeu = await Promise.race([segundo, new Promise(r => setTimeout(r, 3000, null))]);
  segurarCancelamento = null;
  soltar();
  assert.equal(respondeu?.status, 409);
  assert.equal((await primeiro).status, 200);
  assert.equal((await chamar("POST", caminho, {}, cliente)).status, 200);
});

test("contato com dado estranho responde 400, sem erro interno", async () => {
  const r = await chamar("POST", "/api/contact", { nome: 1, telefone: {}, mensagem: [1] });
  assert.equal(r.status, 400);
});

test("etiqueta: dois cliques ao mesmo tempo não compram duas", async () => {
  const ref = crypto.randomUUID();
  db.createOrder({
    externalReference: ref, userId: null, status: "pago", items: [{ id: 1, qty: 1 }], address: { ...ENDERECO, cep: "70040020" },
    shipping: { service_id: 1, name: "PAC", price: 20 }, subtotal: 50, total: 70, shippingPrice: 20,
  });
  assert.equal(db.reservarEtiqueta(ref), true);
  const segundo = await chamar("POST", `/api/admin/orders/${ref}/generate-label`, {}, admin);
  assert.equal(segundo.status, 409, JSON.stringify(segundo.dados));
});

test("pacote de produção: originais, prévia e dados no mesmo ZIP, só para o painel", async () => {
  const produto = Object.values(catalogo.PRODUCTS).find(p => p.config.personalizacao.fotos.max > 0 && p.config.molde === "caneca" && p.config.personalizacao.campos.nome);
  const id = Number(Object.keys(catalogo.PRODUCTS).find(k => catalogo.PRODUCTS[k] === produto));
  const foto = await enviarFoto(1800, 1800);
  const feito = await chamar("POST", "/api/create-pix-payment", {
    ...compra(),
    items: [{ id, qty: 1, escolhas: {
      variacoes: Object.fromEntries(produto.config.variacoes.map(g => [g.id, g.opcoes[0].id])), adicionais: [],
      personalizacao: { nome: "Lara", letra: "limpa", arte: "fotos", corTexto: "vinho", observacoes: "tirar o fundo", fotos: [{ ...foto, x: 0.1, y: 0, zoom: 1.2 }], aceite: regras.VERSAO_DOS_TERMOS, aceiteResolucao: true },
    } }],
  }, cliente);
  assert.equal(feito.status, 200, JSON.stringify(feito.dados));
  const url = `${ORIGIN}/api/admin/pedidos/${feito.dados.reference}/itens/0/pacote.zip`;
  assert.equal((await fetch(url)).status, 401);
  assert.equal((await fetch(url, { headers: { Cookie: cliente } })).status, 403);
  const res = await fetch(url, { headers: { Cookie: admin } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/zip");
  const arquivos = abrirZip(Buffer.from(await res.arrayBuffer()));
  if(process.env.GUARDAR_PACOTE){
    for(const [nome, dados] of Object.entries(arquivos)) fs.writeFileSync(path.join(process.env.GUARDAR_PACOTE, nome.replace(/\//g, "-")), dados);
  }
  const original = Object.keys(arquivos).find(n => n.startsWith("originais/foto-1-"));
  assert.equal((await sharp(arquivos[original]).metadata()).width, 1800, "foto na resolução enviada");
  assert.equal((await sharp(arquivos["previa/frente.png"]).metadata()).width, 1400);
  assert.match(arquivos["arte-para-producao.svg"].toString(), /<svg/);
  const dados = JSON.parse(arquivos["dados.json"]);
  assert.equal(dados.fonte.id, "limpa");
  assert.equal(dados.cor_do_texto.id, "vinho");
  assert.equal(dados.observacao, "tirar o fundo");
  assert.equal(dados.fotos[0].zoom, 1.2);
  assert.equal(dados.terms_version, regras.VERSAO_DOS_TERMOS);
  assert.ok(dados.accepted_terms_at && dados.sku);
  for(const a of dados.arquivos) assert.equal(crypto.createHash("sha256").update(arquivos[a.nome]).digest("hex"), a.sha256, a.nome);
});
