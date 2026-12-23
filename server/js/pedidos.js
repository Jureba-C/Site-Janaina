(function(){
  "use strict";

  const { escapar, enderecoDaPeca, primeiroNome } = window.ArteCliente;
  const { situacaoDoPedido, quantasPecas } = window.ArteSituacao;
  const formatMoney = window.PLCPricing.formatMoney;

  const stateLoading = document.getElementById("ordersLoading");
  const stateEmpty = document.getElementById("ordersEmpty");
  const stateError = document.getElementById("ordersError");
  const stateLoggedOut = document.getElementById("ordersLoggedOut");
  const avisoEl = document.getElementById("ordersAviso");
  const listEl = document.getElementById("ordersList");
  const retryBtn = document.getElementById("ordersRetryBtn");
  let nome = "";

  function showOnly(target){
    [stateLoading, stateEmpty, stateError, stateLoggedOut, listEl].forEach(node => node.classList.toggle("d-none", node !== target));
    avisoEl.classList.toggle("d-none", !avisoEl.contains(target));
  }

  const paginaDo = pedido => `acompanhar-pedido.html?pedido=${encodeURIComponent(pedido.reference)}`;
  const URGENCIA = { pagar: 0, retirar: 1, aprovar: 2 };
  const urgencia = pedido => URGENCIA[situacaoDoPedido(pedido).chave] ?? 3;

  function blocoDoPedido(pedido){
    const { curto, texto, data, chave } = situacaoDoPedido(pedido);
    const resto = quantasPecas(pedido.items.slice(4));
    const avaliar = chave === "entregue" && pedido.avaliarUrl && !pedido.avaliacao?.completa;
    const principal = chave === "pagar"
      ? `<button type="button" class="botao pagar-pedido" data-reference="${escapar(pedido.reference)}">Pagar ${formatMoney(pedido.total)}</button>`
      : avaliar ? `<a class="botao" href="${escapar(pedido.avaliarUrl)}">Avaliar</a>` : "";
    return `
      <article class="bloco pedido">
        <div>
          <h3>${escapar(curto)}</h3>
          <p class="quando">${chave === "entregue" && data ? "Em" : escapar(texto)}${data ? ` <b>${escapar(data)}</b>.` : ""}</p>
        </div>
        <div class="acoes">${principal}<a class="botao claro" href="${paginaDo(pedido)}">Ver o pedido</a></div>
        <ul class="itens">${pedido.items.slice(0, 4).map(({ qty, name, escrito, fotos }, i) => {
          const detalhe = escrito ? `Escrito: ${escrito}` : fotos?.length ? "Com foto" : "";
          return `<li><peca-do-pedido aria-hidden="true" data-endereco="${escapar(enderecoDaPeca(pedido.reference, i))}"></peca-do-pedido><span>${qty > 1 ? `<b>${qty} unidades</b> de ` : ""}${escapar(name)}${detalhe ? `<small>${escapar(detalhe)}</small>` : ""}</span></li>`;
        }).join("")}</ul>
        ${resto ? `<p class="resto">E mais ${resto === 1 ? "1 peça" : `${resto} peças`} neste pedido.</p>` : ""}
        <p class="erro" role="alert" hidden></p>
      </article>`;
  }

  function renderOrders(orders){
    if(!orders.length){ showOnly(stateEmpty); return; }
    const abertos = orders.filter(p => situacaoDoPedido(p).aberto).sort((a, b) => urgencia(a) - urgencia(b));
    const antigos = orders.filter(p => !situacaoDoPedido(p).aberto);
    const todosEntregues = antigos.every(p => situacaoDoPedido(p).chave === "entregue");
    const grupo = (titulo, pedidos) => pedidos.length ? `<section><h2>${titulo}</h2>${pedidos.map(blocoDoPedido).join("")}</section>` : "";
    listEl.innerHTML = `
      <div class="meus-pedidos">
        <h1>Seus pedidos${nome ? `, ${escapar(nome)}` : ""}</h1>
        ${grupo("Em andamento", abertos)}
        ${grupo(todosEntregues ? "Entregues" : "Anteriores", antigos)}
      </div>`;
    showOnly(listEl);
  }

  async function loadOrders(){
    showOnly(stateLoading);
    try{
      const res = await fetch("/api/orders");
      if(res.status === 401){ showOnly(stateLoggedOut); return; }
      if(!res.ok) throw new Error("Falha ao carregar pedidos (HTTP " + res.status + ").");
      const data = await res.json();
      renderOrders(Array.isArray(data.orders) ? data.orders : []);
    }catch(err){
      console.error("Erro ao carregar pedidos:", err);
      showOnly(stateError);
    }
  }

  retryBtn?.addEventListener("click", async () => {
    showOnly(stateLoading);
    const user = await PLCAuth.checkSession();
    nome = primeiroNome(user);
    if(user) loadOrders(); else showOnly(stateLoggedOut);
  });

  window.addEventListener("pageshow", (e) => {
    if(e.persisted) window.location.reload();
  });

  const accountDanger = document.getElementById("accountDanger");
  const deleteBtn = document.getElementById("deleteAccountBtn");
  const deleteModalEl = document.getElementById("deleteAccountModal");
  const deleteForm = document.getElementById("deleteAccountForm");
  const deletePasswordEl = document.getElementById("deleteAccountPassword");
  const deleteErrorEl = document.getElementById("deleteAccountError");
  const deleteConfirmBtn = document.getElementById("deleteAccountConfirm");
  const deleteModal = deleteModalEl ? new bootstrap.Modal(deleteModalEl) : null;

  deleteBtn?.addEventListener("click", () => {
    if(deleteErrorEl) deleteErrorEl.textContent = "";
    if(deletePasswordEl) deletePasswordEl.value = "";
    deleteModal?.show();
  });

  deleteForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = deletePasswordEl.value;
    if(!password){ deleteErrorEl.textContent = "Digite sua senha."; return; }
    deleteConfirmBtn.disabled = true;
    deleteErrorEl.textContent = "";
    try{
      const res = await fetch("/api/auth/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if(res.status === 401){ deleteErrorEl.textContent = "Senha incorreta."; return; }
      if(!res.ok){
        const data = await res.json().catch(() => ({}));
        deleteErrorEl.textContent = data.error || "Não foi possível excluir a conta agora.";
        return;
      }
      window.location.href = "index.html?conta=excluida";
    }catch(err){
      console.error("Erro ao excluir conta:", err);
      deleteErrorEl.textContent = "Sem conexão com o servidor. Tente novamente.";
    }finally{
      deleteConfirmBtn.disabled = false;
    }
  });

  PLCAuth.aoSaberDaSessao(({ user, falhou }) => {
    if(user){
      nome = primeiroNome(user);
      loadOrders();
      accountDanger?.classList.remove("d-none");
      return;
    }
    accountDanger?.classList.add("d-none");
    showOnly(falhou ? stateError : stateLoggedOut);
  });
})();
