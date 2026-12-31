import { Component, Suspense, lazy, useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent as EventoTeclado, type PointerEvent as EventoPonteiro, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { dinheiro, enderecoDaFoto, escolhasPadrao, geradorDeEstampa, linkWhatsApp, parcelas, pecasComVerso, precoNoPix, precoUnitario, regras, resumoDasEscolhas, validarEscolhas } from "../compartilhado";
import { CartaoProduto } from "../componentes/CartaoProduto";
import { Foto, urlDaFoto as urlDaFotoDoProduto } from "../componentes/Foto";
import { Icone, type NomeIcone } from "../componentes/Icone";
import { CenaPequena, PecaDoProduto, imagemDaPeca, pecaDoProduto } from "../componentes/Peca3d";
import { voarParaSacola } from "../estado/voo";
import { MandarPrevia } from "../componentes/MandarPrevia";
import { FONTES, PecaSvg, coresDaPeca, descricaoDaPrevia, useMedirTexto, type Lado } from "../componentes/Previa";
import { CalculoDeFrete } from "../componentes/CalculoDeFrete";
import { AvisoDeResolucao, CaixaDeAceite, Cuidados, Gabarito } from "../componentes/Conferencia";
import { ParedeDoEstudio } from "../componentes/Estudio";
import { corposDaPeca } from "../modelo/formas";
import { borrao } from "../estado/borrao";
import { carrinho } from "../estado/carrinho";
import { nomeGuardado } from "../estado/nome";
import { enviarFoto, urlDaFotoEnviada, lembrarFotoLocal } from "../estado/fotos";
import { estampaPropriaPublica, lembrarFotoDaEstampa } from "../estado/estampa-propria";
import { movimentoReduzido } from "../estado/revelar";
import { inclinacao, soltarFaiscas } from "../componentes/efeitos/efeitos";
import type { ConfigProduto, Escolhas, EstampaPropria, EstampaPublica, FotoDaEstampa, FotoEnviada, IdCampo, Loja, PaginaProduto, Personalizacao, Produto as TipoProduto } from "../tipos";
import { Voltar } from "../componentes/Rolagem";

type Padrao = Extract<EstampaPropria, { tipo: "padrao" }>;
type AbaDaEstampa = "loja" | "padrao" | "imagem";
const LIMITE_DA_FOTO = 15 * 1024 * 1024;

interface RiscoAceito {
  aceitas: string[];
  aceitar: (ids: string[], sim: boolean) => void;
}

const prepararPrevia3D = () => lazy(() => import("../componentes/Previa3D"));
let Previa3D = prepararPrevia3D();

class Tentar3D extends Component<{ children: ReactNode; aoFalhar: () => void }, { quebrou: boolean }> {
  state = { quebrou: false };
  static getDerivedStateFromError() {
    return { quebrou: true };
  }
  componentDidCatch() {
    Previa3D = prepararPrevia3D();
    this.props.aoFalhar();
  }
  render() {
    return this.state.quebrou ? null : this.props.children;
  }
}

const ICONES_DOS_EXTRAS: Record<string, NomeIcone> = {
  "Tampa de bambu para caneca": "tampa",
  "Caixa de presente": "presente",
  "Mini buquê de flores secas": "buque",
  "Caixa de MDF com tampa personalizada": "caixaMdf",
};

function usaFotos(produto: TipoProduto, escolhas: Escolhas): boolean {
  const pers = produto.config.personalizacao;
  if (!pers.ativa || pers.fotos.max === 0) return false;
  if (!pers.artes.some(a => a === "fotos" || a === "foto")) return true;
  const arte = escolhas.personalizacao.arte || pers.artes[0];
  return arte === "fotos" || arte === "foto";
}

function escalaNaTela(elemento: SVGGraphicsElement, svg: SVGSVGElement): number {
  const m = elemento.getScreenCTM();
  const escala = m ? Math.hypot(m.a, m.b) : 0;
  return escala || svg.getBoundingClientRect().width / 360;
}

function estampaDe(produto: TipoProduto, escolhas: Escolhas, paraGuardar = false): EstampaPublica | null {
  const id = escolhas.personalizacao.estampa;
  const daLoja = id ? (produto.estampasDisponiveis || []).find(e => e.id === id) ?? null : null;
  return daLoja ?? estampaPropriaPublica(produto.config, escolhas, paraGuardar);
}

function temEstampas(produto: TipoProduto): boolean {
  const permitida = regras.estampaPropriaPermitida(produto.config);
  return Boolean(produto.config.estampas?.ativa && (produto.estampasDisponiveis?.length || permitida.padrao || permitida.imagem));
}

async function prepararFoto(arquivo: File | undefined): Promise<{ foto: FotoDaEstampa; arquivo: File }> {
  if (!arquivo) throw new Error("");
  if (!arquivo.type.startsWith("image/")) throw new Error(`"${arquivo.name}" não é uma imagem.`);
  if (arquivo.size > LIMITE_DA_FOTO) throw new Error(`"${arquivo.name}" passa de 15 MB.`);
  const foto = await enviarFoto(arquivo);
  lembrarFotoLocal(foto.id, arquivo);
  return { foto, arquivo };
}

function Paleta({ rotulo, valor, mudar }: { rotulo: string; valor: string; mudar: (hex: string) => void }) {
  const nome = regras.PALETA_DA_ESTAMPA.find(c => c.hex === valor)?.nome ?? valor;
  return (
    <div className="montador-linha">
      <p className="montador-rotulo">{rotulo}: <span>{nome}</span></p>
      <div className="cores cores-estampa" role="group" aria-label={rotulo}>
        {regras.PALETA_DA_ESTAMPA.map(c => (
          <button key={c.hex} type="button" className={`cor${valor === c.hex ? " ativo" : ""}`} aria-pressed={valor === c.hex} aria-label={c.nome} title={c.nome} onClick={() => mudar(c.hex)}>
            <span style={{ background: c.hex }} />
          </button>
        ))}
      </div>
    </div>
  );
}

function MontadorDePadrao({ valor, mudar }: { valor: Padrao; mudar: (p: Partial<Padrao>) => void }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [tMin, tMax] = regras.LIMITES_DA_ESTAMPA.tamanho;
  const [eMin, eMax] = regras.LIMITES_DA_ESTAMPA.espaco;
  async function aoEscolherFoto(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    setErro("");
    setEnviando(true);
    try {
      const enviada = await prepararFoto(arquivo);
      await lembrarFotoDaEstampa(enviada.foto.id, enviada.arquivo);
      mudar({ motivo: "foto", foto: enviada.foto });
    } catch (e) {
      if (e instanceof Error && e.message) setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <div className="montador">
      <p className="montador-rotulo">Desenho: <span>{regras.MOTIVOS_DA_ESTAMPA.find(m => m.id === valor.motivo)?.nome}</span></p>
      <div className="motivos" role="group" aria-label="Desenho da estampa">
        {regras.MOTIVOS_DA_ESTAMPA.filter(m => m.id !== "foto").map(m => (
          <button key={m.id} type="button" className={`motivo${valor.motivo === m.id ? " ativo" : ""}`} aria-pressed={valor.motivo === m.id} onClick={() => mudar({ motivo: m.id, foto: undefined })}>
            <svg viewBox="0 0 24 24" aria-hidden="true" style={{ background: valor.fundo }} dangerouslySetInnerHTML={{ __html: geradorDeEstampa.desenhoDoMotivo(m.id, valor.cor, valor.fundo) }} />
            <span>{m.nome}</span>
          </button>
        ))}
        <label className={`motivo motivo-foto${valor.motivo === "foto" ? " ativo" : ""}${enviando ? " enviando" : ""}`}>
          {valor.motivo === "foto" && valor.foto ? <img src={urlDaFotoEnviada(valor.foto) ?? ""} alt="" width={40} height={40} /> : <Icone nome="envio" tamanho={26} traco={1.5} />}
          <span>{enviando ? "Enviando…" : valor.motivo === "foto" ? "Trocar foto" : "Sua foto"}</span>
          <input type="file" accept="image/*" className="visualmente-oculto" onChange={aoEscolherFoto} disabled={enviando} aria-label="Usar uma foto sua como desenho da estampa" />
        </label>
        <p className="visualmente-oculto" role="status">{enviando ? "Enviando a foto…" : ""}</p>
      </div>
      {erro ? <p className="mensagem-erro" role="alert">{erro}</p> : null}
      {valor.motivo === "foto" ? null : <Paleta rotulo="Cor do desenho" valor={valor.cor} mudar={cor => mudar({ cor })} />}
      <Paleta rotulo="Fundo" valor={valor.fundo} mudar={fundo => mudar({ fundo })} />
      <div className="montador-faixas">
        <label className="faixa">
          <span>Tamanho do desenho <strong>{valor.tamanho} mm</strong></span>
          <input type="range" min={tMin} max={tMax} step={1} value={valor.tamanho} onChange={e => mudar({ tamanho: Number(e.target.value) })} />
        </label>
        <label className="faixa">
          <span>Espaço entre eles <strong>{valor.espaco} mm</strong></span>
          <input type="range" min={eMin} max={eMax} step={1} value={valor.espaco} onChange={e => mudar({ espaco: Number(e.target.value) })} />
        </label>
      </div>
      <label className="marcar">
        <input type="checkbox" checked={valor.xadrez} onChange={e => mudar({ xadrez: e.target.checked })} />
        <span>Alternar as fileiras</span>
      </label>
    </div>
  );
}

function EnvioDaImagem({ produto, escolhas, aoEscolher }: { produto: TipoProduto; escolhas: Escolhas; aoEscolher: (e: EstampaPropria | undefined) => void }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const atual = escolhas.personalizacao.estampaPropria;
  const foto = atual?.tipo === "imagem" ? atual.foto : null;
  const medida = regras.medidaDaPeca(produto.config, escolhas);
  const px = (mm: number) => Math.round((mm / 25.4) * 300);
  async function aoEscolherArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    setErro("");
    setEnviando(true);
    try {
      const enviada = await prepararFoto(arquivo);
      aoEscolher({ tipo: "imagem", foto: enviada.foto });
    } catch (e) {
      if (e instanceof Error && e.message) setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <div className="envio-fotos envio-estampa">
      <div className="envio-fotos-topo">
        {foto ? <img className="envio-estampa-amostra" src={urlDaFotoEnviada(foto) ?? ""} alt="Imagem enviada para a estampa" width={72} height={48} /> : <Icone nome="envio" tamanho={32} traco={1.5} />}
        <div>
          <strong>{foto ? "Imagem enviada" : "Envie a imagem da estampa"}</strong>
          <span>Ela cobre a peça toda ({medida.largura} × {medida.altura} mm). O ideal é {px(medida.largura)} × {px(medida.altura)} px; o que sobrar é cortado pelo centro.</span>
        </div>
        <label className="botao botao-cheio">
          {enviando ? "Enviando…" : foto ? "Trocar" : "Escolher"}
          <input type="file" accept="image/*" className="visualmente-oculto" onChange={aoEscolherArquivo} disabled={enviando} aria-label="Escolher a imagem da estampa" />
        </label>
        <p className="visualmente-oculto" role="status">{enviando ? "Enviando a foto…" : ""}</p>
      </div>
      {erro ? <p className="mensagem-erro" role="alert">{erro}</p> : null}
    </div>
  );
}

function SeletorDeEstampa({ produto, escolhas, aoEscolher, aoEscolherPropria, risco }: { produto: TipoProduto; risco: RiscoAceito; escolhas: Escolhas; aoEscolher: (id: string | undefined) => void; aoEscolherPropria: (e: EstampaPropria | undefined) => void }) {
  const lista = produto.estampasDisponiveis || [];
  const permitida = regras.estampaPropriaPermitida(produto.config);
  const propria = escolhas.personalizacao.estampaPropria;
  const abas: AbaDaEstampa[] = [];
  if (lista.length) abas.push("loja");
  if (permitida.padrao) abas.push("padrao");
  if (permitida.imagem) abas.push("imagem");
  const [aba, setAba] = useState<AbaDaEstampa>(propria?.tipo ?? abas[0] ?? "loja");
  const [colecao, setColecao] = useState("");
  const [todas, setTodas] = useState(false);
  if (!temEstampas(produto)) return null;
  const atual = abas.includes(aba) ? aba : abas[0];
  const obrigatoria = Boolean(produto.config.estampas?.obrigatoria);
  const colecoes = [...new Set(lista.map(e => e.colecao))];
  const filtradas = colecao ? lista.filter(e => e.colecao === colecao) : lista;
  const escolhida = estampaDe(produto, escolhas);
  const daLoja = escolhas.personalizacao.estampa;
  const posicaoEscolhida = filtradas.findIndex(e => e.id === daLoja);
  const visiveis = todas || posicaoEscolhida >= ESTAMPAS_DE_INICIO ? filtradas : filtradas.slice(0, ESTAMPAS_DE_INICIO);
  const padrao: Padrao = propria?.tipo === "padrao" ? propria : regras.ESTAMPA_PROPRIA_PADRAO;
  const NOMES: Record<AbaDaEstampa, string> = { loja: "Da loja", padrao: "Montar padrão", imagem: "Enviar imagem" };
  function trocarAba(nova: AbaDaEstampa) {
    setAba(nova);
    if (nova === "padrao" && propria?.tipo !== "padrao") aoEscolherPropria({ ...regras.ESTAMPA_PROPRIA_PADRAO });
  }
  return (
    <fieldset className="grupo-escolha seletor-estampa">
      <legend>Estampa: <span>{escolhida ? escolhida.nome : "sem estampa"}</span></legend>
      {abas.length > 1 ? (
        <div className="abas-estampa" role="group" aria-label="Como escolher a estampa">
          {abas.map(a => <button key={a} type="button" className={`aba-estampa${atual === a ? " ativo" : ""}`} aria-pressed={atual === a} onClick={() => trocarAba(a)}>{NOMES[a]}</button>)}
        </div>
      ) : null}
      {(atual === "padrao" || atual === "imagem") && permitida.preco > 0 ? <p className="dica">Estampa criada por você: + {dinheiro(permitida.preco)}</p> : null}
      {atual === "loja" ? (
        <>
          {colecoes.length > 1 ? (
            <select className="colecao" aria-label="Coleção de estampas" value={colecao} onChange={e => setColecao(e.target.value)}>
              <option value="">Todas</option>
              {colecoes.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          ) : null}
          <div className="estampas-grade">
            {obrigatoria ? null : (
              <button type="button" className={`estampa-opcao estampa-nenhuma${escolhida ? "" : " ativo"}`} aria-pressed={!escolhida} onClick={() => aoEscolher(undefined)}>
                <span className="estampa-amostra" aria-hidden="true" />
                <span className="estampa-nome">Sem estampa</span>
              </button>
            )}
            {visiveis.map(e => (
              <button key={e.id} type="button" className={`estampa-opcao${daLoja === e.id ? " ativo" : ""}`} aria-pressed={daLoja === e.id} onClick={() => aoEscolher(e.id)}>
                <img className="estampa-amostra" src={e.miniatura} alt="" width={120} height={80} loading="lazy" decoding="async" />
                <span className="estampa-nome">{e.nome}</span>
                {e.preco > 0 ? <small>+ {dinheiro(e.preco)}</small> : null}
              </button>
            ))}
          </div>
          {filtradas.length > visiveis.length ? (
            <button type="button" className="botao botao-vazado mais-estampas" onClick={() => setTodas(true)}>Ver todas as estampas ({filtradas.length})</button>
          ) : null}
        </>
      ) : null}
      {atual === "padrao" ? <MontadorDePadrao valor={padrao} mudar={p => aoEscolherPropria({ ...padrao, ...p })} /> : null}
      {atual === "imagem" ? <EnvioDaImagem produto={produto} escolhas={escolhas} aoEscolher={aoEscolherPropria} /> : null}
      {atual !== "loja" ? <AvisoDeResolucao config={produto.config} escolhas={escolhas} onde="estampa" {...risco} /> : null}
      {atual !== "loja" && propria && !obrigatoria ? (
        <button type="button" className="botao-link tirar-estampa" onClick={() => aoEscolherPropria(undefined)}>Tirar a estampa</button>
      ) : null}
    </fieldset>
  );
}

function MiniPrevia({ produto, escolhas, lado, aquecida }: { produto: TipoProduto; escolhas: Escolhas; lado: Lado; aquecida: boolean }) {
  const [mostrar, setMostrar] = useState(false);
  const medir = useMedirTexto();
  useEffect(() => {
    const palco = document.querySelector(".galeria-palco");
    const caixa = document.querySelector(".caixa-personalizar");
    if (!palco || !caixa || !("IntersectionObserver" in window)) return;
    const estreita = window.matchMedia("(max-width: 1099px) and (max-height: 520px)");
    let palcoVisivel = true;
    let mexendo = false;
    let editando = true;
    const atualizar = () => {
      const topo = document.querySelector(".cabecalho")?.getBoundingClientRect().bottom ?? 0;
      document.documentElement.style.setProperty("--topo-livre", `${Math.max(0, Math.round(topo))}px`);
      setMostrar(estreita.matches && mexendo && editando && !palcoVisivel);
    };
    const observador = new IntersectionObserver(([e]) => { palcoVisivel = e.isIntersecting; atualizar(); }, { rootMargin: "-72px 0px 0px 0px", threshold: 0.45 });
    observador.observe(palco);
    const daCaixa = new IntersectionObserver(([e]) => { editando = e.isIntersecting; atualizar(); }, { rootMargin: "-250px 0px 0px 0px" });
    daCaixa.observe(caixa);
    const mexeu = () => { mexendo = true; setTimeout(atualizar); };
    caixa.addEventListener("focusin", mexeu);
    caixa.addEventListener("input", mexeu);
    caixa.addEventListener("click", mexeu);
    estreita.addEventListener("change", atualizar);
    return () => {
      observador.disconnect();
      daCaixa.disconnect();
      caixa.removeEventListener("focusin", mexeu);
      caixa.removeEventListener("input", mexeu);
      caixa.removeEventListener("click", mexeu);
      estreita.removeEventListener("change", atualizar);
    };
  }, []);
  if (!mostrar) return null;
  return (
    <button type="button" className={`mini-previa${["garrafa", "copo"].includes(produto.config.molde) ? " alta" : ""}`} onClick={() => document.querySelector(".galeria-palco")?.scrollIntoView({ behavior: "smooth", block: "center" })} aria-label="Ver a prévia grande">
      <CenaPequena nome={produto.nome} config={produto.config} escolhas={escolhas} lado={lado} aquecida={aquecida} urlDaFoto={urlDaFotoEnviada} estampa={estampaDe(produto, escolhas)} medir={medir} fatias={24} />
      <span className="mini-previa-nome"><Icone nome="busca" tamanho={15} traco={2} />Ver maior</span>
    </button>
  );
}

function useCanecaQueAcompanha(palco: RefObject<HTMLDivElement | null>, acompanha: boolean, mostrarPrevia?: () => void) {
  const mostrar = useRef(mostrarPrevia);
  mostrar.current = mostrarPrevia;
  useEffect(() => {
    const caixa = document.querySelector(".caixa-personalizar");
    const estreita = window.matchMedia("(max-width: 1099px) and (min-height: 521px)");
    const mexeu = () => { if (estreita.matches) setTimeout(() => mostrar.current?.()); };
    for (const nome of ["focusin", "input", "click"]) caixa?.addEventListener(nome, mexeu);
    return () => { for (const nome of ["focusin", "input", "click"]) caixa?.removeEventListener(nome, mexeu); };
  }, []);
  useEffect(() => {
    const cena = palco.current;
    const grade = cena?.closest<HTMLElement>(".produto-grade");
    const caixa = grade?.querySelector(".caixa-personalizar");
    if (!acompanha || !cena || !grade || !caixa) return;
    const estreita = window.matchMedia("(max-width: 1099px) and (min-height: 521px)");
    let pedido = 0;
    const ajustar = () => {
      pedido = 0;
      if (!estreita.matches) { cena.removeAttribute("style"); cena.classList.remove("pequena", "foi"); document.documentElement.style.removeProperty("--faixa-real"); return; }
      const topo = document.querySelector<HTMLElement>(".cabecalho")?.offsetHeight ?? 0;
      document.documentElement.style.setProperty("--topo-livre", `${topo}px`);
      const estilo = getComputedStyle(cena);
      const corte = parseFloat(estilo.getPropertyValue("--corte")) || 0;
      const inteira = cena.offsetHeight - corte + Math.min(0, parseFloat(estilo.marginBottom) || 0);
      const faixa = Math.min(inteira, grade.querySelector<HTMLElement>(".faixa-medida")?.offsetHeight ?? inteira);
      document.documentElement.style.setProperty("--faixa-real", `${faixa}px`);
      const subiu = topo - grade.getBoundingClientRect().top - (parseFloat(estilo.marginTop) || 0) - corte;
      const visivel = Math.max(faixa, inteira - Math.max(0, subiu));
      const peca = cena.querySelector<HTMLElement>("span.galeria-previa");
      const chao = (peca ? peca.offsetTop + peca.offsetHeight * 0.78 : cena.offsetHeight * 0.86) - corte;
      const andou = Math.min(1, Math.max(0, scrollY / Math.max(1, scrollY - subiu + inteira - faixa)));
      const junta = andou * andou * (3 - 2 * andou);
      const fim = faixa - 14;
      cena.style.setProperty("--visivel", `${visivel}px`);
      cena.style.setProperty("--fundo", String(visivel / inteira));
      cena.style.setProperty("--encolhe", String(1 + (Math.min(1, (fim - 8) / chao) - 1) * junta));
      cena.style.setProperty("--desce", `${(fim - chao) * junta}px`);
      cena.classList.toggle("pequena", andou === 1);
      cena.classList.toggle("foi", caixa.getBoundingClientRect().bottom < topo + faixa + 60);
    };
    const pedir = () => { pedido ||= requestAnimationFrame(ajustar); };
    const mostrarCampo = ({ target }: Event) => {
      const abas = caixa.querySelector(".passos-abas"), campo = target as HTMLElement;
      if (!estreita.matches || !abas || abas.contains(campo) || !campo.matches(":focus-visible")) return;
      const falta = campo.getBoundingClientRect().top - abas.getBoundingClientRect().bottom - 34;
      if (falta < -34) window.scrollBy({ top: falta, behavior: "instant" });
    };
    caixa.addEventListener("focusin", mostrarCampo);
    const tamanho = new ResizeObserver(pedir);
    tamanho.observe(cena);
    ajustar();
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    return () => {
      cancelAnimationFrame(pedido);
      tamanho.disconnect();
      caixa.removeEventListener("focusin", mostrarCampo);
      removeEventListener("scroll", pedir);
      removeEventListener("resize", pedir);
      cena.removeAttribute("style");
      cena.classList.remove("pequena", "foi");
    };
  }, [acompanha]);
}

function Galeria({ produto, escolhas, lado, setLado, aquecida, setAquecida, fotoSelecionada, aoTocarFoto }: {
  produto: TipoProduto;
  escolhas: Escolhas;
  lado: Lado;
  setLado: (l: Lado) => void;
  aquecida: boolean;
  setAquecida: (a: boolean) => void;
  fotoSelecionada: number;
  aoTocarFoto?: (indice: number, evento: EventoPonteiro<SVGElement>) => void;
}) {
  const [vista, setVista] = useState(-1);
  const [tresD, setTresD] = useState<"" | "abrindo" | "aberto">("");
  const [falhou3d, setFalhou3d] = useState(false);
  const anterior = useRef({ lado, aquecida });
  const efeito = useRef("");
  const ultimaPeca = useRef<string | null>(null);
  if (anterior.current.lado !== lado) efeito.current = " vira";
  else if (anterior.current.aquecida !== aquecida) efeito.current = aquecida ? " aquece" : " esfria";
  anterior.current = { lado, aquecida };
  const medir = useMedirTexto();
  const config = produto.config;
  const temPrevia = config.molde !== "nenhum" && (config.personalizacao.ativa || produto.fotos.length === 0);
  const mostrandoFoto = vista >= 0 || !temPrevia;
  const indiceFoto = vista >= 0 ? vista : 0;
  const temVerso = config.personalizacao.ativa && config.personalizacao.verso;
  const descricao = descricaoDaPrevia(produto.nome, config, escolhas, lado, aquecida, estampaDe(produto, escolhas)?.nome);
  const estampa = estampaDe(produto, escolhas);
  const noPalco = pecaDoProduto(produto.nome, config, escolhas, aquecida);
  if (noPalco && ultimaPeca.current && ultimaPeca.current !== noPalco && !efeito.current) efeito.current = " peca-troca";
  ultimaPeca.current = noPalco;
  useEffect(() => {
    if (temVerso && noPalco && pecasComVerso.includes(noPalco.split("~")[0])) new Image().src = imagemDaPeca("verso", noPalco);
  }, [temVerso, noPalco]);
  const pode3d = Boolean(noPalco && corposDaPeca(noPalco)) && config.personalizacao.ativa;
  const modo3d = tresD !== "" && pode3d;
  const acompanha = config.personalizacao.ativa && config.molde !== "nenhum" && !mostrandoFoto;
  const palco = useRef<HTMLDivElement>(null);
  useCanecaQueAcompanha(palco, acompanha, temPrevia ? () => setVista(-1) : undefined);
  return (
    <div className="galeria">
      <div ref={palco} className={`galeria-palco${acompanha ? " acompanha" : ""}${["garrafa", "copo"].includes(config.molde) ? "" : noPalco?.includes("coracao") ? " baixa alca-larga" : /^(caneca-dourada|colher)/.test(noPalco || "") ? " baixa mais-alta" : " baixa"}${mostrandoFoto ? " com-foto" : noPalco ? " cena-palco" : ""}`}>
        {mostrandoFoto && !produto.fotos.length ? (
          <div className="galeria-sem-foto" role="img" aria-label={produto.nome}><span className="cursiva">{produto.nome}</span></div>
        ) : mostrandoFoto && produto.fotos[indiceFoto] ? (
          <div className="galeria-inclina" {...inclinacao}>
            <Foto src={produto.fotos[indiceFoto]} alt={`${produto.nome}, foto ${indiceFoto + 1}`} larguras={[600, 900]} sizes="(max-width: 900px) 100vw, 620px" largura={620} altura={620} className="galeria-foto" prioridade />
          </div>
        ) : (
          <>
            {noPalco ? <img className="cena-fundo" src={enderecoDaFoto("prateleira", "palco_cinza")} alt="" fetchPriority="high" style={borrao("palco_cinza")} /> : <ParedeDoEstudio className="estudio-galeria" />}
            {modo3d && noPalco ? (
              <Tentar3D aoFalhar={() => { setTresD(""); setFalhou3d(true); }}><Suspense fallback={<p className="previa-3d-aviso" role="status">Preparando o 3D…</p>}>
                <Previa3D peca={noPalco} config={config} escolhas={escolhas} lado={lado} estampa={estampa} aquecida={aquecida} rotulo={`${descricao}, em 3D`} aoAbrir={() => setTresD(atual => (atual ? "aberto" : ""))} />
              </Suspense></Tentar3D>
            ) : null}
            {tresD === "aberto" && modo3d ? null : noPalco ? (
              <PecaDoProduto key={`${lado}-${aquecida}-${noPalco}`} nome={produto.nome} rotulo={descricao} cena="palco" escala={1.02} modo="larga" classe={`galeria-previa${efeito.current}`} prioridade tamanhos="(max-width: 900px) 100vw, 620px"
                config={config} escolhas={escolhas} lado={lado} aquecida={aquecida} urlDaFoto={urlDaFotoEnviada} estampa={estampa} medir={medir} fotoSelecionada={aoTocarFoto ? fotoSelecionada : undefined} aoTocarFoto={aoTocarFoto} />
            ) : (
              <svg key={`${lado}-${aquecida}`} className={`galeria-previa${efeito.current}`} viewBox="0 0 360 380" role="img" aria-label={descricao}>
                <PecaSvg config={config} escolhas={escolhas} lado={lado} aquecida={aquecida} urlDaFoto={urlDaFotoEnviada} estampa={estampa} medir={medir} fotoSelecionada={aoTocarFoto ? fotoSelecionada : undefined} aoTocarFoto={aoTocarFoto} urlDaFotoDoMolde={config.moldeFoto?.foto ? urlDaFotoDoProduto(config.moldeFoto.foto, 900) : null} noEstudio />
              </svg>
            )}
            {acompanha ? <button type="button" className="ver-maior" tabIndex={-1} aria-label="Ver a prévia grande" onClick={() => window.scrollTo({ top: 0, behavior: movimentoReduzido() ? "instant" : "smooth" })} /> : null}
          </>
        )}
      </div>
      {!mostrandoFoto ? (
        <div className="galeria-abaixo">
          {temVerso ? (
            <div role="tablist" aria-label="Lado da peça" className="galeria-lados">
              {(["frente", "verso"] as Lado[]).map(l => (
                <button key={l} type="button" role="tab" aria-selected={lado === l} className={lado === l ? "ativo" : undefined} onClick={() => setLado(l)}>{l === "frente" ? "Frente" : "Verso"}</button>
              ))}
            </div>
          ) : null}
          {config.magica ? (
            <button type="button" className="botao botao-escuro galeria-calor" aria-pressed={aquecida} onClick={() => setAquecida(!aquecida)}>
              <Icone nome="calor" tamanho={18} />{aquecida ? <><span className="so-largo">Ver a caneca fria</span><span className="so-curto">Esfriar</span></> : <><span className="so-largo">Ver com bebida quente</span><span className="so-curto">Esquentar</span></>}
            </button>
          ) : null}
          {pode3d ? (
            <button type="button" className="botao botao-escuro galeria-3d" onClick={() => { setFalhou3d(false); setTresD(modo3d ? "" : "abrindo"); }}>
              <Icone nome="girar" tamanho={18} />{modo3d ? "Sair do 3D" : "Ver em 3D"}
            </button>
          ) : null}
          {falhou3d && !modo3d ? <p className="galeria-nota" role="status">O 3D não carregou. Confira a internet e toque de novo.</p> : null}
          {modo3d ? <p className="galeria-nota">Arraste a peça para girar.</p> : null}
        </div>
      ) : null}
      {(temPrevia ? 1 : 0) + produto.fotos.length > 1 ? (
        <div className="galeria-miniaturas" role="group" aria-label="Fotos do produto">
          {temPrevia ? (
            <button type="button" className={`galeria-miniatura miniatura-previa${!mostrandoFoto ? " ativa" : ""}`} aria-pressed={!mostrandoFoto} onClick={() => setVista(-1)}>Prévia</button>
          ) : null}
          {produto.fotos.map((foto, i) => (
            <button key={foto} type="button" className={`galeria-miniatura${mostrandoFoto && indiceFoto === i ? " ativa" : ""}`} aria-pressed={mostrandoFoto && indiceFoto === i} aria-label={`Ver foto ${i + 1}`} onClick={() => setVista(i)}>
              <Foto src={foto} alt="" larguras={[160]} sizes="120px" largura={120} altura={120} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function CampoDeTexto({ id, campo, valor, aoMudar, multilinha = false }: { id: IdCampo; campo: { rotulo: string; limite: number; obrigatorio: boolean }; valor: string; aoMudar: (v: string) => void; multilinha?: boolean }) {
  const passou = valor.length > campo.limite;
  const sinais = id === "observacoes" ? null : regras.avisoDeSinais(valor);
  const errado = passou || Boolean(sinais);
  const ajuda = `${id}-ajuda`;
  const exemplos: Record<IdCampo, string> = { nome: "Ex.: Madrinha Lara", frase: "Ex.: obrigada por tanto amor", data: "Ex.: 12.04.2027", observacoes: "Ex.: tirar o fundo da foto, centralizar o nome" };
  return (
    <div className={`campo campo-personalizacao${multilinha ? " campo-largo" : ""}`}>
      <label htmlFor={`pers-${id}`}>{campo.rotulo}{campo.obrigatorio ? <span className="obrigatorio"> (obrigatório)</span> : null}</label>
      {multilinha ? (
        <textarea id={`pers-${id}`} value={valor} rows={2} placeholder={exemplos[id]} aria-describedby={ajuda} aria-invalid={errado} onChange={e => aoMudar(e.target.value)} />
      ) : (
        <input id={`pers-${id}`} type="text" value={valor} placeholder={exemplos[id]} aria-describedby={ajuda} aria-invalid={errado} onChange={e => aoMudar(e.target.value)} />
      )}
      <span id={ajuda} className={`contador-letras${errado ? " passou" : ""}`} aria-live={errado ? "polite" : "off"}>
        {passou ? `Passou ${valor.length - campo.limite} ${valor.length - campo.limite === 1 ? "letra" : "letras"} do limite de ${campo.limite}. Encurte um pouquinho.` : sinais ?? `${valor.length} de ${campo.limite} letras`}
      </span>
    </div>
  );
}

function EnvioDeFotos({ produto, fotos, setFotos, selecionada, setSelecionada }: {
  produto: TipoProduto;
  fotos: FotoEnviada[];
  setFotos: (f: FotoEnviada[]) => void;
  selecionada: number;
  setSelecionada: (i: number) => void;
}) {
  const { min, max } = produto.config.personalizacao.fotos;
  const [enviando, setEnviando] = useState(0);
  const [erro, setErro] = useState("");
  const atual = useRef(fotos);
  atual.current = fotos;

  async function aoEscolher(evento: ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(evento.target.files || []);
    evento.target.value = "";
    setErro("");
    const vagas = max - atual.current.length;
    if (arquivos.length > vagas) setErro(vagas > 0 ? `Cabem só mais ${vagas} ${vagas === 1 ? "foto" : "fotos"} nesta peça.` : `Esta peça aceita até ${max} ${max === 1 ? "foto" : "fotos"}. Tire uma para trocar.`);
    for (const arquivo of arquivos.slice(0, Math.max(0, vagas))) {
      if (!arquivo.type.startsWith("image/")) { setErro(`"${arquivo.name}" não é uma foto.`); continue; }
      if (arquivo.size > 15 * 1024 * 1024) { setErro(`"${arquivo.name}" passa de 15 MB.`); continue; }
      setEnviando(n => n + 1);
      try {
        const enviada = await enviarFoto(arquivo);
        lembrarFotoLocal(enviada.id, arquivo);
        const nova: FotoEnviada = { ...enviada, x: 0, y: 0, zoom: 1 };
        setFotos([...atual.current, nova]);
        setSelecionada(atual.current.length);
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não deu para enviar a foto. Tente de novo.");
      } finally {
        setEnviando(n => n - 1);
      }
    }
  }

  function ajustar(indice: number, mudanca: Partial<FotoEnviada>) {
    setFotos(fotos.map((f, i) => (i === indice ? { ...f, ...mudanca } : f)));
  }

  return (
    <div className="envio-fotos">
      <div className="envio-fotos-topo">
        <Icone nome="envio" tamanho={32} traco={1.5} />
        <div>
          <strong>Envie {min > 1 ? `de ${min} a ${max}` : max === 1 ? "1" : `de 1 a ${max}`} {max === 1 ? "foto" : "fotos"}</strong>
          <span>JPG ou PNG, até 15 MB cada. Fotos de rosto bem iluminadas ficam melhores.</span>
        </div>
        <label className={`botao botao-cheio${fotos.length >= max ? " desativado" : ""}`}>
          {enviando > 0 ? "Enviando…" : "Escolher"}
          <input type="file" accept="image/*" multiple={max > 1} className="visualmente-oculto" onChange={aoEscolher} disabled={fotos.length >= max} aria-label="Escolher fotos para a arte" />
        </label>
        <p className="visualmente-oculto" role="status">{enviando ? "Enviando a foto…" : ""}</p>
      </div>
      {erro ? <p className="mensagem-erro" role="alert">{erro}</p> : null}
      {fotos.length ? (
        <ul className="fotos-enviadas">
          {fotos.map((f, i) => (
            <li key={f.id} className={i === selecionada ? "selecionada" : undefined}>
              <button type="button" className="foto-enviada" onClick={() => setSelecionada(i)} aria-pressed={i === selecionada} aria-label={`Ajustar a foto ${i + 1}`}>
                <img src={urlDaFotoEnviada(f) ?? ""} alt="" width={56} height={56} style={f.giro || f.espelho ? { transform: `rotate(${f.giro || 0}deg) scaleX(${f.espelho ? -1 : 1})` } : undefined} />
              </button>
              <div className="foto-controles" role="group" aria-label={`Foto ${i + 1}`}>
                <button type="button" className="botao-icone" onClick={() => { ajustar(i, { giro: ((f.giro || 0) + 90) % 360 }); setSelecionada(i); }} aria-label={`Girar a foto ${i + 1}`} title="Girar"><Icone nome="girarFoto" tamanho={20} /></button>
                <button type="button" className="botao-icone" onClick={() => { ajustar(i, { espelho: !f.espelho }); setSelecionada(i); }} aria-label={`Espelhar a foto ${i + 1}`} aria-pressed={Boolean(f.espelho)} title="Espelhar"><Icone nome="espelhar" tamanho={20} /></button>
                <button type="button" className="botao-icone" onClick={() => { setFotos(fotos.filter((_, j) => j !== i)); setSelecionada(Math.max(0, i - 1)); }} aria-label={`Tirar a foto ${i + 1}`}><Icone nome="lixeira" tamanho={20} /></button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {fotos[selecionada] ? (
        <div className="foto-ajuste">
          <label className="faixa">
            <span>Zoom da foto {selecionada + 1} <strong>{Math.round(fotos[selecionada].zoom * 100)}%</strong></span>
            <input type="range" min={1} max={3} step={0.05} value={fotos[selecionada].zoom} onChange={e => ajustar(selecionada, { zoom: Number(e.target.value) })} />
          </label>
          {fotos[selecionada].zoom > 1 ? (["x", "y"] as const).map(eixo => (
            <label key={eixo} className="faixa faixa-posicao">
              <span>{eixo === "x" ? "Para os lados" : "Para cima e baixo"}</span>
              <input type="range" min={-1} max={1} step={0.05} value={fotos[selecionada][eixo]} onChange={e => ajustar(selecionada, { [eixo]: Number(e.target.value) })} />
            </label>
          )) : null}
          <button type="button" className="botao-link" onClick={() => ajustar(selecionada, { x: 0, y: 0, zoom: 1, giro: 0, espelho: false })}>Centralizar</button>
        </div>
      ) : null}
      {fotos.length ? <p className="dica">Arraste a foto na prévia para escolher o enquadramento. Use os botões para girar ou espelhar.</p> : null}
    </div>
  );
}

function Personalizar({ cores: coresDaPecaToda, nomeDasCores, produto, escolhas, mudar, fotoSelecionada, setFotoSelecionada, setLado, aoEscolherEstampa, aoEscolherPropria, risco }: {
  cores: ReactNode;
  nomeDasCores: string;
  produto: TipoProduto;
  risco: RiscoAceito;
  escolhas: Escolhas;
  mudar: (p: Partial<Personalizacao>) => void;
  fotoSelecionada: number;
  setFotoSelecionada: (i: number) => void;
  setLado: (l: Lado) => void;
  aoEscolherEstampa: (id: string | undefined) => void;
  aoEscolherPropria: (e: EstampaPropria | undefined) => void;
}) {
  const pers = produto.config.personalizacao;
  const p = escolhas.personalizacao;
  const campos = pers.campos;
  const medir = useMedirTexto();
  const estampa = estampaDe(produto, escolhas);
  const soFoto = (p.arte || pers.artes[0]) === "foto";
  const temTexto = Boolean(campos.frase || (!soFoto && (campos.nome || campos.data)));
  const cores = regras.coresDoTexto(produto.config, escolhas);
  const temCor = cores.length > 1 && !soFoto;
  const corAtual = cores.find(c => c.id === p.corTexto);
  const comFotos = usaFotos(produto, escolhas);
  const passos = ([
    temEstampas(produto) && ["estampa", "Estampa"],
    temTexto && ["nome", "Nome"],
    (pers.artes.length > 1 || comFotos) && ["arte", pers.artes.length > 1 ? "Arte" : "Fotos"],
    (pers.letras.length > 1 || temCor) && ["letra", pers.letras.length > 1 ? "Letra" : "Cor do texto"],
    coresDaPecaToda !== null && ["cor", nomeDasCores],
  ] as (false | [string, string])[]).filter(x => x !== false);
  const [aberto, setAberto] = useState("");
  const atual = passos.some(([id]) => id === aberto) ? aberto : passos[0]?.[0];
  const seguinte = passos[passos.findIndex(([id]) => id === atual) + 1];
  const caixa = useRef<HTMLDivElement>(null);
  const [vistos, setVistos] = useState<string[]>([]);
  const escreveu = [p.frase, ...(soFoto ? [] : [p.nome, p.data])].some(texto => texto?.trim());
  const feito = (id: string) => (id === "nome" ? escreveu : vistos.includes(id) && !(id === "arte" && comFotos && !p.fotos?.length));
  const marcarVisto = () => { if (atual) setVistos(v => [...v, atual]); };

  function abrir(id: string) {
    marcarVisto();
    setAberto(id);
    const topo = caixa.current?.getBoundingClientRect().top;
    if (topo === undefined || !window.matchMedia("(max-width: 1099px)").matches) return;
    const faixa = parseFloat(document.documentElement.style.getPropertyValue("--faixa-real")) || (document.querySelector(".faixa-medida")?.getBoundingClientRect().height ?? 0);
    const cabecalho = document.querySelector(".cabecalho")?.getBoundingClientRect().height ?? 0;
    window.scrollTo({ top: topo + window.scrollY - cabecalho - faixa, behavior: movimentoReduzido() ? "instant" : "smooth" });
  }

  function andar(evento: EventoTeclado<HTMLElement>) {
    const passo = evento.key === "ArrowRight" ? 1 : evento.key === "ArrowLeft" ? -1 : 0;
    if (!passo) return;
    evento.preventDefault();
    const novo = passos[(passos.findIndex(([id]) => id === atual) + passo + passos.length) % passos.length][0];
    abrir(novo);
    document.getElementById(`aba-${novo}`)?.focus({ preventScroll: true });
  }

  const painel = (id: string) => ({ id: `painel-${id}`, className: "passo-painel", hidden: atual !== id, ...(passos.length > 1 ? { role: "tabpanel", "aria-labelledby": `aba-${id}` } : {}) });

  function trocarArte(id: string, botao: HTMLElement) {
    const antes = botao.getBoundingClientRect().top;
    flushSync(() => { mudar({ arte: id }); setLado("frente"); });
    window.scrollBy({ top: botao.getBoundingClientRect().top - antes, behavior: "instant" });
  }

  return (
    <div className="caixa-personalizar" ref={caixa}>
      <span className="faixa-medida" aria-hidden="true" />
      <h2>Personalize {produto.config.molde === "caneca" ? "a sua" : "do seu jeito"}</h2>
      <div className="passos-escolhas">
      {passos.length > 1 ? (
        <div className="passos-abas" role="tablist" aria-label="Partes da personalização" onKeyDown={andar}>
          {passos.map(([id, nome], i) => <button key={id} id={`aba-${id}`} type="button" role="tab" aria-selected={atual === id} aria-controls={`painel-${id}`} tabIndex={atual === id ? 0 : -1} onClick={() => abrir(id)}><span className="passo-marca" aria-hidden="true">{feito(id) ? <Icone nome="check" tamanho={14} traco={2.6} /> : i + 1}</span>{nome}{feito(id) ? <span className="visualmente-oculto">, feito</span> : null}</button>)}
        </div>
      ) : null}
      {temEstampas(produto) ? <div {...painel("estampa")}><SeletorDeEstampa produto={produto} escolhas={escolhas} aoEscolher={aoEscolherEstampa} aoEscolherPropria={aoEscolherPropria} risco={risco} /></div> : null}
      {temTexto ? (
        <div {...painel("nome")}>
        <fieldset className="grupo-escolha">
          <legend className="visualmente-oculto">O que vai escrito</legend>
          <div className="campos-duplos">
            {campos.nome && !soFoto ? <CampoDeTexto id="nome" campo={campos.nome} valor={p.nome || ""} aoMudar={v => { mudar({ nome: v }); setLado("frente"); }} /> : null}
            {campos.frase ? <CampoDeTexto id="frase" campo={campos.frase} valor={p.frase || ""} aoMudar={v => { mudar({ frase: v }); if (pers.verso) setLado("verso"); }} /> : null}
            {campos.data && !soFoto ? <CampoDeTexto id="data" campo={campos.data} valor={p.data || ""} aoMudar={v => { mudar({ data: v }); setLado("frente"); }} /> : null}
          </div>
          {campos.nome && !soFoto && !p.nome?.trim() && produto.config.capa?.nome ? <p className="dica">“{produto.config.capa.nome}” é só um exemplo. Sem nome, a peça sai {estampa ? "só com a estampa" : "sem esse texto"}.</p> : null}
        </fieldset>
        </div>
      ) : null}
      <div {...painel("arte")}>
      {pers.artes.length > 1 ? (
        <fieldset className="grupo-escolha">
          <legend>Arte: <span>{regras.nomeDaArte(p.arte || pers.artes[0])}</span></legend>
          <div className={`artes-grade artes-${pers.artes.length}`}>
            {pers.artes.map(id => {
              const ativo = (p.arte || pers.artes[0]) === id;
              return (
                <button key={id} type="button" aria-pressed={ativo} className={`arte-opcao${ativo ? " ativo" : ""}`} onClick={e => trocarArte(id, e.currentTarget)}>
                  <span className="arte-amostra">
                    <CenaPequena nome={produto.nome} config={produto.config} escolhas={{ ...escolhas, personalizacao: { ...p, arte: id } }} lado="frente" aquecida urlDaFoto={urlDaFotoEnviada} estampa={estampa} medir={medir} fatias={8} />
                  </span>
                  <span className="arte-nome">{regras.nomeDaArte(id)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}
      {comFotos ? (
        <EnvioDeFotos produto={produto} fotos={p.fotos || []} setFotos={fotos => mudar({ fotos })} selecionada={fotoSelecionada} setSelecionada={setFotoSelecionada} />
      ) : null}
      {comFotos ? <AvisoDeResolucao config={produto.config} escolhas={escolhas} onde="foto" {...risco} /> : null}
      </div>
      <div {...painel("letra")}>
      {pers.letras.length > 1 ? (
        <fieldset className="grupo-escolha">
          <legend>Estilo da letra</legend>
          <div className="letras">
            {pers.letras.map(id => {
              const f = FONTES[id];
              return (
                <button key={id} type="button" aria-pressed={p.letra === id} className={`letra${p.letra === id ? " ativo" : ""}`} onClick={() => mudar({ letra: id })}>
                  <span style={{ fontFamily: f.familia, fontWeight: f.peso, fontStyle: f.estilo, textTransform: f.caixa, letterSpacing: `${f.espaco}em`, fontSize: id === "cursiva" ? 30 : id === "classica" ? 22 : id === "delicada" ? 15 : 19 }}>{(p.nome?.trim() || produto.config.capa?.nome || "Lara").split(/\s+/).pop()}</span>
                  <span className="letra-nome">{regras.nomeDaLetra(id)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}
      {temCor ? (
        <fieldset className="grupo-escolha">
          <legend>Cor do texto: <span>{corAtual?.nome ?? "automática"}</span></legend>
          <div className="cores">
            <button type="button" className={`cor cor-automatica${corAtual ? "" : " ativo"}`} aria-pressed={!corAtual} aria-label="Automática, a que mais aparece nesta peça" title="Automática" onClick={() => mudar({ corTexto: undefined })}>
              <span style={{ background: regras.tintaDoTexto(produto.config, { ...escolhas, personalizacao: {} }) }}>A</span>
            </button>
            {cores.map(c => (
              <button key={c.id} type="button" className={`cor${corAtual?.id === c.id ? " ativo" : ""}`} aria-pressed={corAtual?.id === c.id} aria-label={c.nome} title={c.nome} onClick={() => mudar({ corTexto: c.id })}>
                <span style={{ background: c.hex }} />
              </button>
            ))}
          </div>
          <p className="dica">Só aparecem as cores que dão boa leitura nesta peça.{corAtual?.id === "dourado" ? " O dourado é impresso em tom chapado, sem brilho de metal." : ""}</p>
        </fieldset>
      ) : null}
      </div>
      {coresDaPecaToda ? <div {...painel("cor")}>{coresDaPecaToda}</div> : null}
      {passos.length > 1 ? (
        <button type="button" className="botao botao-vazado passo-seguinte" onClick={() => {
          if (seguinte) return abrir(seguinte[0]);
          marcarVisto();
          document.querySelector(".sem-nome, .caixa-aceite, .comprar")?.scrollIntoView({ block: "center", behavior: movimentoReduzido() ? "instant" : "smooth" });
        }}>{seguinte ? `Continuar para ${seguinte[1].toLowerCase()}` : "Conferir a peça"}</button>
      ) : null}
      </div>
      {campos.observacoes ? <details className="recado" open={p.observacoes ? true : undefined}><summary>Deixar um recado para a Janaina</summary><CampoDeTexto id="observacoes" campo={campos.observacoes} valor={p.observacoes || ""} aoMudar={v => mudar({ observacoes: v })} multilinha /></details> : null}
      <label className="marcar">
        <input type="checkbox" checked={p.aprovarWhatsApp !== false} onChange={e => mudar({ aprovarWhatsApp: e.target.checked })} />
        <span>Quero <strong>aprovar a arte pelo WhatsApp</strong> antes da produção<small>A prévia é ilustrativa. A Janaina ajusta a arte à mão.</small></span>
      </label>
    </div>
  );
}

function Avisos({ loja, produto }: { loja: Loja; produto: TipoProduto }) {
  return (
    <ul className="confianca" aria-label="Prazo, pagamento e retirada">
      <li><Icone nome="relogio" tamanho={20} /><span><strong>Produção</strong> {loja.prazoProducao ? `em ${loja.prazoProducao} ${loja.prazoProducao === 1 ? "dia útil" : "dias úteis"}` : "combinada pelo WhatsApp"}</span></li>
      {produto.config.personalizacao.ativa ? <li><Icone nome="lapis" tamanho={20} /><span>Você <strong>aprova a arte</strong> antes da produção</span></li> : null}
      <li><Icone nome="cartao" tamanho={20} /><span><strong>10% off no Pix</strong> ou 3x sem juros</span></li>
      {loja.retirada ? <li><Icone nome="local" tamanho={20} /><span><strong>Retirada grátis</strong> na Asa Norte</span></li> : null}
      <li><Icone nome="cadeado" tamanho={20} /><span>Pagamento seguro pelo <strong>Mercado Pago</strong></span></li>
      <li><Icone nome="caixas" tamanho={20} /><span>A partir de {regras.QTD_CONDICAO_ESPECIAL} unidades, <a href={linkWhatsApp(loja.whatsapp, `Olá! Quero ${regras.QTD_CONDICAO_ESPECIAL} unidades ou mais de ${produto.nome}.`)} target="_blank" rel="noopener noreferrer">condição especial</a></span></li>
    </ul>
  );
}

const ESTAMPAS_DE_INICIO = 11;

function temGuias(produto: TipoProduto, loja: Loja): boolean {
  const { molde, categorias } = produto.config;
  if (["flor", "nenhum"].includes(molde) || !regras.precisaDeAceite(produto.config)) return false;
  return !loja.gabaritoEm || categorias.some(c => loja.gabaritoEm?.includes(c));
}

function comCorQueAparece(config: ConfigProduto, escolhas: Escolhas): Escolhas {
  const { corTexto } = escolhas.personalizacao;
  if (!corTexto || regras.coresDoTexto(config, escolhas).some(c => c.id === corTexto)) return escolhas;
  return { ...escolhas, personalizacao: { ...escolhas.personalizacao, corTexto: undefined } };
}

export function Produto({ pagina, loja }: { pagina: PaginaProduto; loja: Loja }) {
  const produto = pagina.produto;
  const config = produto.config;
  const [escolhas, setEscolhas] = useState<Escolhas>(() => escolhasPadrao(produto));
  const [qtd, setQtd] = useState(config.qtdMinima || 1);
  const [lado, setLado] = useState<Lado>("frente");
  const adicionando = useRef(false);
  const [aquecida, setAquecida] = useState(config.magica);
  const [fotoSelecionada, setFotoSelecionada] = useState(0);
  const [erros, setErros] = useState<string[]>([]);
  const [adicionado, setAdicionado] = useState(false);
  const arrasto = useRef<{ indice: number; x: number; y: number; fx: number; fy: number; escala: number; sobra: number } | null>(null);
  const soltarArrasto = useRef<(() => void) | null>(null);
  useEffect(() => () => soltarArrasto.current?.(), []);
  const caixaDeErros = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!erros.length) return;
    caixaDeErros.current?.focus({ preventScroll: true });
    caixaDeErros.current?.scrollIntoView({ block: "center" });
  }, [erros]);

  const [conferido, setConferido] = useState("");
  const [aceitas, setAceitas] = useState<string[]>([]);
  useEffect(() => { setErros([]); }, [escolhas, qtd, conferido, aceitas]);

  const paraConferir = JSON.stringify([escolhas.variacoes, { ...escolhas.personalizacao, observacoes: undefined, aprovarWhatsApp: undefined }]);
  const parada = regras.combinacaoParada(config, escolhas);
  const risco: RiscoAceito = {
    aceitas,
    aceitar: (ids, sim) => setAceitas(atuais => [...atuais.filter(id => !ids.includes(id)), ...(sim ? ids : [])]),
  };

  useEffect(() => {
    const pedido = new URLSearchParams(window.location.search), cor = pedido.get("cor");
    const estampa = produto.estampasDisponiveis.find(e => e.id === pedido.get("estampa"));
    if (estampa) setEscolhas(e => comCorQueAparece(config, { ...e, personalizacao: regras.comEstampaEscolhida(e.personalizacao, estampa) }));
    const grupo = config.variacoes.find(g => g.previa === "alca" && g.opcoes.some(o => o.id === cor && !o.esgotado));
    if (cor && grupo) setEscolhas(e => ({ ...e, variacoes: { ...e.variacoes, [grupo.id]: cor } }));
  }, [config, produto.estampasDisponiveis]);

  const [editando, setEditando] = useState("");
  useEffect(() => {
    const linha = carrinho.linhaEmEdicao(produto.id);
    if (linha) {
      const { variacoes, adicionais, personalizacao } = linha.escolhas;
      const existe = (grupo: string, id: string) => config.variacoes.some(g => g.id === grupo && g.opcoes.some(o => o.id === id));
      setEditando(linha.chave);
      setQtd(linha.qty);
      setEscolhas(e => ({
        variacoes: { ...e.variacoes, ...Object.fromEntries(Object.entries(variacoes || {}).filter(([grupo, id]) => existe(grupo, id))) },
        adicionais: (adicionais || []).filter(id => config.adicionais.some(a => a.id === id)),
        personalizacao: { ...e.personalizacao, ...personalizacao, aceite: undefined, aceiteResolucao: undefined },
      }));
      return;
    }
    const nome = produto.recebeNome ? nomeGuardado() : "";
    if (!nome) return;
    setEscolhas(e => (e.personalizacao.nome ? e : { ...e, personalizacao: { ...e.personalizacao, nome } }));
  }, [produto.id, produto.recebeNome, config]);

  const unitario = precoUnitario(produto, escolhas, qtd);
  const total = Math.round(unitario * qtd * 100) / 100;

  function escolherEstampa(id: string | undefined) {
    setEscolhas(es => comCorQueAparece(config, { ...es, personalizacao: regras.comEstampaEscolhida(es.personalizacao, produto.estampasDisponiveis?.find(e => e.id === id)) }));
    setLado("frente");
  }

  function escolherPropria(e: EstampaPropria | undefined) {
    setEscolhas(es => comCorQueAparece(config, { ...es, personalizacao: { ...es.personalizacao, ...regras.comEstampaEscolhida({}, null), estampaPropria: e } }));
  }

  function mudarPers(p: Partial<Personalizacao>) {
    setEscolhas(e => ({ ...e, personalizacao: { ...e.personalizacao, ...p } }));
  }

  function aoTocarFoto(indice: number, evento: EventoPonteiro<SVGElement>) {
    const svg = (evento.currentTarget as SVGElement).ownerSVGElement;
    const foto = escolhas.personalizacao.fotos?.[indice];
    if (!svg || !foto) return;
    evento.preventDefault();
    setFotoSelecionada(indice);
    const caixa = (evento.currentTarget as SVGGraphicsElement).getBBox();
    const sobra = caixa.width - caixa.width / foto.zoom;
    arrasto.current = { indice, x: evento.clientX, y: evento.clientY, fx: foto.x, fy: foto.y, escala: 1 / escalaNaTela(evento.currentTarget as SVGGraphicsElement, svg), sobra };
    const mover = (e: PointerEvent) => {
      const a = arrasto.current;
      if (!a || a.sobra <= 0) return;
      const dx = ((e.clientX - a.x) * a.escala) / (a.sobra / 2);
      const dy = ((e.clientY - a.y) * a.escala) / (a.sobra / 2);
      const limitar = (v: number) => Math.max(-1, Math.min(1, Math.round(v * 100) / 100));
      setEscolhas(es => ({
        ...es,
        personalizacao: { ...es.personalizacao, fotos: (es.personalizacao.fotos || []).map((f, i) => (i === a.indice ? { ...f, x: limitar(a.fx + dx), y: limitar(a.fy + dy) } : f)) },
      }));
    };
    const soltar = () => {
      arrasto.current = null;
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      soltarArrasto.current = null;
    };
    soltarArrasto.current?.();
    soltarArrasto.current = soltar;
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
  }

  async function adicionar() {
    if (adicionando.current) return;
    const riscos = regras.qualidadeDasFotos(config, escolhas).filter(q => q.nivel === "risco");
    const aceitouRisco = riscos.length > 0 && riscos.every(q => aceitas.includes(q.id));
    const resultado = validarEscolhas(produto, {
      ...escolhas,
      personalizacao: { ...escolhas.personalizacao, aceite: conferido === paraConferir ? regras.VERSAO_DOS_TERMOS : undefined, aceiteResolucao: aceitouRisco || undefined },
    }, qtd);
    const faltas = [
      ...resultado.erros,
      ...(riscos.length && !aceitouRisco ? ["Uma das imagens tem resolução baixa. Troque a imagem ou marque que quer imprimir assim mesmo."] : []),
      ...(regras.faltaAceite(config, resultado.escolhas) ? ["Marque que você conferiu a ortografia, as cores, o enquadramento e a regra de troca."] : []),
    ];
    if (faltas.length) {
      setErros(faltas);
      return;
    }
    adicionando.current = true;
    await voarParaSacola(document.querySelector(".galeria-palco .galeria-previa, .galeria-palco .galeria-foto"), document.querySelector(".botao-comprar"));
    adicionando.current = false;
    const cores = coresDaPeca(config, resultado.escolhas, true);
    carrinho.adicionar({
      id: produto.id, qty: qtd, escolhas: resultado.escolhas, nome: produto.nome, endereco: produto.endereco,
      preco: precoUnitario(produto, resultado.escolhas, qtd), foto: produto.fotos[0] ?? null, molde: config.molde,
      corPeca: cores.peca, corAlca: cores.alca, resumo: resumoDasEscolhas(produto, resultado.escolhas), qtdMinima: config.qtdMinima || 1,
      config,
      estampa: estampaDe(produto, resultado.escolhas, true),
    }, editando || undefined);
    if (editando) {
      setEditando("");
      window.history.replaceState(window.history.state, "", produto.endereco);
    }
    setAdicionado(true);
    setTimeout(() => setAdicionado(false), 2500);
  }

  function escreverNome() {
    flushSync(() => document.getElementById("aba-nome")?.click());
    document.getElementById("pers-nome")?.focus({ preventScroll: window.matchMedia("(max-width: 1099px)").matches });
  }

  const [origem, setOrigem] = useState("");
  useEffect(() => setOrigem(window.location.origin), []);

  function mensagemDoPedido(): string {
    const linhas = resumoDasEscolhas(produto, escolhas).filter(l => l.valor).map(l => `${l.rotulo}: ${l.valor}`);
    return [
      `Olá, ${loja.responsavel}! Quero encomendar:`,
      `${qtd}× ${produto.nome}`,
      ...linhas,
      usaFotos(produto, escolhas) ? "Vou mandar as fotos por aqui." : "",
      `Valor no site: ${dinheiro(total)} (${dinheiro(precoNoPix(total))} no Pix)`,
      `${origem}${produto.endereco}`,
    ].filter(Boolean).join("\n");
  }

  const podeArrastar = usaFotos(produto, escolhas) && (escolhas.personalizacao.fotos || []).some(f => f.zoom > 1);
  const qtdMinima = config.qtdMinima || 1;
  const { ativa, campos, artes } = config.personalizacao;
  const semNome = ativa && Boolean(campos.nome) && (escolhas.personalizacao.arte || artes[0]) !== "foto" && !escolhas.personalizacao.nome?.trim();
  const categoria = produto.categoriaPrincipal;
  const noPasso = config.personalizacao.ativa && temEstampas(produto) ? config.variacoes.filter(g => g.opcoes.every(o => o.hex)) : [];
  const variacao = (grupo: ConfigProduto["variacoes"][number]) => {
    const escolhida = grupo.opcoes.find(o => o.id === escolhas.variacoes[grupo.id]);
    const comCor = grupo.opcoes.every(o => o.hex);
    return (
      <fieldset key={grupo.id} className="grupo-escolha">
        <legend>{grupo.nome}: <span>{escolhida?.nome}</span></legend>
        <div className={comCor ? "cores" : "chips"}>
          {grupo.opcoes.filter(o => regras.opcaoExiste(config, escolhas.variacoes, grupo, o)).map(o => {
            const ativo = escolhas.variacoes[grupo.id] === o.id;
            const semEstoque = o.esgotado || Boolean(regras.combinacaoParada(config, { variacoes: regras.trocarVariacao(config, escolhas.variacoes, grupo.id, o.id), adicionais: [], personalizacao: {} }));
            const rotulo = `${o.nome}${o.preco ? ` (${o.preco > 0 ? "+" : ""}${dinheiro(o.preco)})` : ""}${semEstoque ? ", esgotado" : ""}`;
            const aoEscolher = () => setEscolhas(e => comCorQueAparece(config, { ...e, variacoes: regras.trocarVariacao(config, e.variacoes, grupo.id, o.id) }));
            return comCor ? (
              <button key={o.id} type="button" className={`cor${ativo ? " ativo" : ""}${semEstoque ? " parada" : ""}`} aria-pressed={ativo} aria-label={rotulo} title={rotulo} disabled={o.esgotado} onClick={aoEscolher}>
                <span style={{ background: o.hex }} />
              </button>
            ) : (
              <button key={o.id} type="button" className={`chip${ativo ? " ativo" : ""}${semEstoque ? " parada" : ""}`} aria-pressed={ativo} disabled={o.esgotado} onClick={aoEscolher}>
                {o.nome}{o.preco ? <small> {o.preco > 0 ? "+" : ""}{dinheiro(o.preco)}</small> : null}{semEstoque ? <small> esgotado</small> : null}
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  };

  return (
    <div className="envolve pagina-produto">
      <div className="topo-da-pagina">
        <Voltar para={categoria ? `/categoria/${categoria.slug}` : "/"} />
        <nav className="trilha" aria-label="Você está em">
          <a href="/">Início</a>
          {categoria ? <><span aria-hidden="true">›</span><a href={`/categoria/${categoria.slug}`}>{categoria.nome}</a></> : null}
          <span aria-hidden="true">›</span><span aria-current="page">{produto.nome}</span>
        </nav>
      </div>

      <div className="produto-grade">
        <Galeria produto={produto} escolhas={escolhas} lado={lado} setLado={setLado} aquecida={aquecida} setAquecida={setAquecida} fotoSelecionada={fotoSelecionada} aoTocarFoto={podeArrastar ? aoTocarFoto : undefined} />
        {config.personalizacao.ativa && config.molde !== "nenhum" ? <MiniPrevia produto={produto} escolhas={escolhas} lado={lado} aquecida={aquecida} /> : null}

        <div className="produto-info">
          <div className="produto-nome">
            <p className="sobretitulo">{categoria ? <span className="so-largo">{categoria.nome}{produto.medida ? " · " : ""}</span> : null}{produto.medida}</p>
            <h1 className="produto-titulo">{produto.nome}</h1>
          </div>

          <div className="produto-preco" aria-live="polite">
            <p><strong>{dinheiro(precoNoPix(total))}</strong> <span>no Pix</span></p>
            <p className="produto-preco-cartao"><strong>{dinheiro(total)}</strong> no cartão{!parcelas(total).startsWith("à vista") ? <> em até <strong className="sem-quebra">{parcelas(total)}</strong></> : null}</p>
            {qtd > 1 ? <p className="produto-preco-unidade">{dinheiro(unitario)} cada{config.faixas.length ? ` · a partir de ${config.faixas[0].min} unidades: ${dinheiro(config.faixas[0].preco)} cada` : ""}</p> : config.faixas.length ? <p className="produto-preco-unidade">A partir de {config.faixas[0].min} unidades: {dinheiro(config.faixas[0].preco)} cada</p> : null}
          </div>

          {config.variacoes.filter(g => !noPasso.includes(g)).map(variacao)}

          {config.personalizacao.ativa ? (
            <Personalizar cores={noPasso.length ? noPasso.map(variacao) : null} nomeDasCores={noPasso.every(g => g.previa === "alca") ? "Alça" : "Cor"} key={editando ? "editando" : "nova"} produto={produto} escolhas={escolhas} mudar={mudarPers} fotoSelecionada={fotoSelecionada} setFotoSelecionada={setFotoSelecionada} setLado={setLado} aoEscolherEstampa={escolherEstampa} aoEscolherPropria={escolherPropria} risco={risco} />
          ) : (
            <SeletorDeEstampa key={editando ? "editando" : "nova"} produto={produto} escolhas={escolhas} aoEscolher={escolherEstampa} aoEscolherPropria={escolherPropria} risco={risco} />
          )}

          {config.adicionais.filter(a => !a.esgotado || escolhas.adicionais.includes(a.id)).map(a => {
            const semEstoque = a.esgotado || (!escolhas.adicionais.includes(a.id) && Boolean(regras.combinacaoParada(config, { ...escolhas, adicionais: [...escolhas.adicionais, a.id] })));
            return (
            <label key={a.id} className="marcar marcar-adicional">
              <input type="checkbox" disabled={semEstoque} checked={escolhas.adicionais.includes(a.id)} onChange={e => setEscolhas(es => ({ ...es, adicionais: e.target.checked ? [...es.adicionais, a.id] : es.adicionais.filter(x => x !== a.id) }))} />
              <span className="adicional-nome">Adicionar <strong>{a.nome.toLowerCase()}</strong></span>
              <span className="adicional-preco">{semEstoque ? "esgotado" : `+ ${dinheiro(a.preco)}`}</span>
            </label>
            );
          })}

          {config.aviso === "ultimas" ? <p className="aviso-ultimas"><Icone nome="alerta" tamanho={20} /><span><strong>Últimas unidades.</strong> Confirme a disponibilidade com a Janaina se for para uma data especial.</span></p> : null}
          {parada ? <p className="mensagem-erro" role="alert">{regras.avisoDaCombinacao(config, parada)} Escolha outra opção para continuar.</p> : null}
          {erros.length ? (
            <div className="mensagem-erro" role="alert" tabIndex={-1} ref={caixaDeErros}>
              <strong>Falta pouco:</strong>
              <ul>{erros.map(e => <li key={e}>{e}</li>)}</ul>
            </div>
          ) : null}
          {semNome && !produto.esgotado ? (
            <div className="sem-nome">
              <p><strong>Sua peça está sem nome.</strong> “{config.capa?.nome || "Seu nome"}” é só um exemplo e não será impresso.</p>
              <button type="button" className="botao botao-vazado" onClick={escreverNome}>Escrever o nome</button>
            </div>
          ) : null}
          {regras.precisaDeAceite(config) && !produto.esgotado ? <CaixaDeAceite marcado={conferido === paraConferir} mudar={sim => setConferido(sim ? paraConferir : "")} /> : null}

          <div className="comprar">
            <div className="quantidade" role="group" aria-label="Quantidade">
              <button type="button" onClick={() => setQtd(q => Math.max(qtdMinima, q - 1))} aria-label="Diminuir quantidade" disabled={qtd <= qtdMinima}><Icone nome="menos" tamanho={20} /></button>
              <span aria-live="polite">{qtd}</span>
              <button type="button" onClick={() => setQtd(q => Math.min(regras.QTD_MAXIMA, q + 1))} aria-label="Aumentar quantidade" disabled={qtd >= regras.QTD_MAXIMA}><Icone nome="mais" tamanho={20} /></button>
            </div>
            <button type="button" className={`botao botao-cheio botao-comprar${adicionado ? " feito" : ""}`} onClick={e => { soltarFaiscas(e); adicionar(); }} disabled={produto.esgotado || Boolean(parada)}>
              <Icone nome={adicionado ? "check" : "sacola"} tamanho={20} traco={1.8} />
              {produto.esgotado || parada ? "Esgotado" : adicionado ? <><span className="so-largo">Adicionado ao carrinho</span><span className="so-curto">Adicionado</span></> : <>
                <span>{editando ? "Salvar" : "Adicionar"}<span className="comprar-resto">{editando ? " mudanças" : " ao carrinho"}</span></span>{" "}
                <span className="comprar-preco"><strong>{dinheiro(precoNoPix(total))}</strong> <small>no Pix</small></span>
              </>}
            </button>
          </div>
          {qtdMinima > 1 ? <p className="dica">Pedido mínimo de {qtdMinima} unidades.</p> : null}
          {qtd >= regras.QTD_CONDICAO_ESPECIAL ? (
            <p className="aviso-quantidade">
              {regras.QTD_CONDICAO_ESPECIAL} unidades ou mais? A {loja.responsavel} faz <a href={linkWhatsApp(loja.whatsapp, `Olá! Quero ${qtd} unidades de ${produto.nome}.`)} target="_blank" rel="noopener noreferrer">condições especiais pelo WhatsApp</a>.
            </p>
          ) : null}
          <div className="acoes-menores">
            {config.personalizacao.ativa && config.molde !== "nenhum" ? <MandarPrevia produto={produto} escolhas={escolhas} lado={lado} estampa={estampaDe(produto, escolhas)} loja={loja} /> : null}
            {!produto.esgotado ? (
              <a className="pedir-whatsapp" href={linkWhatsApp(loja.whatsapp, mensagemDoPedido())} target="_blank" rel="noopener noreferrer">
                <Icone nome="whatsapp" tamanho={20} /><span>Pedir pelo WhatsApp</span>
              </a>
            ) : null}
          </div>

          <Avisos loja={loja} produto={produto} />

          <CalculoDeFrete itens={[{ id: produto.id, qty: qtd }]} retirada={loja.retirada} />

          <div className="mais-da-peca">
            {config.personalizacao.ativa ? (
              <a className="link-exclusiva" href={linkWhatsApp(loja.whatsapp, `Olá, ${loja.responsavel}! Quero uma arte 100% exclusiva para: ${produto.nome}.`)} target="_blank" rel="noopener noreferrer">
                Arte 100% exclusiva? Fale com a {loja.responsavel}
              </a>
            ) : null}
            {config.codigo ? <p className="produto-codigo">Cód. {config.codigo}</p> : null}
          </div>
        </div>
      </div>

      <section className="secao-produto sobre-peca" aria-labelledby="sobre">
        <h2 id="sobre">Sobre a peça</h2>
        <div className={`sobre-grade${temGuias(produto, loja) ? " com-arte" : ""}`}>
          {temGuias(produto, loja) ? <Gabarito config={config} escolhas={escolhas} estampa={estampaDe(produto, escolhas)} /> : null}
          <div className="cartao-texto">
            <h3>{config.molde === "caneca" ? "A caneca" : "A peça"}</h3>
            <p>{produto.descricao || `${produto.nome}${produto.medida ? `, ${produto.medida}` : ""}. ${config.personalizacao.ativa ? "Peça personalizada pela Janaina, em Brasília." : "Enviada de Brasília pela Janaina."}`}</p>
          </div>
          {config.personalizacao.ativa ? null : (
            <div className="cartao-texto">
              <h3>Como vai</h3>
              <p>Este item vai como está. Para combinar com uma peça personalizada, adicione os dois ao carrinho.</p>
            </div>
          )}
          <Cuidados nome={produto.nome} config={config} escolhas={escolhas} />
        </div>
      </section>

      {pagina.extras.length ? (
        <section className="secao-produto" aria-labelledby="combina">
          <h2 id="combina">Deixe o presente ainda mais especial</h2>
          <div className="extras">
            {pagina.extras.map(e => (
              <a key={e.id} className="extra" href={e.endereco}>
                <span className="extra-icone"><Icone nome={ICONES_DOS_EXTRAS[e.nome] ?? "presente"} tamanho={30} traco={1.4} /></span>
                <span className="extra-texto"><strong>{e.nome}</strong><span>{e.aPartirDe ? "a partir de " : ""}{dinheiro(e.precoMinimo)}</span></span>
                <span className="extra-mais" aria-hidden="true"><Icone nome="mais" tamanho={20} /></span>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {pagina.avaliacoes.total > 0 ? (
        <section className="secao-produto" aria-labelledby="avaliacoes">
          <h2 id="avaliacoes">O que dizem as clientes</h2>
          <p className="nota-media">{`${pagina.avaliacoes.media.toFixed(1).replace(".", ",")} de 5 · ${pagina.avaliacoes.total} ${pagina.avaliacoes.total === 1 ? "avaliação" : "avaliações"} de compras verificadas`}</p>
          <ul className="avaliacoes">
            {pagina.avaliacoes.itens.map((a, i) => (
              <li key={i} className="cartao-texto">
                <span className="estrelas" role="img" aria-label={`${a.nota} de 5 estrelas`}>{"★".repeat(a.nota)}<span aria-hidden="true" className="estrelas-apagadas">{"★".repeat(5 - a.nota)}</span></span>
                {a.texto ? <p>“{a.texto}”</p> : null}
                {a.quem ? <p className="avaliacao-quem">{a.quem}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {pagina.relacionados.length ? (
        <section className="secao-produto" aria-labelledby="relacionados">
          <h2 id="relacionados">Combina com você também</h2>
          <div className="grade-produtos">{pagina.relacionados.map(p => <CartaoProduto key={p.id} produto={p} />)}</div>
        </section>
      ) : null}
    </div>
  );
}
