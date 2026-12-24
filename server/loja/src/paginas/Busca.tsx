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
  const [falhou, setFalhou] = useState(false);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (!falhou) return;
    const tentar = () => setVez(v => v + 1);
    addEventListener("online", tentar);
    return () => removeEventListener("online", tentar);
  }, [falhou]);
  useEffect(() => {
    if (!favoritos.length) { setProdutos([]); return; }
    setFalhou(false);
    fetch(`/api/busca?ids=${favoritos.join(",")}`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(d => setProdutos(d.produtos || []))
      .catch(() => setFalhou(true));
  }, [favoritos, vez]);
  if (falhou && !produtos) return <div className="vazio"><p>Seus favoritos estão guardados, mas não deu para carregar agora. Confira a internet.</p><button type="button" className="botao botao-escuro" onClick={() => setVez(vez + 1)}>Tentar de novo</button></div>;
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
