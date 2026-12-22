import { useEffect, useRef, type MouseEvent } from "react";
import { movimentoReduzido } from "../estado/revelar";
import { Icone } from "./Icone";

const FOLHAS = [0.14, 0.3, 0.46, 0.62, 0.78];
const PETALAS = [0, 72, 144, 216, 288];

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
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const resto = document.documentElement.scrollHeight - window.innerHeight;
      const desceu = Math.min(1, Math.max(0, window.scrollY / Math.max(1, resto)));
      el.style.setProperty("--desceu", desceu.toFixed(4));
      el.dataset.vale = String(resto > window.innerHeight * 0.5);
      el.dataset.longe = String(window.scrollY > window.innerHeight * 0.8);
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
    <div className="rolagem" ref={lugar} data-vale="false" data-longe="false">
      <div className="galho" aria-hidden="true">
        <span className="galho-cresce" />
        {FOLHAS.map((altura, i) => <i key={altura} className={i % 2 ? "folha direita" : "folha"} style={{ top: `${altura * 100}%`, ["--altura" as string]: altura }} />)}
        <span className="galho-flor">
          <svg viewBox="0 0 24 24" focusable="false">
            {PETALAS.map(angulo => <ellipse key={angulo} cx="12" cy="6.4" rx="4" ry="5.2" transform={`rotate(${angulo} 12 12)`} />)}
            <circle cx="12" cy="12" r="2.9" />
          </svg>
        </span>
      </div>
      <button type="button" className="subir" onClick={subir} aria-label="Voltar ao topo da página"><Icone nome="seta" tamanho={24} traco={2} /></button>
    </div>
  );
}
