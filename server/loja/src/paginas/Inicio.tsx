import { useEffect, useRef, useState } from "react";
import { enderecoDaFoto, linkWhatsApp } from "../compartilhado";
import { BannerDoTopo } from "../componentes/BannerDoTopo";
import { CampoNome } from "../componentes/CampoNome";
import { CartaoProduto, CenaDoResumo } from "../componentes/CartaoProduto";
import { Icone } from "../componentes/Icone";
import { PresenteGuiado } from "../componentes/PresenteGuiado";
import { TresPassos } from "../componentes/TresPassos";
import type { Loja, PaginaInicio } from "../tipos";
import { carregou } from "../estado/carregou";

const PECA_DA_ABA: Record<string, number> = { "canecas": 2, "garrafas-e-termicos": 37, "xicaras-e-kits": 32, "vidros-e-copos": 27 };

function Vitrine({ pagina }: { pagina: PaginaInicio }) {
  const vitrines = pagina.vitrines.filter(v => v.produtos.length > 0);
  const [aba, setAba] = useState(vitrines[0]?.id ?? "");
  const [trocou, setTrocou] = useState(false);
  const atual = vitrines.find(v => v.id === aba) ?? vitrines[0];
  if (!atual) return null;
  return (
    <section className="secao envolve vitrine" aria-labelledby="mais-pedidas">
      <div role="tablist" aria-label="Vitrines" className="tipos">
        {vitrines.map(v => (
          <button key={v.id} type="button" role="tab" id={`aba-${v.id}`} aria-selected={v.id === atual.id} aria-controls="vitrine-painel" onClick={() => { setAba(v.id); setTrocou(true); }}>
            <span className="tipo-peca"><CenaDoResumo produto={v.produtos.find(p => p.id === PECA_DA_ABA[v.id]) ?? v.produtos[0]} fatias={8} /></span>
            {v.nome}
          </button>
        ))}
      </div>
      <div className="vitrine-topo">
        <h2 id="mais-pedidas">{atual.nome}</h2>
        <CampoNome id="nome-da-vitrine" exemplo="Escreva um nome" />
      </div>
      <div key={atual.id} className={`grade-produtos vitrine-trilho${trocou ? " chegando" : ""}`} role="tabpanel" id="vitrine-painel" aria-labelledby={`aba-${atual.id}`}>
        {atual.produtos.map(p => <CartaoProduto key={p.id} produto={p} />)}
        <a className="cartao-ver-todos" href="/busca"><span>Ver todos os produtos</span><Icone nome="setaDireita" tamanho={22} /></a>
      </div>
    </section>
  );
}

const PEDIDOS = [
  { cena: "chegada", titulo: "Para a equipe", texto: "Caneca e garrafa esperando na mesa no primeiro dia.", acao: "Ver peças para equipe", link: "/categoria/empresas" },
  { cena: "fim-de-ano", titulo: "Para clientes", texto: "Um obrigado de fim de ano, pronto para presente.", acao: "Montar um kit", link: "/empresas" },
  { cena: "evento", titulo: "Casamentos e eventos", texto: "Lembranças com os nomes, a data ou a sua marca.", acao: "Falar do evento", link: "" },
];

function PedidosEmQuantidade({ loja }: { loja: Loja }) {
  return (
    <section className="secao quantidades" aria-labelledby="quantidade-titulo">
      <div className="quantidades-faixa">
        <h2 id="quantidade-titulo">De 10 em diante, valor especial</h2>
        <p>A mesma marca em todas as peças, com a arte aprovada por você antes de produzir.</p>
        <a className="botao botao-cheio" href="/empresas">Pedir orçamento</a>
        <div className="fileira" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => <img key={i} src={enderecoDaFoto("estudio", "fileira_marca")} alt="" width={789} height={684} loading="lazy" decoding="async" />)}
        </div>
      </div>
      <ul className="envolve">
        {PEDIDOS.map(p => (
          <li key={p.cena}>
            <a href={p.link || linkWhatsApp(loja.whatsapp, "Olá! Quero um orçamento para casamento ou evento.")} {...(p.link ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
              <img src={enderecoDaFoto("empresas", `ocasiao-${p.cena}`)} alt="" width={1000} height={1250} loading="lazy" decoding="async" />
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              <span className="quantidades-acao">{p.acao}<Icone nome="setaDireita" tamanho={18} traco={2} /></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Avaliacoes({ pagina }: { pagina: PaginaInicio }) {
  const { total, media, itens } = pagina.avaliacoes;
  if (!itens.length) return null;
  return (
    <section className="secao envolve" aria-labelledby="avaliacoes-titulo">
      <div className="secao-topo">
        <h2 id="avaliacoes-titulo">O que dizem as clientes</h2>
        {total > 0 ? <p className="nota-media">{`${media.toFixed(1).replace(".", ",")} de 5 · ${total === 1 ? "1 avaliação verificada" : `${total} avaliações verificadas`}`}</p> : null}
      </div>
      <ul className="avaliacoes avaliacoes-home">
        {itens.map((a, i) => (
          <li key={i} className="cartao-texto">
            {a.tipo === "avaliacao" ? (
              <p className="avaliacao-topo">
                <span className="estrelas" role="img" aria-label={`${a.nota} de 5 estrelas`}>{"★".repeat(a.nota)}<span aria-hidden="true" className="estrelas-apagadas">{"★".repeat(5 - a.nota)}</span></span>
                <span className="selo-verificada">Compra verificada</span>
              </p>
            ) : (
              <p className="avaliacao-topo"><span className="selo-origem">{`Enviado por ${a.origem}`}</span></p>
            )}
            {a.texto ? <p>“{a.texto}”</p> : null}
            <p className="avaliacao-rodape">
              {a.foto ? <a href={`${a.foto}?w=640`} target="_blank" rel="noopener" aria-label={`Ver a foto enviada por ${a.quem || "cliente"}`}><img src={`${a.foto}?w=160`} alt="" width={48} height={48} loading="lazy" decoding="async" /></a> : null}
              <span>{a.quem ? <span className="avaliacao-quem">{a.quem}</span> : null}{a.produto ? <span className="avaliacao-produto">{a.produto}</span> : null}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Inicio({ pagina, loja }: { pagina: PaginaInicio; loja: Loja }) {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let desfazer: (() => void) | undefined, saiu = false;
    carregou().then(() => import("../estado/rolagem-da-home")).then(m => { if (!saiu && raiz.current) desfazer = m.animarPagina(raiz.current); }).catch(() => {});
    return () => { saiu = true; desfazer?.(); };
  }, []);
  return (
    <div ref={raiz}>
      <BannerDoTopo pagina={pagina} />
      <Vitrine pagina={pagina} />
      <TresPassos loja={loja} caneca={pagina.canecaDoBanner} />
      <PedidosEmQuantidade loja={loja} />
      <PresenteGuiado ocasioes={pagina.ocasioes} />
      <Avaliacoes pagina={pagina} />

      <section className="secao faixa-ipes" aria-labelledby="ipes">
        <picture>
          <source media="(max-width: 699px)" srcSet={enderecoDaFoto("estudio", "bannerM_claro")} />
          <img src={enderecoDaFoto("estudio", "bannerD_claro")} alt="" loading="lazy" decoding="async" />
        </picture>
        <div>
          <h2 id="ipes">Ipês Brasília</h2>
          <p>Ipês feitos à mão, em fio náutico e base de madeira, e xícaras com a cidade desenhada em traço fino.</p>
          <a className="botao botao-cheio" href="/categoria/ipes-brasilia">Ver a coleção</a>
        </div>
      </section>

      <section className="secao instagram" aria-labelledby="insta" style={{ backgroundImage: `url(${enderecoDaFoto("estudio", "mosaico_marca")})` }}>
        <div>
        <h2 id="insta">Novidades no @{loja.instagram}</h2>
        <a className="botao botao-vazado" href={`https://www.instagram.com/${loja.instagram}`} target="_blank" rel="noopener noreferrer"><Icone nome="instagram" tamanho={20} />Seguir no Instagram</a>
        </div>
      </section>
    </div>
  );
}
