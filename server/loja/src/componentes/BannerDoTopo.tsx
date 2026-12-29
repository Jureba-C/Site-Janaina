import { useEffect, useRef, useState, type CSSProperties } from "react";
import { enderecoDaFoto } from "../compartilhado";
import type { PaginaInicio } from "../tipos";
import { Icone } from "./Icone";

const TEMPO = 7000;

function Cena({ cena, ativa, primeira, anima }: { cena: string; ativa: boolean; primeira: boolean; anima: "D" | "M" | null }) {
  const filme = useRef<HTMLVideoElement>(null);
  const [rodando, setRodando] = useState(false);
  useEffect(() => {
    const video = filme.current;
    if (!video) return;
    if (!ativa) { const espera = setTimeout(() => { video.pause(); setRodando(false); }, 800); return () => clearTimeout(espera); }
    video.currentTime = 0;
    video.play().catch(() => setRodando(false));
  }, [ativa, anima]);
  return (
    <div className="banner-cena" aria-hidden="true">
      <picture>
        <source media="(max-width: 699px)" srcSet={enderecoDaFoto("estudio", `animaM_${cena}`)} />
        <img src={enderecoDaFoto("estudio", `animaD_${cena}`)} alt="" fetchPriority={primeira ? "high" : undefined} decoding="async" />
      </picture>
      {anima ? <video key={anima} ref={filme} className={rodando ? "rodando" : undefined} src={enderecoDaFoto("estudio", `anima${anima}_${cena}`).replace(".webp", ".mp4")} muted playsInline loop preload="auto" disablePictureInPicture tabIndex={-1} onPlaying={() => setRodando(true)} /> : null}
    </div>
  );
}

export function BannerDoTopo({ pagina }: { pagina: PaginaInicio }) {
  const slides = pagina.destaques;
  const total = slides.length;
  const [atual, setAtual] = useState(0);
  const [carregar, setCarregar] = useState(false);
  const [anima, setAnima] = useState<"D" | "M" | null>(null);
  const [pausado, setPausado] = useState(false);
  const [parado, setParado] = useState(false);
  const inicioDoToque = useRef<number | null>(null);
  const [trocou, setTrocou] = useState(false);
  const [correndo, setCorrendo] = useState(false);
  const ir = (i: number) => { setTrocou(true); setAtual((i + total) % total); };
  const caneca = pagina.canecaDoBanner;
  const doNome = caneca?.combinacoes.find(c => c.estampa.id === "sol");
  useEffect(() => {
    const relogio = setTimeout(() => setCarregar(true), 1500);
    const economia = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || economia?.saveData || /2g/.test(economia?.effectiveType ?? "")) return () => clearTimeout(relogio);
    const estreita = matchMedia("(max-width: 699px)");
    const escolher = () => setAnima(estreita.matches ? "M" : "D");
    escolher();
    estreita.addEventListener("change", escolher);
    return () => { clearTimeout(relogio); estreita.removeEventListener("change", escolher); };
  }, []);
  useEffect(() => {
    if (parado || pausado || total < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setCorrendo(true);
    const relogio = setInterval(() => {
      if (document.hidden) return;
      setTrocou(true);
      setAtual(a => (a + 1) % total);
    }, TEMPO);
    return () => { clearInterval(relogio); setCorrendo(false); };
  }, [parado, pausado, total, atual]);
  return (
    <section
      className={`banner${trocou ? " trocou" : ""}${correndo ? " correndo" : ""}`}
      style={{ "--tempo": `${TEMPO}ms` } as CSSProperties}
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setParado(true)}
      onTouchStart={e => { inicioDoToque.current = e.touches[0].clientX; setPausado(true); }}
      onTouchEnd={e => {
        const dx = e.changedTouches[0].clientX - (inicioDoToque.current ?? e.changedTouches[0].clientX);
        if (Math.abs(dx) > 40) { ir(atual + (dx < 0 ? 1 : -1)); setParado(true); }
        inicioDoToque.current = null;
        setPausado(false);
      }}
    >
      <h1 className="visualmente-oculto">Arte Canecas: canecas e brindes personalizados em Brasília</h1>
      {slides.map((s, i) => (
        <article key={s.cena} className={`banner-slide${i === atual ? " ativo" : ""}`} data-cena={s.cena} aria-roledescription="slide" aria-label={`${i + 1} de ${total}`} inert={i !== atual}>
          {i === 0 || carregar ? (
            <Cena cena={s.cena} ativa={i === atual} primeira={i === 0} anima={i === atual || (carregar && i === (atual + 1) % total) ? anima : null} />
          ) : null}
          <div className="banner-texto">
            <h2 className="banner-titulo">{s.titulo}</h2>
            <p className="banner-frase">{s.frase}</p>
            <a className="botao banner-botao" href={s.cena === "terra" && caneca && doNome ? `${caneca.produto.endereco}?cor=${doNome.cor.id}&estampa=${doNome.estampa.id}` : s.link}>{s.botao}<Icone nome="setaDireita" tamanho={18} traco={2.2} /></a>
          </div>
        </article>
      ))}
      {total > 1 ? (
        <div className="banner-pontos">
          <button type="button" className="banner-seta" onClick={() => ir(atual - 1)} aria-label="Destaque anterior"><Icone nome="setaEsquerda" tamanho={20} traco={2} /></button>
          {slides.map((s, i) => (
            <button key={s.cena} type="button" className="banner-ponto" aria-label={`Destaque ${i + 1} de ${total}`} aria-current={i === atual} onClick={() => ir(i)} />
          ))}
          <button type="button" className="banner-seta" onClick={() => ir(atual + 1)} aria-label="Próximo destaque"><Icone nome="setaDireita" tamanho={20} traco={2} /></button>
        </div>
      ) : null}
    </section>
  );
}
