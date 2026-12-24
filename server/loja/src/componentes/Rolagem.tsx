import { useEffect, useRef, type MouseEvent } from "react";
import { movimentoReduzido } from "../estado/revelar";
import { Icone } from "./Icone";

const FOLHAS = [0.14, 0.3, 0.46, 0.62, 0.78];
const PETALAS = [0, 72, 144, 216, 288];
const PETALA = "M12 12C8.2 9 8 3.5 10.6 2.2Q11.6 1.8 12 3Q12.4 1.8 13.4 2.2C16 3.5 15.8 9 12 12z";
const HASTE = `M${Array.from({ length: 49 }, (_, i) => `${(7 + 3 * Math.sin((i / 48) * 4 * Math.PI)).toFixed(2)} ${((i / 48) * 100).toFixed(2)}`).join("L")}`;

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
      const resto = document.documentElement.scrollHeight - window.innerHeight;
      const desceu = Math.min(1, Math.max(0, window.scrollY / Math.max(1, resto)));
      el.style.setProperty("--desceu", desceu.toFixed(4));
      el.dataset.vale = String(resto > window.innerHeight * 0.5);
      el.dataset.longe = String(window.scrollY > window.innerHeight * 0.8);
      el.dataset.rodape = String((document.querySelector(".rodape-fundo")?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.75);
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
    <div className="rolagem" ref={lugar} data-vale="false" data-longe="false">
      <div className="galho" aria-hidden="true">
        <svg className="galho-haste" viewBox="0 0 14 100" preserveAspectRatio="none" focusable="false"><path className="galho-fundo" d={HASTE} /><path className="galho-resto" d={HASTE} /></svg>
        <svg className="galho-haste galho-cresce" viewBox="0 0 14 100" preserveAspectRatio="none" focusable="false"><path d={HASTE} /></svg>
        {FOLHAS.map((altura, i) => (
          <svg key={altura} className={i % 2 ? "folha" : "folha esquerda"} viewBox="0 0 13 9" focusable="false" style={{ top: `${altura * 100}%`, left: `calc(7px + ${Math.sin(altura * 4 * Math.PI).toFixed(3)} * var(--onda))`, ["--altura" as string]: altura }}>
            <path d="M0 9C.5 3.5 5 0 13 .5C12.5 6.5 7 10 0 9z" /><path d="M0 9Q5 5 10 2.5" />
          </svg>
        ))}
        <span className="galho-flor">
          <svg viewBox="0 0 24 24" focusable="false">
            <g>{PETALAS.map(angulo => <path key={angulo} d={PETALA} transform={`rotate(${angulo} 12 12)`} />)}</g>
            <g>{PETALAS.map(angulo => <path key={angulo} d={PETALA} transform={`rotate(${angulo} 12 12) translate(6.6 6.6) scale(.45)`} />)}</g>
            <circle cx="12" cy="12" r="2.1" />
          </svg>
        </span>
      </div>
      <button type="button" className="subir" onClick={subir} aria-label="Voltar ao topo da página"><Icone nome="seta" tamanho={24} traco={2} /></button>
    </div>
  );
}
