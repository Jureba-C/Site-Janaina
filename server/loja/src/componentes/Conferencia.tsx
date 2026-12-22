import { useId, useState } from "react";
import { regras } from "../compartilhado";
import { urlDaFotoEnviada } from "../estado/fotos";
import type { ConfigProduto, Escolhas, EstampaPublica } from "../tipos";
import { Icone } from "./Icone";
import { Arte, coresDaPeca, useMedirTexto } from "./Previa";

const NIVEIS = {
  ok: { icone: "check", titulo: "Boa para imprimir" },
  atencao: { icone: "alerta", titulo: "Atenção: pode perder nitidez" },
  risco: { icone: "alerta", titulo: "Risco de sair serrilhada" },
} as const;

export function AvisoDeResolucao({ config, escolhas, onde, aceitas, aceitar }: {
  config: ConfigProduto;
  escolhas: Escolhas;
  onde: "foto" | "estampa";
  aceitas: string[];
  aceitar: (ids: string[], sim: boolean) => void;
}) {
  const lista = regras.qualidadeDasFotos(config, escolhas).filter(q => q.onde === onde);
  if (!lista.length) return null;
  const comZoom = (id: string) => (escolhas.personalizacao.fotos ?? []).some(f => f.id === id && f.zoom > 1);
  const riscos = lista.filter(q => q.nivel === "risco").map(q => q.id);
  return (
    <div className="resolucao">
      <ul role="status">
        {lista.map((q, i) => (
          <li key={q.id} className={`resolucao-${q.nivel}`}>
            <Icone nome={NIVEIS[q.nivel].icone} tamanho={20} traco={2} />
            <span>
              <strong>{lista.length > 1 ? `Foto ${i + 1}: ${NIVEIS[q.nivel].titulo.toLowerCase()}` : NIVEIS[q.nivel].titulo}</strong>
              <small>{q.largura} × {q.altura} px, {q.ppp} pontos por polegada no tamanho desta peça.{q.nivel === "ok" ? "" : onde === "foto" ? `${comZoom(q.id) ? " Diminua o zoom ou envie" : " Envie"} a foto original, sem passar pelo WhatsApp.` : " Envie um arquivo maior ou diminua o desenho."}</small>
            </span>
          </li>
        ))}
      </ul>
      {riscos.length ? (
        <label className="marcar">
          <input type="checkbox" checked={riscos.every(id => aceitas.includes(id))} onChange={e => aceitar(riscos, e.target.checked)} />
          <span>Entendi o aviso e quero imprimir com {riscos.length > 1 ? "essas imagens" : "essa imagem"} mesmo assim</span>
        </label>
      ) : null}
    </div>
  );
}

export function Gabarito({ config, escolhas, estampa }: { config: ConfigProduto; escolhas: Escolhas; estampa: EstampaPublica | null }) {
  const [aberto, setAberto] = useState(false);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const medir = useMedirTexto();
  const g = regras.guiasDaPeca(config, escolhas);
  const cores = coresDaPeca(config, escolhas, true);
  const area = regras.areaDaArte(config);
  const escala = regras.milimetrosPorUnidade(config, escolhas);
  const volta = regras.voltaDaPeca(config.molde);
  const lados = config.personalizacao.ativa ? (config.personalizacao.verso ? ["frente", "verso"] as const : ["frente"] as const) : [];
  const { largura: w, altura: h } = g;
  const linha = Math.max(w, h) / 260;
  const guia = (recuo: number, cor: string, tracos: string) => {
    const props = { fill: "none", stroke: cor, strokeWidth: linha, strokeDasharray: tracos };
    return g.redonda
      ? <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - recuo} {...props} />
      : <rect x={recuo} y={recuo} width={w - 2 * recuo} height={h - 2 * recuo} {...props} />;
  };
  return (
    <div className="gabarito">
      <button type="button" className="botao-link" aria-expanded={aberto} aria-controls={`${id}-guias`} onClick={() => setAberto(!aberto)}>
        {aberto ? "Esconder as guias de impressão" : g.volta ? "Ver corte, margem de segurança e posição da alça" : "Ver corte e margem de segurança"}
      </button>
      {aberto ? (
        <figure id={`${id}-guias`}>
          <svg viewBox={`${-linha} ${-linha} ${w + 2 * linha} ${h + 2 * linha}`} role="img" aria-label={`Área de impressão aberta, ${w} por ${h} milímetros, com as guias`}>
            <clipPath id={`${id}-peca`}>{g.redonda ? <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2} /> : <rect width={w} height={h} />}</clipPath>
            <g clipPath={`url(#${id}-peca)`}>
              <rect width={w} height={h} fill={cores.peca} />
              {estampa ? <image href={estampa.textura} width={w} height={h} preserveAspectRatio="xMidYMid slice" /> : null}
              {lados.map(lado => (
                <g key={lado} transform={`translate(${w * (g.volta ? (lado === "frente" ? volta.centroDaFrente : volta.centroDoVerso) : 0.5)} ${h / 2}) scale(${escala})`}>
                  <Arte config={config} escolhas={escolhas} lado={lado} largura={area.largura} altura={area.altura} tinta={cores.tinta} urlDaFoto={urlDaFotoEnviada} medir={medir} idBase={`${id}-${lado}`} exemplos={false} comContorno={Boolean(estampa)} />
                </g>
              ))}
            </g>
            {g.volta ? [0, w - g.seguranca].map(x => <rect key={x} x={x} y={0} width={g.seguranca} height={h} fill="#C2566E" fillOpacity={0.28} />) : null}
            {guia(0, "#323230", "none")}
            {guia(g.corte, "#A3261E", `${linha * 4} ${linha * 3}`)}
            {guia(g.seguranca, "#2F6B4F", `${linha * 1.5} ${linha * 2}`)}
          </svg>
          <figcaption>
            <ul>
              <li className="guia-corte">Até {String(g.corte).replace(".", ",")} mm da borda pode ser cortado</li>
              <li className="guia-seguranca">Deixe rostos e textos dentro da linha verde</li>
              {g.volta ? <li className="guia-alca">{g.alca ? "Aqui fica a alça e a emenda da impressão" : "Aqui fica a emenda da impressão"}</li> : null}
            </ul>
            <p>{w} × {h} mm, a peça aberta. As guias não são impressas.</p>
          </figcaption>
        </figure>
      ) : null}
    </div>
  );
}

export function CaixaDeAceite({ marcado, mudar }: { marcado: boolean; mudar: (sim: boolean) => void }) {
  return (
    <label className="marcar caixa-aceite">
      <input type="checkbox" required checked={marcado} onChange={e => mudar(e.target.checked)} />
      <span>Conferi a <strong>ortografia</strong>, as <strong>cores</strong> e o <strong>enquadramento</strong>, e li a <a href="/politica.html#trocas" target="_blank" rel="noopener">regra de troca de peças personalizadas</a>.</span>
    </label>
  );
}

export function Cuidados({ nome, config, escolhas }: { nome: string; config: ConfigProduto; escolhas: Escolhas }) {
  const { avisos, texto } = regras.cuidadosDaPeca(nome, config, escolhas);
  return (
    <>
      {avisos.length ? (
        <ul className="cuidados">
          {avisos.map(a => (
            <li key={a.icone} className={a.rotulo.startsWith("Não") ? "cuidado-nao" : undefined}><span><Icone nome={a.icone} tamanho={26} traco={1.5} /></span>{a.rotulo}</li>
          ))}
        </ul>
      ) : null}
      <p>{texto || "[orientações de lavagem e uso da Janaina]"}</p>
    </>
  );
}
