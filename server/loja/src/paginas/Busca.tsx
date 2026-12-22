import { useEffect, useState } from "react";
import { FaixaDoNome } from "../componentes/CampoNome";
import { CenaVazia } from "../componentes/Peca3d";
import { CartaoProduto } from "../componentes/CartaoProduto";
import { useFavoritos } from "../estado/favoritos";
import type { PaginaBusca, ProdutoResumo } from "../tipos";
import { Voltar } from "../componentes/Rolagem";

function Favoritos() {
  const { favoritos } = useFavoritos();
  const [produtos, setProdutos] = useState<ProdutoResumo[] | null>(null);
  useEffect(() => {
    if (!favoritos.length) { setProdutos([]); return; }
    fetch(`/api/busca?ids=${favoritos.join(",")}`)
      .then(r => (r.ok ? r.json() : { produtos: [] }))
      .then(d => setProdutos(d.produtos || []))
      .catch(() => setProdutos([]));
  }, [favoritos]);
  if (produtos === null) return <p className="lista-contagem">Carregando seus favoritos…</p>;
  if (!produtos.length) return <div className="vazio"><CenaVazia /><p>Você ainda não favoritou nada. Toque no coração de um produto para guardar aqui.</p></div>;
  return <div className="grade-produtos">{produtos.map(p => <CartaoProduto key={p.id} produto={p} />)}</div>;
}

export function Busca({ pagina }: { pagina: PaginaBusca }) {
  const favoritos = pagina.favoritos;
  return (
    <div className="envolve pagina-lista">
      <div className="topo-da-pagina">
        <Voltar para="/" />
        <nav className="trilha" aria-label="Você está em">
          <a href="/">Início</a><span aria-hidden="true">›</span><span aria-current="page">{pagina.termo ? "Busca" : "Todos os produtos"}</span>
        </nav>
      </div>
      <div className="lista-topo">
        <div>
          <p className="sobretitulo">{favoritos ? "Guardados por você" : pagina.termo ? "Resultados para" : "Catálogo"}</p>
          <h1>{favoritos ? "Favoritos" : pagina.termo ? `“${pagina.termo}”` : "Todos os produtos"}</h1>
          {favoritos ? null : <p className="lista-contagem" role="status">{pagina.produtos.length === 1 ? "1 produto" : `${pagina.produtos.length} produtos`}</p>}
        </div>
      </div>
      <FaixaDoNome />
      <h2 className="visualmente-oculto">Produtos</h2>
      {favoritos ? <Favoritos /> : pagina.produtos.length ? (
        <div className="grade-produtos">
          {pagina.produtos.map((p, i) => <CartaoProduto key={p.id} produto={p} prioridade={i < 2} />)}
        </div>
      ) : (
        <div className="vazio">
          <CenaVazia />
          <p>Não achamos nada com “{pagina.termo}”. Tente outra palavra, como “caneca”, “xícara” ou “garrafa”.</p>
          <a className="botao botao-vazado" href="/busca">Ver todos os produtos</a>
        </div>
      )}
    </div>
  );
}
