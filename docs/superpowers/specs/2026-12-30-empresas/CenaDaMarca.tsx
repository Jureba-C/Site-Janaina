import { useEffect, useRef, useState, type ReactNode } from "react";
import { enderecoDaFoto } from "../../../../server/loja/src/compartilhado";
import { corposNaTela } from "../../../../server/loja/src/modelo/formas";
import { abrir, arteDaPeca, claro, envolver, reduzir, vestirPeca, type Arte } from "./artes";
import type { Marca } from "./marca";

const QUADROS = 36, COLUNAS = 6, CELULA = [420, 364], DURA = 1150, ATRASO = 180, ESPERA = 3600, TAMANHO = 2.63, INCLINA = (12 * Math.PI) / 180;
const CORPO = corposNaTela("caneca-branca")![0], GARRAFA = corposNaTela("garrafa-inox")![0];
const TROCAS = [["#C2521C", "#C2521C"], ["#EDA50E", "#C2521C"], ["#343437", "#EDA50E"]];
const ARTES: Arte[] = ["mosaico", "faixa", "preta", "repetida", "lisa"];
const LUGARES = {
  D: { largura: 8, altura: 3.6, canecas: [[-1.32, 0, 0.45, 0.76], [0.52, 0.4, 0, 0.76], [2.3, 0, 0.45, 0.76]], garrafa: [-2.72, 0.6, -0.42, 0.8] },
  M: { largura: 5.4, altura: 3.5, canecas: [[-0.72, 0, 0.5, 0.8], [1.08, 0.4, 0, 0.8]], garrafa: [-1.8, 0.6, -0.42, 0.68] },
};
const CHAO = 0.9;
const macio = (x: number) => x * x * x * (x * (6 * x - 15) + 10);
interface Caneca { arte?: HTMLCanvasElement; proxima?: HTMLCanvasElement; inicio: number }

export function CenaDaMarca({ marca, cor, vez, children }: { marca: Marca | null; cor: string | null; vez: number; children: ReactNode }) {
  const tela = useRef<HTMLCanvasElement>(null), [volta, setVolta] = useState(0), [pausado, setPausado] = useState(false);
  const [parede, tinta] = cor ? [cor, cor] : TROCAS[volta % TROCAS.length], motor = useRef<{ vestir: (m: Marca, c: string, volta: number, girar: boolean) => void } | null>(null), antes = useRef("");

  useEffect(() => {
    const quadro = tela.current!, ctx = quadro.getContext("2d")!, estreita = matchMedia("(max-width: 759px)"), parado = matchMedia("(prefers-reduced-motion: reduce)");
    const [peca, pintura, area] = [0, 1, 2].map(() => document.createElement("canvas").getContext("2d")!), garrafa = document.createElement("canvas");
    const canecas: Caneca[] = [0, 1, 2].map(() => ({ inicio: 0 }));
    let fotos: HTMLImageElement[] = [], pedido = 0, vale = true, chamada = 0, u = 1, cena = LUGARES.D;

    const ponto = ([x, y, z, e]: number[]) => ({ x: quadro.width / 2 + x * u, y: quadro.height - (CHAO + y * Math.cos(INCLINA) - z * Math.sin(INCLINA)) * u, k: (TAMANHO * e * u) / 100 });
    const pintarCaneca = (n: number, agora: number) => {
      const c = canecas[n], { x, y, k } = ponto(cena.canecas[n]), t = Math.min(1, Math.max(0, (agora - c.inicio) / DURA));
      if (c.proxima && t >= 1) { c.arte = c.proxima; c.proxima = undefined; }
      const girando = c.proxima && t > 0, f = girando ? Math.floor(t * QUADROS) : 0, p = macio(f / QUADROS), arte = c.proxima && p >= 0.5 ? c.proxima : c.arte;
      const [l, a] = [Math.round(150 * k), Math.round(130 * k)];
      for (const d of [peca, pintura, area]) { if (d.canvas.width !== l || d.canvas.height !== a) { d.canvas.width = l; d.canvas.height = a; } d.globalCompositeOperation = "source-over"; d.clearRect(0, 0, l, a); d.imageSmoothingQuality = "high"; }
      const daFolha = (d: CanvasRenderingContext2D, folha: HTMLImageElement) => d.drawImage(folha, (f % COLUNAS) * CELULA[0], Math.floor(f / COLUNAS) * CELULA[1], CELULA[0], CELULA[1], 0, 0, l, a);
      if (f) daFolha(peca, fotos[0]); else peca.drawImage(fotos[2], (75 - CORPO.cx) * k, 0, l, a);
      if (arte) {
        daFolha(area, fotos[1]);
        envolver(pintura, CORPO, arte, 75, k, p * Math.PI * 2);
        pintura.globalCompositeOperation = "destination-in"; pintura.drawImage(area.canvas, 0, 0);
        peca.globalCompositeOperation = "multiply"; peca.drawImage(pintura.canvas, 0, 0);
      }
      const real = girando ? macio(t) : 0;
      ctx.drawImage(peca.canvas, Math.round(x - 75 * k), Math.round(y - (95 + 7 * 4 * real * (1 - real)) * k));
      return Boolean(c.proxima);
    };
    const pintar = (agora: number) => {
      pedido = 0;
      if (fotos.length < 3 || !canecas[0].arte && !canecas[0].proxima) return;
      ctx.clearRect(0, 0, quadro.width, quadro.height);
      if (garrafa.dataset.pronta) { const { x, y, k } = ponto(cena.garrafa); ctx.drawImage(garrafa, Math.round(x - GARRAFA.cx * k), Math.round(y - 95 * k), 150 * k, 130 * k); }
      let mexendo = false;
      for (const n of cena === LUGARES.D ? [1, 0, 2] : [1, 0]) mexendo = pintarCaneca(n, agora) || mexendo;
      quadro.dataset.pronto = "";
      if (mexendo) pedir();
    };
    const pedir = () => { if (!pedido) pedido = requestAnimationFrame(pintar); };
    let atual: [Marca, string, number] | null = null;
    const vestir = async (m: Marca, c: string, volta: number, girar: boolean) => {
      atual = [m, c, volta];
      const minha = ++chamada, k = ponto(cena.canecas[0]).k;
      const novas = await Promise.all(canecas.map(async (_, n) => reduzir(await arteDaPeca(m, c, ARTES[(n + volta) % ARTES.length], "caneca-branca"), CORPO.raio * Math.PI * 2 * k * 1.3) as HTMLCanvasElement));
      await vestirPeca(garrafa, { peca: "garrafa-inox", arte: "rotulo" }, m, c, 150 * ponto(cena.garrafa).k, () => vale && minha === chamada);
      if (!vale || minha !== chamada) return;
      garrafa.dataset.pronta = "1";
      const agora = performance.now();
      canecas.forEach((caneca, n) => {
        if (caneca.proxima) caneca.arte = caneca.proxima;
        if (girar && caneca.arte && !parado.matches) { caneca.proxima = novas[n]; caneca.inicio = agora + n * ATRASO; } else { caneca.arte = novas[n]; caneca.proxima = undefined; }
      });
      pedir();
    };
    const medir = () => {
      const { clientWidth: l, clientHeight: a } = quadro, dpr = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
      cena = estreita.matches ? LUGARES.M : LUGARES.D; u = (l * dpr) / cena.largura;
      quadro.width = Math.round(l * dpr); quadro.height = Math.round(a * dpr);
      cancelAnimationFrame(pedido); pedido = 0; pintar(performance.now());
      if (atual) vestir(...atual, false).catch(() => {});
    };
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(quadro);
    Promise.all([enderecoDaFoto("estudio", "giro_caneca"), enderecoDaFoto("estudio", "giro_caneca_area"), enderecoDaFoto("prateleira", "larga-caneca-branca")].map(abrir)).then(f => { if (vale) { fotos = f; pedir(); } }).catch(() => {});
    motor.current = { vestir: (...a) => { vestir(...a).catch(() => {}); } };
    return () => { vale = false; cancelAnimationFrame(pedido); tamanho.disconnect(); };
  }, []);

  useEffect(() => {
    if (!marca) return;
    const chave = `${vez}|${volta}`, girar = antes.current !== chave;
    antes.current = chave;
    motor.current?.vestir(marca, tinta, volta, girar);
  }, [marca, tinta, volta, vez]);

  useEffect(() => {
    if (pausado || !marca || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visivel = true;
    const olho = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; });
    olho.observe(tela.current!);
    const relogio = setInterval(() => { if (visivel && !document.hidden) setVolta(v => v + 1); }, ESPERA);
    return () => { clearInterval(relogio); olho.disconnect(); };
  }, [pausado, marca, vez]);

  return (
    <section className="pe-topo" data-tom={claro(parede) ? "claro" : "escuro"} style={{ backgroundColor: parede }}>
      <div className="pe-palco" aria-hidden="true">
        <picture><source media="(max-width: 759px)" srcSet={enderecoDaFoto("estudio", "palcoM_empresa")} /><img src={enderecoDaFoto("estudio", "palcoD_empresa")} alt="" /></picture>
        <canvas ref={tela} />
      </div>
      <div className="pe-topo-dentro">{children}</div>
      <button type="button" className="pe-pausa" aria-label={pausado ? "Continuar a animação" : "Pausar a animação"} onClick={() => setPausado(!pausado)}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">{pausado ? <path d="M8 5l11 7-11 7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}</svg>
      </button>
    </section>
  );
}
