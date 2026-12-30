import { useEffect, useRef, useState, type FormEvent } from "react";
import { dinheiro, linkWhatsApp } from "../compartilhado";
import { Foto } from "../componentes/empresas/Foto";
import { marcaDaImagem, marcaDoNome, type Marca } from "../componentes/empresas/marca";
import { Topo } from "../componentes/empresas/Topo";
import { Icone } from "../componentes/Icone";
import type { CenaDaPeca, Loja, PaginaEmpresas } from "../tipos";

const CONJUNTOS: { cena: "equipe" | "eventos" | "clientes"; nome: string; texto: string; itens: CenaDaPeca[] }[] = [
  { cena: "equipe", nome: "Para a equipe", texto: "Caneca para a mesa e garrafa para o dia a dia.", itens: ["peca-branca", "peca-preta", "peca-inox"] },
  { cena: "eventos", nome: "Para eventos", texto: "Garrafa e caneca para entregar, botton para todo mundo usar.", itens: ["peca-branca", "peca-termica", "peca-botton"] },
  { cena: "clientes", nome: "Para clientes", texto: "Um presente com a sua marca, que fica na mesa deles.", itens: ["peca-branca", "peca-preta"] },
];
const CORES = [["Terracota", "#C2521C"], ["Amarelo", "#F2B632"], ["Verde", "#1E6B4A"], ["Azul", "#1F4A8C"], ["Preto", "#1E1E20"]];
const QUANTIDADES = [10, 30, 50, 100];

function textos({ responsavel, retirada }: Loja) {
  return {
    etapas: [
      ["Você manda o logo", "Diga as peças, a quantidade e a data. O arquivo vai na conversa do WhatsApp."],
      ["Você aprova a arte", `A ${responsavel} mostra a marca na peça e só produz depois do seu ok.`],
      ["Você recebe pronto", `Enviamos para todo o Brasil${retirada ? ", ou você retira na Asa Norte" : ""}.`],
    ],
    perguntas: [
      ["Qual é o pedido mínimo?", "Você pode pedir a partir de uma peça. O valor especial começa em 10 unidades."],
      ["Como mando o logo?", "Pela conversa do WhatsApp, em PDF, PNG ou foto."],
      ["Vejo a arte antes de produzir?", `Sim. A ${responsavel} manda a arte no WhatsApp e só produz depois do seu ok.`],
      ["Quanto tempo leva?", `Depende da quantidade. Diga a data no pedido e a ${responsavel} responde se consegue entregar.`],
      ["Vocês entregam?", `Enviamos para todo o Brasil.${retirada ? " Em Brasília, dá para retirar na Asa Norte sem pagar frete." : ""}`],
    ],
  };
}

export function Empresas({ pagina: { pecas }, loja }: { pagina: PaginaEmpresas; loja: Loja }) {
  const [daLoja, setDaLoja] = useState<Marca | null>(null), [marca, setMarca] = useState<Marca | null>(null), [nome, setNome] = useState(""), [arquivo, setArquivo] = useState("");
  const [escolhidas, setEscolhidas] = useState<CenaDaPeca[]>([]), [quantidade, setQuantidade] = useState("30"), [erro, setErro] = useState(""), [aviso, setAviso] = useState(""), [escolhida, setEscolhida] = useState<string | null>(null), [giro, setGiro] = useState(0), [copiado, setCopiado] = useState(false);
  const cor = escolhida ?? CORES[0][1], vez = useRef(0);
  const vestida = marca ?? daLoja, personalizada = Boolean(marca || escolhida), naFoto = personalizada ? vestida : null;
  const { etapas, perguntas } = textos(loja), naLista = pecas.filter(p => escolhidas.includes(p.cena));
  const conjuntos = CONJUNTOS.map(c => ({ ...c, itens: c.itens.filter(i => pecas.some(p => p.cena === i)) })).filter(c => c.itens.length);
  const dados = [["Nome empresarial", loja.razaoSocial], ["CNPJ", loja.cnpj], ["Endereço", loja.endereco.replaceAll(" — ", ", ")], ["E-mail", loja.email]].filter(([, valor]) => valor);

  useEffect(() => { marcaDaImagem("/img/logo.svg").then(setDaLoja, () => {}); }, []);

  async function trocar(buscar: () => Promise<Marca | null>, girar = true) {
    const minha = ++vez.current;
    const nova = await buscar().catch(() => null);
    if (minha === vez.current) { if (nova) { setMarca(nova); if (girar) setGiro(g => g + 1); if (nova.tom) setEscolhida(nova.tom); } else setArquivo(""); setAviso(nova ? "" : "Não consegui abrir esse arquivo. Tente um PNG ou JPG."); }
  }
  function voltarParaALoja() { vez.current++; setMarca(null); setAviso(""); }
  function abrirArquivo(foto?: File) {
    if (!foto) return;
    const endereco = URL.createObjectURL(foto);
    setArquivo(foto.name);
    trocar(() => marcaDaImagem(endereco).finally(() => URL.revokeObjectURL(endereco)));
  }
  function escrever(texto: string) {
    setNome(texto);
    if (arquivo) return;
    if (texto.trim()) trocar(() => marcaDoNome(texto), false);
    else voltarParaALoja();
  }
  function tirarLogo() {
    setArquivo("");
    if (marca?.tom && escolhida === marca.tom) setEscolhida(null);
    if (nome.trim()) trocar(() => marcaDoNome(nome));
    else voltarParaALoja();
  }
  function comecarPor(itens: CenaDaPeca[]) {
    setErro(""); setEscolhidas(l => [...new Set([...l, ...itens])]);
    document.getElementById("orcamento")?.scrollIntoView({ block: "center" });
  }
  const marcar = (p: CenaDaPeca) => { setErro(""); setEscolhidas(l => l.includes(p) ? l.filter(x => x !== p) : [...l, p]); };

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!naLista.length) { setErro("Escolha pelo menos uma peça."); return; }
    if (!(Number(quantidade) >= 1)) { setErro("Diga quantas peças."); return; }
    const respostas = new FormData(evento.currentTarget), campo = (c: string) => String(respostas.get(c) ?? "").trim();
    const mensagem = [
      `Olá! Quero um orçamento${nome.trim() ? ` para a empresa ${nome.trim()}` : " de brindes para empresa"}.`,
      `Peças: ${naLista.map(p => p.nome).join(", ")}`, `Quantidade: ${quantidade}`, escolhida && `Cor: ${CORES.find(([, c]) => c === escolhida)?.[0].toLowerCase() ?? "a do logo"}`,
      campo("data") && `Para: ${campo("data").split("-").reverse().join("/")}`, campo("detalhe"), "Vou mandar o logo aqui na conversa.",
    ].filter(Boolean).join("\n");
    window.open(linkWhatsApp(loja.whatsapp, mensagem), "_blank", "noopener");
  }

  return (
    <div className="pe">
      <Topo marca={vestida} cor={cor} vez={giro} personalizada={personalizada}>
        <h1>Brindes com a marca da sua empresa</h1>
        <p>Canecas, garrafas e bottons com o seu logo. A partir de 10 peças, o valor é especial.</p>
        <a className="botao pe-ir" href="#pe-pedido">Pedir orçamento</a>
      </Topo>
      <section className="pe-marca" aria-labelledby="pe-marca">
          <div className="envolve pe-marca-dentro">
            <h2 id="pe-marca">Veja com a sua marca</h2>
            {arquivo ? <p className="pe-arquivo"><span>{arquivo}</span><button type="button" onClick={tirarLogo}>Tirar</button></p>
              : <label className="botao pe-enviar"><Icone nome="foto" tamanho={20} />Colocar meu logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => { abrirArquivo(e.target.files?.[0]); e.target.value = ""; }} /></label>}
            <input className="pe-nome" value={nome} onChange={e => escrever(e.target.value)} maxLength={28} placeholder={arquivo ? "Nome da empresa (opcional)" : "ou escreva o nome da empresa"} aria-label="Nome da empresa" autoComplete="organization" />
            <div className="pe-cores" role="group" aria-label="Cor das peças">
              {[...(marca?.tom ? [["Cor do seu logo", marca.tom]] : []), ...CORES].map(([n, c]) => <button key={n} type="button" aria-label={n} aria-pressed={escolhida === c} onClick={() => { setEscolhida(c); setGiro(g => g + 1); }}><i style={{ background: c }} /></button>)}
            </div>
            <small role="status">{aviso || "O logo fica só no seu aparelho."}</small>
          </div>
      </section>

      <section className="secao envolve pe-conjuntos" aria-labelledby="pe-conjuntos">
        <h2 id="pe-conjuntos">Por onde começar</h2>
        <ul>
          {conjuntos.map(c => (
            <li key={c.nome}>
              <Foto cena={c.cena} marca={naFoto} cor={cor} proporcao={0.75} />
              <h3>{c.nome}</h3><p>{c.texto}</p>
              <button type="button" className="pe-comecar" onClick={() => comecarPor(c.itens)}>Colocar no orçamento<Icone nome="setaDireita" tamanho={18} traco={2} /></button>
            </li>
          ))}
        </ul>
      </section>

      <form className="envolve pe-pedido" id="pe-pedido" onSubmit={enviar}>
        <fieldset className="pe-pecas">
          <legend>Escolha as peças</legend>
          <div className="pe-grade">
            {pecas.map(p => (
              <label key={p.cena} className="pe-cartao">
                <input type="checkbox" checked={escolhidas.includes(p.cena)} onChange={() => marcar(p.cena)} />
                <span className="pe-escolha"><Foto cena={p.cena} marca={naFoto} cor={cor} /><i aria-hidden="true"><Icone nome="check" tamanho={18} traco={2.6} /></i></span>
                <b>{p.nome}</b>
                <small>{p.medida ? <>{p.medida}<br /></> : null}{p.aPartirDe ? "1 unidade a partir de " : "1 unidade por "}{dinheiro(p.preco)}</small>
              </label>
            ))}
          </div>
          <a className="pe-todas" href="/categoria/empresas">Ver todas as peças para empresas<Icone nome="setaDireita" tamanho={18} traco={2} /></a>
        </fieldset>

        <div className="pe-orcamento" id="orcamento">
          <h2>Seu orçamento</h2>
          {naLista.length ? <ul className="pe-lista">{naLista.map(p => <li key={p.cena}><Foto cena={p.cena} marca={naFoto} cor={cor} />{p.nome}<button type="button" aria-label={`Tirar ${p.nome}`} onClick={() => marcar(p.cena)}><Icone nome="fechar" tamanho={18} /></button></li>)}</ul> : <p className="pe-resumo">Marque as peças que interessam.</p>}
          <div className="pe-quantas">
            <label htmlFor="pe-quantidade">Quantas peças?</label>
            <div>
              {QUANTIDADES.map(q => <button key={q} type="button" aria-pressed={quantidade === String(q)} onClick={() => setQuantidade(String(q))}>{q}</button>)}
              <input id="pe-quantidade" type="number" min={1} max={100000} inputMode="numeric" placeholder="Outra" value={QUANTIDADES.includes(Number(quantidade)) ? "" : quantidade} onChange={e => setQuantidade(e.target.value)} />
            </div>
          </div>
          <label className="campo"><span>Para quando? (opcional)</span><input name="data" type="date" /></label>
          <label className="campo"><span>Mais algum detalhe? (opcional)</span><textarea name="detalhe" rows={2} maxLength={500} /></label>
          <p className="orcamento-erro" role="alert">{erro}</p>
          <button className="botao botao-whatsapp botao-grande botao-bloco" type="submit"><Icone nome="whatsapp" tamanho={20} />Pedir orçamento</button>
          <p className="dica">O WhatsApp abre com o pedido escrito. A {loja.responsavel} responde com o valor e a arte.</p>
        </div>
      </form>

      <section className="secao envolve pe-como" aria-labelledby="pe-como">
        <Foto cena="fila" marca={naFoto} cor={cor} proporcao={0.66} descricao="Duas fileiras de canecas prontas com a marca da empresa" />
        <div>
          <h2 id="pe-como">Do logo até a entrega</h2>
          <ol>{etapas.map(([titulo, texto]) => <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>)}</ol>
        </div>
      </section>

      <section className="secao envolve pe-perguntas" aria-labelledby="pe-perguntas">
        <h2 id="pe-perguntas">Antes de pedir</h2>
        <div>{perguntas.map(([p, r], i) => <details key={p} open={i === 0}><summary>{p}<Icone nome="seta" tamanho={20} /></summary><p>{r}</p></details>)}</div>
        <aside className="pe-dados">
          <h3>Dados para cadastro de fornecedor</h3>
          <dl>{dados.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>
          <button type="button" className="botao pe-copiar" onClick={() => navigator.clipboard.writeText(dados.map(d => d.join(": ")).join("\n")).then(() => setCopiado(true), () => {})}><span role="status">{copiado ? "Dados copiados" : "Copiar dados"}</span></button>
        </aside>
      </section>
    </div>
  );
}
