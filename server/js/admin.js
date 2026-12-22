(function(){
  "use strict";

  function escapeHTML(str){
    return String(str).replace(/[&<>"']/g, ch => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[ch]));
  }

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
  function formatDate(ts){
    return new Date(ts).toLocaleString("pt-BR", { day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" });
  }

  const PAYMENT_METHOD_LABELS = { pix: "Pix", card: "Cartão ou boleto" };

  let CATEGORY_LABELS = {
    "canecas": "Canecas",
    "xicaras-e-kits": "Xícaras e kits",
    "vidros-e-copos": "Vidros e copos",
    "garrafas-e-termicos": "Garrafas e térmicos",
    "ipes-brasilia": "Ipês Brasília",
    "lembrancas": "Lembranças",
    "acessorios-e-embalagens": "Acessórios e embalagens",
  };
  function applyCategories(categories){
    if(!Array.isArray(categories) || categories.length === 0) return;
    CATEGORY_LABELS = Object.fromEntries(categories.map(c => [c.slug, c.label]));
  }

  const STATUS_LABELS = {
    "pendente":    { label:"Pagamento pendente", cls:"order-status-pending" },
    "em análise":  { label:"Pagamento em análise", cls:"order-status-pending" },
    "pago":        { label:"Pago", cls:"order-status-paid" },
    "recusado":    { label:"Pagamento recusado", cls:"order-status-failed" },
    "cancelado":   { label:"Cancelado", cls:"order-status-failed" },
    "reembolsado": { label:"Reembolsado", cls:"order-status-failed" },
    "estornado":   { label:"Estornado", cls:"order-status-failed" },
  };

  const stateLoading = document.getElementById("adminLoading");
  const stateLoggedOut = document.getElementById("adminLoggedOut");
  const stateForbidden = document.getElementById("adminForbidden");
  const stateError = document.getElementById("adminError");
  const stateTwoFactor = document.getElementById("adminTwoFactorSetup");
  const stateRecovery = document.getElementById("adminRecoveryCodes");
  const contentEl = document.getElementById("adminContent");
  const retryBtn = document.getElementById("adminRetryBtn");

  const statsRowEl = document.getElementById("statsRow");
  const messagesListEl = document.getElementById("messagesList");
  const couponsTableBodyEl = document.getElementById("couponsTableBody");
  const newCouponFormEl = document.getElementById("newCouponForm");
  const couponFormMsgEl = document.getElementById("couponFormMsg");
  const couponSaveBtnEl = document.getElementById("couponSaveBtn");

  function showOnly(target){
    [stateLoading, stateLoggedOut, stateForbidden, stateError,
     stateTwoFactor, stateRecovery, contentEl].forEach(node => {
      if(node) node.classList.toggle("d-none", node !== target);
    });

    document.body.classList.toggle(
      "admin-gate-active", target === stateTwoFactor || target === stateRecovery
    );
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
    msg.classList.remove("text-danger");
    btn.disabled = true;
    try{
      const { res, data } = await pedirQrCode({ codigoDoEmail: campo.value.trim() });
      if(res.ok && data.qrDataUri) return mostrarQrCode(data);
      msg.textContent = data.error || data.message || "Não deu para conferir o código.";
      msg.classList.add("text-danger");
      campo.select();
    }catch{
      msg.textContent = "Sem conexão. Tente de novo.";
      msg.classList.add("text-danger");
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
    msg.classList.remove("text-danger");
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
      msg.classList.add("text-danger");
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
      btn.innerHTML = copiou
        ? '<i class="bi bi-check2"></i> Copiado!'
        : '<i class="bi bi-clipboard"></i> Copie manualmente';
      setTimeout(() => { btn.innerHTML = '<i class="bi bi-clipboard"></i> Copiar códigos'; }, 2000);
    };
    showOnly(stateRecovery);
  }

  document.getElementById("tfaSavedCheck")?.addEventListener("change", (e) => {
    document.getElementById("tfaDoneBtn").disabled = !e.target.checked;
  });
  document.getElementById("tfaDoneBtn")?.addEventListener("click", () => loadDashboard());

  const tabButtons = [...document.querySelectorAll("[data-tab]")];
  const tabPanels = [...document.querySelectorAll(".admin-tab-panel")];

  function switchTab(tabName){
    const target = tabPanels.find(p => p.dataset.tabPanel === tabName);
    if(!target) return;
    const destacada = target.dataset.grupo || tabName;
    const temBotaoEmbaixo = Boolean(document.querySelector(`.embaixo [data-tab="${destacada}"]`));
    tabButtons.forEach(btn => {
      const ativo = btn.dataset.tab === destacada || (btn.dataset.tab === "mais" && !temBotaoEmbaixo);
      if(ativo) btn.setAttribute("aria-current", "page"); else btn.removeAttribute("aria-current");
    });
    tabPanels.forEach(panel => panel.classList.toggle("d-none", panel !== target));
    window.ArteAdminProducao.aoTrocarDeAba();
    window.ArteAdminPedidos.aoTrocarDeAba();
    window.ArteAdminProdutos.aoTrocarDeAba();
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

  function renderStats(stats){

    const avgTicket = stats.totalOrders ? stats.totalRevenue / stats.totalOrders : 0;
    statsRowEl.innerHTML = `
      <div class="stat-tile stat-tile--revenue">
        <div class="stat-tile-icon"><i class="bi bi-wallet2"></i></div>
        <div>
          <span class="stat-value">${formatMoney(stats.totalRevenue)}</span>
          <span class="stat-label">Vendas totais</span>
        </div>
      </div>
      <div class="stat-tile stat-tile--orders">
        <div class="stat-tile-icon"><i class="bi bi-bag-check"></i></div>
        <div>
          <span class="stat-value">${stats.totalOrders}</span>
          <span class="stat-label">Total de pedidos</span>
        </div>
      </div>
      <div class="stat-tile stat-tile--avg">
        <div class="stat-tile-icon"><i class="bi bi-graph-up-arrow"></i></div>
        <div>
          <span class="stat-value">${formatMoney(avgTicket)}</span>
          <span class="stat-label">Ticket médio</span>
        </div>
      </div>
    `;
  }

  const MONTH_LABELS = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  const salesChartEl = document.getElementById("salesChart");

  function computeMonthlySales(orders, monthsWindow){
    const now = new Date();
    const buckets = [];
    for(let i = monthsWindow - 1; i >= 0; i--){
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({ year: d.getFullYear(), month: d.getMonth(), revenue: 0, count: 0 });
    }
    orders
      .filter(o => o.status === "pago")
      .forEach(o => {
        const d = new Date(o.createdAt);
        const bucket = buckets.find(b => b.year === d.getFullYear() && b.month === d.getMonth());
        if(bucket){ bucket.revenue += o.total; bucket.count += 1; }
      });
    return buckets;
  }

  function renderSalesChart(orders){
    const buckets = computeMonthlySales(orders, 6);
    const maxRevenue = Math.max(...buckets.map(b => b.revenue), 0);
    const now = new Date();

    salesChartEl.innerHTML = buckets.map(b => {
      const isCurrent = b.year === now.getFullYear() && b.month === now.getMonth();

      const pct = maxRevenue > 0 ? Math.max((b.revenue / maxRevenue) * 100, 3) : 3;
      const orderWord = b.count === 1 ? "pedido" : "pedidos";
      return `
        <div class="sales-chart-bar-wrap${isCurrent ? " is-current" : ""}">
          <div class="sales-chart-tooltip">${formatMoney(b.revenue)}<small>${b.count} ${orderWord}</small></div>
          <div class="sales-chart-bar" style="--bar-pct:${pct}%"></div>
          <span class="sales-chart-month">${MONTH_LABELS[b.month]}${isCurrent ? "<small>atual</small>" : ""}</span>
        </div>
      `;
    }).join("");
  }

  function renderBarList(el, items, emptyMessage){
    if(!el) return;
    if(!items.length){
      el.innerHTML = `<p class="admin-hint mb-0">${escapeHTML(emptyMessage)}</p>`;
      return;
    }
    const max = Math.max(...items.map(i => i.value), 0);
    el.innerHTML = items.map(item => {

      const pct = max > 0 ? Math.max((item.value / max) * 100, 2) : 2;
      return `
        <div class="bar-row">
          <div class="bar-row-head">
            <span class="bar-row-label">${escapeHTML(item.label)}</span>
            <span class="bar-row-value">${escapeHTML(item.display)}</span>
          </div>
          <div class="bar-row-track"><div class="bar-row-fill" style="width:${pct}%"></div></div>
          ${item.meta ? `<span class="bar-row-meta">${escapeHTML(item.meta)}</span>` : ""}
        </div>`;
    }).join("");
  }

  const paidOrdersOf = (orders) => orders.filter(o => o.status === "pago");

  function tallyItems(orders, keyOf){
    const totals = new Map();
    for(const order of paidOrdersOf(orders)){
      for(const item of order.items || []){
        const key = keyOf(item);
        if(key == null) continue;
        const acc = totals.get(key) || { units: 0, revenue: 0 };
        acc.units += item.qty;
        acc.revenue += (item.unitPrice || 0) * item.qty;
        totals.set(key, acc);
      }
    }
    return [...totals.entries()]
      .map(([key, v]) => ({ key, ...v }))
      .sort((a, b) => b.revenue - a.revenue);
  }

  function renderCategoryChart(orders, products){
    const categoryOf = new Map(products.map(p => [p.id, p.category]));
    const rows = tallyItems(orders, item => categoryOf.get(item.id) || "sem-categoria");
    renderBarList(
      document.getElementById("categoryChart"),
      rows.map(r => ({
        label: CATEGORY_LABELS[r.key] || "Sem categoria",
        value: r.revenue,
        display: formatMoney(r.revenue),
        meta: `${r.units} ${r.units === 1 ? "unidade" : "unidades"}`,
      })),
      "Nenhuma venda paga ainda."
    );
  }

  function renderTopProductsChart(orders){

    const rows = tallyItems(orders, item => item.name || `Produto #${item.id}`)
      .sort((a, b) => b.units - a.units)
      .slice(0, 5);
    renderBarList(
      document.getElementById("topProductsChart"),
      rows.map(r => ({
        label: r.key,
        value: r.units,
        display: `${r.units} un.`,
        meta: formatMoney(r.revenue),
      })),
      "Nenhuma venda paga ainda."
    );
  }

  function renderStatusChart(orders){
    const counts = new Map();
    for(const order of orders){
      counts.set(order.status, (counts.get(order.status) || 0) + 1);
    }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const total = orders.length;
    renderBarList(
      document.getElementById("statusChart"),
      rows.map(([status, count]) => ({
        label: STATUS_LABELS[status]?.label || status,
        value: count,
        display: String(count),
        meta: total > 0 ? `${Math.round((count / total) * 100)}% dos pedidos` : "",
      })),
      "Nenhum pedido registrado ainda."
    );
  }

  function renderPaymentChart(orders){
    const totals = new Map();
    for(const order of paidOrdersOf(orders)){
      const method = order.paymentMethod || "card";
      const acc = totals.get(method) || { count: 0, revenue: 0 };
      acc.count += 1;
      acc.revenue += order.total;
      totals.set(method, acc);
    }
    const rows = [...totals.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
    renderBarList(
      document.getElementById("paymentChart"),
      rows.map(([method, v]) => ({
        label: PAYMENT_METHOD_LABELS[method] || method,
        value: v.revenue,
        display: formatMoney(v.revenue),
        meta: `${v.count} ${v.count === 1 ? "pedido" : "pedidos"}`,
      })),
      "Nenhuma venda paga ainda."
    );
  }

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

  async function deleteContactMessageWithConfirm(id, onSuccess){
    if(!confirm("Apagar esta mensagem? Essa ação não pode ser desfeita.")) return;
    try{
      const res = await fetchWithTimeout(`/api/admin/contact-messages/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(data.error || "Não foi possível apagar a mensagem.");
      onSuccess?.();
    }catch(err){
      alert(err.message || "Não foi possível apagar a mensagem agora.");
    }
  }
  messagesListEl?.addEventListener("click", (e) => {
    const btn = e.target.closest(".delete-message-btn");
    if(!btn) return;
    deleteContactMessageWithConfirm(Number(btn.dataset.id), () => loadDashboard());
  });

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

  function toggleBlock(el, show){
    el?.classList.toggle("d-none", !show);
  }

  function renderContactMessages(messages){
    const list = messagesListEl;
    const empty = document.getElementById("messagesEmpty");
    if(!list) return;

    toggleBlock(list, messages.length > 0);
    toggleBlock(empty, messages.length === 0);
    list.innerHTML = messages.map(m => {
      const contactUrl = whatsappUrl(m.telefone, "Olá! Recebemos a sua mensagem na Arte Canecas.");
      return `
      <div class="order-card">
        <div class="d-flex flex-wrap justify-content-between gap-2 mb-2">
          <strong>${escapeHTML(m.nome)}</strong>
          <span class="small text-ink-soft">${formatDate(m.createdAt)}</span>
        </div>
        <p class="mb-2">${escapeHTML(m.mensagem)}</p>
        <div class="d-flex flex-wrap align-items-center gap-2 small">
          <span>${escapeHTML(m.telefone)}</span>
          ${m.ocasiao ? `<span class="admin-badge-pill">${escapeHTML(m.ocasiao)}</span>` : ""}
          ${contactUrl ? `<a href="${contactUrl}" target="_blank" rel="noopener noreferrer" class="btn-outline-blush btn-sm-blush"><i class="bi bi-whatsapp me-1"></i>Responder</a>` : ""}
          <button type="button" class="delete-order-icon-btn delete-message-btn ms-auto" data-id="${m.id}" aria-label="Apagar mensagem"><i class="bi bi-trash3"></i></button>
        </div>
      </div>`;
    }).join("");
  }

  function renderCouponsTable(coupons){
    if(!coupons.length){
      couponsTableBodyEl.innerHTML = `<tr><td colspan="4" class="text-center small py-3 text-ink-soft">Nenhum cupom cadastrado.</td></tr>`;
      return;
    }
    couponsTableBodyEl.innerHTML = coupons.map(c => `
      <tr data-code="${escapeHTML(c.code)}">
        <td class="fw-semibold">${escapeHTML(c.code)}</td>
        <td>${c.percentOff}%</td>
        <td class="small text-ink-soft">${escapeHTML(c.description || "—")}</td>
        <td class="text-end">
          <div class="admin-row-actions">
            <button type="button" class="edit-order-icon-btn edit-coupon-btn" data-code="${escapeHTML(c.code)}" data-percent="${c.percentOff}" data-desc="${escapeHTML(c.description || "")}" aria-label="Editar cupom" title="Editar cupom"><i class="bi bi-pencil"></i></button>
            <button type="button" class="delete-order-icon-btn delete-coupon-btn" data-code="${escapeHTML(c.code)}" aria-label="Apagar cupom" title="Apagar cupom"><i class="bi bi-trash3"></i></button>
          </div>
        </td>
      </tr>
    `).join("");
  }

  couponsTableBodyEl.addEventListener("click", async (e) => {
    const deleteBtn = e.target.closest(".delete-coupon-btn");
    if(deleteBtn){
      const code = deleteBtn.dataset.code;
      if(!confirm(`Apagar o cupom ${code}? Ele deixa de funcionar no checkout imediatamente.`)) return;
      try{
        const res = await fetchWithTimeout(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: "DELETE" });
        const data = await res.json().catch(() => ({}));
        if(!res.ok) throw new Error(data.error || "Não foi possível apagar o cupom.");
        loadDashboard();
      }catch(err){
        alert(err.message || "Não foi possível apagar o cupom agora.");
      }
      return;
    }
    const editBtn = e.target.closest(".edit-coupon-btn");
    if(editBtn){
      document.getElementById("ecCode").textContent = editBtn.dataset.code;
      document.getElementById("ecOriginalCode").value = editBtn.dataset.code;
      document.getElementById("ecPercent").value = editBtn.dataset.percent;
      document.getElementById("ecDesc").value = editBtn.dataset.desc;
      document.getElementById("ecMsg").textContent = "";
      editCouponModal.show();
    }
  });

  const editCouponModalEl = document.getElementById("editCouponModal");
  const editCouponModal = new bootstrap.Modal(editCouponModalEl);
  const editCouponForm = document.getElementById("editCouponForm");
  const ecSaveBtn = document.getElementById("ecSaveBtn");
  editCouponForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = document.getElementById("ecOriginalCode").value;
    const percentOff = Number(document.getElementById("ecPercent").value);
    const description = document.getElementById("ecDesc").value.trim();
    const msgEl = document.getElementById("ecMsg");

    msgEl.textContent = "";
    msgEl.className = "small account-msg";
    ecSaveBtn.disabled = true;
    try{
      const res = await fetchWithTimeout(`/api/admin/coupons/${encodeURIComponent(code)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ percentOff, description }),
      });
      const data = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(data.error || "Não foi possível salvar.");
      editCouponModal.hide();
      loadDashboard();
    }catch(err){
      msgEl.textContent = err.message || "Erro ao salvar o cupom.";
      msgEl.classList.add("text-danger");
    }finally{
      ecSaveBtn.disabled = false;
    }
  });

  newCouponFormEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = document.getElementById("couponCode").value.trim();
    const percentOff = Number(document.getElementById("couponPercent").value);
    const description = document.getElementById("couponDesc").value.trim();

    couponFormMsgEl.textContent = "";
    couponFormMsgEl.className = "small account-msg";
    couponSaveBtnEl.disabled = true;
    try{
      const res = await fetchWithTimeout("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, percentOff, description }),
      });
      const data = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(data.error || "Não foi possível criar o cupom.");
      newCouponFormEl.reset();
      loadDashboard();
    }catch(err){
      couponFormMsgEl.textContent = err.message || "Erro ao criar cupom.";
      couponFormMsgEl.classList.add("text-danger");
    }finally{
      couponSaveBtnEl.disabled = false;
    }
  });

  const ajudantes = {
    formatMoney, fetchWithTimeout, copiarTexto, whatsappUrl, whatsappPostagemUrl, mascararCep, mascararCpf, baixarArtePng,
    trocarDeAba: switchTab, recarregar: () => recarregarPedidos(), recarregarTudo: () => loadDashboard(),
    verPedidoCompleto: ref => window.ArteAdminPedidos.abrir("pedidos", ref),
    abrirNaProducao(ref){
      switchTab("producao");
      window.ArteAdminProducao.abrir(ref);
    },
  };

  function renderPedidos(orders){
    window.ArteAdminProducao.render(orders, { ajudantes });
    window.ArteAdminPedidos.render(orders, ajudantes);
  }

  async function recarregarPedidos(){
    try{
      const res = await fetchWithTimeout("/api/admin/orders", {}, 20000);
      if(res.status === 401 || res.status === 403){ loadDashboard(); return false; }
      if(!res.ok) throw new Error(`HTTP ${res.status}`);
      const dados = await res.json();
      const orders = Array.isArray(dados.orders) ? dados.orders : [];
      renderStats(dados.stats || { totalRevenue: 0, totalOrders: 0 });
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
      const products = Array.isArray(productsData.products) ? productsData.products : [];
      applyCategories(productsData.categories);
      renderStats(ordersData.stats || { totalRevenue: 0, totalOrders: 0 });
      renderSalesChart(orders);
      renderCategoryChart(orders, products);
      renderTopProductsChart(orders);
      renderStatusChart(orders);
      renderPaymentChart(orders);
      await window.ArteAdminProdutos.render(productsData, ajudantes);
      renderCouponsTable(Array.isArray(couponsData.coupons) ? couponsData.coupons : []);
      renderPedidos(orders);

      const customers = Array.isArray(customersData.customers) ? customersData.customers : [];
      const subscribers = Array.isArray(leadsData.subscribers) ? leadsData.subscribers : [];
      const contas = Array.isArray(customersData.contas) ? customersData.contas : [];
      window.ArteAdminPedidos.renderClientes({ customers, contas, subscribers });
      renderContactMessages(Array.isArray(leadsData.messages) ? leadsData.messages : []);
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

  const exportAllBtn = document.getElementById("exportAllBtn");
  exportAllBtn?.addEventListener("click", async () => {
    const original = exportAllBtn.innerHTML;
    exportAllBtn.disabled = true;
    exportAllBtn.innerHTML = `<i class="bi bi-hourglass-split me-1"></i>Gerando...`;
    try{
      const res = await fetchWithTimeout("/api/admin/export.xlsx", {}, 30000);
      if(!res.ok){
        let msg = "Não foi possível gerar a planilha agora.";
        try{ msg = (await res.json()).error || msg; }catch{}
        throw new Error(msg);
      }
      const blob = await res.blob();
      const dispo = res.headers.get("Content-Disposition") || "";
      const match = dispo.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : "loja.xlsx";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    }catch(err){
      console.error("Erro ao baixar planilha:", err);
      alert(err.message || "Não foi possível gerar a planilha agora.");
    }finally{
      exportAllBtn.disabled = false;
      exportAllBtn.innerHTML = original;
    }
  });

  const backupCifradoBtn = document.getElementById("backupCifradoBtn");
  backupCifradoBtn?.addEventListener("click", async () => {
    const original = backupCifradoBtn.innerHTML;
    backupCifradoBtn.disabled = true;
    backupCifradoBtn.innerHTML = `<i class="bi bi-hourglass-split me-1"></i>Preparando...`;
    try{
      const res = await fetchWithTimeout("/api/admin/backup", {}, 60000);
      if(!res.ok){
        let msg = "Não foi possível gerar o backup agora.";
        try{ msg = (await res.json()).error || msg; }catch{}
        throw new Error(msg);
      }
      const blob = await res.blob();
      const match = (res.headers.get("Content-Disposition") || "").match(/filename="([^"]+)"/);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = match ? match[1] : "arte-canecas.db.enc";
      link.click();
      URL.revokeObjectURL(url);
    }catch(err){
      alert(err.message || "Não foi possível gerar o backup agora.");
    }finally{
      backupCifradoBtn.disabled = false;
      backupCifradoBtn.innerHTML = original;
    }
  });

  const instagramReconnectBtn = document.getElementById("instagramReconnectBtn");
  const instagramReconnectResult = document.getElementById("instagramReconnectResult");
  instagramReconnectBtn?.addEventListener("click", async () => {
    const original = instagramReconnectBtn.innerHTML;
    instagramReconnectBtn.disabled = true;
    instagramReconnectBtn.innerHTML = `<i class="bi bi-hourglass-split me-1"></i>Testando...`;
    instagramReconnectResult.textContent = "";
    instagramReconnectResult.classList.remove("is-success", "is-error");
    try{
      const res = await fetchWithTimeout("/api/admin/instagram/reconnect", { method: "POST" }, 15000);
      const data = await res.json().catch(() => ({}));
      if(!res.ok || !data.ok) throw new Error(data.error || "Não foi possível conectar.");
      instagramReconnectResult.textContent = `Conectado como @${data.username} — o feed já deve aparecer na home.`;
      instagramReconnectResult.classList.add("is-success");
    }catch(err){
      instagramReconnectResult.textContent = err.message || "Não foi possível conectar.";
      instagramReconnectResult.classList.add("is-error");
    }finally{
      instagramReconnectBtn.disabled = false;
      instagramReconnectBtn.innerHTML = original;
    }
  });

  const avaliacoesListaEl = document.getElementById("avaliacoesLista");
  const avaliacoesVazioEl = document.getElementById("avaliacoesVazio");
  const avaliacoesContadores = document.querySelectorAll("[data-contador-avaliacoes]");
  const ROTULO_STATUS_AVALIACAO = { pendente: "Aguardando você", publicada: "Publicada", oculta: "Oculta" };

  function estrelasTexto(nota){
    return "★".repeat(nota) + "☆".repeat(5 - nota);
  }

  function cartaoAvaliacao(r){
    const quem = [r.firstName, r.city].filter(Boolean).map(escapeHTML).join(" · ") || "Cliente";
    const acoes = [];
    if(r.status !== "publicada"){
      acoes.push(`<button type="button" class="btn-blush btn-sm-blush avaliacao-acao" data-acao="publicar" data-id="${r.id}"><i class="bi bi-check2-circle me-1"></i>Publicar</button>`);
      if(r.photoUrl) acoes.push(`<button type="button" class="btn-outline-blush btn-sm-blush avaliacao-acao" data-acao="publicar-sem-foto" data-id="${r.id}">Publicar sem a foto</button>`);
    }
    if(r.status !== "oculta") acoes.push(`<button type="button" class="btn-outline-blush btn-sm-blush avaliacao-acao" data-acao="ocultar" data-id="${r.id}">Ocultar</button>`);
    acoes.push(`<button type="button" class="btn-outline-blush btn-sm-blush avaliacao-acao" data-acao="excluir" data-id="${r.id}"><i class="bi bi-trash3 me-1"></i>Excluir</button>`);

    return `
      <div class="order-card admin-avaliacao" id="avaliacao-${r.id}">
        <div class="admin-avaliacao-topo">
          <div>
            <div class="admin-avaliacao-produto">${escapeHTML(r.productName)}</div>
            <div class="admin-avaliacao-quem">${quem} · ${formatDate(r.createdAt)} · pedido #${escapeHTML(String(r.reference).slice(0, 8))}</div>
          </div>
          <span class="admin-avaliacao-status is-${escapeHTML(r.status)}">${ROTULO_STATUS_AVALIACAO[r.status] || escapeHTML(r.status)}</span>
        </div>
        <div class="avaliacao-estrelas" role="img" aria-label="${r.rating} de 5 estrelas" style="font-size:1.1rem">${estrelasTexto(r.rating)}</div>
        ${r.comment ? `<p class="admin-avaliacao-texto">${escapeHTML(r.comment)}</p>` : `<p class="admin-avaliacao-texto text-ink-soft">Sem comentário.</p>`}
        ${r.photoUrl ? `<img class="admin-avaliacao-foto" src="${escapeHTML(r.photoUrl)}" alt="Foto enviada pela cliente" loading="lazy" width="140" height="140">
        <span class="small text-ink-soft">Uso da imagem autorizado em ${formatDate(r.photoConsentAt)}.</span>` : ""}
        <div class="admin-avaliacao-acoes">${acoes.join("")}</div>
        <span class="small tracking-feedback" data-avaliacao-feedback="${r.id}"></span>
      </div>`;
  }

  async function carregarAvaliacoes(){
    if(!avaliacoesListaEl) return;
    try{
      const res = await fetchWithTimeout("/api/admin/avaliacoes", {}, 15000);
      if(!res.ok) throw new Error();
      const dados = await res.json();
      const lista = Array.isArray(dados.avaliacoes) ? dados.avaliacoes : [];
      avaliacoesVazioEl.classList.toggle("d-none", lista.length > 0);
      avaliacoesListaEl.classList.toggle("d-none", lista.length === 0);
      avaliacoesListaEl.innerHTML = lista.map(cartaoAvaliacao).join("");
      const pendentes = Number(dados.pendentes) || 0;
      avaliacoesContadores.forEach(contador => {
        contador.textContent = String(pendentes);
        contador.classList.toggle("d-none", pendentes === 0);
      });
    }catch{
      avaliacoesVazioEl.classList.remove("d-none");
      avaliacoesVazioEl.querySelector("p").textContent = "Não consegui carregar as avaliações agora.";
    }
  }

  avaliacoesListaEl?.addEventListener("click", async (e) => {
    const botao = e.target.closest(".avaliacao-acao");
    if(!botao) return;
    const id = botao.dataset.id;
    const acao = botao.dataset.acao;
    if(acao === "excluir" && !confirm("Excluir esta avaliação de vez? A foto, se houver, também é apagada.")) return;
    const feedback = avaliacoesListaEl.querySelector(`[data-avaliacao-feedback="${id}"]`);
    const rotas = {
      "publicar": { url: `/api/admin/avaliacoes/${id}/publicar`, method: "POST", body: {} },
      "publicar-sem-foto": { url: `/api/admin/avaliacoes/${id}/publicar`, method: "POST", body: { semFoto: true } },
      "ocultar": { url: `/api/admin/avaliacoes/${id}/ocultar`, method: "POST", body: {} },
      "excluir": { url: `/api/admin/avaliacoes/${id}`, method: "DELETE" },
    };
    const rota = rotas[acao];
    if(!rota) return;
    botao.disabled = true;
    try{
      const res = await fetchWithTimeout(rota.url, {
        method: rota.method,
        headers: rota.body ? { "Content-Type": "application/json" } : undefined,
        body: rota.body ? JSON.stringify(rota.body) : undefined,
      }, 15000);
      const corpo = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(corpo.error || "Não foi possível concluir.");
      await carregarAvaliacoes();
    }catch(err){
      botao.disabled = false;
      if(feedback){
        feedback.textContent = err.message || "Não foi possível concluir.";
        feedback.classList.add("is-error");
      }
    }
  });

  const testarAvisoBtn = document.getElementById("testarAvisoBtn");
  const testarAvisoResult = document.getElementById("testarAvisoResult");
  const avisoVendaResumo = document.getElementById("avisoVendaResumo");

  async function carregarSituacaoDoAviso(){
    if(!avisoVendaResumo) return;
    try{
      const res = await fetchWithTimeout("/api/admin/aviso-de-venda", {}, 10000);
      if(!res.ok) throw new Error();
      const d = await res.json();
      const partes = [];
      if(!d.para){
        partes.push("⚠️ Nenhum e-mail está cadastrado para receber os avisos: hoje você não fica sabendo quando alguém compra.");
      }else{
        partes.push(`Toda venda nova é avisada em ${d.para}.`);
      }
      if(!d.smtpConfigurado) partes.push("⚠️ O envio de e-mails do site não está configurado no servidor.");
      if(d.presos > 0){
        partes.push(`${d.presos} aviso(s) ainda não saíram${d.ultimoErro ? `: ${d.ultimoErro}` : "."}`);
      }else if(d.ultimoEnviadoEm){
        partes.push(`Último aviso entregue em ${formatDate(d.ultimoEnviadoEm)}.`);
      }
      if(!d.tarefasEm){
        partes.push("⚠️ As tarefas automáticas (entrega automática, \"seu pedido chegou?\" e pedido de avaliação) nunca rodaram neste servidor — o agendamento externo (cron-job.org) precisa estar ativo.");
      }else if(Date.now() - d.tarefasEm > 60 * 60 * 1000){
        partes.push(`⚠️ As tarefas automáticas não rodam desde ${formatDate(d.tarefasEm)} — confira o agendamento no cron-job.org.`);
      }else{
        partes.push(`Tarefas automáticas rodando (última vez em ${formatDate(d.tarefasEm)}).`);
      }
      partes.push("Não tem certeza se chega? Mande um teste.");
      avisoVendaResumo.textContent = partes.join(" ");
    }catch{
      avisoVendaResumo.textContent = "Não consegui conferir a situação do aviso de venda agora.";
    }
  }

  testarAvisoBtn?.addEventListener("click", async () => {
    const original = testarAvisoBtn.innerHTML;
    testarAvisoBtn.disabled = true;
    testarAvisoBtn.innerHTML = `<i class="bi bi-hourglass-split me-1"></i>Enviando...`;
    testarAvisoResult.textContent = "";
    testarAvisoResult.classList.remove("is-success", "is-error");
    try{
      const res = await fetchWithTimeout("/api/admin/aviso-de-venda/testar", { method: "POST" }, 20000);
      const data = await res.json().catch(() => ({}));
      if(!res.ok || !data.ok) throw new Error(data.error || "Não foi possível enviar.");
      testarAvisoResult.textContent = `Enviado para ${data.para} — confira sua caixa de entrada (e o spam).`;
      testarAvisoResult.classList.add("is-success");
      carregarSituacaoDoAviso();
    }catch(err){
      testarAvisoResult.textContent = err.message || "Não foi possível enviar.";
      testarAvisoResult.classList.add("is-error");
    }finally{
      testarAvisoBtn.disabled = false;
      testarAvisoBtn.innerHTML = original;
    }
  });

  const heroGradeEl = document.getElementById("heroGrade");
  const heroMsgEl = document.getElementById("heroMsg");
  const heroAvisoPadraoEl = document.getElementById("heroPadraoAviso");
  const heroModalEl = document.getElementById("heroFotoModal");
  const heroModal = heroModalEl ? new bootstrap.Modal(heroModalEl) : null;
  const heroFormEl = document.getElementById("heroFotoForm");
  const heroFileEl = document.getElementById("heroFotoFile");
  const heroPreviewEl = document.getElementById("heroFotoPreview");
  const heroVazioEl = document.getElementById("heroFotoVazio");
  const heroFocusEl = document.getElementById("heroFotoFocus");
  const heroLegendaEl = document.getElementById("heroFotoLegenda");
  const heroAltEl = document.getElementById("heroFotoAlt");
  const heroErroEl = document.getElementById("heroFotoErro");
  const heroSalvarEl = document.getElementById("heroFotoSalvar");
  const heroIdEl = document.getElementById("heroFotoId");

  let heroCache = [];
  let heroMax = 6;
  let heroSalvandoOrdem = false;

  function heroAviso(texto, erro){
    heroMsgEl.textContent = texto || "";
    heroMsgEl.classList.toggle("text-danger", Boolean(erro));
  }

  function heroCartao(foto, i){
    const capa = i === 0 ? '<span class="hero-admin-capa">capa</span>' : "";
    return `
      <div class="hero-admin-card" data-hero-id="${escapeHTML(foto.id)}">
        <div class="hero-admin-foto">
          <img src="${escapeHTML(foto.url)}" alt="${escapeHTML(foto.alt)}" loading="lazy">
          <span class="hero-admin-ordem">${i + 1}</span>
          ${capa}
        </div>
        <div class="hero-admin-corpo">
          <span class="hero-admin-legenda">${escapeHTML(foto.legenda)}</span>
          <div class="hero-admin-acoes">
            <button type="button" class="hero-admin-btn" data-hero-mover="-1" ${i === 0 ? "disabled" : ""}
                    aria-label="Mover para antes"><i class="bi bi-chevron-left" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn" data-hero-mover="1" ${i === heroCache.length - 1 ? "disabled" : ""}
                    aria-label="Mover para depois"><i class="bi bi-chevron-right" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn" data-hero-editar
                    aria-label="Editar esta foto"><i class="bi bi-pencil" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn is-apagar" data-hero-apagar
                    aria-label="Apagar esta foto"><i class="bi bi-trash3" aria-hidden="true"></i></button>
          </div>
        </div>
      </div>`;
  }

  function heroCartaoPadrao(foto, i){
    return `
      <div class="hero-admin-card is-padrao">
        <div class="hero-admin-foto">
          <img src="${escapeHTML(foto.url)}" alt="${escapeHTML(foto.alt)}" loading="lazy">
          <span class="hero-admin-ordem">${i + 1}</span>
        </div>
        <div class="hero-admin-corpo">
          <span class="hero-admin-legenda">${escapeHTML(foto.legenda)}</span>
        </div>
      </div>`;
  }

  function heroRender(dados){
    heroCache = dados.fotos;
    heroMax = dados.max;
    heroAvisoPadraoEl.classList.toggle("d-none", !dados.usandoPadrao);
    heroGradeEl.innerHTML = dados.usandoPadrao
      ? dados.padrao.map(heroCartaoPadrao).join("")
      : heroCache.map(heroCartao).join("");
    document.getElementById("heroAddBtn").disabled = heroCache.length >= heroMax;
  }

  async function heroCarregar(){
    try{
      const res = await fetchWithTimeout("/api/admin/hero/fotos");
      if(!res.ok) throw new Error("Não foi possível carregar as fotos do topo.");
      heroRender(await res.json());
    }catch(err){
      console.error("Erro ao carregar as fotos do topo:", err);
      heroAviso(err.message || "Não foi possível carregar as fotos do topo.", true);
    }
  }

  function heroAbrirModal(foto){
    heroErroEl.textContent = "";
    heroFormEl.reset();
    heroIdEl.value = foto ? foto.id : "";
    document.getElementById("heroFotoModalLabel").textContent = foto ? "Editar foto do topo" : "Adicionar foto do topo";
    document.getElementById("heroFotoArquivoBloco").classList.toggle("d-none", Boolean(foto));
    heroFileEl.required = !foto;
    if(foto){
      heroLegendaEl.value = foto.legenda;
      heroAltEl.value = foto.alt;
      heroFocusEl.value = foto.focus;
      heroPreviewEl.src = foto.url;
      heroPreviewEl.classList.remove("d-none");
      heroVazioEl.classList.add("d-none");
    }else{
      heroPreviewEl.src = "";
      heroPreviewEl.classList.add("d-none");
      heroVazioEl.classList.remove("d-none");
    }
    heroPreviewFoco();
    heroModal.show();
  }

  function heroPreviewFoco(){
    heroPreviewEl.classList.toggle("is-topo", heroFocusEl.value === "top");
    heroPreviewEl.classList.toggle("is-baixo", heroFocusEl.value === "bottom");
  }

  heroFocusEl?.addEventListener("change", heroPreviewFoco);

  heroFileEl?.addEventListener("change", () => {
    const arquivo = heroFileEl.files?.[0];
    if(!arquivo){
      heroPreviewEl.classList.add("d-none");
      heroVazioEl.classList.remove("d-none");
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      heroPreviewEl.src = leitor.result;
      heroPreviewEl.classList.remove("d-none");
      heroVazioEl.classList.add("d-none");
    };
    leitor.readAsDataURL(arquivo);
  });

  document.getElementById("heroAddBtn")?.addEventListener("click", () => heroAbrirModal(null));

  heroFormEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = heroIdEl.value;
    const legenda = heroLegendaEl.value.trim();
    const alt = heroAltEl.value.trim();
    if(!legenda) return void (heroErroEl.textContent = "Escreva a legenda curta.");
    if(!alt) return void (heroErroEl.textContent = "Escreva a descrição da foto.");
    if(!id && !heroFileEl.files?.[0]) return void (heroErroEl.textContent = "Escolha a foto.");

    heroErroEl.textContent = "";
    heroSalvarEl.disabled = true;
    const rotulo = heroSalvarEl.textContent;
    heroSalvarEl.textContent = "Salvando...";
    try{
      let res;
      if(id){
        res = await fetchWithTimeout(`/api/admin/hero/fotos/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ alt, legenda, focus: heroFocusEl.value }),
        });
      }else{
        const corpo = new FormData();
        corpo.append("photo", heroFileEl.files[0]);
        corpo.append("alt", alt);
        corpo.append("legenda", legenda);
        corpo.append("focus", heroFocusEl.value);
        res = await fetchWithTimeout("/api/admin/hero/fotos", { method: "POST", body: corpo }, 30000);
      }
      const dados = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(dados.error || "Não foi possível salvar a foto.");
      heroModal.hide();
      heroAviso(id ? "Foto atualizada — o site já mostra assim." : "Foto adicionada ao topo do site.");
      await heroCarregar();
    }catch(err){
      console.error("Erro ao salvar a foto do topo:", err);
      heroErroEl.textContent = err.message || "Não foi possível salvar a foto.";
    }finally{
      heroSalvarEl.disabled = false;
      heroSalvarEl.textContent = rotulo;
    }
  });

  async function heroSalvarOrdem(nova){
    if(heroSalvandoOrdem) return;
    heroSalvandoOrdem = true;
    const anterior = heroCache;
    heroCache = nova;
    heroGradeEl.innerHTML = heroCache.map(heroCartao).join("");
    heroAviso("Salvando a ordem...");
    try{
      const res = await fetchWithTimeout("/api/admin/hero/fotos/ordem", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: nova.map(f => f.id) }),
      });
      const dados = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(dados.error || "Não foi possível salvar a ordem.");
      heroAviso("Ordem salva — o topo do site já está nesta ordem.");
    }catch(err){
      console.error("Erro ao salvar a ordem das fotos do topo:", err);
      heroCache = anterior;
      heroGradeEl.innerHTML = heroCache.map(heroCartao).join("");
      heroAviso(err.message || "Não foi possível salvar a ordem.", true);
    }finally{
      heroSalvandoOrdem = false;
    }
  }

  heroGradeEl?.addEventListener("click", async (e) => {
    const card = e.target.closest("[data-hero-id]");
    if(!card) return;
    const id = card.dataset.heroId;
    const i = heroCache.findIndex(f => f.id === id);
    if(i === -1) return;

    const mover = e.target.closest("[data-hero-mover]");
    if(mover){
      const destino = i + Number(mover.dataset.heroMover);
      if(destino < 0 || destino >= heroCache.length) return;
      const nova = [...heroCache];
      [nova[i], nova[destino]] = [nova[destino], nova[i]];
      return void heroSalvarOrdem(nova);
    }

    if(e.target.closest("[data-hero-editar]")) return void heroAbrirModal(heroCache[i]);

    if(e.target.closest("[data-hero-apagar]")){
      const ultima = heroCache.length === 1;
      const pergunta = ultima
        ? "Apagar a última foto sua? O topo volta a mostrar as cinco fotos que já vieram prontas."
        : "Apagar esta foto do topo do site?";
      if(!confirm(pergunta)) return;
      try{
        const res = await fetchWithTimeout(`/api/admin/hero/fotos/${encodeURIComponent(id)}`, { method: "DELETE" });
        if(!res.ok) throw new Error("Não foi possível apagar a foto.");
        heroAviso(ultima ? "Foto apagada — o topo voltou para as fotos que já vieram prontas." : "Foto apagada do topo.");
        await heroCarregar();
      }catch(err){
        console.error("Erro ao apagar a foto do topo:", err);
        heroAviso(err.message || "Não foi possível apagar a foto.", true);
      }
    }
  });

  const depGradeEl = document.getElementById("depGrade");
  const depMsgEl = document.getElementById("depMsg");
  const depModalEl = document.getElementById("depModal");
  const depModal = depModalEl ? new bootstrap.Modal(depModalEl) : null;
  const depFormEl = document.getElementById("depForm");
  const depIdEl = document.getElementById("depId");
  const depTextoEl = document.getElementById("depTexto");
  const depNomeEl = document.getElementById("depNome");
  const depCidadeEl = document.getElementById("depCidade");
  const depOrigemEl = document.getElementById("depOrigem");
  const depFotoEl = document.getElementById("depFoto");
  const depConsentEl = document.getElementById("depConsentimento");
  const depErroEl = document.getElementById("depErro");
  const depSalvarEl = document.getElementById("depSalvar");

  let depCache = [];
  let depMax = 6;
  let depSalvandoOrdem = false;

  function depAviso(texto, erro){
    depMsgEl.textContent = texto || "";
    depMsgEl.classList.toggle("text-danger", Boolean(erro));
  }

  function depCartao(d, i){
    const origem = d.origem === "instagram"
      ? '<i class="bi bi-instagram" aria-hidden="true"></i> Instagram'
      : '<i class="bi bi-whatsapp" aria-hidden="true"></i> WhatsApp';
    const quem = [d.nome, d.cidade].filter(Boolean).map(escapeHTML).join(" · ");
    return `
      <div class="hero-admin-card depoimento-card${d.status === "oculto" ? " is-oculto" : ""}" data-dep-id="${d.id}">
        ${d.fotoUrl ? `<div class="hero-admin-foto"><img src="${escapeHTML(d.fotoUrl)}" alt="" loading="lazy"><span class="hero-admin-ordem">${i + 1}</span></div>` : `<span class="hero-admin-ordem depoimento-ordem-solta">${i + 1}</span>`}
        <div class="hero-admin-corpo">
          <span class="depoimento-origem">${origem}${d.status === "oculto" ? ' · <span class="depoimento-oculto">oculto</span>' : ""}</span>
          <blockquote class="depoimento-texto">${escapeHTML(d.texto)}</blockquote>
          <span class="depoimento-quem">${quem}</span>
          <div class="hero-admin-acoes">
            <button type="button" class="hero-admin-btn" data-dep-mover="-1" ${i === 0 ? "disabled" : ""}
                    aria-label="Mover para antes"><i class="bi bi-chevron-left" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn" data-dep-mover="1" ${i === depCache.length - 1 ? "disabled" : ""}
                    aria-label="Mover para depois"><i class="bi bi-chevron-right" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn" data-dep-editar
                    aria-label="Editar este depoimento"><i class="bi bi-pencil" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn is-apagar" data-dep-apagar
                    aria-label="Apagar este depoimento"><i class="bi bi-trash3" aria-hidden="true"></i></button>
          </div>
        </div>
      </div>`;
  }

  function depRender(dados){
    depCache = dados.depoimentos;
    depMax = dados.max;
    depGradeEl.innerHTML = depCache.length
      ? depCache.map(depCartao).join("")
      : `<p class="admin-hint mb-0">Nenhum depoimento ainda. Enquanto não houver avaliação de cliente que comprou pelo site, a seção mostra um convite.</p>`;
    document.getElementById("depAddBtn").disabled = depCache.length >= depMax;
  }

  async function depCarregar(){
    try{
      const res = await fetchWithTimeout("/api/admin/depoimentos");
      if(!res.ok) throw new Error("Não foi possível carregar os depoimentos.");
      depRender(await res.json());
    }catch(err){
      console.error("Erro ao carregar depoimentos:", err);
      depAviso(err.message || "Não foi possível carregar os depoimentos.", true);
    }
  }

  function depAbrirModal(d){
    depErroEl.textContent = "";
    depFormEl.reset();
    depIdEl.value = d ? d.id : "";
    document.getElementById("depModalLabel").textContent = d ? "Editar depoimento" : "Adicionar depoimento";
    document.getElementById("depFotoBloco").classList.toggle("d-none", Boolean(d));
    document.getElementById("depConsentimentoBloco").classList.toggle("d-none", Boolean(d));
    if(d){
      depTextoEl.value = d.texto;
      depNomeEl.value = d.nome;
      depCidadeEl.value = d.cidade || "";
      depOrigemEl.value = d.origem;
    }
    depModal.show();
  }

  document.getElementById("depAddBtn")?.addEventListener("click", () => depAbrirModal(null));

  depFormEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = depIdEl.value;
    const texto = depTextoEl.value.trim();
    const nome = depNomeEl.value.trim();
    if(!texto) return void (depErroEl.textContent = "Cole a mensagem da cliente.");
    if(!nome) return void (depErroEl.textContent = "Escreva o primeiro nome da cliente.");
    if(!id && !depConsentEl.checked){
      return void (depErroEl.textContent = "Confirme que a cliente autorizou publicar a mensagem.");
    }

    depErroEl.textContent = "";
    depSalvarEl.disabled = true;
    const rotulo = depSalvarEl.textContent;
    depSalvarEl.textContent = "Salvando...";
    try{
      let res;
      if(id){
        res = await fetchWithTimeout(`/api/admin/depoimentos/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texto, nome, cidade: depCidadeEl.value.trim(), origem: depOrigemEl.value, status: "publicado" }),
        });
      }else{
        const corpo = new FormData();
        corpo.append("texto", texto);
        corpo.append("nome", nome);
        corpo.append("cidade", depCidadeEl.value.trim());
        corpo.append("origem", depOrigemEl.value);
        corpo.append("consentimento", "true");
        if(depFotoEl.files?.[0]) corpo.append("foto", depFotoEl.files[0]);
        res = await fetchWithTimeout("/api/admin/depoimentos", { method: "POST", body: corpo }, 30000);
      }
      const dados = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(dados.error || "Não foi possível salvar.");
      depModal.hide();
      depAviso(id ? "Depoimento atualizado." : "Depoimento publicado no site.");
      await depCarregar();
    }catch(err){
      console.error("Erro ao salvar depoimento:", err);
      depErroEl.textContent = err.message || "Não foi possível salvar.";
    }finally{
      depSalvarEl.disabled = false;
      depSalvarEl.textContent = rotulo;
    }
  });

  async function depSalvarOrdem(nova){
    if(depSalvandoOrdem) return;
    depSalvandoOrdem = true;
    const anterior = depCache;
    depCache = nova;
    depGradeEl.innerHTML = depCache.map(depCartao).join("");
    depAviso("Salvando a ordem...");
    try{
      const res = await fetchWithTimeout("/api/admin/depoimentos/ordem", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: nova.map(d => d.id) }),
      });
      const dados = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(dados.error || "Não foi possível salvar a ordem.");
      depAviso("Ordem salva.");
    }catch(err){
      console.error("Erro ao salvar a ordem dos depoimentos:", err);
      depCache = anterior;
      depGradeEl.innerHTML = depCache.map(depCartao).join("");
      depAviso(err.message || "Não foi possível salvar a ordem.", true);
    }finally{
      depSalvandoOrdem = false;
    }
  }

  depGradeEl?.addEventListener("click", async (e) => {
    const card = e.target.closest("[data-dep-id]");
    if(!card) return;
    const id = Number(card.dataset.depId);
    const i = depCache.findIndex(d => d.id === id);
    if(i === -1) return;

    const mover = e.target.closest("[data-dep-mover]");
    if(mover){
      const destino = i + Number(mover.dataset.depMover);
      if(destino < 0 || destino >= depCache.length) return;
      const nova = [...depCache];
      [nova[i], nova[destino]] = [nova[destino], nova[i]];
      return void depSalvarOrdem(nova);
    }

    if(e.target.closest("[data-dep-editar]")) return void depAbrirModal(depCache[i]);

    if(e.target.closest("[data-dep-apagar]")){
      if(!confirm("Apagar este depoimento do site?")) return;
      try{
        const res = await fetchWithTimeout(`/api/admin/depoimentos/${encodeURIComponent(id)}`, { method: "DELETE" });
        if(!res.ok) throw new Error("Não foi possível apagar.");
        depAviso("Depoimento apagado.");
        await depCarregar();
      }catch(err){
        console.error("Erro ao apagar depoimento:", err);
        depAviso(err.message || "Não foi possível apagar.", true);
      }
    }
  });

  const campanhaGradeEl = document.getElementById("campanhaGrade");
  const campanhaMsgEl = document.getElementById("campanhaMsg");
  const campanhaModalEl = document.getElementById("campanhaModal");
  const campanhaModal = campanhaModalEl ? new bootstrap.Modal(campanhaModalEl) : null;
  const campanhaFormEl = document.getElementById("campanhaForm");
  const campanhaIdEl = document.getElementById("campanhaId");
  const campanhaAssuntoEl = document.getElementById("campanhaAssunto");
  const campanhaChamadaEl = document.getElementById("campanhaChamada");
  const campanhaCorpoEl = document.getElementById("campanhaCorpo");
  const campanhaProdutosEl = document.getElementById("campanhaProdutos");
  const campanhaFormMsgEl = document.getElementById("campanhaFormMsg");
  const campanhaInscritasEl = document.getElementById("campanhaInscritas");
  const campanhaAvisoCronEl = document.getElementById("campanhaAvisoCron");

  let campanhaCache = [];
  let campanhaInscritas = 0;

  const ROTULO_CAMPANHA = {
    rascunho: "Rascunho", enviando: "Enviando", concluida: "Enviada", cancelada: "Cancelada",
  };

  function campanhaAviso(texto, erro){
    if(!campanhaMsgEl) return;
    campanhaMsgEl.textContent = texto || "";
    campanhaMsgEl.classList.toggle("text-danger", Boolean(erro));
  }

  function campanhaCartao(c){
    const n = c.contagem || {};
    const progresso = c.status === "rascunho"
      ? `Vai para ${campanhaInscritas} ${campanhaInscritas === 1 ? "pessoa" : "pessoas"}.`
      : `${n.enviados || 0} enviado(s) de ${n.total || 0}${n.falharam ? ` · ${n.falharam} com erro` : ""}`;
    return `
      <div class="hero-admin-card" data-campanha-id="${c.id}">
        <div class="hero-admin-corpo">
          <span class="depoimento-origem"><i class="bi bi-send" aria-hidden="true"></i> ${escapeHTML(ROTULO_CAMPANHA[c.status] || c.status)}</span>
          <strong>${escapeHTML(c.assunto)}</strong>
          <p class="admin-hint mb-1">${escapeHTML(String(c.corpo || "").slice(0, 120))}${String(c.corpo || "").length > 120 ? "…" : ""}</p>
          <span class="depoimento-quem">${escapeHTML(progresso)}</span>
          <div class="hero-admin-acoes">
            <button type="button" class="hero-admin-btn" data-campanha-previa aria-label="Ver prévia"><i class="bi bi-eye" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn" data-campanha-teste aria-label="Enviar teste para mim"><i class="bi bi-envelope" aria-hidden="true"></i></button>
            ${c.status === "rascunho" ? `
            <button type="button" class="hero-admin-btn" data-campanha-editar aria-label="Editar"><i class="bi bi-pencil" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn" data-campanha-enviar aria-label="Enviar para a lista"><i class="bi bi-send" aria-hidden="true"></i></button>` : ""}
            ${c.status === "enviando" ? `
            <button type="button" class="hero-admin-btn" data-campanha-rodar aria-label="Enviar um lote agora"><i class="bi bi-lightning-charge-fill" aria-hidden="true"></i></button>
            <button type="button" class="hero-admin-btn is-apagar" data-campanha-cancelar aria-label="Cancelar o que falta"><i class="bi bi-x-circle" aria-hidden="true"></i></button>` : ""}
            ${c.status === "rascunho" || c.status === "cancelada" ? `
            <button type="button" class="hero-admin-btn is-apagar" data-campanha-apagar aria-label="Apagar"><i class="bi bi-trash3" aria-hidden="true"></i></button>` : ""}
          </div>
        </div>
      </div>`;
  }

  function campanhaRender(dados){
    campanhaCache = dados.campanhas || [];
    campanhaInscritas = dados.inscritas || 0;
    if(campanhaInscritasEl){
      campanhaInscritasEl.textContent = campanhaInscritas === 0
        ? "Ninguém na lista ainda."
        : `${campanhaInscritas} ${campanhaInscritas === 1 ? "pessoa" : "pessoas"} na lista.`;
    }
    if(campanhaAvisoCronEl){
      const ultima = dados.ultimaRodadaDoCron ? new Date(dados.ultimaRodadaDoCron).getTime() : 0;
      campanhaAvisoCronEl.classList.toggle("d-none", Boolean(ultima && Date.now() - ultima < 60 * 60 * 1000));
    }
    campanhaGradeEl.innerHTML = campanhaCache.length
      ? campanhaCache.map(campanhaCartao).join("")
      : `<p class="admin-hint mb-0">Nenhuma novidade escrita ainda.</p>`;
  }

  async function campanhaCarregar(){
    if(!campanhaGradeEl) return;
    try{
      const res = await fetchWithTimeout("/api/admin/campanhas");
      if(!res.ok) throw new Error("Não foi possível carregar as novidades.");
      campanhaRender(await res.json());
    }catch(err){
      console.error("Erro ao carregar campanhas:", err);
      campanhaAviso(err.message || "Não foi possível carregar as novidades.", true);
    }
  }

  function campanhaPreencherProdutos(selecionados){
    if(!campanhaProdutosEl) return;
    const lista = window.ArteAdminProdutos.lista();
    campanhaProdutosEl.innerHTML = lista
      .filter(p => !p.hidden)
      .map(p => `<option value="${p.id}"${(selecionados || []).includes(p.id) ? " selected" : ""}>${escapeHTML(p.name)}</option>`)
      .join("");
  }

  function campanhaAbrirModal(c){
    if(!campanhaModal) return;
    campanhaIdEl.value = c ? c.id : "";
    campanhaAssuntoEl.value = c ? c.assunto : "";
    campanhaChamadaEl.value = c ? (c.chamada || "") : "";
    campanhaCorpoEl.value = c ? c.corpo : "";
    campanhaFormMsgEl.textContent = "";
    campanhaPreencherProdutos(c ? c.produtos : []);
    document.getElementById("campanhaModalTitulo").textContent = c ? "Editar novidade" : "Escrever novidade";
    campanhaModal.show();
  }

  document.getElementById("campanhaAddBtn")?.addEventListener("click", () => campanhaAbrirModal(null));

  campanhaFormEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = campanhaIdEl.value;
    const corpo = {
      assunto: campanhaAssuntoEl.value.trim(),
      chamada: campanhaChamadaEl.value.trim(),
      corpo: campanhaCorpoEl.value.trim(),
      produtos: [...campanhaProdutosEl.selectedOptions].map(o => Number(o.value)).slice(0, 3),
    };
    try{
      const res = await fetchWithTimeout(id ? `/api/admin/campanhas/${id}` : "/api/admin/campanhas", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      const dados = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(dados.error || "Não foi possível salvar.");
      campanhaModal.hide();
      campanhaAviso("Novidade salva como rascunho. Mande um teste para você antes de enviar para a lista.");
      await campanhaCarregar();
    }catch(err){
      campanhaFormMsgEl.textContent = err.message || "Não foi possível salvar.";
      campanhaFormMsgEl.classList.add("text-danger");
    }
  });

  async function campanhaAcao(id, caminho, corpoDaConfirmacao){
    if(corpoDaConfirmacao && !confirm(corpoDaConfirmacao)) return;
    try{
      const res = await fetchWithTimeout(`/api/admin/campanhas/${id}/${caminho}`, { method: "POST" });
      const dados = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(dados.error || "Não foi possível concluir.");
      return dados;
    }catch(err){
      campanhaAviso(err.message || "Não foi possível concluir.", true);
      return null;
    }
  }

  campanhaGradeEl?.addEventListener("click", async (e) => {
    const card = e.target.closest("[data-campanha-id]");
    if(!card) return;
    const id = Number(card.dataset.campanhaId);
    const campanha = campanhaCache.find(c => c.id === id);
    if(!campanha) return;

    if(e.target.closest("[data-campanha-editar]")) return void campanhaAbrirModal(campanha);

    if(e.target.closest("[data-campanha-previa]")){
      try{
        const res = await fetchWithTimeout(`/api/admin/campanhas/${id}/previa`);
        const dados = await res.json();
        if(!res.ok) throw new Error(dados.error || "Não foi possível montar a prévia.");
        alert(`${dados.assunto}\n\n${dados.texto}`);
      }catch(err){
        campanhaAviso(err.message || "Não foi possível montar a prévia.", true);
      }
      return;
    }

    if(e.target.closest("[data-campanha-teste]")){
      const dados = await campanhaAcao(id, "teste");
      if(dados) campanhaAviso(`Teste enviado para ${dados.destino}.`);
      return;
    }

    if(e.target.closest("[data-campanha-enviar]")){
      const dados = await campanhaAcao(id, "enviar",
        `Enviar "${campanha.assunto}" para ${campanhaInscritas} pessoa(s)? Isso não tem como desfazer depois que os e-mails saírem.`);
      if(dados) campanhaAviso(`Campanha disparada para ${dados.total} pessoa(s). Os e-mails saem aos poucos.`);
      await campanhaCarregar();
      return;
    }

    if(e.target.closest("[data-campanha-rodar]")){
      const dados = await campanhaAcao(id, "rodar");
      if(dados) campanhaAviso(`${dados.novos} e-mail(s) foram para a fila agora.`);
      await campanhaCarregar();
      return;
    }

    if(e.target.closest("[data-campanha-cancelar]")){
      const dados = await campanhaAcao(id, "cancelar",
        "Cancelar o que ainda não saiu? Quem já recebeu continua recebido.");
      if(dados) campanhaAviso(`${dados.removidos} e-mail(s) que ainda não tinham saído foram cancelados.`);
      await campanhaCarregar();
      return;
    }

    if(e.target.closest("[data-campanha-apagar]")){
      if(!confirm("Apagar esta novidade?")) return;
      try{
        const res = await fetchWithTimeout(`/api/admin/campanhas/${id}`, { method: "DELETE" });
        const dados = await res.json().catch(() => ({}));
        if(!res.ok) throw new Error(dados.error || "Não foi possível apagar.");
        campanhaAviso("Novidade apagada.");
        await campanhaCarregar();
      }catch(err){
        campanhaAviso(err.message || "Não foi possível apagar.", true);
      }
    }
  });

  PLCAuth.aoSaberDaSessao(({ user, falhou }) => {
    if(user) return user.isAdmin ? (loadDashboard(), carregarSituacaoDoAviso(), carregarAvaliacoes(), heroCarregar(), depCarregar(), campanhaCarregar()) : showOnly(stateForbidden);
    showOnly(falhou ? stateError : stateLoggedOut);
  });
})();
