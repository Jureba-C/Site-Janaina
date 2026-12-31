const fs = require("node:fs");
const sharp = require("sharp");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

let playwright;
try{
  playwright = require("playwright");
}catch{
  console.error("Playwright não encontrado. Instale uma vez com: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const RAIZ = path.join(__dirname, "..");
const PORTA = Number(process.env.CONFERIR_PORTA) || 3399;
const ORIGEM = `http://localhost:${PORTA}`;
const SAIDA = path.join(RAIZ, ".conferencia");
const BANCO = path.join(os.tmpdir(), `conferir-${process.pid}-${Date.now()}.db`);
const { caminhoDoProduto } = require("../js/produto-url.js");
const { subirPainelDeExemplo } = require("../test/apoio/painel-de-exemplo.js");

const TELAS = [
  { nome: "celular-360", viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { nome: "celular-390", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { nome: "tablet-768", viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { nome: "computador-1440", viewport: { width: 1440, height: 900 } },
  { nome: "computador-1920", viewport: { width: 1920, height: 1080 } },
];

const TELAS_SEM_CAPTURA = [
  { nome: "celular-320", viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true },
  { nome: "notebook-1024", viewport: { width: 1024, height: 768 } },
  { nome: "notebook-1180", viewport: { width: 1180, height: 820 } },
  { nome: "notebook-1366", viewport: { width: 1366, height: 650 } },
];

const PAGINAS_SEM_CAPTURA = ["inicio", "empresas", "produto", "categoria", "busca", "conta", "minha-conta", "acompanhar", "politica"];

const LOJA_SEM_ROLAGEM_LATERAL = ["inicio", "empresas", "produto", "categoria", "busca"];

const CABEM_NA_TELA = ["conta", "minha-conta", "avaliar", "pix", "sucesso", "erro", "pendente", "nova-senha", "nao-encontrada"];

const BARRAS_FIXAS = /\b(fazer|faixa-topo|cabecalho|simple-header|comprar|aviso-cookies|whatsapp-flutuante|passos-abas|galeria-palco)\b/;

const CAIXAS = require("../loja/src/modelo/caixas.json");

const PAGINAS = [
  ["inicio", "/"],
  ["produto", null],
  ["categoria", "/categoria/canecas"],
  ["busca", "/busca?q=caneca"],
  ["conta", "/conta.html"],
  ["empresas", "/empresas"],
  ["minha-conta", "/pedidos.html"],
  ["acompanhar", "/acompanhar-pedido.html"],
  ["avaliar", "/avaliar.html"],
  ["pix", "/pagamento-pix.html"],
  ["sucesso", "/pagamento-sucesso.html"],
  ["erro", "/pagamento-erro.html"],
  ["pendente", "/pagamento-pendente.html"],
  ["nova-senha", "/redefinir-senha.html"],
  ["politica", "/politica.html"],
  ["painel", "/admin.html"],
  ["nao-encontrada", "/pagina-que-nao-existe", 404],
];

function respostaEsperada(url, status, esperado){
  if(url.endsWith("/api/auth/me") && status === 401) return true;
  if(esperado && status === esperado) return true;
  return status < 400;
}

async function subirServidor(){
  const filho = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server.js"], {
    cwd: RAIZ,
    env: { ...process.env, DB_PATH: BANCO, PORT: String(PORTA), CLIENT_ORIGIN: ORIGEM, NODE_ENV: "development", MAINTENANCE_MODE: "false" },
    stdio: "ignore",
  });
  const limite = Date.now() + 15000;
  for(;;){
    try{ if((await fetch(ORIGEM + "/")).ok) return filho; }catch{}
    if(Date.now() > limite){ filho.kill(); throw new Error("o servidor não subiu em 15 s"); }
    await new Promise(r => setTimeout(r, 200));
  }
}

async function conferirRede(navegador, tela, rotaProduto, problemas){
  const { nome: nomeDaTela, ...opcoes } = tela;
  const anotar = texto => problemas.push(`[${nomeDaTela}] internet ruim: ${texto}`);
  const abrir = async (extra = {}) => {
    const contexto = await navegador.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR", ...extra });
    await contexto.addInitScript(() => { try{ localStorage.setItem("plc_cookie_consent", "seen"); }catch{} });
    const pagina = await contexto.newPage();
    pagina.on("pageerror", erro => anotar(`erro de JavaScript: ${erro.message}`));
    return { contexto, pagina };
  };
  const pecas = pagina => pagina.evaluate(() => [...document.querySelectorAll('img[src*="/img/prateleira/"]')].filter(i => {
    const r = i.getBoundingClientRect();
    return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  }).map(i => ({ src: i.getAttribute("src"), chegou: i.complete && i.naturalWidth > 0, borrao: getComputedStyle(i).backgroundImage.startsWith("url("), icone: "falhou" in i.dataset && !getComputedStyle(i).content.startsWith("url(") })));
  const montou = pagina => pagina.evaluate(() => Object.keys(document.querySelector("#loja") || {}).some(k => k.startsWith("__reactContainer")));

  await Promise.all([
    ...[["inicio", "/"], ["produto", rotaProduto], ["pedidos", "/pagina-que-nao-existe"]].map(async ([nome, rota]) => {
      const { contexto, pagina } = await abrir({ serviceWorkers: "block" });
      await pagina.route("**/img/prateleira/**", r => r.abort());
      await pagina.goto(ORIGEM + rota, { waitUntil: "load" });
      await pagina.waitForTimeout(800);
      const sem = await pecas(pagina);
      if(!sem.length) anotar(`${nome}: nenhuma peça para conferir`);
      for(const p of sem){
        if(!p.borrao) anotar(`${nome}: sem a imagem borrada de ${p.src}`);
        if(p.icone) anotar(`${nome}: ícone de imagem quebrada em ${p.src}`);
      }
      await pagina.screenshot({ path: path.join(SAIDA, `${nomeDaTela}-rede-sem-imagens-${nome}.png`) });
      await pagina.unroute("**/img/prateleira/**");
      await pagina.waitForFunction(() => !document.querySelector("img[data-falhou]"), null, { timeout: 9000 }).catch(() => anotar(`${nome}: as imagens que falharam não voltaram sozinhas`));
      let borradas = true;
      for(let i = 0; borradas && i < 15; i++){ await pagina.waitForTimeout(100); borradas = (await pecas(pagina)).some(p => p.chegou && p.borrao); }
      if(borradas) anotar(`${nome}: o borrão continua atrás da imagem pronta`);
      await contexto.close();
    }),
    (async () => {
      const { contexto, pagina } = await abrir({ serviceWorkers: "block" });
      let pedidos = 0;
      await pagina.route("**/js/loja/parte-*.js", r => (pedidos++ ? r.continue() : r.abort()));
      await pagina.goto(ORIGEM + rotaProduto, { waitUntil: "load" });
      await pagina.waitForTimeout(5000);
      if(!(await montou(pagina))) anotar("o programa da loja falhou uma vez e não tentou de novo");
      await contexto.setOffline(true);
      if(!(await pagina.locator(".aviso-rede").isVisible().catch(() => false))) anotar("não avisou que a internet caiu");
      const botao3d = pagina.locator(".galeria-3d");
      if(await botao3d.count()){
        await botao3d.click();
        await pagina.waitForTimeout(800);
        if(!(await pagina.locator("h1").count())) anotar("abrir o 3D sem internet derrubou a página");
        else if(!(await pagina.locator(".galeria-nota[role=status]").count())) anotar("o 3D sem internet não explicou o que houve");
      }
      const antes = await pagina.locator(".galeria-palco .peca3d > img").getAttribute("src");
      await pagina.evaluate(() => document.querySelector("button.cor:is([aria-pressed=false], [aria-checked=false]):not(#painel-letra *)")?.click());
      await pagina.waitForTimeout(400);
      if(antes === await pagina.locator(".galeria-palco .peca3d > img").getAttribute("src")) anotar("a cor não trocou sem internet");
      for(const p of await pecas(pagina)) if(!p.chegou && !p.borrao) anotar(`trocar a cor sem internet deixou ${p.src} vazia`);
      await pagina.screenshot({ path: path.join(SAIDA, `${nomeDaTela}-rede-caiu.png`) });
      await contexto.setOffline(false);
      await pagina.waitForFunction(() => !document.querySelector(".aviso-rede") && !document.querySelector("img[data-falhou]"), null, { timeout: 5000 }).catch(() => anotar("a página não se recuperou quando a internet voltou"));
      await contexto.close();
    })(),
    ...[false, true].map(async mexeu => {
      const { contexto, pagina } = await abrir({ serviceWorkers: "block" });
      let visitas = 0;
      await pagina.route(`${ORIGEM}/`, async r => {
        const resposta = await r.fetch();
        const html = await resposta.text();
        await r.fulfill({ response: resposta, body: visitas++ ? html : html.replace("</head>", '<link rel="prefetch" href="/js/loja/style-ANTIGA00.css"></head>') });
      });
      await pagina.goto(`${ORIGEM}/`, { waitUntil: "load" });
      if(mexeu) await pagina.evaluate(() => dispatchEvent(new Event("pointerdown")));
      await pagina.waitForTimeout(5000);
      const avisou = await pagina.locator(".aviso-rede", { hasText: "O site foi atualizado." }).isVisible();
      if(mexeu && (visitas !== 1 || !avisou)) anotar("versão antiga na tela de quem já estava usando: devia só avisar");
      if(!mexeu && (visitas !== 2 || avisou)) anotar(`versão antiga na tela: devia se atualizar sozinha uma vez (abriu ${visitas})`);
      const azuis = await pagina.evaluate(() => [...document.querySelectorAll("*")].filter(e => getComputedStyle(e).webkitTapHighlightColor !== "rgba(0, 0, 0, 0)").length);
      if(azuis) anotar(`${azuis} elementos com o realce azul do toque`);
      const selecionaveis = await pagina.evaluate(() => [...document.querySelectorAll("button, label")].filter(e => getComputedStyle(e).userSelect !== "none").length);
      if(selecionaveis) anotar(`${selecionaveis} botões com texto que fica azul ao segurar o dedo`);
      await contexto.close();
    }),
    (async () => {
      const { contexto, pagina } = await abrir();
      await pagina.goto(ORIGEM + rotaProduto, { waitUntil: "load" });
      const guardou = () => pagina.evaluate(async () => {
        if(!navigator.serviceWorker.controller) return false;
        return (await Promise.all(["/sem-internet.html", location.pathname, "/img/prateleira/palco_cinza.webp"].map(alvo => caches.match(alvo, { ignoreSearch: true })))).every(Boolean);
      });
      const prazo = Date.now() + 20000;
      while(!(await guardou()) && Date.now() < prazo) await pagina.waitForTimeout(300);
      if(!(await guardou())) anotar("a visita não ficou guardada no aparelho");
      await pagina.waitForTimeout(1500);
      await contexto.setOffline(true);
      await pagina.reload({ waitUntil: "load" }).catch(() => anotar("recarregar sem internet não abriu a página já vista"));
      await pagina.waitForTimeout(1200);
      const vistas = await pecas(pagina);
      if(!vistas.length || vistas.some(p => !p.chegou)) anotar("a página já vista abriu sem as peças quando faltou internet");
      if(!(await montou(pagina))) anotar("a página já vista abriu sem funcionar quando faltou internet");
      await pagina.screenshot({ path: path.join(SAIDA, `${nomeDaTela}-rede-guardada.png`) });
      await pagina.goto(`${ORIGEM}/politica.html`, { waitUntil: "load" }).catch(() => {});
      if((await pagina.locator("h1").textContent().catch(() => "")) !== "Você está sem internet") anotar("página nova sem internet não mostrou a tela de sem internet");
      await pagina.waitForTimeout(400);
      if((await pecas(pagina)).some(p => !p.chegou)) anotar("a tela de sem internet abriu sem a caneca");
      await pagina.screenshot({ path: path.join(SAIDA, `${nomeDaTela}-rede-sem-internet.png`) });
      await contexto.setOffline(false);
      await pagina.waitForFunction(() => document.querySelector("h1")?.textContent !== "Você está sem internet", null, { timeout: 6000 }).catch(() => anotar("a tela de sem internet não abriu a página quando a internet voltou"));
      const guardado = await pagina.evaluate(async () => "caches" in window && (await Promise.all((await caches.keys()).map(async n => (await (await caches.open(n)).keys()).map(r => new URL(r.url).pathname)))).flat());
      for(const rota of guardado || []) if(/^\/api\/(?!products\/photos\/|estampas\/)|admin\.html|pedidos\.html|conta\.html|acompanhar/.test(rota)) anotar(`guardou no aparelho o que não devia: ${rota}`);
      await contexto.close();
    })(),
  ]);
}

async function rolarAteOFim(pagina){
  await pagina.evaluate(async () => {
    for(let y = 0; y < document.body.scrollHeight; y += 500){
      window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
}

async function elementosCobertos(pagina){
  await pagina.mouse.move(1, 1);
  return pagina.evaluate(async (barras) => {
    const achados = new Set();
    const doc = document.documentElement;
    const naBarra = (el) => {
      for(let e = el; e && e !== document.body; e = e.parentElement){
        const pos = getComputedStyle(e).position;
        if(pos === "fixed") return true;
        if(pos === "sticky" && new RegExp(barras).test(String(e.className))) return true;
      }
      return false;
    };
    const descrever = (el) => {
      const classe = String(el.className?.baseVal ?? el.className ?? "").split(" ")[0];
      const texto = (el.textContent || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 30);
      return `${el.tagName.toLowerCase()}${classe ? "." + classe : ""}${texto ? " «" + texto + "»" : ""}`;
    };
    const passos = Math.min(16, Math.ceil(doc.scrollHeight / innerHeight) + 1);
    for(let i = 0; i < passos; i++){
      window.scrollTo(0, i * innerHeight * 0.8);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      for(const el of document.querySelectorAll("h1, h2, h3, p, a, button, label, input, select, textarea")){
        const caixa = el.getBoundingClientRect();
        const estilo = getComputedStyle(el);
        if(caixa.width < 8 || caixa.height < 8 || caixa.bottom < 0 || caixa.top > innerHeight) continue;
        if(!el.checkVisibility() || estilo.visibility === "hidden" || Number(estilo.opacity) === 0) continue;
        if(naBarra(el) || el.closest("[aria-hidden=true], dialog:not([open]), .visualmente-oculto, svg, [hidden]")) continue;
        const x = caixa.left + caixa.width / 2;
        const y = caixa.top + caixa.height / 2;
        if(x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        const topo = document.elementFromPoint(x, y);
        if(!topo || el.contains(topo) || topo.contains(el) || naBarra(topo)) continue;
        const caixaDoTopo = topo.getBoundingClientRect();
        const linkEsticado = topo.tagName === "A" && (x < caixaDoTopo.left || x > caixaDoTopo.right || y < caixaDoTopo.top || y > caixaDoTopo.bottom);
        if(linkEsticado && !el.matches("a, button, input, select, textarea, label")) continue;
        let cortado = false;
        for(let a = el.parentElement; a && a !== document.body; a = a.parentElement){
          const r = a.getBoundingClientRect();
          if(/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX) && (x < r.left || x > r.right)){ cortado = true; break; }
        }
        if(cortado) continue;
        achados.add(`${descrever(el)} fica por baixo de ${descrever(topo)}`);
      }
    }
    window.scrollTo(0, 0);
    return [...achados].slice(0, 8);
  }, BARRAS_FIXAS.source);
}

const claridade = cor => {
  const [r, g, b] = cor.map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

async function textosApagados(pagina){
  const textos = await pagina.evaluate(() => {
    const achados = [], andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while(andar.nextNode()){
      const el = andar.currentNode.parentElement, texto = andar.currentNode.textContent.trim();
      if(texto.length < 3 || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("svg, script, style, [aria-hidden=true], .visualmente-oculto, :disabled")) continue;
      const faixa = document.createRange();
      faixa.selectNodeContents(andar.currentNode);
      const r = faixa.getClientRects()[0];
      if(!r || r.width < 6 || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) continue;
      if(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.contains(el) === false && !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) continue;
      const estilo = getComputedStyle(el);
      achados.push({ texto: texto.slice(0, 30), cor: estilo.color.match(/[\d.]+/g).slice(0, 3).map(Number), tamanho: parseFloat(estilo.fontSize), x: r.left, y: r.top, w: r.width, h: r.height });
    }
    return achados;
  });
  const { data, info } = await sharp(await pagina.screenshot({ scale: "css" })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const apagados = [];
  for(const t of textos){
    const conta = new Map();
    for(let y = Math.ceil(t.y); y < t.y + t.h && y < info.height; y++) for(let x = Math.ceil(t.x); x < t.x + t.w && x < info.width; x += 2){
      const i = (y * info.width + x) * 3, cor = [data[i], data[i + 1], data[i + 2]].map(v => v & 252).join();
      conta.set(cor, (conta.get(cor) || 0) + 1);
    }
    const fundo = [...conta].sort((a, b) => b[1] - a[1])[0]?.[0].split(",").map(Number);
    if(!fundo) continue;
    const [clara, escura] = [claridade(t.cor), claridade(fundo)].sort((a, b) => b - a), contraste = (clara + 0.05) / (escura + 0.05);
    if(contraste > 1.1 && contraste < (t.tamanho >= 24 ? 3 : 4.5)) apagados.push(`texto apagado «${t.texto}» (contraste ${contraste.toFixed(1)})`);
  }
  return apagados;
}

async function focoEscondido(pagina, vezes){
  const escondidos = new Set();
  await pagina.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  for(let i = 0; i < vezes; i++){
    await pagina.keyboard.press("Tab");
    await pagina.waitForTimeout(40);
    const quem = await pagina.evaluate(() => {
      const el = document.activeElement, r = el.getBoundingClientRect();
      if(el === document.body || r.width < 8 || r.height < 8) return "";
      const x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), pontos = [0.2, 0.5, 0.8].map(v => r.top + r.height * v);
      const visto = pontos.some(y => { const topo = document.elementFromPoint(x, y); return topo && (el.contains(topo) || topo.contains(el) || topo.closest("label")?.contains(el)); });
      return visto ? "" : (el.getAttribute("aria-label") || el.textContent || el.id).trim().slice(0, 30);
    });
    if(quem) escondidos.add(`pelo teclado, «${quem}» fica escondido`);
  }
  return [...escondidos];
}

async function conferirPagina(contexto, tela, [nome, rota, esperado], problemas){
  const pagina = await contexto.newPage();
  const anotar = (texto) => problemas.push(`[${tela.nome}] ${nome}: ${texto}`);
  pagina.on("pageerror", erro => anotar(`erro de JavaScript — ${erro.message}`));
  pagina.on("console", msg => {
    if(msg.type() === "error" && !msg.text().startsWith("Failed to load resource")) anotar(`console — ${msg.text()}`);
  });
  pagina.on("response", r => {
    if(!respostaEsperada(r.url(), r.status(), r.url() === ORIGEM + rota ? esperado : null)) anotar(`${r.status()} em ${r.url().replace(ORIGEM, "")}`);
  });
  let capturando = false;
  const daCaptura = new WeakSet();
  pagina.on("request", req => { if(capturando) daCaptura.add(req); });
  pagina.on("requestfailed", req => {
    if(daCaptura.has(req) && req.failure()?.errorText === "net::ERR_ABORTED") return;
    if(req.url().startsWith(ORIGEM)) anotar(`falhou ${req.url().replace(ORIGEM, "")} (${req.failure()?.errorText})`);
  });
  await pagina.addInitScript(() => {
    window.pulo = 0;
    new PerformanceObserver(lista => {
      for(const e of lista.getEntries()) if(!e.hadRecentInput) window.pulo += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await pagina.goto(ORIGEM + rota, { waitUntil: "networkidle" });
  const abertura = await pagina.evaluate(() => ({
    pulo: window.pulo,
    escondidas: document.body.classList.contains("cliente")
      ? [...document.images].filter(i => i.naturalWidth && !i.getClientRects().length && ![...document.images].some(v => v.currentSrc === i.currentSrc && v.getClientRects().length)).map(i => i.getAttribute("src")) : [],
    letras: performance.getEntriesByType("resource").map(r => r.name).filter(n => /(fraunces|josefin|allura|manrope).*-latin\.woff2/.test(n)),
  }));
  if(abertura.pulo > 0.1) anotar(`a página pula enquanto abre (${abertura.pulo.toFixed(2)})`);
  for(const src of abertura.escondidas) anotar(`baixa imagem que não aparece ${src}`);
  for(const letra of abertura.letras) anotar(`baixa o arquivo completo de letras ${letra.split("/").pop()}`);
  await rolarAteOFim(pagina);
  await pagina.waitForTimeout(400);
  const medidas = await pagina.evaluate(() => ({
    largura: document.documentElement.scrollWidth,
    janela: window.innerWidth,
    sobra: document.documentElement.scrollHeight - window.innerHeight,
    imagens: [...document.images].filter(i => i.complete && i.getAttribute("src") && i.naturalWidth === 0).map(i => i.getAttribute("src")),
  }));
  if(medidas.largura > medidas.janela + 1) anotar(`rolagem para o lado (${medidas.largura}px numa tela de ${medidas.janela}px)`);
  const rodape = await pagina.evaluate(() => { const r = document.querySelector("body.cliente .rodape")?.getBoundingClientRect(); return r ? Math.round(innerHeight - r.bottom) : 0; });
  if(rodape > 1) anotar(`rodapé solto no meio da tela, com ${rodape} px vazios embaixo`);
  if(medidas.janela >= 1200 && CABEM_NA_TELA.includes(nome) && medidas.sobra > 4) anotar(`precisa rolar ${medidas.sobra}px para ver tudo no computador`);
  if(nome === "inicio" && medidas.janela >= 1200){
    const falta = await pagina.evaluate(() => {
      const passos = document.querySelector("#como-personalizar");
      passos.scrollIntoView({ behavior: "instant" });
      return Math.round(Math.max(...[...passos.querySelectorAll(".passos-texto p")].map(p => p.getBoundingClientRect().bottom)) - window.innerHeight);
    });
    if(falta > 0) anotar(`os três passos passam ${falta}px da tela`);
  }
  if(nome === "inicio" && await pagina.locator(".passos-palco").count()){
    await pagina.locator(".passos-palco").scrollIntoViewIfNeeded();
    await pagina.locator(".passos li button").nth(2).click();
    await pagina.waitForTimeout(3200);
    const fim = await pagina.evaluate(() => [".passos-etiqueta", ".passos li:last-child"].every(s => { const e = document.querySelector(s); return Boolean(e && getComputedStyle(e).visibility === "visible" && Number(getComputedStyle(e).opacity) > 0.9); }));
    if(!fim) anotar("o terceiro passo não termina com a caixa fechada e etiquetada");
    await pagina.locator(".passos li button").nth(0).click();
    await pagina.waitForTimeout(500);
    await pagina.locator(".passos-opcoes button").nth(1).click();
    if(!/estampa=/.test(await pagina.locator(".passos-texto > .botao").getAttribute("href"))) anotar("a estampa escolhida nos três passos não vai para o produto");
  }
  for(const src of medidas.imagens) anotar(`imagem quebrada ${src}`);
  for(const texto of await elementosCobertos(pagina)) anotar(texto);
  for(const texto of await textosApagados(pagina)) anotar(texto);
  const provisorio = (await pagina.locator("body").innerText()).match(/\[[^\]\n]*(confirmar|Janaina|orienta)[^\]\n]*\]/i);
  if(provisorio) anotar(`texto provisório à vista ${provisorio[0]}`);
  if(tela.hasTouch){
    const pequenos = await pagina.evaluate(() => [...document.querySelectorAll("button, select, .botao, input:not([type=checkbox], [type=radio], [type=file], [type=hidden])")]
      .filter(b => b.checkVisibility() && !b.closest("[aria-hidden=true], .banner-pontos, .passos li, .visualmente-oculto") && b.getBoundingClientRect().height < 43.5 && b.getBoundingClientRect().height > 2)
      .map(b => (b.getAttribute("aria-label") || b.textContent || b.id).trim().slice(0, 30)));
    for(const texto of new Set(pequenos)) anotar(`botão com menos de 44 px «${texto}»`);
  }
  if((tela.viewport?.width ?? 1440) < 700 && LOJA_SEM_ROLAGEM_LATERAL.includes(nome)){
    const rolam = await pagina.evaluate(() => [...document.querySelectorAll("#loja *")]
      .filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2)
      .map(e => String(e.className).split(" ")[0] || e.tagName.toLowerCase()));
    for(const classe of new Set(rolam)) anotar(`.${classe} obriga a deslizar para o lado no celular`);
  }
  if(!tela.semCaptura){
    fs.mkdirSync(path.join(SAIDA, tela.nome), { recursive: true });
    capturando = true;
    await pagina.screenshot({ path: path.join(SAIDA, tela.nome, `${nome}.png`), fullPage: true });
  }
  await pagina.close();
}

async function conferirCarrinho(contexto, tela, problemas){
  const pagina = await contexto.newPage();
  const anotar = (texto) => problemas.push(`[${tela.nome}] carrinho: ${texto}`);
  pagina.on("pageerror", erro => anotar(`erro de JavaScript — ${erro.message}`));
  await pagina.goto(ORIGEM + "/", { waitUntil: "networkidle" });
  const cartao = pagina.locator(".cartao-produto-nome a").first();
  if(!(await cartao.count())){ anotar("nenhum produto com botão na vitrine"); await pagina.close(); return; }
  await cartao.scrollIntoViewIfNeeded();
  await cartao.click();
  await pagina.waitForLoadState("networkidle");
  const nome = pagina.locator("#pers-nome");
  await abrirPasso(pagina, "nome");
  if(await nome.count()) await nome.fill("Teste");
  const botao = pagina.locator(".botao-comprar");
  if(!(await botao.count())){ anotar("a página do produto não tem o botão de adicionar"); await pagina.close(); return; }
  const aceite = pagina.locator(".caixa-aceite input");
  if(await aceite.count()){
    await botao.click();
    if(await pagina.locator("dialog.carrinho[open]").count()) anotar("o produto entrou no carrinho sem a conferência marcada");
    await aceite.check();
  }
  await botao.click();
  await pagina.waitForTimeout(700);
  const itens = await pagina.evaluate(() => {
    try{ return JSON.parse(localStorage.getItem("arte_carrinho_v1") || "[]").length; }catch{ return -1; }
  });
  const visivel = await pagina.locator("dialog.carrinho[open]").isVisible().catch(() => false);
  if(!visivel) anotar("o carrinho não abriu");
  fs.mkdirSync(path.join(SAIDA, tela.nome), { recursive: true });
  await pagina.screenshot({ path: path.join(SAIDA, tela.nome, "carrinho.png") });
  if(itens === 0) anotar("o produto não entrou no carrinho");
  if(itens === 1 && await aceite.count() && await nome.count()){
    await pagina.locator("dialog.carrinho").getByText("Editar", { exact: true }).click();
    await pagina.waitForURL(/editar=1/);
    await pagina.waitForLoadState("networkidle");
    await pagina.waitForTimeout(300);
    if((await nome.inputValue()) !== "Teste") anotar("Editar abriu o produto sem o nome escolhido");
    await abrirPasso(pagina, "nome");
    await nome.fill("Outro");
    await aceite.check();
    await botao.click();
    await pagina.waitForTimeout(700);
    const nomes = await pagina.evaluate(() => JSON.parse(localStorage.getItem("arte_carrinho_v1") || "[]").map(l => l.escolhas.personalizacao.nome).join("|"));
    if(nomes !== "Outro") anotar(`Editar deixou o carrinho com «${nomes}»`);
  }
  if(itens === 1){
    await pagina.locator("#cep-carrinho").fill("70297400");
    await pagina.locator("dialog.carrinho").getByRole("button", { name: "Calcular" }).click();
    const entrega = pagina.locator(".opcoes-entrega input").last();
    if(await entrega.waitFor({ timeout: 15000 }).then(() => true, () => false)){
      await entrega.check();
      await pagina.locator(".carrinho-rodape").getByRole("button", { name: "Continuar" }).click();
      await pagina.locator("#end-nome").waitFor({ timeout: 3000 }).catch(() => anotar("a etapa de entrega não abriu"));
      const desceu = await pagina.evaluate(() => document.querySelector(".carrinho-rolagem").scrollTop);
      if(desceu > 0) anotar(`a etapa de entrega abriu rolada ${desceu} px para baixo`);
      await pagina.screenshot({ path: path.join(SAIDA, tela.nome, "carrinho-entrega.png") });
    } else anotar("nenhuma entrega apareceu para o CEP");
  }
  await pagina.close();
}

async function abrirPasso(pagina, id){
  const aba = pagina.locator(`#aba-${id}`);
  if(await aba.count()) await aba.click();
}

async function clicar(pagina, alvo, anotar, descricao){
  try{
    await alvo.scrollIntoViewIfNeeded({ timeout: 3000 });
    await alvo.click({ timeout: 3000 });
    return true;
  }catch(erro){
    anotar(`não deu para clicar em ${descricao} (${erro.message.split("\n")[0].slice(0, 90)})`);
    return false;
  }
}

async function conferirInteracoes(contexto, tela, rotaProduto, rotaMagica, problemas){
  const pagina = await contexto.newPage();
  const anotar = (texto) => problemas.push(`[${tela.nome}] interação: ${texto}`);
  pagina.on("pageerror", erro => anotar(`erro de JavaScript — ${erro.message}`));
  pagina.on("console", msg => {
    if(msg.type() === "error" && /Content Security Policy|violates/i.test(msg.text())) anotar(`bloqueado pela política de segurança — ${msg.text().slice(0, 140)}`);
  });
  const celular = tela.viewport.width < 900;

  await pagina.goto(ORIGEM + "/", { waitUntil: "networkidle" });
  await pagina.waitForTimeout(500);
  const slides = await pagina.locator(".banner-slide").count();
  if(slides !== 3) anotar(`o banner do topo tem ${slides} slides, devia ter 3`);
  const ponto = pagina.locator(".banner-ponto").nth(1);
  if(await ponto.count() && await clicar(pagina, ponto, anotar, "bolinha do banner")){
    if((await ponto.getAttribute("aria-current")) !== "true") anotar("a bolinha do banner não trocou o slide");
    const visiveis = await pagina.locator(".banner-slide").evaluateAll(l => l.filter(e => e.checkVisibility({ visibilityProperty: true })).length);
    if(visiveis !== 1) anotar(`depois da troca, ${visiveis} banners ficaram à mostra`);
  }
  const coracao = pagina.locator(".botao-favorito").first();
  if(await coracao.count() && await clicar(pagina, coracao, anotar, "coração de favorito")){
    if((await coracao.getAttribute("aria-pressed")) !== "true") anotar("o coração não marcou o favorito");
  }
  if(celular){
    for(const [y, some] of [[0, true], [600, true], [1200, true], [1000, false]]){
      await pagina.evaluate(ate => window.scrollTo({ top: ate, behavior: "instant" }), y);
      await pagina.waitForTimeout(400);
      if((await pagina.locator(".whatsapp-flutuante").evaluate(e => getComputedStyle(e).visibility === "hidden")) !== some) anotar(`o botão do WhatsApp ${some ? "não saiu da frente ao descer" : "não voltou ao subir"}`);
    }
  }
  await pagina.evaluate(() => window.scrollTo(0, 0));
  if(celular){
    if(await clicar(pagina, pagina.getByRole("button", { name: "Abrir menu" }), anotar, "abrir menu")){
      if(!(await pagina.locator("dialog.gaveta[open]").isVisible().catch(() => false))) anotar("o menu do celular não abriu");
      await pagina.keyboard.press("Escape");
    }
  }else{
    const ocasiao = pagina.locator(".menu-categorias button.menu-link").first();
    if(await ocasiao.count() && await clicar(pagina, ocasiao, anotar, "menu Por ocasião")){
      if((await ocasiao.getAttribute("aria-expanded")) !== "true") anotar("o menu Por ocasião não abriu");
      await pagina.keyboard.press("Escape");
    }
  }
  if(celular){
    const lupa = pagina.locator("button[aria-controls=busca-celular-linha]");
    if(await clicar(pagina, lupa, anotar, "lupa da busca")){
      if(!(await pagina.locator("#busca-celular").isVisible().catch(() => false))) anotar("a lupa não abriu a busca no celular");
    }
  }
  const busca = pagina.locator("input[role=combobox]:visible").first();
  if(await busca.count()){
    await busca.fill("can");
    try{ await pagina.locator(".busca-sugestoes:visible li").first().waitFor({ timeout: 3000 }); }
    catch{ anotar("a busca não mostrou sugestões"); }
    await busca.fill("");
  }

  if(rotaProduto){
    const atrasar = async (rota) => { await new Promise(pronto => setTimeout(pronto, 700)); await rota.continue(); };
    await pagina.route("**/js/loja/*.js", atrasar);
    await pagina.goto(ORIGEM + rotaProduto, { waitUntil: "domcontentloaded" });
    if(await pagina.locator("#pers-nome").count()){
      await abrirPasso(pagina, "nome");
      await pagina.locator("#pers-nome").evaluate(e => { e.value = "Cedo"; e.dispatchEvent(new Event("input", { bubbles: true })); });
      await pagina.locator(".caixa-personalizar .marcar input").last().click();
      await pagina.waitForLoadState("networkidle");
      await pagina.waitForTimeout(600);
      if((await pagina.locator("#pers-nome").inputValue()) !== "Cedo" || !(await pagina.locator("#nome-ajuda").textContent()).startsWith("4 ")) anotar("o nome digitado antes de a página terminar de abrir se perdeu");
      if(await pagina.locator(".caixa-personalizar .marcar input").last().isChecked()) anotar("a opção desmarcada antes de a página terminar de abrir voltou");
      if(!(await pagina.locator("#pers-nome").isVisible())) anotar("o passo tocado antes de a página terminar de abrir não abriu");
    }
    await pagina.unroute("**/js/loja/*.js", atrasar);
    await pagina.goto(ORIGEM + rotaProduto, { waitUntil: "networkidle" });
    await pagina.waitForTimeout(500);
    if(await pagina.locator("#pers-nome").count()){
      await abrirPasso(pagina, "nome");
      const antes = await pagina.locator("#pers-nome").inputValue();
      await pagina.locator("#pers-nome").focus();
      await pagina.evaluate(() => addEventListener("input", () => document.fonts.dispatchEvent(new Event("loadingdone")), { capture: true, once: true }));
      await pagina.keyboard.press("End");
      await pagina.keyboard.type("B");
      await pagina.waitForTimeout(150);
      if((await pagina.locator("#pers-nome").inputValue()) !== antes + "B") anotar("uma letra digitada se perdeu enquanto a página se redesenhava");
      await pagina.locator("#pers-nome").fill(antes);
      await pagina.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); });
    }
    if(celular && await pagina.locator("#pers-nome").count()){
      const topo = await pagina.locator(".caixa-personalizar").evaluate(e => Math.round(e.getBoundingClientRect().top + scrollY));
      if(tela.viewport.width < 700 && topo > 900) anotar(`a personalização só começa em ${topo}px, longe da foto`);
      await abrirPasso(pagina, "arte");
      const soFoto = pagina.locator(".arte-opcao", { hasText: "Só foto" });
      if(await soFoto.count()){
        await soFoto.scrollIntoViewIfNeeded();
        const antes = await soFoto.evaluate(e => e.getBoundingClientRect().top);
        await soFoto.click();
        await pagina.waitForTimeout(200);
        const pulo = Math.round(await soFoto.evaluate(e => e.getBoundingClientRect().top) - antes);
        if(Math.abs(pulo) > 2) anotar(`escolher a arte fez a tela pular ${pulo}px`);
        await pagina.locator(".arte-opcao").first().click();
      }
    }
    const folga = await pagina.evaluate(caixas => {
      const palco = document.querySelector(".galeria-palco"), peca = palco?.querySelector(".peca3d");
      return peca ? Math.round(peca.getBoundingClientRect().top + peca.getBoundingClientRect().height * caixas[peca.querySelector("img").src.match(/(?:larga|verso)-([^.~]+)/)[1]][1] - palco.getBoundingClientRect().top - (parseFloat(getComputedStyle(palco).getPropertyValue("--corte")) || 0)) : 9;
    }, CAIXAS);
    if(folga < 0) anotar(`a peça sai ${-folga}px por cima da foto`);
    if(await pagina.locator("#pers-nome").count()){
      await abrirPasso(pagina, "nome");
      await pagina.locator("#pers-nome").fill("");
      if(!(await pagina.locator(".sem-nome").count())) anotar("a peça sem nome não avisa antes de comprar");
      await pagina.locator("#pers-nome").fill("Lara");
      await pagina.waitForTimeout(150);
      if(await pagina.locator(".sem-nome").count()) anotar("o aviso de peça sem nome não sumiu depois de escrever");
    }
    if(celular && await pagina.locator(".galeria-palco.acompanha").count()){
      await pagina.locator(".caixa-personalizar").evaluate(e => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 250, behavior: "instant" }));
      await pagina.waitForTimeout(300);
      const presa = await pagina.evaluate(() => {
        const palco = document.querySelector(".galeria-palco"), peca = palco.querySelector(".peca3d").getBoundingClientRect(), meio = document.elementFromPoint(peca.left + peca.width * 0.4, peca.top + peca.height / 2);
        return { pequena: palco.classList.contains("pequena"), dentro: peca.bottom > 0 && peca.top < innerHeight / 2, coberta: !palco.contains(meio) };
      });
      if(!presa.pequena || !presa.dentro) anotar("a caneca não acompanhou a personalização");
      if(presa.coberta) anotar("alguma coisa cobriu a caneca que acompanha");
      await pagina.evaluate(() => window.scrollTo(0, 0));
    }
    for(const texto of await focoEscondido(pagina, 45)) anotar(texto);
    const verso = pagina.locator(".galeria-lados [role=tab]").nth(1);
    if(await verso.count() && await clicar(pagina, verso, anotar, "Verso")){
      if((await verso.getAttribute("aria-selected")) !== "true") anotar("o botão Verso não virou a prévia");
    }
    const campoNome = pagina.locator("#pers-nome");
    await abrirPasso(pagina, "estampa");
    for(const estampa of await pagina.locator(".estampa-opcao").all()){
      await estampa.click();
      const encosta = await pagina.evaluate(() => {
        const lista = document.querySelector(".colecao")?.getBoundingClientRect();
        const texto = document.createRange();
        texto.selectNodeContents(document.querySelector(".seletor-estampa legend"));
        return lista && [...texto.getClientRects()].some(t => t.right > lista.left && t.bottom > lista.top && t.top < lista.bottom);
      });
      if(encosta) anotar(`o nome da estampa «${(await estampa.textContent()).trim()}» encosta na lista de coleções`);
    }
    await abrirPasso(pagina, "nome");
    if(await campoNome.count()) await campoNome.fill("Madrinha Lara");
    const tresD = pagina.getByRole("button", { name: "Ver em 3D" });
    if(await tresD.count() && await clicar(pagina, tresD, anotar, "Ver em 3D")){
      try{ await pagina.locator(".galeria-palco canvas").waitFor({ timeout: 8000 }); }
      catch{ anotar("a prévia em 3D não abriu"); }
      if(await campoNome.count()){
        const textos = await pagina.locator(".arte-escondida text").allTextContents().catch(() => []);
        if(!textos.join(" ").replace(/\s+/g, "").includes("MadrinhaLara")) anotar("a prévia em 3D não recebeu o nome digitado");
      }
    }
  }
  if(rotaMagica){
    await pagina.goto(ORIGEM + rotaMagica, { waitUntil: "networkidle" });
    await pagina.waitForTimeout(500);
    const calor = pagina.locator(".galeria-calor");
    if(await calor.count()){
      if((await calor.getAttribute("aria-pressed")) !== "true") anotar("a caneca mágica não abriu quente, como na capa");
      if(await clicar(pagina, calor, anotar, "Esfriar") && (await calor.getAttribute("aria-pressed")) !== "false") anotar("a caneca mágica não esfriou");
    }
  }
  await pagina.close();
}

async function conferirBanner(navegador, tela, problemas){
  const { nome: nomeDaTela, ...opcoes } = tela;
  const contexto = await navegador.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR", serviceWorkers: "block" });
  const anotar = (texto) => problemas.push(`[${nomeDaTela}] banner: ${texto}`);
  await contexto.addInitScript(() => localStorage.setItem("plc_cookie_consent", "seen"));
  const pagina = await contexto.newPage();
  pagina.on("pageerror", erro => anotar(`erro de JavaScript — ${erro.message}`));
  const segurar = async (rota) => { await new Promise(pronto => setTimeout(pronto, 1500)); await rota.continue().catch(() => {}); };
  await pagina.route("**/js/loja/parte-*.js", segurar);
  await pagina.goto(ORIGEM + "/", { waitUntil: "domcontentloaded" });
  await pagina.locator("#nome-da-vitrine").fill("Lia");
  await pagina.locator(".cartao-produto-nome a").first().click();
  await pagina.waitForURL("**/produto/**", { waitUntil: "networkidle" });
  if((await pagina.locator("#pers-nome").inputValue()) !== "Lia") anotar("quem clicou antes de a página terminar de abrir perdeu o nome");
  await pagina.unroute("**/js/loja/parte-*.js", segurar);
  await pagina.evaluate(() => localStorage.removeItem("arte_nome_v1"));
  await pagina.goto(ORIGEM + "/", { waitUntil: "networkidle" });
  if(!(await pagina.locator('.cabecalho-grade a[href="/conta.html"]:visible').count())) anotar("o topo não mostra o botão de entrar na conta");
  const altura = await pagina.locator(".banner").evaluate(e => e.offsetHeight);
  if(altura > (opcoes.viewport.width < 700 ? 300 : 400)) anotar(`o banner ficou alto demais (${altura}px)`);
  if(!(await pagina.locator('#vitrine-painel image[href*="/api/estampas/"], #vitrine-painel image[href^="data:image/png"]').count())) anotar("sem nome, as peças da vitrine não mostram a estampa da capa");
  await pagina.locator("#nome-da-vitrine").fill("Lara");
  await pagina.waitForTimeout(400);
  if(!(await pagina.locator("#vitrine-painel").textContent()).includes("Lara")) anotar("as peças da vitrine não acompanharam o nome");
  await pagina.screenshot({ path: path.join(SAIDA, nomeDaTela, "vitrine-com-nome.png"), fullPage: true });
  await pagina.locator(".cartao-produto-nome a").first().click();
  await pagina.waitForLoadState("networkidle");
  if(/lara/i.test(pagina.url())) anotar("o nome foi parar no endereço");
  if((await pagina.locator("#pers-nome").inputValue()) !== "Lara") anotar("o produto não abriu com o nome");
  await pagina.goto(ORIGEM + "/empresas", { waitUntil: "networkidle" });
  await pagina.evaluate(() => { window.open = (link) => { window.pedido = decodeURIComponent(link); return true; }; });
  await pagina.locator("#orcamento button[type=submit]").click();
  if(!(await pagina.locator(".orcamento-erro").textContent())) anotar("o orçamento foi sem nenhuma peça marcada");
  await pagina.getByLabel("Garrafa térmica").check();
  await pagina.getByLabel("Nome da empresa").fill("Padaria Sol");
  await pagina.locator(".pe-vitrine").scrollIntoViewIfNeeded();
  await pagina.locator(".pe-vitrine canvas[data-pronta]").waitFor({ timeout: 15000 }).catch(() => anotar("o nome da empresa não apareceu nas peças"));
  await pagina.locator("#orcamento button[type=submit]").click();
  const pedido = await pagina.evaluate(() => window.pedido || "");
  if(!/Garrafa térmica/.test(pedido) || !/Quantidade: 30/.test(pedido) || !/Padaria Sol/.test(pedido)) anotar("o orçamento não levou a peça e a quantidade para o WhatsApp");
  await contexto.close();
}

async function conferirNome(navegador, tela, rotaProduto, problemas){
  const { nome: nomeDaTela, ...opcoes } = tela;
  for(const bloqueado of [false, true]){
    const contexto = await navegador.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR", serviceWorkers: "block" });
    const anotar = (texto) => problemas.push(`[${nomeDaTela}] nome${bloqueado ? " sem armazenamento" : ""}: ${texto}`);
    await contexto.addInitScript((bloquear) => {
      if(bloquear) Object.defineProperty(window, "localStorage", { get(){ throw new DOMException("bloqueado", "SecurityError"); } });
      else if(!sessionStorage.getItem("nome-posto")){
        sessionStorage.setItem("nome-posto", "1");
        localStorage.setItem("plc_cookie_consent", "seen");
        localStorage.setItem("arte_nome_v1", "Lara");
      }
    }, bloqueado);
    const pagina = await contexto.newPage();
    pagina.on("pageerror", erro => anotar(`erro de JavaScript — ${erro.message}`));
    await pagina.goto(ORIGEM + "/categoria/canecas", { waitUntil: "networkidle" });
    await pagina.waitForTimeout(300);
    if(bloqueado){
      if(!(await pagina.locator(".cartao-produto").count())) anotar("a categoria não abriu");
      await contexto.close();
      continue;
    }
    const comNome = (texto) => pagina.locator(".cartao-produto-foto svg defs text").filter({ hasText: texto }).count();
    const cartoes = await pagina.locator(".cartao-produto").count();
    await pagina.locator(".cartao-produto-foto svg defs text").filter({ hasText: "Lara" }).first().waitFor({ state: "attached", timeout: 5000 }).catch(() => {});
    if((await comNome("Lara")) !== cartoes) anotar(`só ${await comNome("Lara")} de ${cartoes} cartões mostram o nome`);
    await pagina.locator(".faixa-nome").getByRole("button", { name: "Trocar" }).click();
    await pagina.locator("#nome-da-lista").fill("Zoé 🌸");
    await pagina.waitForTimeout(300);
    if((await comNome("Zoé")) !== cartoes) anotar("trocar o nome não mudou os cartões");
    fs.mkdirSync(path.join(SAIDA, nomeDaTela), { recursive: true });
    await pagina.screenshot({ path: path.join(SAIDA, nomeDaTela, "nome-categoria.png") });
    if(rotaProduto){
      await pagina.goto(ORIGEM + rotaProduto, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(300);
      const preenchido = await pagina.locator("#pers-nome").inputValue();
      if(preenchido !== "Zoé") anotar(`o produto abriu com «${preenchido}» em vez de «Zoé»`);
      await pagina.goto(ORIGEM + "/categoria/canecas", { waitUntil: "networkidle" });
    }
    await pagina.locator(".faixa-nome").getByRole("button", { name: "Trocar" }).click();
    await pagina.getByRole("button", { name: "Apagar o nome" }).click();
    await pagina.waitForTimeout(300);
    if(await comNome("Zoé")) anotar("apagar o nome não limpou os cartões");
    if(await pagina.evaluate(() => localStorage.getItem("arte_nome_v1"))) anotar("o nome apagado continuou guardado");
    await contexto.close();
  }
}

async function conferirPrevia(navegador, tela, rotaProduto, problemas){
  const { nome: nomeDaTela, ...opcoes } = tela;
  const nomeUsado = "Quitéria";
  for(const compartilha of [true, false]){
    const contexto = await navegador.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR", serviceWorkers: "block" });
    const anotar = (texto) => problemas.push(`[${nomeDaTela}] mandar a prévia${compartilha ? "" : " sem compartilhar"}: ${texto}`);
    await contexto.addInitScript(({ pode, nome }) => {
      localStorage.setItem("plc_cookie_consent", "seen");
      localStorage.setItem("arte_nome_v1", nome);
      window.mandados = [];
      navigator.canShare = () => pode;
      navigator.share = async (d) => {
        window.mandados.push(d.files.map(f => `${f.name} ${f.type}`).join());
        if(window.mandados.length === 1) throw new DOMException("cancelado", "AbortError");
      };
    }, { pode: compartilha, nome: nomeUsado });
    const pagina = await contexto.newPage();
    pagina.on("pageerror", erro => anotar(`erro de JavaScript — ${erro.message}`));
    pagina.on("request", r => { if(/^http/.test(r.url()) && decodeURIComponent(r.url() + (r.postData() || "")).includes(nomeUsado)) anotar(`o nome foi para ${r.url()}`); });
    await pagina.goto(ORIGEM + rotaProduto, { waitUntil: "networkidle" });
    await pagina.locator(".mandar-previa").click();
    const imagem = pagina.locator(".janela-previa-imagem img");
    await imagem.waitFor({ timeout: 15000 }).catch(() => anotar("a imagem não apareceu"));
    const medida = await imagem.evaluate(async i => { await i.decode(); return `${i.naturalWidth}x${i.naturalHeight}`; }).catch(() => "nenhuma");
    if(medida !== "1080x1920") anotar(`a imagem saiu com ${medida}`);
    fs.mkdirSync(path.join(SAIDA, nomeDaTela), { recursive: true });
    await pagina.screenshot({ path: path.join(SAIDA, nomeDaTela, `mandar-previa${compartilha ? "" : "-salvar"}.png`) });
    const botao = pagina.locator(".janela-previa").getByRole("button", { name: "Compartilhar" });
    if(compartilha){
      await botao.click();
      await botao.click({ timeout: 3000 }).catch(() => anotar("cancelar tirou o botão de compartilhar"));
      const mandados = await pagina.evaluate(() => window.mandados);
      if(mandados.join("|") !== "previa-arte-canecas.jpg image/jpeg|previa-arte-canecas.jpg image/jpeg") anotar(`compartilhou «${mandados.join("|")}»`);
    }else{
      if(await botao.count()) anotar("ofereceu compartilhar sem poder");
      if((await pagina.locator(".janela-previa a[download]").count()) !== 1) anotar("faltou salvar a imagem");
      const link = decodeURIComponent(await pagina.locator(".janela-previa .pedir-whatsapp").getAttribute("href"));
      if(!link.includes(rotaProduto)) anotar(`o link do WhatsApp ficou ${link}`);
    }
    await pagina.locator(".janela-previa").getByRole("button", { name: "Fechar" }).click();
    await pagina.locator(".janela-previa").waitFor({ state: "detached", timeout: 3000 }).catch(() => anotar("a janela não fechou"));
    await contexto.close();
  }
}

const ABAS_DO_PAINEL = ["producao", "pedidos", "produtos", "estampas", "clientes", "avaliacoes", "cupons", "dashboard", "loja"];
const FICHAS_DO_PAINEL = ["pedidos", "produtos", "estampas", "clientes", "cupons"];
const TELAS_DO_DIA = ["celular-390", "computador-1440"];
const AJUSTES_DO_PAINEL = ["regras", "categorias", "depoimentos", "novidades", "mensagens", "avisos", "copia", "seguranca"];

async function conferirPainel(navegador, tela, parte, loja, problemas){
  const { nome: nomeDaTela, ...opcoes } = tela;
  const contexto = await navegador.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR", extraHTTPHeaders: { "X-Forwarded-For": loja.outroAparelho() } });
  await contexto.addInitScript(() => localStorage.setItem("plc_cookie_consent", "seen"));
  await contexto.addCookies([loja.entrar()]);
  const pagina = await contexto.newPage();
  let lugar = "abertura";
  let vencido = false;
  const anotar = (texto) => problemas.push(`[${nomeDaTela}] painel, ${lugar}: ${texto}`);
  pagina.on("pageerror", erro => anotar(`erro de JavaScript — ${erro.message}`));
  const buscaCortada = texto => lugar === "sem internet" && texto === "An unknown error occurred when fetching the script.";
  pagina.on("console", msg => { if(msg.type() === "error" && !msg.text().startsWith("Failed to load resource") && !buscaCortada(msg.text())) anotar(`console — ${msg.text()}`); });
  pagina.on("response", r => { if(r.status() >= 400 && !(vencido && r.status() === 401)) anotar(`${r.status()} em ${r.url().replace(loja.origem, "")}`); });
  fs.mkdirSync(path.join(SAIDA, nomeDaTela), { recursive: true });

  const olhar = async (onde) => {
    lugar = onde;
    await pagina.waitForLoadState("networkidle");
    await rolarAteOFim(pagina);
    const medidas = await pagina.evaluate(() => ({
      largura: document.documentElement.scrollWidth,
      janela: innerWidth,
      quebradas: [...document.images].filter(i => i.complete && i.getAttribute("src") && !i.naturalWidth).map(i => i.getAttribute("src")),
      pequenos: [...document.querySelectorAll(".admin-tab-panel:not(.d-none) button, .admin-tab-panel:not(.d-none) a, .embaixo button")]
        .filter(b => b.checkVisibility() && b.getBoundingClientRect().height < 43.5).map(b => (b.getAttribute("aria-label") || b.textContent).trim().slice(0, 30)),
    }));
    if(medidas.largura > medidas.janela + 1) anotar(`rolagem para o lado (${medidas.largura}px numa tela de ${medidas.janela}px)`);
    for(const src of medidas.quebradas) anotar(`imagem quebrada ${src}`);
    if(opcoes.hasTouch) for(const texto of new Set(medidas.pequenos)) anotar(`botão com menos de 44 px «${texto}»`);
    for(const texto of await elementosCobertos(pagina)) anotar(texto);
    await pagina.screenshot({ path: path.join(SAIDA, nomeDaTela, `painel-${onde}.png`), fullPage: true });
  };
  const irPara = async (aba) => {
    lugar = aba;
    const direto = pagina.locator(`[data-tab="${aba}"]:visible`);
    if(await direto.count()) return clicar(pagina, direto.first(), anotar, `aba ${aba}`);
    await clicar(pagina, pagina.locator('[data-tab="mais"]:visible'), anotar, "Mais");
    return clicar(pagina, pagina.locator(`[data-tab-ir="${aba}"]:visible`), anotar, `aba ${aba}`);
  };
  const dentro = (aba, alvo) => pagina.locator(`[data-tab-panel="${aba}"] ${alvo}`).first();

  const partes = {
    async abas(){
      for(const aba of ABAS_DO_PAINEL) if(await irPara(aba)) await olhar(aba);
      const mais = pagina.locator('[data-tab="mais"]:visible');
      if(await mais.count() && await clicar(pagina, mais, anotar, "Mais")) await olhar("mais");
    },
    async fichas(){
      for(const aba of FICHAS_DO_PAINEL){
        if(!(await irPara(aba)) || !(await clicar(pagina, dentro(aba, '[data-abre]:not([data-abre="novo"])'), anotar, `primeiro item de ${aba}`))) continue;
        await olhar(`${aba}-aberto`);
        await pagina.goBack();
      }
    },
    async ajustes(){
      await irPara("loja");
      for(const parte of AJUSTES_DO_PAINEL){
        if(!(await clicar(pagina, dentro("loja", `[data-abre="${parte}"]`), anotar, `ajuste ${parte}`))) continue;
        await olhar(`ajuste-${parte}`);
        await pagina.goBack();
      }
    },
    async producao(){
      for(const [etapa, referencia] of Object.entries(loja.pedidos)){
        if(etapa === "falta") continue;
        lugar = `produção ${etapa}`;
        await pagina.locator("#producaoBusca").fill(referencia.slice(0, 8), { timeout: 5000 });
        if(!(await clicar(pagina, pagina.locator(`#producaoTela [data-pedido="${referencia}"]`), anotar, `pedido em ${etapa}`))) continue;
        await olhar(`producao-${etapa}`);
        await clicar(pagina, pagina.locator('#producaoTela [data-a="lista"]'), anotar, "Todos os pedidos");
      }
    },
    async quedas(){
      const salvar = pagina.locator("#produtosTela .fazer .pri");
      const janela = (texto) => pagina.locator("dialog[open]", { hasText: texto });
      const nome = `Caneca de teste ${nomeDaTela}`;
      await irPara("produtos");
      await pagina.locator("#produtosTela .cartao").last().click();
      await pagina.locator('#produtosTela [data-p="nome"]').fill(nome);
      lugar = "sem internet";
      await contexto.setOffline(true);
      await salvar.click();
      await janela("Você está sem internet").getByRole("button").click();
      if((await pagina.locator('#produtosTela [data-p="nome"]').inputValue()) !== nome) anotar("o que estava escrito se perdeu");
      await contexto.setOffline(false);
      lugar = "acesso vencido";
      await contexto.clearCookies();
      vencido = true;
      await salvar.click();
      await janela("Seu acesso terminou").waitFor();
      await pagina.screenshot({ path: path.join(SAIDA, nomeDaTela, "painel-acesso-vencido.png") });
      const [entrada] = await Promise.all([contexto.waitForEvent("page"), pagina.getByRole("link", { name: "Entrar", exact: true }).click()]);
      await entrada.close();
      await contexto.addCookies([loja.entrar()]);
      await pagina.getByRole("button", { name: "Já entrei" }).click();
      await pagina.getByText("Salvo na loja.").waitFor();
      if(!(await pagina.locator("#produtosTela .cartao", { hasText: nome }).count())) anotar("depois de entrar de novo, o nome novo não ficou salvo");
    },
    async dia(){
      const fazer = (acao) => pagina.locator(`#producaoTela .fazer [data-a="${acao}"]`).first();
      const passo = async (nome, acao, depois) => {
        lugar = `dia da Janaina, ${nome}`;
        await fazer(acao).click();
        await depois?.();
        await pagina.waitForFunction(() => !document.querySelector("#producaoTela[aria-busy]"));
      };
      const simNaJanela = (titulo) => pagina.locator("dialog[open]", { hasText: titulo }).locator(".pri").click();
      const conferirPacote = async () => {
        for(let i = 0; i < 3; i++) await pagina.locator("#producaoTela .checar button").nth(i).click();
        await passo("fechar o pacote", "fechar", () => pagina.getByText("Pacote conferido.").waitFor());
      };
      const abrirPedido = async (referencia) => {
        await pagina.goto(`${loja.origem}/admin.html?dia=${referencia}`, { waitUntil: "networkidle" });
        await pagina.locator("#producaoBusca").fill(referencia.slice(0, 8));
        await pagina.locator(`#producaoTela [data-pedido="${referencia}"]`).click();
      };
      await contexto.route(/api\.whatsapp\.com|wa\.me/, rota => rota.fulfill({ body: "WhatsApp de teste" }));
      const comEnvio = loja.pedido(`Dia ${nomeDaTela}`, [loja.peca(6, 1, { nome: "Lia", aprovarWhatsApp: true }), loja.peca(1, 2, { nome: "Teo" })]);
      const comRetirada = loja.pedido(`Retirada ${nomeDaTela}`, [loja.peca(1, 1, { nome: "Bia" })], { pronto: true, retirada: true });

      lugar = "dia da Janaina, pedido novo";
      await abrirPedido(comEnvio);
      await passo("mandar a arte", "mandar", () => simNaJanela("Mande a arte"));
      await passo("cliente aprovou", "aprovou", () => fazer("baixartudo").waitFor());
      const [arquivo] = await Promise.all([pagina.waitForEvent("download"), passo("baixar tudo", "baixartudo", () => fazer("peca").waitFor())]);
      if(!/\.zip$/.test(arquivo.suggestedFilename())) anotar(`baixou ${arquivo.suggestedFilename()} em vez do pacote`);
      await passo("primeira peça", "peca", () => pagina.getByText("1 de 2 prontas").waitFor());
      await passo("segunda peça", "peca", () => fazer("embalar").waitFor());
      await passo("embalar", "embalar", () => pagina.locator("#producaoTela .checar").waitFor());
      await conferirPacote();
      await pagina.locator('#producaoTela [data-a="comprar"]:not([disabled])').waitFor();
      await passo("comprar a etiqueta", "comprar", () => simNaJanela("Comprar a etiqueta de"));
      const [etiqueta] = await Promise.all([contexto.waitForEvent("page"), passo("imprimir a etiqueta", "imprimir", () => fazer("postei").waitFor())]);
      await etiqueta.getByText("Etiqueta de teste").waitFor();
      await etiqueta.close();
      await passo("postar", "postei", () => simNaJanela("O pacote já foi postado?"));
      await passo("chegou", "entregue", () => pagina.getByText("Pedido entregue.").waitFor());

      await abrirPedido(comRetirada);
      await conferirPacote();
      const [conversa] = await Promise.all([contexto.waitForEvent("page"), passo("avisar a retirada", "avisar", () => fazer("retirou").waitFor())]);
      if(!decodeURIComponent(conversa.url()).includes("ficou pronto")) anotar("o aviso de retirada abriu sem a mensagem");
      await conversa.close();
      await passo("cliente retirou", "retirou", () => pagina.getByText("Pedido entregue.").waitFor());

      lugar = "dia da Janaina, produto novo";
      const nome = `Caneca do dia ${nomeDaTela}`;
      await irPara("produtos");
      await pagina.locator('#produtosTela [data-abre="novo"]').click();
      await pagina.locator('#produtosTela [data-p="nome"]').fill(nome);
      await pagina.locator('#produtosTela [data-p="preco"]').fill("49.9");
      await pagina.locator("#produtosTela .fazer .pri").click();
      await pagina.locator("#produtosTela h1", { hasText: nome }).waitFor();
      const { products } = await (await fetch(`${loja.origem}/api/products`)).json();
      if(!products.some(p => p.name === nome && Number(p.price) === 49.9)) anotar("o produto novo não apareceu na loja");

      lugar = "dia da Janaina, cupom";
      const codigo = `DIA${opcoes.viewport.width}`;
      await pagina.goto(`${loja.origem}/admin.html?dia=cupom`, { waitUntil: "networkidle" });
      await irPara("cupons");
      await pagina.locator('#cuponsTela [data-abre="novo"]').click();
      await pagina.locator('#cuponsTela [data-c="codigo"]').fill(codigo);
      await pagina.locator('#cuponsTela [data-c="desconto"]').fill("15");
      await pagina.locator("#cuponsTela .fazer .pri").click();
      await pagina.locator(`#cuponsTela [data-abre="${codigo}"]`).waitFor();

      lugar = "dia da Janaina, mensagem";
      loja.db.createContactMessage({ nome: `Contato ${nomeDaTela}`, telefone: "61900000002", ocasiao: "", mensagem: "Mensagem de exemplo." });
      await pagina.goto(`${loja.origem}/admin.html?dia=mensagem`, { waitUntil: "networkidle" });
      await irPara("loja");
      await pagina.locator('#lojaTela [data-abre="mensagens"]').click();
      const fala = pagina.locator("#lojaTela .fala", { hasText: `Contato ${nomeDaTela}` });
      if(!(await fala.locator("a.zap").getAttribute("href")).includes("text=")) anotar("o botão Responder abre sem mensagem pronta");
      await fala.getByRole("button", { name: "Apagar" }).click();
      await simNaJanela("Apagar esta mensagem?");
      await fala.waitFor({ state: "detached" });
    },
  };
  pagina.setDefaultTimeout(8000);
  try{
    await pagina.goto(`${loja.origem}/admin.html`, { waitUntil: "networkidle" });
    if(await pagina.locator("#producaoTela .cartao").count()) await partes[parte]();
    else anotar("o painel não abriu na Produção com os pedidos");
  }catch(erro){
    anotar(`a conferência parou — ${erro.message.split("\n")[0]}`);
  }
  await contexto.close();
}

async function principal(){
  const somente = process.argv.slice(2).filter(a => !a.startsWith("--"));
  const paginas = somente.length ? PAGINAS.filter(([nome]) => somente.includes(nome)) : PAGINAS;
  fs.rmSync(SAIDA, { recursive: true, force: true });
  const servidor = await subirServidor();
  const resposta = await (await fetch(ORIGEM + "/api/products")).json();
  const lista = Array.isArray(resposta) ? resposta : resposta.products || [];
  const produto = paginas.find(([nome]) => nome === "produto");
  if(produto && lista[0]) produto[1] = caminhoDoProduto(lista[0].id, lista[0].name);
  else if(produto) paginas.splice(paginas.indexOf(produto), 1);
  const colorido = lista.find(p => p.config?.variacoes?.some(v => v.id === "cor")) || lista[0];
  const rotaColorida = colorido && caminhoDoProduto(colorido.id, colorido.name);
  const magico = lista.find(p => p.config?.magica);
  const rotaMagica = magico ? caminhoDoProduto(magico.id, magico.name) : null;
  const navegador = await playwright.chromium.launch();
  const loja = !somente.length || somente.includes("painel") ? await subirPainelDeExemplo(PORTA - 1) : null;
  const navegadorDo3d = await playwright.chromium.launch({ args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : [] });
  const semAvisos = () => {
    try{
      localStorage.setItem("plc_cookie_consent", "seen");
      localStorage.setItem("plc_cupom_toast_email_enviado", "1");
    }catch{}
  };
  const abrirContexto = async (qual, opcoes) => {
    const contexto = await qual.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR", serviceWorkers: "block" });
    await contexto.addInitScript(semAvisos);
    return contexto;
  };
  const interagir = async (opcoes, tela) => {
    const contexto = await abrirContexto(navegadorDo3d, opcoes);
    await conferirInteracoes(contexto, tela, produto?.[1], rotaMagica, problemas);
    await contexto.close();
  };
  const problemas = [];
  try{
    const fila = [...TELAS];
    const conferirTela = async (tela) => {
      const { nome, ...opcoes } = tela;
      const contexto = await abrirContexto(navegador, opcoes);
      for(const pagina of paginas) await conferirPagina(contexto, tela, pagina, problemas);
      if(!somente.length || somente.includes("carrinho")) await conferirCarrinho(contexto, tela, problemas);
      if(!somente.length || somente.includes("interacoes")) await interagir(opcoes, tela);
      await contexto.close();
      if(produto?.[1] && (!somente.length || somente.includes("rede")) && ["celular-390", "computador-1440"].includes(tela.nome)) await conferirRede(navegador, tela, rotaColorida, problemas);
      if(!somente.length || somente.includes("nome")) {
        await conferirNome(navegador, tela, produto?.[1], problemas);
        await conferirBanner(navegador, tela, problemas);
        if(produto?.[1]) await conferirPrevia(navegador, tela, produto[1], problemas);
      }
    };
    const doPainel = loja ? TELAS.flatMap(tela => ["abas", "fichas", "ajustes", "producao", ...(TELAS_DO_DIA.includes(tela.nome) ? ["quedas", "dia"] : [])].map(parte => [tela, parte])) : [];
    await Promise.all([0, 1, 2].map(async () => { while(fila.length) await conferirTela(fila.shift()); }));
    await Promise.all([0, 1, 2, 3].map(async () => { while(doPainel.length) await conferirPainel(navegador, ...doPainel.shift(), loja, problemas); }));
    if(!somente.length){
      const semCaptura = [...TELAS_SEM_CAPTURA];
      const conferirSemCaptura = async (tela) => {
        const { nome, ...opcoes } = tela;
        const contexto = await abrirContexto(navegador, opcoes);
        const marcada = { ...tela, semCaptura: true };
        for(const pagina of paginas.filter(([n]) => PAGINAS_SEM_CAPTURA.includes(n))) await conferirPagina(contexto, marcada, pagina, problemas);
        await interagir(opcoes, marcada);
        await contexto.close();
      };
      await Promise.all([0, 1].map(async () => { while(semCaptura.length) await conferirSemCaptura(semCaptura.shift()); }));
    }
    const animado = await navegador.newContext({ viewport: { width: 1440, height: 900 } });
    await conferirPagina(animado, { nome: "computador-animado" }, PAGINAS[0], problemas);
    await animado.close();
  }finally{
    await Promise.all([navegador.close(), navegadorDo3d.close()]);
    servidor.kill();
    loja?.fechar();
    for(const s of ["", "-wal", "-shm"]) fs.rmSync(BANCO + s, { force: true });
  }
  const unicos = [...new Set(problemas)];
  console.log(`Capturas em ${path.relative(process.cwd(), SAIDA) || "."}/ (${TELAS.length} telas × ${paginas.length} páginas + carrinho; mais ${TELAS_SEM_CAPTURA.map(t => t.viewport.width).join(", ")} px só conferidas)`);
  if(unicos.length){
    console.error(`\nProblemas encontrados (${unicos.length}):`);
    for(const p of unicos) console.error(`- ${p}`);
    process.exit(1);
  }
  console.log("Nenhum problema encontrado no navegador.");
}

principal().catch(erro => { console.error(erro); process.exit(1); });
