import { useEffect, useRef, useState, type CSSProperties } from "react";
import { enderecoDaFoto } from "../compartilhado";
import type { PaginaInicio } from "../tipos";
import { Icone } from "./Icone";
import { carregou } from "../estado/carregou";

const TEMPO = 5000;
const INTERNET_LENTA = 8000;
const TROCAS = [4.5, 8.75, 13.65];
const ENTRADAS = [0, 5.2, 9.1];
const DESCANSOS = [3.85, 8.35, 12.9];

export function BannerDoTopo({ pagina }: { pagina: PaginaInicio }) {
  const slides = pagina.destaques;
  const total = slides.length;
  const [atual, setAtual] = useState(0);
  const [carregar, setCarregar] = useState(false);
  const [anima, setAnima] = useState<"D" | "M" | null>(null);
  const [rodando, setRodando] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [parado, setParado] = useState(false);
  const [quieto, setQuieto] = useState(false);
  const [trocou, setTrocou] = useState(false);
  const filme = useRef<HTMLVideoElement>(null);
  const inicioDoToque = useRef<number | null>(null);
  const caneca = pagina.canecaDoBanner;
  const doNome = caneca?.combinacoes.find(c => c.estampa.id === "sol");
  const correndo = !parado && !pausado && !quieto;
  const ir = (i: number) => {
    const destino = (i + total) % total;
    setCarregar(true);
    setParado(true);
    setQuieto(false);
    setTrocou(true);
    setAtual(destino);
    if (filme.current) { setRodando(false); filme.current.currentTime = ENTRADAS[destino]; filme.current.play().catch(() => {}); }
  };
  useEffect(() => {
    const relogio = setTimeout(() => setCarregar(true), 1500);
    let saiu = false;
    const economia = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || economia?.saveData || /2g|3g/.test(economia?.effectiveType ?? "")) return () => clearTimeout(relogio);
    const estreita = matchMedia("(max-width: 699px)");
    const escolher = () => { setRodando(false); setAtual(0); setAnima(estreita.matches ? "M" : "D"); };
    void carregou().then(() => {
      if (saiu || performance.now() > INTERNET_LENTA) return;
      escolher();
      estreita.addEventListener("change", escolher);
    });
    return () => { saiu = true; clearTimeout(relogio); estreita.removeEventListener("change", escolher); };
  }, []);
  useEffect(() => {
    if (rodando || !correndo || total < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const relogio = setInterval(() => {
      if (document.hidden) return;
      setTrocou(true);
      setAtual(a => (a + 1) % total);
    }, TEMPO);
    return () => clearInterval(relogio);
  }, [rodando, correndo, total, atual]);
  useEffect(() => {
    const video = filme.current;
    if (!video || !rodando) return;
    if (quieto) { video.pause(); return; }
    if (correndo) video.play().catch(() => {});
    const relogio = setInterval(() => {
      const agora = video.currentTime;
      const cena = TROCAS.filter(t => agora >= t).length % total;
      if (!correndo && agora >= DESCANSOS[atual] && agora < DESCANSOS[atual] + 0.3) { video.pause(); return; }
      if (cena !== atual) { setTrocou(true); setAtual(cena); }
    }, 60);
    return () => clearInterval(relogio);
  }, [rodando, correndo, quieto, atual, total]);
  return (
    <section
      className={`banner${trocou ? " trocou" : ""}${correndo && rodando ? " correndo" : ""}${rodando ? " filmando" : ""}`}
      style={{ "--tempo": `${TEMPO}ms` } as CSSProperties}
      data-cena={slides[atual]?.cena}
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={e => { if (e.target.matches(":focus-visible")) setParado(true); }}
      onTouchStart={e => { inicioDoToque.current = e.touches[0].clientX; setPausado(true); }}
      onTouchEnd={e => {
        const dx = e.changedTouches[0].clientX - (inicioDoToque.current ?? e.changedTouches[0].clientX);
        if (Math.abs(dx) > 40) ir(atual + (dx < 0 ? 1 : -1));
        inicioDoToque.current = null;
        setPausado(false);
      }}
    >
      <h1 className="visualmente-oculto">Arte Canecas: canecas e brindes personalizados em Brasília</h1>
      <div className="banner-cena" aria-hidden="true">
        {slides.map((s, i) => i === 0 || carregar ? (
          <picture key={s.cena} className={i === atual ? "ativa" : undefined}>
            <source media="(max-width: 699px)" srcSet={enderecoDaFoto("estudio", `animaM_${s.cena}`)} />
            <img src={enderecoDaFoto("estudio", `animaD_${s.cena}`)} alt="" fetchPriority={i === 0 ? "high" : undefined} decoding="async" />
          </picture>
        ) : null)}
        {anima ? <video key={anima} ref={filme} src={enderecoDaFoto("estudio", `anima${anima}_historia`).replace(".webp", ".mp4")} autoPlay muted playsInline loop preload="auto" disablePictureInPicture tabIndex={-1} onPlaying={() => setRodando(true)} onSeeked={() => setRodando(true)} /> : null}
      </div>
      {slides.map((s, i) => (
        <article key={s.cena} className={`banner-slide${i === atual ? " ativo" : ""}`} data-cena={s.cena} aria-roledescription="slide" aria-label={`${i + 1} de ${total}`} inert={i !== atual}>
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
          {anima ? (
            <button type="button" className="banner-pausa" aria-label={quieto || parado ? "Continuar a animação" : "Pausar a animação"} onClick={() => { setQuieto(!quieto && !parado); setParado(false); }}>
              <svg viewBox="0 0 12 12" width="11" height="11" fill="currentColor" aria-hidden="true"><path d={quieto || parado ? "M2.5 1v10l8-5z" : "M2 1h3v10H2zM7 1h3v10H7z"} /></svg>
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
