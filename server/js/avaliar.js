(function(){
  "use strict";

  const LADO_MAXIMO_FOTO = 1600;
  const REACOES = ["", "não gostei", "faltou algo", "é boa", "gostei muito", "amei!"];
  const SUGESTOES = ["Acabamento perfeito", "Chegou rápido", "Bem embalado", "A arte ficou linda"];
  const MAX_COMENTARIO = 1000;
  const { escapar, pecaSolta } = window.ArteCliente;

  const params = new URLSearchParams(location.search);
  const referencia = params.get("pedido") || "";
  const token = new URLSearchParams(location.hash.slice(1)).get("t") || "";

  const el = {
    peca: document.getElementById("avaliarPeca"),
    reacao: document.getElementById("avaliarReacao"),
    invalidoTitulo: document.getElementById("avaliarInvalidoTitulo"),
    invalidoTexto: document.getElementById("avaliarInvalidoTexto"),
    anterior: document.getElementById("avaliarAnteriorBtn"),
    proxima: document.getElementById("avaliarProximaBtn"),
    progresso: document.getElementById("avaliarProgresso"),
    carregando: document.getElementById("avaliarCarregando"),
    invalido: document.getElementById("avaliarInvalido"),
    confirmar: document.getElementById("avaliarConfirmar"),
    recebiBtn: document.getElementById("avaliarRecebiBtn"),
    recebiErro: document.getElementById("avaliarRecebiErro"),
    form: document.getElementById("avaliarForm"),
    produtos: document.getElementById("avaliarProdutos"),
    erro: document.getElementById("avaliarErro"),
    enviarBtn: document.getElementById("avaliarEnviarBtn"),
    obrigado: document.getElementById("avaliarObrigado"),
    obrigadoTexto: document.getElementById("avaliarObrigadoTexto"),
  };

  const estado = new Map();

  let pecas = [];
  let atual = 0;

  function mostrar(qual){
    for(const chave of ["carregando", "invalido", "confirmar", "form", "obrigado"]) el[chave].classList.toggle("d-none", chave !== qual);
    if(qual !== "form") el.reacao.textContent = qual === "obrigado" ? "obrigada!" : "";
  }

  function avisar(titulo, texto){
    el.invalidoTitulo.textContent = titulo;
    el.invalidoTexto.textContent = texto;
    mostrar("invalido");
  }

  function mostrarPeca(produto){
    el.peca.innerHTML = pecaSolta(`/api/avaliar/${encodeURIComponent(referencia)}/itens/${produto.item}/cena.html`, { token, em: [0.3, 1.8], noCelular: [0.46, 0.86] });
  }

  function reagir(nota, comAnimacao){
    el.reacao.textContent = REACOES[nota] || "";
    if(comAnimacao && !matchMedia("(prefers-reduced-motion: reduce)").matches){
      el.reacao.animate([{ scale: 0.7, opacity: 0 }, { scale: 1.06, opacity: 1 }, { scale: 1 }], { duration: 420, easing: "ease-out" });
    }
  }

  function irPara(indice){
    atual = indice;
    const { id } = pecas[atual];
    [...el.produtos.children].forEach((secao, i) => { secao.hidden = i !== atual; });
    mostrarPeca(pecas[atual]);
    reagir(estado.get(id).nota);
    el.progresso.textContent = pecas.length > 1 ? `Peça ${atual + 1} de ${pecas.length}` : "";
    el.progresso.hidden = pecas.length < 2;
    el.anterior.hidden = atual === 0;
    el.proxima.hidden = atual === pecas.length - 1;
    el.enviarBtn.hidden = atual !== pecas.length - 1;
    esconderErro();
  }

  function cabecalhos(){
    return { "X-Avaliar-Token": token };
  }

  async function lerJson(res){
    try{ return await res.json(); }catch{ return {}; }
  }

  async function carregar(){
    if(!referencia || !token) return mostrar("invalido");
    mostrar("carregando");
    try{
      const res = await fetch(`/api/avaliar/${encodeURIComponent(referencia)}`, { headers: cabecalhos() });
      if(res.status === 404) return mostrar("invalido");
      if(!res.ok) throw new Error();
      render(await res.json());
    }catch{
      avisar("Não conseguimos abrir agora", "Pode ser a sua internet. Tente de novo em alguns minutos.");
    }
  }

  function render(pedido){
    mostrarPeca(pedido.produtos[0]);
    if(pedido.fulfillmentStatus === "postado") return mostrar("confirmar");
    if(pedido.fulfillmentStatus !== "entregue") return avisar("Seu pedido ainda não chegou", "Assim que ele chegar, você avalia por aqui.");

    const jaFeitas = new Map(pedido.avaliacoes.map(a => [a.productId, a]));
    pecas = pedido.produtos.filter(p => {
      const feita = jaFeitas.get(p.id);
      return !feita || feita.status === "pendente";
    });
    if(pecas.length === 0){
      el.obrigadoTexto.textContent = "Você já avaliou este pedido.";
      return mostrar("obrigado");
    }

    estado.clear();
    el.produtos.innerHTML = pecas.map(p => {
      const feita = jaFeitas.get(p.id);
      estado.set(p.id, { nota: feita?.rating || 0, foto: null, fotoEnviada: Boolean(feita?.temFoto), removerFoto: false });
      return secaoDaPeca(p, feita);
    }).join("");
    for(const { id } of pecas){
      pintarEstrelas(id);
      marcarSugestoes(id);
      if(estado.get(id).fotoEnviada) carregarFotoEnviada(id);
      mostrarFoto(id);
    }
    mostrar("form");
    irPara(0);
  }

  function secaoDaPeca(p, feita){
    const { id } = p;
    const nome = escapar(p.name);
    return `
      <section class="situacao" data-produto="${id}" hidden>
        <h1>O que você achou?</h1>
        <p class="quando">${nome}${feita ? ". Você já avaliou e ainda pode mudar." : ""}</p>
        <div class="estrelas" role="radiogroup" aria-label="Sua nota para ${nome}">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" data-nota="${n}" aria-checked="false" aria-label="${n} ${n === 1 ? "estrela" : "estrelas"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/></svg></button>`).join("")}</div>
        <p class="socorro" hidden>Sentimos muito. <a class="link" href="https://api.whatsapp.com/send?phone=5561996927401&amp;text=Ol%C3%A1%21%20Recebi%20meu%20pedido%20e%20preciso%20de%20ajuda." target="_blank" rel="noopener noreferrer">Fale com a loja</a> que a gente resolve.</p>
        <div class="fichas" role="group" aria-label="Sugestões para o comentário">${SUGESTOES.map(t => `<button type="button" data-texto="${t}">${t}</button>`).join("")}</div>
        <textarea id="comentario-${id}" rows="2" maxlength="${MAX_COMENTARIO}" aria-label="Comentário sobre ${nome}" placeholder="Quer contar mais? (opcional)">${escapar(feita?.comment || "")}</textarea>
        <div class="foto-escolhida" id="previa-${id}" hidden>
          <div><img alt="Sua foto" id="previa-img-${id}"><button type="button" class="link-botao" data-remover>Tirar a foto</button></div>
          <div class="consent-check" id="consent-wrap-${id}"><input class="form-check-input" type="checkbox" id="consent-${id}"><label for="consent-${id}">Pode publicar esta foto no site. Se aparece uma criança, sou responsável por ela.</label></div>
        </div>
        <div><input type="file" accept="image/jpeg,image/png,image/webp" id="foto-${id}" class="visually-hidden"><label for="foto-${id}" class="botao claro foto-botao">Pôr uma foto</label></div>
      </section>`;
  }

  async function carregarFotoEnviada(id){
    try{
      const res = await fetch(`/api/avaliar/${encodeURIComponent(referencia)}/foto/${id}`, { headers: cabecalhos() });
      if(!res.ok) return;
      const leitor = new FileReader();
      leitor.onload = () => { if(!estado.get(id).foto) document.getElementById(`previa-img-${id}`).src = leitor.result; };
      leitor.readAsDataURL(await res.blob());
    }catch{}
  }

  const secaoDe = id => el.produtos.querySelector(`[data-produto="${id}"]`);

  function mostrarFoto(id){
    const item = estado.get(id);
    const comFoto = Boolean(item.foto) || (item.fotoEnviada && !item.removerFoto);
    document.getElementById(`previa-${id}`).hidden = !comFoto;
    document.getElementById(`consent-wrap-${id}`).hidden = !item.foto;
    secaoDe(id).classList.toggle("com-foto", comFoto);
    secaoDe(id).querySelector(".foto-botao").textContent = comFoto ? "Trocar a foto" : "Pôr uma foto";
  }

  function marcarSugestoes(id){
    const texto = document.getElementById(`comentario-${id}`).value.toLowerCase();
    secaoDe(id).querySelectorAll("[data-texto]").forEach(ficha => {
      const marcada = texto.includes(ficha.dataset.texto.toLowerCase());
      ficha.classList.toggle("marcada", marcada);
      ficha.setAttribute("aria-pressed", String(marcada));
    });
  }

  function pintarEstrelas(id){
    const { nota } = estado.get(id);
    secaoDe(id).querySelectorAll("[data-nota]").forEach(botao => {
      const n = Number(botao.dataset.nota);
      botao.classList.toggle("cheia", n <= nota);
      botao.setAttribute("aria-checked", String(n === nota));
    });
    secaoDe(id).querySelector(".socorro").hidden = !nota || nota > 2;
  }

  async function reduzirFoto(arquivo){
    let bitmap;
    try{
      bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
    }catch{
      bitmap = await new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = leitor.result;
        };
        leitor.onerror = reject;
        leitor.readAsDataURL(arquivo);
      });
    }
    const escala = Math.min(1, LADO_MAXIMO_FOTO / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return { blob, previa: canvas.toDataURL("image/jpeg", 0.6) };
  }

  el.produtos.addEventListener("click", (e) => {
    const alvo = e.target.closest("button");
    if(!alvo) return;
    const { id } = pecas[atual];
    if(alvo.dataset.nota){
      estado.get(id).nota = Number(alvo.dataset.nota);
      pintarEstrelas(id);
      reagir(estado.get(id).nota, true);
      esconderErro();
    }else if(alvo.dataset.texto){
      const campo = document.getElementById(`comentario-${id}`);
      const { texto } = alvo.dataset;
      const base = campo.value.trim();
      if(base.toLowerCase().includes(texto.toLowerCase())) campo.value = base.replace(`${texto}.`, "").replace(/ {2,}/g, " ").trim();
      else{
        const junto = base ? `${base}${/[.!?]$/.test(base) ? "" : "."} ${texto}.` : `${texto}.`;
        if(junto.length <= MAX_COMENTARIO) campo.value = junto;
      }
      marcarSugestoes(id);
    }else if("remover" in alvo.dataset){
      const item = estado.get(id);
      item.foto = null;
      item.removerFoto = item.fotoEnviada;
      document.getElementById(`foto-${id}`).value = "";
      document.getElementById(`consent-${id}`).checked = false;
      mostrarFoto(id);
    }
  });

  el.produtos.addEventListener("input", (e) => {
    if(e.target.matches("textarea")) marcarSugestoes(pecas[atual].id);
  });

  el.produtos.addEventListener("change", async (e) => {
    if(e.target.type !== "file" || !e.target.files[0]) return;
    const { id } = pecas[atual];
    esconderErro();
    try{
      const { blob, previa } = await reduzirFoto(e.target.files[0]);
      if(!blob) throw new Error();
      estado.get(id).foto = blob;
      document.getElementById(`previa-img-${id}`).src = previa;
      mostrarFoto(id);
    }catch{
      e.target.value = "";
      mostrarErro("Não conseguimos abrir essa foto. Tente outra imagem (JPG ou PNG).");
    }
  });

  el.proxima.addEventListener("click", () => { irPara(atual + 1); secaoDe(pecas[atual].id).querySelector("[data-nota]").focus(); });
  el.anterior.addEventListener("click", () => irPara(atual - 1));

  function mostrarErro(msg){
    el.erro.textContent = msg;
    el.erro.classList.remove("d-none");
  }
  function esconderErro(){ el.erro.classList.add("d-none"); }

  el.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    esconderErro();

    const avaliacoes = [];
    const dados = new FormData();
    for(const [id, item] of estado){
      if(!item.nota) continue;
      const autorizaFoto = document.getElementById(`consent-${id}`)?.checked === true;
      if(item.foto && !autorizaFoto){
        irPara(pecas.findIndex(p => p.id === id));
        mostrarErro("Para mandar a foto, marque a autorização ao lado dela ou toque em Tirar a foto.");
        document.getElementById(`consent-${id}`)?.focus();
        return;
      }
      avaliacoes.push({
        productId: id,
        rating: item.nota,
        comment: document.getElementById(`comentario-${id}`)?.value || "",
        autorizaFoto,
        removerFoto: Boolean(item.removerFoto && !item.foto),
      });
      if(item.foto) dados.append(`foto-${id}`, item.foto, `foto-${id}.jpg`);
    }
    if(avaliacoes.length === 0){
      mostrarErro(pecas.length > 1 ? "Dê estrelas para pelo menos uma peça." : "Toque nas estrelas para dar a sua nota.");
      return;
    }
    dados.append("avaliacoes", JSON.stringify(avaliacoes));

    const rotulo = el.enviarBtn.innerHTML;
    el.enviarBtn.disabled = true;
    el.enviarBtn.textContent = "Enviando...";
    try{
      const res = await fetch(`/api/avaliar/${encodeURIComponent(referencia)}`, {
        method: "POST", headers: cabecalhos(), body: dados,
      });
      const corpo = await lerJson(res);
      if(!res.ok) throw new Error(corpo.error || "Não foi possível enviar agora. Tente de novo.");
      el.obrigadoTexto.textContent = "Sua avaliação chegou. Depois que a loja ler, ela aparece no site.";
      mostrar("obrigado");
      window.scrollTo({ top: 0, behavior: "auto" });
    }catch(err){
      mostrarErro(err.message || "Não foi possível enviar agora. Tente de novo.");
    }finally{
      el.enviarBtn.disabled = false;
      el.enviarBtn.innerHTML = rotulo;
    }
  });

  el.recebiBtn.addEventListener("click", async () => {
    el.recebiBtn.disabled = true;
    el.recebiErro.classList.add("d-none");
    try{
      const res = await fetch(`/api/avaliar/${encodeURIComponent(referencia)}/recebi`, {
        method: "POST", headers: cabecalhos(),
      });
      const corpo = await lerJson(res);
      if(!res.ok) throw new Error(corpo.error || "Não foi possível confirmar agora.");
      await carregar();
    }catch(err){
      el.recebiErro.textContent = err.message || "Não foi possível confirmar agora. Tente de novo.";
      el.recebiErro.classList.remove("d-none");
    }finally{
      el.recebiBtn.disabled = false;
    }
  });

  carregar();
})();
