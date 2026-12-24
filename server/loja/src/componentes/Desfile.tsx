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
const FRASES = ["para a mãe", "para o pai", "para a vó", "para a profe", "para o amor", "para a madrinha", "para o amigo", "para você"];
const PETALAS = [12, 38, 63, 88];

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
      <BordaRasgada className="desfile-topo" semente={29} cor="#F8E3DF" />
      <div className="desfile-janela" aria-hidden="true">
        <div className="desfile-trilho desfile-frases">
          {[0, 1].map(volta => <p key={volta}>{FRASES.map(f => <span key={f}>{f}<Florzinha tamanho={14} traco={1.8} /></span>)}</p>)}
        </div>
        {PETALAS.map((x, i) => <i key={x} className="desfile-petala" style={{ left: `${x}%`, "--i": i } as CSSProperties} />)}
        <div className="desfile-trilho desfile-pecas">
          {[0, 1].flatMap(volta => FILA.map(([peca, nome], i) => (
            <span key={`${volta}-${peca}`} className="desfile-lugar" style={{ "--i": i } as CSSProperties}>
              <span className="desfile-peca">
                <img src={`/img/prateleira/fita-${peca}.webp`} alt="" width={240} height={208} loading="lazy" decoding="async" style={borrao(`mini-${peca}`)} />
                {nome ? <NomeNaPeca peca={peca} nome={nome} /> : null}
              </span>
              <svg className="desfile-pingente" viewBox="0 0 24 34">
                <path d="M12 0V12" stroke="#A9763F" strokeWidth="1.6" /><circle cx="12" r="3.4" fill="#E9C27E" stroke="#7A4A1E" strokeWidth=".8" />
                {i % 2 ? <path d="M12 32C2 25 1 19 4 15.5S11 13.5 12 17.5C13 13.5 17 12 20 15.5S22 25 12 32Z" fill="#E5627F" stroke="#FFF3EA" strokeWidth="1.2" /> : (
                  <g transform="translate(12 22)">
                    {[0, 72, 144, 216, 288].map(a => <ellipse key={a} cy="-5.5" rx="4.2" ry="5.5" transform={`rotate(${a})`} fill={i % 4 ? "#F6C445" : "#FFFFFF"} stroke="#D98A6A" strokeWidth=".5" />)}
                    <circle r="2.6" fill={i % 4 ? "#9E4A18" : "#E9A32C"} />
                  </g>
                )}
              </svg>
            </span>
          )))}
        </div>
      </div>
      <BordaRasgada className="desfile-chao" semente={41} />
      <a className="desfile-placa" href="#mais-pedidas">
        <i className="pr-fio" />
        <span className="pr-placa"><i className="pr-papel" /><i className="pr-linha" /><i className="pr-ilhos" /><strong>Escolha a sua</strong><Icone nome="seta" tamanho={18} /></span>
      </a>
    </section>
  );
}
