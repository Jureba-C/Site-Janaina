import { useEffect, useRef, useState } from "react";
import { enderecoDaFoto } from "../../../../server/loja/src/compartilhado";
import { corposNaTela } from "../../../../server/loja/src/modelo/formas";
import type { Marca } from "./marca";

const QUADROS = 36, COLUNAS = 6, CELULA = [420, 364], DURA = 1150, ATRASO = 180, ESPERA = 3300, PRETO = "#232325";
const CORPO = corposNaTela("caneca-branca")![0], MEIO = 75, ENTRE = 101;
const macio = (x: number) => x * x * x * (x * (6 * x - 15) + 10);
export const claro = (hex: string) => [1, 3, 5].reduce((s, i, k) => s + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0) > 150;

interface Roupa { fundo: string; logo: HTMLImageElement; pronta?: HTMLCanvasElement }
interface Caneca { roupa?: Roupa; proxima?: Roupa; inicio: number }

const abrir = async (endereco: string) => { const i = new Image(); i.src = endereco; await i.decode(); return i; };

function noTamanho(roupa: Roupa, largura: number, altura: number): HTMLCanvasElement {
  const l = Math.max(1, Math.round(largura)), a = Math.max(1, Math.round(altura));
  if (roupa.pronta?.width === l && roupa.pronta.height === a) return roupa.pronta;
  let foto: HTMLImageElement | HTMLCanvasElement = roupa.logo, w = roupa.logo.naturalWidth, h = roupa.logo.naturalHeight;
  do {
    w = Math.max(l, Math.round(w / 2)); h = Math.max(a, Math.round(h / 2));
    const menor: HTMLCanvasElement = document.createElement("canvas");
    menor.width = w; menor.height = h;
    const x = menor.getContext("2d")!;
    x.imageSmoothingQuality = "high"; x.drawImage(foto, 0, 0, w, h);
    foto = menor;
  } while (w > l || h > a);
  return roupa.pronta = foto;
}

async function guardaRoupa(marca: Marca, cor: string): Promise<Roupa[]> {
  const [original, branca, preta] = await Promise.all([marca.cor, marca.branca, marca.preta].map(abrir));
  return [{ fundo: "", logo: original }, { fundo: cor, logo: claro(cor) ? preta : branca }, { fundo: PRETO, logo: branca }];
}

export function CanecasQueGiram({ marca, cor, vez }: { marca: Marca | null; cor: string; vez: number }) {
  const tela = useRef<HTMLCanvasElement>(null), palco = useRef<{ vestir: (r: Roupa[], girar: boolean) => void; pausar: (p: boolean) => void } | null>(null);
  const ultimaVez = useRef(vez), [pausado, setPausado] = useState(false);

  useEffect(() => {
    const quadro = tela.current!, ctx = quadro.getContext("2d")!, parado = matchMedia("(prefers-reduced-motion: reduce)");
    const folhas = [0, 1, 2].map(() => document.createElement("canvas").getContext("2d")!);
    const canecas: Caneca[] = [0, 1, 2].map(() => ({ inicio: 0 }));
    let fotos: HTMLImageElement[] = [], roupas: Roupa[] = [], passo = 0, quadroPedido = 0, visivel = true, pausa = false, fim = false, quantas = 3, k = 1;

    const pintarCaneca = (n: number, agora: number) => {
      const c = canecas[n], t = Math.min(1, Math.max(0, (agora - c.inicio) / DURA)), girando = c.proxima && t > 0 && t < 1, f = girando ? Math.floor(t * QUADROS) : 0;
      if (c.proxima && t >= 1) { c.roupa = c.proxima; c.proxima = undefined; }
      const p = macio(f / QUADROS), roupa = c.proxima && p >= 0.5 ? c.proxima : c.roupa;
      const angulo = p * Math.PI * 2 - (p >= 0.5 ? Math.PI * 2 : 0), [largura, altura] = [Math.round(150 * k), Math.round(130 * k)];
      
      const [peca, arte, area] = folhas;
      for (const x of folhas) { if (x.canvas.width !== largura) { x.canvas.width = largura; x.canvas.height = altura; } x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.clearRect(0, 0, largura, altura); }
      const estender = (x: CanvasRenderingContext2D, folha: HTMLImageElement) => {
        x.drawImage(folha, (f % COLUNAS) * CELULA[0], Math.floor(f / COLUNAS) * CELULA[1], CELULA[0], CELULA[1], 0, 0, largura, altura);
      };
      if (f) estender(peca, fotos[0]); else peca.drawImage(fotos[2], (MEIO - CORPO.cx) * k, 0, largura, altura);
      estender(area, fotos[1]);
      if (roupa) {
        arte.fillStyle = roupa.fundo || "#fff"; arte.fillRect(0, 0, largura, altura);
        const prop = roupa.logo.naturalWidth / roupa.logo.naturalHeight, l = Math.min(CORPO.raio * 1.6, CORPO.altura * 0.6 * prop), h = l / prop, logo = noTamanho(roupa, l * k * 1.5, h * k * 1.5);
        const coluna = Math.max(1, Math.round(k / 1.5)) / k;
        for (let x = -CORPO.raio; x < CORPO.raio; x += coluna) {
          const u0 = Math.asin(Math.max(-1, x / CORPO.raio)), u1 = Math.asin(Math.min(1, (x + coluna) / CORPO.raio)), s0 = (u0 - angulo) * CORPO.raio + l / 2, s1 = (u1 - angulo) * CORPO.raio + l / 2;
          if (s1 <= 0 || s0 >= l) continue;
          const de = Math.max(0, s0), ate = Math.min(l, s1), y = CORPO.cy - h / 2 - CORPO.queda * (1 - Math.cos((u0 + u1) / 2));
          arte.drawImage(logo, (de / l) * logo.width, 0, Math.max(0.5, ((ate - de) / l) * logo.width), logo.height, (MEIO + x) * k, y * k, coluna * k + 0.4, h * k);
        }
        arte.globalCompositeOperation = "destination-in"; arte.drawImage(area.canvas, 0, 0);
        peca.globalCompositeOperation = "multiply"; peca.globalAlpha = 1; peca.drawImage(arte.canvas, 0, 0);
      }
      const real = girando ? macio(t) : 0, sobe = 8.5 * 4 * real * (1 - real), lado = quadro.width / 2 + ((n - (quantas - 1) / 2) * ENTRE - MEIO - 6) * k;
      ctx.drawImage(peca.canvas, Math.round(lado), Math.round(quadro.height / 2 + ((n % 2) * 4 - 57 - sobe) * k));
      return Boolean(c.proxima);
    };
    const pintar = (agora: number) => {
      quadroPedido = 0;
      if (fotos.length < 3 || !roupas.length) return;
      ctx.clearRect(0, 0, quadro.width, quadro.height);
      let mexendo = false;
      for (const n of quantas === 3 ? [0, 2, 1] : [0, 1]) mexendo = pintarCaneca(n, agora) || mexendo;
      quadro.dataset.pronto = "";
      if (mexendo) pedir();
    };
    const pedir = () => { if (!quadroPedido) quadroPedido = requestAnimationFrame(pintar); };
    const trocar = () => {
      const agora = performance.now();
      canecas.forEach((c, n) => {
        const nova = roupas[(n + passo) % roupas.length];
        if (parado.matches) { c.roupa = nova; c.proxima = undefined; return; }
        if (c.proxima) c.roupa = c.proxima;
        c.proxima = nova; c.inicio = agora + n * ATRASO;
      });
      pedir();
    };
    let relogio = 0;
    const agendar = () => { clearInterval(relogio); relogio = window.setInterval(() => { if (visivel && !pausa && !document.hidden && !parado.matches && roupas.length) { passo++; trocar(); } }, ESPERA); };
    const medir = () => {
      const { width, height } = quadro.getBoundingClientRect(), dpr = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
      quantas = width < 520 ? 2 : 3;
      k = Math.min((width * dpr) / ((quantas - 1) * ENTRE + 132), (height * dpr) / 124);
      quadro.width = Math.round(width * dpr); quadro.height = Math.round(height * dpr);
      if (quadroPedido) { cancelAnimationFrame(quadroPedido); quadroPedido = 0; }
      pintar(performance.now());
    };
    const tamanho = new ResizeObserver(medir), olho = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; });
    tamanho.observe(quadro); olho.observe(quadro);
    Promise.all([enderecoDaFoto("estudio", "giro_caneca"), enderecoDaFoto("estudio", "giro_caneca_area"), enderecoDaFoto("prateleira", "larga-caneca-branca")].map(abrir)).then(f => { if (!fim) { fotos = f; pedir(); } }).catch(() => {});
    palco.current = {
      vestir(novas, girar) {
        const primeira = !roupas.length;
        roupas = novas;
        if (girar && !primeira) { trocar(); agendar(); return; }
        canecas.forEach((c, n) => { const r = roupas[(n + passo) % roupas.length]; if (c.proxima) c.proxima = r; else c.roupa = r; });
        pedir();
        if (primeira) agendar();
      },
      pausar(p) { pausa = p; },
    };
    return () => { fim = true; clearInterval(relogio); cancelAnimationFrame(quadroPedido); tamanho.disconnect(); olho.disconnect(); };
  }, []);

  useEffect(() => {
    if (!marca) return;
    let vale = true;
    const girar = ultimaVez.current !== vez;
    guardaRoupa(marca, cor).then(r => { if (vale) { ultimaVez.current = vez; palco.current?.vestir(r, girar); } }).catch(() => {});
    return () => { vale = false; };
  }, [marca, cor, vez]);

  return (
    <div className="pe-palco">
      <canvas ref={tela} role="img" aria-label="Canecas com a sua marca, girando" />
      <button type="button" className="pe-pausa" aria-label={pausado ? "Continuar a animação" : "Pausar a animação"} onClick={() => { palco.current?.pausar(!pausado); setPausado(!pausado); }}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">{pausado ? <path d="M8 5l11 7-11 7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}</svg>
      </button>
    </div>
  );
}
