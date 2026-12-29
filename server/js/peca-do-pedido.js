(function(){
  "use strict";

  const escapar = valor => String(valor ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const cenas = new Map();
  const ESTILO_DA_CENA = `<style>
    :host { position: relative; display: block; overflow: hidden; background: #EFC4BA; }
    .cena { position: absolute; inset: auto 0 0; display: block; overflow: hidden; }
    .cena-cartao { aspect-ratio: 2.9 / 2.75; } .cena-palco { aspect-ratio: 4.1 / 3.56; }
    .cena-fundo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .peca3d { position: absolute; left: var(--x); top: var(--y); width: var(--w); aspect-ratio: 150 / 130; }
    .peca3d > img, .peca3d > svg { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
    .peca3d > svg { overflow: visible; }
    :host([solta]) { position: absolute; left: var(--x); top: var(--y); width: var(--w); aspect-ratio: 2.9 / 2.75; overflow: visible; background: none; }
    :host([solta]) .cena { overflow: visible; }
    :host([solta]) .cena-fundo { display: none; }
    @media (max-width: 639px) { :host([solta]) { left: var(--xm, var(--x)); top: var(--ym, var(--y)); width: var(--wm, var(--w)); } }
    img[style*="--borrao"] { background: var(--borrao) center / 100% 100% no-repeat; }
    img[data-pronta] { background: none !important; }
    img[data-falhou] { content: url("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"); }
    .ilustracao-peca, .foto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  </style>`;
  const PRESENTE = '<span class="cena cena-cartao"><span class="peca3d" style="--x:7.6%;--y:9.3%;--w:115.6%"><img src="/img/prateleira/mini-presente.webp?v=3" alt=""></span></span>';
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
      if(!this.shadowRoot) {
        this.attachShadow({ mode: "open" }).innerHTML = ESTILO_DA_CENA;
        window.ArteRede?.vigiar(this.shadowRoot);
      }
      const pronta = cenas.get(this.endereco);
      if(typeof pronta === "string") this.pintar(pronta);
      else aoAparecer.observe(this);
    }
    disconnectedCallback(){ aoAparecer.unobserve(this); }
    pintar(html){
      aoAparecer.unobserve(this);
      const semParede = this.hasAttribute("solta") && !html.includes("cena-fundo");
      const peca = semParede ? PRESENTE : html;
      this.shadowRoot.innerHTML = ESTILO_DA_CENA + (this.hasAttribute("solta") ? peca.replaceAll("/mini-", "/larga-") : peca);
    }
    async carregar(){
      aoAparecer.unobserve(this);
      const { endereco } = this;
      try {
        if(!cenas.has(endereco)){
          cenas.set(endereco, fetch(endereco, { headers: this.dataset.token ? { "X-Avaliar-Token": this.dataset.token } : {} }).then(res => {
            if(!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.text();
          }));
        }
        const html = await cenas.get(endereco);
        cenas.set(endereco, html);
        this.pintar(html);
      } catch(erro) {
        cenas.delete(endereco);
        if(erro instanceof TypeError) addEventListener("online", () => this.carregar(), { once: true });
        if(this.hasAttribute("solta")) this.pintar("");
        else if(this.dataset.foto) this.pintar(`<img class="foto" src="${escapar(this.dataset.foto)}" alt="">`);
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
})();
