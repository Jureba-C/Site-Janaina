const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");

const TMP_DB = path.join(os.tmpdir(), `plc-internet-${process.pid}-${Date.now()}.db`);
process.env.DB_PATH = TMP_DB;
const RAIZ = path.join(__dirname, "..");
const borradas = require("../loja/src/modelo/borradas.json");
const { nomesDasBorradas } = require("../scripts/prateleira/borradas.js");
const { comBorrao } = require("../lib/borrao-no-html.js");
const loja = require("../lib/loja-ssr.js");
const dados = require("../lib/loja-dados.js");

after(() => {
  for(const s of ["", "-wal", "-shm"]){ try { fs.unlinkSync(TMP_DB + s); } catch {} }
});

test("toda peça e parede tem a versão borrada, e não sobra nenhuma", () => {
  assert.deepEqual(Object.keys(borradas).sort(), nomesDasBorradas(), "rode node scripts/prateleira/borradas.js");
});

test("a página da loja já sai com a caneca borrada e com o cuidado da internet", () => {
  const html = loja.montarDocumento({ dados: dados.paginaProduto(1), meta: { titulo: "t", descricao: "d", canonico: "c", imagem: "i" } });
  assert.match(html, /<script src="\/js\/rede\.js\?v=[0-9a-f]{8}" async>/);
  for(const [img] of html.matchAll(/<img[^>]*\/img\/prateleira\/(?:palco|cartao|larga|mini)[^>]*>/g)) assert.match(img, /--borrao:/);
});

test("as telas da cliente ganham o borrão certo, inclusive a parede do celular", () => {
  const html = comBorrao('<picture><source media="(max-width:639px)" srcset="/img/prateleira/palco_azul.webp?v=1"><img class="fundo" src="/img/prateleira/salao_azul.webp?v=2" alt=""></picture><img src="img/logo.svg" alt="">');
  assert.ok(html.includes(`--borrao:url(data:image/webp;base64,${borradas.salao_azul[0]})`));
  assert.ok(html.includes(`--borrao-m:url(data:image/webp;base64,${borradas.palco_azul[0]})`));
  assert.ok(html.endsWith('<img src="img/logo.svg" alt="">'));
  assert.match(comBorrao('<img src="img/prateleira/larga-caneca-rosa.webp">'), /--borrao:/);
});

test("todas as telas com programa carregam o cuidado da internet", () => {
  for(const arquivo of fs.readdirSync(RAIZ).filter(f => f.endsWith(".html"))){
    const html = fs.readFileSync(path.join(RAIZ, arquivo), "utf8");
    if(html.includes("error-boundary.js")) assert.match(html, /js\/rede\.js" async/, arquivo);
  }
});

function guardaDoAparelho({ paginas = {}, buscar }){
  const ouvintes = {};
  const gavetas = new Map([["paginas-1", new Map(Object.entries(paginas))], ["base-3", new Map([["/sem-internet.html", new Response("sem internet")]])]]);
  const abrir = nome => {
    if(!gavetas.has(nome)) gavetas.set(nome, new Map());
    const g = gavetas.get(nome);
    return { match: async c => g.get(c), put: async (c, r) => { g.set(c, r); }, keys: async () => [...g.keys()], delete: async c => g.delete(c) };
  };
  const contexto = {
    URL, Response, Promise, Set, setTimeout: (f, _, v) => setTimeout(f, 5, v), location: { origin: "https://loja.test" }, fetch: buscar,
    caches: { open: async n => abrir(n), keys: async () => [...gavetas.keys()], match: async c => [...gavetas.values()].map(g => g.get(c)).find(Boolean) },
    addEventListener: (n, f) => { ouvintes[n] = f; },
  };
  contexto.self = contexto;
  vm.runInNewContext(fs.readFileSync(path.join(RAIZ, "sw.js"), "utf8"), contexto);
  return {
    gavetas,
    async pedir(caminho, { mode = "navigate", method = "GET" } = {}){
      let resposta;
      const esperas = [];
      ouvintes.fetch({ request: { url: `https://loja.test${caminho}`, mode, method, headers: new Headers() }, respondWith: r => { resposta = r; }, waitUntil: p => esperas.push(p) });
      const pronta = await resposta;
      await Promise.all(esperas);
      return pronta;
    },
  };
}

const semRede = async () => { throw new TypeError("Failed to fetch"); };

test("nada de conta, pedido, pagamento ou painel fica guardado no aparelho", async () => {
  const guarda = guardaDoAparelho({ buscar: async () => new Response("ok") });
  for(const rota of ["/conta.html", "/pedidos.html", "/admin.html", "/acompanhar-pedido.html?ref=1", "/pagamento-pix.html"]) await guarda.pedir(rota);
  assert.equal(guarda.gavetas.get("paginas-1").size, 0);
  for(const rota of ["/api/orders", "/api/auth/me", "/api/products", "/api/admin/pedidos"]) assert.equal(await guarda.pedir(rota, { mode: "cors" }), undefined);
  assert.equal(await guarda.pedir("/api/products/photos/x", { mode: "cors", method: "POST" }), undefined);
});

test("com internet a página vem nova; sem internet vem a já vista, ou a tela de sem internet", async () => {
  const endereco = "https://loja.test/produto/1-caneca";
  const nova = guardaDoAparelho({ paginas: { [endereco]: new Response("antiga") }, buscar: async () => new Response("nova") });
  assert.equal(await (await nova.pedir("/produto/1-caneca?cor=rosa&recuperar=segredo")).text(), "nova");
  assert.deepEqual([...nova.gavetas.get("paginas-1").keys()], [endereco]);
  const caiu = guardaDoAparelho({ paginas: { [endereco]: new Response("antiga") }, buscar: semRede });
  assert.equal(await (await caiu.pedir("/produto/1-caneca")).text(), "antiga");
  assert.equal(await (await caiu.pedir("/conta.html")).text(), "sem internet");
});

test("internet travada ou servidor com erro usa a página já vista", async () => {
  const endereco = "https://loja.test/";
  const travada = guardaDoAparelho({ paginas: { [endereco]: new Response("antiga") }, buscar: () => new Promise(pronto => setTimeout(pronto, 40, new Response("tarde"))) });
  assert.equal(await (await travada.pedir("/")).text(), "antiga");
  const comErro = guardaDoAparelho({ paginas: { [endereco]: new Response("antiga") }, buscar: async () => new Response("erro", { status: 502 }) });
  assert.equal(await (await comErro.pedir("/")).text(), "antiga");
});

test("a tela de sem internet só abre a página quando a conexão funciona de verdade", async () => {
  const ouvintes = {}, tentativas = [null, 502, 200];
  let abriu = 0;
  const abrir = (pathname, onLine) => vm.runInNewContext(fs.readFileSync(path.join(RAIZ, "js", "sem-internet.js"), "utf8"), {
    location: { pathname, href: `https://loja.test${pathname}`, reload: () => abriu++ }, navigator: { onLine }, clearTimeout,
    setTimeout: f => setTimeout(f, 1), document: { getElementById: () => ({ addEventListener(){} }) }, addEventListener: (n, f) => { ouvintes[n] = f; },
    fetch: async () => { const status = tentativas.shift(); if(!status) throw new TypeError("Failed to fetch"); return { status }; },
  });
  abrir("/sem-internet.html", true);
  assert.equal(tentativas.length, 3);
  abrir("/politica.html", false);
  assert.equal(tentativas.length, 3);
  ouvintes.online();
  for(const limite = Date.now() + 2000; !abriu && Date.now() < limite;) await new Promise(pronto => setTimeout(pronto, 10));
  await new Promise(pronto => setTimeout(pronto, 50));
  assert.equal(tentativas.length, 0);
  assert.equal(abriu, 1);
});

test("com internet e o site fora do ar, a tela não culpa a internet da cliente", () => {
  const abrir = onLine => {
    const partes = { tentar: { addEventListener(){} }, titulo: { textContent: "Você está sem internet" }, explicacao: { textContent: "" } };
    vm.runInNewContext(fs.readFileSync(path.join(RAIZ, "js", "sem-internet.js"), "utf8"), {
      location: { pathname: "/", href: "https://loja.test/", reload(){} }, navigator: { onLine }, clearTimeout, setTimeout(){},
      document: { getElementById: id => partes[id] }, addEventListener(){}, fetch: async () => ({ status: 502 }),
    });
    return partes.titulo.textContent;
  };
  assert.equal(abrir(false), "Você está sem internet");
  assert.equal(abrir(true), "O site não respondeu");
});
