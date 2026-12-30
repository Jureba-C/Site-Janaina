import { useEffect, useRef, useState, type FormEvent } from "react";
import { linkWhatsApp } from "../../../../server/loja/src/compartilhado";
import { Icone } from "../../../../server/loja/src/componentes/Icone";
import type { Cena } from "./cenas";
import { Foto } from "./Foto";
import { Topo } from "./Topo";
import { marcaDaImagem, marcaDoNome, type Marca } from "./marca";

const PECAS: { cena: Cena; nome: string; medida: string; preco: number; desde?: boolean }[] = [
  { cena: "peca-branca", nome: "Caneca porcelana branca", medida: "325 ml", preco: 40 },
  { cena: "peca-alca", nome: "Caneca alça e dentro colorida", medida: "325 ml", preco: 45 },
  { cena: "peca-preta", nome: "Caneca 100% preta", medida: "325 ml", preco: 50 },
  { cena: "peca-inox", nome: "Garrafa inox prata", medida: "500 ml", preco: 60 },
  { cena: "peca-basica", nome: "Garrafa de alumínio básica", medida: "500 ml", preco: 55 },
  { cena: "peca-termica", nome: "Garrafa térmica", medida: "500 ml", preco: 120 },
  { cena: "peca-mousepad", nome: "Mousepad personalizado", medida: "", preco: 25, desde: true },
  { cena: "peca-botton", nome: "Botton broche médio", medida: "4,4 cm", preco: 5, desde: true },
];
const CONJUNTOS: { cena: Cena; nome: string; texto: string; itens: string[] }[] = [
  { cena: "equipe", nome: "Para a equipe", texto: "Caneca para a mesa e garrafa para o dia a dia.", itens: ["Caneca porcelana branca", "Caneca 100% preta", "Garrafa inox prata"] },
  { cena: "eventos", nome: "Para eventos", texto: "Garrafa e caneca para entregar, botton para todo mundo usar.", itens: ["Caneca porcelana branca", "Garrafa térmica", "Botton broche médio"] },
  { cena: "clientes", nome: "Para clientes", texto: "Um presente com a sua marca, que fica na mesa deles.", itens: ["Caneca porcelana branca", "Caneca 100% preta"] },
];
const ETAPAS = [
  ["Você manda o logo", "Diga as peças, a quantidade e a data. O arquivo vai na conversa do WhatsApp."],
  ["Você aprova a arte", "A Janaina mostra a marca na peça e só produz depois do seu ok."],
  ["Você recebe pronto", "Enviamos para todo o Brasil, ou você retira na Asa Norte."],
];
const CORES = [["Terracota", "#C2521C"], ["Amarelo", "#F2B632"], ["Verde", "#1E6B4A"], ["Azul", "#1F4A8C"], ["Preto", "#1E1E20"]];
const QUANTIDADES = [10, 30, 50, 100];
const DADOS = [["Nome empresarial", "Janaina Rocha da Silva"], ["CNPJ", "53.393.446/0001-90"], ["Endereço", "CLN 215, Bloco B, Sala 210, Asa Norte, Brasília/DF, CEP 70874-520"], ["E-mail", "arte.canecasbsb@gmail.com"]];
const PERGUNTAS = [
  ["Qual é o pedido mínimo?", "Você pode pedir a partir de uma peça. O valor especial começa em 10 unidades."],
  ["Como mando o logo?", "Pela conversa do WhatsApp, em PDF, PNG ou foto."],
  ["Vejo a arte antes de produzir?", "Sim. A Janaina manda a arte no WhatsApp e só produz depois do seu ok."],
  ["Quanto tempo leva?", "Depende da quantidade. Diga a data no pedido e a Janaina responde se consegue entregar."],
  ["Vocês entregam?", "Enviamos para todo o Brasil. Em Brasília, dá para retirar na Asa Norte sem pagar frete."],
];

export function Empresas({ whatsapp }: { whatsapp: string }) {
  const [marca, setMarca] = useState<Marca | null>(null), [nome, setNome] = useState(""), [arquivo, setArquivo] = useState("");
  const [escolhidas, setEscolhidas] = useState<string[]>([]), [quantidade, setQuantidade] = useState("30"), [erro, setErro] = useState(""), [aviso, setAviso] = useState(""), [escolhida, setEscolhida] = useState<string | null>(null), [giro, setGiro] = useState(0), [copiado, setCopiado] = useState(false);
  const cor = escolhida ?? CORES[0][1];
  const daLoja = useRef<Marca | null>(null), vez = useRef(0);

  useEffect(() => { marcaDaImagem("/img/logo.svg").then(m => { daLoja.current = m; if (!vez.current) setMarca(m); }); }, []);

  async function trocar(buscar: () => Promise<Marca | null>, girar = true) {
    const minha = ++vez.current;
    const nova = await buscar().catch(() => null);
    if (minha === vez.current) { if (nova) { setMarca(nova); if (girar) setGiro(g => g + 1); if (nova.tom) setEscolhida(nova.tom); } else setArquivo(""); setAviso(nova ? "" : "Não consegui abrir esse arquivo. Tente um PNG ou JPG."); }
  }
  function abrirArquivo(foto?: File) {
    if (!foto) return;
    const endereco = URL.createObjectURL(foto);
    setArquivo(foto.name);
    trocar(() => marcaDaImagem(endereco).finally(() => URL.revokeObjectURL(endereco)));
  }
  function escrever(texto: string) {
    setNome(texto);
    if (!arquivo) trocar(() => texto.trim() ? marcaDoNome(texto) : Promise.resolve(daLoja.current), false);
  }
  function tirarLogo() { setArquivo(""); trocar(() => nome.trim() ? marcaDoNome(nome) : Promise.resolve(daLoja.current)); }
  function comecarPor(itens: string[]) {
    setErro(""); setEscolhidas(l => [...new Set([...l, ...itens])]);
    document.getElementById("orcamento")?.scrollIntoView({ block: "center" });
  }
  const marcar = (p: string) => { setErro(""); setEscolhidas(l => l.includes(p) ? l.filter(x => x !== p) : [...l, p]); };

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!escolhidas.length) { setErro("Escolha pelo menos uma peça."); return; }
    if (!(Number(quantidade) >= 1)) { setErro("Diga quantas peças."); return; }
    const dados = new FormData(evento.currentTarget), campo = (c: string) => String(dados.get(c) ?? "").trim();
    const mensagem = [
      `Olá! Quero um orçamento${nome.trim() ? ` para a empresa ${nome.trim()}` : " de brindes para empresa"}.`,
      `Peças: ${escolhidas.join(", ")}`, `Quantidade: ${quantidade}`, escolhida && `Cor: ${CORES.find(([, c]) => c === escolhida)?.[0].toLowerCase() ?? "a do logo"}`,
      campo("data") && `Para: ${campo("data").split("-").reverse().join("/")}`, campo("detalhe"), "Vou mandar o logo aqui na conversa.",
    ].filter(Boolean).join("\n");
    window.open(linkWhatsApp(whatsapp, mensagem), "_blank", "noopener");
  }

  return (
    <div className="pe">
      <Topo marca={marca} cor={cor} vez={giro}>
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
          {CONJUNTOS.map(c => (
            <li key={c.nome}>
              <Foto cena={c.cena} marca={marca} cor={cor} proporcao={0.75} />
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
            {PECAS.map(p => (
              <label key={p.cena} className="pe-cartao">
                <input type="checkbox" checked={escolhidas.includes(p.nome)} onChange={() => marcar(p.nome)} />
                <span className="pe-escolha"><Foto cena={p.cena} marca={marca} cor={cor} /><i aria-hidden="true"><Icone nome="check" tamanho={18} traco={2.6} /></i></span>
                <b>{p.nome}</b>
                <small>{p.medida ? <>{p.medida}<br /></> : null}{p.desde ? "Avulso a partir de " : "Avulsa por "}{p.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</small>
              </label>
            ))}
          </div>
          <a className="pe-todas" href="/categoria/empresas">Ver todas as peças para empresas<Icone nome="setaDireita" tamanho={18} traco={2} /></a>
        </fieldset>

        <div className="pe-orcamento" id="orcamento">
          <h2>Seu orçamento</h2>
          {escolhidas.length ? <ul className="pe-lista">{PECAS.filter(p => escolhidas.includes(p.nome)).map(p => <li key={p.cena}><Foto cena={p.cena} marca={marca} cor={cor} />{p.nome}<button type="button" aria-label={`Tirar ${p.nome}`} onClick={() => marcar(p.nome)}><Icone nome="fechar" tamanho={18} /></button></li>)}</ul> : <p className="pe-resumo">Marque as peças que interessam.</p>}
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
          <p className="dica">O WhatsApp abre com o pedido escrito. A Janaina responde com o valor e a arte.</p>
        </div>
      </form>

      <section className="secao envolve pe-como" aria-labelledby="pe-como">
        <Foto cena="fila" marca={marca} cor={cor} proporcao={0.66} descricao="Duas fileiras de canecas prontas com a marca da empresa" />
        <div>
          <h2 id="pe-como">Do logo até a entrega</h2>
          <ol>{ETAPAS.map(([titulo, texto]) => <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>)}</ol>
        </div>
      </section>

      <section className="secao envolve pe-perguntas" aria-labelledby="pe-perguntas">
        <h2 id="pe-perguntas">Antes de pedir</h2>
        <div>{PERGUNTAS.map(([p, r], i) => <details key={p} open={i === 0}><summary>{p}<Icone nome="seta" tamanho={20} /></summary><p>{r}</p></details>)}</div>
        <aside className="pe-dados">
          <h3>Dados para cadastro de fornecedor</h3>
          <dl>{DADOS.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>
          <button type="button" className="botao pe-copiar" onClick={() => navigator.clipboard.writeText(DADOS.map(d => d.join(": ")).join("\n")).then(() => setCopiado(true), () => {})}><span role="status">{copiado ? "Dados copiados" : "Copiar dados"}</span></button>
        </aside>
      </section>
    </div>
  );
}
