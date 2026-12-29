const raiz = document.documentElement;
const usarLetra = n => { raiz.dataset.letra = n; try { localStorage.setItem("letra-exemplo", n); } catch {} document.querySelectorAll("[data-letra]").forEach(b => b.tagName === "BUTTON" && b.setAttribute("aria-pressed", b.dataset.letra === n)); };
let guardada = "1"; try { guardada = localStorage.getItem("letra-exemplo") || "1"; } catch {}
usarLetra(guardada);
document.querySelectorAll("button[data-letra]").forEach(b => b.addEventListener("click", () => usarLetra(b.dataset.letra)));

const orcamento = document.getElementById("orcamento");
if (orcamento) {
  const saida = orcamento.querySelector(".mensagem p");
  const escrever = () => {
    const d = new FormData(orcamento), v = c => String(d.get(c) || "").trim();
    const data = v("data") && v("data").split("-").reverse().join("/");
    saida.textContent = [`Olá! Quero um orçamento${v("empresa") ? ` para a empresa ${v("empresa")}` : " para empresa"}.`, `Peças: ${d.getAll("peca").join(", ") || "quero uma sugestão"}`, v("quantidade") && `Quantidade: ${v("quantidade")}`, data && `Para: ${data}`, v("detalhe"), v("nome") && `Meu nome é ${v("nome")}.`].filter(Boolean).join("\n");
  };
  orcamento.addEventListener("input", escrever);
  orcamento.addEventListener("submit", e => { e.preventDefault(); escrever(); orcamento.querySelector(".mensagem").classList.add("enviada"); orcamento.querySelector(".mensagem").scrollIntoView({ block: "nearest", behavior: "smooth" }); });
  escrever();
}

const nome = document.getElementById("nome");
if (nome) {
  const pecas = [...document.querySelectorAll(".palco .peca")], SVG = "http://www.w3.org/2000/svg";
  let logo = "";
  const pintar = () => {
    const modo = document.querySelector("[name=modo]:checked").value, texto = nome.value;
    document.querySelector(".campo-nome").hidden = modo !== "nome";
    document.querySelector(".campo-logo").hidden = modo !== "logo";
    pecas.forEach(p => {
      const t = p.querySelector("text"), svg = p.querySelector("svg");
      t.setAttribute("font-size", Math.min(19, 49.6 / (Math.max(texto.length, 1) * 0.6)).toFixed(1));
      t.querySelector("textPath").textContent = texto;
      t.style.display = modo === "nome" ? "" : "none";
      svg.querySelector("image")?.remove();
      if (modo === "logo" && logo) { const i = document.createElementNS(SVG, "image"); for (const [a, b] of [["href", logo], ["x", 23], ["y", 44], ["width", 44], ["height", 42]]) i.setAttribute(a, b); svg.append(i); }
    });
  };
  document.querySelectorAll("[name=cor]").forEach((c, i) => c.addEventListener("change", () => { pecas.forEach((p, k) => { p.style.display = k === i ? "" : "none"; }); document.getElementById("nome-da-cor").textContent = c.value; }));
  document.querySelectorAll("[name=modo]").forEach(m => m.addEventListener("change", pintar));
  nome.addEventListener("input", pintar);
  document.getElementById("logo").addEventListener("change", e => { const [f] = e.target.files; if (f) { logo = URL.createObjectURL(f); pintar(); } });
  document.getElementById("qtd").addEventListener("input", e => { document.querySelector(".volume").hidden = Number(e.target.value) < 10; });
  document.getElementById("comprar").addEventListener("click", e => { e.preventDefault(); const c = document.querySelector(".confere"); c.classList.toggle("falta", !c.querySelector("input").checked); });
}

const banner = document.querySelector(".banner:has(.pontos)");
if (banner) {
  const slides = [...banner.querySelectorAll(".slide")], pontos = [...banner.querySelectorAll(".pontos button")];
  let atual = 0, parado = matchMedia("(prefers-reduced-motion: reduce)").matches, pausa = false, toque = 0;
  const ir = n => { atual = (n + slides.length) % slides.length; slides.forEach((s, i) => { s.classList.toggle("ativo", i === atual); s.inert = i !== atual; }); pontos.forEach((p, i) => i === atual ? p.setAttribute("aria-current", "true") : p.removeAttribute("aria-current")); };
  pontos.forEach((p, i) => p.addEventListener("click", () => { parado = true; ir(i); }));
  banner.addEventListener("mouseenter", () => { pausa = true; });
  banner.addEventListener("mouseleave", () => { pausa = false; });
  banner.addEventListener("focusin", () => { parado = true; });
  banner.addEventListener("touchstart", e => { toque = e.touches[0].clientX; }, { passive: true });
  banner.addEventListener("touchend", e => { const d = e.changedTouches[0].clientX - toque; if (Math.abs(d) > 40) { parado = true; ir(atual + (d < 0 ? 1 : -1)); } });
  setInterval(() => { if (!parado && !pausa && !document.hidden) ir(atual + 1); }, 7000);
}
