import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { dinheiro, enderecoDaFoto, linkWhatsApp } from "../compartilhado";
import { marcaDaImagem, marcaDoNome, type Marca } from "../componentes/empresas/marca";
import { CORES, Vitrine } from "../componentes/empresas/Vitrine";
import { Icone } from "../componentes/Icone";
import type { CenaDaPeca, Loja, PaginaEmpresas } from "../tipos";

const OCASIOES: { foto: string; nome: string; texto: string; itens: CenaDaPeca[] }[] = [
  { foto: "ocasiao-chegada", nome: "Chegada no time", texto: "Caneca e garrafa esperando na mesa no primeiro dia.", itens: ["peca-alca", "peca-termica"] },
  { foto: "ocasiao-evento", nome: "Dia de evento", texto: "Botton para todo mundo, caneca e garrafa para levar para casa.", itens: ["peca-alca", "peca-termica", "peca-botton"] },
  { foto: "ocasiao-fim-de-ano", nome: "Fim de ano", texto: "Um obrigado para a equipe e para os clientes, pronto para presente.", itens: ["peca-alca"] },
];
const QUANTIDADES = ["10", "30", "50", "100"];
const canais = (tom: string) => [1, 3, 5].map(i => parseInt(tom.slice(i, i + 2), 16));
const distancia = (a: string, b: string) => canais(a).reduce((soma, v, i) => soma + (v - canais(b)[i]) ** 2, 0);
const maisPerto = (tom: string) => [...CORES].sort((a, b) => distancia(a[1], tom) - distancia(b[1], tom))[0][1];

export function Empresas({ pagina: { pecas }, loja }: { pagina: PaginaEmpresas; loja: Loja }) {
  const [marca, setMarca] = useState<Marca | null>(null), [nome, setNome] = useState(""), [arquivo, setArquivo] = useState(""), [cor, setCor] = useState<string | null>(null), [aviso, setAviso] = useState("");
  const [escolhidas, setEscolhidas] = useState<CenaDaPeca[]>([]), [quantidade, setQuantidade] = useState("30"), [outra, setOutra] = useState(""), [erro, setErro] = useState(""), [noPedido, setNoPedido] = useState(false);
  const vez = useRef(0), pedido = useRef<HTMLElement>(null), { responsavel, retirada } = loja;
  const naLista = pecas.filter(p => escolhidas.includes(p.cena)), ocasioes = OCASIOES.filter(o => o.itens.every(i => pecas.some(p => p.cena === i)));
  const dados = [["Nome empresarial", loja.razaoSocial], ["CNPJ", loja.cnpj], ["Endereço", loja.endereco], ["E-mail", loja.email]].filter(([, valor]) => valor);
  const aoPintar = useCallback((deuCerto: boolean) => setAviso(deuCerto ? "" : "A prévia não abriu neste aparelho. Você pode mandar o logo pelo WhatsApp."), []);

  useEffect(() => {
    const olho = new IntersectionObserver(([e]) => setNoPedido(e.isIntersecting || e.boundingClientRect.top < 0));
    olho.observe(pedido.current!);
    return () => olho.disconnect();
  }, []);

  async function vestir(buscar: () => Promise<Marca | null>) {
    const minha = ++vez.current, nova = await buscar().catch(() => null);
    if (minha !== vez.current) return;
    if (nova) { setMarca(nova); if (nova.tom) setCor(maisPerto(nova.tom)); }
    else setArquivo("");
    setAviso(nova ? "" : "Não consegui abrir esse arquivo. Tente um PNG ou JPG.");
  }
  function semMarca() { vez.current++; setMarca(null); setAviso(""); }
  function abrirArquivo(foto?: File) {
    if (!foto) return;
    const endereco = URL.createObjectURL(foto);
    setArquivo(foto.name);
    vestir(() => marcaDaImagem(endereco).finally(() => URL.revokeObjectURL(endereco)));
  }
  function mostrarNome(texto: string) {
    if (texto.trim()) vestir(() => marcaDoNome(texto));
    else semMarca();
  }
  function marcar(peca: CenaDaPeca) { setErro(""); setEscolhidas(l => l.includes(peca) ? l.filter(p => p !== peca) : [...l, peca]); }
  function pedirConjunto(itens: CenaDaPeca[]) { setErro(""); setEscolhidas(itens); pedido.current!.scrollIntoView(); }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const respostas = new FormData(evento.currentTarget), campo = (c: string) => String(respostas.get(c) ?? "").trim();
    if (!naLista.length && !campo("detalhe")) { setErro("Marque pelo menos uma peça ou escreva o que você precisa."); return; }
    setErro("");
    window.open(linkWhatsApp(loja.whatsapp, [
      `Olá! Quero um orçamento para ${nome.trim() ? `a empresa ${nome.trim()}` : "a minha empresa"}.`,
      naLista.length && `Peças: ${naLista.map(p => p.nome).join(", ")}`, `Quantidade: ${outra || quantidade}`, cor && `Cor: ${CORES.find(([, tom]) => tom === cor)![0].toLowerCase()}`,
      campo("data") && `Para: ${campo("data").split("-").reverse().join("/")}`, campo("detalhe"), arquivo && "Vou mandar o logo aqui na conversa.",
    ].filter(Boolean).join("\n")), "_blank", "noopener");
  }

  return (
    <div className="pe">
      <section className="pe-topo">
        <div className="pe-topo-texto">
          <h1>Canecas e brindes com a cara da sua empresa</h1>
          <p>Canecas, garrafas e bottons com a sua marca e uma arte pensada para a ocasião. A partir de 10 peças, o valor é especial.</p>
          <div className="pe-acoes"><a className="botao botao-cheio botao-grande" href="#orcamento">Pedir orçamento</a><a className="botao botao-vazado botao-grande" href="#pe-marca">Ver com a minha marca</a></div>
        </div>
        <picture>
          <source media="(max-width: 859px)" srcSet={enderecoDaFoto("empresas", "topoM")} width={1000} height={960} />
          <img src={enderecoDaFoto("empresas", "topo")} alt="Canecas e garrafa com artes diferentes, cada uma em um nicho de cor" width={2000} height={1280} fetchPriority="high" />
        </picture>
      </section>

      {ocasioes.length ? <section className="envolve pe-ocasioes" aria-labelledby="pe-ocasioes">
        <h2 id="pe-ocasioes">Uma arte para cada ocasião</h2>
        <ul>
          {ocasioes.map(o => (
            <li key={o.foto}>
              <img src={enderecoDaFoto("empresas", o.foto)} alt="" width={1000} height={1250} loading="lazy" decoding="async" />
              <h3>{o.nome}</h3><p>{o.texto}</p>
              <button type="button" onClick={() => pedirConjunto(o.itens)}>Pedir este conjunto</button>
            </li>
          ))}
        </ul>
      </section> : null}

      <section id="pe-marca" aria-labelledby="pe-marca-titulo">
        <div className="envolve pe-marca-topo">
          <div><h2 id="pe-marca-titulo">Veja com a sua marca</h2><p>Escreva o nome ou coloque o logo. Ele fica só no seu aparelho.</p></div>
          <div className="pe-controles">
            {arquivo ? <p className="pe-arquivo"><span>{arquivo}</span><button type="button" onClick={() => { setArquivo(""); mostrarNome(nome); }}>Tirar</button></p>
              : <label className="botao botao-vazado botao-grande pe-enviar">Colocar logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => { abrirArquivo(e.target.files?.[0]); e.target.value = ""; }} /></label>}
            <input className="pe-nome" type="text" value={nome} onChange={e => { setNome(e.target.value); if (!arquivo) mostrarNome(e.target.value); }} maxLength={24} placeholder="Nome da empresa" aria-label="Nome da empresa" autoComplete="organization" />
            <div className="pe-cores" role="group" aria-label="Cor da empresa">
              {CORES.map(([n, tom]) => <button key={n} type="button" aria-label={n} aria-pressed={(cor ?? CORES[0][1]) === tom} onClick={() => setCor(tom)}><i style={{ background: tom }} /></button>)}
            </div>
          </div>
          <p className="pe-aviso" role="status">{aviso}</p>
        </div>
        <Vitrine marca={marca} cor={cor ?? CORES[0][1]} aoPintar={aoPintar} />
      </section>

      <section className="envolve pe-pecas" aria-labelledby="pe-pecas">
        <h2 id="pe-pecas">Escolha as peças</h2>
        <p>Preço de uma unidade, com a personalização. De 10 em diante, o valor é especial.</p>
        <div className="pe-grade">
          {pecas.map(p => (
            <label key={p.cena} className="pe-peca">
              <input type="checkbox" checked={escolhidas.includes(p.cena)} onChange={() => marcar(p.cena)} />
              <span><img src={enderecoDaFoto("empresas", p.cena)} alt="" width={640} height={640} loading="lazy" decoding="async" /><i aria-hidden="true"><Icone nome={escolhidas.includes(p.cena) ? "check" : "mais"} tamanho={20} traco={2.4} /></i></span>
              <b>{p.nome}</b>
              <small>{[p.medida, `${p.aPartirDe ? "a partir de " : ""}${dinheiro(p.preco)}`].filter(Boolean).join(", ")}</small>
            </label>
          ))}
        </div>
        <a className="pe-todas" href="/categoria/empresas">Ver todas as peças para empresas</a>
      </section>

      <section className="pe-pedido" id="orcamento" ref={pedido} aria-labelledby="pe-pedido">
        <div className="envolve pe-pedido-dentro">
          <div>
            <h2 id="pe-pedido">Peça o seu orçamento</h2>
            <ol>
              <li><b>Você manda o pedido</b><span>O WhatsApp abre com tudo escrito. O logo vai na conversa.</span></li>
              <li><b>A {responsavel} mostra a arte</b><span>Ela só produz depois do seu ok.</span></li>
              <li><b>Você recebe pronto</b><span>Enviamos para todo o Brasil{retirada ? ", ou você retira na Asa Norte" : ""}.</span></li>
            </ol>
          </div>
          <form onSubmit={enviar} noValidate>
            <div><b>Peças</b><p>{naLista.map(p => p.nome).join(", ") || "Marque as peças acima ou conte no campo de detalhe."}</p></div>
            <div role="group" aria-labelledby="pe-quantas">
              <b id="pe-quantas">Quantidade</b>
              <div className="pe-quantas">
                {QUANTIDADES.map(q => <button key={q} type="button" aria-pressed={!outra && quantidade === q} onClick={() => { setQuantidade(q); setOutra(""); }}>{q}</button>)}
                <input type="text" inputMode="numeric" maxLength={5} placeholder="Outra" aria-label="Outra quantidade" value={outra} onChange={e => setOutra(e.target.value.replace(/\D/g, "").replace(/^0+/, ""))} />
              </div>
            </div>
            <label><span>Para quando? <small>opcional</small></span><input name="data" type="date" /></label>
            <label><span>Algum detalhe? <small>opcional</small></span><textarea name="detalhe" rows={2} maxLength={500} /></label>
            <button className="botao botao-whatsapp botao-grande botao-bloco" type="submit">Pedir pelo WhatsApp</button>
            <p className="orcamento-erro" role="alert">{erro}</p>
          </form>
        </div>
      </section>

      <section className="envolve pe-fim">
        <div>
          <h2>Antes de pedir</h2>
          <details open><summary>Qual é o pedido mínimo?</summary><p>Uma peça. O valor especial começa em 10 unidades.</p></details>
          <details><summary>Preciso ter a arte pronta?</summary><p>Não. Mande o logo e conte a ocasião. A {responsavel} monta a arte e mostra antes de produzir.</p></details>
          <details><summary>Quanto tempo leva?</summary><p>Depende da quantidade. Diga a data no pedido e a {responsavel} responde se consegue entregar.</p></details>
        </div>
        <div>
          <h2>Cadastro de fornecedor</h2>
          <dl>{dados.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </section>
      {naLista.length && !noPedido ? <a className="pe-barra" href="#orcamento">{naLista.length} {naLista.length === 1 ? "peça escolhida" : "peças escolhidas"}. Pedir orçamento</a> : null}
    </div>
  );
}
