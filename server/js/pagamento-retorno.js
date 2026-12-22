(function(){
  "use strict";

  const params = new URLSearchParams(window.location.search);
  const ref = params.get("external_reference");
  const lineEl = document.getElementById("orderRefLine");
  if(ref && lineEl){
    const short = ref.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 8);

    if(short) lineEl.innerHTML = `Pedido <strong class="order-ref">#${short}</strong> — ${lineEl.textContent}`;
  }

  if(document.body.dataset.paymentResult !== "sucesso") return;

  const INTERVALO_MS = 4000;
  const LIMITE_MS = 3 * 60 * 1000;
  const espera = document.getElementById("estadoEspera");
  const pago = document.getElementById("estadoPago");
  const comecou = Date.now();

  function avisar(titulo, texto){
    document.getElementById("esperaTitulo").textContent = titulo;
    document.getElementById("esperaTexto").textContent = texto;
  }

  function esvaziarCarrinho(){
    try{
      localStorage.removeItem("arte_carrinho_v1");
    }catch(err){
      console.warn("Não foi possível limpar o carrinho salvo:", err);
    }
  }

  async function conferir(){
    let status = "";
    try{
      const res = await fetch(`/api/orders/${encodeURIComponent(ref)}/status`);
      if(res.status === 401) return avisar("Entre na sua conta para conferir", "O pagamento é confirmado mesmo com esta página fechada. Entre em \"Meus pedidos\" para ver como está.");
      if(res.status === 404) return avisar("Não achamos este pedido", "Confira em \"Meus pedidos\" se você entrou com a mesma conta da compra.");
      if(res.ok) status = (await res.json()).status;
    }catch(err){
      console.warn("Falha ao consultar o status do pedido:", err);
    }
    if(status === "pago"){
      esvaziarCarrinho();
      espera.classList.add("d-none");
      pago.classList.remove("d-none");
      pago.querySelector("h1").focus();
      return;
    }
    if(status === "recusado" || status === "cancelado"){
      return avisar("O pagamento não foi aprovado", "Nada foi cobrado. Seu carrinho continua guardado para você tentar de novo.");
    }
    if(status) esvaziarCarrinho();
    if(Date.now() - comecou > LIMITE_MS){
      return avisar("Pagamento em análise", "A confirmação ainda não chegou. Assim que chegar, avisamos por e-mail e o pedido muda em \"Meus pedidos\".");
    }
    setTimeout(conferir, INTERVALO_MS);
  }

  if(ref) conferir();
  else avisar("Nenhum pagamento para mostrar", "Esta página abre depois de uma compra. Para ver as suas, entre em \"Meus pedidos\".");
})();
