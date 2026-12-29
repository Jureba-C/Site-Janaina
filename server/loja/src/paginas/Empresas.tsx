import { useState, type FormEvent } from "react";
import { enderecoDaFoto, linkWhatsApp } from "../compartilhado";
import { CartaoProduto } from "../componentes/CartaoProduto";
import { Icone } from "../componentes/Icone";
import type { Loja, PaginaEmpresas } from "../tipos";

const PECAS = ["Canecas", "Garrafas", "Copos", "Xícaras", "Botons e chaveiros", "Mousepads", "Kits", "Quero uma sugestão"];
const PASSOS = [
  ["Você manda a marca", "Diga a peça, a quantidade e a data. O arquivo do logo vai na conversa do WhatsApp."],
  ["Você aprova a arte", "Antes de produzir, você vê como a marca fica na peça."],
  ["Você recebe pronto", "Enviamos para todo o Brasil, ou você retira na Asa Norte."],
];

export function Empresas({ pagina, loja }: { pagina: PaginaEmpresas; loja: Loja }) {
  const [erro, setErro] = useState("");

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const campo = (nome: string) => String(dados.get(nome) ?? "").trim();
    const pecas = dados.getAll("peca").join(", ");
    if (!pecas) { setErro("Marque pelo menos uma peça, ou “Quero uma sugestão”."); return; }
    setErro("");
    const mensagem = [
      `Olá! Quero um orçamento${campo("empresa") ? ` para a empresa ${campo("empresa")}` : " de brindes para empresa"}.`,
      `Peças: ${pecas}`,
      `Quantidade: ${campo("quantidade")}`,
      campo("data") && `Para: ${campo("data").split("-").reverse().join("/")}`,
      campo("detalhe"),
      campo("nome") && `Meu nome é ${campo("nome")}.`,
    ].filter(Boolean).join("\n");
    const link = linkWhatsApp(loja.whatsapp, mensagem);
    if (!window.open(link, "_blank", "noopener")) window.location.href = link;
  }

  return (
    <>
      <section className="envolve empresas-topo">
        <div>
          <h1>Brindes com a marca da sua empresa</h1>
          <p>Diga o que você precisa. A {loja.responsavel} responde no WhatsApp com o valor e a prévia da arte.</p>
          <img src={enderecoDaFoto("estudio", "capa_empresa")} alt="Garrafa e canecas com a marca Arte Canecas impressa" width={1456} height={952} fetchPriority="high" decoding="async" />
        </div>
        <form id="orcamento" className="orcamento" onSubmit={enviar}>
          <h2>Pedir orçamento</h2>
          <fieldset>
            <legend>O que você quer?</legend>
            <div className="orcamento-pecas">{PECAS.map(p => <label key={p}><input type="checkbox" name="peca" value={p} /><span>{p}</span></label>)}</div>
          </fieldset>
          <div className="orcamento-dois">
            <label className="campo"><span>Quantidade</span><input name="quantidade" type="number" min={1} max={100000} inputMode="numeric" required defaultValue={50} /></label>
            <label className="campo"><span>Para quando? (opcional)</span><input name="data" type="date" /></label>
          </div>
          <div className="orcamento-dois">
            <label className="campo"><span>Empresa (opcional)</span><input name="empresa" autoComplete="organization" maxLength={80} /></label>
            <label className="campo"><span>Seu nome (opcional)</span><input name="nome" autoComplete="name" maxLength={80} /></label>
          </div>
          <label className="campo"><span>Mais algum detalhe? (opcional)</span><textarea name="detalhe" rows={2} maxLength={500} /></label>
          <p className="orcamento-erro" role="alert">{erro}</p>
          <button className="botao botao-whatsapp botao-grande botao-bloco" type="submit"><Icone nome="whatsapp" tamanho={20} />Enviar pelo WhatsApp</button>
          <p className="dica">O WhatsApp abre com a mensagem pronta. O logo você manda na conversa, em PDF, PNG ou foto.</p>
        </form>
      </section>

      <section className="secao envolve passos" aria-labelledby="como-empresas">
        <h2 id="como-empresas">Como funciona o pedido em quantidade</h2>
        <ol>{PASSOS.map(([titulo, texto]) => <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>)}</ol>
      </section>

      {pagina.produtos.length ? (
        <section className="secao envolve" aria-labelledby="pecas-empresas">
          <div className="secao-topo">
            <h2 id="pecas-empresas">Peças para a sua marca</h2>
            <p>Preço de uma unidade. A partir de 10, a {loja.responsavel} passa o valor especial.</p>
          </div>
          <div className="grade-produtos">
            {pagina.produtos.map(p => <CartaoProduto key={p.id} produto={p} />)}
            <a className="cartao-ver-todos" href="/categoria/empresas"><span>Ver todas as peças para empresas</span><Icone nome="setaDireita" tamanho={22} /></a>
          </div>
        </section>
      ) : null}
    </>
  );
}
