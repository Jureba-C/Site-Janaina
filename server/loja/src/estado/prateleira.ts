import { soltarFaiscas } from "../componentes/efeitos/efeitos";
import { movimentoReduzido } from "./revelar";

const REPOUSO = [-1, 0.5, 1.1];
const LIMITE = 7;
const ESPERA_DA_IMAGEM = 1500;
const PETALAS = 14;
const SAIDA = 190;

const cenas = (raiz: HTMLElement) => [...raiz.querySelectorAll<HTMLElement>(".pr-peca, .pr-cabo")];

export function voltarPrateleira(raiz: HTMLElement) {
  cenas(raiz).forEach(el => el.getAnimations().forEach(a => a.id === "saida" && a.cancel()));
}

export function sairPrateleira(raiz: HTMLElement): Promise<unknown> {
  if (movimentoReduzido()) return Promise.resolve();
  cenas(raiz).forEach(el => el.animate(
    [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-26px)", opacity: 0 }],
    { id: "saida", duration: SAIDA, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }));
  return new Promise(pronto => setTimeout(pronto, SAIDA));
}

function choverPetalas(raiz: HTMLElement) {
  const { offsetWidth: largura, offsetHeight: altura } = raiz;
  for (let i = 0; i < PETALAS; i++) {
    const petala = document.createElement("i");
    petala.className = i % 3 ? "pr-petala" : "pr-petala pr-petala-ipe";
    petala.setAttribute("aria-hidden", "true");
    petala.style.left = `${4 + ((i * 37) % 92)}%`;
    raiz.append(petala);
    const vento = (i % 2 ? 1 : -1) * Math.min(70, largura * 0.08);
    petala.animate(
      [0, 0.33, 0.66, 1].map((t, k) => ({
        transform: `translate(${(k % 2 ? vento : -vento / 3).toFixed(0)}px, ${(t * altura * 0.82).toFixed(0)}px) rotate(${(i * 47 + k * 110) % 360}deg) rotateX(${k * 70}deg)`,
        opacity: k === 0 || k === 3 ? 0 : 0.95,
      })),
      { duration: 1900 + (i % 5) * 260, delay: (i % 7) * 120, easing: "linear", fill: "backwards" }).onfinish = () => petala.remove();
  }
}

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
    raiz.querySelector(".pr-titulo")?.animate(
      [{ clipPath: "inset(-30% 100% -30% 0)" }, { clipPath: "inset(-30% 0 -30% 0)" }],
      { duration: 700, easing: "cubic-bezier(.4,0,.2,1)" });
    pecas.forEach((el, i) => {
      el.animate(
        [{ transform: "translateY(-70px) scale(.94,1.06)", opacity: 0 }, { transform: "translateY(-50px) scale(.96,1.04)", opacity: 1, offset: 0.2 }, { transform: "translateY(0) scale(1.07,.92)", opacity: 1, offset: 0.55 }, { transform: "translateY(-10px) scale(.97,1.03)", offset: 0.74 }, { transform: "translateY(0) scale(1.02,.98)", offset: 0.9 }, { transform: "translateY(0) scale(1)" }],
        { duration: 700, delay: 120 + i * 150, easing: "ease-in-out", fill: "backwards" });
      setTimeout(() => {
        const caixa = el.getBoundingClientRect();
        if (!fim.signal.aborted && visivel) soltarFaiscas({ clientX: caixa.left + caixa.width / 2, clientY: caixa.top + caixa.height * 0.22, currentTarget: null }, "#C4622D");
      }, 505 + i * 150);
    });
    choverPetalas(raiz);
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
    raiz.querySelectorAll(".pr-petala").forEach(el => el.remove());
  };
}
