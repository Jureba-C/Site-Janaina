import { useDeferredValue, useState } from "react";
import { linkWhatsApp } from "../compartilhado";
import { CartaoProduto, IlustracaoDaPeca } from "../componentes/CartaoProduto";
import { BannerDoTopo } from "../componentes/BannerDoTopo";
import { Foto } from "../componentes/Foto";
import { BordaRasgada } from "../componentes/Enfeites";
import { Icone } from "../componentes/Icone";
import { PresenteGuiado } from "../componentes/PresenteGuiado";
import { DemoEstudio } from "../componentes/DemoDaCaneca";
import { useNome } from "../estado/nome";
import type { Loja, PaginaInicio } from "../tipos";
import { inclinacao } from "../componentes/efeitos/efeitos";

function Vantagens({ loja }: { loja: Loja }) {
  const itens = [
    { t: "Valor especial", s: "acima de 10 unidades", tc: "Valor especial", sc: "acima de 10 unidades", icone: "caixas" as const, href: linkWhatsApp(loja.whatsapp, "Olá! Quero saber o valor para mais de 10 unidades.") },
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

function TiposDaHome({ pagina }: { pagina: PaginaInicio }) {
  const nome = useDeferredValue(useNome());
  if (!pagina.tipos.length) return null;
  return (
    <section className="secao envolve" aria-labelledby="tipos-titulo">
      <div className="secao-topo secao-topo-lado">
        <h2 id="tipos-titulo">Escolha por tipo</h2>
      </div>
      <ul className="tipos-grade">
        {pagina.tipos.map((t, i) => (
          <li key={t.slug}>
            <a className="tipo-cartao" href={`/categoria/${t.slug}`} {...inclinacao}>
              <span className={`tipo-imagem tipo-fundo-${i % 3}${t.slug === "botons" ? " adesivo" : ""}`}>
                {t.exemplo ? <IlustracaoDaPeca produto={t.exemplo} rotulo="" nome={nome} /> : null}
              </span>
              <span className="tipo-nome">{t.nome}</span>
              <span className="tipo-qtd">{t.quantidade} {t.quantidade === 1 ? "produto" : "produtos"}</span>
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
  const [passo, setPasso] = useState(3);
  const nome = useDeferredValue(useNome());
  return (
    <>
      <BannerDoTopo pagina={pagina} />
      <Vantagens loja={loja} />

      <PresenteGuiado ocasioes={pagina.ocasioes} loja={loja} />

      <TiposDaHome pagina={pagina} />
      <Vitrine pagina={pagina} />

      <Avaliacoes pagina={pagina} />

      <section className="secao envolve" id="previa" aria-labelledby="previa-titulo">
        <div className="chamada-previa">
          <div className="chamada-previa-peca">
            <div className="faixa-caramelo faixa-caramelo-esquerda" aria-hidden="true" />
            <DemoEstudio aoMudarPasso={setPasso} linkProduto={pagina.vitrines[0]?.produtos[0]?.endereco ?? "/categoria/canecas"} />
          </div>
          <div className="chamada-previa-texto" id="como-personalizar">
            <p className="etiqueta">Novo no site</p>
            <h2 id="previa-titulo">Veja como fica antes de comprar</h2>
            <ol className="passos">
              <li className={passo === 1 ? "ativo" : undefined}><span className="passo-numero">1</span><span><strong>Escolha a peça e a cor</strong>: caneca, xícara, garrafa ou vidro.</span></li>
              <li className={passo === 2 ? "ativo" : undefined}><span className="passo-numero">2</span><span><strong>Escreva o nome, a frase ou envie fotos</strong>: a prévia muda na hora.</span></li>
              <li className={passo === 3 ? "ativo" : undefined}><span className="passo-numero">3</span><span><strong>A {loja.responsavel} finaliza a arte</strong> e, se você quiser, aprova com você pelo WhatsApp antes de produzir.</span></li>
            </ol>
            <a className="botao botao-cheio botao-grande" href={pagina.vitrines[0]?.produtos[0]?.endereco ?? "/categoria/canecas"}>Experimentar agora</a>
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
          <div className="quadros">
            {pagina.ipes.map(p => (
              <a key={p.id} className="quadro" href={p.endereco} aria-label={p.nome}>
                {p.foto ? (
                  <Foto src={p.foto} alt="" sizes="(max-width: 640px) 30vw, 230px" largura={230} altura={300} />
                ) : (
                  <IlustracaoDaPeca produto={p} rotulo="" nome={nome} />
                )}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="secao envolve grandes" aria-label="Pedidos em quantidade">
        {[
          { titulo: "Casamentos e padrinhos", texto: "Xícaras, torres e lembrancinhas com os nomes e a data. Acima de 10 unidades, condição especial.", peca: pagina.pedidos.casamento, exemplo: "Os noivos", mensagem: "Olá! Quero um orçamento para casamento." },
          { titulo: "Brindes para empresas", texto: "Garrafas, canecas e kits com a sua marca, para equipe, clientes e eventos.", peca: pagina.pedidos.empresas, exemplo: "Sua marca", mensagem: "Olá! Quero um orçamento de brindes para empresa." },
        ].map(g => (
          <a key={g.titulo} className="cartao-grande" href={linkWhatsApp(loja.whatsapp, g.mensagem)} target="_blank" rel="noopener noreferrer">
            {g.peca ? <span className="cartao-grande-peca"><IlustracaoDaPeca produto={g.peca} rotulo="" nome={g.exemplo} /></span> : null}
            <span className="cartao-grande-texto">
              <span className="cartao-grande-titulo">{g.titulo}</span>
              <span className="cartao-grande-apoio">{g.texto}</span>
              <span className="botao botao-whatsapp"><Icone nome="whatsapp" tamanho={20} />Pedir orçamento</span>
            </span>
          </a>
        ))}
      </section>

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
