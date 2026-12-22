(function(){
  "use strict";

  const fetchOriginal = window.fetch.bind(window);
  let pedidoEmAndamento = null;

  function montarJanela(){
    const janela = document.createElement("dialog");
    janela.className = "novo janela confirmar-admin";
    janela.setAttribute("aria-labelledby", "confirmarAdminTitulo");
    janela.innerHTML = `
      <form method="dialog">
        <h2 id="confirmarAdminTitulo">Confirme que é você</h2>
        <p>Digite o código de 6 números que aparece agora no app autenticador do seu celular.</p>
        <input class="confirmar-admin-campo" aria-label="Código do app" inputmode="numeric" autocomplete="one-time-code" maxlength="11" required>
        <p class="janela-erro confirmar-admin-erro" role="alert"></p>
        <div class="botoes">
          <button type="submit" class="pri confirmar-admin-ok">Confirmar</button>
          <button type="button" class="leve confirmar-admin-cancelar">Cancelar</button>
        </div>
      </form>`;
    document.body.appendChild(janela);
    return janela;
  }

  function pedirConfirmacao(){
    if(pedidoEmAndamento) return pedidoEmAndamento;
    pedidoEmAndamento = new Promise(resolver => {
      const janela = document.querySelector("dialog.confirmar-admin") || montarJanela();
      const campo = janela.querySelector(".confirmar-admin-campo");
      const erro = janela.querySelector(".confirmar-admin-erro");
      const ok = janela.querySelector(".confirmar-admin-ok");
      const cancelar = janela.querySelector(".confirmar-admin-cancelar");
      const form = janela.querySelector("form");
      campo.value = "";
      erro.textContent = "";

      function terminar(valor){
        form.removeEventListener("submit", enviar);
        cancelar.removeEventListener("click", desistir);
        janela.removeEventListener("cancel", desistir);
        if(janela.open) janela.close();
        pedidoEmAndamento = null;
        resolver(valor);
      }
      function desistir(e){
        e?.preventDefault?.();
        terminar(false);
      }
      async function enviar(e){
        e.preventDefault();
        ok.disabled = true;
        erro.textContent = "";
        try{
          const res = await fetchOriginal("/api/admin/confirmar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: campo.value.trim() }),
          });
          const dados = await res.json().catch(() => ({}));
          if(!res.ok){
            erro.textContent = dados.error || "Não deu para confirmar agora.";
            campo.select();
            return;
          }
          terminar(true);
        }catch{
          erro.textContent = "Sem conexão. Tente de novo.";
        }finally{
          ok.disabled = false;
        }
      }
      form.addEventListener("submit", enviar);
      cancelar.addEventListener("click", desistir);
      janela.addEventListener("cancel", desistir);
      janela.showModal();
      setTimeout(() => campo.focus(), 30);
    });
    return pedidoEmAndamento;
  }

  function enderecoDe(entrada){
    if(typeof entrada === "string") return entrada;
    if(entrada && typeof entrada.url === "string") return entrada.url;
    return String(entrada || "");
  }

  window.fetch = async function(entrada, opcoes){
    const res = await fetchOriginal(entrada, opcoes);
    const url = enderecoDe(entrada);
    if(res.status !== 403 || !/\/api\/admin\//.test(url) || /\/api\/admin\/confirmar/.test(url)) return res;
    const corpo = await res.clone().json().catch(() => ({}));
    if(corpo.precisaEntrarDeNovo){
      window.location.href = "/conta.html?admin=1";
      return res;
    }
    if(!corpo.precisaConfirmar) return res;
    const confirmou = await pedirConfirmacao();
    if(!confirmou) return res;
    const { signal, ...semSinal } = opcoes || {};
    return fetchOriginal(entrada, semSinal);
  };
})();
