(function(){
  "use strict";

  const ESPERAS = [2000, 5000, 12000, 30000];
  const tentativas = new Map();
  let faltouArquivo = false;
  let barra = null;
  let haVersaoNova = false;
  let mexeu = false;
  let conferidaEm = 0;

  const ehFolha = el => el instanceof HTMLLinkElement && el.rel === "stylesheet";
  const daqui = url => { try{ return new URL(url, location.href).origin === location.origin; }catch{ return false; } };

  function chegou(el){
    tentativas.delete(el);
    if(!(el instanceof HTMLImageElement)) return;
    delete el.dataset.falhou;
    el.dataset.pronta = "";
  }

  function pedirDeNovo(el){
    if(!el.isConnected) return tentativas.delete(el);
    if(!tentativas.has(el)) return;
    if(ehFolha(el)) el.href = el.getAttribute("href");
    else el.setAttribute("src", el.getAttribute("src"));
  }

  function falhou(el){
    const endereco = el.getAttribute(ehFolha(el) ? "href" : "src") || "";
    if(!endereco || /^(data|blob):/.test(endereco)) return;
    if(el instanceof HTMLImageElement){
      el.dataset.falhou = "";
      delete el.dataset.pronta;
    }
    const vez = tentativas.get(el) || 0;
    tentativas.set(el, vez + 1);
    if(navigator.onLine && vez < ESPERAS.length) setTimeout(pedirDeNovo, ESPERAS[vez], el);
  }

  function aoFalhar({ target: el }){
    if(el instanceof HTMLImageElement || ehFolha(el)) falhou(el);
    else if(el instanceof HTMLScriptElement && daqui(el.src)) incompleta();
  }

  function vigiar(raiz){
    raiz.addEventListener("load", e => { if(e.target instanceof HTMLImageElement || ehFolha(e.target)) chegou(e.target); }, true);
    raiz.addEventListener("error", aoFalhar, true);
    conferir(raiz);
  }

  function conferir(raiz){
    for(const img of raiz.querySelectorAll("img")){
      if(!img.complete || !img.currentSrc) continue;
      if(img.naturalWidth) chegou(img);
      else if(!tentativas.has(img)) falhou(img);
    }
  }

  function mostrarBarra(texto, comBotao){
    if(!document.body) return;
    if(!barra){
      barra = document.createElement("div");
      barra.className = "aviso-rede";
      barra.setAttribute("role", "status");
      document.body.prepend(barra);
    }
    const frase = document.createElement("span");
    frase.textContent = texto;
    barra.replaceChildren(frase);
    if(!comBotao) return;
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = "Recarregar";
    botao.addEventListener("click", () => location.reload());
    barra.append(botao);
  }

  function atualizarBarra(){
    if(!navigator.onLine) mostrarBarra("Você está sem internet no momento.");
    else if(faltouArquivo) mostrarBarra("A página não carregou inteira.", true);
    else if(haVersaoNova) mostrarBarra("O site foi atualizado.", true);
    else if(barra){ barra.remove(); barra = null; }
  }

  function incompleta(){
    faltouArquivo = true;
    atualizarBarra();
  }

  function voltou(){
    atualizarBarra();
    for(const el of [...tentativas.keys()]){
      tentativas.set(el, 0);
      pedirDeNovo(el);
    }
  }

  async function guardarEstaVisita(){
    const registro = await navigator.serviceWorker.register("/sw.js");
    if(navigator.serviceWorker.controller) return;
    await navigator.serviceWorker.ready;
    const arquivos = performance.getEntriesByType("resource").map(r => r.name).filter(daqui);
    registro.active?.postMessage({ guardar: [location.href, ...new Set(arquivos)] });
  }

  async function conferirVersao(){
    const daPagina = [...document.querySelectorAll('link[href^="/js/loja/"], script[src^="/js/loja/"]')].map(el => (el.getAttribute("href") || el.getAttribute("src")).split("/").pop());
    if(!daPagina.length || haVersaoNova || Date.now() - conferidaEm < 60000) return;
    conferidaEm = Date.now();
    const resposta = await fetch("/js/loja/manifesto.json", { cache: "no-store" });
    if(!resposta.ok) return;
    const noAr = await resposta.text();
    if(daPagina.every(nome => noAr.includes(nome))) return;
    haVersaoNova = true;
    const marca = daPagina.join();
    if(!mexeu && sessionStorage.getItem("arte_versao_trocada") !== marca){
      sessionStorage.setItem("arte_versao_trocada", marca);
      location.reload();
      return;
    }
    atualizarBarra();
  }

  function levarNome(){
    const campo = document.querySelector(".campo-nome input");
    if(campo?.value) try{ localStorage.setItem("arte_nome_v1", campo.value); }catch{}
  }

  function levarCor(evento){
    const link = evento.target.closest?.(".banner-nome .banner-botao");
    const cor = link?.parentElement.querySelector('[name="cor-do-banner"]:checked');
    if(cor) link.search = `?cor=${encodeURIComponent(cor.value)}`;
  }

  vigiar(document);
  addEventListener("pagehide", levarNome);
  addEventListener("click", levarCor, { capture: true });
  addEventListener("online", voltou);
  addEventListener("offline", atualizarBarra);
  for(const gesto of ["pointerdown", "keydown", "input"]) addEventListener(gesto, () => { mexeu = true; }, { capture: true, once: true });
  document.addEventListener("visibilitychange", () => { if(!document.hidden) conferirVersao().catch(() => {}); });
  const comecar = () => { conferir(document); atualizarBarra(); };
  if(document.readyState === "loading") addEventListener("DOMContentLoaded", comecar); else comecar();
  const depois = () => setTimeout(() => {
    conferir(document);
    for(const folha of document.querySelectorAll('link[rel="stylesheet"]')) if(!folha.sheet && !tentativas.has(folha)) falhou(folha);
    conferirVersao().catch(() => {});
    if("serviceWorker" in navigator) guardarEstaVisita().catch(() => {});
  }, 1500);
  if(document.readyState === "complete") depois(); else addEventListener("load", depois);

  window.ArteRede = { vigiar, incompleta };
})();
