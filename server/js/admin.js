(function(){
  "use strict";

  function fetchWithTimeout(url, options, timeoutMs){
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 8000);
    return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
  }

  function copiarPeloCampo(texto){
    const campo = document.createElement("textarea");
    campo.value = texto;
    campo.setAttribute("readonly", "");
    campo.style.cssText = "position:fixed; top:0; left:-9999px; opacity:0";
    document.body.appendChild(campo);
    try{
      campo.select();
      return document.execCommand("copy");
    }catch{
      return false;
    }finally{
      campo.remove();
    }
  }

  async function copiarTexto(texto){
    try{
      await navigator.clipboard.writeText(texto);
      return true;
    }catch(err){
      console.warn("Área de transferência indisponível, tentando o modo antigo:", err);
      return copiarPeloCampo(texto);
    }
  }

  const formatMoney = window.PLCPricing.formatMoney;
  const stateLoading = document.getElementById("adminLoading");
  const stateLoggedOut = document.getElementById("adminLoggedOut");
  const stateForbidden = document.getElementById("adminForbidden");
  const stateError = document.getElementById("adminError");
  const stateTwoFactor = document.getElementById("adminTwoFactorSetup");
  const stateRecovery = document.getElementById("adminRecoveryCodes");
  const contentEl = document.getElementById("adminContent");
  const retryBtn = document.getElementById("adminRetryBtn");

  function showOnly(target){
    [stateLoading, stateLoggedOut, stateForbidden, stateError,
     stateTwoFactor, stateRecovery, contentEl].forEach(node => {
      if(node) node.classList.toggle("d-none", node !== target);
    });
  }

  async function pedirQrCode(corpo){
    const res = await fetch("/api/admin/2fa/setup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo || {}),
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  }

  function mostrarQrCode(data){
    document.getElementById("tfaEmailEtapa")?.classList.add("d-none");
    document.getElementById("tfaPassos")?.classList.remove("d-none");
    document.getElementById("tfaQr").src = data.qrDataUri;
    document.getElementById("tfaSecret").textContent = data.secret.replace(/(.{4})/g, "$1 ").trim();
  }

  function mostrarEtapaDoEmail(mensagem){
    document.getElementById("tfaPassos")?.classList.add("d-none");
    document.getElementById("tfaEmailEtapa")?.classList.remove("d-none");
    if(mensagem) document.getElementById("tfaEmailTexto").textContent = mensagem;
    setTimeout(() => document.getElementById("tfaEmailCodigo")?.focus(), 50);
  }

  async function startTwoFactorSetup(){
    showOnly(stateTwoFactor);
    try{
      const { res, data } = await pedirQrCode();
      if(res.status === 202 && data.precisaCodigoDoEmail) return mostrarEtapaDoEmail(data.message);
      if(!res.ok) throw new Error("falha ao preparar");
      mostrarQrCode(data);
    }catch{
      showOnly(stateError);
    }
  }

  document.getElementById("tfaEmailForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("tfaEmailBtn");
    const msg = document.getElementById("tfaEmailMsg");
    const campo = document.getElementById("tfaEmailCodigo");
    msg.textContent = "";
    btn.disabled = true;
    try{
      const { res, data } = await pedirQrCode({ codigoDoEmail: campo.value.trim() });
      if(res.ok && data.qrDataUri) return mostrarQrCode(data);
      msg.textContent = data.error || data.message || "Não deu para conferir o código.";
      campo.select();
    }catch{
      msg.textContent = "Sem conexão. Tente de novo.";
    }finally{
      btn.disabled = false;
    }
  });

  document.getElementById("tfaActivateForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("tfaActivateBtn");
    const msg = document.getElementById("tfaMsg");
    const codeEl = document.getElementById("tfaCode");
    msg.textContent = "";
    btn.disabled = true;
    try{
      const res = await fetch("/api/admin/2fa/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeEl.value.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(data.error || "Não foi possível ativar agora.");
      renderRecoveryCodes(data.recoveryCodes);
    }catch(err){
      msg.textContent = err.message;
      codeEl.select();

      codeEl.classList.remove("tfa-shake");
      void codeEl.offsetWidth;
      codeEl.classList.add("tfa-shake");
    }finally{
      btn.disabled = false;
    }
  });

  function renderRecoveryCodes(codes){
    const list = document.getElementById("tfaRecoveryList");
    list.innerHTML = "";
    codes.forEach(code => {
      const li = document.createElement("li");

      li.textContent = code;
      list.appendChild(li);
    });
    document.getElementById("tfaCopyCodesBtn").onclick = async () => {
      const copiou = await copiarTexto(codes.join("\n"));
      const btn = document.getElementById("tfaCopyCodesBtn");
      btn.textContent = copiou
        ? "Copiado"
        : "Não copiou. Anote no papel";
      setTimeout(() => { btn.textContent = "Copiar os códigos"; }, 2000);
    };
    showOnly(stateRecovery);
  }

  document.getElementById("tfaSavedCheck")?.addEventListener("change", (e) => {
    document.getElementById("tfaDoneBtn").disabled = !e.target.checked;
  });
  document.getElementById("tfaDoneBtn")?.addEventListener("click", () => loadDashboard());

  const tabButtons = [...document.querySelectorAll("[data-tab]")];
  const tabPanels = [...document.querySelectorAll(".admin-tab-panel")];

  const contar = (n, um, varios, nenhum) => n ? `${n} ${n === 1 ? um : varios}` : nenhum;
  const RESUMOS = {
    estampas: () => [contar(window.ArteAdminProdutos.estampas().length, "na coleção", "na coleção", "Nenhuma ainda")],
    clientes: () => [contar(window.ArteAdminPedidos.clientes().length, "cliente", "clientes", "Ninguém ainda")],
    avaliacoes(){
      const n = window.ArteAdminAvaliacoes.esperando();
      return [contar(n, "para publicar", "para publicar", "Nenhuma esperando"), n > 0];
    },
    cupons: () => [contar(window.ArteAdminProdutos.cupons().length, "cupom", "cupons", "Nenhum ainda")],
    dashboard: () => [contar(window.ArteAdminVendas.pedidosDoMes(), "pedido pago", "pedidos pagos", "Nenhuma este mês")],
    loja(){
      const n = window.ArteAdminAjustes.mensagens();
      return [contar(n, "mensagem", "mensagens", "Prazo, frete e avisos"), n > 0];
    },
  };

  function resumirMais(){
    for(const lugar of document.querySelectorAll("[data-resumo]")){
      const [dizer, atencao] = RESUMOS[lugar.dataset.resumo]();
      lugar.textContent = dizer;
      lugar.classList.toggle("tem", Boolean(atencao));
    }
  }

  function switchTab(tabName){
    const target = tabPanels.find(p => p.dataset.tabPanel === tabName);
    if(!target) return;
    const temBotaoEmbaixo = Boolean(document.querySelector(`.embaixo [data-tab="${tabName}"]`));
    tabButtons.forEach(btn => {
      const ativo = btn.dataset.tab === tabName || (btn.dataset.tab === "mais" && !temBotaoEmbaixo);
      if(ativo) btn.setAttribute("aria-current", "page"); else btn.removeAttribute("aria-current");
    });
    tabPanels.forEach(panel => panel.classList.toggle("d-none", panel !== target));
    window.ArteAdminProducao.aoTrocarDeAba();
    window.ArteAdminPedidos.aoTrocarDeAba();
    window.ArteAdminProdutos.aoTrocarDeAba();
    if(tabName === "mais") resumirMais();
  }

  tabButtons.forEach(btn => btn.addEventListener("click", () => {
    switchTab(btn.dataset.tab);
    window.scrollTo(0, 0);
  }));
  switchTab("producao");

  document.querySelectorAll("[data-sair]").forEach(btn => btn.addEventListener("click", async () => {
    try { await fetchWithTimeout("/api/auth/logout", { method: "POST" }); }
    catch { return window.ArteJanela.janela({ titulo: "Não deu para sair", texto: "Confira a conexão e toque em Sair de novo." }); }
    window.location.href = "/";
  }));

  contentEl.addEventListener("click", (e) => {
    const atalho = e.target.closest("[data-tab-ir]");
    if(!atalho) return;
    switchTab(atalho.dataset.tabIr);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  function whatsappDigitsWithCountryCode(phone){
    let digits = String(phone || "").replace(/\D/g, "");
    if(!digits) return "";
    if(digits.length > 11) digits = digits.replace(/^0+/, "");
    if(digits.length >= 12 && digits.startsWith("55")) return digits;
    return `55${digits}`;
  }
  function whatsappUrl(phone, message){
    const phoneDigits = whatsappDigitsWithCountryCode(phone);
    if(!phoneDigits) return null;
    return `https://api.whatsapp.com/send?phone=${phoneDigits}&text=${encodeURIComponent(message)}`;
  }

  function descricaoDoPedido(order){
    const itens = Array.isArray(order.items) ? order.items : [];
    if(!itens.length) return "";
    if(itens.length === 1) return `*${itens[0].name}*`;
    return `*${itens[0].name}* e mais ${itens.length - 1} ${itens.length - 1 === 1 ? "peça" : "peças"}`;
  }

  function whatsappPostagemUrl(order){
    if(!order.trackingCode) return null;
    const primeiroNome = String(order.customer?.nome || "").trim().split(" ")[0] || "";
    const link = `${location.origin}/acompanhar-pedido.html?pedido=${encodeURIComponent(order.reference)}`;
    const oQueSaiu = descricaoDoPedido(order);
    const msg = [
      `Olá${primeiroNome ? ", " + primeiroNome : ""}! 🎀`,
      "",
      oQueSaiu
        ? `Seu pedido ${oQueSaiu} foi postado e já está a caminho.`
        : "Seu pedido foi postado e já está a caminho.",
      "",
      `Código de rastreio: *${order.trackingCode}*`,
      "Acompanhe a entrega por aqui:",
      link,
      "",
      "Fico à disposição por aqui para o que precisar.",
      "",
      "🎀 *Arte Canecas*",
      "Presentes personalizados em Brasília",
    ].join("\n");
    return whatsappUrl(order.customer?.telefone, msg);
  }

  function mascararCpf(valor){
    const d = String(valor || "").replace(/\D/g, "");
    return d.length === 11 ? `${d.slice(0,3)}.${d.slice(3,6)}.${d.slice(6,9)}-${d.slice(9)}` : (valor || "");
  }
  function mascararCep(valor){
    const d = String(valor || "").replace(/\D/g, "");
    return d.length === 8 ? `${d.slice(0,5)}-${d.slice(5)}` : (valor || "");
  }

  function abrirPedidoDoEndereco(){
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("pedido");
    if(!ref) return;
    history.replaceState(null, "", window.location.pathname);
    window.ArteAdminPedidos.abrir("pedidos", ref);
  }

  const LARGURA_DA_ARTE_PNG = 3000;
  const LARGURA_DA_PREVIA_PNG = 1400;

  async function baixarArtePng(ref, indice, lado, tipo = "arte"){
    const res = await fetch(`/api/admin/pedidos/${encodeURIComponent(ref)}/itens/${indice}/${tipo}.svg?lado=${lado}`);
    if(!res.ok) throw new Error("Não foi possível montar a arte.");
    const svg = await res.text();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try{
      const imagem = new Image();
      await new Promise((resolver, rejeitar) => { imagem.onload = resolver; imagem.onerror = rejeitar; imagem.src = url; });
      const escala = (tipo === "arte" ? LARGURA_DA_ARTE_PNG : LARGURA_DA_PREVIA_PNG) / imagem.width;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(imagem.width * escala);
      canvas.height = Math.round(imagem.height * escala);
      canvas.getContext("2d").drawImage(imagem, 0, 0, canvas.width, canvas.height);
      const png = await new Promise(resolver => canvas.toBlob(resolver, "image/png"));
      const link = document.createElement("a");
      link.href = URL.createObjectURL(png);
      link.download = `${tipo}-${ref.slice(0, 8)}-item${Number(indice) + 1}-${lado}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    }finally{
      URL.revokeObjectURL(url);
    }
  }

  const ajudantes = {
    formatMoney, fetchWithTimeout, copiarTexto, whatsappUrl, whatsappPostagemUrl, mascararCep, mascararCpf, baixarArtePng,
    trocarDeAba: switchTab, resumirMais, recarregar: () => recarregarPedidos(), recarregarTudo: () => loadDashboard(),
    verPedidoCompleto: ref => window.ArteAdminPedidos.abrir("pedidos", ref),
    abrirNaProducao(ref){
      switchTab("producao");
      window.ArteAdminProducao.abrir(ref);
    },
  };

  function renderPedidos(orders){
    window.ArteAdminProducao.render(orders, { ajudantes });
    window.ArteAdminPedidos.render(orders, ajudantes);
    window.ArteAdminVendas.render(orders, ajudantes);
  }

  async function recarregarPedidos(){
    try{
      const res = await fetchWithTimeout("/api/admin/orders", {}, 20000);
      if(res.status === 401 || res.status === 403){ loadDashboard(); return false; }
      if(!res.ok) throw new Error(`HTTP ${res.status}`);
      const dados = await res.json();
      const orders = Array.isArray(dados.orders) ? dados.orders : [];
      renderPedidos(orders);
      return true;
    }catch(err){
      console.warn("Não deu para atualizar os pedidos agora:", err);
      return false;
    }
  }

  async function loadDashboard(){
    showOnly(stateLoading);
    try{
      const responses = await Promise.all([
        fetchWithTimeout("/api/admin/orders"),
        fetchWithTimeout("/api/admin/products"),
        fetchWithTimeout("/api/admin/coupons"),
        fetchWithTimeout("/api/admin/customers"),
        fetchWithTimeout("/api/admin/leads"),
      ]);
      const [ordersRes, productsRes, couponsRes, customersRes, leadsRes] = responses;
      if(responses.some(r => r.status === 401)){ showOnly(stateLoggedOut); return; }
      if(responses.some(r => r.status === 403)){

        const negado = responses.find(r => r.status === 403);
        const corpo = await negado.clone().json().catch(() => ({}));
        if(corpo.needsTwoFactorSetup) return startTwoFactorSetup();
        showOnly(stateForbidden);
        return;
      }
      const failed = responses.find(r => !r.ok);
      if(failed){
        throw new Error("Falha ao carregar o painel (HTTP " + failed.status + ").");
      }
      const ordersData = await ordersRes.json();
      const productsData = await productsRes.json();
      const couponsData = await couponsRes.json();
      const customersData = await customersRes.json();
      const leadsData = await leadsRes.json();

      const orders = Array.isArray(ordersData.orders) ? ordersData.orders : [];
      showOnly(contentEl);
      window.ArteAdminAjustes.receber(leadsData.messages || [], ajudantes);
      await window.ArteAdminProdutos.render({ ...productsData, coupons: couponsData.coupons }, ajudantes);
      window.ArteAdminAvaliacoes.render(ajudantes);
      renderPedidos(orders);

      const customers = Array.isArray(customersData.customers) ? customersData.customers : [];
      const subscribers = Array.isArray(leadsData.subscribers) ? leadsData.subscribers : [];
      const contas = Array.isArray(customersData.contas) ? customersData.contas : [];
      window.ArteAdminPedidos.renderClientes({ customers, contas, subscribers });
      abrirPedidoDoEndereco();
    }catch(err){
      console.error("Erro ao carregar painel administrativo:", err);
      showOnly(stateError);
    }
  }

  retryBtn?.addEventListener("click", async () => {
    showOnly(stateLoading);
    const user = await PLCAuth.checkSession();
    if(!user) showOnly(stateLoggedOut);
    else if(!user.isAdmin) showOnly(stateForbidden);
    else loadDashboard();
  });

  PLCAuth.aoSaberDaSessao(({ user, falhou }) => {
    if(user) return user.isAdmin ? loadDashboard() : showOnly(stateForbidden);
    showOnly(falhou ? stateError : stateLoggedOut);
  });
})();
