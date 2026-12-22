import { useEffect, useId, useRef, useState } from "react";
import { useNome } from "../estado/nome";
import type { CanecaDoBanner, FotoDestaque, PaginaInicio } from "../tipos";
import { CampoNome } from "./CampoNome";
import { IlustracaoDaPeca } from "./CartaoProduto";
import { Folhas, RamoDeIpe } from "./Enfeites";
import { Foto } from "./Foto";
import { Icone } from "./Icone";
import { Florzinha } from "./Marca";

const GIROS = [-2, 1.5, -1, 2, -1.5];

const FUNDOS_DO_BANNER = ["#F4E9DD", "#F6E1DE", "#EFE2D3", "#F1E6DA", "#F6E1DE"];

const FLORES_DO_BANNER = ["#DFA1AC", "#CD7031", "#E9B824", "#DFA1AC"];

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

function SlideDoNome({ destaque, caneca, idDaCor, aoEscolherCor }: { destaque: FotoDestaque; caneca: CanecaDoBanner; idDaCor: string; aoEscolherCor: (id: string) => void }) {
  const nome = useNome();
  const cor = caneca.cores.find(c => c.id === idDaCor);
  const produto = cor ? { ...caneca.produto, corAlca: cor.hex } : caneca.produto;
  const legenda = nome ? `feita para ${nome}` : "feita para você";
  return (
    <>
      <div className="banner-texto">
        <h2 className="banner-titulo">{destaque.titulo}</h2>
        <p className="cursiva banner-frase">{destaque.frase}</p>
      </div>
      <div className="banner-colagem">
        <span className="banner-arco" aria-hidden="true" />
        <RamoDeIpe className="banner-ramo" />
        <Folhas className="banner-folhas" />
        {caneca.totalDeCores > 1 && destaque.src ? (
          <div className="banner-atras" aria-hidden="true">
            <Foto src={destaque.src} alt="" sizes="216px" largura={198} altura={211} />
            <span className="cursiva">{caneca.totalDeCores} cores</span>
          </div>
        ) : null}
        <figure className="banner-polaroide" style={{ ["--giro" as string]: "3deg" }}>
          <span className="banner-fita" aria-hidden="true" />
          <span className="banner-peca"><IlustracaoDaPeca produto={produto} rotulo={`${produto.nome}${nome ? ` com o nome ${nome}` : ""}`} nome={nome} /></span>
          <figcaption className={`cursiva${legenda.length > 24 ? " legenda-longa" : ""}`}>{legenda}</figcaption>
        </figure>
        <SeloFeitoAMao />
      </div>
      <div className="banner-criar">
        <div className="banner-campo">
          <CampoNome id="nome-do-banner" />
          <a className="botao botao-cheio banner-botao" href={cor ? `${produto.endereco}?cor=${cor.id}` : produto.endereco}>
            {destaque.botao}<Icone nome="setaDireita" tamanho={18} traco={2} />
          </a>
        </div>
        {caneca.cores.length > 1 ? (
          <div className="banner-cores" role="radiogroup" aria-labelledby="cor-da-alca">
            <span id="cor-da-alca">Cor da alça</span>
            {caneca.cores.map(c => (
              <input key={c.id} type="radio" name="cor-do-banner" value={c.id} checked={c.id === idDaCor} aria-label={c.nome} style={{ ["--cor" as string]: c.hex }} onChange={() => aoEscolherCor(c.id)} />
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}

export function BannerDoTopo({ pagina }: { pagina: PaginaInicio }) {
  const slides = pagina.destaques;
  const caneca = pagina.canecaDoBanner;
  const nome = useNome();
  const [idDaCor, setIdDaCor] = useState(caneca?.cores[0]?.id ?? "");
  const total = slides.length;
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [parado, setParado] = useState(false);
  const inicioDoToque = useRef<number | null>(null);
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
              style={{ ["--fundo" as string]: FUNDOS_DO_BANNER[i % FUNDOS_DO_BANNER.length] }}
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${total}`}
              inert={i !== atual}
            >
              {i === 0 && caneca ? (
                <SlideDoNome destaque={s} caneca={caneca} idDaCor={idDaCor} aoEscolherCor={setIdDaCor} />
              ) : (
                <>
                  <div className="banner-texto">
                    <h2 className="banner-titulo">{s.titulo || s.legenda}</h2>
                    {s.frase ? <p className="cursiva banner-frase">{s.frase}</p> : null}
                    <a className="botao botao-cheio banner-botao" href={s.link || "/categoria/canecas"}>
                      {s.botao || "Ver mais"}<Icone nome="setaDireita" tamanho={18} traco={2} />
                    </a>
                  </div>
                  <div className="banner-colagem">
                    <span className="banner-arco" aria-hidden="true" />
                    <RamoDeIpe className="banner-ramo" />
                    <Folhas className="banner-folhas" />
                    <figure className="banner-polaroide" style={{ ["--giro" as string]: `${GIROS[i % GIROS.length] * 1.6}deg` }}>
                      <span className="banner-fita" aria-hidden="true" />
                      {s.peca ? <span className="banner-peca"><IlustracaoDaPeca produto={s.peca} rotulo={s.alt} nome={nome} /></span> : s.src ? <Foto src={s.src} alt={s.alt} sizes="(max-width: 760px) 170px, 296px" largura={296} altura={300} className="banner-imagem" /> : null}
                      <figcaption className="cursiva">{s.legenda}</figcaption>
                    </figure>
                    <SeloFeitoAMao />
                  </div>
                </>
              )}
              {FLORES_DO_BANNER.map((cor, k) => (
                <span key={k} className={`banner-flor banner-flor-${k + 1}`} aria-hidden="true"><Florzinha tamanho={28} cor={cor} traco={1.3} /></span>
              ))}
            </article>
          ))}
        </div>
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
