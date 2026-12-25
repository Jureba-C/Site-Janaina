import { useEffect, useRef, type CSSProperties } from "react";
import { borrao } from "../estado/borrao";
import { movimentoReduzido } from "../estado/revelar";
import { Icone } from "./Icone";
import { Florzinha } from "./Marca";
import { BordaRasgada } from "./Enfeites";
import { NomeNaPeca } from "./Peca3d";

const FILA: [string, string][] = [
  ["caneca-rosa", "Marina"], ["garrafa-rosa", "Bia"], ["xicara-rosa", "Vó"], ["ipe-amarelo", ""], ["chopp", "Pai"], ["azulejo", "Ana"],
  ["coracao-vermelha", "Amor"], ["termico", "Rafa"], ["presente", ""], ["torre", "Nós"], ["infantil", "Theo"], ["botton", "Profe"],
  ["colher-reta-verde", "Duda"], ["copo", "João"], ["buque", ""], ["esmaltada-verde", "Pedro"], ["chaveiro", "Lia"], ["whisky", "Vô"],
  ["cheia-azul", "Mãe"], ["ipe-rosa", ""],
];
const FRASES: [string, string][] = [
  ["para a mãe", "dia-das-maes"], ["para o pai", "dia-dos-pais"], ["para a vó", "xicaras-e-kits"], ["para a profe", "professores"],
  ["para o amor", "namorados"], ["para a madrinha", "padrinhos"], ["para o amigo", "vidros-e-copos"], ["para você", "canecas"],
];
const PETALAS = [12, 38, 63, 88];
const PAPEIS = ["rosa", "creme", "salvia", "azul", "caramelo"];

export function Desfile() {
  const faixa = useRef<HTMLElement>(null);

  useEffect(() => {
    const alvo = faixa.current;
    if (!alvo || movimentoReduzido()) return;
    let antes = scrollY, ritmo = 1, quadro = 0;
    const trilhos = [...alvo.querySelectorAll(".desfile-trilho")].flatMap(t => t.getAnimations());
    const acalmar = () => {
      ritmo += (1 - ritmo) * 0.06;
      if (ritmo < 1.02) ritmo = 1;
      trilhos.forEach(a => { a.playbackRate = ritmo; });
      quadro = ritmo > 1 ? requestAnimationFrame(acalmar) : 0;
    };
    const aoRolar = () => {
      ritmo = Math.min(7, Math.max(ritmo, 1 + Math.abs(scrollY - antes) / 9));
      antes = scrollY;
      quadro ||= requestAnimationFrame(acalmar);
    };
    const olho = new IntersectionObserver(([visto]) => {
      alvo.dataset.vendo = String(visto.isIntersecting);
      removeEventListener("scroll", aoRolar);
      antes = scrollY;
      if (visto.isIntersecting) addEventListener("scroll", aoRolar, { passive: true });
    });
    olho.observe(alvo);
    return () => { olho.disconnect(); removeEventListener("scroll", aoRolar); cancelAnimationFrame(quadro); };
  }, []);

  return (
    <section className="desfile" ref={faixa} aria-label="Escolha a sua">
      <div className="desfile-papeis" aria-hidden="true">
        <BordaRasgada className="desfile-topo desfile-sombra" semente={29} cor="#EBD3C2" />
        {PAPEIS.map(p => <div key={p} className={`desfile-papel papel-${p}`}><BordaRasgada className="desfile-topo" semente={29} cor="currentColor" /></div>)}
      </div>
      <div className="desfile-janela" aria-hidden="true">
        <div className="desfile-trilho desfile-frases">
          {[0, 1].map(volta => <p key={volta}>{FRASES.map(([frase, slug]) => <span key={frase}><a href={`/categoria/${slug}`} tabIndex={-1}>{frase}</a><Florzinha tamanho={14} traco={1.8} /></span>)}</p>)}
        </div>
        {PETALAS.map((x, i) => <i key={x} className="desfile-petala" style={{ left: `${x}%`, "--i": i } as CSSProperties} />)}
        <div className="desfile-trilho desfile-pecas">
          {PAPEIS.map(p => <i key={p} className={`desfile-flores papel-${p}`} style={{ backgroundImage: `url(/img/prateleira/flor_${p}.webp)` }} />)}
          {[0, 1].flatMap(volta => FILA.map(([peca, nome], i) => (
            <span key={`${volta}-${peca}`} className="desfile-lugar" style={{ "--i": i } as CSSProperties}>
              <span className="desfile-peca">
                <img src={`/img/prateleira/fita-${peca}.webp`} alt="" width={240} height={208} loading="lazy" decoding="async" style={borrao(`mini-${peca}`)} />
                {nome ? <NomeNaPeca peca={peca} nome={nome} /> : null}
              </span>
            </span>
          )))}
        </div>
      </div>
      <BordaRasgada className="desfile-chao" semente={41} />
      <a className="desfile-placa" href="#mais-pedidas">
        {PAPEIS.map(p => (
          <span key={p} className={`desfile-galhos papel-${p}`}>
            {["galho-antes", "galho-depois"].map(lado => <img key={lado} className={lado} src={`/img/prateleira/galho_${p}.webp`} alt="" width={420} height={285} loading="lazy" fetchPriority="low" decoding="async" style={borrao(`galho_${p}`)} />)}
          </span>
        ))}
        <i className="pr-fio" />
        <span className="pr-placa"><i className="pr-papel" /><i className="pr-linha" /><i className="pr-ilhos" /><strong>Escolha a sua</strong><Icone nome="seta" tamanho={18} /></span>
      </a>
    </section>
  );
}
