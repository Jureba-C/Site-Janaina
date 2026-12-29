import { useState } from "react";
import { linkWhatsApp } from "../compartilhado";
import { BannerDoTopo } from "../componentes/BannerDoTopo";
import { CampoNome } from "../componentes/CampoNome";
import { CartaoProduto } from "../componentes/CartaoProduto";
import { Icone } from "../componentes/Icone";
import { imagemDaPeca } from "../componentes/Peca3d";
import { PresenteGuiado } from "../componentes/PresenteGuiado";
import { borrao } from "../estado/borrao";
import { eixoDaPeca } from "../modelo/formas";
import type { Loja, PaginaInicio } from "../tipos";

const PECA_DA_ABA: Record<string, string> = {
  "mais-pedidas": "caneca-branca",
  "canecas": "caneca-clara",
  "garrafas-e-termicos": "basica",
  "xicaras-e-kits": "xicara",
  "vidros-e-copos": "chopp",
  "botons": "botton",
};

function Vitrine({ pagina }: { pagina: PaginaInicio }) {
  const vitrines = pagina.vitrines.filter(v => v.produtos.length > 0);
  const [aba, setAba] = useState(vitrines[0]?.id ?? "");
  const atual = vitrines.find(v => v.id === aba) ?? vitrines[0];
  if (!atual) return null;
  return (
    <section className="secao envolve vitrine" aria-labelledby="mais-pedidas">
      <div role="tablist" aria-label="Vitrines" className="tipos">
        {vitrines.map(v => (
          <button key={v.id} type="button" role="tab" id={`aba-${v.id}`} aria-selected={v.id === atual.id} aria-controls="vitrine-painel" onClick={() => setAba(v.id)}>
            <span><img src={imagemDaPeca("vestida", PECA_DA_ABA[v.id])} alt="" width={560} height={485} decoding="async" style={{ ...borrao(`mini-${PECA_DA_ABA[v.id]}`), translate: `${(50 - ((0.55 + eixoDaPeca(PECA_DA_ABA[v.id])) / 1.5) * 100).toFixed(1)}%` }} /></span>
            {v.nome}
          </button>
        ))}
      </div>
      <div className="vitrine-topo">
        <h2 id="mais-pedidas">{atual.nome}</h2>
        <CampoNome id="nome-da-vitrine" exemplo="Seu nome nas peças" />
      </div>
      <div className="grade-produtos vitrine-trilho" role="tabpanel" id="vitrine-painel" aria-labelledby={`aba-${atual.id}`}>
        {atual.produtos.map(p => <CartaoProduto key={p.id} produto={p} />)}
        <a className="cartao-ver-todos" href="/busca"><span>Ver todos os produtos</span><Icone nome="setaDireita" tamanho={22} /></a>
      </div>
    </section>
  );
}

const PEDIDOS = [
  { cena: "equipe", titulo: "Para a equipe", texto: "Kits de boas-vindas e canecas com o nome de cada pessoa." },
  { cena: "clientes", titulo: "Para clientes", texto: "Presente de fim de ano com a sua marca, já na caixa." },
  { cena: "eventos", titulo: "Casamentos e eventos", texto: "Lembranças com os nomes e a data." },
];

function PedidosEmQuantidade({ loja }: { loja: Loja }) {
  return (
    <section className="secao envolve quantidades" aria-labelledby="quantidade-titulo">
      <div className="secao-topo">
        <h2 id="quantidade-titulo">Pedidos em quantidade</h2>
        <p>Valor especial a partir de 10 unidades.</p>
      </div>
      <ul>
        {PEDIDOS.map(p => (
          <li key={p.cena}>
            <a href={p.cena === "eventos" ? linkWhatsApp(loja.whatsapp, "Olá! Quero um orçamento para casamento ou evento.") : "/empresas"} {...(p.cena === "eventos" ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              <img src={`/img/estudio/cartao3_${p.cena}.webp`} alt="" width={1232} height={868} loading="lazy" decoding="async" />
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              <span className="quantidades-acao">Pedir orçamento<Icone nome="setaDireita" tamanho={18} traco={2} /></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TresPassos({ loja, comecar }: { loja: Loja; comecar: string }) {
  const passos = [
    { titulo: "Você monta", texto: "Escolha a peça e a cor e escreva o nome. A prévia muda na hora." },
    { titulo: `A ${loja.responsavel} confere`, texto: "Ela ajusta a arte à mão e, se você quiser, manda no WhatsApp antes de fazer." },
    { titulo: "Chega até você", texto: `Enviamos para todo o Brasil${loja.retirada ? ", ou você retira na Asa Norte" : ""}.` },
  ];
  return (
    <section className="secao envolve passos" id="como-personalizar" aria-labelledby="como-titulo">
      <h2 id="como-titulo">Do seu jeito, em três passos</h2>
      <ol>{passos.map(p => <li key={p.titulo}><h3>{p.titulo}</h3><p>{p.texto}</p></li>)}</ol>
      <a className="botao botao-cheio botao-grande" href={comecar}>Montar a minha caneca</a>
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
  return (
    <>
      <BannerDoTopo pagina={pagina} />
      <Vitrine pagina={pagina} />
      <PedidosEmQuantidade loja={loja} />
      <PresenteGuiado ocasioes={pagina.ocasioes} />
      <Avaliacoes pagina={pagina} />

      <section className="secao faixa-ipes" aria-labelledby="ipes">
        <picture>
          <source media="(max-width: 699px)" srcSet="/img/estudio/bannerM_claro.webp" />
          <img src="/img/estudio/bannerD_claro.webp" alt="" loading="lazy" decoding="async" />
        </picture>
        <div>
          <h2 id="ipes">Ipês Brasília</h2>
          <p>Ipês feitos à mão, em fio náutico e base de madeira, e xícaras com a cidade desenhada em traço fino.</p>
          <a className="botao botao-cheio" href="/categoria/ipes-brasilia">Ver a coleção</a>
        </div>
      </section>

      <TresPassos loja={loja} comecar={pagina.canecaDoBanner?.produto.endereco ?? "/categoria/canecas"} />

      <section className="secao envolve instagram" aria-labelledby="insta">
        <h2 id="insta">Novidades no @{loja.instagram}</h2>
        <a className="botao botao-vazado" href={`https://www.instagram.com/${loja.instagram}`} target="_blank" rel="noopener noreferrer"><Icone nome="instagram" tamanho={20} />Seguir no Instagram</a>
      </section>
    </>
  );
}
