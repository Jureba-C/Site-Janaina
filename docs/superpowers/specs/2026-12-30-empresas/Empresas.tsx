import { useEffect, useRef, useState, type FormEvent } from "react";
import { enderecoDaFoto, linkWhatsApp } from "../../../../server/loja/src/compartilhado";
import { Icone } from "../../../../server/loja/src/componentes/Icone";
import { claro, type Arte } from "./artes";
import { CenaDaMarca } from "./CenaDaMarca";
import { PecaVestida } from "./PecaVestida";
import { marcaDaImagem, marcaDoNome, type Marca } from "./marca";

const PECAS: { peca: string; arte: Arte; nome: string; medida: string; preco: number; desde?: boolean; alca?: boolean }[] = [
  { peca: "caneca-branca", arte: "mosaico", nome: "Caneca porcelana branca", medida: "325 ml", preco: 40 },
  { peca: "caneca-base", arte: "logo", nome: "Caneca alça e dentro colorida", medida: "325 ml", preco: 45, alca: true },
  { peca: "caneca-preta", arte: "logoClaro", nome: "Caneca 100% preta", medida: "325 ml", preco: 50 },
  { peca: "garrafa-inox", arte: "rotulo", nome: "Garrafa inox prata", medida: "500 ml", preco: 60 },
  { peca: "basica", arte: "rotulo", nome: "Garrafa de alumínio básica", medida: "500 ml", preco: 55 },
  { peca: "chopp", arte: "logo", nome: "Caneca de chopp", medida: "445 ml", preco: 60 },
  { peca: "mousepad-retangular", arte: "mosaico", nome: "Mousepad personalizado", medida: "", preco: 25, desde: true },
  { peca: "botton", arte: "lisa", nome: "Botton broche médio", medida: "4,4 cm", preco: 5, desde: true },
];
const CONJUNTOS: { nome: string; texto: string; fundo: string; itens: string[]; cena: [string, Arte | undefined, string][] }[] = [
  { nome: "Para a equipe", texto: "Caneca para a mesa e garrafa para o dia a dia.", fundo: "grafite", itens: ["Caneca porcelana branca", "Garrafa inox prata"], cena: [["garrafa-inox", "rotulo", "esquerda"], ["caneca-branca", "mosaico", "direita"]] },
  { nome: "Para eventos", texto: "Chopp na festa e botton para todo mundo usar.", fundo: "cinza", itens: ["Caneca de chopp", "Botton broche médio"], cena: [["chopp", "logo", "esquerda"], ["botton", "lisa", "direita"]] },
  { nome: "Para clientes", texto: "Um presente com a sua marca, que fica na mesa deles.", fundo: "marca", itens: ["Caneca 100% preta"], cena: [["presente", undefined, "esquerda"], ["caneca-preta", "logoClaro", "direita"]] },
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
  const cor = escolhida ?? CORES[0][1], comAlca = (p: { peca: string; alca?: boolean }) => p.alca ? `${p.peca}~${cor.slice(1).toLowerCase()}` : p.peca;
  const daLoja = useRef<Marca | null>(null), vez = useRef(0);

  useEffect(() => { marcaDaImagem("/img/logo.svg").then(m => { daLoja.current = m; if (!vez.current) setMarca(m); }); }, []);

  async function trocar(buscar: () => Promise<Marca | null>, girar = true) {
    const minha = ++vez.current;
    const nova = await buscar().catch(() => null);
    if (minha === vez.current) { if (nova) { setMarca(nova); if (girar) setGiro(g => g + 1); if (nova.tom) setEscolhida(nova.tom); } setAviso(nova ? "" : "Não consegui abrir esse arquivo. Tente um PNG ou JPG."); }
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
      <CenaDaMarca marca={marca} cor={escolhida} vez={giro}>
        <h1>Brindes com a marca da sua empresa</h1>
        <p>Canecas, garrafas e bottons com o seu logo. A partir de 10 peças, o valor é especial.</p>
        <a className="botao pe-ir" href="#orcamento">Pedir orçamento</a>
      </CenaDaMarca>
      <section className="pe-marca" aria-labelledby="pe-marca">
          <div className="envolve pe-marca-dentro">
            <h2 id="pe-marca">Veja com a sua marca</h2>
            {arquivo ? <p className="pe-arquivo"><span>{arquivo}</span><button type="button" onClick={tirarLogo}>Tirar</button></p>
              : <label className="botao pe-enviar"><Icone nome="foto" tamanho={20} />Colocar meu logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => { abrirArquivo(e.target.files?.[0]); e.target.value = ""; }} /></label>}
            <input className="pe-nome" value={nome} onChange={e => escrever(e.target.value)} maxLength={28} placeholder={arquivo ? "Nome da empresa (opcional)" : "ou escreva o nome da empresa"} aria-label="Nome da empresa" autoComplete="organization" />
            <div className="pe-cores" role="group" aria-label="Cor da caneca">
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
              <span className={`pe-cenario pe-${c.fundo}`} style={c.fundo === "marca" ? { backgroundColor: cor } : undefined}>{c.cena.map(([p, a, lado]) => <PecaVestida key={p} peca={p} arte={a} marca={marca} cor={cor} classe={`pe-${lado} pe-e-${p}`} />)}</span>
              <h3>{c.nome}</h3><p>{c.texto}</p>
              <button type="button" className="pe-comecar" onClick={() => comecarPor(c.itens)}>Colocar no orçamento<Icone nome="setaDireita" tamanho={18} traco={2} /></button>
            </li>
          ))}
        </ul>
      </section>

      <form className="envolve pe-pedido" onSubmit={enviar}>
        <fieldset className="pe-pecas">
          <legend>Escolha as peças</legend>
          <div className="pe-grade">
            {PECAS.map(p => (
              <label key={p.peca} className="pe-cartao">
                <input type="checkbox" checked={escolhidas.includes(p.nome)} onChange={() => marcar(p.nome)} />
                <span className="pe-foto"><PecaVestida peca={comAlca(p)} arte={p.arte} marca={marca} cor={cor} classe={`pe-e-${p.peca}`} /><i aria-hidden="true"><Icone nome="check" tamanho={18} traco={2.6} /></i></span>
                <b>{p.nome}</b>
                <small>{p.medida ? <>{p.medida}<br /></> : null}{p.desde ? "Avulso a partir de " : "Avulsa por "}{p.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</small>
              </label>
            ))}
          </div>
          <a className="pe-todas" href="/categoria/empresas">Ver todas as peças para empresas<Icone nome="setaDireita" tamanho={18} traco={2} /></a>
        </fieldset>

        <div className="pe-orcamento" id="orcamento">
          <h2>Seu orçamento</h2>
          {escolhidas.length ? <ul className="pe-lista">{PECAS.filter(p => escolhidas.includes(p.nome)).map(p => <li key={p.peca}><span><PecaVestida peca={comAlca(p)} arte={p.arte} marca={marca} cor={cor} classe={`pe-e-${p.peca}`} /></span>{p.nome}<button type="button" aria-label={`Tirar ${p.nome}`} onClick={() => marcar(p.nome)}><Icone nome="fechar" tamanho={18} /></button></li>)}</ul> : <p className="pe-resumo">Marque as peças que interessam.</p>}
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
        <h2 id="pe-como">Do logo até a entrega</h2>
        <ol>
          <li>
            <span className="pe-cenario pe-logo" style={{ backgroundColor: cor }}>{marca ? <img src={claro(cor) ? marca.preta : marca.branca} alt="" /> : null}</span>
            <h3>Você manda o logo</h3><p>Diga as peças, a quantidade e a data. O arquivo vai na conversa do WhatsApp.</p>
          </li>
          <li>
            <span className="pe-cenario pe-cinza"><span className="pe-celular"><img src="/img/painel/conferencia.webp" alt="" /><PecaVestida peca="caneca-branca" arte="mosaico" marca={marca} cor={cor} /></span></span>
            <h3>Você aprova a arte</h3><p>A Janaina mostra a marca na peça e só produz depois do seu ok.</p>
          </li>
          <li>
            <span className="pe-cenario pe-grafite"><span className="pe-remessa"><img src={enderecoDaFoto("estudio", "remessa_fundo")} alt="" /><PecaVestida peca="caneca-branca" arte="lisa" marca={marca} cor={cor} classe="pe-dentro-a" /><PecaVestida peca="caneca-branca" arte="mosaico" marca={marca} cor={cor} classe="pe-dentro-b" /><img src={enderecoDaFoto("estudio", "remessa_frente")} alt="" /></span></span>
            <h3>Você recebe pronto</h3><p>Enviamos para todo o Brasil, ou você retira na Asa Norte.</p>
          </li>
        </ol>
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
