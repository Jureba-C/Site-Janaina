import { movimentoReduzido } from "./revelar";

const REPOUSO = [-1, 0.5, 1.1];
const LIMITE = 7;
const ESPERA_DA_IMAGEM = 1500;

export function decodificar(imagens: HTMLImageElement[]): Promise<unknown> {
  return Promise.race([
    Promise.allSettled(imagens.map(i => i.decode())),
    new Promise(pronto => setTimeout(pronto, ESPERA_DA_IMAGEM)),
  ]);
}

export function animarPrateleira(raiz: HTMLElement, jaNaTela: boolean): () => void {
  if (movimentoReduzido() || !("IntersectionObserver" in window)) return () => {};
  const placas = [...raiz.querySelectorAll<HTMLElement>(".pr-balanco")].map((el, i) => ({ el, i, y: 0, vy: 0, a: 0, va: 0, solta: false, repouso: REPOUSO[i] }));
  const pecas = [...raiz.querySelectorAll<HTMLElement>(".pr-peca")];
  const cabo = raiz.querySelector(".pr-cabo");
  if (!cabo) return () => {};
  const fim = new AbortController();
  let rodando = false, antes = 0, entrou = false, visivel = false, rolagem = scrollY, impulso = 0;
  const desenhar = (p: (typeof placas)[number]) => { p.el.style.transform = `rotate(${(p.repouso + p.a).toFixed(3)}deg) translateY(${p.y.toFixed(2)}px)`; };
  raiz.classList.add("pr-anima", "pr-espera");
  placas.forEach(p => { p.y = -(p.el.offsetHeight + 40); desenhar(p); });

  function quadro(agora: number) {
    if (fim.signal.aborted) return;
    let resta = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    while (resta > 0) {
      const dt = Math.min(resta, 1 / 120);
      resta -= dt;
      impulso *= Math.exp(-dt * 9);
      for (const p of placas) {
        if (!p.solta) continue;
        p.vy += (-150 * p.y - 13 * p.vy) * dt;
        p.y += p.vy * dt;
        p.va += (-(46 + p.i * 3) * p.a - 2.6 * p.va + impulso * (1 + p.i * 0.08)) * dt;
        p.a += p.va * dt;
        if (Math.abs(p.a) > LIMITE) { p.a = Math.sign(p.a) * LIMITE; p.va *= -0.2; }
      }
    }
    placas.forEach(desenhar);
    const mexendo = placas.some(p => !p.solta || Math.abs(p.y) + Math.abs(p.vy) > 0.3 || Math.abs(p.a) + Math.abs(p.va) > 0.05);
    if (visivel && (mexendo || Math.abs(impulso) > 0.5)) requestAnimationFrame(quadro);
    else rodando = false;
  }

  function acordar() {
    if (rodando || !entrou || !visivel || fim.signal.aborted) return;
    rodando = true;
    antes = performance.now();
    requestAnimationFrame(quadro);
  }

  async function entrar() {
    await decodificar([...raiz.querySelectorAll("img")]);
    if (fim.signal.aborted) return;
    entrou = true;
    raiz.classList.remove("pr-espera");
    pecas.forEach((el, i) => el.animate(
      [{ transform: "translateY(-46px)", opacity: 0 }, { transform: "translateY(-41px)", opacity: 1, offset: 0.16 }, { transform: "translateY(0)", opacity: 1, offset: 0.55, easing: "ease-out" }, { transform: "translateY(-7px)", offset: 0.75, easing: "ease-in" }, { transform: "translateY(0)" }],
      { duration: 620, delay: i * 130, easing: "cubic-bezier(.5,0,.9,.6)", fill: "backwards" }));
    placas.forEach(p => setTimeout(() => { p.solta = true; p.va = [26, -20, 24][p.i]; acordar(); }, 460 + p.i * 150));
    acordar();
  }

  const naTela = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; acordar(); });
  naTela.observe(raiz);
  const gatilho = new IntersectionObserver(([e]) => { if (e.isIntersecting) { gatilho.disconnect(); visivel = true; entrar(); } }, { rootMargin: "0px 0px -18% 0px" });
  if (jaNaTela) entrar();
  else gatilho.observe(cabo);
  addEventListener("scroll", () => {
    const passo = scrollY - rolagem;
    rolagem = scrollY;
    if (!entrou || !visivel) return;
    impulso = Math.max(-260, Math.min(260, impulso + passo * 3.2));
    acordar();
  }, { passive: true, signal: fim.signal });
  placas.forEach(p => p.el.closest(".pr-item")?.addEventListener("pointerenter", () => { if (p.solta) { p.va += 22; acordar(); } }, { signal: fim.signal }));
  return () => {
    fim.abort();
    naTela.disconnect();
    gatilho.disconnect();
    raiz.classList.remove("pr-anima", "pr-espera");
  };
}
