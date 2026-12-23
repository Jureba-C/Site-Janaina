(function(){
  "use strict";

  const CENAS = { salao: [14, 6.9, 6.1], mostra: [14, 8.2, 3], palco: [4.1, 3.56, 3.05], trio: [6.4, 3.8, 3.3] };

  const escapar = valor => String(valor ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const primeiroNome = usuario => String(usuario?.name || "").trim().split(/\s+/)[0];

  function lugar(cena, centro, escala){
    const [largura, altura, base] = CENAS[cena], vezes = escala / 0.85;
    const w = (2.9 * vezes) / largura;
    return [centro - w / 2, (base - 2.38 * vezes) / altura, w].map(v => `${(v * 100).toFixed(2)}%`);
  }

  function pecaSolta(endereco, { cena = "salao", em, celular = "palco", noCelular, token = "" }){
    const [x, y, w] = lugar(cena, ...em);
    const [xm, ym, wm] = noCelular ? lugar(celular, ...noCelular) : [x, y, w];
    return `<peca-do-pedido solta aria-hidden="true" data-endereco="${escapar(endereco)}"${token ? ` data-token="${escapar(token)}"` : ""} style="--x:${x};--y:${y};--w:${w};--xm:${xm};--ym:${ym};--wm:${wm}"></peca-do-pedido>`;
  }

  const enderecoDaPeca = (referencia, indice) => `/api/orders/${encodeURIComponent(referencia)}/itens/${indice}/cena.html`;

  const NA_FILA = {
    1: { escala: 1.12, centros: [0.48] },
    2: { escala: 1.05, centros: [0.28, 0.69] },
    3: { escala: 0.88, centros: [0.165, 0.465, 0.765] },
    4: { escala: 0.72, centros: [0.12, 0.355, 0.59, 0.825] },
    5: { escala: 0.58, centros: [0.1, 0.287, 0.474, 0.661, 0.848] },
  };
  const NO_SALAO = {
    1: { escala: 1.7, centros: [0.3] },
    2: { escala: 1.06, centros: [0.16, 0.335] },
    3: { escala: 0.83, centros: [0.11, 0.235, 0.36] },
    4: { escala: 0.6, centros: [0.09, 0.185, 0.28, 0.375] },
    5: { escala: 0.5, centros: [0.085, 0.162, 0.239, 0.316, 0.393] },
  };

  const pecasDaCena = pedido => pedido.items.map((item, i) => ({ ...item, i })).filter(item => item.temCena).slice(0, 5);

  function pecasNoSalao(pedido){
    const pecas = pecasDaCena(pedido);
    const salao = NO_SALAO[pecas.length] || NO_SALAO[1];
    const fila = NA_FILA[pecas.length] || NA_FILA[1];
    return pecas.map(({ i }, k) => pecaSolta(enderecoDaPeca(pedido.reference, i), {
      em: [salao.centros[k], salao.escala],
      ...(pecas.length === 1 ? { noCelular: [0.5, 0.9] } : { celular: "trio", noCelular: [fila.centros[k], fila.escala] }),
    })).join("");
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

  window.ArteCliente = { escapar, primeiroNome, pecaSolta, enderecoDaPeca, pecasNoSalao, escreverNaPeca, agradecer };
})();
