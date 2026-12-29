import { useEffect } from "react";
import { AvisoCookies } from "./componentes/AvisoCookies";
import { Cabecalho } from "./componentes/Cabecalho";
import { Carrinho, CarrinhoSeguro } from "./componentes/Carrinho";
import { Rodape, WhatsAppFlutuante } from "./componentes/Rodape";
import { Rolagem } from "./componentes/Rolagem";
import { Busca } from "./paginas/Busca";
import { Categoria } from "./paginas/Categoria";
import { Empresas } from "./paginas/Empresas";
import { Inicio } from "./paginas/Inicio";
import { Produto } from "./paginas/Produto";
import { useRevelar } from "./estado/revelar";
import type { DadosDaPagina } from "./tipos";

export function App({ dados, aoMontar }: { dados: DadosDaPagina; aoMontar?: () => void }) {
  const { loja, pagina, caminho } = dados;
  useRevelar(caminho);
  useEffect(() => { aoMontar?.(); }, [aoMontar]);
  return (
    <>
      <Cabecalho loja={loja} caminho={caminho} termo={pagina.tipo === "busca" ? pagina.termo : undefined} />
      <main id="conteudo" tabIndex={-1}>
        {pagina.tipo === "inicio" ? <Inicio pagina={pagina} loja={loja} /> : null}
        {pagina.tipo === "empresas" ? <Empresas pagina={pagina} loja={loja} /> : null}
        {pagina.tipo === "categoria" ? <Categoria pagina={pagina} /> : null}
        {pagina.tipo === "busca" ? <Busca pagina={pagina} /> : null}
        {pagina.tipo === "produto" ? <Produto pagina={pagina} loja={loja} /> : null}
      </main>
      <Rodape loja={loja} />
      <Rolagem />
      <WhatsAppFlutuante loja={loja} />
      <CarrinhoSeguro><Carrinho loja={loja} /></CarrinhoSeguro>
      <AvisoCookies />
    </>
  );
}
