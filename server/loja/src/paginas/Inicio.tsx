import { useDeferredValue, useState } from "react";
import { linkWhatsApp } from "../compartilhado";
import { CartaoProduto } from "../componentes/CartaoProduto";
import { BannerDoTopo } from "../componentes/BannerDoTopo";
import { BordaRasgada } from "../componentes/Enfeites";
import { Icone } from "../componentes/Icone";
import { PresenteGuiado } from "../componentes/PresenteGuiado";
import { LugarNaCena, NomeNaPeca, ParedeAteOFim, Peca, type Posicao } from "../componentes/Peca3d";
import { useNome } from "../estado/nome";
import type { Loja, PaginaInicio } from "../tipos";

function Vantagens({ loja }: { loja: Loja }) {
  const itens = [
    { t: "Valor especial", s: "a partir de 10 unidades", tc: "Valor especial", sc: "a partir de 10 unidades", icone: "caixas" as const, href: linkWhatsApp(loja.whatsapp, "Olá! Quero saber o valor para 10 unidades ou mais.") },
    { t: "Enviamos para todo o Brasil", s: loja.retirada ? "ou retire na Asa Norte" : "pelo Melhor Envio", tc: "Todo o Brasil", sc: loja.retirada ? "ou retire na Asa Norte" : "pelo Melhor Envio", icone: "caminhao" as const },
    { t: "Parcelamos em até 3x", s: `ou ${loja.regrasPagamento.pixDiscountPercent}% de desconto no Pix`, tc: "Até 3x sem juros", sc: `ou ${loja.regrasPagamento.pixDiscountPercent}% a menos no Pix`, icone: "cartao" as const },
    { t: "Dúvida com o pedido?", s: "chame no WhatsApp", tc: "Dúvidas?", sc: "chame no WhatsApp", icone: "whatsapp" as const, href: linkWhatsApp(loja.whatsapp, "Olá! Tenho uma dúvida sobre o meu pedido.") },
  ];
  return (
    <section className="vantagens envolve" aria-label="Vantagens">
      <ul>
        {itens.map(v => {
          const miolo = (
            <>
              <span className="vantagem-icone"><Icone nome={v.icone} tamanho={34} traco={1.4} /></span>
              <span className="vantagem-texto">
                <strong><span className="vantagem-longa">{v.t}</span><span className="vantagem-curta">{v.tc}</span></strong>
                <small><span className="vantagem-longa">{v.s}</span><span className="vantagem-curta">{v.sc}</span></small>
              </span>
            </>
          );
          return (
            <li key={v.t}>
              {v.href ? <a className="vantagem-link" href={v.href} target="_blank" rel="noopener noreferrer">{miolo}</a> : <span className="vantagem-link">{miolo}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Vitrine({ pagina }: { pagina: PaginaInicio }) {
  const vitrines = pagina.vitrines.filter(v => v.produtos.length > 0);
  const [aba, setAba] = useState(vitrines[0]?.id ?? "");
  const nome = useNome();
  const atual = vitrines.find(v => v.id === aba) ?? vitrines[0];
  if (!atual) return null;
  return (
    <section className="secao envolve" aria-labelledby="mais-pedidas">
      <div className="secao-topo secao-topo-lado">
        <h2 id="mais-pedidas">{atual.id === "mais-pedidas" ? "Mais pedidas" : `${atual.nome} em destaque`}{nome ? <> com o nome <span className="cursiva nome-no-titulo">{nome}</span></> : null}</h2>
        <div role="tablist" aria-label="Vitrines" className="abas">
          {vitrines.map(v => (
            <button key={v.id} type="button" role="tab" id={`aba-${v.id}`} aria-selected={v.id === atual.id} aria-controls="vitrine-painel" className={v.id === atual.id ? "ativa" : undefined} onClick={() => setAba(v.id)}>{v.nome}</button>
          ))}
        </div>
      </div>
      <div className="grade-produtos vitrine-trilho" role="tabpanel" id="vitrine-painel" aria-labelledby={`aba-${atual.id}`}>
        {atual.produtos.map(p => <CartaoProduto key={p.id} produto={p} />)}
        <a className="cartao-ver-todos" href="/busca">
          <span>Ver todos os produtos</span>
          <Icone nome="setaDireita" tamanho={22} />
        </a>
      </div>
    </section>
  );
}

function TresPassos({ loja, comecar }: { loja: Loja; comecar: string }) {
  const nome = useDeferredValue(useNome()) || "Marina";
  const passos = [
    { titulo: "Você monta", texto: "Escolha a peça e a cor e escreva o nome. A prévia muda na hora." },
    { titulo: `A ${loja.responsavel} confere`, texto: "Ela ajusta a arte à mão e, se você quiser, manda no WhatsApp antes de fazer." },
    { titulo: "Chega até você", texto: `Enviamos para todo o Brasil${loja.retirada ? ", ou você retira na Asa Norte" : ""}.` },
  ];
  return (
    <section className="secao envolve como" id="como-personalizar" aria-labelledby="como-titulo">
      <h2 id="como-titulo">Do seu jeito, em três passos</h2>
      <div className="cena como-cena" aria-hidden="true">
        <picture>
          <source media="(max-width: 759px)" srcSet="/img/prateleira/trio_rosa.webp" />
          <img className="cena-fundo" src="/img/prateleira/salao_rosa.webp" alt="" loading="lazy" decoding="async" />
        </picture>
        <Peca peca="caneca-rosa" cena="salao" em={[0.189, 1.42]} noCelular={{ cena: "trio", em: [0.18, 0.84] }} modo="larga" tamanhos="(max-width: 759px) 52vw, 500px"><NomeNaPeca peca="caneca-rosa" nome={nome} /></Peca>
        <LugarNaCena peca="conferencia" cena="salao" em={[0.5, 1.5]} noCelular={{ cena: "trio", em: [0.5, 0.95] }}>
          <img src="/img/painel/conferencia.webp" alt="" width={560} height={485} loading="lazy" decoding="async" />
          <span className="como-foto"><span><img src="/img/prateleira/mini-caneca-rosa.webp" alt="" width={560} height={485} loading="lazy" decoding="async" /><NomeNaPeca peca="caneca-rosa" nome={nome} /></span></span>
          <b className="como-resposta">Amei<span>, pode fazer</span>!</b>
        </LugarNaCena>
        <LugarNaCena peca="entrega" cena="salao" em={[0.782, 1.3]} noCelular={{ cena: "trio", em: [0.797, 0.72] }}><img src="/img/painel/prazo.webp" alt="" width={560} height={485} loading="lazy" decoding="async" /></LugarNaCena>
        <Peca peca="presente" cena="salao" em={[0.914, 0.8]} noCelular={{ cena: "trio", em: [0.925, 0.42] }} />
        {passos.map((p, i) => <i key={p.titulo} className="como-numero">{i + 1}</i>)}
      </div>
      <ol className="como-passos">
        {passos.map((p, i) => <li key={p.titulo}><span className="como-numero" aria-hidden="true">{i + 1}</span><h3>{p.titulo}</h3><p>{p.texto}</p></li>)}
      </ol>
      <a className="botao botao-cheio botao-grande" href={comecar}>Montar a minha caneca</a>
    </section>
  );
}

const PEDIDOS: { titulo: string; texto: string; exemplo: string; mensagem: string; parede: string; pecas: { peca: string; larga: Posicao; estreita: Posicao }[] }[] = [
  {
    titulo: "Casamentos e padrinhos", texto: "Xícaras, torres e lembrancinhas com os nomes e a data. A partir de 10 unidades, condição especial.", exemplo: "Os noivos", mensagem: "Olá! Quero um orçamento para casamento.", parede: "creme",
    pecas: [{ peca: "torre", larga: [0.2, 0.86], estreita: [0.2, 0.72] }, { peca: "xicara", larga: [0.46, 0.84], estreita: [0.5, 0.72] }, { peca: "torre", larga: [0.73, 0.86], estreita: [0.79, 0.72] }],
  },
  {
    titulo: "Brindes para empresas", texto: "Garrafas, canecas e kits com a sua marca, para equipe, clientes e eventos.", exemplo: "Sua marca", mensagem: "Olá! Quero um orçamento de brindes para empresa.", parede: "salvia",
    pecas: [{ peca: "garrafa-inox", larga: [0.2, 0.92], estreita: [0.17, 0.76] }, { peca: "caneca-branca", larga: [0.46, 0.88], estreita: [0.46, 0.7] }, { peca: "garrafa-rosa", larga: [0.76, 0.92], estreita: [0.8, 0.76] }],
  },
];

function PedidosEmQuantidade({ loja }: { loja: Loja }) {
  return (
    <section className="secao envolve pedidos" aria-label="Pedidos em quantidade">
      {PEDIDOS.map(p => (
        <a key={p.titulo} className="pedido" href={linkWhatsApp(loja.whatsapp, p.mensagem)} target="_blank" rel="noopener noreferrer">
          <ParedeAteOFim larga={`pedidoD_${p.parede}`} estreita={`pedidoM_${p.parede}`} corte={759} />
          <span className="pedido-cena">
            {p.pecas.map(({ peca, larga, estreita }, i) => (
              <Peca key={i} peca={peca} cena="pedidoD" em={larga} noCelular={{ cena: "pedidoM", em: estreita }}><NomeNaPeca peca={peca} nome={p.exemplo} /></Peca>
            ))}
          </span>
          <span className="pedido-placa pr-placa">
            <i className="pedido-corda" /><i className="pedido-corda" /><i className="pr-papel" /><i className="pr-linha" />
            <span className="pedido-titulo">{p.titulo}</span>
            <span className="pedido-texto">{p.texto}</span>
            <span className="botao botao-whatsapp"><Icone nome="whatsapp" tamanho={20} />Pedir orçamento</span>
          </span>
        </a>
      ))}
    </section>
  );
}

function Avaliacoes({ pagina }: { pagina: PaginaInicio }) {
  const { total, media, itens } = pagina.avaliacoes;
  if (!itens.length) return null;
  return (
    <section className="secao envolve" aria-labelledby="avaliacoes-titulo">
      <div className="secao-topo">
        <p className="cursiva sobre-titulo">quem já recebeu</p>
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
      <Vantagens loja={loja} />

      <PresenteGuiado ocasioes={pagina.ocasioes} loja={loja} />

      <Vitrine pagina={pagina} />

      <Avaliacoes pagina={pagina} />

      <TresPassos loja={loja} comecar={pagina.canecaDoBanner?.produto.endereco ?? "/categoria/canecas"} />

      <section className="faixa-ipes" aria-labelledby="ipes">
        <BordaRasgada className="faixa-borda" semente={17} />
        <div className="envolve faixa-ipes-grade">
          <div className="faixa-ipes-texto">
            <p className="sobretitulo">Coleção</p>
            <h2 id="ipes">Ipês Brasília</h2>
            <p className="cursiva">brasiliense de coração</p>
            <p className="faixa-ipes-apoio">A beleza dos ipês em uma peça que floresce o ano inteiro: xícaras com line art da cidade e ipês feitos à mão, em fio náutico e base de madeira.</p>
            <a className="botao botao-escuro botao-grande" href="/categoria/ipes-brasilia">Ver a coleção</a>
          </div>
          <a className="cena cena-ipes" href="/categoria/ipes-brasilia" aria-label="Ver os ipês rosa e amarelo da coleção">
            <img className="cena-fundo" src="/img/prateleira/trio_azul.webp" alt="" loading="lazy" decoding="async" />
            <Peca peca="ipe-rosa" cena="trio" em={[0.3, 0.98]} modo="larga" tamanhos="(max-width: 759px) 60vw, 430px" />
            <Peca peca="ipe-amarelo" cena="trio" em={[0.64, 1.14]} modo="larga" tamanhos="(max-width: 759px) 66vw, 500px" />
          </a>
        </div>
      </section>

      <PedidosEmQuantidade loja={loja} />

      <section className="secao envolve instagram" aria-labelledby="insta">
        <div className="secao-topo">
          <p className="cursiva sobre-titulo">bastidores e novidades</p>
          <h2 id="insta">@{loja.instagram}</h2>
        </div>
        <a className="botao botao-vazado botao-grande" href={`https://www.instagram.com/${loja.instagram}`} target="_blank" rel="noopener noreferrer">
          <Icone nome="instagram" tamanho={20} />Seguir no Instagram
        </a>
      </section>
    </>
  );
}
