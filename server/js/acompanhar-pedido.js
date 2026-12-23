(function(){
  "use strict";

  const { escapar, pecasNoSalao, enderecoDaPeca } = window.ArteCliente;
  const { situacaoDoPedido, passosDoPedido, porExtenso, quantasPecas } = window.ArteSituacao;
  const { formatMoney } = window.PLCPricing;
  const WHATSAPP = "https://wa.me/5561996927401";

  const el = id => document.getElementById(id);
  const stateLoading = el("trackLoading");
  const stateLoggedOut = el("trackLoggedOut");
  const stateNotFound = el("trackNotFound");
  const stateError = el("trackError");
  const content = el("trackContent");
  const aviso = el("trackAviso");
  const referencia = new URLSearchParams(location.search).get("pedido") || "";

  function showOnly(target){
    [stateLoading, stateLoggedOut, stateNotFound, stateError, content].forEach(node => node.classList.toggle("d-none", node !== target));
    aviso.classList.toggle("d-none", !aviso.contains(target));
  }

  function dataEHora(valor){
    const quando = new Date(valor);
    return Number.isNaN(quando.getTime()) ? String(valor) : quando.toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  function rota(eventos){
    if(!eventos.length) return "";
    return `<details class="rota"><summary>Por onde o pacote passou</summary><ol>${eventos.map(ev => `
      <li><b>${escapar(ev.description || "")}</b><span>${escapar([ev.location, ev.date && dataEHora(ev.date)].filter(Boolean).join(", "))}</span></li>`).join("")}</ol></details>`;
  }

  function envio(order){
    const codigo = order.trackingCode;
    return `
      ${codigo ? `<div class="codigo"><span>Código de rastreio</span><b>${escapar(codigo)}</b></div>` : ""}
      <div class="acoes">
        ${codigo && order.carrierUrl ? `<a class="botao" href="${escapar(order.carrierUrl)}" target="_blank" rel="noopener noreferrer">Rastrear o pacote</a>` : ""}
        <button type="button" class="botao claro" id="trackRecebiBtn">Já chegou</button>
      </div>
      <p class="erro" role="alert" hidden></p>
      ${rota(order.tracking?.events || [])}`;
  }

  function acoes(order, chave){
    if(chave === "pagar") return `<button type="button" class="botao pagar-pedido" data-reference="${escapar(order.reference)}">Pagar ${formatMoney(order.total)}</button><p class="erro" role="alert" hidden></p>`;
    if(chave === "caminho") return envio(order);
    if(chave === "entregue" && order.avaliarUrl && !order.avaliado) return `<a class="botao" href="${escapar(order.avaliarUrl)}">Avaliar ${quantasPecas(order.items) === 1 ? "minha peça" : "minhas peças"}</a>`;
    if(["recusado", "cancelado"].includes(chave)) return `<a class="botao" href="/">Voltar para a loja</a>`;
    return "";
  }

  function renderPlaca(order){
    const s = situacaoDoPedido(order);
    const passos = s.chave === "entregue" ? [] : passosDoPedido(order);
    el("trackPlaca").innerHTML = `
      <h1>${escapar(s.titulo)}</h1>
      <p class="quando">${escapar(s.texto)}${s.data ? ` <b>${escapar(s.data)}</b>.` : ""}</p>
      ${acoes(order, s.chave)}
      ${passos.length ? `<ol class="passos">${passos.map(p => `<li class="${p.estado}"${p.estado === "agora" ? ' aria-current="step"' : ""}><b>${p.nome}</b>${p.texto ? `<span>${escapar(p.texto)}</span>` : ""}</li>`).join("")}</ol>` : ""}`;

    const salao = el("trackSalao");
    salao.className = `salao ${s.cor}`;
    salao.querySelector("source").srcset = `/img/prateleira/${order.items.length > 1 ? "trio" : "palco"}_${s.cor}.webp`;
    salao.classList.toggle("varias", order.items.length > 1);
    salao.querySelector(".fundo").src = `/img/prateleira/salao_${s.cor}.webp`;
    return s;
  }

  function renderItens(order){
    el("trackReference").textContent = `Pedido ${order.reference.slice(0, 8)}, feito em ${porExtenso(order.createdAt)}.`;
    el("trackItens").innerHTML = order.items.map((item, i) => {
      const escolhas = item.resumo.map(l => `${l.rotulo}: ${l.valor}`).join(". ");
      return `
        <li>${item.temCena ? `<peca-do-pedido aria-hidden="true" data-endereco="${escapar(enderecoDaPeca(order.reference, i))}"></peca-do-pedido>` : '<span class="cena-falta" aria-hidden="true"></span>'}
          <div><b>${escapar(item.name)}</b><span>${item.qty} ${item.qty === 1 ? "unidade" : "unidades"}${item.unitPrice != null ? `, ${formatMoney(item.unitPrice * item.qty)}` : ""}</span>${escolhas ? `<span>${escapar(escolhas)}</span>` : ""}</div>
        </li>`;
    }).join("");

    const linhas = [["Peças", formatMoney(order.subtotal)]];
    if(order.discount > 0) linhas.push([`Desconto${order.couponCode ? ` (${order.couponCode})` : ""}`, `-${formatMoney(order.discount)}`]);
    if(order.pixDiscount > 0) linhas.push(["Desconto do Pix", `-${formatMoney(order.pixDiscount)}`]);
    linhas.push([order.shipping?.retirada ? "Retirada na Asa Norte" : `Frete${order.shipping?.name ? `, ${order.shipping.name}` : ""}`, order.shippingPrice > 0 ? formatMoney(order.shippingPrice) : "grátis"]);
    el("trackContas").innerHTML = linhas.map(([a, b]) => `<dt>${escapar(a)}</dt><dd>${escapar(b)}</dd>`).join("")
      + `<dt class="total">Total${order.paymentMethod === "pix" ? " no Pix" : ""}</dt><dd class="total">${formatMoney(order.total)}</dd>`;
  }

  const AJUDA = {
    fazendo: ["Precisa mudar alguma coisa?", "Fale agora, enquanto a peça ainda está sendo feita."],
    aprovar: ["A arte não chegou?", "Chame a loja no WhatsApp que a gente manda de novo."],
    caminho: ["O pacote parou?", "Mande o código para a gente, que nós falamos com a transportadora."],
    entregue: ["Veio com problema?", "Mande uma foto. Peça com defeito ou diferente do pedido a gente troca e paga o frete."],
  };

  function renderAjuda(order, chave){
    const [titulo, texto] = AJUDA[chave] || ["Ficou com dúvida?", "Fale com a loja que a gente resolve."];
    el("trackAjudaTitulo").textContent = titulo;
    el("trackAjudaTexto").textContent = texto;
    el("trackAjudaLink").href = `${WHATSAPP}?text=${encodeURIComponent(`Oi! É sobre o pedido ${order.reference.slice(0, 8)}.`)}`;

    const porTexto = new Map();
    for(const item of order.items){
      if(item.cuidados) porTexto.set(item.cuidados, [...(porTexto.get(item.cuidados) || []), item.name]);
    }
    el("trackCuidados").hidden = !porTexto.size;
    el("trackCuidadosLista").innerHTML = [...porTexto].map(([cuidado, nomes]) => `<p><b>${escapar([...new Set(nomes)].join(", "))}</b><br>${escapar(cuidado)}</p>`).join("");
  }

  function renderOrder(order){
    const { chave } = renderPlaca(order);
    el("trackPecas").innerHTML = pecasNoSalao(order);
    renderItens(order);
    renderAjuda(order, chave);
    el("trackRecebiBtn")?.addEventListener("click", confirmarRecebimento);
  }

  async function confirmarRecebimento(e){
    const botao = e.currentTarget;
    const erro = el("trackPlaca").querySelector(".erro");
    botao.disabled = true;
    erro.hidden = true;
    try{
      const res = await fetch(`/api/orders/${encodeURIComponent(referencia)}/recebi`, { method: "POST" });
      if(!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadOrder();
      scrollTo({ top: 0 });
    }catch(err){
      console.error("Erro ao confirmar o recebimento:", err);
      erro.textContent = "Não conseguimos anotar agora. Tente de novo em alguns minutos.";
      erro.hidden = false;
      botao.disabled = false;
    }
  }

  async function loadOrder(){
    if(!referencia) return showOnly(stateNotFound);
    try{
      const res = await fetch(`/api/orders/${encodeURIComponent(referencia)}`);
      if(res.status === 401) return showOnly(stateLoggedOut);
      if(res.status === 404) return showOnly(stateNotFound);
      if(!res.ok) throw new Error(`HTTP ${res.status}`);
      renderOrder(await res.json());
      showOnly(content);
    }catch(err){
      console.error("Erro ao carregar pedido:", err);
      showOnly(stateError);
    }
  }

  el("trackRetryBtn").addEventListener("click", async () => {
    showOnly(stateLoading);
    const user = await PLCAuth.checkSession();
    if(user) loadOrder(); else showOnly(stateLoggedOut);
  });

  PLCAuth.aoSaberDaSessao(({ user, falhou }) => {
    if(user) loadOrder();
    else showOnly(falhou ? stateError : stateLoggedOut);
  });
})();
