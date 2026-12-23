const um = (s, d = document) => d.querySelector(s), todos = (s, d = document) => [...d.querySelectorAll(s)];
const abre = () => {
  const q = location.hash.slice(1) || "entrar";
  todos(".tela").forEach(t => { t.hidden = t.id !== "t-" + q; });
  todos(".escolha a").forEach(a => a.classList.toggle("ativa", a.hash === "#" + q));
  scrollTo(0, 0);
};
const escreve = (vivo, texto) => todos(`[data-vivo="${vivo}"]`).forEach(t => {
  const largura = Array.from(texto).reduce((s, l) => s + (/[MWmw]/.test(l) ? 1.9 : /\p{Lu}/u.test(l) ? 1.6 : 1), 0), raio = +t.dataset.raio;
  t.style.fontSize = Math.min(26, 9 + raio * 0.54, (raio * 1.72) / (largura * 0.47)) + "px";
  t.firstChild.textContent = texto;
});
const modo = m => {
  const tela = um("#t-entrar");
  tela.classList.toggle("criando", m === "criar");
  todos("[data-modo]").forEach(b => b.classList.toggle("ativa", b.dataset.modo === m));
  escreve("nome", m === "criar" ? um("[data-nome]").value || "seu nome" : "de novo");
};
const REACOES = ["", "não gostei", "faltou algo", "é boa", "gostei muito", "amei!"];
addEventListener("hashchange", abre);
abre();
addEventListener("input", e => {
  if (e.target.matches("[data-nome]")) escreve("nome", e.target.value || "seu nome");
});
addEventListener("click", e => {
  const a = e.target.closest('.tela a[href="#"]');
  if (a) e.preventDefault();
  const m = e.target.closest("[data-modo]");
  if (m) modo(m.dataset.modo);
  const s = e.target.closest("[data-e]");
  if (s) {
    todos("button", s.parentNode).forEach(b => b.classList.toggle("cheia", +b.dataset.e <= +s.dataset.e));
    const r = um(".reacao");
    r.textContent = REACOES[s.dataset.e];
    r.getAnimations().forEach(x => x.cancel());
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) r.animate([{ scale: 0.7, opacity: 0 }, { scale: 1.06, opacity: 1 }, { scale: 1 }], { duration: 420, easing: "ease-out" });
    um(".socorro").hidden = +s.dataset.e > 2;
  }
  const f = e.target.closest(".fichas button");
  if (f) f.classList.toggle("marcada");
});
