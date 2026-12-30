import { useEffect, useRef } from "react";
import { enderecoDaFoto } from "../../compartilhado";
import { CENAS, pintarLugar, type Cena } from "./cenas";
import type { Marca } from "./marca";
import { criarRevelador, type Revelador } from "./revelador";

let comum: Revelador | null | undefined, folha: HTMLCanvasElement;
const repintar = new Set<() => void>();
const revelador = () => comum === undefined ? comum = criarRevelador(folha = document.createElement("canvas"), () => repintar.forEach(f => f())) : comum;

export function Foto({ cena, marca, cor, descricao = "", proporcao = 1 }: { cena: Cena; marca: Marca | null; cor: string; descricao?: string; proporcao?: number }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const quadro = tela.current!;
    if (!marca) { delete quadro.dataset.pronta; return; }
    let vale = true;
    const pintar = async () => {
      const r = revelador();
      if (!r || !quadro.clientWidth) return;
      const [aberta, artes] = await Promise.all([r.abrirCena(cena), Promise.all(CENAS[cena].map(l => pintarLugar(marca, cor, l)))]);
      if (!vale) return;
      r.revelar(aberta, Math.min(1500, quadro.clientWidth * Math.min(2, Math.max(1.5, devicePixelRatio || 1))), { vagas: artes.map(atual => ({ atual, modo: "fundir" })) });
      quadro.width = folha.width; quadro.height = folha.height;
      quadro.getContext("2d")!.drawImage(folha, 0, 0);
      quadro.dataset.pronta = "";
    };
    const tentar = () => { pintar().catch(() => {}); };
    const olho = new IntersectionObserver(([e]) => { if (e.isIntersecting) { olho.disconnect(); repintar.add(tentar); tentar(); } }, { rootMargin: "600px" });
    olho.observe(quadro);
    return () => { vale = false; olho.disconnect(); repintar.delete(tentar); };
  }, [cena, marca, cor]);
  return <span className="pe-foto" style={{ aspectRatio: 1 / proporcao }}><img src={enderecoDaFoto("empresas", `${cena}-marca`)} alt={descricao} loading="lazy" decoding="async" /><canvas ref={tela} width={1} height={1} aria-hidden="true" /></span>;
}
