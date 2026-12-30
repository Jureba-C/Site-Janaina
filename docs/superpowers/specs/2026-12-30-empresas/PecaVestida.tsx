import { useEffect, useRef, type CSSProperties } from "react";
import { centroDaPeca, vestirPeca, type Peca3d } from "./artes";
import type { Marca } from "./marca";

export function PecaVestida({ peca, arte, marca, cor, classe = "" }: Peca3d & { marca: Marca | null; cor: string; classe?: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!marca) return;
    let vale = true;
    const quadro = tela.current!, pintar = () => { if (quadro.clientWidth) vestirPeca(quadro, { peca, arte }, marca, cor, Math.min(900, quadro.offsetWidth * Math.max(1.5, Math.min(2, devicePixelRatio || 1))), () => vale).catch(() => {}); };
    const olho = new IntersectionObserver(([e]) => { if (e.isIntersecting) { olho.disconnect(); pintar(); } }, { rootMargin: "500px" });
    olho.observe(quadro);
    return () => { vale = false; olho.disconnect(); };
  }, [peca, arte, marca, cor]);
  return <canvas ref={tela} className={`pe-peca ${classe}`} style={{ "--centro": `${((75 - centroDaPeca(peca)) / 1.5).toFixed(2)}%` } as CSSProperties} width={150} height={130} aria-hidden="true" />;
}
