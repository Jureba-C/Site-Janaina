(function(){
  "use strict";

  const recarregar = () => location.reload();
  let relogio;

  async function abrirQuandoVoltar(){
    clearTimeout(relogio);
    const resposta = await fetch(location.href, { method: "HEAD", cache: "no-store" }).catch(() => null);
    if(resposta && resposta.status < 500) return recarregar();
    clearTimeout(relogio);
    relogio = setTimeout(abrirQuandoVoltar, 2000);
  }

  document.getElementById("tentar").addEventListener("click", recarregar);
  if(location.pathname === "/sem-internet.html") return;
  addEventListener("online", abrirQuandoVoltar);
  if(!navigator.onLine) return;
  document.getElementById("titulo").textContent = "O site não respondeu";
  document.getElementById("explicacao").textContent = "Seu carrinho continua guardado neste aparelho. Quando o site voltar, a página abre sozinha.";
  abrirQuandoVoltar();
})();
