import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { enderecoDaFoto, linkWhatsApp } from "../../../../server/loja/src/compartilhado";
import { Icone } from "../../../../server/loja/src/componentes/Icone";
import { ArteCurva } from "../../../../server/loja/src/componentes/Previa";
import { corposNaTela } from "../../../../server/loja/src/modelo/formas";
import { CanecasQueGiram, claro } from "./CanecasQueGiram";
import { marcaDaImagem, marcaDoNome, type Marca } from "./marca";

const FACES: Record<string, { matriz: string; largura: number; altura: number; canto: number }> = {
  "botton": { matriz: "translate(55 64.5)", largura: 59, altura: 59, canto: 29.5 },
  "mousepad-retangular": { matriz: "translate(55 63.1)", largura: 77, altura: 62, canto: 4 },
};
const PECAS = [
  { peca: "caneca-branca", nome: "Caneca porcelana branca", medida: "325 ml", preco: 40, pintada: true },
  { peca: "caneca-laranja", nome: "Caneca alça e dentro colorida", medida: "325 ml", preco: 45 },
  { peca: "caneca-preta", nome: "Caneca 100% preta", medida: "325 ml", preco: 50, escura: true },
  { peca: "garrafa-inox", nome: "Garrafa inox prata", medida: "500 ml", preco: 60 },
  { peca: "basica", nome: "Garrafa de alumínio básica", medida: "500 ml", preco: 55 },
  { peca: "chopp", nome: "Caneca de chopp", medida: "445 ml", preco: 60 },
  { peca: "mousepad-retangular", nome: "Mousepad personalizado", medida: "", preco: 25, desde: true, pintada: true },
  { peca: "botton", nome: "Botton broche médio", medida: "4,4 cm", preco: 5, desde: true, pintada: true },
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

function MarcaNaPeca({ peca, marca, escura = false, cor = "", classe = "" }: { peca: string; marca: Marca | null; escura?: boolean; cor?: string; classe?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, ""), corpo = corposNaTela(peca)?.[0], face = FACES[peca];
  const cabe = (largura: number, altura: number) => { const l = Math.min(largura, altura * marca!.proporcao); return { width: l, height: l / marca!.proporcao, x: -l / 2, y: -l / marca!.proporcao / 2 }; };
  const imagem = (largura: number, altura: number) => <image href={cor ? (claro(cor) ? marca!.preta : marca!.branca) : escura ? marca!.branca : marca!.cor} {...cabe(largura, altura)} />;
  const centro = corpo?.cx ?? 55;
  return (
    <span className={`marca-peca ${classe}`} style={{ "--centro": `${((75 - centro) / 1.5).toFixed(2)}%` } as React.CSSProperties}>
      <img src={enderecoDaFoto("prateleira", `larga-${peca}`)} alt="" width={789} height={684} decoding="async" />
      {cor ? (
        <svg viewBox="0 0 150 130" aria-hidden="true" style={{ mixBlendMode: "multiply" }}>
          {corpo ? <path d={corpo.contorno} transform={`translate(${corpo.cx} ${corpo.cy})`} fill={cor} /> : <rect transform={face.matriz} x={-face.largura / 2} y={-face.altura / 2} width={face.largura} height={face.altura} rx={face.canto} fill={cor} />}
        </svg>
      ) : null}
      {marca ? (
        <svg viewBox="0 0 150 130" aria-hidden="true" style={{ mixBlendMode: escura || cor ? "normal" : "multiply" }}>
          {corpo ? <g transform={`translate(${corpo.cx} ${corpo.cy})`}><ArteCurva id={id} raio={corpo.raio} largura={corpo.raio * 1.62} fatias={24} queda={corpo.queda}>{imagem(corpo.raio * 1.54, corpo.altura * 0.56)}</ArteCurva></g>
            : face ? <g transform={face.matriz}>{imagem(face.largura * 0.66, face.altura * 0.5)}</g> : null}
        </svg>
      ) : null}
    </span>
  );
}

export function Empresas({ whatsapp }: { whatsapp: string }) {
  const [marca, setMarca] = useState<Marca | null>(null), [nome, setNome] = useState(""), [arquivo, setArquivo] = useState("");
  const [escolhidas, setEscolhidas] = useState<string[]>([]), [quantidade, setQuantidade] = useState("30"), [erro, setErro] = useState(""), [aviso, setAviso] = useState(""), [cor, setCor] = useState(CORES[0][1]), [giro, setGiro] = useState(0), [copiado, setCopiado] = useState(false);
  const daLoja = useRef<Marca | null>(null), vez = useRef(0);

  useEffect(() => { marcaDaImagem("/img/logo.svg").then(m => { daLoja.current = m; if (!vez.current) setMarca(m); }); }, []);

  async function trocar(buscar: () => Promise<Marca | null>, girar = true) {
    const minha = ++vez.current;
    const nova = await buscar().catch(() => null);
    if (minha === vez.current) { if (nova) { setMarca(nova); if (girar) setGiro(g => g + 1); if (nova.tom) setCor(nova.tom); } setAviso(nova ? "" : "Não consegui abrir esse arquivo. Tente um PNG ou JPG."); }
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
  const marcar = (p: string) => { setErro(""); setEscolhidas(l => l.includes(p) ? l.filter(x => x !== p) : [...l, p]); };

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!escolhidas.length) { setErro("Escolha pelo menos uma peça."); return; }
    if (!(Number(quantidade) >= 1)) { setErro("Diga quantas peças."); return; }
    const dados = new FormData(evento.currentTarget), campo = (c: string) => String(dados.get(c) ?? "").trim();
    const mensagem = [
      `Olá! Quero um orçamento${nome.trim() ? ` para a empresa ${nome.trim()}` : " de brindes para empresa"}.`,
      `Peças: ${escolhidas.join(", ")}`, `Quantidade: ${quantidade}`, `Cor: ${[...CORES].find(([, c]) => c === cor)?.[0].toLowerCase() ?? "a do logo"}`,
      campo("data") && `Para: ${campo("data").split("-").reverse().join("/")}`, campo("detalhe"), "Vou mandar o logo aqui na conversa.",
    ].filter(Boolean).join("\n");
    window.open(linkWhatsApp(whatsapp, mensagem), "_blank", "noopener");
  }

  return (
    <div className="pe">
      <section className="pe-topo">
        <div className="pe-topo-dentro">
          <div className="pe-texto">
            <h1>Brindes com a marca da sua empresa</h1>
            <p>Canecas, garrafas e botons com o seu logo. A partir de 10 peças, o valor é especial.</p>
            <a className="botao pe-ir" href="#orcamento">Pedir orçamento</a>
          </div>
          <CanecasQueGiram marca={marca} cor={cor} vez={giro} />
        </div>
        <div className="pe-marca">
          <div className="pe-marca-dentro">
            <h2>Veja com a sua marca</h2>
            {arquivo ? <p className="pe-arquivo"><span>{arquivo}</span><button type="button" onClick={tirarLogo}>Tirar</button></p>
              : <label className="botao pe-enviar"><Icone nome="foto" tamanho={20} />Colocar meu logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => { abrirArquivo(e.target.files?.[0]); e.target.value = ""; }} /></label>}
            <input className="pe-nome" value={nome} onChange={e => escrever(e.target.value)} maxLength={28} placeholder={arquivo ? "Nome da empresa (opcional)" : "ou escreva o nome da empresa"} aria-label="Nome da empresa" autoComplete="organization" />
            <div className="pe-cores" role="group" aria-label="Cor da caneca">
              {[...(marca?.tom ? [["Cor do seu logo", marca.tom]] : []), ...CORES].map(([n, c]) => <button key={n} type="button" aria-label={n} aria-pressed={cor === c} onClick={() => { setCor(c); setGiro(g => g + 1); }}><i style={{ background: c }} /></button>)}
            </div>
            <small role="status">{aviso || "O logo fica só no seu aparelho."}</small>
          </div>
        </div>
      </section>

      <form className="envolve pe-pedido" onSubmit={enviar}>
        <fieldset className="pe-pecas">
          <legend>Escolha as peças</legend>
          <div className="pe-grade">
            {PECAS.map(p => (
              <label key={p.peca} className="pe-cartao">
                <input type="checkbox" checked={escolhidas.includes(p.nome)} onChange={() => marcar(p.nome)} />
                <span className="pe-foto"><MarcaNaPeca peca={p.peca} marca={marca} escura={p.escura} cor={p.pintada ? cor : ""} classe={/^(garrafa|basica)/.test(p.peca) ? "pe-alta" : ""} /><i aria-hidden="true"><Icone nome="check" tamanho={18} traco={2.6} /></i></span>
                <b>{p.nome}</b>
                <small>{p.medida ? <>{p.medida}<br /></> : null}{p.desde ? "Avulso a partir de " : "Avulsa por "}{p.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</small>
              </label>
            ))}
          </div>
          <a className="pe-todas" href="/categoria/empresas">Ver todas as peças para empresas<Icone nome="setaDireita" tamanho={18} traco={2} /></a>
        </fieldset>

        <div className="pe-orcamento" id="orcamento">
          <h2>Seu orçamento</h2>
          <p className="pe-resumo" aria-live="polite">{escolhidas.length ? escolhidas.join(", ") : "Nenhuma peça escolhida ainda."}</p>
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
            <span className="pe-quadro"><span className="pe-folha">{marca ? <img src={marca.cor} alt="" /> : null}</span></span>
            <h3>Você manda o logo</h3><p>Diga as peças, a quantidade e a data. O arquivo vai na conversa do WhatsApp.</p>
          </li>
          <li>
            <span className="pe-quadro pe-conversa"><span className="pe-balao"><MarcaNaPeca peca="caneca-branca" marca={marca} cor={cor} /></span><span className="pe-balao pe-meu">Aprovado, pode fazer</span></span>
            <h3>Você aprova a arte</h3><p>A Janaina mostra a marca na peça e só produz depois do seu ok.</p>
          </li>
          <li>
            <span className="pe-quadro"><img className="pe-caixa" src={enderecoDaFoto("estudio", "remessa_fechada")} alt="" /></span>
            <h3>Você recebe pronto</h3><p>Enviamos para todo o Brasil, ou você retira na Asa Norte.</p>
          </li>
        </ol>
      </section>

      <section className="secao envolve pe-perguntas" aria-labelledby="pe-perguntas">
        <h2 id="pe-perguntas">Antes de pedir</h2>
        <div>{PERGUNTAS.map(([p, r]) => <details key={p}><summary>{p}<Icone nome="seta" tamanho={20} /></summary><p>{r}</p></details>)}</div>
        <aside className="pe-dados">
          <h3>Dados para cadastro de fornecedor</h3>
          <dl>{DADOS.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>
          <button type="button" className="botao pe-copiar" onClick={() => navigator.clipboard.writeText(DADOS.map(d => d.join(": ")).join("\n")).then(() => setCopiado(true), () => {})}><span role="status">{copiado ? "Dados copiados" : "Copiar dados"}</span></button>
        </aside>
      </section>
    </div>
  );
}
