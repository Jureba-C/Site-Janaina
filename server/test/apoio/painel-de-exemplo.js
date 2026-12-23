const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { DatabaseSync } = require("node:sqlite");
const { melhorEnvioFalso } = require("./melhor-envio-falso.js");

const RAIZ = path.join(__dirname, "..", "..");
const ADMIN = "painel@exemplo.com";
const DIA = 864e5;
const resumir = texto => crypto.createHash("sha256").update(texto).digest("hex");

const DESLIGADOS = Object.fromEntries([
  "SMTP_HOST", "SMTP_USER", "SMTP_PASS", "OWNER_EMAIL", "OWNER_WHATSAPP_NUMBER", "WHATSAPP_CLOUD_API_TOKEN", "WHATSAPP_CLOUD_PHONE_NUMBER_ID",
  "INSTAGRAM_ACCESS_TOKEN", "BACKUP_S3_URL", "BACKUP_S3_CHAVE_ID", "BACKUP_S3_CHAVE_SECRETA", "CRON_SECRET", "GOOGLE_CLIENT_ID", "TURNSTILE_SITE_KEY", "TURNSTILE_SECRET", "MP_WEBHOOK_SECRET",
].map(nome => [nome, ""]));

const peca = (id, qty, personalizacao = {}, cor = null) => ({
  id, qty, price: 45,
  escolhas: { variacoes: cor ? { cor } : {}, adicionais: [], personalizacao: { nome: "", frase: "", data: "", observacoes: "", letra: "cursiva", arte: "nome", fotos: [], aprovarWhatsApp: false, ...personalizacao } },
});

async function subirPainelDeExemplo(porta){
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "painel-de-exemplo-"));
  const arquivo = path.join(pasta, "loja.db");
  const origem = `http://localhost:${porta}`;
  process.env.DB_PATH = arquivo;
  const db = require("../../lib/db.js");
  const { PRODUCTS } = require("../../lib/catalogo.js");
  const envio = melhorEnvioFalso();
  await new Promise(pronto => envio.servidor.listen(0, pronto));
  const filho = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server.js"], {
    cwd: RAIZ,
    env: {
      ...process.env, ...DESLIGADOS, DB_PATH: arquivo, PORT: String(porta), CLIENT_ORIGIN: origem, NODE_ENV: "test", MAINTENANCE_MODE: "false",
      ADMIN_2FA_REQUIRED: "false", ADMIN_EMAIL_HASHES: resumir(ADMIN), MP_ACCESS_TOKEN: "TEST-fake", ORIGIN_CEP: "70297400", AUTO_PURCHASE_SHIPPING_LABEL: "false",
      MELHOR_ENVIO_TOKEN: "teste", MELHOR_ENVIO_BASE_URL: `http://localhost:${envio.servidor.address().port}`,
    },
    stdio: "ignore",
  });
  const banco = new DatabaseSync(arquivo);
  banco.exec("PRAGMA busy_timeout=5000");
  const fechar = () => {
    filho.kill();
    envio.servidor.close();
    banco.close();
    fs.rmSync(pasta, { recursive: true, force: true });
  };
  for(const limite = Date.now() + 15000;;){
    try{ if((await fetch(`${origem}/`)).ok) break; }catch{}
    if(Date.now() > limite){ fechar(); throw new Error("a loja de exemplo não subiu em 15 s"); }
    await new Promise(r => setTimeout(r, 200));
  }

  const admin = db.createUser({ name: "Janaina", email: ADMIN, passwordHash: "x", cpf: null });
  function entrar(){
    const token = crypto.randomBytes(32).toString("hex");
    db.createSession({ tokenHash: resumir(token), userId: admin.id, expiresAt: Date.now() + DIA, segundoFator: true });
    db.marcarReautenticacao(resumir(token));
    return { name: "plc_session", value: token, url: origem };
  }
  let aparelhos = 0;
  const outroAparelho = () => `203.0.113.${++aparelhos}`;
  const derrubarAcesso = () => banco.exec("DELETE FROM sessions");

  function pedido(nome, itens, { status = "pago", dias = 1, retirada = false, pronto = false, postado = false } = {}){
    const referencia = crypto.randomUUID();
    const total = itens.reduce((soma, item) => soma + item.price * item.qty, 0);
    const frete = retirada ? 0 : 22.5;
    db.createOrder({
      externalReference: referencia, userId: null, status, customerEmail: "cliente@exemplo.com",
      items: itens.map(item => ({ ...item, nome: PRODUCTS[item.id].name })),
      address: { nome, telefone: "61900000000", cpf: "11144477735", rua: "Rua de Exemplo", numero: "101", bairro: "Asa Norte", cidade: "Brasília", uf: "DF", cep: "70862010" },
      shipping: retirada ? { service_id: "retirada", name: "Retirar na Asa Norte (grátis)", price: 0 } : { service_id: 1, name: "Correios · PAC", price: frete },
      subtotal: total, shippingPrice: frete, total: total + frete,
    });
    const quando = Date.now() - dias * DIA;
    banco.prepare("UPDATE orders SET created_at = ?, pago_em = ? WHERE external_reference = ?").run(quando, status === "pago" ? quando : null, referencia);
    if(status !== "pago") return referencia;
    db.markOrderInProduction(referencia);
    if(pronto || postado) db.marcarPronto(referencia);
    if(postado) banco.prepare("UPDATE orders SET tracking_code = 'ME000000999BR', fulfillment_status = 'postado', shipped_at = ? WHERE external_reference = ?").run(Date.now() - DIA, referencia);
    return referencia;
  }

  const cores = PRODUCTS[2].config.variacoes[0].opcoes.map(o => o.id);
  const pedidos = {
    aprovar: pedido("Helena Prado", [peca(6, 1, { nome: "Helena", frase: "a mais linda", aprovarWhatsApp: true })]),
    produzir: pedido("Marina Albuquerque de Souza", [peca(1, 2, { nome: "Família", frase: "Onde a gente é feliz" }), peca(2, 1, { nome: "Vovó Lú", observacoes: "Pode centralizar bem o nome, por favor?" }, cores[2]), peca(3, 3, { nome: "Tom & Léo" })], { dias: 3 }),
    atrasado: pedido("Ana Clara Vasconcelos", [peca(1, 4, { nome: "Turma 2026", frase: "Para sempre no coração da gente" })], { dias: 22 }),
    embalar: pedido("Carla Dias", [peca(2, 1, { nome: "Carlinha" }, cores[1])], { pronto: true }),
    retirada: pedido("Rafael Lima", [peca(1, 1, { nome: "Rafa" })], { pronto: true, retirada: true }),
    caminho: pedido("Júlia Reis", [peca(2, 2, { nome: "Jú" }, cores[3])], { dias: 9, postado: true }),
    falta: pedido("Ana Souza", [peca(1, 1, { nome: "Mãe" })], { status: "pendente", dias: 2 }),
  };
  db.createContactMessage({ nome: "Patrícia Nunes", telefone: "61900000001", ocasiao: "Casamento", mensagem: "Oi! Vocês fazem 60 canecas para lembrança de casamento? É para março." });
  db.criarDepoimento({ texto: "Texto de exemplo para o teste do painel.", nome: "Carol", cidade: "Brasília", origem: "whatsapp", photoId: null, consentimentoEm: Date.now() });
  db.salvarAvaliacao({ orderReference: pedidos.caminho, productId: 2, rating: 5, comment: "Avaliação de exemplo para o teste.", photoId: null, photoConsentAt: null, firstName: "Júlia", city: "Brasília" });

  return { origem, db, envio, pedidos, pedido, peca, entrar, outroAparelho, derrubarAcesso, fechar };
}

module.exports = { subirPainelDeExemplo };
