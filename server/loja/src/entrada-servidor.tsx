import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { App } from "./App";
import { enderecoDaFoto, regras } from "./compartilhado";
import { Arte, PecaSvg, coresDaPeca, usarMedidorDoServidor, type Lado, type MedidorDeTexto } from "./componentes/Previa";
import { CenaPequena, PecaDoProduto, pecaDoProduto } from "./componentes/Peca3d";
import { borrao, usarBorradas } from "./estado/borrao";
import borradas from "./modelo/borradas.json";
import type { ConfigProduto, DadosDaPagina, Escolhas, EstampaPublica, FotoEnviada } from "./tipos";

usarBorradas(borradas as unknown as Parameters<typeof usarBorradas>[0]);

export function renderizarPagina(dados: DadosDaPagina): string {
  return renderToString(<App dados={dados} />);
}

interface PedidoDeSvg {
  config: ConfigProduto;
  escolhas: Escolhas;
  lado: Lado;
  fotos: Record<string, string>;
  estilo: string;
  estampa?: EstampaPublica | null;
  medidor?: MedidorDeTexto | null;
}

function comMedidor<T>(medidor: MedidorDeTexto | null | undefined, desenhar: () => T): T {
  usarMedidorDoServidor(medidor ?? null);
  try {
    return desenhar();
  } finally {
    usarMedidorDoServidor(null);
  }
}

function urlDe(fotos: Record<string, string>) {
  return (foto: FotoEnviada) => fotos[foto.id] ?? null;
}

export function renderizarSvgDaPeca({ config, escolhas, lado, fotos, estilo, estampa, medidor }: PedidoDeSvg): string {
  const corpo = comMedidor(medidor, () => renderToStaticMarkup(
    <PecaSvg config={config} escolhas={escolhas} lado={lado} aquecida urlDaFoto={urlDe(fotos)} medir={false} exemplos={false} estampa={estampa ?? null} fatias={96} />,
  ));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 380" width="720" height="760"><style>${estilo}</style><rect width="360" height="380" fill="#E2E2E0"/>${corpo}</svg>`;
}

export function renderizarCenaDaPeca({ nome, cena, config, escolhas, lado, fotos, estampa, medidor, fatias }: PedidoDeSvg & { nome: string; cena: "palco" | "cartao"; fatias?: number }): string {
  const arte = { nome, config, escolhas, lado, aquecida: true, urlDaFoto: urlDe(fotos), medir: false, exemplos: false, estampa: estampa ?? null, fatias };
  const noPalco = cena === "palco" && pecaDoProduto(nome, config, escolhas, true);
  return comMedidor(medidor, () => renderToStaticMarkup(noPalco ? (
    <span className="cena cena-palco">
      <img className="cena-fundo" src={enderecoDaFoto("prateleira", "palco_cinza")} alt="" style={borrao("palco_cinza")} />
      <PecaDoProduto cena="palco" modo="larga" tamanhos="(max-width: 700px) 100vw, 50vw" {...arte} />
    </span>
  ) : <CenaPequena {...arte} />));
}

export function renderizarSvgDaArte({ config, escolhas, lado, fotos, estilo, medidor }: PedidoDeSvg): string {
  const area = regras.areaDaArte(config);
  const tinta = coresDaPeca(config, escolhas, true).tinta;
  const corpo = comMedidor(medidor, () => renderToStaticMarkup(
    <Arte config={config} escolhas={escolhas} lado={lado} largura={area.largura} altura={area.altura} tinta={tinta} urlDaFoto={urlDe(fotos)} medir={false} idBase={`arte-${lado}`} exemplos={false} />,
  ));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-area.largura / 2} ${-area.altura / 2} ${area.largura} ${area.altura}" width="${area.largura}" height="${area.altura}"><style>${estilo}</style>${corpo}</svg>`;
}
