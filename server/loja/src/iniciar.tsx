import { hydrateRoot } from "react-dom/client";
import { App } from "./App";
import { ondaNoToque } from "./componentes/efeitos/efeitos";
import { usarBorradas } from "./estado/borrao";
import { carregou } from "./estado/carregou";
import { guardarDigitado } from "./estado/digitado-antes";
import type { DadosDaPagina } from "./tipos";

export function iniciar() {
  const elemento = document.getElementById("dados-da-pagina");
  const raiz = document.getElementById("loja");
  if (!elemento || !raiz) return;
  const dados = JSON.parse(elemento.textContent || "{}") as DadosDaPagina;
  void carregou().then(() => import("./modelo/borradas.json")).then(m => usarBorradas(m.default as unknown as Parameters<typeof usarBorradas>[0])).catch(() => {});
  addEventListener("pointerdown", ondaNoToque, { passive: true });
  hydrateRoot(raiz, <App dados={dados} aoMontar={guardarDigitado(raiz)} />);
}
