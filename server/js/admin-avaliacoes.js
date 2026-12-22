(function(){
  "use strict";

  const { janela, avisar, escapar: esc, pedir, ic } = window.ArteJanela;
  const POR_VEZ = 20;
  const GRUPOS = [["pendente", "Esperando você"], ["publicada", "Na loja"], ["oculta", "Fora da loja"]];
  const tela = document.getElementById("avaliacoesTela");

  let aj = null;
  let avaliacoes = [];
  let falhou = false;
  let ocupado = false;
  const ate = { pendente: POR_VEZ, publicada: POR_VEZ, oculta: POR_VEZ };

  const caminho = a => `/api/admin/avaliacoes/${a.id}`;
  const dia = ms => new Date(ms).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

  function cartao(a){
    const quem = [a.firstName, a.city].filter(Boolean).join(", ") || "Cliente";
    const naLoja = a.status === "publicada";
    const botao = (acao, texto, classe = "leve") => `<button type="button" class="${classe}" data-a="${acao}">${texto}</button>`;
    const acoes = [
      naLoja ? botao("ocultar", "Tirar da loja") : botao("publicar", "Publicar", "pri curto"),
      !naLoja && a.photoUrl ? botao("semfoto", "Publicar sem a foto") : "",
      a.status === "pendente" ? botao("ocultar", "Não publicar") : "",
      a.status === "oculta" ? botao("apagar", "Apagar") : "",
      botao("pedido", "Ver o pedido"),
    ];
    return `<li class="fala" data-id="${a.id}"><span class="parede mini">${window.ArteAdminProdutos.imagem(a.productId)}</span><div>
      <p class="estrelas" role="img" aria-label="${a.rating} de 5 estrelas">${ic("bi-star-fill").repeat(a.rating)}${ic("bi-star").repeat(5 - a.rating)}</p>
      ${a.comment ? `<blockquote>${esc(a.comment)}</blockquote>` : `<p class="ajuda">Deu a nota e não escreveu nada.</p>`}
      <small>${esc(quem)}. ${esc(a.productName)}, ${dia(a.createdAt)}</small>
      ${a.photoUrl ? `<img class="foto-da-cliente" src="${esc(a.photoUrl)}" alt="Foto que a cliente mandou" loading="lazy"><small>A cliente autorizou usar a foto em ${dia(a.photoConsentAt)}.</small>` : ""}
      <div class="junto esq">${acoes.join("")}</div></div></li>`;
  }

  function grupo([situacao, titulo]){
    const itens = avaliacoes.filter(a => a.status === situacao);
    if(!itens.length) return "";
    const sobra = itens.length - ate[situacao];
    return `<h2 class="mini-titulo">${titulo}</h2><ul>${itens.slice(0, ate[situacao]).map(cartao).join("")}</ul>${sobra > 0 ? `<button type="button" class="leve" data-a="vermais" data-grupo="${situacao}">Ver mais ${Math.min(POR_VEZ, sobra)}</button>` : ""}`;
  }

  const esperando = () => avaliacoes.filter(a => a.status === "pendente").length;

  function desenhar(){
    const vazio = falhou ? `<p class="nada">Não deu para carregar as avaliações.</p><button type="button" class="leve" data-a="denovo">Tentar de novo</button>` : `<p class="nada">Nenhuma avaliação ainda. Elas chegam depois da entrega.</p>`;
    tela.innerHTML = `<div class="estreito"><h1>Avaliações</h1><p class="estado">Nada aparece na loja antes de você publicar. A cliente aparece só com o primeiro nome e a cidade.</p>${GRUPOS.map(grupo).join("") || vazio}</div>`;
    const n = esperando();
    for(const contador of document.querySelectorAll("[data-contador-avaliacoes]")){
      contador.textContent = String(n);
      contador.classList.toggle("d-none", !n);
    }
    aj.resumirMais();
  }

  async function carregar(){
    try {
      ({ avaliacoes } = await pedir("GET", "/api/admin/avaliacoes"));
      falhou = false;
    } catch {
      falhou = !avaliacoes.length;
    }
    desenhar();
  }

  async function mudar(metodo, endereco, aviso, corpo){
    if(ocupado) return;
    ocupado = true;
    tela.setAttribute("aria-busy", "true");
    try {
      await pedir(metodo, endereco, corpo);
      await carregar();
      avisar(aviso);
    } catch(err) {
      janela({ titulo: err.titulo, texto: err.message });
    } finally {
      ocupado = false;
      tela.removeAttribute("aria-busy");
    }
  }

  const ACOES = {
    publicar: a => mudar("POST", `${caminho(a)}/publicar`, "Está na loja."),
    ocultar: a => mudar("POST", `${caminho(a)}/ocultar`, a.status === "publicada" ? "Saiu da loja." : "Guardada em \"Fora da loja\"."),
    async semfoto(a){
      if(await janela({ titulo: "Publicar sem a foto?", texto: "O texto vai para a loja e a foto da cliente é apagada. Não dá para desfazer.", sim: "Publicar sem a foto", nao: "Deixar como está" })) mudar("POST", `${caminho(a)}/publicar`, "Está na loja, sem a foto.", { semFoto: true });
    },
    async apagar(a){
      if(await janela({ titulo: "Apagar esta avaliação?", texto: "O texto e a foto somem de vez. Ela já não aparece na loja.", sim: "Apagar", nao: "Deixar como está" })) mudar("DELETE", caminho(a), "Avaliação apagada.");
    },
    pedido: a => aj.verPedidoCompleto(a.reference),
    vermais(a, botao){ ate[botao.dataset.grupo] += POR_VEZ; desenhar(); },
    denovo: carregar,
  };

  tela.addEventListener("click", e => {
    const botao = e.target.closest("[data-a]");
    if(!botao || ocupado) return;
    const id = Number(botao.closest("[data-id]")?.dataset.id);
    ACOES[botao.dataset.a](avaliacoes.find(a => a.id === id), botao);
  });

  window.ArteAdminAvaliacoes = { esperando, render(ajudantes){ aj = ajudantes; return carregar(); } };
})();
