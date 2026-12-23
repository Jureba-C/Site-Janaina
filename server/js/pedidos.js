(function(){
  "use strict";

  const { escapar, pecaSolta, enderecoDaPeca, primeiroNome } = window.ArteCliente;
  const { situacaoDoPedido, nomesDasPecas } = window.ArteSituacao;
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
  const FIOS = '<i class="fio a"></i><i class="fio b"></i><i class="papel"></i><i class="linha"></i><i class="ilhos a"></i><i class="ilhos b"></i>';

  function cenaDoPedido(pedido){
    const i = Math.max(0, pedido.items.findIndex(item => item.temCena));
    return `<peca-do-pedido aria-hidden="true" data-endereco="${escapar(enderecoDaPeca(pedido.reference, i))}"></peca-do-pedido>`;
  }

  function resumoDoPedido(pedido){
    const { curto, texto, data, chave } = situacaoDoPedido(pedido);
    const quando = data ? `${texto} ${data}.` : texto;
    return `
      <h2>${escapar(curto)}</h2>
      <p>${escapar(nomesDasPecas(pedido.items))}. ${escapar(quando)}</p>
      ${chave === "pagar" ? `
      <button type="button" class="botao pagar-pedido" data-reference="${escapar(pedido.reference)}">Pagar ${formatMoney(pedido.total)}</button>
      <p class="erro" role="alert" hidden></p>
      <a class="link" href="${paginaDo(pedido)}">Ver o pedido</a>` : `<a class="botao claro" href="${paginaDo(pedido)}">Acompanhar</a>`}`;
  }

  const LUGARES = { 1: [0.5], 2: [0.355, 0.645], 3: [0.205, 0.5, 0.795] };

  function prateleira(pedidos, titulo){
    const lugares = LUGARES[pedidos.length];
    const pecas = pedidos.flatMap((pedido, i) => {
      const total = Math.min(2, pedido.items.length);
      return pedido.items.slice(0, 2).map((_, k) => pecaSolta(enderecoDaPeca(pedido.reference, k), {
        cena: "mostra", em: [lugares[i] + (total === 2 ? (k ? 0.065 : -0.065) : 0), 0.72],
      }));
    }).join("");
    return `
      <div class="mostra">
        <img class="fundo" src="img/prateleira/mostra_salvia.webp" alt="">${titulo}${pecas}
        <div class="fileira ${["", "so-um", "so-dois", ""][pedidos.length]}">${pedidos.map(p => `<article class="placa pendurada pedido${situacaoDoPedido(p).chave === "pagar" ? " acao" : ""}">${FIOS}<div>${resumoDoPedido(p)}</div></article>`).join("")}</div>
      </div>`;
  }

  function pedidoAntigo(pedido){
    const { curto, texto, data, chave } = situacaoDoPedido(pedido);
    const avaliar = chave === "entregue" && pedido.avaliarUrl && !pedido.avaliacao?.completa;
    const quando = data ? `${texto} ${data}` : chave === "entregue" ? curto : `${curto}. ${texto}`;
    return `
      <li>${cenaDoPedido(pedido)}
        <div><b>${escapar(nomesDasPecas(pedido.items))}</b><span>${escapar(quando)}</span></div>
        <div class="botoes"><a class="link" href="${paginaDo(pedido)}">Ver o pedido</a>${avaliar ? `<a class="botao claro" href="${escapar(pedido.avaliarUrl)}">Avaliar</a>` : ""}</div>
      </li>`;
  }

  function renderOrders(orders){
    if(!orders.length){ showOnly(stateEmpty); return; }
    const abertos = orders.filter(p => situacaoDoPedido(p).aberto);
    const antigos = orders.filter(p => !abertos.includes(p));
    const titulo = `<h1>Seus pedidos${nome ? `, ${escapar(nome)}` : ""}</h1>`;
    const grupos = [];
    for(let i = 0; i < abertos.length; i += 3) grupos.push(abertos.slice(i, i + 3));
    const todosEntregues = antigos.every(p => situacaoDoPedido(p).chave === "entregue");
    listEl.innerHTML = `
      ${abertos.length ? `<div class="estante">
        ${grupos.map((g, i) => prateleira(g, i ? "" : titulo)).join("")}
        <div class="gavetas">${titulo}${abertos.map(p => `<article class="gaveta pedido${situacaoDoPedido(p).chave === "pagar" ? " acao" : ""}">${cenaDoPedido(p)}<div>${resumoDoPedido(p)}</div></article>`).join("")}</div>
      </div>` : ""}
      ${antigos.length ? `<div class="papelada uma${abertos.length ? "" : " so-lista"}"><section>${abertos.length ? "" : titulo}<h2>${todosEntregues ? "Entregues" : "Pedidos anteriores"}</h2><ul class="pecas">${antigos.map(pedidoAntigo).join("")}</ul></section></div>` : ""}`;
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
