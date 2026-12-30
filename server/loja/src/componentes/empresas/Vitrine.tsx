import { useEffect, useRef } from "react";
import { enderecoDaFoto } from "../../compartilhado";
import { arteDaMarca, type Arte } from "./artes";
import { marcaDoNome, type Marca } from "./marca";
import { criarRevelador, type Revelador } from "./revelador";

export const CORES = [["Azul", "#1450B4"], ["Verde", "#17493A"], ["Laranja", "#E9682B"], ["Vinho", "#8F1D2C"], ["Amarelo", "#F0A93B"], ["Preto", "#1E1E20"]];
const LUGARES: [Arte, number, boolean][] = [["mosaico", 0.3465, true], ["lisa", 0.3465, true], ["logoClaro", 0.3465, true], ["logo", 0.453, true], ["faixa", 0.3465, true], ["lisa", 1, false]];
const ESTREITA = "(max-width: 859px)";

let comum: Revelador | null | undefined, folha: HTMLCanvasElement, repintar = () => {}, semNome: Promise<Marca | null> | undefined;
const revelador = () => comum === undefined ? comum = criarRevelador(folha = document.createElement("canvas"), () => repintar()) : comum;

export function Vitrine({ marca, cor, aoPintar }: { marca: Marca | null; cor: string; aoPintar: (deuCerto: boolean) => void }) {
  const tela = useRef<HTMLCanvasElement>(null), mudou = Boolean(marca) || cor !== CORES[0][1];
  useEffect(() => {
    const quadro = tela.current!;
    if (!mudou) { delete quadro.dataset.pronta; return; }
    let vez = 0;
    const pintar = async () => {
      const minha = ++vez, r = revelador();
      if (!r) throw new Error("sem WebGL 2");
      const vestida = marca ?? await (semNome ??= marcaDoNome("Sua marca"));
      const nome = CORES.find(([, tom]) => tom === cor)![0].toLowerCase();
      const [cena, artes] = await Promise.all([
        r.abrirCena(matchMedia(ESTREITA).matches ? "vitrineM" : "vitrine", nome),
        Promise.all(LUGARES.map(([arte, proporcao, curva]) => arteDaMarca(vestida!, cor, arte, proporcao, curva))),
      ]);
      if (minha !== vez) return;
      r.revelar(cena, Math.min(2200, quadro.clientWidth * Math.min(2, devicePixelRatio || 1)), artes);
      quadro.width = folha.width; quadro.height = folha.height;
      quadro.getContext("2d")!.drawImage(folha, 0, 0);
      quadro.dataset.pronta = "";
      aoPintar(true);
    };
    const tentar = () => { const minha = vez + 1; pintar().catch(() => { if (minha === vez) aoPintar(false); }); };
    const olho = new ResizeObserver(tentar);
    repintar = tentar;
    olho.observe(quadro);
    return () => { vez = -1; olho.disconnect(); repintar = () => {}; };
  }, [marca, cor, mudou, aoPintar]);
  return (
    <div className="pe-vitrine">
      <picture>
        <source media={ESTREITA} srcSet={enderecoDaFoto("empresas", "vitrineM-marca")} />
        <img src={enderecoDaFoto("empresas", "vitrine-marca")} alt="Canecas, garrafa, botton e presente numa estante, com a marca e a cor da empresa" loading="lazy" decoding="async" />
      </picture>
      <canvas ref={tela} width={1} height={1} aria-hidden="true" />
    </div>
  );
}
