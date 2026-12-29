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
    if (banner) gsap.fromTo(banner, { "--desce": "0%" }, { "--desce": "9%", ease: "none", scrollTrigger: { trigger: banner, start: 0, end: "bottom top", scrub: true } });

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
