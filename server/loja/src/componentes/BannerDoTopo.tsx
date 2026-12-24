import { useDeferredValue, useEffect, useId, useRef, useState } from "react";
import { pecaEm3d } from "../compartilhado";
import { borrao } from "../estado/borrao";
import { useNome } from "../estado/nome";
import type { CanecaDoBanner, FotoDestaque, PaginaInicio } from "../tipos";
import { CampoNome } from "./CampoNome";
import { Foto } from "./Foto";
import { Icone } from "./Icone";
import { Florzinha } from "./Marca";
import { LugarNaCena, NomeNaPeca } from "./Peca3d";

function SeloFeitoAMao() {
  const id = `selo-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg className="banner-selo" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs><path id={id} d="M60 60m-42 0a42 42 0 1 1 84 0a42 42 0 1 1 -84 0" /></defs>
      <circle cx="60" cy="60" r="58" fill="#FFFCF8" />
      <circle cx="60" cy="60" r="53" fill="none" stroke="#9E4A18" strokeWidth="1.2" strokeDasharray="3 3" />
      <g className="selo-giro"><text fontSize="11" fontWeight="600" letterSpacing="1.5" fill="#9E4A18"><textPath href={`#${id}`} textLength="258">FEITO À MÃO · EM BRASÍLIA ·</textPath></text></g>
      <g transform="translate(44 44)"><Florzinha tamanho={32} cor="#CD7031" traco={1.4} /></g>
    </svg>
  );
}

function CenaDoSlide({ slide, nome, primeira, perto, pecaDaFrente }: { slide: FotoDestaque; nome: string; primeira: boolean; perto: boolean; pecaDaFrente?: string }) {
  const texto = nome || slide.exemplo;
  const ultima = slide.pecas.length - 1;
  const corPedida = pecaDaFrente && pecaDaFrente !== slide.pecas[ultima].peca ? `_${pecaDaFrente}` : "";
  const [cor, setCor] = useState(corPedida);
  useEffect(() => {
    if (corPedida === cor) return;
    let atual = true;
    const imagem = new Image();
    imagem.src = `/img/prateleira/${window.matchMedia("(max-width: 599px)").matches ? "bannerC" : "bannerD"}_${slide.parede}${corPedida}.webp`;
    void imagem.decode().catch(() => {}).then(() => { if (atual) setCor(corPedida); });
    return () => { atual = false; };
  }, [corPedida]);
  return (
    <>
      <picture>
        <source media="(max-width: 599px)" srcSet={`/img/prateleira/bannerC_${slide.parede}${cor}.webp`} />
        <img className="cena-fundo" src={`/img/prateleira/bannerD_${slide.parede}${cor}.webp`} alt="" fetchPriority={primeira ? "high" : undefined} loading={perto ? "eager" : "lazy"} decoding="async" data-corte={599} style={borrao(`bannerD_${slide.parede}${cor}`, `bannerC_${slide.parede}${cor}`)} />
      </picture>
      <figure className="banner-foto" aria-hidden="true">
        <i />
        <Foto src={slide.src} alt="" sizes="(max-width: 599px) 24vw, 160px" largura={198} altura={220} />
        <figcaption className="cursiva">{slide.legenda}</figcaption>
      </figure>
      {texto ? slide.pecas.map(({ peca, larga, estreita }, i) => {
        const mostrada = i === ultima && pecaDaFrente ? pecaDaFrente : peca;
        return <LugarNaCena key={i} peca={mostrada} cena="bannerD" em={larga ?? estreita} noCelular={{ cena: "bannerC", em: estreita }} classe={larga ? undefined : "so-no-celular"}><NomeNaPeca peca={mostrada} nome={texto} /></LugarNaCena>;
      }) : null}
    </>
  );
}

function CriarDoBanner({ slide, caneca, idDaCor, aoEscolherCor }: { slide: FotoDestaque; caneca: CanecaDoBanner; idDaCor: string; aoEscolherCor: (id: string) => void }) {
  const cor = caneca.cores.find(c => c.id === idDaCor);
  return (
    <div className="banner-acao">
      <CampoNome id="nome-do-banner" exemplo="Seu nome" />
      <a className="botao botao-cheio banner-botao" href={cor ? `${caneca.produto.endereco}?cor=${cor.id}` : caneca.produto.endereco}>
        {slide.botao}<Icone nome="setaDireita" tamanho={18} traco={2} />
      </a>
      {caneca.cores.length > 1 ? (
        <div className="bolinhas banner-cores" role="radiogroup" aria-labelledby="cor-da-alca">
          <span id="cor-da-alca">Cor da alça</span>
          {caneca.cores.map(c => (
            <input key={c.id} type="radio" name="cor-do-banner" value={c.id} checked={c.id === idDaCor} aria-label={c.nome} style={{ ["--cor" as string]: c.hex }} onChange={() => aoEscolherCor(c.id)} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function canecaDaCor(caneca: CanecaDoBanner | null, idDaCor: string): string | undefined {
  const cor = caneca?.cores.find(c => c.id === idDaCor);
  return cor ? pecaEm3d({ nome: "", molde: "caneca", formato: "", corPeca: "#FFFFFF", corAlca: cor.hex }) ?? undefined : undefined;
}

export function BannerDoTopo({ pagina }: { pagina: PaginaInicio }) {
  const slides = pagina.destaques;
  const caneca = pagina.canecaDoBanner;
  const nome = useDeferredValue(useNome());
  const [idDaCor, setIdDaCor] = useState(caneca?.cores[0]?.id ?? "");
  const total = slides.length;
  const [atual, setAtual] = useState(0);
  const [carregar, setCarregar] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [parado, setParado] = useState(false);
  const inicioDoToque = useRef<number | null>(null);
  useEffect(() => {
    const relogio = setTimeout(() => setCarregar(true), 1500);
    return () => clearTimeout(relogio);
  }, []);
  useEffect(() => {
    if (parado || pausado || total < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const relogio = setInterval(() => {
      if (!document.hidden) setAtual(i => (i + 1) % total);
    }, atual === 0 && caneca ? 10000 : 5000);
    return () => clearInterval(relogio);
  }, [parado, pausado, total, atual, caneca]);
  const ir = (i: number) => setAtual((i + total) % total);
  return (
    <section
      className="banner envolve"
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
      <h1 className="visualmente-oculto">Arte Canecas: presentes que marcam, feitos à mão em Brasília</h1>
      <div className="banner-vista">
        <div className="banner-trilho" style={{ transform: `translateX(-${atual * 100}%)` }}>
          {slides.map((s, i) => (
            <article
              key={s.link}
              className={`banner-slide${i === atual ? " ativo" : ""}${i === 0 && caneca ? " banner-nome" : ""}`}
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${total}`}
              inert={i !== atual}
            >
              <CenaDoSlide slide={s} nome={nome} primeira={i === 0} perto={i === 0 || (carregar && [0, 1, total - 1].includes((i - atual + total) % total))} pecaDaFrente={i === 0 ? canecaDaCor(caneca, idDaCor) : undefined} />
              <div className="banner-texto">
                <h2 className="banner-titulo">{s.titulo}</h2>
                <p className="cursiva banner-frase">{s.frase}</p>
              </div>
              {i === 0 && caneca ? (
                <CriarDoBanner slide={s} caneca={caneca} idDaCor={idDaCor} aoEscolherCor={setIdDaCor} />
              ) : (
                <div className={`banner-acao banner-so-botao${s.titulo.length < 18 ? " banner-curto" : ""}`}>
                  <a className="botao botao-cheio banner-botao" href={s.link}>
                    {s.botao}<Icone nome="setaDireita" tamanho={18} traco={2} />
                  </a>
                </div>
              )}
            </article>
          ))}
        </div>
        <SeloFeitoAMao />
        {total > 1 ? (
          <>
            <button type="button" className="banner-seta banner-seta-antes" onClick={() => ir(atual - 1)} aria-label="Destaque anterior"><Icone nome="setaEsquerda" tamanho={20} traco={2} /></button>
            <button type="button" className="banner-seta banner-seta-depois" onClick={() => ir(atual + 1)} aria-label="Próximo destaque"><Icone nome="setaDireita" tamanho={20} traco={2} /></button>
            <div className="banner-pontos">
              {slides.map((s, i) => (
                <button key={s.link} type="button" className={i === atual ? "ativo" : undefined} aria-label={`Destaque ${i + 1} de ${total}`} aria-current={i === atual} onClick={() => ir(i)} />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
