"use strict";
const $ = (s, em = document) => em.querySelector(s), $$ = (s, em = document) => [...em.querySelectorAll(s)];
const CORES = { clara: ["Azul claro", "#6EC1E4"], vermelha: ["Vermelho", "#D6242C"], verde: ["Verde", "#1E7A45"], amarela: ["Amarelo", "#F3C61F"] };
const NOMES = { listras: "Listras", mosaico: "Mosaico", coracoes: "Corações", faixa: "Cor inteira", liso: "Sem estampa", alta: "Laranja", azul: "Azul" };
const FORMAS = {
  caneca: { cx: 45, cy: 64.5, raio: 31, queda: 6.45, largura: 41, letra: 14, caixa: [.0913, .6654], cabe: .84 },
  xicara: { cx: 47, cy: 72.3, raio: 31.9, queda: 6.63, largura: 40, letra: 12, caixa: [.0976, .6477], cabe: .92 },
  basica: { cx: 55, cy: 67.2, raio: 14.5, queda: 0, largura: 42, letra: 15, caixa: [.2687, .4651], cabe: .95, vertical: true },
};
const PRODUTOS = [
  { id: "colorida", nome: "Caneca alça e dentro colorida", preco: 45, forma: "caneca", cor: "clara", cores: Object.keys(CORES), capa: "listras", exemplo: "Rafael", estampas: ["listras", "mosaico", "coracoes", "faixa", "liso"] },
  { id: "branca", nome: "Caneca porcelana branca", preco: 40, forma: "caneca", cor: "branca", capa: "mosaico", exemplo: "Bia", estampas: ["mosaico", "listras", "coracoes", "faixa", "liso"] },
  { id: "xicara", nome: "Xícara off white empilhável", preco: 35, forma: "xicara", capa: "faixa", exemplo: "Helena", estampas: ["faixa", "mosaico", "listras", "liso"] },
  { id: "garrafa", nome: "Garrafa de alumínio básica", preco: 55, forma: "basica", capa: "alta", exemplo: "Ana", estampas: ["alta", "azul", "liso"] },
];
const TINTA = { faixa: "#fff", alta: "#fff", azul: "#fff", coracoes: { clara: "#2C6F90", vermelha: "#C4232B", verde: "#1E7A45", amarela: "#8A6100", branca: "#C23A36" } };
const regua = document.createElement("canvas").getContext("2d");
let serie = 0;
const arquivo = (p, e) => [p.forma, e.cor, e.estampa].filter(Boolean).join("-");

function desenhar(p, e, tamanho = "larga") {
  const f = FORMAS[p.forma], nome = e.nome || p.exemplo, id = `arco${serie++}`;
  regua.font = "850 100px Archivo"; if ("fontStretch" in regua) regua.fontStretch = "expanded";
  const letra = Math.min(f.letra, f.largura / (regua.measureText(nome).width * 1.04 / 100));
  const tinta = TINTA[e.estampa]?.[e.cor || p.cor] || (typeof TINTA[e.estampa] === "string" ? TINTA[e.estampa] : "#171717");
  const y = f.cy + letra * .34;
  const texto = f.vertical
    ? `<text transform="translate(${f.cx + letra * .35} ${f.cy}) rotate(-90)" text-anchor="middle" font-size="${letra}" fill="${tinta}"></text>`
    : `<path id="${id}" d="M${f.cx - f.raio} ${y - f.queda}A${f.raio} ${f.queda} 0 0 0 ${f.cx + f.raio} ${y - f.queda}" fill="none"/><text font-size="${letra}" fill="${tinta}" text-anchor="middle"><textPath href="#${id}" startOffset="50%"></textPath></text>`;
  const peca = document.createElement("span");
  peca.className = "peca";
  peca.innerHTML = `<img src="img/${tamanho}-${arquivo(p, e)}.webp" alt="" width="789" height="684"><svg viewBox="0 0 150 130" aria-hidden="true">${texto}</svg>`;
  $(f.vertical ? "text" : "textPath", peca).textContent = nome;
  return peca;
}
function encaixar(peca, forma, base = .84, escala = 1) {
  const f = FORMAS[forma], w = f.cabe * escala * 1.36;
  Object.assign(peca.style, { width: `${w * 100}%`, left: `${(.5 - w * (f.caixa[0] + f.caixa[1]) / 2) * 100}%`, bottom: `${(1 - base) * 100}%`, marginBottom: `${w * -23.3}%` });
  return peca;
}
const escolha = p => ({ cor: p.cor, estampa: p.capa, nome: "" });
const real = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const grade = $(".grade");
let nomeDela = "";
for (const p of PRODUTOS) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "cartao"; b.dataset.id = p.id;
  b.innerHTML = `<div class="estudio"></div><strong></strong><span class="preco">${real(p.preco * .9)} <small>no Pix</small></span>`;
  $("strong", b).textContent = p.nome;
  b.onclick = () => abrir(p, b);
  grade.append(b);
}
function pintarVitrine() {
  for (const p of PRODUTOS) $(`[data-id="${p.id}"] .estudio`).replaceChildren(encaixar(desenhar(p, { ...escolha(p), nome: nomeDela }, "mini"), p.forma));
}
$("#nome-vitrine").oninput = e => { nomeDela = e.target.value.trim(); pintarVitrine(); pintarPassos(); };

const secao = $("#produto");
let aberto = null, estado = null, cartaoAberto = null;
function transitar(antes, muda) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return muda();
  antes?.style.setProperty("view-transition-name", "peca");
  document.startViewTransition(() => { antes?.style.removeProperty("view-transition-name"); muda(); });
}
function abrir(p, cartao) {
  aberto = p; estado = { ...escolha(p), nome: nomeDela }; cartaoAberto = cartao;
  secao.hidden = false; $(".produto-foto").style.viewTransitionName = "none";
  pintarProduto(); secao.hidden = true;
  transitar($(".estudio", cartao), () => {
    $(".produto-foto").style.viewTransitionName = "";
    $("#vitrine").hidden = true; secao.hidden = false;
    window.scrollTo({ top: secao.offsetTop - 72, behavior: "instant" });
    window.ScrollTrigger?.refresh();
  });
  secao.focus({ preventScroll: true });
}
$(".voltar").onclick = () => {
  const alvo = $(".estudio", cartaoAberto);
  transitar(null, () => {
    secao.hidden = true; $("#vitrine").hidden = false; alvo.style.setProperty("view-transition-name", "peca");
    window.scrollTo({ top: $("#vitrine").offsetTop - 72, behavior: "instant" });
    window.ScrollTrigger?.refresh();
    setTimeout(() => alvo.style.removeProperty("view-transition-name"), 600);
  });
  cartaoAberto.focus({ preventScroll: true });
};
function pintarProduto() {
  const p = aberto;
  $(".produto-foto").replaceChildren(encaixar(desenhar(p, estado), p.forma, .85));
  $(".produto-nome").textContent = p.nome;
  $(".produto-preco").innerHTML = `${real(p.preco * .9)} <small>no Pix</small>`;
  $(".produto-cores").hidden = !p.cores; $(".produto-cores").style.display = p.cores ? "" : "none";
  if (p.cores) {
    $(".produto-cores b").textContent = CORES[estado.cor][0];
    $(".cores").replaceChildren(...p.cores.map(c => { const b = document.createElement("button"); b.type = "button"; b.style.background = CORES[c][1]; b.ariaLabel = CORES[c][0]; b.ariaPressed = String(c === estado.cor); b.onclick = () => { estado.cor = c; pintarProduto(); }; return b; }));
  }
  const campo = $("#nome-produto"); campo.placeholder = `Ex.: ${p.exemplo}`; if (campo.value !== estado.nome && document.activeElement !== campo) campo.value = estado.nome;
  $(".ajuda").classList.remove("falta");
  $(".ajuda").textContent = estado.nome ? "" : `${p.exemplo} é só um exemplo. Escreva o seu.`;
  $(".estampa-nome").textContent = NOMES[estado.estampa];
  $(".estampas").replaceChildren(...p.estampas.map(e => { const b = document.createElement("button"); b.type = "button"; b.ariaPressed = String(e === estado.estampa); const cena = document.createElement("div"); cena.className = "estudio"; cena.append(encaixar(desenhar(p, { ...estado, estampa: e }, "mini"), p.forma)); b.append(cena, NOMES[e]); b.onclick = () => { estado.estampa = e; pintarProduto(); }; return b; }));
}
$("#nome-produto").oninput = e => { estado.nome = e.target.value.trim(); pintarProduto(); };
$(".comprar").onclick = () => {
  const a = $(".ajuda"); a.classList.toggle("falta", !estado.nome);
  a.textContent = estado.nome ? "Neste exemplo a compra para aqui." : "Escreva o nome antes de adicionar.";
  if (!estado.nome) $("#nome-produto").focus();
};

const solta = (nome, x, base, largura) => { const i = new Image(789, 684); i.src = `img/larga-${nome}.webp`; i.className = "peca"; i.alt = ""; Object.assign(i.style, { left: `${x}%`, bottom: `${base}%`, width: `${largura}%`, marginLeft: `${largura * -.378}%`, marginBottom: `${largura * -.233}%` }); return i; };
const estreito = matchMedia("(max-width: 699px)").matches;
$(".banner-pecas").append(...(estreito ? [["marca-1", 38, 13, 62], ["marca-2", 76, 6, 74]] : [["marca-5", 9, 16, 62], ["marca-1", 31, 9, 56], ["marca-2", 57, 5, 61], ["marca-4", 83, 9, 56]]).map(a => solta(...a)));
const FILEIRA = estreito
  ? [[17, 30, 50], [50, 34, 50], [83, 30, 50], [31, 7, 62], [70, 7, 62]]
  : [[7, 16, 23], [21.5, 13, 24], [36, 10, 25.5], [50.5, 8, 27], [65, 10, 25.5], [79.5, 13, 24], [94, 16, 23]];
$(".fileira").append(...FILEIRA.map(a => solta("marca-3", ...a)));
$$(".fileira .peca").forEach((p, i) => { p.style.zIndex = estreito ? i : 10 - Math.abs(3 - i); });

fetch("/server/img/logo.svg").then(r => r.text()).then(svg => { const s = svg.slice(svg.indexOf("<svg")).replace(/#[0-9a-f]{6}\b/gi, "currentColor"); $$(".logo").forEach(l => { l.innerHTML = s; $("svg", l).setAttribute("aria-hidden", "true"); }); });

const mosaico = $(".mosaico");
function ladrilhar() {
  const { width: w, height: h } = mosaico.getBoundingClientRect(), lado = Math.max(66, Math.min(118, w / 6)), n = Math.ceil(w / lado), linhas = Math.ceil(h / (w / n)), cores = ["#171717", "#C75B24", "#E9A53A", "#171717"];
  let s = 11; const sorte = k => (s = (s * 16807) % 2147483647) % k;
  mosaico.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  mosaico.innerHTML = Array.from({ length: n * linhas }, () => {
    const giro = sorte(4) * 90, tipo = sorte(5), c = cores[sorte(4)];
    const f = tipo < 3 ? `<path d="M0 0H100A100 100 0 0 1 0 100Z" fill="${c}"/>` : tipo === 3 ? `<path d="M0 0H100A50 50 0 0 1 0 0ZM0 100H100A50 50 0 0 0 0 100Z" fill="${c}"/>` : `<path d="M0 0H100V100H0Z" fill="${c}"/><circle cx="50" cy="50" r="24" fill="#F7F2EA"/>`;
    return `<svg viewBox="0 0 100 100" data-giro="${giro}"><g transform="rotate(${giro} 50 50)">${f}</g></svg>`;
  }).join("");
}
ladrilhar();
let larguraDoMosaico = innerWidth;
addEventListener("resize", () => { if (innerWidth !== larguraDoMosaico) { larguraDoMosaico = innerWidth; ladrilhar(); } });
$$(".abas button").forEach((b, i, todos) => b.onclick = () => { todos.forEach(o => o.ariaSelected = String(o === b)); $(".so-criar").hidden = !i; $(".esqueci").hidden = Boolean(i); $(".entrar-ficha h2").textContent = i ? "Crie a sua conta" : "Que bom ver você"; $(".entrar-ficha .botao").textContent = i ? "Criar conta" : "Entrar"; });

const caneca = $(".caneca"), camadas = [["clara", "liso"], ["vermelha", "liso"], ["vermelha", "mosaico"]];
function pintarPassos() {
  const nome = nomeDela || "Beatriz";
  $$(".nome-passos").forEach(n => { n.textContent = nome; });
  if (!caneca.children.length) caneca.append(...camadas.map(() => { const c = document.createElement("div"); c.className = "camada"; return c; }));
  camadas.forEach(([cor, estampa], i) => caneca.children[i].replaceChildren(encaixar(desenhar(PRODUTOS[0], { cor, estampa, nome }), "caneca", .84, .92)));
}

function animar() {
  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const mm = gsap.matchMedia();
  mm.add({ parado: "(prefers-reduced-motion: reduce)", celular: "(max-width: 899px)", grande: "(min-width: 900px)" }, ({ conditions: { parado, celular } }) => {
    if (parado) { gsap.set(".camada:not(:last-child)", { autoAlpha: 0 }); return; }
    gsap.from(".banner-pecas .peca", { y: -40, autoAlpha: 0, duration: .9, ease: "power3.out", stagger: .09 });
    gsap.to(".banner-pecas", { yPercent: 16, ease: "none", scrollTrigger: { trigger: ".banner", start: "top 72px", end: "bottom top", scrub: true } });
    gsap.to(".banner-texto", { yPercent: 34, ease: "none", scrollTrigger: { trigger: ".banner", start: "top 72px", end: "bottom top", scrub: true } });
    gsap.from(".cartao .estudio > .peca", { yPercent: -16, scale: 1.08, duration: .8, ease: "power3.out", stagger: .1, clearProps: "transform", scrollTrigger: { trigger: ".grade", start: "top 82%", once: true } });
    const fila = $$(".fileira .peca"), meio = fila[estreito ? 4 : 3];
    gsap.from(fila, { x: i => meio.offsetLeft - fila[i].offsetLeft, scale: .8, ease: "power1.out", scrollTrigger: { trigger: ".fileira", start: "top 96%", end: "bottom 92%", scrub: .5 } });

    $("#passos").classList.add("anda");
    const itens = $$(".passos li"), cam = () => $$(".camada", caneca);
    gsap.set(cam()[1], { autoAlpha: 0 }); gsap.set(cam()[2], { autoAlpha: 0 }); gsap.set(itens, { "--cheio": 0 });
    if (celular) gsap.set(itens.slice(1), { autoAlpha: 0, y: 18 });
    const t = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: ".passos-tela", start: "top top", end: "+=2600", pin: true, scrub: .5, anticipatePin: 1 } });
    const passo = (i, de, ate) => {
      t.to(itens[i], { "--cheio": 1, ease: "none", duration: ate - de }, de);
      if (!celular) t.fromTo(itens[i], { opacity: .38 }, { opacity: 1, duration: .25, immediateRender: i > 0 }, Math.max(0, de - .05));
      else if (i) t.to(itens[i - 1], { autoAlpha: 0, y: -18, duration: .22 }, de - .22).to(itens[i], { autoAlpha: 1, y: 0, duration: .25 }, de);
    };
    passo(0, 0, 3); passo(1, 3.1, 6); passo(2, 6.1, 9);
    const recorte = { v: 0 };
    t.fromTo(recorte, { v: 0 }, { v: 1, duration: 1.1, ease: "none", onUpdate: () => caneca.style.setProperty("--corte", recorte.v === 1 ? "0%" : `${82 - 26 * recorte.v}%`) }, .15);
    t.to(cam()[1], { autoAlpha: 1, duration: .35 }, 1.45).to(cam()[2], { autoAlpha: 1, duration: .4 }, 2.2);
    t.set(".celular", { autoAlpha: 1 }, 2.95).fromTo(".celular", { yPercent: 125 }, { yPercent: 0, duration: .9 }, 2.95)
      .to(caneca, { scale: .4, xPercent: -2, yPercent: -16.5, duration: .9 }, 2.95)
      .fromTo(".balao.dela p", { opacity: 0 }, { opacity: 1, duration: .3 }, 3.9)
      .fromTo(".balao.meu", { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .35, ease: "back.out(1.8)" }, 4.7);
    t.to(".celular", { yPercent: 125, duration: .8 }, 5.95).set(".celular", { autoAlpha: 0 }, 6.75)
      .to(caneca, { scale: .62, xPercent: 0, yPercent: -36, duration: .8 }, 5.95)
      .set([".caixa-fundo", ".caixa-frente"], { autoAlpha: 1 }, 6.1)
      .fromTo([".caixa-fundo", ".caixa-frente"], { yPercent: 135 }, { yPercent: 0, duration: .8 }, 6.1)
      .to(caneca, { yPercent: -4, duration: .7, ease: "power2.in" }, 7)
      .set(".caixa-fechada", { autoAlpha: 1 }, 7.9)
      .fromTo(".caixa-fechada", { opacity: 0 }, { opacity: 1, duration: .2 }, 7.9)
      .to([caneca, ".caixa-fundo", ".caixa-frente"], { autoAlpha: 0, duration: .05 }, 8.1)
      .fromTo(".etiqueta", { scale: 1.6, autoAlpha: 0, rotation: -7 }, { scale: 1, autoAlpha: 1, rotation: -3, duration: .3, ease: "power3.in" }, 8.3)
      .to({}, { duration: .5 }, 8.7);

    const giros = new Map();
    const girar = () => {
      const lista = $$(".mosaico g"), l = lista[Math.floor(Math.random() * lista.length)];
      if (l) { const g = (giros.get(l) ?? Number(l.parentNode.dataset.giro)) + 90; giros.set(l, g); gsap.to(l, { rotation: g, svgOrigin: "50 50", duration: .7, ease: "power2.inOut" }); }
    };
    let relogio;
    ScrollTrigger.create({ trigger: ".entrar", start: "top bottom", end: "bottom top", onToggle: ({ isActive }) => { clearInterval(relogio); if (isActive) relogio = setInterval(girar, 420); } });
    return () => { clearInterval(relogio); $("#passos").classList.remove("anda"); caneca.style.removeProperty("--corte"); };
  });
}
Promise.all([document.fonts.load("850 40px Archivo"), document.fonts.load("600 16px Figtree")]).then(() => { pintarVitrine(); pintarPassos(); animar(); document.documentElement.dataset.pronto = ""; });
