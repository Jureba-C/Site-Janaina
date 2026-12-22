import { useState } from "react";
import { FaixaDoNome } from "../componentes/CampoNome";
import { CenaVazia } from "../componentes/Peca3d";
import { CartaoProduto } from "../componentes/CartaoProduto";
import { Icone } from "../componentes/Icone";
import type { PaginaCategoria } from "../tipos";
import { Voltar } from "../componentes/Rolagem";

const ORDENS = [
  { id: "destaque", nome: "Destaques" },
  { id: "menor-preco", nome: "Menor preço" },
  { id: "maior-preco", nome: "Maior preço" },
  { id: "nome", nome: "Nome (A–Z)" },
];

const FAIXAS = [
  { id: "", nome: "Qualquer preço" },
  { id: "0-40", nome: "Até R$ 40" },
  { id: "40-70", nome: "R$ 40 a R$ 70" },
  { id: "70-120", nome: "R$ 70 a R$ 120" },
  { id: "120-", nome: "Acima de R$ 120" },
];

function enderecoDaPagina(slug: string, filtros: PaginaCategoria["filtros"], pagina: number): string {
  const params = new URLSearchParams();
  if (filtros.outra) params.set("outra", filtros.outra);
  if (filtros.preco) params.set("preco", filtros.preco);
  if (filtros.ordem && filtros.ordem !== "destaque") params.set("ordem", filtros.ordem);
  if (pagina > 1) params.set("pagina", String(pagina));
  const texto = params.toString();
  return `/categoria/${slug}${texto ? `?${texto}` : ""}`;
}

export function Categoria({ pagina }: { pagina: PaginaCategoria }) {
  const { categoria, filtros } = pagina;
  const outroGrupo = pagina.outras.filter(c => c.grupo !== categoria.grupo);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const ativos = [filtros.outra, filtros.preco, filtros.ordem && filtros.ordem !== "destaque" ? filtros.ordem : ""].filter(Boolean).length;
  const chipsAtivos = [
    { rotulo: outroGrupo.find(c => c.slug === filtros.outra)?.nome, sem: { ...filtros, outra: "" } },
    { rotulo: FAIXAS.find(f => f.id && f.id === filtros.preco)?.nome, sem: { ...filtros, preco: "" } },
    { rotulo: filtros.ordem !== "destaque" ? ORDENS.find(o => o.id === filtros.ordem)?.nome : undefined, sem: { ...filtros, ordem: "destaque" } },
  ].filter((c): c is { rotulo: string; sem: PaginaCategoria["filtros"] } => Boolean(c.rotulo));
  return (
    <div className="envolve pagina-lista">
      <div className="topo-da-pagina">
        <Voltar para="/" />
        <nav className="trilha" aria-label="Você está em">
          <a href="/">Início</a><span aria-hidden="true">›</span><span aria-current="page">{categoria.nome}</span>
        </nav>
      </div>
      <div className="lista-topo">
        <div className="lista-titulo">
          <div>
            {categoria.grupo === "ocasiao" ? <p className="sobretitulo">Presentes para</p> : null}
            <h1>{categoria.nome}</h1>
            <p className="lista-contagem" role="status">{pagina.total === 1 ? "1 produto" : `${pagina.total} produtos`}</p>
          </div>
        </div>
        <button type="button" className="botao botao-vazado botao-filtrar" aria-expanded={filtrosAbertos} aria-controls="filtros-categoria" onClick={() => setFiltrosAbertos(a => !a)}>
          <Icone nome="filtro" tamanho={18} />Filtrar e ordenar{ativos ? <span className="filtros-contagem">{ativos}</span> : null}
        </button>
        <form id="filtros-categoria" className={`filtros${filtrosAbertos ? " aberto" : ""}`} method="get" action={`/categoria/${categoria.slug}`}>
          <div className="campo">
            <label htmlFor="filtro-outra">{categoria.grupo === "ocasiao" ? "Tipo" : "Ocasião"}</label>
            <select id="filtro-outra" name="outra" defaultValue={filtros.outra} onChange={e => e.currentTarget.form?.requestSubmit()}>
              <option value="">Todos</option>
              {outroGrupo.map(c => <option key={c.slug} value={c.slug}>{c.nome}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="filtro-preco">Preço</label>
            <select id="filtro-preco" name="preco" defaultValue={filtros.preco} onChange={e => e.currentTarget.form?.requestSubmit()}>
              {FAIXAS.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="filtro-ordem">Ordenar</label>
            <select id="filtro-ordem" name="ordem" defaultValue={filtros.ordem} onChange={e => e.currentTarget.form?.requestSubmit()}>
              {ORDENS.map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
            </select>
          </div>
          <noscript><button type="submit" className="botao botao-vazado">Filtrar</button></noscript>
        </form>
      </div>
      {outroGrupo.length ? (
        <nav className="chips-filtro" aria-label={categoria.grupo === "ocasiao" ? "Filtrar por tipo" : "Filtrar por ocasião"}>
          <a href={enderecoDaPagina(categoria.slug, { ...filtros, outra: "" }, 1)} aria-current={!filtros.outra ? "true" : undefined}>Todos</a>
          {outroGrupo.map(c => <a key={c.slug} href={enderecoDaPagina(categoria.slug, { ...filtros, outra: c.slug }, 1)} aria-current={filtros.outra === c.slug ? "true" : undefined}>{c.nome}</a>)}
        </nav>
      ) : null}
      {chipsAtivos.length ? (
        <ul className="filtros-ativos" aria-label="Filtros aplicados">
          {chipsAtivos.map(c => (
            <li key={c.rotulo}>
              <a href={enderecoDaPagina(categoria.slug, c.sem, 1)} aria-label={`Tirar o filtro ${c.rotulo}`}>{c.rotulo}<Icone nome="fechar" tamanho={14} /></a>
            </li>
          ))}
        </ul>
      ) : null}
      <FaixaDoNome />
      <h2 className="visualmente-oculto">Produtos</h2>
      {pagina.produtos.length ? (
        <div className="grade-produtos">
          {pagina.produtos.map((p, i) => <CartaoProduto key={p.id} produto={p} prioridade={i < 2} />)}
        </div>
      ) : (
        <div className="vazio">
          <CenaVazia />
          <p>Nenhum produto com esses filtros.</p>
          <a className="botao botao-vazado" href={`/categoria/${categoria.slug}`}>Limpar filtros</a>
        </div>
      )}
      {pagina.paginas > 1 ? (
        <nav className="paginacao" aria-label="Páginas">
          {pagina.pagina > 1 ? <a href={enderecoDaPagina(categoria.slug, filtros, pagina.pagina - 1)} rel="prev"><Icone nome="setaEsquerda" tamanho={18} />Anterior</a> : <span />}
          <span>Página {pagina.pagina} de {pagina.paginas}</span>
          {pagina.pagina < pagina.paginas ? <a href={enderecoDaPagina(categoria.slug, filtros, pagina.pagina + 1)} rel="next">Próxima<Icone nome="setaDireita" tamanho={18} /></a> : <span />}
        </nav>
      ) : null}
    </div>
  );
}
