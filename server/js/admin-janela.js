(function(){
  "use strict";

  const DESFAZER_MS = 9000;
  const AVISO_MS = 4000;

  function escapar(valor){
    return String(valor ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  function criar(etiqueta, classe){
    const no = document.createElement(etiqueta);
    no.className = `novo ${classe}`;
    document.body.appendChild(no);
    return no;
  }

  function janela({ titulo, texto = "", html = "", sim = "Entendi", nao = "", campo = null, esperando = "Só um instante", fazer = null }){
    esconderAviso();
    return new Promise(resolver => {
      const caixa = criar("dialog", "janela");
      caixa.setAttribute("aria-labelledby", "janelaTitulo");
      caixa.innerHTML = `
        <form method="dialog">
          <h2 id="janelaTitulo">${escapar(titulo)}</h2>
          ${texto ? `<p>${escapar(texto)}</p>` : ""}
          ${campo ? `<input name="valor" type="${campo.tipo || "text"}" aria-label="${escapar(campo.rotulo)}" placeholder="${escapar(campo.rotulo)}" value="${escapar(campo.valor || "")}" maxlength="60" autocomplete="off" required>` : ""}${html}
          <p class="janela-erro" role="alert"></p>
          <div class="botoes">
            <button type="submit" class="pri">${escapar(sim)}</button>
            ${nao ? `<button type="button" class="leve" data-nao>${escapar(nao)}</button>` : ""}
          </div>
        </form>`;
      const botao = caixa.querySelector(".pri");
      const recusar = caixa.querySelector("[data-nao]");
      let ocupada = false;
      let resposta = null;
      caixa.addEventListener("cancel", e => { if(ocupada) e.preventDefault(); });
      caixa.addEventListener("close", () => { caixa.remove(); resolver(resposta); });
      recusar?.addEventListener("click", () => caixa.close());
      caixa.querySelector("form").addEventListener("submit", async e => {
        e.preventDefault();
        if(ocupada) return;
        const valor = campo ? caixa.querySelector("[name=valor]").value.trim() : true;
        if(!valor) return;
        if(fazer){
          ocupada = true;
          botao.disabled = true;
          if(recusar) recusar.disabled = true;
          botao.textContent = esperando;
          try {
            await fazer(valor);
          } catch(err) {
            caixa.querySelector(".janela-erro").textContent = err.message || "Não deu certo. Tente de novo.";
            botao.textContent = sim;
            botao.disabled = false;
            if(recusar) recusar.disabled = false;
            ocupada = false;
            return;
          }
        }
        resposta = valor;
        caixa.close();
      });
      caixa.showModal();
    });
  }

  async function pedir(metodo, url, corpo = {}, espera = 20000){
    let res;
    try {
      res = await fetch(url, {
        method: metodo,
        headers: corpo instanceof FormData ? {} : { "Content-Type": "application/json" },
        body: metodo === "GET" ? undefined : corpo instanceof FormData ? corpo : JSON.stringify(corpo),
        signal: AbortSignal.timeout(espera),
      });
    } catch(err) {
      const demorou = err.name === "TimeoutError";
      throw Object.assign(new Error(demorou ? "Atualize a página e confira antes de tocar de novo." : "Nada se perdeu. Confira a conexão e toque de novo."), {
        titulo: demorou ? "A resposta demorou demais" : navigator.onLine ? "A loja não respondeu" : "Você está sem internet",
      });
    }
    const dados = await res.json().catch(() => ({}));
    if(res.ok) return dados;
    if(res.status === 401) throw Object.assign(new Error("Nada se perdeu. Entre de novo no painel para continuar."), { titulo: "Seu acesso terminou", status: 401 });
    if(dados.precisaConfirmar) throw Object.assign(new Error("Para fazer isso, a loja precisa do código do app autenticador."), { titulo: "Nada foi mudado", status: res.status });
    throw Object.assign(new Error(dados.error || "Nada se perdeu. Espere um pouco e toque de novo."), dados, { titulo: dados.titulo || "Não deu para fazer agora", status: res.status });
  }

  const ic = nome => `<i class="bi ${nome}" aria-hidden="true"></i>`;
  const opcoesDe = (lista, atual) => lista.map(([valor, rotulo]) => `<option value="${escapar(valor)}"${valor === atual ? " selected" : ""}>${escapar(rotulo)}</option>`).join("");
  const dica = texto => texto ? `<small>${texto}</small>` : "";
  const campos = {
    texto: (rotulo, atributos, valor, ajuda) => `<label class="campo"><span>${rotulo}</span><input type="text" ${atributos} value="${escapar(valor)}" autocomplete="off">${dica(ajuda)}</label>`,
    numero: (rotulo, atributos, valor, ajuda) => `<label class="campo"><span>${rotulo}</span><input type="number" inputmode="decimal" ${atributos} value="${escapar(valor)}">${dica(ajuda)}</label>`,
    area: (rotulo, atributos, valor, ajuda) => `<label class="campo"><span>${rotulo}</span><textarea rows="4" ${atributos}>${escapar(valor)}</textarea>${dica(ajuda)}</label>`,
    escolha: (rotulo, atributos, lista, atual, ajuda) => `<label class="campo"><span>${rotulo}</span><select ${atributos}>${opcoesDe(lista, atual)}</select>${dica(ajuda)}</label>`,
    cor: (rotulo, atributos, valor) => `<label class="campo"><span>${rotulo}</span><input type="color" ${atributos} value="${escapar(valor)}"></label>`,
    liga: (rotulo, atributos, ligado, ajuda) => `<label class="liga"><span>${rotulo}${dica(ajuda)}</span><input type="checkbox" role="switch" ${atributos}${ligado ? " checked" : ""}></label>`,
    marca: (rotulo, atributos, marcado) => `<label class="caixinha"><input type="checkbox" ${atributos}${marcado ? " checked" : ""}><span>${rotulo}</span></label>`,
    dois: (...itens) => `<div class="dois">${itens.join("")}</div>`,
    secao: (nome, titulo, resumo, corpo) => `<details class="sec" data-guarda="${nome}"><summary><span><strong>${titulo}</strong><small>${resumo}</small></span>${ic("bi-chevron-down")}</summary><div>${corpo}</div></details>`,
  };

  let faixa = null;
  let relogio = null;

  function esconderAviso(){
    clearTimeout(relogio);
    if(faixa) faixa.hidden = true;
  }

  function avisar(texto, desfazer = null, fica = false){
    faixa ||= Object.assign(criar("div", "aviso"), { role: "status" });
    esconderAviso();
    faixa.innerHTML = `<span>${escapar(texto)}</span>${desfazer ? '<button type="button">Desfazer</button>' : ""}`;
    faixa.querySelector("button")?.addEventListener("click", () => { esconderAviso(); desfazer(); });
    faixa.hidden = false;
    if(!fica) relogio = setTimeout(esconderAviso, desfazer ? DESFAZER_MS : AVISO_MS);
  }

  const cenas = new Map();
  const ESTILO_DA_CENA = `<style>
    :host { position: relative; display: block; overflow: hidden; background: #EFC4BA; }
    .cena { position: absolute; inset: auto 0 0; display: block; overflow: hidden; }
    .cena-cartao { aspect-ratio: 2.9 / 2.75; } .cena-palco { aspect-ratio: 4.1 / 3.56; }
    .cena-fundo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .peca3d { position: absolute; left: var(--x); top: var(--y); width: var(--w); aspect-ratio: 150 / 130; }
    .peca3d > img, .peca3d > svg { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
    .peca3d > svg { overflow: visible; }
    .ilustracao-peca, .foto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  </style>`;
  const aoAparecer = new IntersectionObserver(vistas => {
    for(const vista of vistas) if(vista.isIntersecting) vista.target.carregar();
  }, { rootMargin: "300px" });

  class PecaDoPedido extends HTMLElement {
    get endereco(){
      if(this.dataset.endereco) return this.dataset.endereco;
      const { ref, item, lado = "frente", cena = "cartao" } = this.dataset;
      return `/api/admin/pedidos/${encodeURIComponent(ref)}/itens/${item}/cena.html?cena=${cena}&lado=${lado}`;
    }
    connectedCallback(){
      if(!this.shadowRoot) this.attachShadow({ mode: "open" }).innerHTML = ESTILO_DA_CENA;
      const pronta = cenas.get(this.endereco);
      if(typeof pronta === "string") this.pintar(pronta);
      else aoAparecer.observe(this);
    }
    disconnectedCallback(){ aoAparecer.unobserve(this); }
    pintar(html){
      aoAparecer.unobserve(this);
      this.shadowRoot.innerHTML = ESTILO_DA_CENA + html;
    }
    async carregar(){
      aoAparecer.unobserve(this);
      const { endereco } = this;
      try {
        if(!cenas.has(endereco)){
          cenas.set(endereco, fetch(endereco).then(res => {
            if(!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.text();
          }));
        }
        const html = await cenas.get(endereco);
        cenas.set(endereco, html);
        this.pintar(html);
      } catch {
        cenas.delete(endereco);
        if(this.dataset.foto) this.pintar(`<img class="foto" src="${escapar(this.dataset.foto)}" alt="">`);
      }
    }
    async completa(){
      await this.carregar();
      await Promise.all([...this.shadowRoot.querySelectorAll("img")].map(img => {
        img.loading = "eager";
        return img.decode().catch(() => {});
      }));
    }
  }
  customElements.define("peca-do-pedido", PecaDoPedido);

  window.ArteJanela = { janela, pedir, avisar, esconderAviso, escapar, ic, campos };
})();
