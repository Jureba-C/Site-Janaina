import { useDeferredValue, useState } from "react";
import { linkWhatsApp } from "../compartilhado";
import { CartaoProduto } from "../componentes/CartaoProduto";
import { BannerDoTopo, canecaDaCor } from "../componentes/BannerDoTopo";
import { BordaRasgada } from "../componentes/Enfeites";
import { Icone } from "../componentes/Icone";
import { PresenteGuiado } from "../componentes/PresenteGuiado";
import { NomeNaPeca, ParedeAteOFim, Peca, noCentro, type Posicao } from "../componentes/Peca3d";
import { useNome } from "../estado/nome";
import type { CanecaDoBanner, Loja, PaginaInicio } from "../tipos";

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

function VejaComoFica({ caneca }: { caneca: CanecaDoBanner }) {
  const nome = useDeferredValue(useNome());
  const [idDaCor, setIdDaCor] = useState(caneca.cores[0]?.id ?? "");
  const peca = canecaDaCor(caneca, idDaCor) ?? "caneca-branca";
  return (
    <div className="cena cena-palco">
      <img className="cena-fundo" src="/img/prateleira/palco_rosa.webp" alt="" loading="lazy" decoding="async" />
      <Peca key={peca} peca={peca} cena="palco" em={noCentro(peca, "palco", 1)} modo="larga" tamanhos="(max-width: 759px) 92vw, 520px" classe="peca-troca" rotulo={`Caneca com o nome ${nome || "Madrinha Lara"}`}>
        <NomeNaPeca peca={peca} nome={nome || "Madrinha Lara"} />
      </Peca>
      {caneca.cores.length > 1 ? (
        <div className="bolinhas cena-cores" role="radiogroup" aria-label="Cor da alça da demonstração">
          {caneca.cores.map(c => <input key={c.id} type="radio" name="cor-da-demonstracao" value={c.id} checked={c.id === idDaCor} aria-label={c.nome} style={{ ["--cor" as string]: c.hex }} onChange={() => setIdDaCor(c.id)} />)}
        </div>
      ) : null}
    </div>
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

      <section className="secao envolve" id="previa" aria-labelledby="previa-titulo">
        <div className="chamada-previa">
          {pagina.canecaDoBanner ? <VejaComoFica caneca={pagina.canecaDoBanner} /> : null}
          <div className="chamada-previa-texto" id="como-personalizar">
            <p className="etiqueta">Novo no site</p>
            <h2 id="previa-titulo">Veja como fica antes de comprar</h2>
            <ol className="passos">
              <li><span className="passo-numero">1</span><span><strong>Escolha a peça e a cor</strong>: caneca, xícara, garrafa ou vidro.</span></li>
              <li><span className="passo-numero">2</span><span><strong>Escreva o nome, a frase ou envie fotos</strong>: a prévia muda na hora.</span></li>
              <li><span className="passo-numero">3</span><span><strong>A {loja.responsavel} finaliza a arte</strong> e, se você quiser, aprova com você pelo WhatsApp antes de produzir.</span></li>
            </ol>
            <a className="botao botao-cheio botao-grande" href={pagina.canecaDoBanner?.produto.endereco ?? "/categoria/canecas"}>Experimentar agora</a>
          </div>
        </div>
      </section>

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
