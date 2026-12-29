import { useEffect, useRef, useState, type CSSProperties } from "react";
import { enderecoDaFoto } from "../compartilhado";
import { useDigitado } from "../estado/digitado";
import { useNome } from "../estado/nome";
import type { CanecaDoBanner, PaginaInicio } from "../tipos";
import { Icone } from "./Icone";
import { CanecaVestida } from "./TresPassos";

type Lugar = [centro: number, altura: number, chao: number];
interface PecaDaCena { foto: string; eixo: number; grande: Lugar; pequena?: Lugar; frente?: boolean; estampa?: string; nome?: string }

const CANECA = 0.3, MEIO = 0.367;
const CENAS: Record<string, PecaDaCena[]> = {
  grafite: [
    { foto: "banner_termica", eixo: MEIO, grande: [8, 108, 12], pequena: [19, 94, 16] },
    { foto: "recado_mosaico", eixo: CANECA, grande: [27, 106, 12] },
    { foto: "recado_laranja", eixo: CANECA, grande: [52, 118, 8], pequena: [57, 92, 11], frente: true },
    { foto: "fileira_marca", eixo: CANECA, grande: [82, 106, 12] },
  ],
  terra: [
    { foto: "recado_azul", eixo: CANECA, grande: [20, 106, 12], pequena: [34, 78, 18], estampa: "corrida", nome: "Rafael" },
    { foto: "recado_sol", eixo: CANECA, grande: [50, 118, 8], pequena: [57, 92, 11], frente: true, estampa: "sol", nome: "Júlia" },
    { foto: "recado_verde", eixo: CANECA, grande: [82, 106, 12], estampa: "brasilia-verde", nome: "Marcos" },
  ],
  ambar: [
    { foto: "banner_termica_escura", eixo: MEIO, grande: [6, 108, 12] },
    { foto: "banner_presente", eixo: MEIO, grande: [28, 114, 10], pequena: [25, 72, 18] },
    { foto: "recado_mosaico", eixo: CANECA, grande: [53, 118, 8], pequena: [57, 92, 11], frente: true },
    { foto: "banner_inox", eixo: 0.34, grande: [84, 106, 12] },
  ],
};
const TEMPO = 6500;

function Cena({ cena, ativa, primeira, caneca }: { cena: string; ativa: boolean; primeira: boolean; caneca: CanecaDoBanner | null }) {
  const nome = useNome();
  const escrito = useDigitado(nome || "Júlia", ativa && cena === "terra");
  return (
    <div className="banner-cena" aria-hidden="true">
      {(CENAS[cena] ?? []).map((p, i) => {
        const [x, h, b] = p.grande, [xm, hm, bm] = p.pequena ?? p.grande;
        const combinacao = p.estampa ? caneca?.combinacoes.find(c => c.estampa.id === p.estampa) : undefined;
        return (
          <span key={p.foto} className={`banner-peca${p.frente ? " na-frente" : ""}${p.pequena ? "" : " so-grande"}`} style={{ "--x": `${x}%`, "--h": `${h}%`, "--b": `${b}%`, "--xm": `${xm}%`, "--hm": `${hm}%`, "--bm": `${bm}%`, "--eixo": `${-p.eixo * 100}%`, "--vez": i } as CSSProperties}>
            {caneca && combinacao
              ? <CanecaVestida produto={caneca.produto} combinacao={combinacao} nome={p.frente ? escrito : p.nome ?? ""} tamanhos="420px" />
              : <img src={enderecoDaFoto("estudio", p.foto)} alt="" width={789} height={684} loading={p.pequena ? undefined : "lazy"} fetchPriority={primeira && p.frente ? "high" : undefined} decoding="async" />}
          </span>
        );
      })}
    </div>
  );
}

export function BannerDoTopo({ pagina }: { pagina: PaginaInicio }) {
  const slides = pagina.destaques;
  const total = slides.length;
  const [atual, setAtual] = useState(0);
  const [carregar, setCarregar] = useState(false);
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
    return () => clearTimeout(relogio);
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
            <Cena cena={s.cena} ativa={i === atual} primeira={i === 0} caneca={caneca} />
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
