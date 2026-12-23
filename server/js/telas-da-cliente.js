(function(){
  "use strict";

  const CENAS = { salao: [14, 6.9, 6.1], mostra: [14, 8.2, 3], palco: [4.1, 3.56, 3.05] };

  const escapar = valor => String(valor ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const primeiroNome = usuario => String(usuario?.name || "").trim().split(/\s+/)[0];

  function lugar(cena, centro, escala){
    const [largura, altura, base] = CENAS[cena], vezes = escala / 0.85;
    const w = (2.9 * vezes) / largura;
    return [centro - w / 2, (base - 2.38 * vezes) / altura, w].map(v => `${(v * 100).toFixed(2)}%`);
  }

  function pecaSolta(endereco, { cena = "salao", em, noCelular, token = "" }){
    const [x, y, w] = lugar(cena, ...em);
    const [xm, ym, wm] = noCelular ? lugar("palco", ...noCelular) : [x, y, w];
    return `<peca-do-pedido solta aria-hidden="true" data-endereco="${escapar(endereco)}"${token ? ` data-token="${escapar(token)}"` : ""} style="--x:${x};--y:${y};--w:${w};--xm:${xm};--ym:${ym};--wm:${wm}"></peca-do-pedido>`;
  }

  const enderecoDaPeca = (referencia, indice) => `/api/orders/${encodeURIComponent(referencia)}/itens/${indice}/cena.html`;

  function duasPecas(pedido){
    const { reference, items } = pedido;
    return items.length > 1
      ? pecaSolta(enderecoDaPeca(reference, 0), { em: [0.2, 1.4], noCelular: [0.29, 0.8] }) + pecaSolta(enderecoDaPeca(reference, 1), { em: [0.42, 1.3], noCelular: [0.72, 0.76] })
      : pecaSolta(enderecoDaPeca(reference, 0), { em: [0.3, 1.7], noCelular: [0.5, 0.9] });
  }

  function escreverNaPeca(chave, texto){
    const largura = Array.from(texto).reduce((s, l) => s + (/[MWmw]/.test(l) ? 1.9 : /\p{Lu}/u.test(l) ? 1.6 : 1), 0) || 1;
    document.querySelectorAll(`[data-vivo="${chave}"]`).forEach(el => {
      const raio = Number(el.dataset.raio);
      el.style.fontSize = `${Math.min(26, 9 + raio * 0.54, (raio * 1.72) / (largura * 0.47)).toFixed(1)}px`;
      el.firstElementChild.textContent = texto;
    });
  }

  async function pagarPedido(botao, erro){
    const original = botao.textContent;
    erro.hidden = true;
    botao.disabled = true;
    botao.textContent = "Preparando...";
    try{
      const res = await fetch(`/api/orders/${encodeURIComponent(botao.dataset.reference)}/resume-payment`, { method: "POST" });
      const dados = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(dados.error || "Não foi possível continuar o pagamento agora.");
      if(dados.qrCode){
        sessionStorage.setItem("plc_pix_pendente", JSON.stringify(dados));
        location.href = "pagamento-pix.html";
        return;
      }
      if(!dados.init_point) throw new Error("O link de pagamento não chegou. Tente de novo.");
      location.href = dados.init_point;
    }catch(err){
      console.error("Erro ao continuar pagamento:", err);
      erro.textContent = err.message;
      erro.hidden = false;
      botao.disabled = false;
      botao.textContent = original;
    }
  }

  function agradecer(tela, referencia){
    tela.querySelector("[data-acompanhar]").href = `acompanhar-pedido.html?pedido=${encodeURIComponent(referencia)}`;
    tela.querySelector("#pagoPeca").innerHTML = pecaSolta(enderecoDaPeca(referencia, 0), { em: [0.34, 1.6], noCelular: [0.3, 0.84] });
    window.PLCAuth.aoSaberDaSessao(({ user }) => {
      if(user) tela.querySelector("[data-nome]").textContent = `, ${primeiroNome(user)}`;
    });
  }

  document.addEventListener("click", e => {
    const botao = e.target.closest(".pagar-pedido");
    if(botao) pagarPedido(botao, botao.closest(".pedido").querySelector(".erro"));
  });

  window.ArteCliente = { escapar, primeiroNome, pecaSolta, enderecoDaPeca, duasPecas, escreverNaPeca, agradecer };
})();
