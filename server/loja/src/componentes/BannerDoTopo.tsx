import { useEffect, useRef, useState } from "react";
import { enderecoDaFoto } from "../compartilhado";
import type { PaginaInicio } from "../tipos";
import { Icone } from "./Icone";

export function BannerDoTopo({ pagina }: { pagina: PaginaInicio }) {
  const slides = pagina.destaques;
  const total = slides.length;
  const [atual, setAtual] = useState(0);
  const [carregar, setCarregar] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [parado, setParado] = useState(false);
  const inicioDoToque = useRef<number | null>(null);
  const ir = (i: number) => setAtual((i + total) % total);
  useEffect(() => {
    const relogio = setTimeout(() => setCarregar(true), 1500);
    return () => clearTimeout(relogio);
  }, []);
  useEffect(() => {
    if (parado || pausado || total < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const relogio = setInterval(() => {
      if (!document.hidden) setAtual(a => (a + 1) % total);
    }, 6000);
    return () => clearInterval(relogio);
  }, [parado, pausado, total, atual]);
  return (
    <section
      className="banner"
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
            <picture>
              <source media="(max-width: 699px)" srcSet={enderecoDaFoto("estudio", `bannerM_${s.cena}`)} />
              <img src={enderecoDaFoto("estudio", `bannerD_${s.cena}`)} alt="" fetchPriority={i === 0 ? "high" : undefined} decoding="async" />
            </picture>
          ) : null}
          <div className="banner-texto">
            <h2 className="banner-titulo">{s.titulo}</h2>
            <p className="banner-frase">{s.frase}</p>
            <a className="botao banner-botao" href={s.link}>{s.botao}</a>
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
