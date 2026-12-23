require("dotenv").config({ quiet: true });

process.removeAllListeners("warning");
process.on("warning", (warning) => {
  if (warning.name !== "ExperimentalWarning") console.warn(warning);
});

const fs = require("fs");
const path = require("path");
const zlib = require("node:zlib");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const pagamento = require("./lib/pagamento.js");
const freteGratis = require("./lib/frete-gratis.js");
const estampas = require("./lib/estampas.js");
const estampasExemplo = require("./lib/estampas-exemplo.js");
const compression = require("compression");
const multer = require("multer");
const sharp = require("sharp");
const filaDeImagens = require("./lib/fila-de-imagens.js");
sharp.concurrency(2);
sharp.cache({ memory: 64, files: 0, items: 50 });
const crypto = require("crypto");
const { randomUUID } = crypto;
const rateLimit = require("express-rate-limit");
const qrcode = require("qrcode");
const { MercadoPagoConfig, Preference, Payment } = require("mercadopago");
const db = require("./lib/db");
const { imagemNaCor } = require("./lib/cor-exata.js");
const { imagemDoLink, cenaDoProduto } = require("./lib/imagem-do-link.js");
const precompress = require("./lib/precompress");
const spreadsheetExport = require("./lib/export-spreadsheet");
const auth = require("./lib/auth");
const whatsapp = require("./lib/whatsapp");
const instagram = require("./lib/instagram");
const email = require("./lib/email");
const emailPhotos = require("./lib/emailPhotos.js");
const campanhas = require("./lib/campanhas.js");
const googleAuth = require("./lib/googleAuth.js");
const tarefasPeriodicas = require("./scripts/tarefas-periodicas.js");
const rastreio = require("./lib/rastreio.js");
const regras = require("./js/regras-produto.js");
const estampaPropria = require("./js/estampa-propria.js");
const { itemParaExibir, textoDoResumo, fotosDaPersonalizacao } = require("./lib/itens-pedido.js");
const { prazoDaCotacao } = require("./lib/prazoFrete.js");
const { meFetch, rastreioDoPedido, rastreioDoEnvio, explicarErro } = require("./lib/melhorEnvio.js");
const pricing = require("./js/pricing.js");
const produtoUrl = require("./js/produto-url.js");
const lojaDados = require("./lib/loja-dados.js");
const lojaSsr = require("./lib/loja-ssr.js");
const producao = require("./lib/producao.js");
const etapas = require("./lib/etapas-pedido.js");
const pacoteDeProducao = require("./lib/pacote-de-producao.js");
const { buildZip } = require("./lib/xlsx.js");
const ambiente = require("./lib/ambiente.js");
const estadoDoPedido = require("./lib/estado-do-pedido.js");
const mercadoPagoApi = require("./lib/mercado-pago-api.js");
const eventos = require("./lib/eventos-seguranca.js");
const registro = require("./lib/registro.js");
const backupRemoto = require("./lib/backup-remoto.js");
const senhas = require("./lib/senhas.js");
const enderecoLib = require("./lib/endereco.js");
const turnstile = require("./lib/turnstile.js");

const app = express();
const PORT = process.env.PORT || 3333;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || process.env.RENDER_EXTERNAL_URL || "http://localhost:3333";

const CANONICAL_HOST = new URL(CLIENT_ORIGIN).host;
const HOST_GEMEO = CANONICAL_HOST.startsWith("www.")
  ? CANONICAL_HOST.slice(4)
  : `www.${CANONICAL_HOST}`;
const ORIGENS_CONFIAVEIS = new Set([
  CLIENT_ORIGIN,
  CLIENT_ORIGIN.replace(CANONICAL_HOST, HOST_GEMEO),
]);

const CONFIANCA_DO_PROXY = ambiente.confiancaDoProxy();
app.set("trust proxy", CONFIANCA_DO_PROXY);

const EM_PRODUCAO = ambiente.emProducao();
function avisoConfig(mensagem){
  console.warn(`${EM_PRODUCAO ? "🔴 [PRODUÇÃO] " : "⚠️  "}${mensagem}`);
}
if(!process.env.MP_ACCESS_TOKEN){
  avisoConfig("MP_ACCESS_TOKEN não definido. Copie server/.env.example para server/.env e preencha antes de aceitar pagamentos reais — sem ele, o checkout QUEBRA na hora de pagar.");
}
if(!process.env.MELHOR_ENVIO_TOKEN){
  avisoConfig("MELHOR_ENVIO_TOKEN não definido. O cálculo de frete não vai funcionar até preencher o .env.");
}
if(!process.env.INSTAGRAM_ACCESS_TOKEN){
  avisoConfig("INSTAGRAM_ACCESS_TOKEN não definido. A seção \"nossa história\" mostra o botão \"Seguir no Instagram\" em vez do feed ao vivo até preencher o .env (ver docs/instagram-setup.md).");
}
if(!process.env.SMTP_HOST || !process.env.SMTP_PORT || !process.env.SMTP_USER || !process.env.SMTP_PASS){
  avisoConfig("SMTP incompleto (SMTP_HOST/PORT/USER/PASS). NENHUM e-mail sai do site: nem o recibo da cliente, nem o aviso de venda nova para a lojista, nem a redefinição de senha.");
}
if(EM_PRODUCAO && process.env.NODE_ENV !== "production"){
  avisoConfig("NODE_ENV não está como 'production'. O cookie de sessão continua seguro (o Secure também olha o CLIENT_ORIGIN), mas bibliotecas de terceiros podem assumir modo de desenvolvimento — ajuste no painel.");
}
if(!process.env.CRON_SECRET){
  avisoConfig("CRON_SECRET não definido. As tarefas periódicas (fila de e-mail, lembrete de carrinho, campanhas) NUNCA rodam sozinhas nesta hospedagem sem cron tradicional — configure e agende um serviço externo batendo em /api/interno/tarefas-periodicas.");
}
if(!process.env.OWNER_EMAIL){
  avisoConfig("OWNER_EMAIL não definido. Você NÃO é avisada quando alguém compra nem quando chega mensagem pelo formulário de contato — o pedido entra normalmente, mas ninguém te conta.");
}
if(!process.env.ADMIN_EMAIL_HASHES){
  avisoConfig("ADMIN_EMAIL_HASHES não definido. NINGUÉM consegue entrar no painel administrativo (todo login vira cliente comum) até preencher o .env.");
}
if(EM_PRODUCAO && !process.env.MP_WEBHOOK_SECRET){
  avisoConfig("MP_WEBHOOK_SECRET não definido. Em produção o webhook do Mercado Pago RECUSA toda notificação sem assinatura — configure o segredo no painel do MP e na hospedagem.");
}
const PROBLEMAS_DE_PRODUCAO = ambiente.problemasDeProducao();
if(PROBLEMAS_DE_PRODUCAO.length){
  for(const p of PROBLEMAS_DE_PRODUCAO) console.error(`🔴 [PRODUÇÃO] Falta ${p}.`);
  console.error("🔴 [PRODUÇÃO] O servidor não vai subir assim. Preencha as variáveis na hospedagem e reinicie.");
  process.exit(1);
}

if(process.env.ADMIN_2FA_REDEFINIR){
  const alvo = String(process.env.ADMIN_2FA_REDEFINIR).trim().toLowerCase();
  const conta = db.listUsersForExport().find(u => auth.hashEmail(u.email) === alvo);
  if(conta && conta.has_2fa){
    db.setUserTotp(conta.id, { secret: null, recoveryJson: null });
    db.deleteAllSessionsForUser(conta.id);
    eventos.registrar("admin_2fa_redefinido", { userId: conta.id, email: conta.email });
    console.warn("🔴 ADMIN_2FA_REDEFINIR: o app autenticador da conta do painel foi zerado. TIRE essa variável da hospedagem agora.");
  } else {
    console.warn("⚠️  ADMIN_2FA_REDEFINIR está definido, mas não há 2FA para zerar nessa conta. Tire a variável da hospedagem.");
  }
}

const mpClient = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN || "COLOQUE_SEU_ACCESS_TOKEN_NO_.ENV",
});

const {
  buildPackage,
  PRODUCTS, BUILTIN_CATEGORIES, PRODUCT_CATEGORIES, PRODUCT_BADGES,
  CUSTOM_PRODUCT_ID_START, configPadrao,
  getAllCategories, isValidCategorySlug,
  getProductOverridesMap, getAllProductIds, photosFromRow, effectiveProduct,
} = require("./lib/catalogo.js");

function findCoupon(rawCode){
  const code = String(rawCode || "").trim().toUpperCase();
  if(!code) return null;
  const row = db.getCoupon(code);
  if(!row) return null;
  return {
    code: row.code,
    percentOff: row.percent_off,
    description: row.description,
    oncePerCustomer: Boolean(row.once_per_customer),
  };
}

const JANELA_ANIVERSARIO_DIAS = 30;
function inicioDoAniversario(birthDate, ano){
  const [, mes, dia] = String(birthDate).split("-").map(Number);
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return Date.UTC(ano, mes - 1, Math.min(dia, ultimoDia), 3);
}
const ANTECEDENCIA_DO_ANIVERSARIO_MS = 30 * 24 * 60 * 60 * 1000;

function regraDoCupomDeAniversario(coupon, userId, agora = Date.now()){
  if(coupon?.code !== db.CUPOM_ANIVERSARIO) return null;
  const recusa = "Esse cupom é de aniversário: vale só na conta da aniversariante, até 30 dias depois da data cadastrada em Minha conta.";
  const user = userId ? db.getUserById(userId) : null;
  if(!user?.birth_date) return recusa;
  if(!user.nascimento_definido_em || agora - user.nascimento_definido_em < ANTECEDENCIA_DO_ANIVERSARIO_MS){
    return "O cupom de aniversário vale a partir do aniversário seguinte ao cadastro da data (ela precisa estar em Minha conta há pelo menos 30 dias).";
  }
  const ano = new Date(agora).getUTCFullYear();
  const inicio = [ano, ano - 1]
    .map(a => inicioDoAniversario(user.birth_date, a))
    .find(t => agora >= t && agora < t + JANELA_ANIVERSARIO_DIAS * 86400000);
  if(!inicio) return recusa;
  if(db.hasUsedCouponSince({ code: coupon.code, userId: user.id, since: inicio })){
    return "Você já usou o cupom deste aniversário. 💗";
  }
  return null;
}

function phoneDigits(value){
  return String(value || "").replace(/\D/g, "") || null;
}

const COUPON_ALREADY_USED_MESSAGE =
  "Este cupom é de uso único e já foi usado nesta conta. Remova-o para continuar.";

const PAYMENT_METHODS = {
  pix: {
    label: "Pix",
    excludedPaymentTypes: ["credit_card", "debit_card", "prepaid_card", "ticket", "atm"],
  },
  card: {
    label: "Cartão ou boleto",
    excludedPaymentTypes: ["bank_transfer"],
  },
};

app.use((req, res, next) => {
  const semQuery = req.originalUrl.split("?")[0];
  if (semQuery.includes("//")) {
    const query = req.originalUrl.slice(semQuery.length);
    return res.redirect(301, semQuery.replace(/\/{2,}/g, "/") + query);
  }
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(semQuery);
  } catch {
    return sendNotFound(req, res);
  }
  if (decodedPath.split("/").some(seg => seg === "." || seg === "..")) {
    return sendNotFound(req, res);
  }
  next();
});

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      scriptSrc: ["'self'", "https://accounts.google.com", "https://challenges.cloudflare.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://accounts.google.com"],
      fontSrc: ["'self'"],
      imgSrc: ["'self'", "https:", "data:", "blob:"],
      connectSrc: ["'self'", "https://viacep.com.br", "https://accounts.google.com"],
      frameSrc: ["https://accounts.google.com", "https://challenges.cloudflare.com"],
      objectSrc: ["'none'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      scriptSrcAttr: ["'none'"],
      ...(CLIENT_ORIGIN.startsWith("https://") ? {} : { upgradeInsecureRequests: null }),
    },
  },
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  strictTransportSecurity: false,
}));

const POLITICA_DE_PERMISSOES = "camera=(), microphone=(), geolocation=(), payment=(), usb=()";
const CSP_EM_TESTE = [
  "default-src 'self'",
  "base-uri 'self'",
  "script-src 'self' https://accounts.google.com https://challenges.cloudflare.com",
  "script-src-attr 'none'",
  "style-src-elem 'self' https://accounts.google.com https://challenges.cloudflare.com",
  "style-src-attr 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob: https://*.cdninstagram.com https://*.fbcdn.net https://lh3.googleusercontent.com",
  "connect-src 'self' https://viacep.com.br https://accounts.google.com",
  "frame-src https://accounts.google.com https://challenges.cloudflare.com",
  "object-src 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "report-uri /api/csp-relatorio",
  "report-to csp",
].join("; ");
app.use((req, res, next) => {
  res.setHeader("Permissions-Policy", POLITICA_DE_PERMISSOES);
  if(EM_PRODUCAO) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if(req.method === "GET" && !req.path.startsWith("/api/")){
    res.setHeader("Reporting-Endpoints", 'csp="/api/csp-relatorio"');
    res.setHeader("Content-Security-Policy-Report-Only", CSP_EM_TESTE);
  }
  next();
});

app.use(cors({ origin: [...ORIGENS_CONFIAVEIS], credentials: true }));

app.use((req, res, next) => {
  if(req.method !== "GET" && req.method !== "HEAD") return next();
  if(req.path.startsWith("/api/")) return next();
  if(req.headers.host !== HOST_GEMEO) return next();
  res.set("Cache-Control", "no-store");
  return res.redirect(301, CLIENT_ORIGIN + req.originalUrl);
});
app.use(compression({
  brotli: { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } },
}));

const MAINTENANCE_MODE = String(process.env.MAINTENANCE_MODE || "").toLowerCase() === "true";
if (MAINTENANCE_MODE) {
  let maintenancePage;
  try {
    maintenancePage = fs.readFileSync(path.join(__dirname, "manutencao.html"), "utf8");
  } catch (err) {
    console.error("Não foi possível ler manutencao.html:", registro.resumoDeErro(err));
    maintenancePage = "<!doctype html><meta charset=\"utf-8\"><title>Em manutenção</title>"
      + "<p>A loja está em manutenção. Voltamos em alguns minutos.</p>";
  }
  console.warn("⚠️  MAINTENANCE_MODE ligado — o site está servindo manutencao.html para todo mundo.");
  app.use((req, res, next) => {
    if (req.path === "/api/webhook") return next();

    res.status(503);
    res.set("Retry-After", "900");
    res.set("Cache-Control", "no-store");
    if (req.path.startsWith("/api/")) {
      return res.json({ error: "A loja está em manutenção. Tente novamente em alguns minutos." });
    }
    if ((req.method === "GET" || req.method === "HEAD") && req.accepts("html")) {
      res.type("html");
      return res.send(maintenancePage);
    }
    return res.send("A loja está em manutenção. Tente novamente em alguns minutos.");
  });
}

const cspLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, handler: (req, res) => res.status(204).end() });
app.post("/api/csp-relatorio", cspLimiter, express.json({ limit: "16kb", type: ["application/csp-report", "application/reports+json", "application/json"] }), (req, res) => {
  const lista = Array.isArray(req.body) ? req.body : [req.body?.["csp-report"] || req.body];
  for(const item of lista.slice(0, 5)){
    const r = item?.body || item || {};
    const bloqueado = String(r["blocked-uri"] || r.blockedURL || "").slice(0, 120);
    const diretiva = String(r["violated-directive"] || r.effectiveDirective || r["effective-directive"] || "").slice(0, 60);
    const pagina = String(r["document-uri"] || r.documentURL || "").replace(/[?#].*$/, "").slice(0, 120);
    if(diretiva) eventos.registrar("csp_violacao", { req, detalhes: { diretiva, bloqueado, pagina } });
  }
  res.status(204).end();
});

app.use(express.json({ limit: "50kb" }));
app.use(auth.attachUser);

function verifyOrigin(req, res, next){
  if(["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if(req.path === "/webhook") return next();
  if(req.path === "/newsletter/unsubscribe") return next();
  if(req.path === "/csp-relatorio") return next();
  if(req.path === "/interno/tarefas-periodicas") return next();
  const origin = req.headers.origin;
  if(!origin || !ORIGENS_CONFIAVEIS.has(origin)){
    return res.status(403).json({ error: "Requisição recusada (origem não confiável)." });
  }
  next();
}
app.use("/api", verifyOrigin);
app.use(["/api/auth", "/api/admin", "/api/orders", "/api/avaliar", "/api/carrinho-esquecido", "/api/personalizacao"], (req, res, next) => {
  res.set("Cache-Control", "no-store, private");
  next();
});

app.use(rateLimit({
  windowMs: 60 * 1000, max: 1200, handler: sendTooManyRequests,
  skip: (req) => ["css", "js", "img"].includes(req.path.split("/").filter(Boolean)[0]),
}));

const ROTA_DE_FOTO = /^\/(products|avaliacoes|depoimentos|hero)\/(photos|fotos)\//;
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000, max: 500, handler: sendTooManyRequests,
  skip: (req) => (req.path.startsWith("/orders/") && req.path.endsWith("/status"))
    || ROTA_DE_FOTO.test(req.path),
}));

const fotosLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 3000, handler: sendTooManyRequests });
app.use("/api", (req, res, next) => (ROTA_DE_FOTO.test(req.path) ? fotosLimiter(req, res, next) : next()));

const strictLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, handler: sendTooManyRequests });

const freteLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60, handler: sendTooManyRequests });

const avaliacaoLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, handler: sendTooManyRequests });

const MAX_AUTH_POR_JANELA = EM_PRODUCAO ? 10 : (Number(process.env.AUTH_RATE_LIMIT_MAX) || 10);
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: MAX_AUTH_POR_JANELA, handler: sendTooManyRequests });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: MAX_AUTH_POR_JANELA, handler: sendTooManyRequests });
const doisFatoresLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: MAX_AUTH_POR_JANELA, handler: sendTooManyRequests });
const cadastroLimiter = rateLimit(EM_PRODUCAO
  ? { windowMs: 60 * 60 * 1000, max: 5, handler: sendTooManyRequests }
  : { windowMs: 15 * 60 * 1000, max: MAX_AUTH_POR_JANELA, handler: sendTooManyRequests });
const esqueciLimiter = rateLimit(EM_PRODUCAO
  ? { windowMs: 60 * 60 * 1000, max: 5, handler: sendTooManyRequests }
  : { windowMs: 15 * 60 * 1000, max: MAX_AUTH_POR_JANELA, handler: sendTooManyRequests });

function contaEmEspera(req, res, email){
  const { esperaMs, falhas, ips } = auth.esperaDaConta(email);
  if(falhas === auth.CONTA_LIMITE_FALHAS){
    eventos.registrar("conta_lenta", { req, email, detalhes: { falhas, ips } });
  }
  if(!esperaMs) return false;
  const minutos = Math.max(1, Math.ceil(esperaMs / 60000));
  res.setHeader("Retry-After", String(Math.ceil(esperaMs / 1000)));
  res.status(429).json({ error: `Muitas tentativas nesta conta. Tente de novo em ${minutos} minuto${minutos === 1 ? "" : "s"}.`, lockedForMs: esperaMs });
  return true;
}

const statusPollLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500, handler: sendTooManyRequests });

const cronLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, handler: sendTooManyRequests });

const SITE_ROOT = __dirname;
const PUBLIC_TOP_LEVEL = new Set([
  "index.html", "conta.html", "pedidos.html", "admin.html",
  "acompanhar-pedido.html", "avaliar.html",
  "pagamento-sucesso.html", "pagamento-erro.html", "pagamento-pendente.html",
  "pagamento-pix.html",
  "redefinir-senha.html", "politica.html", "404.html", "429.html", "css", "js", "img",
  "manutencao.html",
  "robots.txt", "sitemap.xml", "favicon.ico", "apple-touch-icon.png",
  "llms.txt",
  "laco", "produto", "categoria", "busca",
]);
function sendNotFound(req, res){
  if (req.originalUrl.startsWith("/api/")) {
    return res.status(404).json({ error: "Rota não encontrada." });
  }
  if ((req.method === "GET" || req.method === "HEAD") && req.accepts("html")) {
    return res.status(404).sendFile(path.join(SITE_ROOT, "404.html"), { dotfiles: "allow" });
  }
  return res.status(404).send("Não encontrado.");
}

function sendTooManyRequests(req, res){
  if (req.originalUrl.startsWith("/api/")) {
    return res.status(429).json({ error: "Muitas requisições. Aguarde um instante e tente novamente." });
  }
  if ((req.method === "GET" || req.method === "HEAD") && req.accepts("html")) {
    return res.status(429).sendFile(path.join(SITE_ROOT, "429.html"), { dotfiles: "allow" });
  }
  return res.status(429).send("Muitas requisições. Aguarde um instante e tente novamente.");
}
app.use((req, res, next) => {
  if (req.path === "/" || req.path.startsWith("/api/")) return next();
  const firstSegment = req.path.split("/").filter(Boolean)[0];
  if (firstSegment && PUBLIC_TOP_LEVEL.has(firstSegment)) return next();
  return sendNotFound(req, res);
});

app.get("/admin.html", (req, res, next) => {
  if (req.user?.isAdmin) return next();
  if (!req.user) {
    return res.redirect(302, "/conta.html?admin=1");
  }
  return sendNotFound(req, res);
});
const REVALIDATE_ALWAYS = /\.(html|css|js)$/i;
const ICONES_RAIZ = new Set(["favicon.ico", "apple-touch-icon.png"]);

const CACHE_ASSET = new Map();
function versaoDoAsset(relativo){
  const absoluto = path.join(SITE_ROOT, relativo);
  let assinatura;
  try {
    const st = fs.statSync(absoluto);
    assinatura = `${st.mtimeMs}:${st.size}`;
  } catch {
    return "";
  }
  const cacheado = CACHE_ASSET.get(relativo);
  if(cacheado && cacheado.assinatura === assinatura) return cacheado.versao;
  const versao = require("crypto")
    .createHash("sha256").update(fs.readFileSync(absoluto)).digest("hex").slice(0, 8);
  CACHE_ASSET.set(relativo, { assinatura, versao });
  return versao;
}

const DOMINIO_DA_MARCA = "https://nomedaloja.com.br";
const SITE_URL = CLIENT_ORIGIN.startsWith("https://") ? CLIENT_ORIGIN.replace(/\/+$/, "") : DOMINIO_DA_MARCA;

const POLITICA_TROCA_ID = `${SITE_URL}/politica.html#arrependimento`;
const politicaTroca = {
  "@type": "MerchantReturnPolicy",
  "@id": POLITICA_TROCA_ID,
  applicableCountry: "BR",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 7,
  returnMethod: "https://schema.org/ReturnByMail",
  returnFees: "https://schema.org/FreeReturn",
};

const REF_ASSET = /\b(href|src)="(\/?(?:css|js|img)\/[^"?#]+\.(?:css|js|jpg|jpeg|png|svg|webp|gif)|\/?favicon\.ico|\/?apple-touch-icon\.png)"/g;
const REF_SRCSET = /\bsrcset="([^"]+)"/g;
const CAMINHO_NO_SRCSET = /(\/?(?:css|js|img)\/[^\s,?#]+\.(?:jpg|jpeg|png|svg|webp|gif))/g;
const CACHE_HTML = new Map();

function assinaturaDosAssets(refs){
  let assinatura = "";
  for(const rel of refs) assinatura += rel + "=" + versaoDoAsset(rel) + ";";
  return assinatura;
}

function htmlVersionado(absoluto){
  const st = fs.statSync(absoluto);
  const assinatura = `${st.mtimeMs}:${st.size}`;
  const cacheado = CACHE_HTML.get(absoluto);

  const valido = cacheado
    && cacheado.assinatura === assinatura
    && cacheado.assets === assinaturaDosAssets(cacheado.refs);

  if(valido) return cacheado.html;

  const refs = [];
  const versionar = (rel) => {
    refs.push(rel);
    const v = versaoDoAsset(rel);
    return v ? `${rel}?v=${v}` : rel;
  };
  const html = fs.readFileSync(absoluto, "utf8")
    .replaceAll(DOMINIO_DA_MARCA, SITE_URL)
    .replace(REF_ASSET, (inteiro, attr, rel) => {
      const versionado = versionar(rel);
      return versionado === rel ? inteiro : `${attr}="${versionado}"`;
    })
    .replace(REF_SRCSET, (inteiro, lista) =>
      `srcset="${lista.replace(CAMINHO_NO_SRCSET, versionar)}"`);

  CACHE_HTML.set(absoluto, {
    assinatura,
    refs,
    assets: assinaturaDosAssets(refs),
    html,
  });
  return html;
}

function escaparHtml(valor){
  return String(valor ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function comVersao(rel){
  const v = versaoDoAsset(rel);
  return v ? `${rel}?v=${v}` : rel;
}

const OG_IMAGEM_PADRAO = `${SITE_URL}/img/og-loja.jpg`;

let CACHE_SITEMAP = null;

function sitemapXml(){
  const versao = db.catalogVersion();
  if(CACHE_SITEMAP && CACHE_SITEMAP.versao === versao) return CACHE_SITEMAP.xml;

  const overridesMap = getProductOverridesMap();
  const linhas = [
    `  <url>\n    <loc>${SITE_URL}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    `  <url>\n    <loc>${SITE_URL}/politica.html</loc>\n    <changefreq>yearly</changefreq>\n    <priority>0.3</priority>\n  </url>`,
  ];
  const categoriasUsadas = new Set();
  for(const id of getAllProductIds()){
    const p = effectiveProduct(id, overridesMap);
    if(p && !p.hidden) p.config.categorias.forEach(slug => categoriasUsadas.add(slug));
  }
  for(const c of getAllCategories()){
    if(!categoriasUsadas.has(c.slug)) continue;
    linhas.push(`  <url>\n    <loc>${SITE_URL}/categoria/${c.slug}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`);
  }
  for(const id of getAllProductIds()){
    const p = effectiveProduct(id, overridesMap);
    if(!p || p.hidden) continue;
    const loc = escaparHtml(SITE_URL + produtoUrl.caminhoDoProduto(id, p.name));
    linhas.push(`  <url>\n    <loc>${loc}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${linhas.join("\n")}\n</urlset>\n`;
  CACHE_SITEMAP = { versao, xml };
  return xml;
}

app.get("/sitemap.xml", (req, res) => {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.send(sitemapXml());
});

function invalidarPaginasDaLoja(){
  CACHE_SITEMAP = null;
}

function enviarPaginaDaLoja(res, montar){
  let documento;
  try {
    documento = lojaSsr.montarDocumento(montar());
  } catch (err) {
    console.error("Erro ao montar a página da loja:", registro.resumoDeErro(err));
    res.status(500).setHeader("Cache-Control", "no-store");
    return res.send("<!DOCTYPE html><meta charset=\"utf-8\"><title>Arte Canecas</title><p style=\"font-family:sans-serif;padding:24px\">A loja está atualizando. Recarregue a página em instantes.</p>");
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  return res.send(documento);
}

function imagemAbsoluta(foto){
  if(!foto) return OG_IMAGEM_PADRAO;
  if(foto.startsWith("http")) return foto;
  if(foto.startsWith("/api/products/photos/")) return `${SITE_URL}${foto}?w=900`;
  return `${SITE_URL}${foto.startsWith("/") ? "" : "/"}${foto}`;
}

function dadosDaLojaLd(){
  return {
    "@type": "Store",
    "@id": `${SITE_URL}/#loja`,
    name: "Arte Canecas",
    description: "Canecas, xícaras, garrafas e lembranças personalizadas em Brasília, com envio para todo o Brasil.",
    url: SITE_URL,
    logo: `${SITE_URL}/img/logo-loja.png`,
    image: `${SITE_URL}/img/og-loja.jpg`,
    telephone: "+5561996927401",
    email: "arte.canecasbsb@gmail.com",
    currenciesAccepted: "BRL",
    paymentAccepted: "Pix, Cartão de crédito, Boleto",
    address: { "@type": "PostalAddress", addressLocality: "Brasília", addressRegion: "DF", addressCountry: "BR" },
    areaServed: { "@type": "Country", name: "Brasil" },
    sameAs: ["https://www.instagram.com/arte.canecasbsb"],
  };
}

function trilhaLd(itens){
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: itens.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.nome, item: `${SITE_URL}${item.caminho}` })),
  };
}

app.get("/", (req, res) => enviarPaginaDaLoja(res, () => {
  const dados = lojaDados.paginaInicio();
  return {
  dados,
  meta: {
    titulo: "Arte Canecas — Canecas e presentes personalizados em Brasília",
    descricao: "Canecas, xícaras, garrafas e lembranças personalizadas com nome, frase ou fotos. Veja a prévia antes de comprar. Pix com desconto e envio para todo o Brasil.",
    canonico: `${SITE_URL}/`,
    imagem: OG_IMAGEM_PADRAO,
    jsonLd: [{
      "@context": "https://schema.org",
      "@graph": [dadosDaLojaLd(), { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: "Arte Canecas", inLanguage: "pt-BR", publisher: { "@id": `${SITE_URL}/#loja` }, potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/busca?q={busca}`, "query-input": "required name=busca" } }],
    }],
  },
  };
}));

app.get("/index.html", (req, res) => res.redirect(301, "/" + req.originalUrl.slice(req.path.length)));

app.get("/categoria/:slug", (req, res) => {
  const slug = String(req.params.slug || "").toLowerCase();
  const dados = /^[a-z0-9-]{1,40}$/.test(slug) ? lojaDados.paginaCategoria(slug, req.query || {}) : null;
  if(!dados) return sendNotFound(req, res);
  const { categoria, filtros, pagina, produtos } = dados.pagina;
  const filtrada = Boolean(filtros.outra || filtros.preco || filtros.ordem !== "destaque");
  const titulo = categoria.grupo === "ocasiao"
    ? `Presentes personalizados para ${categoria.nome} — Arte Canecas`
    : `${categoria.nome} com nome, frase ou foto — Arte Canecas`;
  return enviarPaginaDaLoja(res, () => ({
    dados,
    meta: {
      titulo: pagina > 1 ? `${titulo} · página ${pagina}` : titulo,
      descricao: `${categoria.nome}: ${dados.pagina.total} ${dados.pagina.total === 1 ? "peça personalizada" : "peças personalizadas"} com nome, frase ou fotos, feitas em Brasília pela Arte Canecas. Pix com desconto e envio para todo o Brasil.`,
      canonico: `${SITE_URL}/categoria/${categoria.slug}${pagina > 1 && !filtrada ? `?pagina=${pagina}` : ""}`,
      indexar: !filtrada && dados.pagina.total > 0,
      imagem: imagemAbsoluta(produtos.find(p => p.foto)?.foto),
      jsonLd: [
        trilhaLd([{ nome: "Início", caminho: "/" }, { nome: categoria.nome, caminho: `/categoria/${categoria.slug}` }]),
        { "@context": "https://schema.org", "@type": "ItemList", name: categoria.nome, itemListElement: produtos.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}${p.endereco}`, name: p.nome })) },
      ],
    },
  }));
});

app.get("/busca", (req, res) => {
  const termo = typeof req.query.q === "string" ? req.query.q : "";
  const favoritos = req.query.favoritos !== undefined;
  return enviarPaginaDaLoja(res, () => ({
    dados: lojaDados.paginaBusca(termo, favoritos),
    meta: {
      titulo: favoritos ? "Favoritos — Arte Canecas" : termo.trim() ? `Busca: ${termo.trim().slice(0, 60)} — Arte Canecas` : "Todos os produtos — Arte Canecas",
      descricao: "Canecas, xícaras, garrafas, vidros e lembranças personalizadas da Arte Canecas.",
      canonico: `${SITE_URL}/busca`,
      indexar: !termo.trim() && !favoritos,
      imagem: OG_IMAGEM_PADRAO,
    },
  }));
});

const buscaLimiter = rateLimit({ windowMs: 60 * 1000, max: 120, handler: sendTooManyRequests });
app.get("/api/busca", buscaLimiter, (req, res) => {
  res.setHeader("Cache-Control", "no-cache");
  if(typeof req.query.ids === "string"){
    const ids = req.query.ids.split(",").map(Number).filter(Number.isInteger).slice(0, 100);
    return res.json({ produtos: lojaDados.porIds(ids) });
  }
  const termo = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : "";
  const limite = Math.min(24, Math.max(1, Number(req.query.limite) || 8));
  res.json({ produtos: termo.trim().length >= 2 ? lojaDados.sugestoes(termo, limite) : [] });
});

function imagemDeCompartilhar(id, p){
  if(p.fotos[0]) return imagemAbsoluta(p.fotos[0]);
  const produto = effectiveProduct(id, getProductOverridesMap());
  const cena = produto.config && cenaDoProduto(produto);
  return cena ? `${SITE_URL}/img/link/${id}.jpg?v=${crypto.createHash("sha256").update(JSON.stringify(cena)).digest("hex").slice(0, 8)}` : OG_IMAGEM_PADRAO;
}

app.get("/img/link/:id.jpg", async (req, res, next) => {
  const id = Number(req.params.id);
  const produto = Number.isInteger(id) && productExists(id) ? effectiveProduct(id, getProductOverridesMap()) : null;
  if(!produto || produto.hidden) return res.sendStatus(404);
  try{
    const variacoes = Object.fromEntries(Object.entries(req.query).filter(([, v]) => typeof v === "string"));
    const imagem = await imagemDoLink(produto, variacoes);
    if(!imagem) return res.sendStatus(404);
    res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=2592000");
    res.type("image/jpeg").send(imagem);
  } catch(erro){ next(erro); }
});

function miniaturaParaEmail(id, escolhas){
  const opcoes = new URLSearchParams(escolhas?.variacoes || {}).toString();
  return `${SITE_URL}/img/link/${Number(id)}.jpg${opcoes ? `?${opcoes}` : ""}`;
}

function enviarProduto(req, res, prefixo){
  const id = produtoUrl.idDoApelido(req.params.apelido);
  const produto = id == null ? null : effectiveProduct(id, getProductOverridesMap());
  if(!produto) return sendNotFound(req, res);
  if(produto.hidden) return res.redirect(302, "/busca");
  const canonico = produtoUrl.caminhoDoProduto(id, produto.name);
  if(`${prefixo}${req.params.apelido}` !== canonico){
    return res.redirect(301, canonico + req.originalUrl.slice(req.path.length));
  }
  const dados = lojaDados.paginaProduto(id);
  if(!dados) return sendNotFound(req, res);
  const p = dados.pagina.produto;
  const cats = p.categoriaPrincipal ? [{ nome: p.categoriaPrincipal.nome, caminho: `/categoria/${p.categoriaPrincipal.slug}` }] : [];
  const descricao = p.descricao || `${p.nome}${p.medida ? ` (${p.medida})` : ""} personalizada com nome, frase ou fotos pela Arte Canecas, em Brasília. Veja a prévia da arte antes de comprar.`;
  const ofertas = {
    "@type": "Offer",
    price: p.precoMinimo.toFixed(2),
    priceCurrency: "BRL",
    availability: p.esgotado ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    itemCondition: "https://schema.org/NewCondition",
    url: SITE_URL + canonico,
    seller: { "@type": "Organization", name: "Arte Canecas" },
    hasMerchantReturnPolicy: { "@id": POLITICA_TROCA_ID },
  };
  const produtoLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nome,
    description: descricao,
    url: SITE_URL + canonico,
    image: p.fotos.length ? p.fotos.map(imagemAbsoluta) : undefined,
    brand: { "@type": "Brand", name: "Arte Canecas" },
    ...(p.config.codigo ? { sku: p.config.codigo } : {}),
    category: p.categoriaPrincipal?.nome,
    offers: ofertas,
    ...(dados.pagina.avaliacoes.total > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: dados.pagina.avaliacoes.media.toFixed(1), reviewCount: dados.pagina.avaliacoes.total } } : {}),
  };
  return enviarPaginaDaLoja(res, () => ({
    dados,
    meta: {
      titulo: `${p.nome}${p.medida && /\d/.test(p.medida) && !/\d/.test(p.nome) ? ` ${p.medida}` : ""} — Arte Canecas`,
      descricao,
      canonico: SITE_URL + canonico,
      ogTipo: "product",
      produto: { preco: p.precoMinimo.toFixed(2), esgotado: p.esgotado },
      imagem: imagemDeCompartilhar(id, p),
      jsonLd: [produtoLd, { "@context": "https://schema.org", ...politicaTroca }, trilhaLd([{ nome: "Início", caminho: "/" }, ...cats, { nome: p.nome, caminho: canonico }])],
    },
  }));
}

app.get("/produto/:apelido", (req, res) => enviarProduto(req, res, "/produto/"));
app.get("/laco/:apelido", (req, res) => {
  const id = produtoUrl.idDoApelido(req.params.apelido);
  const produto = id == null ? null : effectiveProduct(id, getProductOverridesMap());
  if(!produto) return sendNotFound(req, res);
  return res.redirect(301, produtoUrl.caminhoDoProduto(id, produto.name) + req.originalUrl.slice(req.path.length));
});

app.use((req, res, next) => {
  if(req.method !== "GET" && req.method !== "HEAD") return next();
  let rota = decodeURIComponent(req.path);
  if(rota === "/") rota = "/index.html";
  if(!rota.endsWith(".html") || rota.includes("..")) return next();
  const arquivo = path.join(SITE_ROOT, rota);
  if(!arquivo.startsWith(SITE_ROOT + path.sep)) return next();
  if(!PUBLIC_TOP_LEVEL.has(rota.split("/")[1])) return next();
  let html;
  try { html = htmlVersionado(arquivo); } catch { return next(); }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  return res.send(html);
});

app.get("/img/prateleira/:arquivo", async (req, res, next) => {
  if(!req.params.arquivo.includes("~")) return next();
  try{
    const imagem = await imagemNaCor(req.params.arquivo);
    if(!imagem) return res.sendStatus(404);
    res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=2592000");
    res.type("image/webp").send(imagem);
  } catch(erro){ next(erro); }
});

app.use(precompress.criarPrecompressor(SITE_ROOT, { revalidarSempre: REVALIDATE_ALWAYS }));

app.use(express.static(SITE_ROOT, {
  extensions: ["html"],
  dotfiles: "ignore",
  maxAge: "365d",
  setHeaders(res, filePath){
    if(ICONES_RAIZ.has(path.basename(filePath))){
      res.setHeader("Cache-Control", "no-cache");
      return;
    }
    const comVersao = Boolean(res.req && res.req.query && res.req.query.v);
    if(!comVersao && filePath.split(path.sep).includes("img")){
      res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=2592000");
      return;
    }
    if(!REVALIDATE_ALWAYS.test(filePath)) return;
    if(comVersao || precompress.COM_HASH.test(filePath.split(path.sep).join("/"))){
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    } else {
      res.setHeader("Cache-Control", "no-cache");
    }
  },
}));

const PRODUCT_PHOTO_MIME_EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const productPhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb){
    cb(null, Boolean(PRODUCT_PHOTO_MIME_EXT[file.mimetype]));
  },
});

function deleteOldLocalPhoto(oldPhotoUrl){
  if(!oldPhotoUrl) return;
  if(PHOTO_ROUTE_PATTERN.test(oldPhotoUrl)){
    db.deleteProductPhoto(oldPhotoUrl.slice(oldPhotoUrl.lastIndexOf("/") + 1));
    return;
  }
  if(!oldPhotoUrl.startsWith("/img/products/")) return;
  const filePath = path.join(SITE_ROOT, oldPhotoUrl);
  fs.unlink(filePath, (err) => {
    if(err && err.code !== "ENOENT"){
      console.error("Não foi possível apagar a foto antiga do produto:", registro.resumoDeErro(err));
    }
  });
}

function hashDaChave(chave){
  return crypto.createHash("sha256").update(String(chave)).digest("hex");
}

function conferirFotosDaPersonalizacao(escolhas, nomeDoProduto, pedidoAtual){
  const daEstampa = escolhas?.personalizacao?.estampaPropria?.foto;
  for(const foto of [...(escolhas?.personalizacao?.fotos || []), ...(daEstampa ? [daEstampa] : [])]){
    const linha = db.lerFotoPersonalizacao(foto.id);
    const confere = linha && linha.chave_hash === hashDaChave(foto.chave)
      && (!linha.pedido || linha.pedido === pedidoAtual);
    if(confere){
      foto.largura = linha.largura;
      foto.altura = linha.altura;
    } else {
      throw { status:409, message:`Uma das fotos de "${nomeDoProduto}" expirou. Envie a foto de novo no produto.` };
    }
  }
}

function exigirAceite(validatedItems){
  for(const { product, escolhas } of validatedItems){
    if(regras.faltaAceite(product.config, escolhas)){
      throw { status: 409, message: `${product.name}: marque que você conferiu o texto, as cores, o enquadramento e a regra de troca.` };
    }
    if(regras.faltaAceitarResolucao(product.config, escolhas)){
      throw { status: 409, message: `${product.name}: uma das fotos tem resolução baixa. Troque a foto ou confirme que quer imprimir assim.` };
    }
  }
}

function comPrevisao(opcoes){
  const producaoEmDias = db.prazoDeProducao();
  return opcoes.map(o => ({ ...o, ...etapas.previsaoDeEntrega(producaoEmDias, o.delivery_days) }));
}

function buildValidatedItems(items, opcoes = {}){
  if(!Array.isArray(items) || items.length === 0){
    throw { status:400, message:"Carrinho vazio ou inválido." };
  }
  if(items.length > 30){
    throw { status:400, message:"Carrinho excede o limite de itens." };
  }
  const overridesMap = getProductOverridesMap();
  return items.map(raw => {
    const id = Number(raw?.id);
    const qty = Number(raw?.qty);
    const product = Number.isInteger(id) ? estampas.comEstampas(effectiveProduct(id, overridesMap)) : null;
    if(!product){
      throw { status:400, message:`Produto inválido: ${raw?.id}` };
    }
    if(product.hidden){
      throw { status:409, message:`"${product.name}" não está mais disponível.` };
    }
    if(product.soldOut){
      throw { status:409, message:`"${product.name}" está esgotado no momento.` };
    }
    const brutas = opcoes.paraFrete ? regras.escolhasPadrao(product) : (raw?.escolhas ?? regras.escolhasPadrao(product));
    const validado = regras.validarEscolhas(product, brutas, qty);
    const { escolhas } = validado;
    const ok = opcoes.paraFrete ? !validado.erros.some(e => e.startsWith("Quantidade")) : validado.ok;
    const erros = opcoes.paraFrete ? validado.erros.filter(e => e.startsWith("Quantidade")) : validado.erros;
    if(!ok){
      throw { status:400, message:`${product.name}: ${erros[0]}` };
    }
    if(opcoes.conferirFotos !== false && !opcoes.paraFrete) conferirFotosDaPersonalizacao(escolhas, product.name, opcoes.pedidoAtual);
    const unitPrice = regras.precoUnitario(product, escolhas, qty);
    const resumo = regras.resumoDasEscolhas(product, escolhas);
    return { id, qty, product, escolhas, unitPrice, resumo };
  });
}

function isOfferedCarrier(companyName, serviceName){
  const company = String(companyName || "").toLowerCase();
  const service = String(serviceName || "").toLowerCase().trim();
  if(company.includes("loggi") && service.includes("express")) return true;
  if(company.includes("correios") && (service === "pac" || service === "sedex")) return true;
  return false;
}

const servicosComDiasExtras = new Set();
function avisarDiasExtrasDoPainel(q, extra){
  if(!extra || servicosComDiasExtras.has(q.id)) return;
  servicosComDiasExtras.add(q.id);
  console.warn(`Prazo de frete: o painel do Melhor Envio está somando ${extra} dia(s) ao prazo de ${q.company?.name || ""} ${q.name}. Se a entrega parece demorada para a cliente, confira os dias adicionais nas configurações de frete da conta do Melhor Envio.`);
}

async function quoteShipping(cepDestino, validatedItems){
  const pkg = buildPackage(validatedItems);

  const quotes = await meFetch("/api/v2/me/shipment/calculate", {
    method: "POST",
    timeoutMs: 8000,
    retries: 1,
    body: {
      from: { postal_code: process.env.ORIGIN_CEP },
      to: { postal_code: cepDestino },
      package: {
        weight: pkg.weight,
        width: pkg.width,
        height: pkg.height,
        length: pkg.length,
      },
      options: {
        insurance_value: pkg.insurance_value,
        receipt: false,
        own_hand: false,
        collect: false,
      },
    },
  });

  if(!Array.isArray(quotes)){
    console.error("Melhor Envio devolveu um formato inesperado na cotação:", quotes);
    return [];
  }

  return quotes
    .filter(q => !q.error && (q.custom_price || q.price))
    .filter(q => isOfferedCarrier(q.company?.name, q.name))
    .map(q => {
      const prazo = prazoDaCotacao(q);
      avisarDiasExtrasDoPainel(q, prazo.extra);
      return {
        service_id: q.id,
        name: `${q.company?.name ? q.company.name + " · " : ""}${q.name}`,
        price: Number(q.custom_price ?? q.price),
        delivery_time: prazo.texto,
        delivery_days: prazo.dias,
      };
    })
    .sort((a, b) => a.price - b.price);
}

const RETIRADA_ATIVA = String(process.env.RETIRADA_ATIVA || "true").toLowerCase() !== "false";
const LOCAL_DE_RETIRADA = process.env.RETIRADA_LOCAL || "Asa Norte, Brasília";
function ehRetirada(orderRow){
  try { return JSON.parse(orderRow.shipping_json || "{}").service_id === OPCAO_RETIRADA.service_id; } catch { return false; }
}

const OPCAO_RETIRADA = {
  service_id: "retirada",
  name: `Retirar na ${LOCAL_DE_RETIRADA.split(",")[0]} (grátis)`,
  price: 0,
  delivery_time: "combinamos o dia pelo WhatsApp quando o pedido ficar pronto",
  delivery_days: null,
  retirada: true,
};

async function opcoesDeEntrega(cep, validatedItems){
  let doMelhorEnvio = [];
  let aviso = null;
  if(!process.env.ORIGIN_CEP || !process.env.MELHOR_ENVIO_TOKEN){
    console.warn("Frete: ORIGIN_CEP ou MELHOR_ENVIO_TOKEN faltando no .env; só a retirada aparece.");
    return { opcoes: comPrevisao([OPCAO_RETIRADA]), aviso: "O envio pelos Correios ainda não está ligado nesta loja. Por enquanto, só a retirada." };
  }
  try {
    doMelhorEnvio = await quoteShipping(cep, validatedItems);
    const subtotalDosItens = validatedItems.reduce((soma, { qty, unitPrice }) => soma + (unitPrice || 0) * qty, 0);
    doMelhorEnvio = freteGratis.aplicarFreteGratis(doMelhorEnvio, subtotalDosItens, db.freteGratisAcima());
  } catch (err) {
    if(!RETIRADA_ATIVA) throw err;
    if(err.status === 422 && err.data?.errors?.postal_code) throw err;
    console.error("Melhor Envio fora do ar ou sem token; oferecendo só a retirada:", registro.resumoDeErro(err));
    aviso = "O cálculo dos Correios não respondeu agora. Tente de novo em instantes ou escolha a retirada.";
  }
  return { opcoes: comPrevisao(RETIRADA_ATIVA ? [...doMelhorEnvio, OPCAO_RETIRADA] : doMelhorEnvio), aviso };
}

app.post("/api/calculate-shipping", freteLimiter, async (req, res) => {
  try {
    const cep = String(req.body?.cep || "").replace(/\D/g, "");
    if(!/^\d{8}$/.test(cep)){
      return res.status(400).json({ error: "CEP inválido." });
    }
    if(!process.env.ORIGIN_CEP && !RETIRADA_ATIVA){
      return res.status(500).json({ error: "Servidor sem CEP de origem configurado (ORIGIN_CEP no .env)." });
    }

    const validatedItems = buildValidatedItems(req.body?.items, { paraFrete: true });
    const { opcoes: options, aviso } = await opcoesDeEntrega(cep, validatedItems);

    if(options.length === 0){
      return res.status(200).json({ options: [], warning: "Nenhuma transportadora disponível para esse CEP." });
    }
    res.json({ options, ...(aviso ? { warning: aviso } : {}) });
  } catch (err) {
    if(!(err instanceof Error) && err.status && err.message){
      console.error("Erro de validação/frete:", registro.resumoDeErro(err));
      return res.status(err.status).json({ error: err.message });
    }
    if(err.status === 422 && err.data?.errors?.postal_code){
      console.error("CEP recusado pelo Melhor Envio:", String(req.body?.cep || "").replace(/\D/g, ""));
      return res.status(400).json({ error: "CEP inválido." });
    }
    console.error("Erro ao calcular frete:", registro.resumoDeErro(err));
    res.status(502).json({ error: "Não foi possível calcular o frete agora. Tente novamente em instantes." });
  }
});

app.post("/api/carrinho/conferir", freteLimiter, (req, res) => {
  const brutos = Array.isArray(req.body?.items) ? req.body.items.slice(0, 30) : [];
  const itens = brutos.map(item => {
    try {
      const [validado] = buildValidatedItems([item]);
      return {
        preco: validado.unitPrice, resumo: validado.resumo,
        faltaAceite: regras.faltaAceite(validado.product.config, validado.escolhas),
        faltaAceitarResolucao: regras.faltaAceitarResolucao(validado.product.config, validado.escolhas),
      };
    } catch (erro) {
      return { erro: erro?.message || "Este item precisa de ajuste." };
    }
  });
  res.setHeader("Cache-Control", "no-store");
  res.json({ itens });
});

app.post("/api/validate-coupon", strictLimiter, (req, res) => {
  try {
    const coupon = findCoupon(req.body?.code);
    if(!coupon){
      return res.status(404).json({ error: "Cupom inválido ou expirado." });
    }
    if(coupon.oncePerCustomer && req.user && db.hasUsedCoupon({ code: coupon.code, userId: req.user.id })){
      return res.status(409).json({ error: COUPON_ALREADY_USED_MESSAGE });
    }
    const recusaAniversario = regraDoCupomDeAniversario(coupon, req.user?.id);
    if(recusaAniversario) return res.status(409).json({ error: recusaAniversario });
    const validatedItems = buildValidatedItems(req.body?.items, { conferirFotos: false });
    const subtotal = validatedItems.reduce((sum, { qty, unitPrice }) => sum + unitPrice * qty, 0);
    const discount = Math.round(subtotal * (coupon.percentOff / 100) * 100) / 100;
    res.json({ code: coupon.code, percentOff: coupon.percentOff, discount });
  } catch (err) {
    if(!(err instanceof Error) && err.status && err.message){
      return res.status(err.status).json({ error: err.message });
    }
    console.error("Erro ao validar cupom:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível validar o cupom agora." });
  }
});

async function buildCheckoutDraft(req){
  const { cep: rawCep, shipping_service_id } = req.body || {};
  const ehRetirada = String(shipping_service_id) === "retirada";
  const enderecoLimpo = enderecoLib.normalizarEndereco(req.body?.address);
  const address = ehRetirada && enderecoLimpo
    ? {
        ...enderecoLimpo,
        rua: "Retirada na loja", numero: "-", complemento: "",
        bairro: "Asa Norte", cidade: "Brasília", uf: "DF",
      }
    : enderecoLimpo;
  const cep = String(rawCep || "").replace(/\D/g, "");
  if(!/^\d{8}$/.test(cep)){
    throw { status: 400, message: "CEP inválido." };
  }
  if(!shipping_service_id){
    throw { status: 400, message: "Escolha uma opção de frete." };
  }
  const paymentMethod = String(req.body?.paymentMethod || "card").toLowerCase();
  if(!PAYMENT_METHODS[paymentMethod]){
    throw { status: 400, message: "Forma de pagamento inválida." };
  }
  if(!auth.isValidAddress(address)){
    throw { status: 400, message: "Endereço de entrega incompleto." };
  }
  const problemaDoEndereco = enderecoLib.problemaNoEndereco(address);
  if(problemaDoEndereco){
    throw { status: 400, message: problemaDoEndereco };
  }

  if(req.body?.saveAddress !== false && !ehRetirada){
    try{
      db.saveAddress(req.user.id, { ...address, cep });
    }catch(err){
      console.error("Falha ao salvar endereço padrão da conta:", registro.resumoDeErro(err));
    }
  }

  const validatedItems = buildValidatedItems(req.body?.items, { pedidoAtual: req.pedidoAtual });
  if(!req.pedidoAtual) exigirAceite(validatedItems);

  const coupon = req.body?.coupon ? findCoupon(req.body.coupon) : null;
  if(req.body?.coupon && !coupon){
    throw { status: 409, message: "Esse cupom não é mais válido. Remova-o e tente novamente." };
  }

  const customerPhone = phoneDigits(address.telefone);
  if(coupon?.oncePerCustomer && !req.pedidoAtual){
    const alreadyUsed = db.hasUsedCoupon({
      code: coupon.code,
      userId: req.user ? req.user.id : null,
      phone: customerPhone,
    });
    if(alreadyUsed){
      throw { status: 409, message: COUPON_ALREADY_USED_MESSAGE };
    }
  }

  const recusaAniversario = regraDoCupomDeAniversario(coupon, req.user?.id);
  if(recusaAniversario) throw { status: 409, message: recusaAniversario };

  const descontos = pricing.calcularDescontos({
    itens: validatedItems.map(({ unitPrice, qty }) => ({ preco: unitPrice, qty })),
    percentualCupom: coupon ? coupon.percentOff : 0,
    pix: paymentMethod === "pix",
    regra: db.regraDeDesconto(),
  });
  const { subtotal, descontoCupom: discount, descontoPix: pixDiscount } = descontos;

  const preferenceItems = validatedItems.map(({ id, qty, product, resumo }, i) => {
    const descricao = textoDoResumo(resumo);
    return {
      id: String(id),
      title: product.name.slice(0, 120),
      ...(descricao ? { description: descricao.slice(0, 250) } : {}),
      quantity: qty,
      unit_price: descontos.unitarios[i],
      currency_id: "BRL",
    };
  });

  const retirando = String(shipping_service_id) === OPCAO_RETIRADA.service_id && RETIRADA_ATIVA;
  const cotadas = retirando ? [OPCAO_RETIRADA] : await quoteShipping(cep, validatedItems).catch(err => {
    console.error("Melhor Envio não respondeu na hora do pagamento:", registro.resumoDeErro(err));
    throw { status: 503, message: `O cálculo do frete não respondeu agora. Tente de novo em instantes${RETIRADA_ATIVA ? ` ou escolha retirar na ${LOCAL_DE_RETIRADA.split(",")[0]}, sem frete` : ""}.` };
  });
  const shippingOptions = comPrevisao(retirando ? cotadas : freteGratis.aplicarFreteGratis(cotadas, subtotal, db.freteGratisAcima()));
  const chosenShipping = shippingOptions.find(o => String(o.service_id) === String(shipping_service_id));
  if(!chosenShipping){
    throw { status: 409, message: "Essa opção de frete expirou ou não está mais disponível. Recalcule o frete e tente de novo." };
  }
  if(chosenShipping.price > 0){
    preferenceItems.push({
      id: "frete",
      title: `Frete — ${chosenShipping.name}`,
      quantity: 1,
      unit_price: chosenShipping.price,
      currency_id: "BRL",
    });
  }

  const total = pricing.round2(subtotal - discount - pixDiscount + chosenShipping.price);
  const mostrado = Number(req.body?.total);
  if(mostrado > 0 && Math.abs(mostrado - total) >= 0.01){
    throw { status: 409, message: `O valor deste pedido mudou de ${pricing.formatMoney(mostrado)} para ${pricing.formatMoney(total)}. Nada foi cobrado. Atualize a página, confira e continue.` };
  }

  return {
    cep, address, paymentMethod, validatedItems, preferenceItems,
    coupon: descontos.ficouDeFora === "cupom" ? null : coupon, regraDesconto: descontos.regra,
    customerPhone, chosenShipping, subtotal, discount, pixDiscount,
    total,
  };
}

function reservarCupomDoRascunho(draft, user, orderRef){
  if(!draft.coupon?.oncePerCustomer) return;
  const ok = db.reservarCupom({ code: draft.coupon.code, userId: user?.id ?? null, phone: draft.customerPhone, pedido: orderRef });
  if(!ok) throw { status: 409, message: COUPON_ALREADY_USED_MESSAGE };
}

function retratoDoItem({ id, qty, product, unitPrice, escolhas, resumo }, aceite){
  const { config } = product;
  return {
    id, qty, price: unitPrice, nome: product.name, sku: config.codigo || String(id), escolhas, resumo, config,
    aceite, qualidade: regras.qualidadeDasFotos(config, escolhas), cuidados: regras.cuidadosDaPeca(product.name, config, escolhas).texto,
  };
}

function orderRowFrom(draft, orderRef, user, itensAnteriores = null){
  const aceitoEm = new Date().toISOString();
  return {
    externalReference: orderRef,
    userId: user?.id ?? null,
    customerEmail: user?.email ?? null,
    status: "pendente",
    items: draft.validatedItems.map((item, i) => retratoDoItem(item, itensAnteriores
      ? itensAnteriores[i]?.aceite || null
      : item.escolhas.personalizacao.aceite ? { accepted_terms_at: aceitoEm, terms_version: item.escolhas.personalizacao.aceite } : null)),
    address: { ...draft.address, cep: draft.cep },
    shipping: draft.chosenShipping,
    couponCode: draft.coupon ? draft.coupon.code : null,
    customerPhone: draft.customerPhone,
    subtotal: draft.subtotal,
    discount: draft.discount,
    pixDiscount: draft.pixDiscount,
    regraDesconto: draft.regraDesconto,
    paymentMethod: draft.paymentMethod,
    shippingPrice: draft.chosenShipping.price,
    total: draft.total,
  };
}

function vincularFotosDoRascunho(draft, orderRef){
  const ids = draft.validatedItems.flatMap(({ escolhas }) => fotosDaPersonalizacao(escolhas));
  if(ids.length) db.vincularFotosAoPedido(ids, orderRef);
}

app.post("/api/create-preference", strictLimiter, auth.requireAuth, async (req, res) => {
  let cupomReservadoPara = null;
  try {
    const draft = await buildCheckoutDraft(req);
    const { address, paymentMethod, preferenceItems } = draft;

    const orderRef = randomUUID();
    reservarCupomDoRascunho(draft, req.user, orderRef);
    cupomReservadoPara = orderRef;

    const payer = {
      name: address.nome,
      ...(req.user?.email ? { email: req.user.email } : {}),
    };

    const preference = new Preference(mpClient);
    const result = await preference.create({
      body: {
        items: preferenceItems,
        payer,
        payment_methods: {
          excluded_payment_types: PAYMENT_METHODS[paymentMethod].excludedPaymentTypes.map(id => ({ id })),
          installments: paymentMethod === "pix" ? 1 : pricing.PAYMENT_RULES.maxInstallments,
        },
        external_reference: orderRef,
        back_urls: {
          success: `${CLIENT_ORIGIN}/pagamento-sucesso.html`,
          failure: `${CLIENT_ORIGIN}/pagamento-erro.html`,
          pending: `${CLIENT_ORIGIN}/pagamento-pendente.html`,
        },
        auto_return: "approved",
        notification_url: `${process.env.SERVER_PUBLIC_URL || "https://SEU-DOMINIO-DO-SERVIDOR.com"}/api/webhook`,
        statement_descriptor: "ARTECANECAS",
      },
    });

    db.createOrder(orderRowFrom(draft, orderRef, req.user));
    cupomReservadoPara = null;
    vincularFotosDoRascunho(draft, orderRef);

    res.json({ id: result.id, init_point: result.init_point });
  } catch (err) {
    if(cupomReservadoPara) db.liberarCupomDoPedido(cupomReservadoPara);
    if(!(err instanceof Error) && err.status && err.message){
      return res.status(err.status).json({ error: err.message });
    }
    console.error("Erro ao criar preferência:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível iniciar o pagamento. Tente novamente em instantes." });
  }
});

const VALIDADE_PIX_MIN = 60;
function validadeDoPix(agora = Date.now()){
  const brasilia = new Date(agora + VALIDADE_PIX_MIN * 60 * 1000 - 3 * 60 * 60 * 1000);
  return brasilia.toISOString().replace("Z", "-03:00");
}

app.post("/api/create-pix-payment", strictLimiter, auth.requireAuth, async (req, res) => {
  let cupomReservadoPara = null;
  try {
    const draft = await buildCheckoutDraft(req);
    if(draft.paymentMethod !== "pix"){
      return res.status(400).json({ error: "Esta rota é só para pagamento via Pix." });
    }

    const orderRef = randomUUID();
    reservarCupomDoRascunho(draft, req.user, orderRef);
    cupomReservadoPara = orderRef;
    const payment = new Payment(mpClient);
    const result = await payment.create({
      body: {
        transaction_amount: draft.total,
        description: `Pedido ${orderRef.slice(0, 8)} — Arte Canecas`,
        payment_method_id: "pix",
        date_of_expiration: validadeDoPix(),
        external_reference: orderRef,
        notification_url: `${process.env.SERVER_PUBLIC_URL || "https://SEU-DOMINIO-DO-SERVIDOR.com"}/api/webhook`,
        payer: {
          email: req.user.email,
          first_name: draft.address.nome,
        },
      },
      requestOptions: { idempotencyKey: orderRef },
    });

    const tx = result.point_of_interaction?.transaction_data;
    if(!tx?.qr_code){
      console.error("Pix criado sem QR Code:", result.id, result.status);
      return res.status(502).json({ error: "Não foi possível gerar o código Pix agora. Tente novamente em instantes." });
    }

    db.createOrder(orderRowFrom(draft, orderRef, req.user));
    cupomReservadoPara = null;
    vincularFotosDoRascunho(draft, orderRef);
    db.updateOrderStatus(orderRef, "pendente", String(result.id));

    res.json({
      reference: orderRef,
      total: draft.total,
      qrCode: tx.qr_code,
      qrCodeBase64: tx.qr_code_base64,
      expiresAt: result.date_of_expiration || null,
    });
  } catch (err) {
    if(cupomReservadoPara) db.liberarCupomDoPedido(cupomReservadoPara);
    if(!(err instanceof Error) && err.status && err.message){
      return res.status(err.status).json({ error: err.message });
    }
    console.error("Erro ao criar pagamento Pix:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível gerar o Pix agora. Tente novamente em instantes." });
  }
});

const retomando = new Set();

app.post("/api/orders/:reference/resume-payment", strictLimiter, auth.requireAuth, async (req, res) => {
  const { reference } = req.params;
  if(retomando.has(reference)){
    return res.status(409).json({ error: "O pagamento deste pedido já está sendo preparado. Espere alguns segundos e atualize a página." });
  }
  retomando.add(reference);
  try {
    const order = db.getOrderByExternalReference(req.params.reference);
    if(!order || order.user_id !== req.user.id){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    if(order.status !== "pendente"){
      return res.status(409).json({ error: "Este pedido não está mais pendente." });
    }

    const items = JSON.parse(order.items_json);
    const address = JSON.parse(order.address_json);
    const shipping = JSON.parse(order.shipping_json);

    const draft = await buildCheckoutDraft({
      user: req.user,
      pedidoAtual: order.external_reference,
      body: {
        items: items.map(({ id, qty, escolhas }) => ({ id, qty, escolhas })),
        cep: address.cep,
        address,
        shipping_service_id: shipping.service_id,
        coupon: order.coupon_code,
        paymentMethod: order.payment_method,
        saveAddress: false,
      },
    });
    const orderRef = order.external_reference;
    reservarCupomDoRascunho(draft, req.user, orderRef);

    if(draft.paymentMethod === "pix"){
      if(order.payment_id && mercadoPagoApi.idValido(order.payment_id)){
        await mercadoPagoApi.cancelarPagamento(order.payment_id).catch(err => {
          console.warn(`Não deu para cancelar o Pix anterior do pedido ${orderRef.slice(0, 8)}:`, registro.resumoDeErro(err));
        });
      }
      const payment = new Payment(mpClient);
      const result = await payment.create({
        body: {
          transaction_amount: draft.total,
          description: `Pedido ${orderRef.slice(0, 8)} — Arte Canecas`,
          payment_method_id: "pix",
          date_of_expiration: validadeDoPix(),
          external_reference: orderRef,
          notification_url: `${process.env.SERVER_PUBLIC_URL || "https://SEU-DOMINIO-DO-SERVIDOR.com"}/api/webhook`,
          payer: {
            email: req.user.email,
            first_name: draft.address.nome,
          },
        },
        requestOptions: { idempotencyKey: `${orderRef}-resume-${randomUUID()}` },
      });

      const tx = result.point_of_interaction?.transaction_data;
      if(!tx?.qr_code){
        console.error("Pix (retomada) criado sem QR Code:", result.id, result.status);
        return res.status(502).json({ error: "Não foi possível gerar o código Pix agora. Tente novamente em instantes." });
      }

      const pedidoAgora = db.getOrderByExternalReference(orderRef);
      if(db.pedidoJaFoiPago(pedidoAgora)){
        await mercadoPagoApi.cancelarPagamento(result.id).catch(() => {});
        return res.status(409).json({ error: "Este pedido acabou de receber um pagamento. Atualize a página." });
      }
      db.updateOrderDraft(orderRef, orderRowFrom(draft, orderRef, req.user, items));
      if(!db.trocarStatusDoPedido(orderRef, { de: pedidoAgora.status, para: "pendente", paymentId: String(result.id) })){
        await mercadoPagoApi.cancelarPagamento(result.id).catch(() => {});
        return res.status(409).json({ error: "O pedido mudou enquanto o Pix era gerado. Atualize a página e tente de novo." });
      }

      return res.json({
        reference: orderRef,
        total: draft.total,
        qrCode: tx.qr_code,
        qrCodeBase64: tx.qr_code_base64,
        expiresAt: result.date_of_expiration || null,
      });
    }

    const { preferenceItems } = draft;
    const payer = {
      name: draft.address.nome,
      ...(req.user?.email ? { email: req.user.email } : {}),
    };
    const preference = new Preference(mpClient);
    const result = await preference.create({
      body: {
        items: preferenceItems,
        payer,
        payment_methods: {
          excluded_payment_types: PAYMENT_METHODS[draft.paymentMethod].excludedPaymentTypes.map(id => ({ id })),
          installments: pricing.PAYMENT_RULES.maxInstallments,
        },
        external_reference: orderRef,
        back_urls: {
          success: `${CLIENT_ORIGIN}/pagamento-sucesso.html`,
          failure: `${CLIENT_ORIGIN}/pagamento-erro.html`,
          pending: `${CLIENT_ORIGIN}/pagamento-pendente.html`,
        },
        auto_return: "approved",
        notification_url: `${process.env.SERVER_PUBLIC_URL || "https://SEU-DOMINIO-DO-SERVIDOR.com"}/api/webhook`,
        statement_descriptor: "ARTECANECAS",
      },
    });

    if(db.pedidoJaFoiPago(db.getOrderByExternalReference(orderRef))){
      return res.status(409).json({ error: "Este pedido acabou de receber um pagamento. Atualize a página." });
    }
    db.updateOrderDraft(orderRef, orderRowFrom(draft, orderRef, req.user, items));

    res.json({ id: result.id, init_point: result.init_point });
  } catch (err) {
    if(!(err instanceof Error) && err.status && err.message){
      return res.status(err.status).json({ error: err.message });
    }
    console.error("Erro ao retomar pagamento:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível retomar o pagamento agora. Tente novamente em instantes." });
  } finally {
    retomando.delete(reference);
  }
});

app.get("/api/orders/:reference/status", statusPollLimiter, auth.requireAuth, (req, res) => {
  const order = db.getOrderByExternalReference(req.params.reference);
  if(!order || order.user_id !== req.user.id){
    return res.status(404).json({ error: "Pedido não encontrado." });
  }
  res.json({ status: order.status });
});

app.post("/api/orders/:reference/recebi", auth.requireAuth, (req, res) => {
  try {
    const order = db.getOrderByExternalReference(req.params.reference);
    if(!order || order.user_id !== req.user.id){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    if(order.fulfillment_status === "entregue"){
      return res.json({ ok: true, jaEstava: true });
    }
    if(order.fulfillment_status !== "postado"){
      return res.status(409).json({ error: "Este pedido ainda não foi postado." });
    }
    db.markOrderDelivered(order.external_reference);
    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao confirmar recebimento:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível confirmar agora." });
  }
});

app.get("/api/orders/:reference", statusPollLimiter, auth.requireAuth, async (req, res) => {
  try {
    const order = db.getOrderByExternalReference(req.params.reference);
    if(!order || order.user_id !== req.user.id){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    const overridesMap = getProductOverridesMap();
    const items = JSON.parse(order.items_json).map(item => {
      const { id, qty, name, unitPrice, resumo, fotos, config } = itemParaExibir(item, overridesMap);
      return { id, qty, name, unitPrice, resumo, fotos, temCena: Boolean(config), cuidados: item.cuidados || "" };
    });
    const shipping = JSON.parse(order.shipping_json);
    const trackingCode = order.tracking_code || "";
    const { live, shipmentId, descoberto } = await rastreioDoPedido({
      trackingCode,
      shipmentId: order.melhor_envio_shipment_id,
    });
    if(descoberto && shipmentId) db.setMelhorEnvioShipmentId(order.external_reference, shipmentId);
    const entregou = fecharEntregaPeloRastreio(order, live);
    res.json({
      reference: order.external_reference,
      status: order.status,
      fulfillmentStatus: entregou ? "entregue" : (order.fulfillment_status || null),
      etapa: entregou ? "entregue" : etapas.etapaDoPedido(order),
      pagoEm: order.pago_em || null,
      shippedAt: order.shipped_at || null,
      deliveredAt: entregou ? rastreio.dataDoEvento(entregou) || Date.now() : (order.delivered_at || null),
      items,
      shipping: {
        name: shipping.name, deliveryTime: shipping.delivery_time, retirada: shipping.service_id === "retirada",
        ...previsaoDoPedido(order, shipping),
      },
      couponCode: order.coupon_code,
      subtotal: order.subtotal,
      discount: order.discount,
      pixDiscount: order.pix_discount || 0,
      paymentMethod: order.payment_method || "card",
      shippingPrice: order.shipping_price,
      total: order.total,
      createdAt: order.created_at,
      trackingCode,
      carrierUrl: rastreio.linkDaTransportadora(trackingCode),
      tracking: live,
      avaliarUrl: ["postado", "entregue"].includes(entregou ? "entregue" : order.fulfillment_status)
        ? linkDeAvaliacao(order.external_reference) : null,
      avaliado: resumoDaAvaliacao(order).completa,
    });
  } catch (err) {
    console.error("Erro ao carregar detalhe do pedido:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível carregar o pedido agora." });
  }
});

function previsaoDoPedido(order, shipping){
  if(!shipping.prazo_producao_dias_uteis) return {};
  const daCompra = order.pago_em || order.created_at;
  const { prazo_producao_dias_uteis: producao, prazo_frete_dias_uteis: frete } = shipping;
  const previsao = etapas.previsaoDeEntrega(producao, frete, daCompra);
  return {
    ...previsao,
    pronto_ate: etapas.previsaoDeEntrega(producao, null, daCompra).data_estimada,
    chega_ate: !frete ? null : order.shipped_at ? etapas.somarDiasUteis(order.shipped_at, frete) : previsao.data_estimada,
  };
}

const MAX_COMENTARIO_AVALIACAO = 1000;

function pedidoDoToken(req){
  const reference = String(req.params.reference || "");
  const token = String(req.headers["x-avaliar-token"] || "");
  if(!reference || !token) return null;
  const order = db.getOrderByExternalReference(reference);
  if(!order || order.status !== "pago") return null;
  return db.tokenDeAvaliacaoConfere(reference, token) ? order : null;
}

function produtosDoPedido(order){
  const overridesMap = getProductOverridesMap();
  const vistos = new Set();
  const lista = [];
  for(const [indice, item] of JSON.parse(order.items_json).entries()){
    if(vistos.has(item.id)) continue;
    vistos.add(item.id);
    const produto = effectiveProduct(item.id, overridesMap);
    lista.push({ id: item.id, item: indice, temCena: Boolean(item.config || produto?.config), name: produto?.name || `Produto #${item.id}`, photoUrl: produto?.photoUrl || null });
  }
  return lista;
}

function resumoDaAvaliacao(order){
  const produtos = produtosDoPedido(order).length;
  const feitas = db.avaliacoesDoPedido(order.external_reference);
  return {
    produtos,
    feitas: feitas.length,
    pendentes: feitas.filter(r => r.status === "pendente").length,
    completa: produtos > 0 && feitas.length >= produtos,
  };
}

function linkDeAvaliacao(reference){
  const token = db.garantirTokenDeAvaliacao(reference);
  return token ? `avaliar.html?pedido=${encodeURIComponent(reference)}#t=${token}` : null;
}

app.get("/api/avaliar/:reference", strictLimiter, (req, res) => {
  const order = pedidoDoToken(req);
  if(!order) return res.status(404).json({ error: "Link inválido ou expirado." });
  res.json({
    reference: order.external_reference,
    fulfillmentStatus: order.fulfillment_status || null,
    produtos: produtosDoPedido(order),
    avaliacoes: db.avaliacoesDoPedido(order.external_reference).map(r => ({
      productId: r.product_id, rating: r.rating, comment: r.comment, status: r.status, temFoto: !!r.photo_id,
    })),
  });
});

app.post("/api/avaliar/:reference/recebi", strictLimiter, (req, res) => {
  const order = pedidoDoToken(req);
  if(!order) return res.status(404).json({ error: "Link inválido ou expirado." });
  if(order.fulfillment_status === "entregue") return res.json({ ok: true, jaEstava: true });
  if(order.fulfillment_status !== "postado"){
    return res.status(409).json({ error: "Este pedido ainda não foi postado." });
  }
  db.markOrderDelivered(order.external_reference);
  res.json({ ok: true });
});

app.get("/api/avaliar/:reference/foto/:productId", strictLimiter, (req, res) => {
  const order = pedidoDoToken(req);
  if(!order) return res.status(404).end();
  const productId = Number(req.params.productId);
  const avaliacao = db.avaliacoesDoPedido(order.external_reference).find(r => r.product_id === productId);
  const foto = avaliacao?.photo_id ? db.getReviewPhoto(avaliacao.photo_id) : null;
  if(!foto) return res.status(404).end();
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", foto.mime_type);
  res.end(Buffer.from(foto.data));
});

const reviewPhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 10, fields: 20, fieldSize: 20000 },
  fileFilter(req, file, cb){ cb(null, Boolean(PRODUCT_PHOTO_MIME_EXT[file.mimetype])); },
});

async function processarFotoDeAvaliacao(buffer){
  return filaDeImagens.comVaga(() => sharp(buffer, filaDeImagens.OPCOES_DE_ENTRADA)
    .rotate()
    .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer());
}

app.post("/api/avaliar/:reference", avaliacaoLimiter, (req, res) => {
  const order = pedidoDoToken(req);
  if(!order) return res.status(404).json({ error: "Link inválido ou expirado." });
  if(order.fulfillment_status !== "entregue"){
    return res.status(409).json({ error: "Confirme que recebeu o pedido antes de avaliar." });
  }

  reviewPhotoUpload.any()(req, res, async (err) => {
    if(err instanceof multer.MulterError){
      const msg = err.code === "LIMIT_FILE_SIZE" ? "Uma das fotos passou de 4MB." : "Não foi possível receber as fotos.";
      return res.status(413).json({ error: msg });
    }
    if(err){
      console.error("Erro no upload da avaliação:", registro.resumoDeErro(err));
      return res.status(500).json({ error: "Não foi possível enviar agora." });
    }

    let enviadas;
    try { enviadas = JSON.parse(req.body?.avaliacoes || "[]"); } catch { enviadas = null; }
    if(!Array.isArray(enviadas) || enviadas.length === 0){
      return res.status(400).json({ error: "Escolha as estrelas de pelo menos um produto." });
    }

    const doPedido = new Set(produtosDoPedido(order).map(p => p.id));
    const fotos = new Map((req.files || []).map(f => [f.fieldname, f]));
    let endereco = {};
    try { endereco = JSON.parse(order.address_json) || {}; } catch {}
    const firstName = String(endereco.nome || "").trim().split(" ")[0].slice(0, 40) || null;
    const city = endereco.cidade ? `${String(endereco.cidade).trim().slice(0, 60)}${endereco.uf ? "/" + String(endereco.uf).trim().slice(0, 2).toUpperCase() : ""}` : null;

    const validas = [];
    for(const item of enviadas.slice(0, 20)){
      const productId = Number(item?.productId);
      const rating = Number(item?.rating);
      if(!doPedido.has(productId) || !Number.isInteger(rating) || rating < 1 || rating > 5) continue;
      const arquivo = fotos.get(`foto-${productId}`) || null;
      if(arquivo && item?.autorizaFoto !== true){
        return res.status(400).json({ error: "Para enviar foto, marque a autorização de uso da imagem." });
      }
      validas.push({
        productId, rating, arquivo, removerFoto: item?.removerFoto === true,
        comment: String(item?.comment || "").trim().slice(0, MAX_COMENTARIO_AVALIACAO),
      });
    }
    if(validas.length === 0){
      return res.status(400).json({ error: "Escolha as estrelas de pelo menos um produto." });
    }

    const existentes = new Map(db.avaliacoesDoPedido(order.external_reference).map(r => [r.product_id, r]));
    let salvas = 0;
    try{
      for(const v of validas){
        const anterior = existentes.get(v.productId);
        let photoId = null;
        let consentimento = null;
        if(v.arquivo){
          photoId = randomUUID();
          consentimento = Date.now();
          db.insertReviewPhoto(photoId, "image/jpeg", await processarFotoDeAvaliacao(v.arquivo.buffer));
        } else if(!v.removerFoto && anterior?.photo_id){
          photoId = anterior.photo_id;
          consentimento = anterior.photo_consent_at;
        }
        const gravou = db.salvarAvaliacao({
          orderReference: order.external_reference, productId: v.productId, rating: v.rating,
          comment: v.comment, photoId, photoConsentAt: consentimento, firstName, city,
        });
        if(gravou){
          salvas++;
          if(anterior?.photo_id && anterior.photo_id !== photoId) db.apagarFotoOrfaDeAvaliacao(anterior.photo_id);
        }
        else if(v.arquivo) db.apagarFotoOrfaDeAvaliacao(photoId);
      }
    }catch(procErr){
      console.error("Erro ao gravar avaliação:", registro.resumoDeErro(procErr));
      return res.status(500).json({ error: "Não foi possível processar a foto enviada." });
    }

    if(salvas === 0){
      return res.status(409).json({ error: "Essas avaliações já foram enviadas e estão com a loja." });
    }
    res.json({ ok: true, salvas });
  });
});

const ROTA_FOTO_AVALIACAO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const LARGURAS_FOTO_AVALIACAO = new Set([160, 640]);

app.get("/api/avaliacoes/fotos/:id", async (req, res) => {
  if(!ROTA_FOTO_AVALIACAO.test(req.params.id)) return res.status(404).end();
  const foto = db.getReviewPhotoPublicada(req.params.id);
  if(!foto) return res.status(404).end();
  res.setHeader("Cache-Control", "public, max-age=3600");

  const pedida = Number(req.query.w);
  const largura = LARGURAS_FOTO_AVALIACAO.has(pedida) ? pedida : null;
  if(!largura){
    res.setHeader("Content-Type", foto.mime_type);
    return res.end(Buffer.from(foto.data));
  }

  const formato = /\bimage\/webp\b/.test(req.headers.accept || "") ? "webp" : "jpeg";
  res.vary("Accept");
  const emCache = db.getReviewPhotoVariant(req.params.id, largura, formato);
  if(emCache){
    res.setHeader("Content-Type", emCache.mime_type);
    return res.end(Buffer.from(emCache.data));
  }
  try{
    const mime = formato === "webp" ? "image/webp" : "image/jpeg";
    let pipeline = sharp(Buffer.from(foto.data)).resize({ width: largura, withoutEnlargement: true });
    pipeline = formato === "webp" ? pipeline.webp({ quality: 74 }) : pipeline.jpeg({ quality: 80, mozjpeg: true });
    const reduzida = await pipeline.toBuffer();
    db.saveReviewPhotoVariant(req.params.id, largura, formato, mime, reduzida);
    res.setHeader("Content-Type", mime);
    res.end(reduzida);
  }catch(err){
    console.error("Não foi possível reduzir a foto da avaliação:", registro.resumoDeErro(err));
    res.setHeader("Content-Type", foto.mime_type);
    res.end(Buffer.from(foto.data));
  }
});
app.get("/api/depoimentos/fotos/:id", async (req, res) => {
  if(!ROTA_FOTO_AVALIACAO.test(req.params.id)) return res.status(404).end();
  const foto = db.getFotoDeDepoimentoPublicado(req.params.id);
  if(!foto) return res.status(404).end();
  res.setHeader("Cache-Control", "public, max-age=3600");

  const pedida = Number(req.query.w);
  const largura = LARGURAS_FOTO_AVALIACAO.has(pedida) ? pedida : null;
  if(!largura){
    res.setHeader("Content-Type", foto.mime_type);
    return res.end(Buffer.from(foto.data));
  }

  const formato = /\bimage\/webp\b/.test(req.headers.accept || "") ? "webp" : "jpeg";
  res.vary("Accept");
  const emCache = db.getReviewPhotoVariant(req.params.id, largura, formato);
  if(emCache){
    res.setHeader("Content-Type", emCache.mime_type);
    return res.end(Buffer.from(emCache.data));
  }
  try{
    const mime = formato === "webp" ? "image/webp" : "image/jpeg";
    let pipeline = sharp(Buffer.from(foto.data)).resize({ width: largura, withoutEnlargement: true });
    pipeline = formato === "webp" ? pipeline.webp({ quality: 74 }) : pipeline.jpeg({ quality: 80, mozjpeg: true });
    const reduzida = await pipeline.toBuffer();
    db.saveReviewPhotoVariant(req.params.id, largura, formato, mime, reduzida);
    res.setHeader("Content-Type", mime);
    res.end(reduzida);
  }catch(err){
    console.error("Não foi possível reduzir a foto do depoimento:", registro.resumoDeErro(err));
    res.setHeader("Content-Type", foto.mime_type);
    res.end(Buffer.from(foto.data));
  }
});


function itensDaEtiqueta(order){
  const overridesMap = getProductOverridesMap();
  return order.items
    .map(({ id, qty, price }) => ({ qty, product: effectiveProduct(id, overridesMap), unitPrice: price }))
    .filter(({ product }) => product);
}

function tirarDoCarrinho(id){
  return meFetch(`/api/v2/me/cart/${encodeURIComponent(id)}`, { method: "DELETE", timeoutMs: 15000 });
}

async function purchaseShippingLabel(order, externalReference, { precoMostrado = null } = {}){
  if(order.shipping?.service_id === OPCAO_RETIRADA.service_id){
    throw { status: 409, message: "Este pedido é para retirada na loja: não precisa de etiqueta." };
  }
  const seller = {
    name: process.env.SELLER_NAME,
    phone: process.env.SELLER_PHONE,
    email: process.env.SELLER_EMAIL,
    document: process.env.SELLER_DOCUMENT,
    address: process.env.SELLER_ADDRESS,
    complement: process.env.SELLER_COMPLEMENT || "",
    number: process.env.SELLER_NUMBER,
    district: process.env.SELLER_DISTRICT,
    city: process.env.SELLER_CITY,
    state_abbr: process.env.SELLER_STATE,
    postal_code: process.env.ORIGIN_CEP,
    country_id: "BR",
  };

  const labelItems = itensDaEtiqueta(order);
  if(labelItems.length === 0){
    throw new Error("Nenhum item válido no pedido para gerar a etiqueta.");
  }
  const items = labelItems.map(({ qty, product, unitPrice }) => ({
    name: product.name, quantity: qty, unitary_value: unitPrice ?? product.price,
  }));
  const pkg = buildPackage(labelItems);

  const cartItem = await meFetch("/api/v2/me/cart", {
    method: "POST",
    timeoutMs: 30000,
    body: {
      service: order.shipping.service_id,
      from: seller,
      to: {
        name: order.address.nome,
        phone: order.address.telefone,
        address: order.address.rua,
        complement: order.address.complemento || "",
        number: order.address.numero,
  district: order.address.bairro,
        city: order.address.cidade,
        state_abbr: order.address.uf,
        postal_code: order.address.cep,
        country_id: "BR",
      },
      products: items,
      volumes: [{ height: pkg.height, width: pkg.width, length: pkg.length, weight: pkg.weight }],
      options: {
        insurance_value: pkg.insurance_value,
        receipt: false,
        own_hand: false,
        non_commercial: false,
      },
    },
  });

  const largarCarrinho = () => tirarDoCarrinho(cartItem.id).catch(err => console.error("A etiqueta não paga ficou no carrinho do Melhor Envio:", registro.resumoDeErro(err)));

  const precoNovo = Number(cartItem.price);
  if(precoMostrado !== null && precoNovo > precoMostrado + 0.009){
    await largarCarrinho();
    throw Object.assign(new Error("O preço da etiqueta mudou."), { precoNovo });
  }

  try {
    await meFetch("/api/v2/me/shipment/checkout", { method: "POST", timeoutMs: 30000, body: { orders: [cartItem.id] } });
  } catch(err) {
    if(err.status >= 400 && err.status < 500){
      await largarCarrinho();
    } else if(externalReference){
      db.setMelhorEnvioShipmentId(externalReference, String(cartItem.id));
      err.compraIncerta = true;
    }
    throw err;
  }

  if(externalReference) db.setMelhorEnvioShipmentId(externalReference, String(cartItem.id));

  await gerarEtiquetaComprada(cartItem.id).catch(err => console.error("Etiqueta paga, mas ainda não gerada (o painel gera ao imprimir):", registro.resumoDeErro(err)));
  return { tracking: await rastreioDoEnvio(cartItem.id) };
}

function gerarEtiquetaComprada(id){
  return meFetch("/api/v2/me/shipment/generate", { method: "POST", timeoutMs: 30000, body: { orders: [id] } });
}


async function avisarLojista({ kind, orderReference, conteudo }){
  const destino = process.env.OWNER_EMAIL;
  if(!destino) return null;
  const id = db.enqueueEmail({
    kind,
    toEmail: destino,
    orderReference: orderReference || null,
    subject: conteudo.subject,
    textBody: conteudo.text,
    htmlBody: conteudo.html,
  });
  await entregarEmailDaFila(id);
  return id;
}

eventos.configurar({
  entregar: (id) => entregarEmailDaFila(id),
  avisarWhatsapp: (texto) => whatsapp.avisarDonaDaLoja(texto),
});

async function entregarEmailDaFila(id){
  if(!id) return;
  const linha = db.getOutboxEmail(id);
  if(!linha || linha.sent_at) return;
  try{
    await emailPhotos.enviarComMiniaturas({
      to: linha.to_email,
      subject: linha.subject,
      text: linha.text_body,
      html: linha.html_body,
    });
    db.markEmailSent(id);
    console.log(`E-mail "${linha.kind}" entregue a ${registro.mascararEmail(linha.to_email)} (pedido ${String(linha.order_reference || "-").slice(0, 8)}).`);
  }catch(err){
    db.markEmailFailed(id, err.message || err);
    console.error(`Falha ao entregar e-mail "${linha.kind}" — segue na fila para nova tentativa:`, registro.resumoDeErro(err));
  }
}

function fecharEntregaPeloRastreio(order, live){
  if(!order || order.fulfillment_status !== "postado") return null;
  const evento = rastreio.eventoDeEntrega(live);
  if(!evento) return null;
  db.markOrderDelivered(order.external_reference, rastreio.dataDoEvento(evento));
  return evento;
}

function estadoDoAvisoDePostagem(reference){
  const linha = db.getOutboxEntry("pedido_postado", reference);
  if(!linha) return null;
  return {
    enviadoEm: linha.sent_at || null,
    tentativas: linha.attempts || 0,
    ultimoErro: linha.last_error || null,
  };
}

function salvarRastreioEAvisar(reference, trackingCode){
  if(!reference || !trackingCode) return null;

  const anterior = db.getOrderByExternalReference(reference);
  const corrigiuOCodigo = !!anterior?.tracking_code && anterior.tracking_code !== trackingCode;
  db.updateOrderTracking(reference, trackingCode);

  if(corrigiuOCodigo) db.deleteOutboxEntry("pedido_postado", reference);

  const pedido = db.getOrderByExternalReference(reference);
  if(!pedido || !pedido.customer_email) return null;

  let endereco = null;
  try { endereco = JSON.parse(pedido.address_json); } catch { endereco = null; }

  const conteudo = email.formatTrackingEmail({
    externalReference: reference,
    trackingCode,
    address: endereco,
    trackUrl: `${CLIENT_ORIGIN}/acompanhar-pedido.html?pedido=${encodeURIComponent(reference)}`,
  });
  return db.enqueueEmail({
    kind: "pedido_postado",
    toEmail: pedido.customer_email,
    orderReference: reference,
    subject: conteudo.subject,
    textBody: conteudo.text,
    htmlBody: conteudo.html,
  });
}

async function runApprovedOrderSideEffects(orderRow, info){
  const order = {
    items: JSON.parse(orderRow.items_json),
    address: JSON.parse(orderRow.address_json),
    shipping: JSON.parse(orderRow.shipping_json),
  };

  let rastreioDaEtiqueta = null;

  if(process.env.AUTO_PURCHASE_SHIPPING_LABEL === "true"){
    if(!db.reservarEtiqueta(info.external_reference)){
      eventos.registrar("etiqueta_repetida_bloqueada", { pedido: info.external_reference });
    } else {
      try{
        const label = await purchaseShippingLabel(order, info.external_reference);
        rastreioDaEtiqueta = label.tracking;
        if(rastreioDaEtiqueta) db.guardarRastreio(info.external_reference, rastreioDaEtiqueta);
        console.log(`Etiqueta de envio comprada para o pedido ${String(info.external_reference).slice(0, 8)}${rastreioDaEtiqueta ? ` (rastreio ${rastreioDaEtiqueta})` : ""}.`);
      }catch(labelErr){
        db.soltarEtiqueta(info.external_reference);
        console.error("Falha ao comprar etiqueta automaticamente (pedido ficou pago, mas sem etiqueta — gere manualmente no painel do Melhor Envio):", registro.resumoDeErro(labelErr));
      }
    }
  } else {
    console.log("Pagamento aprovado. Gere a etiqueta manualmente no painel do Melhor Envio para o pedido:", info.external_reference);
  }

  const notifyOverridesMap = getProductOverridesMap();
  const notificationOrder = {
    externalReference: info.external_reference,
    items: order.items.map(item => {
      const { id, qty, name, photoUrl, resumo, fotos, escolhas } = itemParaExibir(item, notifyOverridesMap);
      return { id, qty, name, photoUrl: photoUrl || miniaturaParaEmail(id, escolhas), resumo, fotos: fotos.length };
    }),
    address: order.address,
    total: orderRow.total,
    paidAt: info.date_approved || info.date_created || Date.now(),
  };

  if(whatsapp.estaConfigurado()){
    try{
      await whatsapp.notifyOwnerOfPaidOrder(notificationOrder);
      console.log(`Aviso de WhatsApp enviado à lojista para o pedido ${info.external_reference}.`);
    }catch(waErr){
      console.error(`Falha ao enviar aviso de WhatsApp (pedido ${info.external_reference} segue pago normalmente):`, registro.resumoDeErro(waErr));
    }
  }

  try{
    const naFila = await avisarLojista({
      kind: "aviso_venda",
      orderReference: info.external_reference,
      conteudo: email.formatOrderEmail({
        ...notificationOrder,
        adminUrl: `${CLIENT_ORIGIN}/admin.html?pedido=${encodeURIComponent(info.external_reference)}`,
      }),
    });
    if(!naFila) console.warn(`OWNER_EMAIL não configurado — aviso do pedido ${info.external_reference} não foi enfileirado.`);
  }catch(mailErr){
    console.error(`Falha ao preparar o aviso da lojista (pedido ${info.external_reference} segue pago normalmente):`, registro.resumoDeErro(mailErr));
  }

  if(orderRow.customer_email){
    const conteudo = email.formatOrderConfirmationEmail({
      externalReference: info.external_reference,
      items: order.items.map(item => {
        const { id, qty, unitPrice, name, photoUrl, resumo, escolhas } = itemParaExibir(item, notifyOverridesMap);
        return { qty, price: unitPrice, name, photoUrl: photoUrl || miniaturaParaEmail(id, escolhas), resumo, cuidados: item.cuidados || "" };
      }),
      previsao: { ...previsaoDoPedido(orderRow, order.shipping), retirada: order.shipping?.service_id === "retirada" },
      subtotal: orderRow.subtotal,
      discount: orderRow.discount,
      pixDiscount: orderRow.pix_discount,
      shippingPrice: orderRow.shipping_price,
      total: orderRow.total,
      couponCode: orderRow.coupon_code,
      address: order.address,
      paidAt: info.date_approved || info.date_created || Date.now(),
      trackUrl: `${CLIENT_ORIGIN}/acompanhar-pedido.html?pedido=${encodeURIComponent(info.external_reference)}`,
    });
    const id = db.enqueueEmail({
      kind: "pedido_confirmado",
      toEmail: orderRow.customer_email,
      orderReference: info.external_reference,
      subject: conteudo.subject,
      textBody: conteudo.text,
      htmlBody: conteudo.html,
    });
    await entregarEmailDaFila(id);
  } else {
    console.warn(`Pedido ${info.external_reference} sem e-mail da cliente gravado — recibo não enviado.`);
  }

  if(rastreioDaEtiqueta){
    await entregarEmailDaFila(salvarRastreioEAvisar(info.external_reference, rastreioDaEtiqueta));
  }
}

const { pagamentoBateComPedido } = pagamento;

async function processarPagamentoDoMercadoPago(paymentId, req){
  const info = await mercadoPagoApi.buscarPagamento(paymentId);
  if(!info || String(info.id) !== String(paymentId)){
    console.warn(`Webhook: o Mercado Pago devolveu outro pagamento para ${paymentId} — ignorado.`);
    return;
  }
  const ref = info.external_reference ? String(info.external_reference) : null;
  const pedidoAntes = ref ? db.getOrderByExternalReference(ref) : null;
  if(!pedidoAntes){
    console.warn(`Webhook: pagamento ${paymentId} não corresponde a nenhum pedido conhecido.`);
    return;
  }
  db.registrarPagamentoMp(info);

  let pedido = pedidoAntes;
  let decisao = null;
  for(let tentativa = 0; tentativa < 3; tentativa++){
    const confere = info.status === "approved" ? pagamentoBateComPedido(info, pedido) : true;
    decisao = estadoDoPedido.decidir({ pedido, pagamento: { id: info.id, status: info.status, confere } });
    if(decisao.acao !== "aplicar") break;
    const ok = db.trocarStatusDoPedido(ref, {
      de: pedido.status,
      para: decisao.novoStatus,
      paymentId: String(info.id),
      vencedor: decisao.definirVencedor ? String(info.id) : null,
    });
    if(ok) break;
    pedido = db.getOrderByExternalReference(ref);
    decisao = null;
  }
  if(!decisao) return;

  console.log(`Webhook: pagamento ${paymentId} (${info.status}) → pedido ${ref.slice(0, 8)} ${decisao.acao === "aplicar" ? `agora "${decisao.novoStatus}"` : "sem mudança"}.`);
  if(decisao.alerta){
    eventos.registrar(decisao.alerta, {
      req,
      pedido: ref,
      detalhes: {
        pagamento: String(info.id),
        status_mp: info.status,
        valor: info.transaction_amount,
        forma: info.payment_method_id,
        motivo: info.status === "approved" ? pagamento.motivoDaDivergencia(info, pedido) : null,
      },
    });
  }
  if(decisao.acao === "aplicar" && (decisao.novoStatus === "cancelado" || decisao.novoStatus === "recusado")){
    db.liberarCupomDoPedido(ref);
  }
  if(decisao.virouPago && db.cupomJaUsadoEmOutroPedidoPago(db.getOrderByExternalReference(ref))){
    eventos.registrar("cupom_repetido", { req, pedido: ref, detalhes: { cupom: pedido.coupon_code } });
  }
  if(decisao.virouPago && db.reservarEfeitosDoPagamento(ref)){
    db.markOrderInProduction(ref);
    const atualizado = db.getOrderByExternalReference(ref);
    runApprovedOrderSideEffects(atualizado, info).catch(err => {
      console.error(`Falha inesperada processando efeitos do pedido ${ref.slice(0, 8)}:`, registro.resumoDeErro(err));
    });
  }
}

const PEDIDOS_POR_RODADA = 25;

async function conciliarPagamentos(){
  if(!process.env.MP_ACCESS_TOKEN) return { conferidos: 0, mudaram: 0 };
  let conferidos = 0, mudaram = 0;
  for(const ref of db.pedidosParaConciliar(PEDIDOS_POR_RODADA)){
    const antes = db.getOrderByExternalReference(ref).status;
    try {
      for(const { id } of await mercadoPagoApi.buscarPagamentosDoPedido(ref)) await processarPagamentoDoMercadoPago(String(id));
    } catch (err) {
      console.error(`Conciliação: o Mercado Pago não respondeu para o pedido ${ref.slice(0, 8)}:`, registro.resumoDeErro(err));
      if(err.status === 401 || err.status === 403 || err.status === 429) break;
      continue;
    }
    db.marcarConciliado(ref);
    conferidos++;
    if(db.getOrderByExternalReference(ref).status !== antes) mudaram++;
  }
  console.log(`Conciliação: ${conferidos} pedido(s) em aberto conferido(s) no Mercado Pago, ${mudaram} atualizado(s).`);
  return { conferidos, mudaram };
}

app.post("/api/webhook", async (req, res) => {
  try {
    const paymentId = req.query?.["data.id"] || req.body?.data?.id;
    const topic = req.query?.type || req.body?.type;

    if (topic === "payment" && paymentId && mercadoPagoApi.idValido(paymentId)) {
      const conferida = pagamento.conferirAssinatura(process.env.MP_WEBHOOK_SECRET, req.get("x-signature"), req.get("x-request-id"), paymentId);
      if(!conferida.ok){
        if(conferida.motivo === "sem_segredo"){
          eventos.registrar("webhook_sem_segredo", { req, detalhes: { pagamento: String(paymentId) } });
          return res.sendStatus(503);
        }
        eventos.registrar(conferida.motivo === "ts_antigo" ? "webhook_ts_antigo" : "webhook_assinatura_invalida", { req, detalhes: { pagamento: String(paymentId), motivo: conferida.motivo } });
        return res.sendStatus(401);
      }
      await processarPagamentoDoMercadoPago(String(paymentId), req);
      return res.sendStatus(200);
    }

    res.sendStatus(200);
  } catch (err) {
    console.error("Erro no webhook:", registro.resumoDeErro(err));
    if(!res.headersSent) res.sendStatus(500);
  }
});

const WELCOME_COUPON_CODE = "BEMVINDA10";

app.post("/api/newsletter", strictLimiter, async (req, res) => {
  const emailAddress = auth.normalizeEmail(req.body?.email);
  if(!auth.isValidEmail(emailAddress)){
    return res.status(400).json({ error: "E-mail inválido." });
  }

  db.addNewsletterSubscriber(emailAddress);

  const coupon = db.getCoupon(WELCOME_COUPON_CODE);
  if(!coupon){
    console.warn(`Cupom de boas-vindas ${WELCOME_COUPON_CODE} não existe — inscrição salva sem cupom.`);
    return res.json({ ok: true, coupon: null });
  }

  let emailed = false;
  try {
    const unsubscribeToken = db.getOrCreateUnsubscribeToken(emailAddress);
    const unsubscribeUrl = `${CLIENT_ORIGIN}/api/newsletter/unsubscribe?email=${encodeURIComponent(emailAddress)}&token=${unsubscribeToken}`;
    await email.sendWelcomeCouponEmail({
      to: emailAddress,
      couponCode: coupon.code,
      percentOff: coupon.percent_off,
      shopUrl: `${CLIENT_ORIGIN}/`,
      unsubscribeUrl,
    });
    emailed = true;
  } catch (err) {
    console.error("Falha ao enviar o cupom de boas-vindas por e-mail:", registro.resumoDeErro(err));
  }

  res.json({ ok: true, coupon: coupon.code, percentOff: coupon.percent_off, emailed });
});

function escapeHTML(texto){
  return String(texto).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function paginaDeDescadastro({ icone, titulo, texto, formulario = "" }){
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>Descadastro — Arte Canecas</title></head>
<body style="margin:0; padding:0; background:#FBF8F3; font-family:'Segoe UI', Helvetica, Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBF8F3;"><tr><td align="center" style="padding:64px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:420px; background:#FFFFFF; border-radius:24px; padding:36px 32px; text-align:center;">
      <tr><td style="font-size:26px; padding-bottom:10px; color:#CD7031;">${icone}</td></tr>
      <tr><td style="color:#323230; font-size:18px; font-weight:bold; padding-bottom:8px;">${titulo}</td></tr>
      <tr><td style="color:#6B6259; font-size:14px; line-height:1.6;">${texto}</td></tr>
      ${formulario}
    </table>
  </td></tr></table>
</body></html>`;
}

function handleNewsletterUnsubscribe(req, res) {
  const emailAddress = auth.normalizeEmail(req.query.email || req.body?.email || "");
  const token = String(req.query.token || req.body?.token || "");
  res.set("Content-Type", "text/html; charset=utf-8");
  res.set("Cache-Control", "no-store");
  if(req.method === "GET"){
    if(!emailAddress || !/^[0-9a-f]{16,128}$/i.test(token)){
      return res.send(paginaDeDescadastro({ icone: "!", titulo: "Link inválido", texto: "O link parece inválido. Se precisar de ajuda, fale pelo WhatsApp." }));
    }
    const acao = `/api/newsletter/unsubscribe?email=${encodeURIComponent(emailAddress)}&amp;token=${encodeURIComponent(token)}`;
    return res.send(paginaDeDescadastro({
      icone: "✿",
      titulo: "Parar de receber novidades?",
      texto: `Você vai deixar de receber e-mails promocionais em <strong>${escapeHTML(emailAddress)}</strong>. Pedidos e avisos da sua conta continuam chegando.`,
      formulario: `<tr><td style="padding-top:22px;"><form method="post" action="${acao}"><button type="submit" style="background:#9E4A18; color:#FFFFFF; border:0; border-radius:999px; padding:12px 26px; font-size:15px; font-weight:bold; cursor:pointer;">Confirmar descadastro</button></form></td></tr>`,
    }));
  }
  const ok = emailAddress && token && db.unsubscribeNewsletter(emailAddress, token);
  res.send(paginaDeDescadastro(ok
    ? { icone: "✿", titulo: "Descadastro concluído", texto: "Você não vai mais receber e-mails promocionais da Arte Canecas. Pedidos e redefinições de senha continuam chegando normalmente, se você tiver conta." }
    : { icone: "!", titulo: "Não foi possível descadastrar", texto: "O link parece inválido ou já foi usado. Se precisar de ajuda, fale pelo WhatsApp." }));
}
app.get("/api/newsletter/unsubscribe", handleNewsletterUnsubscribe);
app.post("/api/newsletter/unsubscribe", handleNewsletterUnsubscribe);

app.post("/api/contact", strictLimiter, async (req, res) => {
  const texto = (campo, limite) => (typeof req.body?.[campo] === "string" ? req.body[campo].trim().slice(0, limite) : "");
  const nome = texto("nome", 120);
  const telefone = texto("telefone", 30);
  const ocasiao = texto("ocasiao", 40);
  const mensagem = texto("mensagem", 2000);

  if(!nome || !telefone || !mensagem){
    return res.status(400).json({ error: "Preencha nome, telefone e mensagem." });
  }
  db.createContactMessage({ nome, telefone, ocasiao, mensagem });

  try{
    await avisarLojista({
      kind: "aviso_contato",
      conteudo: email.formatContactEmail({ nome, telefone, ocasiao, mensagem }),
    });
  }catch(err){
    console.error("Falha ao preparar o aviso de mensagem de contato:", registro.resumoDeErro(err));
  }

  res.json({ ok: true });
});

app.get("/api/auth/protecao", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ turnstile: turnstile.chavePublica() });
});

app.post("/api/auth/register", cadastroLimiter, turnstile.exigir(), async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = auth.normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");
    const cpf = auth.normalizeCpf(req.body?.cpf);

    if(!auth.isValidName(name)){
      return res.status(400).json({ error: "Informe seu nome completo." });
    }
    if(!auth.isValidEmail(email)){
      return res.status(400).json({ error: "E-mail inválido." });
    }
    const problemaDaSenha = senhas.senhaAceitavel(password, { email, nome: name, admin: auth.isAdminEmail(email) });
    if(problemaDaSenha){
      return res.status(400).json({ error: problemaDaSenha });
    }
    if(!auth.isValidCpf(cpf)){
      return res.status(400).json({ error: "CPF inválido — confira os números digitados." });
    }
    if(db.getUserByEmail(email) || auth.isAdminEmail(email)){
      return res.status(409).json({ error: "Já existe uma conta com este e-mail." });
    }

    const passwordHash = await auth.hashPassword(password);
    const user = db.createUser({ name, email, passwordHash, cpf });
    auth.issueSession(res, user.id, { req });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, cpf: user.cpf, isAdmin: auth.isAdminEmail(user.email) });
  } catch (err) {
    console.error("Erro ao criar conta:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível criar a conta agora. Tente novamente em instantes." });
  }
});

app.post("/api/auth/login", loginLimiter, async (req, res) => {
  try {
    const emailAddress = auth.normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");
    const ip = auth.clientIp(req);
    const genericError = () => res.status(401).json({ error: "E-mail ou senha inválidos." });

    if(!auth.isValidEmail(emailAddress) || !password){
      return genericError();
    }

    const lockout = auth.checkLoginLockout(emailAddress, ip);
    if(lockout.locked){
      const minutos = Math.ceil(lockout.retryAfterMs / 60000);
      return res.status(429).json({
        error: `Muitas tentativas. Tente novamente em ${minutos} minuto${minutos === 1 ? "" : "s"}.`,
        lockedForMs: lockout.retryAfterMs,
      });
    }
    if(contaEmEspera(req, res, emailAddress)) return;

    const user = db.getUserByEmail(emailAddress);
    const ok = await auth.verifyPassword(password, user?.password_hash);
    if(!user || !ok){
      db.recordLoginAttempt({ email: emailAddress, ip, ok: false });
      const depois = auth.checkLoginLockout(emailAddress, ip);
      if(depois.locked && depois.failures === auth.LOGIN_MAX_FAILURES && auth.isAdminEmail(emailAddress)){
        email.sendAdminLoginAlert({ email: emailAddress, ip, failures: depois.failures })
          .catch(err => console.error("Falha ao avisar sobre tentativas de login:", err.message));
      }
      return genericError();
    }

    if(user.totp_secret){
      const challengeToken = auth.issueTwoFactorChallenge(user.id);
      return res.json({ twoFactorRequired: true, challengeToken, soApp: auth.isAdminEmail(user.email) });
    }

    db.recordLoginAttempt({ email: emailAddress, ip, ok: true });
    auth.issueSession(res, user.id, { req });
    res.json({ id: user.id, name: user.name, email: user.email, cep: user.cep || null, isAdmin: auth.isAdminEmail(user.email) });
  } catch (err) {
    console.error("Erro ao fazer login:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível entrar agora. Tente novamente em instantes." });
  }
});

app.get("/api/auth/google/config", strictLimiter, (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json(googleAuth.estaConfigurado()
    ? { enabled: true, clientId: process.env.GOOGLE_CLIENT_ID, nonce: googleAuth.emitirNonce() }
    : { enabled: false });
});

function nomeVindoDoGoogle(perfil){
  const bruto = String(perfil.nome || "").trim() || String(perfil.email).split("@")[0];
  return bruto.slice(0, 80);
}

function recusaGoogleParaContaProtegida(emailAddress, user){
  if(auth.isAdminEmail(emailAddress) || user?.totp_secret){
    return "Esta conta usa verificação em duas etapas. Entre com e-mail e senha.";
  }
  return null;
}

app.post("/api/auth/google", loginLimiter, async (req, res) => {
  const ip = req.ip;
  try {
    const perfil = await googleAuth.verificarTokenDoGoogle(req.body?.credential);
    const emailAddress = auth.normalizeEmail(perfil.email);
    if(!auth.isValidEmail(emailAddress)){
      return res.status(401).json({ error: "Não consegui ler o e-mail da sua conta Google." });
    }

    const jaVinculada = db.getUserByGoogleId(perfil.sub);
    if(jaVinculada){
      const recusa = recusaGoogleParaContaProtegida(jaVinculada.email, jaVinculada);
      if(recusa) return res.status(409).json({ error: recusa });
      db.recordLoginAttempt({ email: jaVinculada.email, ip, ok: true });
      auth.issueSession(res, jaVinculada.id, { req });
      return res.json({
        id: jaVinculada.id, name: jaVinculada.name, email: jaVinculada.email,
        cep: jaVinculada.cep || null, isAdmin: auth.isAdminEmail(jaVinculada.email),
      });
    }

    const recusa = recusaGoogleParaContaProtegida(emailAddress, db.getUserByEmail(emailAddress));
    if(recusa) return res.status(409).json({ error: recusa });

    if(db.getUserByEmail(emailAddress)){
      return res.status(409).json({
        error: "Já existe uma conta com este e-mail. Entre com sua senha e vincule o Google em Minha conta.",
        contaExistente: true,
      });
    }

    const senhaImpossivel = await auth.hashPassword(require("crypto").randomBytes(32).toString("hex"));
    const user = db.createUser({
      name: nomeVindoDoGoogle(perfil), email: emailAddress,
      passwordHash: senhaImpossivel, cpf: null,
      googleId: perfil.sub, semSenha: true,
    });
    db.recordLoginAttempt({ email: emailAddress, ip, ok: true });
    auth.issueSession(res, user.id, { req });
    res.status(201).json({
      id: user.id, name: user.name, email: user.email, cep: null,
      isAdmin: auth.isAdminEmail(user.email),
    });
  } catch (err) {
    if(err.status){
      return res.status(err.status === 400 ? 400 : (err.status === 503 ? 503 : 401))
        .json({ error: err.status === 503 ? "Entrar com o Google não está disponível." : "Não consegui confirmar sua conta Google. Tente de novo." });
    }
    console.error("Erro no login com o Google:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível entrar agora. Tente novamente em instantes." });
  }
});

app.post("/api/auth/google/vincular", authLimiter, auth.requireAuth, async (req, res) => {
  try {
    const perfil = await googleAuth.verificarTokenDoGoogle(req.body?.credential);
    const emailDoToken = auth.normalizeEmail(perfil.email);
    const user = db.getUserById(req.user.id);
    if(emailDoToken !== auth.normalizeEmail(user.email)){
      return res.status(403).json({ error: "Essa conta Google usa outro e-mail. Entre com a conta Google deste mesmo e-mail." });
    }
    if(auth.isAdminEmail(user.email) || user.totp_secret){
      return res.status(409).json({ error: "Contas com verificação em duas etapas entram só com e-mail e senha." });
    }
    const jaDeOutra = db.getUserByGoogleId(perfil.sub);
    if(jaDeOutra && jaDeOutra.id !== user.id){
      return res.status(409).json({ error: "Esta conta Google já está ligada a outro cadastro." });
    }
    const vinculou = db.setUserGoogleId(user.id, perfil.sub);
    res.json({ ok: true, jaEstava: !vinculou });
  } catch (err) {
    if(err.status) return res.status(err.status === 400 ? 400 : 401).json({ error: "Não consegui confirmar sua conta Google." });
    console.error("Erro ao vincular conta Google:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível vincular agora. Tente novamente." });
  }
});

app.post("/api/auth/login/2fa", doisFatoresLimiter, async (req, res) => {
  try {
    const challengeToken = String(req.body?.challengeToken || "");
    const code = String(req.body?.code || "").trim();
    const userId = auth.peekTwoFactorChallenge(challengeToken);
    if(!userId){
      return res.status(401).json({ error: "Sessão expirada. Faça login novamente.", restart: true });
    }
    const user = db.getUserById(userId);
    if(!user?.totp_secret){
      auth.consumeTwoFactorChallenge(challengeToken);
      return res.status(401).json({ error: "Sessão expirada. Faça login novamente.", restart: true });
    }

    const ip = auth.clientIp(req);
    const lockout = auth.checkLoginLockout(user.email, ip);
    if(lockout.locked){
      const minutos = Math.ceil(lockout.retryAfterMs / 60000);
      return res.status(429).json({ error: `Muitas tentativas. Tente novamente em ${minutos} minuto${minutos === 1 ? "" : "s"}.` });
    }
    if(contaEmEspera(req, res, user.email)) return;

    const ehAdmin = auth.isAdminEmail(user.email);
    let ok = auth.confirmarTotpDaConta(user, code);
    let comRecuperacao = false;
    if(!ok){
      ok = await auth.usarCodigoDeRecuperacao(user, code);
      comRecuperacao = ok;
    }
    if(!ok && !ehAdmin){
      ok = await auth.verifyTwoFactorEmailCode(challengeToken, code);
    }

    if(!ok){
      db.recordLoginAttempt({ email: user.email, ip, ok: false });
      if(ehAdmin) eventos.registrar("admin_2fa_falhou", { req, userId: user.id, email: user.email });
      return res.status(401).json({ error: "Código inválido. Confira o app e tente de novo." });
    }

    auth.consumeTwoFactorChallenge(challengeToken);
    db.recordLoginAttempt({ email: user.email, ip, ok: true });
    auth.issueSession(res, user.id, { req, segundoFator: true });
    if(ehAdmin) eventos.registrar("admin_novo_acesso", { req, userId: user.id, email: user.email, detalhes: { recuperacao: comRecuperacao } });
    res.json({ id: user.id, name: user.name, email: user.email, cep: user.cep || null, isAdmin: auth.isAdminEmail(user.email) });
  } catch (err) {
    console.error("Erro na verificação em duas etapas:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível verificar o código agora." });
  }
});

app.post("/api/auth/login/2fa/email", doisFatoresLimiter, async (req, res) => {
  try {
    const challengeToken = String(req.body?.challengeToken || "");
    const userId = auth.peekTwoFactorChallenge(challengeToken);
    if(!userId){
      return res.status(401).json({ error: "Sessão expirada. Faça login novamente.", restart: true });
    }
    const user = db.getUserById(userId);
    if(!user?.totp_secret){
      auth.consumeTwoFactorChallenge(challengeToken);
      return res.status(401).json({ error: "Sessão expirada. Faça login novamente.", restart: true });
    }
    if(auth.isAdminEmail(user.email)){
      return res.status(403).json({ error: "No painel, entre só com o app autenticador ou com um código de recuperação.", soApp: true });
    }

    const ip = auth.clientIp(req);
    const lockout = auth.checkLoginLockout(user.email, ip);
    if(lockout.locked){
      const minutos = Math.ceil(lockout.retryAfterMs / 60000);
      return res.status(429).json({ error: `Muitas tentativas. Tente novamente em ${minutos} minuto${minutos === 1 ? "" : "s"}.` });
    }

    const result = await auth.issueTwoFactorEmailCode(challengeToken);
    if(result.error === "expired"){
      return res.status(401).json({ error: "Sessão expirada. Faça login novamente.", restart: true });
    }
    if(result.error === "resend_limit"){
      return res.status(429).json({
        error: "Já enviamos códigos demais para este acesso. Faça login de novo para começar outro.",
        restart: true,
      });
    }
    if(result.error === "cooldown"){
      const segundos = Math.ceil(result.retryAfterMs / 1000);
      return res.status(429).json({ error: `Aguarde ${segundos} segundo${segundos === 1 ? "" : "s"} para pedir um novo código.` });
    }

    try{
      await email.sendTwoFactorEmailCode({
        to: result.user.email, name: result.user.name, code: result.code,
        expiresInMinutes: Math.round(auth.EMAIL_2FA_CODE_TTL_MS / 60000),
      });
    }catch(mailErr){
      console.error("Falha ao enviar código de verificação por e-mail:", registro.resumoDeErro(mailErr));
      return res.status(502).json({ error: "Não foi possível enviar o e-mail agora. Tente novamente em instantes." });
    }

    res.json({ ok: true, message: "Enviamos um código para o e-mail da sua conta." });
  } catch (err) {
    console.error("Erro ao enviar código de verificação por e-mail:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível enviar o e-mail agora." });
  }
});

app.post("/api/auth/logout", (req, res) => {
  auth.clearSession(req, res);
  res.json({ ok: true });
});

app.delete("/api/auth/account", authLimiter, auth.requireAuth, async (req, res) => {
  try {
    const user = db.getUserById(req.user.id);
    if(user && auth.isAdminEmail(user.email)){
      return res.status(409).json({
        error: "Conta de administradora não pode ser excluída por aqui. Remova o acesso no servidor antes.",
      });
    }
    const password = req.body?.password;
    const credential = req.body?.credential;
    let ok = false;
    if(credential){
      try{
        const perfil = await googleAuth.verificarTokenDoGoogle(credential);
        ok = user && auth.normalizeEmail(perfil.email) === auth.normalizeEmail(user.email)
          && (!user.google_id || String(user.google_id) === perfil.sub);
      }catch{
        ok = false;
      }
      if(!ok) return res.status(401).json({ error: "Não consegui confirmar sua conta Google." });
    } else {
      if (!password || typeof password !== "string") {
        return res.status(400).json({ error: "Confirme sua senha para excluir a conta." });
      }
      ok = user && await auth.verifyPassword(password, user.password_hash);
      if (!ok) {
        return res.status(401).json({ error: "Senha incorreta." });
      }
    }
    db.deleteUserAccount(req.user.id);
    auth.clearSession(req, res);
    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao excluir conta:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível excluir a conta agora. Tente novamente." });
  }
});

app.post("/api/auth/forgot-password", esqueciLimiter, turnstile.exigir(), async (req, res) => {
  const genericOk = () => res.json({
    ok: true,
    message: "Se existir uma conta com esse e-mail, enviamos o link de redefinição.",
  });

  try {
    const emailAddress = auth.normalizeEmail(req.body?.email);
    if(!auth.isValidEmail(emailAddress)){
      return genericOk();
    }

    const user = db.getUserByEmail(emailAddress);
    if(!user){
      return genericOk();
    }

    const token = auth.issuePasswordReset(user.id);
    const resetUrl = `${CLIENT_ORIGIN}/redefinir-senha.html?token=${encodeURIComponent(token)}`;
    const expiresInMinutes = Math.round(auth.PASSWORD_RESET_TTL_MS / 60000);

    email.sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl, expiresInMinutes })
      .catch(mailErr => {
        console.error("Falha ao enviar e-mail de redefinição de senha:", registro.resumoDeErro(mailErr));
        if(!process.env.SMTP_HOST && !ambiente.emProducao() && process.env.MOSTRAR_LINKS_NO_TERMINAL === "true"){
          console.warn(`[redefinição de senha] Link para ${user.email}: ${resetUrl}`);
        }
      });

    return genericOk();
  } catch (err) {
    console.error("Erro ao processar pedido de redefinição de senha:", registro.resumoDeErro(err));
    return genericOk();
  }
});

app.post("/api/auth/reset-password", esqueciLimiter, async (req, res) => {
  try {
    const token = String(req.body?.token || "");
    const password = String(req.body?.password || "");

    if(!auth.isValidPassword(password)){
      return res.status(400).json({ error: "A senha precisa ter entre 10 e 72 caracteres." });
    }

    const donoDoLink = auth.donoDoLinkDeRedefinicao(token);
    if(!donoDoLink){
      return res.status(400).json({ error: "Este link de redefinição é inválido ou já expirou. Peça um novo." });
    }
    const problemaDaSenha = senhas.senhaAceitavel(password, { email: donoDoLink.email, nome: donoDoLink.name, admin: auth.isAdminEmail(donoDoLink.email) });
    if(problemaDaSenha){
      return res.status(400).json({ error: problemaDaSenha });
    }

    const userId = auth.consumePasswordReset(token);
    if(!userId){
      return res.status(400).json({ error: "Este link de redefinição é inválido ou já expirou. Peça um novo." });
    }

    const passwordHash = await auth.hashPassword(password);
    db.updateUserPassword(userId, passwordHash);
    db.marcarSenhaRedefinida(userId);
    db.deleteAllSessionsForUser(userId);
    auth.clearSession(req, res);
    const dono = db.getUserById(userId);
    if(dono){
      avisarContaEmSegundoPlano({ to: dono.email, nome: String(dono.name || "").split(" ")[0], oQue: "redefinicao" });
      eventos.registrar(auth.isAdminEmail(dono.email) ? "senha_redefinida_admin" : "senha_redefinida", { req, userId, email: dono.email });
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao redefinir senha:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível redefinir a senha agora. Tente novamente em instantes." });
  }
});

function usuarioPublico(u){
  if(!u) return null;
  return { id: u.id, name: u.name, email: u.email, cep: u.cep, cpf: u.cpf, isAdmin: u.isAdmin, adminVerificado: Boolean(u.adminVerificado) };
}

app.get("/api/auth/sessao", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ user: usuarioPublico(req.user) });
});

app.get("/api/auth/me", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if(!req.user) return res.status(401).json({ error: "Não autenticado." });
  res.json(usuarioPublico(req.user));
});

function mascararCpf(cpf){
  const d = String(cpf || "").replace(/\D/g, "");
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : null;
}

function perfilDaConta(userId){
  const user = db.getUserById(userId);
  if(!user) return null;
  const endereco = db.getSavedAddress(userId);
  return {
    name: user.name,
    email: user.email,
    telefone: user.phone || phoneDigits(endereco?.telefone) || "",
    nascimento: user.birth_date || "",
    nascimentoTravado: Boolean(user.birth_date),
    cpfMascarado: mascararCpf(user.cpf),
    criadoEm: user.created_at,
    semSenha: Boolean(user.sem_senha),
    temGoogle: Boolean(user.google_id),
  };
}

function nascimentoValido(valor){
  if(!valor) return true;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [a, m, d] = valor.split("-").map(Number);
  const data = new Date(Date.UTC(a, m - 1, d));
  if(data.getUTCFullYear() !== a || data.getUTCMonth() !== m - 1 || data.getUTCDate() !== d) return false;
  const idade = (Date.now() - data.getTime()) / (365.25 * 86400000);
  return idade >= 13 && idade <= 110;
}

function avisarContaEmSegundoPlano(dados){
  email.sendAvisoDeSegurancaDaConta(dados).catch(err => {
    console.error("Não foi possível mandar o aviso de alteração da conta:", registro.resumoDeErro(err));
  });
}

app.get("/api/auth/perfil", auth.requireAuth, (req, res) => {
  const perfil = perfilDaConta(req.user.id);
  if(!perfil) return res.status(404).json({ error: "Conta não encontrada." });
  res.json(perfil);
});

app.put("/api/auth/perfil", strictLimiter, auth.requireAuth, (req, res) => {
  const name = String(req.body?.name || "").trim().replace(/\s+/g, " ");
  const telefone = phoneDigits(req.body?.telefone);
  const nascimento = String(req.body?.nascimento || "").trim();
  if(!auth.isValidName(name) || name.length > 80){
    return res.status(400).json({ error: "Digite seu nome (de 2 a 80 letras)." });
  }
  if(telefone && (telefone.length < 10 || telefone.length > 11)){
    return res.status(400).json({ error: "Confira o WhatsApp: DDD + número, 10 ou 11 dígitos." });
  }
  if(!nascimentoValido(nascimento)){
    return res.status(400).json({ error: "Confira a data de nascimento." });
  }
  const atual = db.getUserById(req.user.id);
  if(atual?.birth_date && nascimento !== atual.birth_date){
    return res.status(409).json({ error: "A data de nascimento só pode ser cadastrada uma vez. Se precisar corrigir, fale com a gente pelo WhatsApp." });
  }
  db.updatePerfil(req.user.id, { name, phone: telefone, birthDate: nascimento || null });
  res.json(perfilDaConta(req.user.id));
});

app.put("/api/auth/email", authLimiter, auth.requireAuth, async (req, res) => {
  try{
    const novo = auth.normalizeEmail(req.body?.email);
    const contaAtual = db.getUserById(req.user.id);
    if(contaAtual?.sem_senha){
      return res.status(409).json({
        error: 'Sua conta entra pelo Google, e o e-mail vem de lá. Para usar outro e-mail, crie uma senha em "Esqueci a senha" e volte aqui.',
      });
    }
    const senha = req.body?.senhaAtual;
    if(!auth.isValidEmail(novo)) return res.status(400).json({ error: "Digite um e-mail válido." });
    if(typeof senha !== "string" || !senha) return res.status(400).json({ error: "Confirme com sua senha atual." });
    const user = db.getUserById(req.user.id);
    if(!user || !(await auth.verifyPassword(senha, user.password_hash))){
      return res.status(401).json({ error: "Senha atual incorreta." });
    }
    if(novo === user.email) return res.json(perfilDaConta(user.id));
    if(auth.isAdminEmail(user.email) || auth.isAdminEmail(novo) || db.getUserByEmail(novo)){
      return res.status(409).json({ error: "Este e-mail não pode ser usado. Se ele já tem conta, entre por ela." });
    }
    const token = require("crypto").randomBytes(32).toString("hex");
    db.criarVerificacaoDeEmail({
      tokenHash: require("crypto").createHash("sha256").update(token).digest("hex"),
      userId: user.id, email: novo, expiresAt: Date.now() + VALIDADE_CONFIRMAR_EMAIL_MS,
    });
    const link = `${CLIENT_ORIGIN}/conta.html?confirmarEmail=${encodeURIComponent(token)}`;
    email.sendConfirmarNovoEmail({ to: novo, name: user.name, link, expiresInMinutes: Math.round(VALIDADE_CONFIRMAR_EMAIL_MS / 60000) })
      .catch(err => {
        if(!ambiente.emProducao() && process.env.MOSTRAR_LINKS_NO_TERMINAL === "true") console.warn(`[troca de e-mail] Link: ${link}`);
        else console.error("Não deu para mandar a confirmação do novo e-mail:", registro.resumoDeErro(err));
      });
    res.json({ ...perfilDaConta(user.id), pendente: true, novoEmail: novo });
  }catch(err){
    console.error("Erro ao trocar e-mail:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível trocar o e-mail agora." });
  }
});

app.post("/api/auth/email/confirmar", esqueciLimiter, async (req, res) => {
  try{
    const token = String(req.body?.token || "");
    if(!/^[0-9a-f]{64}$/.test(token)) return res.status(400).json({ error: "Link inválido." });
    const pedido = db.consumirVerificacaoDeEmail(require("crypto").createHash("sha256").update(token).digest("hex"));
    if(!pedido) return res.status(400).json({ error: "Este link venceu ou já foi usado. Peça a troca de novo em Minha conta." });
    const user = db.getUserById(pedido.user_id);
    if(!user) return res.status(400).json({ error: "Conta não encontrada." });
    if(auth.isAdminEmail(user.email) || auth.isAdminEmail(pedido.email) || db.getUserByEmail(pedido.email)){
      return res.status(409).json({ error: "Este e-mail não pode mais ser usado. Se ele já tem conta, entre por ela." });
    }
    const antigo = user.email;
    db.updateUserEmail(user.id, pedido.email);
    db.deletePasswordResetsForUser(user.id);
    db.deleteAllSessionsForUser(user.id);
    auth.clearSession(req, res);
    avisarContaEmSegundoPlano({ to: antigo, nome: String(user.name || "").split(" ")[0], oQue: "email", novoEmail: pedido.email });
    eventos.registrar("email_trocado", { req, userId: user.id, email: antigo });
    res.json({ ok: true, email: pedido.email });
  }catch(err){
    console.error("Erro ao confirmar troca de e-mail:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível confirmar agora." });
  }
});

app.put("/api/auth/senha", authLimiter, auth.requireAuth, async (req, res) => {
  try{
    const atual = req.body?.senhaAtual;
    const nova = String(req.body?.novaSenha || "");
    const dono = db.getUserById(req.user.id);
    if(dono?.sem_senha){
      return res.status(409).json({
        error: 'Sua conta entra pelo Google e ainda não tem senha. Use "Esqueci a senha" para criar uma.',
      });
    }
    if(typeof atual !== "string" || !atual) return res.status(400).json({ error: "Digite sua senha atual." });
    const user = db.getUserById(req.user.id);
    const problemaDaSenha = senhas.senhaAceitavel(nova, { email: user?.email, nome: user?.name, admin: auth.isAdminEmail(user?.email) });
    if(problemaDaSenha) return res.status(400).json({ error: problemaDaSenha });
    if(!user || !(await auth.verifyPassword(atual, user.password_hash))){
      return res.status(401).json({ error: "Senha atual incorreta." });
    }
    db.updateUserPassword(user.id, await auth.hashPassword(nova));
    db.deletePasswordResetsForUser(user.id);
    const saiu = db.deleteOtherSessions(user.id, auth.sessionTokenHash(req));
    avisarContaEmSegundoPlano({ to: user.email, nome: String(user.name || "").split(" ")[0], oQue: "senha" });
    res.json({ ok: true, sessoesEncerradas: saiu });
  }catch(err){
    console.error("Erro ao trocar senha:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível trocar a senha agora." });
  }
});

function idDoAcesso(tokenHash){
  return require("crypto").createHash("sha256").update(`acesso:${tokenHash}`).digest("hex").slice(0, 20);
}

function descreverAparelho(agente){
  const ua = String(agente || "");
  const celular = /Mobi|Android|iPhone|iPad/i.test(ua);
  const sistema = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Aparelho";
  const navegador = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "navegador";
  return { aparelho: ua ? `${navegador} no ${sistema}` : "Aparelho desconhecido", celular };
}

function ipResumido(ip){
  const texto = String(ip || "").replace(/^::ffff:/, "");
  if(/^\d+\.\d+\.\d+\.\d+$/.test(texto)) return texto.split(".").slice(0, 2).join(".") + ".x.x";
  if(texto.includes(":")) return texto.split(":").slice(0, 3).join(":") + ":…";
  return null;
}

app.get("/api/auth/acessos", strictLimiter, auth.requireAuth, (req, res) => {
  const atual = req.user.sessaoHash;
  const acessos = db.listarSessoesDoUsuario(req.user.id).map(s => ({
    id: idDoAcesso(s.token_hash),
    atual: s.token_hash === atual,
    ...descreverAparelho(s.agente),
    ip: ipResumido(s.ip),
    ultimoUso: s.ultimo_uso_em || s.created_at,
  }));
  res.json({ acessos });
});

app.delete("/api/auth/acessos/:id", strictLimiter, auth.requireAuth, (req, res) => {
  const alvo = db.listarSessoesDoUsuario(req.user.id).find(s => idDoAcesso(s.token_hash) === String(req.params.id));
  if(!alvo) return res.status(404).json({ error: "Esse acesso já foi encerrado." });
  if(alvo.token_hash === req.user.sessaoHash) return res.status(409).json({ error: "Para sair deste aparelho, use o botão Sair." });
  db.apagarSessaoDoUsuario(req.user.id, alvo.token_hash);
  eventos.registrar("sessoes_derrubadas", { req, detalhes: { quantas: 1 } });
  res.json({ ok: true });
});

app.post("/api/auth/sair-outros", strictLimiter, auth.requireAuth, (req, res) => {
  const saiu = db.deleteOtherSessions(req.user.id, auth.sessionTokenHash(req));
  res.json({ ok: true, sessoesEncerradas: saiu });
});

app.get("/api/auth/address", strictLimiter, auth.requireAuth, (req, res) => {
  res.json({ address: db.getSavedAddress(req.user.id) });
});

app.put("/api/auth/address", strictLimiter, auth.requireAuth, (req, res) => {
  const address = enderecoLib.normalizarEndereco(req.body?.address);
  if(!auth.isValidAddress(address)){
    return res.status(400).json({ error: "Endereço incompleto." });
  }
  const problemaDoEndereco = enderecoLib.problemaNoEndereco(address);
  if(problemaDoEndereco) return res.status(400).json({ error: problemaDoEndereco });
  const cep = auth.normalizeCep(address.cep);
  if(!auth.isValidCep(cep)){
    return res.status(400).json({ error: "CEP inválido — informe os 8 dígitos." });
  }
  db.saveAddress(req.user.id, { ...address, cep });
  res.json({ ok: true });
});

app.get("/api/orders", auth.requireAuth, (req, res) => {
  try {
    const rows = db.listOrdersByUser(req.user.id);
    const overridesMap = getProductOverridesMap();
    const orders = rows.map(row => {
      const items = JSON.parse(row.items_json).map(item => {
        const { id, qty, name, unitPrice, resumo, fotos, config, escolhas } = itemParaExibir(item, overridesMap);
        return { id, qty, name, unitPrice, resumo, fotos, temCena: Boolean(config), escrito: escolhas?.personalizacao?.nome || escolhas?.personalizacao?.frase || "" };
      });
      const shipping = JSON.parse(row.shipping_json);
      return {
        reference: row.external_reference,
        status: row.status,
        fulfillmentStatus: row.fulfillment_status || null,
        etapa: etapas.etapaDoPedido(row),
        shippedAt: row.shipped_at || null,
        deliveredAt: row.delivered_at || null,
        trackingCode: row.tracking_code || "",
        items,
        shipping: { name: shipping.name, deliveryTime: shipping.delivery_time, retirada: shipping.service_id === "retirada", ...previsaoDoPedido(row, shipping) },
        couponCode: row.coupon_code,
        subtotal: row.subtotal,
        discount: row.discount,
        pixDiscount: row.pix_discount || 0,
        paymentMethod: row.payment_method || "card",
        shippingPrice: row.shipping_price,
        total: row.total,
        createdAt: row.created_at,
        avaliacao: row.status === "pago" ? resumoDaAvaliacao(row) : null,
        avaliarUrl: row.status === "pago" && ["postado", "entregue"].includes(row.fulfillment_status)
          ? linkDeAvaliacao(row.external_reference) : null,
      };
    });
    res.json({ orders });
  } catch (err) {
    console.error("Erro ao listar pedidos:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível carregar seus pedidos agora." });
  }
});

function noStore(req, res, next){
  res.set("Cache-Control", "no-store, private");
  next();
}
app.use("/api/admin", noStore);

const confirmado = auth.exigirConfirmacaoRecente();
const ROTAS_SENSIVEIS = [
  "GET /api/admin/export.xlsx",
  "POST /api/admin/instagram/reconnect",
  "POST /api/admin/campanhas/:id/enviar",
  "POST /api/admin/campanhas/:id/rodar",
  "POST /api/admin/coupons",
  "PATCH /api/admin/coupons/:code",
  "DELETE /api/admin/coupons/:code",
  "DELETE /api/admin/products/:id",
  "DELETE /api/admin/estampas/:id",
  "DELETE /api/admin/categories/:slug",
  "DELETE /api/admin/orders/:reference",
  "GET /api/admin/backup",
  "POST /api/admin/derrubar-sessoes",
];

const VALIDADE_CONFIRMAR_EMAIL_MS = 60 * 60 * 1000;
const CODIGO_DO_PAINEL_VALE_MS = 10 * 60 * 1000;
const CODIGO_DO_PAINEL_ESPERA_MS = 60 * 1000;
const CODIGO_DO_PAINEL_TENTATIVAS = 5;

function hashDoCodigoDoPainel(userId, codigo){
  return require("crypto").createHash("sha256").update(`painel:${userId}:${codigo}`).digest("hex");
}

async function provaDoEmailDoPainel(req, usuario){
  const digitado = String(req.body?.codigoDoEmail || "").replace(/\D/g, "");
  if(digitado){
    const vencido = !usuario.painel_codigo_hash || !usuario.painel_codigo_expira || usuario.painel_codigo_expira < Date.now();
    if(vencido) return { status: 400, corpo: { error: "O código venceu. Peça um novo.", precisaCodigoDoEmail: true } };
    if((usuario.painel_codigo_tentativas || 0) >= CODIGO_DO_PAINEL_TENTATIVAS){
      db.limparCodigoDoPainel(usuario.id);
      return { status: 429, corpo: { error: "Tentativas demais. Peça um novo código.", precisaCodigoDoEmail: true } };
    }
    const esperado = Buffer.from(usuario.painel_codigo_hash, "hex");
    const recebido = Buffer.from(hashDoCodigoDoPainel(usuario.id, digitado), "hex");
    if(!require("crypto").timingSafeEqual(esperado, recebido)){
      db.contarTentativaDoCodigoDoPainel(usuario.id);
      return { status: 401, corpo: { error: "Código incorreto. Confira o e-mail.", precisaCodigoDoEmail: true } };
    }
    db.limparCodigoDoPainel(usuario.id);
    return null;
  }
  if(usuario.painel_codigo_enviado && Date.now() - usuario.painel_codigo_enviado < CODIGO_DO_PAINEL_ESPERA_MS){
    return { status: 202, corpo: { precisaCodigoDoEmail: true, message: "Enviamos um código para o e-mail do painel. Confira a caixa de entrada." } };
  }
  const codigo = String(require("crypto").randomInt(0, 1_000_000)).padStart(6, "0");
  db.guardarCodigoDoPainel(usuario.id, { hash: hashDoCodigoDoPainel(usuario.id, codigo), expira: Date.now() + CODIGO_DO_PAINEL_VALE_MS });
  try {
    await email.sendTwoFactorEmailCode({ to: usuario.email, name: usuario.name, code: codigo, expiresInMinutes: Math.round(CODIGO_DO_PAINEL_VALE_MS / 60000) });
  } catch (err) {
    if(!ambiente.emProducao() && process.env.MOSTRAR_LINKS_NO_TERMINAL === "true") console.warn(`[ativar painel] Código para ${usuario.email}: ${codigo}`);
    else console.error("Não deu para enviar o código de ativação do painel:", registro.resumoDeErro(err));
  }
  return { status: 202, corpo: { precisaCodigoDoEmail: true, message: "Enviamos um código para o e-mail do painel. Confira a caixa de entrada." } };
}

const VALIDADE_TOTP_PENDENTE_MS = 10 * 60 * 1000;
const ESPERA_TROCA_2FA_APOS_REDEFINIR_MS = 24 * 60 * 60 * 1000;

app.post("/api/admin/2fa/setup", authLimiter, auth.requireAdmin, async (req, res) => {
  try {
    const usuarioAtual = db.getUserById(req.user.id);
    if(usuarioAtual?.totp_secret){
      if(usuarioAtual.senha_redefinida_em && Date.now() - usuarioAtual.senha_redefinida_em < ESPERA_TROCA_2FA_APOS_REDEFINIR_MS){
        return res.status(409).json({ error: "A senha foi redefinida há pouco. Por segurança, a troca do app autenticador só fica liberada 24 horas depois." });
      }
      const senha = req.body?.password;
      if(!senha || typeof senha !== "string" || !(await auth.verifyPassword(senha, usuarioAtual.password_hash))){
        return res.status(401).json({ error: "Confirme sua senha para trocar o app autenticador.", needsPassword: true });
      }
      const codigoAtual = String(req.body?.codigoAtual || "").trim();
      const confirmou = auth.confirmarTotpDaConta(usuarioAtual, codigoAtual) || await auth.usarCodigoDeRecuperacao(usuarioAtual, codigoAtual);
      if(!confirmou){
        return res.status(401).json({ error: "Digite o código atual do app (ou um código de recuperação) para trocar.", needsCurrentCode: true });
      }
    }
    if(!usuarioAtual?.totp_secret){
      const prova = await provaDoEmailDoPainel(req, usuarioAtual);
      if(prova) return res.status(prova.status).json(prova.corpo);
    }
    const secret = auth.generateTotpSecret();
    db.guardarTotpPendente(req.user.id, secret);
    const uri = auth.totpAuthUri({ secret, email: req.user.email, issuer: "Arte Canecas" });
    const qrDataUri = await qrcode.toDataURL(uri, { margin: 1, width: 240 });
    res.setHeader("Cache-Control", "no-store");
    res.json({ secret, qrDataUri });
  } catch (err) {
    console.error("Erro ao preparar 2FA:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível preparar a verificação em duas etapas." });
  }
});

app.post("/api/admin/2fa/activate", authLimiter, auth.requireAdmin, async (req, res) => {
  try {
    const code = String(req.body?.code || "").trim();
    const usuario = db.getUserById(req.user.id);
    const secret = usuario?.totp_pendente;
    if(!secret || !usuario.totp_pendente_em || Date.now() - usuario.totp_pendente_em > VALIDADE_TOTP_PENDENTE_MS){
      return res.status(400).json({ error: "O QR Code expirou. Recarregue a página e leia o novo código." });
    }
    if(!auth.verifyTotp(secret, code)){
      return res.status(400).json({ error: "Código incorreto. Confira o app e tente de novo." });
    }
    const recoveryCodes = auth.generateRecoveryCodes();
    const hashes = await auth.hashRecoveryCodes(recoveryCodes);
    const trocou = Boolean(usuario.totp_secret);
    db.setUserTotp(req.user.id, { secret, recoveryJson: JSON.stringify(hashes) });
    db.registrarPassoTotp(req.user.id, auth.passoDoTotp(secret, code));
    db.deleteAllSessionsForUser(req.user.id);
    db.deletePasswordResetsForUser(req.user.id);
    auth.issueSession(res, req.user.id, { req, segundoFator: true });
    eventos.registrar("dois_fatores_trocado", { req, userId: req.user.id, email: req.user.email, detalhes: { trocou } });
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, recoveryCodes });
  } catch (err) {
    console.error("Erro ao ativar 2FA:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível ativar a verificação em duas etapas." });
  }
});

app.post("/api/admin/confirmar", authLimiter, auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  const usuario = db.getUserById(req.user.id);
  const codigo = String(req.body?.code || "").trim();
  const ok = auth.confirmarTotpDaConta(usuario, codigo) || await auth.usarCodigoDeRecuperacao(usuario, codigo);
  if(!ok){
    eventos.registrar("admin_2fa_falhou", { req, userId: req.user.id, email: req.user.email, detalhes: { onde: "confirmar" } });
    return res.status(401).json({ error: "Código incorreto. Confira o app e tente de novo." });
  }
  db.marcarReautenticacao(req.user.sessaoHash);
  eventos.registrar("confirmacao_admin", { req, userId: req.user.id });
  res.json({ ok: true, valePorMinutos: Math.round(auth.CONFIRMACAO_VALE_MS / 60000) });
});

app.get("/api/admin/2fa/status", auth.requireAdmin, (req, res) => {
  const user = db.getUserById(req.user.id);
  res.json({
    enabled: Boolean(user?.totp_secret),
    required: auth.ADMIN_2FA_REQUIRED,
    recoveryCodesLeft: JSON.parse(user?.totp_recovery_json || "[]").length,
  });
});

app.get("/api/admin/eventos", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const dias = Math.min(180, Math.max(1, Number(req.query.dias) || 30));
  res.json({ eventos: eventos.listar({ desde: Date.now() - dias * 86400000, limite: 1000 }) });
});

app.post("/api/admin/derrubar-sessoes", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  const derrubadas = db.apagarTodasAsSessoes(req.user.sessaoHash);
  eventos.registrar("sessoes_derrubadas", { req, detalhes: { quantas: derrubadas, todas: true } });
  res.json({ ok: true, derrubadas });
});

app.get("/api/saude", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    db.lerEstado("saude");
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.get("/api/admin/diagnostico-ip", auth.requireAdmin, auth.requireAdminTwoFactor, noStore, (req, res) => {
  res.json({
    ipVisto: req.ip,
    cadeia: req.ips,
    conexao: req.socket?.remoteAddress || null,
    cabecalhoXff: req.get("x-forwarded-for") || null,
    cabecalhoCloudflare: req.get("cf-connecting-ip") || null,
    confianca: ambiente.descreverConfianca(CONFIANCA_DO_PROXY),
  });
});

app.get("/api/admin/login-attempts", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    db.pruneLoginAttempts(90 * 24 * 60 * 60 * 1000);
    const rows = db.listRecentLoginAttempts({ sinceMs: 7 * 24 * 60 * 60 * 1000, limit: 200 });
    res.json(rows.map(r => ({ email: r.email, ip: r.ip, ok: Boolean(r.ok), at: r.created_at })));
  } catch (err) {
    console.error("Erro ao listar tentativas de login:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível carregar as tentativas de login." });
  }
});

app.get("/api/admin/aviso-de-venda", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    res.json({
      para: process.env.OWNER_EMAIL || null,
      smtpConfigurado: !!(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS),
      ...db.avisosDaLojista(),
      tarefasEm: db.lerEstado("tarefas_periodicas_em")?.updated_at || null,
    });
  } catch (err) {
    console.error("Erro ao ler a situação do aviso de venda:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível conferir o aviso de venda agora." });
  }
});

app.post("/api/admin/aviso-de-venda/testar", auth.requireAdmin, auth.requireAdminTwoFactor, strictLimiter, async (req, res) => {
  const destino = process.env.OWNER_EMAIL;
  if(!destino){
    return res.status(409).json({ error: "Falta cadastrar o seu e-mail na hospedagem. Peça ao Caio." });
  }
  try {
    const quando = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
    await email.sendEmail({
      to: destino,
      subject: "🎀 Teste: é assim que você vai saber de uma venda",
      text: `Se você está lendo isto, o aviso de venda do site está funcionando.\n\nTeste pedido pelo painel em ${quando}.`,
      html: `<p>Se você está lendo isto, o aviso de venda do site está funcionando. 🎀</p><p>Teste pedido pelo painel em ${quando}.</p>`,
    });
    res.json({ ok: true, para: destino });
  } catch (err) {
    console.error("Falha no teste de aviso de venda:", registro.resumoDeErro(err));
    res.status(502).json({ error: `O e-mail não saiu. Avise o Caio. Detalhe para ele: ${err.message || "sem resposta"}` });
  }
});

app.get("/api/admin/avaliacoes", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const overridesMap = getProductOverridesMap();
    res.json({
      pendentes: db.contarAvaliacoesPendentes(),
      avaliacoes: db.listarAvaliacoesPainel().map(r => ({
        id: r.id,
        reference: r.order_reference,
        productId: r.product_id,
        productName: effectiveProduct(r.product_id, overridesMap)?.name || `Produto #${r.product_id}`,
        rating: r.rating,
        comment: r.comment,
        photoUrl: r.photo_id ? `/api/admin/avaliacoes/fotos/${r.photo_id}` : null,
        photoConsentAt: r.photo_consent_at,
        status: r.status,
        firstName: r.customer_first_name,
        city: r.customer_city,
        createdAt: r.created_at,
        publishedAt: r.published_at,
      })),
    });
  } catch (err) {
    console.error("Erro ao listar avaliações:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível carregar as avaliações." });
  }
});

app.get("/api/admin/avaliacoes/fotos/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  if(!ROTA_FOTO_AVALIACAO.test(req.params.id)) return res.status(404).end();
  const foto = db.getReviewPhoto(req.params.id);
  if(!foto) return res.status(404).end();
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("Content-Type", foto.mime_type);
  res.end(Buffer.from(foto.data));
});

app.post("/api/admin/avaliacoes/:id/publicar", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const id = Number(req.params.id);
  if(!Number.isInteger(id)) return res.status(404).json({ error: "Avaliação não encontrada." });
  if(req.body?.semFoto === true) db.tirarFotoDaAvaliacao(id);
  if(!db.mudarStatusAvaliacao(id, "publicada")) return res.status(404).json({ error: "Avaliação não encontrada." });
  res.json({ ok: true });
});

app.post("/api/admin/avaliacoes/:id/ocultar", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const id = Number(req.params.id);
  if(!Number.isInteger(id) || !db.mudarStatusAvaliacao(id, "oculta")){
    return res.status(404).json({ error: "Avaliação não encontrada." });
  }
  res.json({ ok: true });
});

app.delete("/api/admin/avaliacoes/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const id = Number(req.params.id);
  if(!Number.isInteger(id) || !db.excluirAvaliacao(id)){
    return res.status(404).json({ error: "Avaliação não encontrada." });
  }
  res.json({ ok: true });
});

app.get("/api/admin/orders", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const rows = db.listAllOrders();
    const overridesMap = getProductOverridesMap();
    const notas = db.notasPorPedido();
    const diasDeProducao = db.prazoDeProducao() || etapas.PRAZO_PADRAO_DIAS_UTEIS;
    const orders = rows.map(row => {
      const items = JSON.parse(row.items_json).map(item => {
        const { config, ...resto } = itemParaExibir(item, overridesMap);
        return { ...resto, peca: etapas.pecaDoItem(item, overridesMap), temArte: Boolean(config?.personalizacao?.ativa && item.escolhas), temVerso: Boolean(config?.personalizacao?.verso && item.escolhas?.personalizacao?.frase) };
      });
      const etapa = etapas.etapaDoPedido(row);
      const pagoEm = row.status === "pago" ? (row.pago_em || row.created_at) : null;
      const address = JSON.parse(row.address_json);
      const shipping = JSON.parse(row.shipping_json);
      const account = row.user_id ? db.getUserById(row.user_id) : null;
      return {
        reference: row.external_reference,
        status: row.status,
        items,
        customer: {
          nome: address?.nome || null,
          telefone: address?.telefone || null,
          cpf: address?.cpf || null,
          email: account?.email || null,
        },
        address,
        shipping: { name: shipping.name, deliveryTime: shipping.delivery_time, retirada: shipping.service_id === "retirada" },
        trackingCode: row.tracking_code || "",
        rastreioGuardado: row.rastreio_guardado || "",
        temEtiqueta: Boolean(row.melhor_envio_shipment_id),
        temEmail: Boolean(row.customer_email),
        andamento: etapas.andamentoDoPedido(row),
        fulfillmentStatus: row.fulfillment_status || null,
        etapa,
        aprovarArte: etapas.precisaAprovarArte(JSON.parse(row.items_json)),
        pagoEm,
        prazo: pagoEm ? etapas.prazoDoPedido(pagoEm, etapas.diasDeProducaoDoPedido(row, diasDeProducao)) : null,
        regraDesconto: row.regra_desconto || null,
        arteAprovadaEm: row.arte_aprovada_em || null,
        prontoEm: row.pronto_em || null,
        shippedAt: row.shipped_at || null,
        deliveredAt: row.delivered_at || null,
        avisoDePostagem: estadoDoAvisoDePostagem(row.external_reference),
        avaliacao: notas.get(row.external_reference) || null,
        subtotal: row.subtotal,
        discount: row.discount,
        pixDiscount: row.pix_discount || 0,
        paymentMethod: row.payment_method || "card",
        shippingPrice: row.shipping_price,
        total: row.total,
        createdAt: row.created_at,
      };
    });
    const stats = db.getOrderStats();
    res.json({ orders, stats: { totalRevenue: stats.revenue, totalOrders: stats.count }, diasDeProducao });
  } catch (err) {
    console.error("Erro ao listar pedidos (admin):", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível carregar os pedidos agora." });
  }
});

app.get("/api/admin/customers", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const byIdentity = new Map();

    for(const row of db.listAllOrders()){
      const address = JSON.parse(row.address_json);
      const account = row.user_id ? db.getUserById(row.user_id) : null;
      const identity = row.user_id ? `conta:${row.user_id}` : `tel:${row.customer_phone || row.external_reference}`;

      let entry = byIdentity.get(identity);
      if(!entry){
        entry = {
          identity,
          nome: address?.nome || account?.name || "—",
          email: account?.email || null,
          telefone: address?.telefone || account?.phone || null,
          aniversario: account?.birth_date ? account.birth_date.slice(8, 10) + "/" + account.birth_date.slice(5, 7) : null,
          hasAccount: Boolean(row.user_id),
          totalOrders: 0,
          paidOrders: 0,
          totalSpent: 0,
          lastOrderAt: 0,
          orders: [],
        };
        byIdentity.set(identity, entry);
      }

      entry.totalOrders += 1;
      if(row.status === "pago"){
        entry.paidOrders += 1;
        entry.totalSpent += row.total;
      }
      if(row.created_at > entry.lastOrderAt){
        entry.lastOrderAt = row.created_at;
        entry.nome = address?.nome || entry.nome;
        entry.telefone = address?.telefone || entry.telefone;
      }
      if(account?.email) entry.email = account.email;

      entry.orders.push({
        reference: row.external_reference,
        status: row.status,
        total: row.total,
        couponCode: row.coupon_code || null,
        createdAt: row.created_at,
      });
    }

    const customers = [...byIdentity.values()]
      .map(c => ({ ...c, totalSpent: Math.round(c.totalSpent * 100) / 100 }))
      .sort((a, b) => b.totalSpent - a.totalSpent);

    const emailsQueCompraram = new Set(
      customers.filter(c => c.email).map(c => String(c.email).toLowerCase())
    );
    const contas = db.listAccountsForAdmin().map(a => ({
      ...a,
      jaComprou: emailsQueCompraram.has(String(a.email || "").toLowerCase()),
    }));

    res.json({ customers, contas });
  } catch (err) {
    console.error("Erro ao listar clientes (admin):", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível carregar os clientes agora." });
  }
});

app.get("/api/admin/leads", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    res.json({
      subscribers: db.listNewsletterSubscribers().map(s => ({
        email: s.email,
        createdAt: s.created_at,
        unsubscribedAt: s.unsubscribed_at || null,
      })),
      messages: db.listContactMessages().map(m => ({
        id: m.id,
        nome: m.nome,
        telefone: m.telefone,
        ocasiao: m.ocasiao || null,
        mensagem: m.mensagem,
        createdAt: m.created_at,
      })),
    });
  } catch (err) {
    console.error("Erro ao listar contatos (admin):", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível carregar os contatos agora." });
  }
});

app.get("/api/admin/backup", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  if(!backupRemoto.chaveDoBackup()){
    return res.status(409).json({ error: "Falta a chave do backup (BACKUP_ENCRYPTION_KEY) na hospedagem. Peça ao Caio para configurar." });
  }
  try {
    const conteudo = backupRemoto.copiaCifradaDoBanco();
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", `attachment; filename="${backupRemoto.nomeDoArquivo()}"`);
    res.setHeader("Cache-Control", "no-store");
    eventos.registrar("backup_baixado", { req, detalhes: { bytes: conteudo.length } });
    res.send(conteudo);
  } catch (err) {
    console.error("Erro ao gerar backup criptografado:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível gerar o backup agora." });
  }
});

app.get("/api/admin/export.xlsx", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  try {
    const overridesMap = getProductOverridesMap();
    const cpfCompleto = req.query.cpfCompleto === "1";
    const buffer = spreadsheetExport.buildStoreWorkbook({
      resolveProductName: (id) => effectiveProduct(id, overridesMap)?.name || `Produto #${id}`,
      cpfCompleto,
    });
    const stamp = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date());
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="loja-${stamp}.xlsx"`);
    res.setHeader("Cache-Control", "no-store");
    eventos.registrar("export_completo", { req, detalhes: { cpfCompleto } });
    res.send(buffer);
  } catch (err) {
    console.error("Erro ao gerar planilha de exportação (admin):", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível gerar a planilha agora." });
  }
});

function enviarPlanilha(res, nome, buffer){
  const stamp = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${nome}-${stamp}.xlsx"`);
  res.setHeader("Cache-Control", "no-store");
  res.send(buffer);
}

app.get("/api/admin/planilha-producao.xlsx", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const buffer = spreadsheetExport.planilhaDeProducao({
      overridesMap: getProductOverridesMap(),
      diasDeProducao: db.prazoDeProducao() || etapas.PRAZO_PADRAO_DIAS_UTEIS,
    });
    enviarPlanilha(res, "producao", buffer);
  } catch (err) {
    console.error("Erro ao gerar planilha de produção:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível gerar a planilha agora." });
  }
});

app.get("/api/admin/planilha-envios.xlsx", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    enviarPlanilha(res, "envios", spreadsheetExport.planilhaDeEnvios());
  } catch (err) {
    console.error("Erro ao gerar planilha de envios:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível gerar a planilha agora." });
  }
});

app.delete("/api/admin/contact-messages/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || !db.getContactMessage(id)){
      return res.status(404).json({ error: "Mensagem não encontrada." });
    }
    db.deleteContactMessage(id);
    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao apagar mensagem de contato:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível apagar a mensagem agora." });
  }
});

app.patch("/api/admin/orders/:reference/tracking", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const reference = String(req.params.reference || "");
    const trackingCode = String(req.body?.trackingCode || "").trim().slice(0, 60);
    if(!trackingCode){
      return res.status(400).json({ error: "Digite o código de rastreio." });
    }
    const order = db.getOrderByExternalReference(reference);
    if(!order){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    const naFila = salvarRastreioEAvisar(reference, trackingCode);
    res.json({ ok: true, trackingCode });

    entregarEmailDaFila(naFila).catch(() => {});
  } catch (err) {
    console.error("Erro ao salvar código de rastreio:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível salvar o código de rastreio agora." });
  }
});

app.post("/api/admin/orders/:reference/conferir-entrega", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  try {
    const reference = String(req.params.reference || "");
    const order = db.getOrderByExternalReference(reference);
    if(!order){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    if(!order.tracking_code){
      return res.status(409).json({ error: "Este pedido ainda não tem código de rastreio." });
    }
    const { live, shipmentId, descoberto } = await rastreioDoPedido({
      trackingCode: order.tracking_code,
      shipmentId: order.melhor_envio_shipment_id,
    });
    if(descoberto && shipmentId) db.setMelhorEnvioShipmentId(order.external_reference, shipmentId);
    if(!live){
      return res.json({ ok: true, entregue: false, semResposta: true });
    }
    const evento = fecharEntregaPeloRastreio(order, live);
    res.json({
      ok: true,
      entregue: !!evento,
      quando: evento ? rastreio.dataDoEvento(evento) : null,
      ultimoEvento: live.events?.[0]?.description || null,
    });
  } catch (err) {
    console.error("Erro ao conferir entrega no Melhor Envio:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível consultar o Melhor Envio agora." });
  }
});

const CARENCIA_PEDIR_AVALIACAO_MS = 7 * 24 * 60 * 60 * 1000;

function linkDeAvaliacaoDoPedido(reference){
  const token = db.garantirTokenDeAvaliacao(reference);
  return `${CLIENT_ORIGIN}/avaliar.html?pedido=${encodeURIComponent(reference)}#t=${token}`;
}

app.post("/api/admin/orders/:reference/pedir-avaliacao", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  try{
    const reference = String(req.params.reference || "");
    const order = db.getOrderByExternalReference(reference);
    if(!order) return res.status(404).json({ error: "Pedido não encontrado." });
    if(order.status !== "pago"){
      return res.status(409).json({ error: "Só dá para pedir avaliação de pedido pago." });
    }
    if(!order.customer_email){
      return res.status(409).json({ error: "Este pedido não tem e-mail para avisar." });
    }
    if(order.fulfillment_status !== "postado" && order.fulfillment_status !== "entregue"){
      return res.status(409).json({ error: "Poste o pedido antes de pedir a avaliação." });
    }
    if(db.avaliacoesDoPedido(reference).length){
      return res.status(409).json({ error: "Esta cliente já avaliou este pedido." });
    }

    const entregue = order.fulfillment_status === "entregue";
    const kind = entregue ? "pedir_avaliacao" : "confirmar_recebimento";
    const jaEnviado = db.getOutboxEntry(kind, reference);
    if(jaEnviado && Date.now() - (jaEnviado.sent_at || jaEnviado.created_at) < CARENCIA_PEDIR_AVALIACAO_MS){
      return res.status(429).json({ error: "O convite já foi enviado nos últimos 7 dias. Espere um pouco antes de pedir de novo." });
    }

    let endereco = null;
    try { endereco = JSON.parse(order.address_json); } catch {}
    const avaliarUrl = linkDeAvaliacaoDoPedido(reference);
    const conteudo = entregue
      ? email.formatPedirAvaliacaoEmail({ externalReference: reference, address: endereco, avaliarUrl })
      : email.formatConfirmarRecebimentoEmail({ externalReference: reference, address: endereco, avaliarUrl });

    db.deleteOutboxEntry(kind, reference);
    const id = db.enqueueEmail({
      kind,
      toEmail: order.customer_email,
      orderReference: reference,
      subject: conteudo.subject,
      textBody: conteudo.text,
      htmlBody: conteudo.html,
    });
    if(!id) return res.status(500).json({ error: "Não foi possível colocar o convite na fila." });
    await entregarEmailDaFila(id);
    res.json({ ok: true, entregue });
  }catch(err){
    console.error("Erro ao pedir avaliação:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível pedir a avaliação agora." });
  }
});

app.post("/api/admin/orders/:reference/avisar-postagem", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  try {
    const reference = String(req.params.reference || "");
    const order = db.getOrderByExternalReference(reference);
    if(!order){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    if(!order.tracking_code){
      return res.status(409).json({ error: "Este pedido ainda não tem código de rastreio." });
    }
    if(!order.customer_email){
      return res.status(409).json({ error: "Este pedido não tem e-mail para avisar." });
    }
    db.deleteOutboxEntry("pedido_postado", reference);
    await entregarEmailDaFila(salvarRastreioEAvisar(reference, order.tracking_code));
    res.json({ ok: true, aviso: estadoDoAvisoDePostagem(reference) });
  } catch (err) {
    console.error("Erro ao reenviar aviso de postagem:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível reenviar o aviso agora." });
  }
});

function avancarEtapa(acao){
  return (req, res) => {
    try {
      const reference = String(req.params.reference || "");
      const order = db.getOrderByExternalReference(reference);
      if(!order){
        return res.status(404).json({ error: "Pedido não encontrado." });
      }
      if(order.status !== "pago"){
        return res.status(409).json({ error: "Só pedidos pagos entram na produção." });
      }
      if(["postado", "entregue"].includes(order.fulfillment_status)){
        return res.status(409).json({ error: "Este pedido já saiu da produção." });
      }
      acao(reference);
      const atualizado = db.getOrderByExternalReference(reference);
      res.json({ ok: true, etapa: etapas.etapaDoPedido(atualizado) });
    } catch (err) {
      console.error("Erro ao avançar a etapa do pedido:", registro.resumoDeErro(err));
      res.status(500).json({ error: "Não foi possível salvar a etapa agora." });
    }
  };
}

app.post("/api/admin/orders/:reference/arte-aprovada", auth.requireAdmin, auth.requireAdminTwoFactor, avancarEtapa(db.marcarArteAprovada));
app.post("/api/admin/orders/:reference/pronto", auth.requireAdmin, auth.requireAdminTwoFactor, avancarEtapa(db.marcarPronto));

function pedidoPago(req, res){
  const order = db.getOrderByExternalReference(String(req.params.reference || ""));
  if(!order){ res.status(404).json({ error: "Pedido não encontrado." }); return null; }
  if(order.status !== "pago"){ res.status(409).json({ error: "Este pedido ainda não foi pago." }); return null; }
  return order;
}

function mudarAndamento(reference, mudanca){
  const andamento = { ...etapas.andamentoDoPedido(db.getOrderByExternalReference(reference)), ...mudanca };
  db.gravarAndamento(reference, andamento);
  return andamento;
}

app.patch("/api/admin/orders/:reference/andamento", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const order = pedidoPago(req, res);
    if(!order) return;
    if(["enviado", "entregue"].includes(etapas.etapaDoPedido(order))){
      return res.status(409).json({ error: "Este pedido já saiu da produção." });
    }
    const { peca, pronta, marco, feito } = req.body || {};
    if(marco !== undefined){
      if(!etapas.MARCOS.includes(marco) || typeof feito !== "boolean") return res.status(400).json({ error: "Passo desconhecido." });
      return res.json({ ok: true, andamento: mudarAndamento(order.external_reference, { [marco]: feito }) });
    }
    if(!Number.isInteger(peca) || !etapas.itensDoPedido(order)[peca] || typeof pronta !== "boolean"){
      return res.status(400).json({ error: "Esta peça não está no pedido." });
    }
    const prontas = new Set(etapas.andamentoDoPedido(order).prontas);
    prontas[pronta ? "add" : "delete"](peca);
    res.json({ ok: true, andamento: mudarAndamento(order.external_reference, { prontas: [...prontas].sort((a, b) => a - b) }) });
  } catch (err) {
    console.error("Erro ao salvar o andamento do pedido:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível salvar agora. Tente de novo." });
  }
});

app.post("/api/admin/orders/:reference/voltar-etapa", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const order = pedidoPago(req, res);
    if(!order) return;
    const reference = order.external_reference;
    const de = etapas.etapaDoPedido(order);
    const para = etapas.etapaAnterior(order);
    if(req.body?.de !== de) return res.status(409).json({ error: "Este pedido já mudou de etapa. A lista foi atualizada.", etapa: de });
    if(!para) return res.status(409).json({ error: "Este pedido já está na primeira etapa." });
    if(order.melhor_envio_shipment_id && req.body?.confirmado !== true){
      return res.status(409).json({ error: "A etiqueta deste pedido já foi paga. Ela continua guardada.", temEtiqueta: true });
    }
    if(de === "enviado") mudarAndamento(reference, { avisado: order.tracking_code || "" });
    if(de === "pronto") mudarAndamento(reference, { conferiu: false });
    db.voltarEtapa(reference, para);
    eventos.registrar("etapa_voltada", { req, pedido: reference, detalhes: { de, para } });
    res.json({ ok: true, etapa: para });
  } catch (err) {
    console.error("Erro ao voltar a etapa do pedido:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível voltar a etapa agora. Tente de novo." });
  }
});

function pedidoParaEnviar(req, res){
  const order = pedidoPago(req, res);
  if(!order) return null;
  if(ehRetirada(order)){ res.status(409).json({ error: "Este pedido é para retirar. Não precisa de envio." }); return null; }
  if(["enviado", "entregue"].includes(etapas.etapaDoPedido(order))){ res.status(409).json({ error: "Este pedido já foi postado." }); return null; }
  return order;
}

const codigoDeRastreio = valor => String(valor || "").trim().toUpperCase().slice(0, 60);

app.put("/api/admin/orders/:reference/rastreio-guardado", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const order = pedidoParaEnviar(req, res);
    if(!order) return;
    const codigo = codigoDeRastreio(req.body?.codigo);
    if(!codigo) return res.status(400).json({ error: "Digite o código de rastreio." });
    db.guardarRastreio(order.external_reference, codigo);
    res.json({ ok: true, rastreioGuardado: codigo });
  } catch (err) {
    console.error("Erro ao guardar o rastreio:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível guardar o código agora. Tente de novo." });
  }
});

app.post("/api/admin/orders/:reference/postei", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  try {
    let order = pedidoPago(req, res);
    if(!order) return;
    const reference = order.external_reference;
    const codigo = codigoDeRastreio(req.body?.codigo) || order.rastreio_guardado || await rastreioDoEnvio(order.melhor_envio_shipment_id);
    order = db.getOrderByExternalReference(reference);
    const etapa = etapas.etapaDoPedido(order);
    if(etapa === "enviado") return res.json({ ok: true, jaEstava: true, etapa });
    if(etapa !== "pronto" || ehRetirada(order)) return res.status(409).json({ error: "Este pedido não está na etapa de embalar.", etapa });
    if(!codigo) return res.status(409).json({ error: "Falta o código de rastreio. Ele fica no recibo dos Correios.", precisaRastreio: true });
    const { avisado } = etapas.andamentoDoPedido(order);
    if(avisado === codigo){
      db.updateOrderTracking(reference, codigo);
      return res.json({ ok: true, etapa: "enviado", avisou: false });
    }
    if(avisado) db.deleteOutboxEntry("pedido_postado", reference);
    const naFila = salvarRastreioEAvisar(reference, codigo);
    mudarAndamento(reference, { avisado: codigo });
    res.json({ ok: true, etapa: "enviado", avisou: Boolean(naFila) });
    entregarEmailDaFila(naFila).catch(() => {});
  } catch (err) {
    console.error("Erro ao marcar o pedido como postado:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível marcar como postado agora. Tente de novo." });
  }
});

app.get("/api/admin/orders/:reference/frete-atual", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  const order = pedidoParaEnviar(req, res);
  if(!order) return;
  try {
    const endereco = JSON.parse(order.address_json);
    const envio = JSON.parse(order.shipping_json);
    const opcoes = await quoteShipping(endereco.cep, itensDaEtiqueta({ items: JSON.parse(order.items_json) }));
    const opcao = opcoes.find(o => String(o.service_id) === String(envio.service_id));
    if(!opcao) return res.status(409).json({ error: "O Melhor Envio não está oferecendo este frete agora. Tente mais tarde ou poste no balcão e cole o rastreio.", titulo: "Frete indisponível" });
    res.json({ preco: opcao.price, nome: opcao.name, pagoPelaCliente: order.shipping_price });
  } catch (err) {
    console.error("Erro ao consultar o preço da etiqueta:", registro.resumoDeErro(err));
    const { titulo, texto, motivo } = explicarErro(err);
    res.status(502).json({ error: texto, titulo, motivo });
  }
});

app.post("/api/admin/orders/:reference/etiqueta", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  const order = pedidoPago(req, res);
  if(!order) return;
  const reference = order.external_reference;
  const id = order.melhor_envio_shipment_id;
  if(!id) return res.status(409).json({ error: "Este pedido ainda não tem etiqueta." });
  try {
    const envio = await meFetch(`/api/v2/me/orders/${encodeURIComponent(id)}`, { timeoutMs: 15000 });
    const naoPaga = envio?.status === "pending" && !envio.paid_at;
    if(naoPaga || envio?.status === "canceled"){
      if(naoPaga) await tirarDoCarrinho(id);
      db.setMelhorEnvioShipmentId(reference, null);
      db.soltarEtiqueta(reference);
      db.guardarRastreio(reference, null);
      return res.status(409).json({ titulo: naoPaga ? "A compra não foi concluída" : "Esta etiqueta foi cancelada", error: naoPaga ? "Nada foi cobrado. Compre a etiqueta de novo." : "Ela foi cancelada no Melhor Envio. Compre outra para enviar este pedido.", semEtiqueta: true });
    }
    if(envio && !envio.generated_at) await gerarEtiquetaComprada(id);
    const { url } = await meFetch("/api/v2/me/shipment/print", { method: "POST", timeoutMs: 30000, body: { mode: "public", orders: [id] } });
    if(!/^https?:\/\//.test(url || "")) throw new Error("Melhor Envio não devolveu o endereço da etiqueta.");
    if(!order.rastreio_guardado){
      const codigo = envio?.tracking || await rastreioDoEnvio(id);
      if(codigo) db.guardarRastreio(reference, codigo);
    }
    const andamento = mudarAndamento(reference, { imprimiu: true });
    res.json({ ok: true, url, andamento, rastreioGuardado: db.getOrderByExternalReference(reference).rastreio_guardado || "" });
  } catch (err) {
    console.error("Erro ao abrir a etiqueta:", registro.resumoDeErro(err));
    res.status(502).json({ titulo: "A etiqueta não abriu", error: "Ela continua guardada no Melhor Envio. Espere um minuto e tente de novo. Se não abrir, imprima pelo site do Melhor Envio." });
  }
});

app.patch("/api/admin/orders/:reference/delivered", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const reference = String(req.params.reference || "");
    const order = db.getOrderByExternalReference(reference);
    if(!order){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    const retirada = ehRetirada(order);
    if(retirada ? (order.status !== "pago" || order.fulfillment_status === "entregue") : order.fulfillment_status !== "postado"){
      return res.status(409).json({ error: retirada ? "Só é possível marcar como retirado um pedido pago." : "Só é possível marcar como entregue um pedido já postado." });
    }
    db.markOrderDelivered(reference);
    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao marcar pedido como entregue:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível marcar o pedido como entregue agora." });
  }
});

app.get("/api/instagram/feed", async (req, res) => {
  res.setHeader("Cache-Control", "public, max-age=300");
  try {
    const feed = await instagram.getInstagramFeed();
    res.json(feed);
  } catch (err) {
    console.error("[instagram] erro inesperado na rota /api/instagram/feed:", registro.resumoDeErro(err));
    res.json({ available: false });
  }
});

app.post("/api/admin/instagram/reconnect", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, async (req, res) => {
  instagram.resetToken();
  const resultado = await instagram.testConnection();
  res.json(resultado);
});

function produtoParaApi(id, p){
  return {
    id, name: p.name, price: p.price, photoUrl: p.photoUrl, photos: p.photos,
    category: p.category, badges: p.badges, soldOut: p.soldOut, description: p.description,
    hidden: p.hidden, config: p.config, slug: produtoUrl.caminhoDoProduto(id, p.name),
  };
}

app.get("/api/products", (req, res) => {
  res.setHeader("Cache-Control", "no-cache");
  const overridesMap = getProductOverridesMap();
  const products = getAllProductIds()
    .map(id => ({ id, p: effectiveProduct(id, overridesMap) }))
    .filter(({ p }) => !p.hidden)
    .map(({ id, p }) => produtoParaApi(id, p));
  res.json({ products, categories: getAllCategories(), paymentRules: pricing.PAYMENT_RULES, prazoProducao: db.prazoDeProducao() });
});

app.get("/api/admin/products", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const overridesMap = getProductOverridesMap();
  const products = getAllProductIds().map(id => produtoParaApi(id, effectiveProduct(id, overridesMap)));
  res.json({
    products, categories: getAllCategories(), availableBadges: PRODUCT_BADGES,
    moldes: regras.MOLDES, letras: regras.LETRAS, artes: regras.ARTES, camposTexto: regras.CAMPOS_TEXTO,
    prazoProducao: db.prazoDeProducao(),
    freteGratisAcima: db.freteGratisAcima(),
    regraDesconto: db.regraDeDesconto(), regrasDeDesconto: pricing.REGRAS_DE_DESCONTO,
    gabaritoEm: db.categoriasComGabarito(), coresTexto: regras.CORES_DO_TEXTO,
  });
});

app.put("/api/admin/regra-desconto", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const regra = String(req.body?.regra || "");
  if(pricing.regraDeDesconto(regra) !== regra) return res.status(400).json({ error: "Escolha uma das regras de desconto." });
  db.definirRegraDeDesconto(regra);
  invalidarPaginasDaLoja();
  res.json({ regraDesconto: db.regraDeDesconto() });
});

app.put("/api/admin/gabarito-categorias", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const pedidas = req.body?.categorias;
  if(pedidas !== null && (!Array.isArray(pedidas) || pedidas.some(slug => !isValidCategorySlug(String(slug))))){
    return res.status(400).json({ error: "Escolha categorias que existem na loja." });
  }
  db.definirCategoriasComGabarito(pedidas && [...new Set(pedidas.map(String))]);
  invalidarPaginasDaLoja();
  res.json({ gabaritoEm: db.categoriasComGabarito() });
});

app.put("/api/admin/prazo-producao", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const bruto = req.body?.dias;
  const dias = bruto === null || bruto === "" ? null : Number(bruto);
  if(dias !== null && (!Number.isInteger(dias) || dias < 1 || dias > 90)){
    return res.status(400).json({ error: "Prazo de produção: use um número de 1 a 90 dias úteis, ou deixe em branco." });
  }
  db.definirPrazoDeProducao(dias);
  invalidarPaginasDaLoja();
  res.json({ prazoProducao: db.prazoDeProducao() });
});

app.put("/api/admin/frete-gratis", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const valor = freteGratis.valorValido(req.body?.valor);
  if(valor === undefined){
    return res.status(400).json({ error: "Frete grátis: use um valor em reais (ex.: 150) ou deixe em branco para desligar." });
  }
  db.definirFreteGratisAcima(valor);
  invalidarPaginasDaLoja();
  res.json({ freteGratisAcima: db.freteGratisAcima() });
});

function configDoPainel(bruta){
  if(!bruta || typeof bruta !== "object") throw { status: 400, message: "Configuração do produto inválida." };
  const config = regras.normalizarConfig(bruta);
  const invalidas = config.categorias.filter(slug => !isValidCategorySlug(slug));
  if(invalidas.length) throw { status: 400, message: `Categoria inválida: ${invalidas[0]}.` };
  if(config.moldeFoto?.foto && !isValidPhotoUrl(config.moldeFoto.foto)) throw { status: 400, message: "Foto do molde inválida." };
  return config;
}

app.put("/api/admin/products/order", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const ids = req.body?.ids;
    if(!Array.isArray(ids) || ids.length === 0){
      return res.status(400).json({ error: "Envie a lista de produtos na ordem desejada." });
    }
    const numericIds = ids.map(Number);
    if(numericIds.some(id => !Number.isInteger(id))){
      return res.status(400).json({ error: "Lista de produtos inválida." });
    }
    if(new Set(numericIds).size !== numericIds.length){
      return res.status(400).json({ error: "Lista de produtos com itens repetidos." });
    }
    const atuais = getAllProductIds();
    const mesmoConjunto = numericIds.length === atuais.length
      && numericIds.every(id => atuais.includes(id));
    if(!mesmoConjunto){
      return res.status(409).json({ error: "A lista de produtos mudou. Recarregue a página e ordene de novo." });
    }

    const customIds = numericIds.filter(id => id >= CUSTOM_PRODUCT_ID_START);
    db.setProductsOrder(numericIds, customIds);
    res.json({ ok: true, ids: getAllProductIds() });
  } catch (err) {
    console.error("Erro ao salvar a ordem dos produtos:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível salvar a ordem agora." });
  }
});

function isValidProductPrice(v){
  return typeof v === "number" && Number.isFinite(v) && v > 0 && v < 100000;
}
const PROVISORIA_PATTERN = /^\/img\/provisorias\/[\w-]+\.(jpe?g|png|webp)$/;
const LOCAL_UPLOAD_PATTERN = /^\/img\/products\/produto-\d+-\d+\.(jpe?g|png|webp|gif)$/;
const PHOTO_ROUTE_PATTERN = /^\/api\/products\/photos\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function isValidPhotoUrl(v){
  if(!v) return true;
  if(typeof v !== "string" || v.length > 2000) return false;
  if(LOCAL_UPLOAD_PATTERN.test(v) || PHOTO_ROUTE_PATTERN.test(v) || PROVISORIA_PATTERN.test(v)) return true;
  try{
    const parsed = new URL(v);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  }catch{
    return false;
  }
}
function isValidBadges(v){
  if(!Array.isArray(v)) return false;
  if(v.length > PRODUCT_BADGES.length) return false;
  return v.every(b => PRODUCT_BADGES.includes(b)) && new Set(v).size === v.length;
}
const MAX_PRODUCT_PHOTOS = 8;
function isValidPhotos(v){
  if(!Array.isArray(v)) return false;
  if(v.length > MAX_PRODUCT_PHOTOS) return false;
  return v.every(url => typeof url === "string" && url && isValidPhotoUrl(url)) && new Set(v).size === v.length;
}
function productExists(id){
  if(!Number.isInteger(id)) return false;
  return id >= CUSTOM_PRODUCT_ID_START ? Boolean(db.getCustomProduct(id)) : Boolean(PRODUCTS[id]);
}

app.post("/api/admin/products", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const body = req.body || {};

    const name = String(body.name || "").trim();
    if(name.length < 2 || name.length > 120){
      return res.status(400).json({ error: "Nome precisa ter entre 2 e 120 caracteres." });
    }
    const price = Number(body.price);
    if(!isValidProductPrice(price)){
      return res.status(400).json({ error: "Preço inválido. Use um valor entre R$ 0,01 e R$ 99.999,99." });
    }
    const category = body.category ? String(body.category).trim() : "";
    if(category && !isValidCategorySlug(category)){
      return res.status(400).json({ error: "Categoria inválida." });
    }
    let config;
    try {
      config = configDoPainel(body.config || configPadrao(category));
    } catch (erro) {
      return res.status(erro.status || 400).json({ error: erro.message });
    }
    const weight = config.peso;
    const width = config.caixa.largura, height = config.caixa.altura, length = config.caixa.comprimento;
    const badges = "badges" in body ? body.badges : [];
    if(!isValidBadges(badges)){
      return res.status(400).json({ error: "Selo de destaque inválido." });
    }
    const description = body.description ? String(body.description).trim() : "";
    if(description.length > 500){
      return res.status(400).json({ error: "Descrição muito longa (máximo 500 caracteres)." });
    }

    const created = db.insertCustomProduct({
      startAt: CUSTOM_PRODUCT_ID_START, name, price: Math.round(price * 100) / 100,
      weight, width, height, length, category: config.categorias[0] || null, badges, description: description || null, caixa: "padrao", config,
    });
    invalidarPaginasDaLoja();
    res.status(201).json(produtoParaApi(created.id, effectiveProduct(created.id, getProductOverridesMap())));
  } catch (err) {
    console.error("Erro ao criar produto:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível criar o produto agora." });
  }
});

app.patch("/api/admin/products/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const id = Number(req.params.id);
    if(!productExists(id)){
      return res.status(404).json({ error: "Produto não encontrado." });
    }

    const body = req.body || {};
    const fields = {};
    const fotosParaApagar = [];

    if("name" in body){
      const name = String(body.name || "").trim();
      if(name.length < 2 || name.length > 120){
        return res.status(400).json({ error: "Nome precisa ter entre 2 e 120 caracteres." });
      }
      fields.name = name;
    }
    if("price" in body){
      const price = Number(body.price);
      if(!isValidProductPrice(price)){
        return res.status(400).json({ error: "Preço inválido. Use um valor entre R$ 0,01 e R$ 99.999,99." });
      }
      fields.price = Math.round(price * 100) / 100;
    }
    if("photoUrl" in body){
      const photoUrl = body.photoUrl ? String(body.photoUrl).trim() : "";
      if(!isValidPhotoUrl(photoUrl)){
        return res.status(400).json({ error: "URL da foto inválida. Use um link http(s) ou deixe em branco." });
      }
      const previousPhotoUrl = effectiveProduct(id, getProductOverridesMap())?.photoUrl;
      if(previousPhotoUrl && previousPhotoUrl !== (photoUrl || null)){
        fotosParaApagar.push(previousPhotoUrl);
      }
      fields.photoUrl = photoUrl || null;
    }
    if("category" in body){
      const category = body.category ? String(body.category).trim() : "";
      if(category && !isValidCategorySlug(category)){
        return res.status(400).json({ error: "Categoria inválida." });
      }
      fields.category = category || null;
      if(!("config" in body)){
        const atual = effectiveProduct(id, getProductOverridesMap()).config;
        fields.config = regras.normalizarConfig({ ...atual, categorias: category ? [category, ...atual.categorias.filter(c => c !== category)] : atual.categorias.slice(1) });
      }
    }
    if("badges" in body){
      if(!isValidBadges(body.badges)){
        return res.status(400).json({ error: "Selo de destaque inválido." });
      }
      fields.badges = body.badges;
    }
    if("photos" in body){
      if(!isValidPhotos(body.photos)){
        return res.status(400).json({ error: `Lista de fotos inválida. Envie até ${MAX_PRODUCT_PHOTOS} fotos, sem repetir.` });
      }
      const previousPhotos = effectiveProduct(id, getProductOverridesMap())?.photos || [];
      const nextPhotosSet = new Set(body.photos);
      for(const oldUrl of previousPhotos){
        if(!nextPhotosSet.has(oldUrl)) fotosParaApagar.push(oldUrl);
      }
      fields.photos = body.photos;
    }
    if("description" in body){
      const description = body.description ? String(body.description).trim() : "";
      if(description.length > 500){
        return res.status(400).json({ error: "Descrição muito longa (máximo 500 caracteres)." });
      }
      fields.description = description || null;
    }
    if("hidden" in body){
      fields.hidden = Boolean(body.hidden);
    }
    if("config" in body){
      try {
        fields.config = configDoPainel(body.config);
      } catch (erro) {
        return res.status(erro.status || 400).json({ error: erro.message });
      }
      fields.category = fields.config.categorias[0] || null;
    }
    if("soldOut" in body){
      fields.soldOut = Boolean(body.soldOut);
    }

    if(Object.keys(fields).length === 0){
      return res.status(400).json({ error: "Nada para salvar." });
    }

    if(id >= CUSTOM_PRODUCT_ID_START) db.updateCustomProduct(id, fields);
    else db.upsertProductOverride(id, fields);
    fotosParaApagar.forEach(deleteOldLocalPhoto);

    invalidarPaginasDaLoja();
    res.json(produtoParaApi(id, effectiveProduct(id, getProductOverridesMap())));
  } catch (err) {
    console.error("Erro ao atualizar produto:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível salvar o produto agora." });
  }
});

app.delete("/api/admin/products/:id", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  try {
    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id < CUSTOM_PRODUCT_ID_START){
      return res.status(400).json({
        error: "Este produto faz parte do catálogo fixo e não pode ser excluído — edite-o ou peça para removê-lo do código.",
      });
    }
    const product = db.getCustomProduct(id);
    if(!product){
      return res.status(404).json({ error: "Produto não encontrado." });
    }
    const fotos = [product.photo_url, ...(effectiveProduct(id, getProductOverridesMap())?.photos || [])];
    db.deleteCustomProduct(id);
    new Set(fotos).forEach(deleteOldLocalPhoto);
    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao apagar produto:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível apagar o produto agora." });
  }
});

app.post("/api/admin/products/:id/photo", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const id = Number(req.params.id);
  if(!productExists(id)){
    return res.status(404).json({ error: "Produto não encontrado." });
  }
  productPhotoUpload.single("photo")(req, res, async (err) => {
    if(err instanceof multer.MulterError){
      if(err.code === "LIMIT_FILE_SIZE"){
        return res.status(413).json({ error: "Imagem muito grande. O limite é 4MB." });
      }
      return res.status(400).json({ error: "Não foi possível enviar a imagem." });
    }
    if(err){
      console.error("Erro no upload de foto:", registro.resumoDeErro(err));
      return res.status(500).json({ error: "Não foi possível enviar a imagem agora." });
    }
    if(!req.file){
      return res.status(400).json({ error: "Envie um arquivo de imagem (JPEG, PNG, WEBP ou GIF)." });
    }
    try{
      const compressed = await sharp(req.file.buffer, filaDeImagens.OPCOES_DE_ENTRADA)
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 80, mozjpeg: true })
        .toBuffer();
      const photoId = randomUUID();
      db.insertProductPhoto(photoId, "image/jpeg", compressed);
      res.status(201).json({ photoUrl: `/api/products/photos/${photoId}` });
    }catch(procErr){
      console.error("Erro ao processar imagem de produto:", registro.resumoDeErro(procErr));
      res.status(500).json({ error: "Não foi possível processar a imagem enviada." });
    }
  });
});

const FORMATOS_DE_FOTO_ACEITOS = new Set(["jpeg", "png", "webp", "heif"]);
const LIMITE_FOTO_PERSONALIZACAO = 15 * 1024 * 1024;
const COTA_DE_FOTOS_SOLTAS = Number(process.env.COTA_FOTOS_SOLTAS_MB || 300) * 1024 * 1024;
let ultimaLimpezaDeFotos = 0;
function limparFotosVencidasDeVezEmQuando(){
  if(Date.now() - ultimaLimpezaDeFotos < 10 * 60 * 1000) return;
  ultimaLimpezaDeFotos = Date.now();
  try { db.apagarFotosPersonalizacaoVencidas(); } catch (err) { console.error("Não deu para limpar fotos vencidas:", registro.resumoDeErro(err)); }
}
const uploadPersonalizacao = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITE_FOTO_PERSONALIZACAO, files: 1 },
});
const uploadPersonalizacaoLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, handler: sendTooManyRequests });
const uploadPersonalizacaoDiaLimiter = rateLimit({ windowMs: 24 * 60 * 60 * 1000, max: 40, handler: sendTooManyRequests });
const ID_FOTO_PERSONALIZACAO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

app.post("/api/personalizacao/fotos", uploadPersonalizacaoLimiter, uploadPersonalizacaoDiaLimiter, (req, res, next) => {
  limparFotosVencidasDeVezEmQuando();
  if(db.bytesDeFotosSoltas() > COTA_DE_FOTOS_SOLTAS){
    eventos.registrar("upload_quota", { req });
    res.setHeader("Retry-After", "600");
    return res.status(503).json({ error: "Muita gente enviando fotos agora. Tente de novo em alguns minutos." });
  }
  next();
}, (req, res) => {
  uploadPersonalizacao.single("foto")(req, res, async (err) => {
    if(err instanceof multer.MulterError){
      if(err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "Foto muito grande. O limite é 15 MB por foto." });
      return res.status(400).json({ error: "Não foi possível enviar a foto." });
    }
    if(err){
      console.error("Erro no envio de foto de personalização:", registro.resumoDeErro(err));
      return res.status(500).json({ error: "Não foi possível enviar a foto agora." });
    }
    if(!req.file) return res.status(400).json({ error: "Escolha uma foto para enviar." });
    let meta;
    try {
      meta = await sharp(req.file.buffer, filaDeImagens.OPCOES_DE_ENTRADA).metadata();
    } catch {
      return res.status(415).json({ error: "Esse arquivo não é uma foto que a gente consiga abrir. Envie JPG ou PNG." });
    }
    if(!FORMATOS_DE_FOTO_ACEITOS.has(meta.format)){
      return res.status(415).json({ error: "Formato não aceito. Envie JPG, PNG, WEBP ou HEIC." });
    }
    if(!meta.width || !meta.height || meta.width * meta.height > filaDeImagens.LIMITE_DE_PIXELS){
      return res.status(415).json({ error: "Foto com tamanho fora do comum. Envie outra." });
    }
    try {
      const { original, miniatura } = await filaDeImagens.comVaga(async () => {
        const original = await sharp(req.file.buffer, filaDeImagens.OPCOES_DE_ENTRADA)
          .rotate()
          .resize({ width: 3000, height: 3000, fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 90, mozjpeg: true })
          .toBuffer({ resolveWithObject: true });
        const miniatura = await sharp(original.data)
          .resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer();
        return { original, miniatura };
      });
      const id = randomUUID();
      const chave = crypto.randomBytes(16).toString("hex");
      db.inserirFotoPersonalizacao({
        id, chaveHash: hashDaChave(chave), mimeType: "image/jpeg",
        data: original.data, miniatura, largura: original.info.width, altura: original.info.height,
      });
      res.status(201).json({ id, chave, largura: original.info.width, altura: original.info.height });
    } catch (procErr) {
      if(procErr?.codigo === "fila_cheia"){
        res.setHeader("Retry-After", "20");
        return res.status(503).json({ error: "Muitas fotos sendo preparadas agora. Tente de novo em alguns segundos." });
      }
      console.error("Erro ao processar foto de personalização:", registro.resumoDeErro(procErr));
      res.status(500).json({ error: "Não foi possível preparar a foto. Tente outra." });
    }
  });
});

function podeVerFotoDePersonalizacao(req, linha){
  if(req.user?.adminVerificado) return true;
  const chave = String(req.query.chave || "");
  if(/^[0-9a-f]{32}$/.test(chave) && hashDaChave(chave) === linha.chave_hash) return true;
  if(req.user && linha.pedido){
    const pedido = db.getOrderByExternalReference(linha.pedido);
    if(pedido && pedido.user_id === req.user.id) return true;
  }
  return false;
}

app.get("/api/personalizacao/fotos/:id", (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  if(!ID_FOTO_PERSONALIZACAO.test(req.params.id)) return res.status(404).json({ error: "Foto não encontrada." });
  const linha = db.lerFotoPersonalizacao(req.params.id);
  if(!linha || !podeVerFotoDePersonalizacao(req, linha)) return res.status(404).json({ error: "Foto não encontrada." });
  const original = req.query.tamanho === "original";
  res.setHeader("Content-Type", original ? linha.mime_type : "image/webp");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if(original && req.query.baixar === "1"){
    res.setHeader("Content-Disposition", `attachment; filename="foto-${linha.id.slice(0, 8)}.jpg"`);
  }
  res.send(Buffer.from(original ? linha.data : linha.miniatura));
});

function estampaPropriaDoItem(config, escolhas, pedido, paraProducao){
  const propria = escolhas?.personalizacao?.estampaPropria;
  if(!propria) return null;
  const foto = propria.foto ? db.lerFotoPersonalizacao(propria.foto.id) : null;
  const fotoValida = foto && foto.pedido === pedido ? foto : null;
  const medida = regras.medidaDaPeca(config, escolhas);
  if(propria.tipo === "imagem"){
    if(!fotoValida) return null;
    const dados = paraProducao ? fotoValida.data : fotoValida.miniatura;
    const mime = paraProducao ? fotoValida.mime_type : "image/webp";
    if(paraProducao) return { mime, data: dados };
    return { id: "propria", nome: "Imagem enviada", colecao: "", preco: 0, proporcao: medida.largura / medida.altura, miniatura: "", textura: `data:${mime};base64,${Buffer.from(dados).toString("base64")}` };
  }
  const href = fotoValida ? `data:${paraProducao ? fotoValida.mime_type : "image/webp"};base64,${Buffer.from(paraProducao ? fotoValida.data : fotoValida.miniatura).toString("base64")}` : null;
  if(paraProducao) return { svg: estampaPropria.conteudoDoPadrao(propria, medida.largura, medida.altura, href, "EstampaPropria") };
  return { id: "propria", nome: "Estampa própria", colecao: "", preco: 0, proporcao: medida.largura / medida.altura, miniatura: "", textura: estampaPropria.comoDataUrl(estampaPropria.svgDoPadrao(propria, medida.largura, medida.altura, href)) };
}

function estampaDoItem(escolhas, tamanho, bruta = false){
  const id = escolhas?.personalizacao?.estampa;
  if(!id || !ID_DA_ESTAMPA.test(String(id))) return null;
  const meta = db.lerEstampa(id);
  const imagem = db.imagemDaEstampa(id, tamanho);
  if(!meta || !imagem) return null;
  if(bruta) return imagem;
  return { ...estampas.estampaPublica(meta), textura: `data:${imagem.mime};base64,${Buffer.from(imagem.data).toString("base64")}` };
}

function fotosDoItem(pedido, item, original){
  const fotos = {};
  for(const id of item.fotos){
    const linha = db.lerFotoPersonalizacao(id);
    if(!linha || linha.pedido !== pedido.external_reference) continue;
    fotos[id] = original
      ? `data:${linha.mime_type};base64,${Buffer.from(linha.data).toString("base64")}`
      : `data:image/webp;base64,${Buffer.from(linha.miniatura).toString("base64")}`;
  }
  return fotos;
}

function estampaDaPreviaDoItem(pedido, item){
  return estampaDoItem(item.escolhas, "textura") || estampaPropriaDoItem(item.config, item.escolhas, pedido.external_reference, false);
}

function mandarCena(res, peca){
  const html = lojaSsr.cenaDoItem(peca);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Content-Security-Policy", "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'");
  res.send(html);
}

app.get("/api/admin/products/:id/cena.html", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const id = Number(req.params.id);
  if(!productExists(id)) return res.status(404).json({ error: "Produto não encontrado." });
  const { name: nome, config } = effectiveProduct(id, getProductOverridesMap());
  try {
    mandarCena(res, { nome, config, escolhas: regras.escolhasPadrao({ config }), cena: req.query.cena, fotos: {} });
  } catch (err) {
    console.error("Erro ao montar a imagem do produto:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível montar a imagem agora." });
  }
});

function mandarCenaDoItem(req, res, pedido){
  const bruto = pedido && etapas.itensDoPedido(pedido)[Number(req.params.indice)];
  if(!bruto) return res.status(404).json({ error: "Item não encontrado." });
  const item = itemParaExibir(bruto, getProductOverridesMap());
  if(!item.config) return res.status(404).json({ error: "Este item não tem imagem." });
  try {
    item.escolhas ||= regras.escolhasPadrao({ config: item.config });
    mandarCena(res, { nome: item.name, config: item.config, escolhas: item.escolhas, lado: req.query.lado, cena: req.query.cena, fotos: fotosDoItem(pedido, item, false), estampa: estampaDaPreviaDoItem(pedido, item) });
  } catch (err) {
    console.error("Erro ao montar a imagem da peça:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível montar a imagem agora." });
  }
}

app.get("/api/admin/pedidos/:reference/itens/:indice/cena.html", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  mandarCenaDoItem(req, res, db.getOrderByExternalReference(String(req.params.reference || "")));
});

app.get("/api/orders/:reference/itens/:indice/cena.html", statusPollLimiter, auth.requireAuth, (req, res) => {
  const pedido = db.getOrderByExternalReference(String(req.params.reference || ""));
  mandarCenaDoItem(req, res, pedido?.user_id === req.user.id ? pedido : null);
});

app.get("/api/avaliar/:reference/itens/:indice/cena.html", statusPollLimiter, (req, res) => {
  mandarCenaDoItem(req, res, pedidoDoToken(req));
});

app.get("/api/admin/pedidos/:reference/itens/:indice/:tipo.svg", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res, next) => {
  const tipo = req.params.tipo === "arte" ? "arte" : req.params.tipo === "previa" ? "previa" : null;
  if(!tipo) return next();
  const pedido = db.getOrderByExternalReference(String(req.params.reference || ""));
  if(!pedido) return res.status(404).json({ error: "Pedido não encontrado." });
  const itens = JSON.parse(pedido.items_json);
  const bruto = itens[Number(req.params.indice)];
  if(!bruto) return res.status(404).json({ error: "Item não encontrado." });
  const item = itemParaExibir(bruto, getProductOverridesMap());
  if(!item.config || !item.escolhas) return res.status(404).json({ error: "Este item não tem personalização." });
  const fotos = fotosDoItem(pedido, item, tipo === "arte");
  try {
    const svg = lojaSsr.svgDoItem({ tipo, config: item.config, escolhas: item.escolhas, lado: req.query.lado, fotos, estampa: tipo === "previa" ? estampaDaPreviaDoItem(pedido, item) : null });
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Security-Policy", "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'");
    res.send(svg);
  } catch (err) {
    console.error("Erro ao montar a arte do pedido:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível montar a arte agora." });
  }
});

function itemPersonalizado(req, res){
  const pedido = db.getOrderByExternalReference(String(req.params.reference || ""));
  if(!pedido){ res.status(404).json({ error: "Pedido não encontrado." }); return null; }
  const indice = Number(req.params.indice);
  const bruto = JSON.parse(pedido.items_json)[indice];
  if(!bruto){ res.status(404).json({ error: "Item não encontrado." }); return null; }
  const item = itemParaExibir(bruto, getProductOverridesMap());
  if(!item.config || !item.escolhas || !item.config.personalizacao?.ativa){ res.status(404).json({ error: "Este item não tem personalização." }); return null; }
  return { pedido, indice, bruto, item };
}

function lerFotoDoPedido(pedido){
  return id => {
    const linha = db.lerFotoPersonalizacao(id);
    return linha && linha.pedido === pedido.external_reference ? Buffer.from(linha.data) : null;
  };
}

function svgDeProducaoDoItem(pedido, item){
  return producao.arquivoDeProducao({
    config: item.config,
    escolhas: item.escolhas,
    lerFoto: lerFotoDoPedido(pedido),
    svgDaArte: lojaSsr.svgDaArteSemFontes,
    estampa: estampaDoItem(item.escolhas, "original", true) || estampaPropriaDoItem(item.config, item.escolhas, pedido.external_reference, true),
    titulo: `${item.name} — pedido ${pedido.external_reference.slice(0, 8)}`,
  });
}

async function dadosDoPacote({ pedido, indice, item, bruto }){
  return {
    pedido, indice, item, bruto,
    lerFoto: lerFotoDoPedido(pedido),
    svgDeProducao: await svgDeProducaoDoItem(pedido, item),
    estampaDaLoja: estampaDoItem(item.escolhas, "original", true),
    estampaDaPrevia: estampaDaPreviaDoItem(pedido, item),
  };
}

const MAXIMO_DE_PEDIDOS_NO_ZIP = 20;
const nomeDePasta = texto => String(texto).replace(/[\\/:*?"<>|\p{Cc}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80).replace(/^\.+|[. ]+$/g, "");
const numeroDoPedido = pedido => pedido.external_reference.slice(0, 8).toUpperCase();

app.get("/api/admin/producao/arquivos.zip", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  const referencias = [...new Set(String(req.query.pedidos || "").split(",").filter(Boolean))];
  if(!referencias.length) return res.status(400).json({ error: "Escolha pelo menos um pedido." });
  if(referencias.length > MAXIMO_DE_PEDIDOS_NO_ZIP) return res.status(400).json({ error: `Baixe até ${MAXIMO_DE_PEDIDOS_NO_ZIP} pedidos por vez.` });
  const pedidos = referencias.map(ref => db.getOrderByExternalReference(ref));
  if(pedidos.some(p => !p || p.status !== "pago")) return res.status(404).json({ error: "Um dos pedidos não foi encontrado. Atualize a página." });
  try {
    const overridesMap = getProductOverridesMap();
    const arquivos = [];
    for(const pedido of pedidos){
      const cliente = JSON.parse(pedido.address_json || "{}")?.nome || "Cliente";
      const pasta = nomeDePasta(`Pedido ${numeroDoPedido(pedido)} - ${cliente}`);
      const entrega = ehRetirada(pedido) ? "Cliente vai retirar" : "Envio";
      for(const [indice, bruto] of etapas.itensDoPedido(pedido).entries()){
        const item = itemParaExibir(bruto, overridesMap);
        const peca = etapas.pecaDoItem(bruto, overridesMap);
        const destino = `${pasta}/${nomeDePasta(`${indice + 1} - ${peca.produto}`)} (${peca.qtd} ${peca.qtd === 1 ? "unidade" : "unidades"})`;
        const daPeca = item.config?.personalizacao?.ativa && item.escolhas
          ? await pacoteDeProducao.arquivosDoPacote(await dadosDoPacote({ pedido, indice, item, bruto }))
          : [];
        arquivos.push({ name: `${destino}/LEIA - como fazer.txt`, content: Buffer.from("\ufeff" + pacoteDeProducao.fichaDaPeca(peca, entrega)) });
        for(const arquivo of daPeca) arquivos.push({ ...arquivo, name: `${destino}/${arquivo.name}` });
      }
    }
    const nome = pedidos.length === 1 ? `pedido-${numeroDoPedido(pedidos[0])}` : `producao-${pedidos.length}-pedidos`;
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="${nome}.zip"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.send(buildZip(arquivos));
  } catch (err) {
    console.error("Erro ao montar os arquivos de produção:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível montar os arquivos agora. Tente de novo." });
  }
});

app.get("/api/admin/pedidos/:reference/itens/:indice/pacote.zip", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  const achado = itemPersonalizado(req, res);
  if(!achado) return;
  const { pedido, indice, bruto, item } = achado;
  try {
    const zip = await pacoteDeProducao.montarPacote(await dadosDoPacote({ pedido, indice, item, bruto }));
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="pacote-${pedido.external_reference.slice(0, 8)}-item${indice + 1}-${produtoUrl.apelido(item.name)}.zip"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.send(zip);
  } catch (err) {
    console.error("Erro ao montar o pacote de produção:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível montar o pacote agora." });
  }
});

app.get("/api/admin/pedidos/:reference/itens/:indice/producao.svg", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  const achado = itemPersonalizado(req, res);
  if(!achado) return;
  const { pedido, indice, item } = achado;
  try {
    const svg = await svgDeProducaoDoItem(pedido, item);
    const apelido = produtoUrl.apelido(item.name);
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="arte-${pedido.external_reference.slice(0, 8)}-item${indice + 1}-${apelido}.svg"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Security-Policy", "default-src 'none'; img-src data:; style-src 'unsafe-inline'");
    res.send(svg);
  } catch (err) {
    console.error("Erro ao gerar o arquivo de produção:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível gerar o arquivo agora." });
  }
});

app.get("/api/admin/pedidos/:reference/fotos", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ fotos: db.fotosPersonalizacaoDoPedido(String(req.params.reference || "")), diasAposEntrega: db.DIAS_FOTOS_APOS_ENTREGA });
});

const LARGURAS_DE_FOTO = new Set([160, 400, 600, 900]);

app.get("/api/products/photos/:id", async (req, res) => {
  if(!PHOTO_ROUTE_PATTERN.test(`/api/products/photos/${req.params.id}`)){
    return res.status(404).end();
  }

  const pedida = Number(req.query.w);
  const largura = LARGURAS_DE_FOTO.has(pedida) ? pedida : null;

  const querWebp = /\bimage\/webp\b/.test(req.headers.accept || "");
  const formato = querWebp ? "webp" : "jpeg";

  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

  if(!largura){
    const photo = db.getProductPhoto(req.params.id);
    if(!photo) return res.status(404).end();
    res.setHeader("Content-Type", photo.mime_type);
    return res.end(Buffer.from(photo.data));
  }

  res.vary("Accept");

  const emCache = db.getProductPhotoVariant(req.params.id, largura, formato);
  if(emCache){
    res.setHeader("Content-Type", emCache.mime_type);
    return res.end(Buffer.from(emCache.data));
  }

  const photo = db.getProductPhoto(req.params.id);
  if(!photo) return res.status(404).end();

  try{
    const mime = formato === "webp" ? "image/webp" : "image/jpeg";
    let pipeline = sharp(Buffer.from(photo.data))
      .resize({ width: largura, withoutEnlargement: true });
    pipeline = formato === "webp"
      ? pipeline.webp({ quality: 72 })
      : pipeline.jpeg({ quality: 78, mozjpeg: true });
    const reduzida = await pipeline.toBuffer();

    db.saveProductPhotoVariant(req.params.id, largura, formato, mime, reduzida);
    res.setHeader("Content-Type", mime);
    res.end(reduzida);
  }catch(err){
    console.error(`Falha ao reduzir a foto ${req.params.id} para ${largura}px:`, registro.resumoDeErro(err));
    res.setHeader("Content-Type", photo.mime_type);
    res.end(Buffer.from(photo.data));
  }
});

const MAX_DEPOIMENTOS = 6;
const ORIGENS_DEPOIMENTO = new Set(["whatsapp", "instagram"]);
const MAX_TEXTO_DEPOIMENTO = 600;

const depoimentoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb){ cb(null, Boolean(PRODUCT_PHOTO_MIME_EXT[file.mimetype])); },
});

const MAX_PRODUTOS_NA_CAMPANHA = 3;
const MAX_CORPO_CAMPANHA = 2000;

function camposDaCampanha(body){
  const assunto = typeof body.assunto === "string" ? body.assunto.trim() : "";
  const chamada = typeof body.chamada === "string" ? body.chamada.trim() : "";
  const corpo = typeof body.corpo === "string" ? body.corpo.trim() : "";
  if(!assunto || assunto.length > 120) return { erro: "Escreva um assunto de até 120 caracteres." };
  if(!corpo || corpo.length > MAX_CORPO_CAMPANHA){
    return { erro: `Escreva a mensagem (até ${MAX_CORPO_CAMPANHA} caracteres).` };
  }
  if(chamada.length > 120) return { erro: "A prévia do assunto deve ter até 120 caracteres." };
  const produtos = Array.isArray(body.produtos)
    ? body.produtos.map(Number).filter(Number.isInteger).slice(0, MAX_PRODUTOS_NA_CAMPANHA)
    : [];
  return { assunto, chamada: chamada || null, corpo, produtos };
}

function produtosDaCampanha(campanha){
  let ids = [];
  try { ids = JSON.parse(campanha.produtos || "[]"); } catch {}
  const overridesMap = getProductOverridesMap();
  return ids.map(id => {
    const p = effectiveProduct(Number(id), overridesMap);
    if(!p || p.hidden) return null;
    return {
      nome: p.name,
      preco: pricing.formatMoney(p.price),
      photoUrl: p.photoUrl || miniaturaParaEmail(Number(id)),
      url: `${CLIENT_ORIGIN}${produtoUrl.caminhoDoProduto(Number(id), p.name)}?utm_source=newsletter&utm_medium=email&utm_campaign=campanha-${campanha.id}`,
    };
  }).filter(Boolean);
}

function campanhaParaPainel(c){
  return {
    id: c.id, assunto: c.assunto, chamada: c.chamada, corpo: c.corpo,
    produtos: (() => { try { return JSON.parse(c.produtos || "[]"); } catch { return []; } })(),
    status: c.status,
    criadaEm: c.created_at,
    iniciadaEm: c.iniciada_em,
    concluidaEm: c.concluida_em,
    contagem: db.contagemDaCampanha(c.id),
  };
}

app.get("/api/admin/campanhas", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  res.json({
    campanhas: db.listarCampanhas().map(campanhaParaPainel),
    inscritas: db.assinantesAtivas().length,
    ultimaRodadaDoCron: db.lerEstado("tarefas_periodicas_em")?.valor || null,
  });
});

app.post("/api/admin/campanhas", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const campos = camposDaCampanha(req.body || {});
  if(campos.erro) return res.status(400).json({ error: campos.erro });
  res.status(201).json({ campanha: campanhaParaPainel(db.criarCampanha(campos)) });
});

app.patch("/api/admin/campanhas/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const campanha = db.getCampanha(Number(req.params.id));
  if(!campanha) return res.status(404).json({ error: "Novidade não encontrada." });
  if(campanha.status !== "rascunho"){
    return res.status(409).json({ error: "Esta novidade já foi enviada e não dá mais para mudar." });
  }
  const campos = camposDaCampanha(req.body || {});
  if(campos.erro) return res.status(400).json({ error: campos.erro });
  res.json({ campanha: campanhaParaPainel(db.atualizarCampanha(campanha.id, campos)) });
});

app.delete("/api/admin/campanhas/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const apagou = db.removerCampanha(Number(req.params.id));
  if(!apagou) return res.status(409).json({ error: "Só dá para apagar rascunho ou novidade com o envio parado." });
  res.json({ ok: true });
});

app.get("/api/admin/campanhas/:id/previa", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const campanha = db.getCampanha(Number(req.params.id));
  if(!campanha) return res.status(404).json({ error: "Novidade não encontrada." });
  const conteudo = email.formatCampanhaEmail({
    assunto: campanha.assunto, chamada: campanha.chamada, corpo: campanha.corpo,
    produtos: produtosDaCampanha(campanha),
    shopUrl: SITE_URL,
    unsubscribeUrl: `${CLIENT_ORIGIN}/api/newsletter/unsubscribe?email=exemplo%40email.com&token=previa`,
  });
  res.json({ assunto: conteudo.subject, texto: conteudo.text });
});

app.post("/api/admin/campanhas/:id/teste", auth.requireAdmin, auth.requireAdminTwoFactor, strictLimiter, async (req, res) => {
  const campanha = db.getCampanha(Number(req.params.id));
  if(!campanha) return res.status(404).json({ error: "Novidade não encontrada." });
  const destino = process.env.OWNER_EMAIL;
  if(!destino) return res.status(409).json({ error: "Falta cadastrar o seu e-mail na hospedagem. Peça ao Caio." });
  try{
    const conteudo = email.formatCampanhaEmail({
      assunto: `[teste] ${campanha.assunto}`, chamada: campanha.chamada, corpo: campanha.corpo,
      produtos: produtosDaCampanha(campanha),
      shopUrl: SITE_URL,
      unsubscribeUrl: `${CLIENT_ORIGIN}/api/newsletter/unsubscribe?email=${encodeURIComponent(destino)}&token=${db.garantirTokenDeContato(destino)}`,
    });
    await emailPhotos.enviarComMiniaturas({
      to: destino, subject: conteudo.subject, text: conteudo.text, html: conteudo.html,
      headers: email.cabecalhosDeDescadastro("https://nomedaloja.com.br"),
    });
    res.json({ ok: true, destino });
  }catch(err){
    console.error("Falha ao enviar teste de campanha:", registro.resumoDeErro(err));
    res.status(502).json({ error: `O e-mail não saiu. Avise o Caio. Detalhe para ele: ${err.message || err}` });
  }
});

app.post("/api/admin/campanhas/:id/enviar", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, strictLimiter, (req, res) => {
  const campanha = db.getCampanha(Number(req.params.id));
  if(!campanha) return res.status(404).json({ error: "Novidade não encontrada." });
  if(campanha.status !== "rascunho"){
    return res.status(409).json({ error: "Esta novidade já foi enviada." });
  }
  const total = db.prepararEnvioDaCampanha(campanha.id);
  if(!total){
    db.mudarStatusCampanha(campanha.id, "concluida");
    return res.status(409).json({ error: "Ninguém na lista de e-mails ainda." });
  }
  res.json({ campanha: campanhaParaPainel(db.getCampanha(campanha.id)), total });
});

app.post("/api/admin/campanhas/:id/rodar", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, strictLimiter, (req, res) => {
  const campanha = db.getCampanha(Number(req.params.id));
  if(!campanha) return res.status(404).json({ error: "Novidade não encontrada." });
  if(campanha.status !== "enviando"){
    return res.status(409).json({ error: "Esta novidade não está sendo enviada." });
  }
  const { novos } = campanhas.enfileirarLote({
    campanha, produtos: produtosDaCampanha(campanha), origem: SITE_URL, limite: 15,
  });
  res.json({ novos, campanha: campanhaParaPainel(db.getCampanha(campanha.id)) });
});

app.post("/api/admin/campanhas/:id/cancelar", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const campanha = db.getCampanha(Number(req.params.id));
  if(!campanha) return res.status(404).json({ error: "Novidade não encontrada." });
  if(campanha.status !== "enviando"){
    return res.status(409).json({ error: "Só dá para parar uma novidade que está sendo enviada." });
  }
  const removidos = db.apagarFilaDaCampanha(campanha.id);
  db.mudarStatusCampanha(campanha.id, "cancelada");
  res.json({ removidos, campanha: campanhaParaPainel(db.getCampanha(campanha.id)) });
});

function textoDeDepoimento(valor, maximo){
  if(typeof valor !== "string") return null;
  const limpo = valor.trim().replace(/[ \t]+/g, " ");
  if(!limpo || limpo.length > maximo) return null;
  return limpo;
}

function camposDoDepoimento(body){
  const texto = textoDeDepoimento(body.texto, MAX_TEXTO_DEPOIMENTO);
  const nome = textoDeDepoimento(body.nome, 40);
  const cidade = body.cidade ? textoDeDepoimento(body.cidade, 60) : null;
  if(!texto) return { erro: `Cole a mensagem da cliente (até ${MAX_TEXTO_DEPOIMENTO} caracteres).` };
  if(!nome) return { erro: "Escreva o primeiro nome da cliente (até 40 caracteres)." };
  if(body.cidade && !cidade) return { erro: "Cidade muito longa (até 60 caracteres)." };
  if(!ORIGENS_DEPOIMENTO.has(body.origem)) return { erro: "Escolha se veio por WhatsApp ou Instagram." };
  return { texto, nome, cidade, origem: body.origem };
}

app.get("/api/admin/depoimentos", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  res.json({
    depoimentos: db.listarDepoimentos().map(d => ({
      id: d.id,
      texto: d.texto,
      nome: d.cliente_nome,
      cidade: d.cliente_cidade,
      origem: d.origem,
      status: d.status,
      fotoUrl: d.photo_id && d.status === "publicado" ? `/api/depoimentos/fotos/${d.photo_id}?w=160` : null,
      consentimentoEm: d.consentimento_em,
    })),
    max: MAX_DEPOIMENTOS,
  });
});

app.post("/api/admin/depoimentos", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  if(db.listarDepoimentos().length >= MAX_DEPOIMENTOS){
    return res.status(409).json({ error: `São no máximo ${MAX_DEPOIMENTOS} depoimentos. Apague um antes de cadastrar outro.` });
  }
  depoimentoUpload.single("foto")(req, res, async (err) => {
    if(err instanceof multer.MulterError){
      if(err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "Imagem muito grande. O limite é 4MB." });
      return res.status(400).json({ error: "Não foi possível enviar a imagem." });
    }
    if(err){
      console.error("Erro no upload de foto de depoimento:", registro.resumoDeErro(err));
      return res.status(500).json({ error: "Não foi possível enviar a imagem agora." });
    }

    const campos = camposDoDepoimento(req.body);
    if(campos.erro) return res.status(400).json({ error: campos.erro });
    if(req.body.consentimento !== "true" && req.body.consentimento !== true){
      return res.status(400).json({ error: "Confirme que a cliente autorizou publicar a mensagem." });
    }

    try{
      let photoId = null;
      if(req.file){
        photoId = randomUUID();
        const tratada = await processarFotoDeAvaliacao(req.file.buffer);
        db.insertReviewPhoto(photoId, "image/jpeg", tratada);
      }
      const id = db.criarDepoimento({ ...campos, photoId, consentimentoEm: Date.now() });
      res.status(201).json({ id });
    }catch(procErr){
      console.error("Erro ao gravar depoimento:", registro.resumoDeErro(procErr));
      res.status(500).json({ error: "Não foi possível salvar o depoimento agora." });
    }
  });
});

app.patch("/api/admin/depoimentos/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const id = Number(req.params.id);
  if(!Number.isInteger(id)) return res.status(404).json({ error: "Depoimento não encontrado." });
  const campos = camposDoDepoimento(req.body);
  if(campos.erro) return res.status(400).json({ error: campos.erro });
  const status = req.body.status === "oculto" ? "oculto" : "publicado";
  if(!db.atualizarDepoimento(id, { ...campos, status })){
    return res.status(404).json({ error: "Depoimento não encontrado." });
  }
  res.json({ ok: true });
});

app.delete("/api/admin/depoimentos/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const id = Number(req.params.id);
  if(!Number.isInteger(id)) return res.status(404).json({ error: "Depoimento não encontrado." });
  db.removerDepoimento(id);
  res.json({ ok: true });
});

app.put("/api/admin/depoimentos/ordem", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const ids = req.body?.ids;
  if(!Array.isArray(ids) || ids.length > MAX_DEPOIMENTOS || !ids.every(Number.isInteger)){
    return res.status(400).json({ error: "Ordem inválida." });
  }
  const atuais = db.listarDepoimentos().map(d => d.id);
  if(ids.length !== atuais.length || new Set(ids).size !== ids.length || !ids.every(i => atuais.includes(i))){
    return res.status(409).json({ error: "A lista mudou. Recarregue a página e tente de novo." });
  }
  db.setOrdemDepoimentos(ids);
  res.json({ ok: true });
});

const ID_DA_ESTAMPA = /^[a-z0-9][a-z0-9-]{2,39}$/;
const uploadDeEstampa = multer({ storage: multer.memoryStorage(), limits: { fileSize: estampas.LIMITE_BYTES, files: 1, fields: 20 } });

function camposDaEstampa(corpo){
  const nome = textoDeFoto(corpo?.nome, 60);
  const colecao = textoDeFoto(corpo?.colecao, 40);
  const preco = corpo?.preco === undefined || corpo?.preco === "" ? 0 : Number(corpo.preco);
  if(!nome || nome.length < 2) throw { status: 400, message: "Dê um nome para a estampa (até 60 letras)." };
  if(!colecao || colecao.length < 2) throw { status: 400, message: "Escreva a coleção (ex.: Flores, Brasília)." };
  if(!Number.isFinite(preco) || preco < 0 || preco > 500) throw { status: 400, message: "Valor extra da estampa: de 0 a 500 reais." };
  const brutos = Array.isArray(corpo?.moldes) ? corpo.moldes : typeof corpo?.moldes === "string" ? corpo.moldes.split(",") : null;
  const moldes = brutos ? [...new Set(brutos.map(m => String(m).trim()).filter(m => regras.MOLDES_COM_ESTAMPA.includes(m)))] : undefined;
  return { nome, colecao, preco: Math.round(preco * 100) / 100, ativa: corpo?.ativa === undefined ? true : corpo.ativa === true || corpo.ativa === "true", moldes };
}

function estampaDoPainel(e){
  return { ...estampas.estampaPublica(e), ativa: e.ativa, exemplo: e.exemplo, largura: e.largura, altura: e.altura, moldes: e.moldes };
}

app.get("/api/estampas", (req, res) => {
  res.setHeader("Cache-Control", "public, max-age=60");
  res.json({ estampas: db.listarEstampas().filter(e => e.ativa).map(estampas.estampaPublica) });
});

const TEXTURAS_LEVES = new Map();

async function texturaLeve(id, versao, imagem){
  const chave = `${id}:${versao}`;
  if(TEXTURAS_LEVES.has(chave)) return TEXTURAS_LEVES.get(chave);
  const data = await filaDeImagens.comVaga(() => sharp(Buffer.from(imagem.data)).resize({ width: estampas.LARGURA_DA_LOJA, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer());
  if(TEXTURAS_LEVES.size >= 40) TEXTURAS_LEVES.delete(TEXTURAS_LEVES.keys().next().value);
  const pronta = { mime: "image/jpeg", data };
  TEXTURAS_LEVES.set(chave, pronta);
  return pronta;
}

app.get("/api/estampas/:id/:tipo", async (req, res) => {
  const tipo = req.params.tipo;
  if(!ID_DA_ESTAMPA.test(req.params.id) || !["miniatura", "textura"].includes(tipo)) return res.status(404).end();
  const estampa = db.lerEstampa(req.params.id);
  if(!estampa || (!estampa.ativa && !req.user?.adminVerificado)) return res.status(404).end();
  let imagem = db.imagemDaEstampa(req.params.id, tipo);
  if(!imagem) return res.status(404).end();
  if(tipo === "textura" && req.query.w === String(estampas.LARGURA_DA_LOJA)){
    try{ imagem = await texturaLeve(req.params.id, estampa.updated_at || 0, imagem); }
    catch(err){ console.error("Não foi possível reduzir a textura:", registro.resumoDeErro(err)); }
  }
  res.setHeader("Content-Type", imagem.mime);
  res.setHeader("Cache-Control", req.query.v ? "public, max-age=31536000, immutable" : "public, max-age=300");
  res.send(Buffer.from(imagem.data));
});

app.get("/api/admin/estampas", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  res.json({ estampas: db.listarEstampas().map(estampaDoPainel), tamanhos: estampas.TAMANHOS_IDEAIS, moldes: regras.MOLDES_COM_ESTAMPA });
});

app.get("/api/admin/estampas/:id/original", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  if(!ID_DA_ESTAMPA.test(req.params.id)) return res.status(404).end();
  const imagem = db.imagemDaEstampa(req.params.id, "original");
  if(!imagem) return res.status(404).end();
  res.setHeader("Content-Type", imagem.mime);
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Disposition", `attachment; filename="estampa-${req.params.id}.${imagem.mime === "image/png" ? "png" : "jpg"}"`);
  res.send(Buffer.from(imagem.data));
});

app.post("/api/admin/estampas", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  uploadDeEstampa.single("arquivo")(req, res, async (err) => {
    if(err instanceof multer.MulterError){
      if(err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "Arquivo muito grande. O limite é 30 MB." });
      return res.status(400).json({ error: "Não foi possível enviar o arquivo." });
    }
    if(err){
      console.error("Erro no envio de estampa:", registro.resumoDeErro(err));
      return res.status(500).json({ error: "Não foi possível enviar a estampa agora." });
    }
    if(!req.file) return res.status(400).json({ error: "Escolha o arquivo da estampa (PNG ou JPG)." });
    try{
      const campos = camposDaEstampa(req.body);
      const imagens = await estampas.prepararImagens(req.file.buffer);
      const id = estampas.novoId(campos.nome);
      db.inserirEstampa({ id, ...campos, exemplo: false, ...imagens });
      invalidarPaginasDaLoja();
      res.status(201).json({ estampa: estampaDoPainel(db.lerEstampa(id)) });
    }catch(erro){
      if(erro && erro.status) return res.status(erro.status).json({ error: erro.message });
      console.error("Erro ao processar estampa:", registro.resumoDeErro(erro));
      res.status(500).json({ error: "Não foi possível processar a estampa." });
    }
  });
});

app.patch("/api/admin/estampas/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  if(!ID_DA_ESTAMPA.test(req.params.id)) return res.status(404).json({ error: "Estampa não encontrada." });
  try{
    if(!db.atualizarEstampa(req.params.id, camposDaEstampa(req.body))) return res.status(404).json({ error: "Estampa não encontrada." });
    invalidarPaginasDaLoja();
    res.json({ estampa: estampaDoPainel(db.lerEstampa(req.params.id)) });
  }catch(erro){
    if(erro && erro.status) return res.status(erro.status).json({ error: erro.message });
    throw erro;
  }
});

app.delete("/api/admin/estampas/:id", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  if(!ID_DA_ESTAMPA.test(req.params.id)) return res.status(404).json({ error: "Estampa não encontrada." });
  const abertos = db.pedidosAbertosComEstampa(req.params.id);
  if(abertos){
    return res.status(409).json({ error: `Tem ${abertos === 1 ? "1 pedido" : `${abertos} pedidos`} em produção com esta estampa. Para tirar da loja agora, desmarque "aparece na loja".` });
  }
  if(!db.apagarEstampa(req.params.id)) return res.status(404).json({ error: "Estampa não encontrada." });
  invalidarPaginasDaLoja();
  res.json({ ok: true });
});

app.put("/api/admin/estampas/ordem", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const ids = req.body?.ids;
  const atuais = db.listarEstampas().map(e => e.id);
  if(!Array.isArray(ids) || ids.length !== atuais.length || new Set(ids).size !== ids.length || !ids.every(i => atuais.includes(i))){
    return res.status(409).json({ error: "A lista de estampas mudou. Recarregue a página e tente de novo." });
  }
  db.ordenarEstampas(ids);
  invalidarPaginasDaLoja();
  res.json({ ok: true });
});

const MAX_FOTOS_HERO = 6;
const ENQUADRAMENTOS = new Set(["top", "center", "bottom"]);

const heroPhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb){
    cb(null, Boolean(PRODUCT_PHOTO_MIME_EXT[file.mimetype]));
  },
});

function textoDeFoto(valor, maximo){
  if(typeof valor !== "string") return null;
  const limpo = valor.trim().replace(/\s+/g, " ");
  if(!limpo || limpo.length > maximo) return null;
  return limpo;
}

app.get("/api/admin/hero/fotos", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  res.json({
    fotos: db.listHeroPhotos().map(f => ({
      id: f.id,
      alt: f.alt,
      legenda: f.legenda,
      focus: f.focus,
      url: `/api/hero/fotos/${f.id}?w=480`,
    })),
    max: MAX_FOTOS_HERO,
    usandoPadrao: db.countHeroPhotos() === 0,
    padrao: lojaDados.TIPOS_DO_TOPO.map(f => ({
      legenda: f.legenda,
      alt: f.alt,
      url: comVersao(f.src.slice(1)),
    })),
  });
});

app.post("/api/admin/hero/fotos", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  if(db.countHeroPhotos() >= MAX_FOTOS_HERO){
    return res.status(409).json({ error: `O topo aceita no máximo ${MAX_FOTOS_HERO} fotos. Apague uma antes de enviar outra.` });
  }
  heroPhotoUpload.single("photo")(req, res, async (err) => {
    if(err instanceof multer.MulterError){
      if(err.code === "LIMIT_FILE_SIZE"){
        return res.status(413).json({ error: "Imagem muito grande. O limite é 8MB." });
      }
      return res.status(400).json({ error: "Não foi possível enviar a imagem." });
    }
    if(err){
      console.error("Erro no upload de foto do topo:", registro.resumoDeErro(err));
      return res.status(500).json({ error: "Não foi possível enviar a imagem agora." });
    }
    if(!req.file){
      return res.status(400).json({ error: "Envie um arquivo de imagem (JPEG, PNG, WEBP ou GIF)." });
    }

    const alt = textoDeFoto(req.body.alt, 180);
    const legenda = textoDeFoto(req.body.legenda, 90);
    if(!alt) return res.status(400).json({ error: "Escreva a descrição da foto (até 180 caracteres)." });
    if(!legenda) return res.status(400).json({ error: "Escreva a legenda curta da foto (até 90 caracteres)." });
    const focus = ENQUADRAMENTOS.has(req.body.focus) ? req.body.focus : "center";

    try{
      const original = await sharp(req.file.buffer, filaDeImagens.OPCOES_DE_ENTRADA)
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 85, mozjpeg: true })
        .toBuffer();
      const id = randomUUID();
      db.insertHeroPhoto(id, alt, legenda, focus, "image/jpeg", original);
      res.status(201).json({ id, url: `/api/hero/fotos/${id}?w=480` });
    }catch(procErr){
      console.error("Erro ao processar foto do topo:", registro.resumoDeErro(procErr));
      res.status(500).json({ error: "Não foi possível processar a imagem enviada." });
    }
  });
});

app.patch("/api/admin/hero/fotos/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  if(!UUID_PATTERN.test(req.params.id)) return res.status(404).json({ error: "Foto não encontrada." });
  const alt = textoDeFoto(req.body.alt, 180);
  const legenda = textoDeFoto(req.body.legenda, 90);
  if(!alt) return res.status(400).json({ error: "Escreva a descrição da foto (até 180 caracteres)." });
  if(!legenda) return res.status(400).json({ error: "Escreva a legenda curta da foto (até 90 caracteres)." });
  const focus = ENQUADRAMENTOS.has(req.body.focus) ? req.body.focus : "center";
  if(!db.updateHeroPhoto(req.params.id, alt, legenda, focus)){
    return res.status(404).json({ error: "Foto não encontrada." });
  }
  res.json({ ok: true });
});

app.delete("/api/admin/hero/fotos/:id", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  if(!UUID_PATTERN.test(req.params.id)) return res.status(404).json({ error: "Foto não encontrada." });
  db.deleteHeroPhoto(req.params.id);
  res.json({ ok: true, usandoPadrao: db.countHeroPhotos() === 0 });
});

app.put("/api/admin/hero/fotos/ordem", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  const ids = req.body?.ids;
  if(!Array.isArray(ids) || ids.length > MAX_FOTOS_HERO || !ids.every(i => UUID_PATTERN.test(i))){
    return res.status(400).json({ error: "Ordem inválida." });
  }
  const atuais = db.listHeroPhotos().map(f => f.id);
  if(ids.length !== atuais.length || new Set(ids).size !== ids.length || !ids.every(i => atuais.includes(i))){
    return res.status(409).json({ error: "A lista de fotos mudou. Recarregue a página e tente de novo." });
  }
  db.setHeroPhotoOrder(ids);
  res.json({ ok: true });
});

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LARGURAS_HERO = new Set([480, 960]);
const ENQUADRAMENTO_SHARP = { top: "top", center: "centre", bottom: "bottom" };

app.get("/api/carrinho-esquecido/:referencia", strictLimiter, (req, res) => {
  const itens = db.itensDoCarrinhoEsquecido(String(req.params.referencia || ""));
  if(!itens || !itens.length) return res.status(404).json({ error: "Carrinho não encontrado." });
  res.setHeader("Cache-Control", "no-store");
  res.json({ items: itens });
});

app.get("/api/hero/fotos/:id", async (req, res) => {
  if(!UUID_PATTERN.test(req.params.id)) return res.status(404).end();

  const pedida = Number(req.query.w);
  const largura = LARGURAS_HERO.has(pedida) ? pedida : 960;
  const querWebp = /\bimage\/webp\b/.test(req.headers.accept || "");
  const formato = querWebp ? "webp" : "jpeg";

  res.setHeader("Cache-Control", "public, max-age=3600, must-revalidate");
  res.vary("Accept");

  const emCache = db.getHeroPhotoVariant(req.params.id, largura, formato);
  if(emCache){
    res.setHeader("Content-Type", emCache.mime_type);
    return res.end(Buffer.from(emCache.data));
  }

  const foto = db.getHeroPhoto(req.params.id);
  if(!foto) return res.status(404).end();

  try{
    const mime = formato === "webp" ? "image/webp" : "image/jpeg";
    let pipeline = sharp(Buffer.from(foto.data)).resize({
      width: largura,
      height: Math.round(largura * 1.25),
      fit: "cover",
      position: ENQUADRAMENTO_SHARP[foto.focus] || "centre",
    });
    pipeline = formato === "webp"
      ? pipeline.webp({ quality: 74 })
      : pipeline.jpeg({ quality: 80, mozjpeg: true });
    const recortada = await pipeline.toBuffer();

    db.saveHeroPhotoVariant(req.params.id, largura, formato, mime, recortada);
    res.setHeader("Content-Type", mime);
    res.end(recortada);
  }catch(err){
    console.error(`Falha ao recortar a foto do topo ${req.params.id}:`, registro.resumoDeErro(err));
    res.status(500).end();
  }
});

function slugifyCategory(label){
  return label
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

app.post("/api/admin/categories", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const label = String(req.body?.label || "").trim();
    if(label.length < 2 || label.length > 40){
      return res.status(400).json({ error: "Nome da categoria precisa ter entre 2 e 40 caracteres." });
    }
    const slug = slugifyCategory(label);
    if(!slug){
      return res.status(400).json({ error: "Nome da categoria inválido." });
    }
    if(isValidCategorySlug(slug)){
      return res.status(409).json({ error: "Já existe uma categoria parecida com essa." });
    }
    const created = db.insertCustomCategory({ slug, label, grupo: req.body?.grupo });
    invalidarPaginasDaLoja();
    res.status(201).json({ ...created, builtin: false });
  } catch (err) {
    console.error("Erro ao criar categoria:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível criar a categoria agora." });
  }
});

app.patch("/api/admin/categories/:slug", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const slug = String(req.params.slug || "");
    const isCustom = db.listCustomCategories().some(c => c.slug === slug);
    if(!isCustom){
      if(PRODUCT_CATEGORIES.includes(slug)){
        return res.status(400).json({ error: "Categorias fixas do catálogo não podem ser renomeadas por aqui." });
      }
      return res.status(404).json({ error: "Categoria não encontrada." });
    }
    const label = String(req.body?.label || "").trim();
    if(label.length < 2 || label.length > 40){
      return res.status(400).json({ error: "Nome da categoria precisa ter entre 2 e 40 caracteres." });
    }
    db.updateCustomCategoryLabel(slug, label);
    res.json({ slug, label });
  } catch (err) {
    console.error("Erro ao renomear categoria:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível renomear a categoria agora." });
  }
});

app.delete("/api/admin/categories/:slug", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  try {
    const slug = String(req.params.slug || "");
    const isCustom = db.listCustomCategories().some(c => c.slug === slug);
    if(!isCustom){
      if(PRODUCT_CATEGORIES.includes(slug)){
        return res.status(400).json({ error: "Categorias fixas do catálogo não podem ser excluídas por aqui." });
      }
      return res.status(404).json({ error: "Categoria não encontrada." });
    }
    const overridesDaContagem = getProductOverridesMap();
    const emUso = getAllProductIds()
      .filter(id => effectiveProduct(id, overridesDaContagem)?.config?.categorias?.includes(slug)).length;
    if(emUso > 0){
      return res.status(409).json({
        error: `${emUso} produto${emUso === 1 ? "" : "s"} ainda usa${emUso === 1 ? "" : "m"} essa categoria — mude a categoria del${emUso === 1 ? "e" : "es"} antes de excluir.`,
      });
    }
    db.deleteCustomCategory(slug);
    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao excluir categoria:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível excluir a categoria agora." });
  }
});


app.delete("/api/admin/orders/:reference", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  try {
    const reference = String(req.params.reference || "");
    const order = db.getOrderByExternalReference(reference);
    if(!order){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    if(db.pedidoJaFoiPago(order)){
      return res.status(409).json({ error: "Pedidos que já receberam pagamento não podem ser apagados — é o histórico financeiro do pedido." });
    }
    db.arquivarPedido(reference);
    db.liberarCupomDoPedido(reference);
    eventos.registrar("pedido_arquivado", { req, pedido: reference, detalhes: { status: order.status } });
    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao apagar pedido:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível apagar o pedido agora." });
  }
});

app.get("/api/admin/coupons", auth.requireAdmin, auth.requireAdminTwoFactor, (req, res) => {
  try {
    const coupons = db.listCoupons().map(c => ({
      code: c.code, percentOff: c.percent_off, description: c.description, createdAt: c.created_at, automatico: { [WELCOME_COUPON_CODE]: "boas-vindas", [db.CUPOM_ANIVERSARIO]: "aniversario" }[c.code] || null,
    }));
    res.json({ coupons });
  } catch (err) {
    console.error("Erro ao listar cupons:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível carregar os cupons agora." });
  }
});

app.post("/api/admin/coupons", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  try {
    const code = String(req.body?.code || "").trim().toUpperCase().replace(/\s+/g, "");
    const percentOff = Number(req.body?.percentOff);
    const description = String(req.body?.description || "").trim().slice(0, 200);

    if(!/^[A-Z0-9]{3,20}$/.test(code)){
      return res.status(400).json({ error: "Código precisa ter de 3 a 20 letras/números, sem espaço." });
    }
    if(!Number.isFinite(percentOff) || percentOff <= 0 || percentOff > 90){
      return res.status(400).json({ error: "Desconto precisa ser um número entre 1 e 90 (%)." });
    }
    if(db.getCoupon(code)){
      return res.status(409).json({ error: "Já existe um cupom com esse código." });
    }

    const created = db.createCoupon({ code, percentOff, description });
    res.status(201).json({
      code: created.code, percentOff: created.percent_off, description: created.description, createdAt: created.created_at,
    });
  } catch (err) {
    console.error("Erro ao criar cupom:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível criar o cupom agora." });
  }
});

app.patch("/api/admin/coupons/:code", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    if(!db.getCoupon(code)){
      return res.status(404).json({ error: "Cupom não encontrado." });
    }

    const fields = {};
    if("percentOff" in req.body){
      const percentOff = Number(req.body.percentOff);
      if(!Number.isFinite(percentOff) || percentOff <= 0 || percentOff > 90){
        return res.status(400).json({ error: "Desconto precisa ser um número entre 1 e 90 (%)." });
      }
      fields.percentOff = percentOff;
    }
    if("description" in req.body){
      fields.description = String(req.body.description || "").trim().slice(0, 200);
    }

    const updated = db.updateCoupon(code, fields);
    res.json({
      code: updated.code, percentOff: updated.percent_off, description: updated.description, createdAt: updated.created_at,
    });
  } catch (err) {
    console.error("Erro ao editar cupom:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível editar o cupom agora." });
  }
});

app.delete("/api/admin/coupons/:code", auth.requireAdmin, auth.requireAdminTwoFactor, confirmado, (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    if(!db.getCoupon(code)){
      return res.status(404).json({ error: "Cupom não encontrado." });
    }
    db.deleteCoupon(code);
    res.json({ ok: true });
  } catch (err) {
    console.error("Erro ao apagar cupom:", registro.resumoDeErro(err));
    res.status(500).json({ error: "Não foi possível apagar o cupom agora." });
  }
});

app.post("/api/admin/orders/:reference/generate-label", auth.requireAdmin, auth.requireAdminTwoFactor, async (req, res) => {
  const reference = String(req.params.reference || "");
  let reservada = false;
  try {
    const orderRow = db.getOrderByExternalReference(reference);
    if(!orderRow){
      return res.status(404).json({ error: "Pedido não encontrado." });
    }
    if(orderRow.status !== "pago"){
      return res.status(409).json({ error: "Só é possível gerar etiqueta para pedidos pagos." });
    }
    if(ehRetirada(orderRow)){
      return res.status(409).json({ error: "Este pedido é para retirar na Asa Norte — não precisa de etiqueta." });
    }
    if(orderRow.melhor_envio_shipment_id){
      if(req.body?.forcar !== true){
        return res.status(409).json({ error: "Este pedido já tem etiqueta. Gerar outra cobra de novo no Melhor Envio.", jaTemEtiqueta: true });
      }
      const quando = req.user.reautenticadoEm;
      if(auth.ADMIN_2FA_REQUIRED && !(quando && Date.now() - quando <= auth.CONFIRMACAO_VALE_MS)){
        return res.status(403).json({ error: "Confirme com o código do app autenticador para continuar.", precisaConfirmar: true });
      }
    }

    if(!orderRow.melhor_envio_shipment_id){
      reservada = db.reservarEtiqueta(reference);
      if(!reservada) return res.status(409).json({ error: "A etiqueta deste pedido já está sendo comprada. Espere um minuto e atualize a página." });
    }

    const order = {
      items: JSON.parse(orderRow.items_json),
      address: JSON.parse(orderRow.address_json),
      shipping: JSON.parse(orderRow.shipping_json),
    };
    const mostrado = Number(req.body?.preco);
    const { tracking } = await purchaseShippingLabel(order, reference, { precoMostrado: mostrado > 0 ? mostrado : null });
    db.guardarRastreio(reference, tracking);
    mudarAndamento(reference, { imprimiu: false });
    eventos.registrar("etiqueta_comprada", { req, pedido: reference });
    res.json({ ok: true, trackingCode: tracking });
  } catch (err) {
    if(reservada) db.soltarEtiqueta(reference);
    if(err.precoNovo) return res.status(409).json({ error: "O preço da etiqueta mudou. Nada foi comprado.", precoNovo: err.precoNovo });
    console.error(`Erro ao gerar etiqueta para o pedido ${reference}:`, registro.resumoDeErro(err));
    if(err.compraIncerta){
      return res.status(502).json({
        error: "O Melhor Envio demorou para responder. A compra pode ter sido feita. Toque em Imprimir etiqueta para conferir.",
        titulo: "Confira antes de comprar de novo",
        compraIncerta: true,
      });
    }
    const { titulo, texto, motivo } = explicarErro(err);
    res.status(502).json({ error: texto, titulo, motivo });
  }
});

const TRAVA_TAREFAS = "tarefas_periodicas_rodando";

function chaveDoCron(req){
  const cabecalho = String(req.get("authorization") || "");
  if(/^Bearer\s+/i.test(cabecalho)) return { valor: cabecalho.replace(/^Bearer\s+/i, "").trim(), pelaUrl: false };
  return { valor: String(req.query.token || ""), pelaUrl: true };
}

async function rodarTarefasPeriodicas(req, res){
  const segredo = process.env.CRON_SECRET;
  if(!segredo){
    return res.status(503).json({ error: "CRON_SECRET não configurado no servidor." });
  }
  const { valor, pelaUrl } = chaveDoCron(req);
  const recebido = Buffer.from(valor);
  const esperado = Buffer.from(segredo);
  const bateu = recebido.length === esperado.length
    && crypto.timingSafeEqual(recebido, esperado);
  if(!bateu){
    eventos.registrar("cron_token_invalido", { req });
    return res.status(401).json({ error: "Token inválido." });
  }
  if(pelaUrl) res.setHeader("Deprecation", "true");
  if(!db.tentarTravarRodada(TRAVA_TAREFAS)){
    return res.status(409).json({ error: "Já tem uma rodada em andamento." });
  }

  res.json({ ok: true, iniciada: new Date().toISOString() });

  conciliarPagamentos()
    .catch(err => console.error("Erro na conciliação de pagamentos:", registro.resumoDeErro(err)))
    .then(() => tarefasPeriodicas.main())
    .catch(err => console.error("Erro numa rodada de tarefas periódicas via HTTP:", registro.resumoDeErro(err)))
    .finally(() => db.destravarRodada(TRAVA_TAREFAS));
}

app.get("/api/interno/tarefas-periodicas", cronLimiter, rodarTarefasPeriodicas);
app.post("/api/interno/tarefas-periodicas", cronLimiter, rodarTarefasPeriodicas);

app.use(sendNotFound);

app.use((err, req, res, next) => {
  const isBadJson = err.type === "entity.parse.failed" || err instanceof SyntaxError;
  const status = isBadJson ? 400 : (err.status || err.statusCode || 500);

  if(!isBadJson && status >= 500){
    console.error("Erro não tratado:", registro.resumoDeErro(err));
    eventos.registrar("erro_nao_tratado", { req, detalhes: { rota: req.path.slice(0, 80), erro: registro.resumoDeErro(err).slice(0, 180) } });
  }
  if(res.headersSent) return next(err);

  const message = isBadJson
    ? "Requisição malformada."
    : "Erro interno. Tente novamente em instantes.";

  if(req.path.startsWith("/api/")){
    return res.status(status).json({ error: message });
  }
  return res.status(status).type("text/plain").send(message);
});

process.on("unhandledRejection", (motivo) => {
  console.error("Promessa rejeitada sem tratamento:", registro.resumoDeErro(motivo));
  eventos.registrar("erro_nao_tratado", { detalhes: { tipo: "promessa", erro: registro.resumoDeErro(motivo).slice(0, 180) } });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  if(db.liberarLetrasNovas()) invalidarPaginasDaLoja();
  estampasExemplo.semearEstampasDeExemplo()
    .then(n => { if(n) { invalidarPaginasDaLoja(); console.log(`Estampas de exemplo cadastradas: ${n}.`); } })
    .catch(err => console.error("Não foi possível criar as estampas de exemplo:", err.message));
});