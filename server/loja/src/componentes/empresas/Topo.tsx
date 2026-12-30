import { useEffect, useRef, useState, type ReactNode } from "react";
import { enderecoDaFoto } from "../../compartilhado";
import { movimentoReduzido } from "../../estado/revelar";
import { pintarLugar, TOPO } from "./cenas";
import type { Marca } from "./marca";
import { criarRevelador, type Revelador, type Vaga } from "./revelador";

const DURA = 1.9, ATRASO = 0.9, FIM = 3.77, ESPERA = 8500, POR_SEGUNDO = 30, GIRAM = [0, 2, 3];
const macio = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10); };
const voltaEm = (t: number, n: number) => GIRAM.includes(n) ? macio((t - GIRAM.indexOf(n) * ATRASO) / DURA) : macio((t - 0.3) / 0.9);

const semAnimacao = () => movimentoReduzido() || Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);

export function Topo({ marca, cor, vez, personalizada, children }: { marca: Marca | null; cor: string; vez: number; personalizada: boolean; children: ReactNode }) {
  const tela = useRef<HTMLCanvasElement>(null), filme = useRef<HTMLVideoElement>(null), motor = useRef<{ vestir: (m: Marca, c: string, volta: number, girar: boolean) => Promise<void> } | null>(null), antes = useRef("");
  const [volta, setVolta] = useState(0), [pausado, setPausado] = useState(false);

  useEffect(() => {
    const quadro = tela.current!, video = filme.current!;
    let vagas: Vaga[] = [], pedido = 0, chamada = 0, vale = true, inicio = 0, comFilme = false, instante = 0, cena: Parameters<Revelador["revelar"]>[0] | undefined;
    const r = criarRevelador(quadro, () => { r!.abrirCena("topo").then(c => { cena = c; pintar(); }).catch(() => {}); });
    if (!r) return;
    const pintar = () => {
      pedido = 0;
      if (!cena || !vagas.length || !vale) return;
      const trocando = vagas.some(v => v.proxima);
      let t = !trocando ? 0 : comFilme ? instante : (performance.now() - inicio) / 1000;
      const acabou = trocando && (t >= FIM - 0.05 || comFilme && video.ended);
      if (acabou) { vagas = vagas.map(({ atual, proxima, modo }) => ({ atual: proxima ?? atual, modo })); t = 0; video.pause(); }
      const vivo = trocando && !acabou, largura = Math.min(2000, Math.max(quadro.clientWidth, quadro.clientHeight / cena.proporcao) * Math.min(2, devicePixelRatio || 1));
      r.revelar(cena, largura, {
        vagas, filme: comFilme ? video : undefined, misto: vivo && comFilme ? Math.min(1, t / 0.07, Math.max(0, (FIM - 0.05 - t) / 0.07)) : 0,
        voltas: vagas.map((_, n) => vivo ? voltaEm(t, n) : 0), passos: vagas.map((_, n) => vivo ? voltaEm(t + 1 / 120, n) - voltaEm(t - 1 / 120, n) : 0),
      });
      quadro.dataset.pronta = "";
      if (vivo) pedir();
    };
    const seguir = (_: number, { mediaTime }: { mediaTime: number }) => { instante = Math.round(mediaTime * POR_SEGUNDO) / POR_SEGUNDO; if (vale) { pedir(); video.requestVideoFrameCallback(seguir); } };
    const pedir = () => { if (!pedido) pedido = requestAnimationFrame(pintar); };
    const vestir = async (m: Marca, c: string, volta: number, girar: boolean) => {
      const minha = ++chamada;
      const [aberta, artes] = await Promise.all([r.abrirCena("topo"), Promise.all(TOPO.map(([peca, ...lista]) => pintarLugar(m, c, [peca, lista[volta % lista.length]])))]);
      if (!vale || minha !== chamada) return;
      cena = aberta;
      const quietas = vagas.map(v => v.proxima ?? v.atual);
      if (!girar || !quietas.length || semAnimacao()) { video.pause(); vagas = artes.map((atual, n) => ({ atual, modo: TOPO[n][0] === "cor" ? "tinta" : "fundir" })); pedir(); return; }
      comFilme = false;
      if (video.readyState >= 3) {
        video.currentTime = instante = 0;
        comFilme = await video.play().then(() => true, () => false);
        if (!vale || minha !== chamada) return;
      }
      inicio = performance.now();
      vagas = artes.map((proxima, n) => ({ atual: quietas[n], proxima: proxima === quietas[n] ? undefined : proxima, modo: TOPO[n][0] === "cor" ? "tinta" : comFilme && GIRAM.includes(n) ? "girar" : "fundir" }));
      if (comFilme) vagas = vagas.map((v, n) => GIRAM.includes(n) ? { ...v, proxima: v.proxima ?? v.atual } : v);
      pedir();
    };
    motor.current = { vestir };
    if ("requestVideoFrameCallback" in video) video.requestVideoFrameCallback(seguir);
    const tamanho = new ResizeObserver(pedir);
    tamanho.observe(quadro);
    if ("requestVideoFrameCallback" in video && !semAnimacao()) { video.src = enderecoDaFoto("empresas", "topo-giro").replace(".webp", ".mp4"); video.load(); }
    return () => { vale = false; cancelAnimationFrame(pedido); tamanho.disconnect(); video.pause(); };
  }, []);

  useEffect(() => {
    if (!marca) return;
    if (!personalizada && semAnimacao() && !antes.current) return;
    const chave = `${vez}|${volta}`, girar = antes.current !== chave && antes.current !== "";
    antes.current = chave;
    motor.current?.vestir(marca, cor, volta, girar).catch(() => {});
  }, [marca, cor, volta, vez, personalizada]);

  useEffect(() => {
    if (pausado || !marca || semAnimacao()) return;
    let visivel = true;
    const olho = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; });
    olho.observe(tela.current!);
    const relogio = setInterval(() => { if (visivel && !document.hidden) setVolta(v => v + 1); }, ESPERA);
    return () => { clearInterval(relogio); olho.disconnect(); };
  }, [pausado, marca, vez]);

  return (
    <section className="pe-topo">
      <div className="pe-palco">
        <img src={enderecoDaFoto("empresas", "topo-marca")} srcSet={`${enderecoDaFoto("empresas", "topo-marca-m")} 1300w, ${enderecoDaFoto("empresas", "topo-marca")} 2000w`} sizes="(max-width: 1099px) 171vw, 100vw" alt="Canecas, garrafas e caixa de presente com a marca da empresa" width={2000} height={880} fetchPriority="high" decoding="async" />
        <canvas ref={tela} aria-hidden="true" />
        <video ref={filme} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
        <button type="button" className="pe-pausa" aria-label={pausado ? "Continuar a animação" : "Pausar a animação"} onClick={() => setPausado(!pausado)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">{pausado ? <path d="M8 5l11 7-11 7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}</svg>
        </button>
      </div>
      <div className="pe-topo-dentro">{children}</div>
    </section>
  );
}
