import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const TELAS = { parado: "(prefers-reduced-motion: reduce), (max-height: 559px)", celular: "(max-width: 899px)", grande: "(min-width: 900px)" };
const abaixoDaTela = (e: Element) => e.getBoundingClientRect().top > innerHeight;

function acompanharAltura(raiz: Element): () => void {
  let espera = 0;
  const medidor = new ResizeObserver(() => { clearTimeout(espera); espera = window.setTimeout(() => ScrollTrigger.refresh(), 200); });
  medidor.observe(raiz);
  return () => { clearTimeout(espera); medidor.disconnect(); };
}

export function animarPagina(raiz: HTMLElement): () => void {
  const achar = gsap.utils.selector(raiz);
  const soltarMedidor = acompanharAltura(raiz);
  const telas = gsap.matchMedia();
  telas.add(TELAS, ({ conditions }) => {
    if (conditions?.parado) return;
    const banner = achar(".banner")[0];
    if (banner) gsap.fromTo(banner, { "--desce": "0%" }, { "--desce": "14%", ease: "none", scrollTrigger: { trigger: banner, start: 0, end: "bottom top", scrub: true } });

    const pecas = achar(".cartao-produto .peca3d").filter(abaixoDaTela);
    gsap.set(pecas, { yPercent: -14 });
    ScrollTrigger.batch(pecas, { start: "top 96%", once: true, onEnter: lote => gsap.to(lote, { yPercent: 0, duration: 0.7, ease: "bounce.out", stagger: 0.08, clearProps: "transform" }) });

    const fileira = achar(".fileira")[0] as HTMLElement | undefined;
    if (fileira && abaixoDaTela(fileira)) {
      const canecas = gsap.utils.toArray<HTMLElement>("img", fileira);
      const meio = () => fileira.clientWidth / 2;
      const centro = (e: HTMLElement) => e.offsetLeft + e.offsetWidth * 0.378;
      gsap.from(canecas, { x: (_, e: HTMLElement) => meio() - centro(e), scale: 0.8, ease: "power1.out", scrollTrigger: { trigger: fileira, start: "top 96%", end: "bottom 88%", scrub: 0.5, invalidateOnRefresh: true } });
    }

    const ipe = achar(".faixa-ipes img")[0];
    if (ipe) gsap.fromTo(ipe, { scale: 1 }, { scale: 1.09, transformOrigin: "76% 92%", ease: "none", scrollTrigger: { trigger: ipe, start: "top 90%", end: "bottom 30%", scrub: true } });
  });
  return () => { soltarMedidor(); telas.revert(); };
}

export function animarPassos(secao: HTMLElement): () => void {
  const achar = gsap.utils.selector(secao);
  const telas = gsap.matchMedia();
  telas.add(TELAS, ({ conditions }) => {
    const camadas = achar(".passos-camada"), itens = achar("li"), caneca = achar(".passos-caneca")[0] as HTMLElement;
    if (conditions?.parado) { gsap.set(camadas.slice(0, 2), { autoAlpha: 0 }); return; }
    const celular = Boolean(conditions?.celular), conversa = achar(".passos-celular"), aberta = achar(".passos-caixa-fundo, .passos-caixa-frente"), fechada = achar(".passos-caixa-fechada");
    secao.classList.add("anda");
    gsap.set(camadas.slice(1), { autoAlpha: 0 });
    gsap.set(itens, { "--cheio": 0 });
    if (celular) gsap.set(itens.slice(1), { autoAlpha: 0, y: 18 });
    const t = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: secao, start: "top top", end: "bottom bottom", scrub: 0.5 } });
    [[0, 3], [3.1, 6], [6.1, 9]].forEach(([de, ate], i) => {
      t.to(itens[i], { "--cheio": 1, ease: "none", duration: ate - de }, de);
      if (!celular) t.fromTo(itens[i], { opacity: 0.45 }, { opacity: 1, duration: 0.25, immediateRender: i > 0 }, Math.max(0, de - 0.05));
      else if (i) t.to(itens[i - 1], { autoAlpha: 0, y: -18, duration: 0.22 }, de - 0.22).to(itens[i], { autoAlpha: 1, y: 0, duration: 0.25 }, de);
    });
    const escrita = { v: 0 };
    t.to(escrita, { v: 1, duration: 1.1, ease: "none", onUpdate: () => caneca.style.setProperty("--corte", escrita.v === 1 ? "0%" : `${82 - 26 * escrita.v}%`) }, 0.15)
      .to(camadas[1], { autoAlpha: 1, duration: 0.35 }, 1.45)
      .to(camadas[2], { autoAlpha: 1, duration: 0.4 }, 2.2)
      .set(conversa, { autoAlpha: 1 }, 2.95)
      .fromTo(conversa, { yPercent: 125 }, { yPercent: 0, duration: 0.9 }, 2.95)
      .to(caneca, { scale: 0.4, xPercent: -2, yPercent: -16.5, duration: 0.9 }, 2.95)
      .fromTo(caneca, { clipPath: "inset(-50% -50% -50% -50%)" }, { clipPath: "inset(-50% 7% -50% -50%)", duration: 0.5 }, 3.35)
      .fromTo(achar(".passos-balao.dela p"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 3.9)
      .fromTo(achar(".passos-balao.meu"), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "back.out(1.8)" }, 4.7)
      .to(conversa, { yPercent: 125, duration: 0.8 }, 5.95)
      .set(conversa, { autoAlpha: 0 }, 6.75)
      .to(caneca, { scale: 0.62, xPercent: 0, yPercent: -36, duration: 0.8 }, 5.95)
      .to(caneca, { clipPath: "inset(-50% -50% -50% -50%)", duration: 0.4 }, 5.95)
      .set(aberta, { autoAlpha: 1 }, 6.1)
      .fromTo(aberta, { yPercent: 135 }, { yPercent: 0, duration: 0.8 }, 6.1)
      .to(caneca, { yPercent: -4, duration: 0.7, ease: "power2.in" }, 7)
      .fromTo(fechada, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 7.9)
      .to([caneca, ...aberta], { autoAlpha: 0, duration: 0.05 }, 8.1)
      .fromTo(achar(".passos-etiqueta"), { scale: 1.6, autoAlpha: 0, rotation: -7 }, { scale: 1, autoAlpha: 1, rotation: -3, duration: 0.3, ease: "power3.in" }, 8.3)
      .to({}, { duration: 0.5 }, 8.7);
    caneca.style.setProperty("--corte", "82%");
    ScrollTrigger.refresh();
    return () => { secao.classList.remove("anda"); caneca.style.removeProperty("--corte"); };
  });
  return () => telas.revert();
}
