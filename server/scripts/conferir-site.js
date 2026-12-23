const fs = require("node:fs");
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

const PAGINAS_SEM_CAPTURA = ["inicio", "produto", "categoria", "busca", "conta", "minha-conta", "acompanhar", "politica"];

const LOJA_SEM_ROLAGEM_LATERAL = ["inicio", "produto", "categoria", "busca"];

const CABEM_NA_TELA = ["conta", "minha-conta", "avaliar", "pix", "sucesso", "erro", "pendente", "nova-senha", "nao-encontrada"];

const BARRAS_FIXAS = /\b(faixa-topo|cabecalho|simple-header|comprar|aviso-cookies|whatsapp-flutuante)\b/;

const PAGINAS = [
  ["inicio", "/"],
  ["produto", null],
  ["categoria", "/categoria/canecas"],
  ["busca", "/busca?q=caneca"],
  ["conta", "/conta.html"],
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
        if(estilo.visibility === "hidden" || Number(estilo.opacity) === 0) continue;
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
  pagina.on("requestfailed", req => {
    if(req.url().startsWith(ORIGEM)) anotar(`falhou ${req.url().replace(ORIGEM, "")}`);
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
  if(medidas.janela >= 1200 && CABEM_NA_TELA.includes(nome) && medidas.sobra > 4) anotar(`precisa rolar ${medidas.sobra}px para ver tudo no computador`);
  for(const src of medidas.imagens) anotar(`imagem quebrada ${src}`);
  for(const texto of await elementosCobertos(pagina)) anotar(texto);
  if((tela.viewport?.width ?? 1440) < 700 && LOJA_SEM_ROLAGEM_LATERAL.includes(nome)){
    const rolam = await pagina.evaluate(() => [...document.querySelectorAll("#loja *")]
      .filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2)
      .map(e => String(e.className).split(" ")[0] || e.tagName.toLowerCase()));
    for(const classe of new Set(rolam)) anotar(`.${classe} obriga a deslizar para o lado no celular`);
  }
  if(!tela.semCaptura){
    fs.mkdirSync(path.join(SAIDA, tela.nome), { recursive: true });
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
    await nome.fill("Outro");
    await aceite.check();
    await botao.click();
    await pagina.waitForTimeout(700);
    const nomes = await pagina.evaluate(() => JSON.parse(localStorage.getItem("arte_carrinho_v1") || "[]").map(l => l.escolhas.personalizacao.nome).join("|"));
    if(nomes !== "Outro") anotar(`Editar deixou o carrinho com «${nomes}»`);
  }
  await pagina.close();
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
  if(slides !== 5) anotar(`o banner do topo tem ${slides} slides, devia ter 5`);
  const ponto = pagina.locator(".banner-pontos button").nth(1);
  if(await ponto.count() && await clicar(pagina, ponto, anotar, "bolinha do banner")){
    if((await ponto.getAttribute("aria-current")) !== "true") anotar("a bolinha do banner não trocou o slide");
  }
  const coracao = pagina.locator(".botao-favorito").first();
  if(await coracao.count() && await clicar(pagina, coracao, anotar, "coração de favorito")){
    if((await coracao.getAttribute("aria-pressed")) !== "true") anotar("o coração não marcou o favorito");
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
    await pagina.goto(ORIGEM + rotaProduto, { waitUntil: "networkidle" });
    await pagina.waitForTimeout(500);
    const verso = pagina.locator(".galeria-lados [role=tab]").nth(1);
    if(await verso.count() && await clicar(pagina, verso, anotar, "Verso")){
      if((await verso.getAttribute("aria-selected")) !== "true") anotar("o botão Verso não virou a prévia");
    }
    const campoNome = pagina.locator("#pers-nome");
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
    if(await calor.count() && await clicar(pagina, calor, anotar, "Ver aquecida")){
      if((await calor.getAttribute("aria-pressed")) !== "true") anotar("a caneca mágica não aqueceu");
    }
  }
  await pagina.close();
}

async function conferirBanner(navegador, tela, problemas){
  const { nome: nomeDaTela, ...opcoes } = tela;
  const contexto = await navegador.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR" });
  const anotar = (texto) => problemas.push(`[${nomeDaTela}] banner: ${texto}`);
  await contexto.addInitScript(() => localStorage.setItem("plc_cookie_consent", "seen"));
  const pagina = await contexto.newPage();
  pagina.on("pageerror", erro => anotar(`erro de JavaScript — ${erro.message}`));
  await pagina.goto(ORIGEM + "/", { waitUntil: "networkidle" });
  const nasPecas = () => pagina.locator(".banner-nome .nome-na-peca").allTextContents();
  if((await nasPecas()).join("|") !== "Seu nome|Seu nome") anotar("sem nome, as canecas não mostram «Seu nome»");
  await pagina.locator("#nome-do-banner").fill("Lara");
  await pagina.locator('.banner-cores input[aria-label="Verde"]').evaluate(e => e.click());
  if((await nasPecas()).join("|") !== "Lara|Lara") anotar("as canecas do banner não acompanharam o nome");
  if(!(await pagina.locator('.banner-nome [data-peca="caneca-verde"]').count())) anotar("a caneca do banner não acompanhou a cor");
  if(!(await pagina.locator("#mais-pedidas").textContent()).includes("com o nome Lara")) anotar("o título da vitrine não acompanhou o nome");
  if(opcoes.viewport.width === 360){
    const fim = await pagina.locator(".banner-cores").evaluate(e => e.getBoundingClientRect().bottom + scrollY);
    if(fim > 640) anotar(`as cores terminam em ${Math.round(fim)} px e não cabem em 360 × 640`);
  }
  await pagina.screenshot({ path: path.join(SAIDA, nomeDaTela, "banner-com-nome.png") });
  await pagina.locator(".banner-nome .banner-botao").click();
  await pagina.waitForLoadState("networkidle");
  if(/lara/i.test(pagina.url())) anotar("o nome foi parar no endereço");
  if((await pagina.locator("#pers-nome").inputValue()) !== "Lara") anotar("o produto não abriu com o nome");
  if(!(await pagina.locator('.cor[aria-pressed="true"][aria-label="Verde"]').count())) anotar("o produto não abriu com a cor escolhida");
  await contexto.close();
}

async function conferirNome(navegador, tela, rotaProduto, problemas){
  const { nome: nomeDaTela, ...opcoes } = tela;
  for(const bloqueado of [false, true]){
    const contexto = await navegador.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR" });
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
    const contexto = await navegador.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR" });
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
  const magico = lista.find(p => p.config?.magica);
  const rotaMagica = magico ? caminhoDoProduto(magico.id, magico.name) : null;
  const navegador = await playwright.chromium.launch();
  const navegadorDo3d = await playwright.chromium.launch({ args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : [] });
  const semAvisos = () => {
    try{
      localStorage.setItem("plc_cookie_consent", "seen");
      localStorage.setItem("plc_cupom_toast_email_enviado", "1");
    }catch{}
  };
  const abrirContexto = async (qual, opcoes) => {
    const contexto = await qual.newContext({ ...opcoes, reducedMotion: "reduce", locale: "pt-BR" });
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
      if(!somente.length || somente.includes("nome")) {
        await conferirNome(navegador, tela, produto?.[1], problemas);
        await conferirBanner(navegador, tela, problemas);
        if(produto?.[1]) await conferirPrevia(navegador, tela, produto[1], problemas);
      }
    };
    await Promise.all([0, 1, 2].map(async () => { while(fila.length) await conferirTela(fila.shift()); }));
    if(!somente.length){
      for(const tela of TELAS_SEM_CAPTURA){
        const { nome, ...opcoes } = tela;
        const contexto = await abrirContexto(navegador, opcoes);
        const marcada = { ...tela, semCaptura: true };
        for(const pagina of paginas.filter(([n]) => PAGINAS_SEM_CAPTURA.includes(n))) await conferirPagina(contexto, marcada, pagina, problemas);
        await interagir(opcoes, marcada);
        await contexto.close();
      }
    }
    const animado = await navegador.newContext({ viewport: { width: 1440, height: 900 } });
    await conferirPagina(animado, { nome: "computador-animado" }, PAGINAS[0], problemas);
    await animado.close();
  }finally{
    await Promise.all([navegador.close(), navegadorDo3d.close()]);
    servidor.kill();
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
