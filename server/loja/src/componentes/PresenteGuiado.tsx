import { useState } from "react";
import type { Ocasiao } from "../tipos";
import { CartaoProduto } from "./CartaoProduto";
import { Icone } from "./Icone";

export function PresenteGuiado({ ocasioes }: { ocasioes: Ocasiao[] }) {
  const inicial = ocasioes.find(o => o.slug === "dia-das-maes") ?? ocasioes[0];
  const [escolhida, setEscolhida] = useState(inicial?.slug ?? "");
  const [trocou, setTrocou] = useState(false);
  const atual = ocasioes.find(o => o.slug === escolhida) ?? inicial;
  if (!atual) return null;
  return (
    <section className="secao envolve presente-lado" aria-labelledby="momentos">
      <div className="secao-topo"><h2 id="momentos">Para quem é o presente?</h2></div>
      <ul className="momentos">
        {ocasioes.map(o => (
          <li key={o.slug}><button type="button" aria-pressed={o.slug === atual.slug} onClick={() => { setEscolhida(o.slug); setTrocou(true); }}>{o.nome}</button></li>
        ))}
      </ul>
      <div aria-live="polite">
        <div key={atual.slug} className={`grade-produtos${trocou ? " chegando" : ""}`}>
          {atual.ideias.map(({ produto }) => <CartaoProduto key={produto.id} produto={produto} exemplo={atual.exemplo} />)}
        </div>
      </div>
      <a className="botao botao-vazado presente-tudo" href={`/categoria/${atual.slug}`}>Ver tudo {atual.para}<Icone nome="setaDireita" tamanho={18} traco={2} /></a>
    </section>
  );
}
