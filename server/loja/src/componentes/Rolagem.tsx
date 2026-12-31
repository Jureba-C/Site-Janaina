import { useEffect, useRef, type MouseEvent } from "react";
import { movimentoReduzido } from "../estado/revelar";
import { Icone } from "./Icone";

export function Voltar({ para }: { para: string }) {
  function voltar(evento: MouseEvent<HTMLAnchorElement>) {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey) return;
    if (history.length < 2 || !document.referrer.startsWith(`${location.origin}/`)) return;
    evento.preventDefault();
    history.back();
  }
  return <a className="voltar" href={para} onClick={voltar}><Icone nome="setaEsquerda" tamanho={18} traco={2} />Voltar</a>;
}

export function Rolagem() {
  const lugar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = lugar.current;
    if (!el) return;
    let quadro = 0, antes = window.scrollY;
    const medir = () => {
      quadro = 0;
      el.dataset.longe = String(window.scrollY > window.innerHeight * 0.8);
      document.documentElement.dataset.noTopo = String(window.scrollY < window.innerHeight * 0.4);
      const andou = window.scrollY - antes;
      if (Math.abs(andou) > 8 || window.scrollY <= 0) {
        document.documentElement.dataset.descendo = String(andou > 0 && window.scrollY > 40);
        antes = window.scrollY;
      }
    };
    const pedir = () => { quadro ||= requestAnimationFrame(medir); };
    const observador = new ResizeObserver(pedir);
    observador.observe(document.body);
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    medir();
    return () => {
      cancelAnimationFrame(quadro);
      observador.disconnect();
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
    };
  }, []);

  function subir() {
    window.scrollTo({ top: 0, behavior: movimentoReduzido() ? "auto" : "smooth" });
    document.getElementById("conteudo")?.focus({ preventScroll: true });
  }

  return (
    <div className="rolagem" ref={lugar} data-longe="false">
      <button type="button" className="subir" onClick={subir} aria-label="Voltar ao topo da página"><Icone nome="seta" tamanho={24} traco={2} /></button>
    </div>
  );
}
