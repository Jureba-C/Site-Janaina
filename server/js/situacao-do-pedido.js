(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ArteSituacao = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const FUSO = "America/Sao_Paulo";
  const diaDe = ms => new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));

  function porExtenso(data) {
    if (!data) return "";
    const texto = typeof data === "number" ? diaDe(data) : String(data);
    const quando = new Date(`${texto}T12:00:00Z`);
    return Number.isNaN(quando.getTime()) ? "" : new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "numeric", month: "long" }).format(quando);
  }

  const SEM_PAGAMENTO = {
    "pendente": { chave: "pagar", cor: "creme", curto: "Falta pagar", titulo: "Falta pagar", texto: "Assim que o pagamento cair, a gente começa a fazer.", aberto: true },
    "em análise": { chave: "analise", cor: "creme", curto: "Conferindo o pagamento", titulo: "Conferindo o pagamento", texto: "Assim que for aprovado, avisamos por e-mail.", aberto: true },
    "recusado": { chave: "recusado", cor: "caramelo", curto: "Pagamento não passou", titulo: "O pagamento não passou", texto: "Para tentar de novo, faça o pedido outra vez pela loja." },
    "cancelado": { chave: "cancelado", cor: "caramelo", curto: "Cancelado", titulo: "Pedido cancelado", texto: "Se quiser as peças, faça o pedido de novo pela loja." },
    "reembolsado": { chave: "devolvido", cor: "caramelo", curto: "Dinheiro devolvido", titulo: "Dinheiro devolvido", texto: "O valor volta pelo mesmo meio em que você pagou." },
    "estornado": { chave: "devolvido", cor: "caramelo", curto: "Pagamento estornado", titulo: "Pagamento estornado", texto: "O valor volta pelo mesmo meio em que você pagou." },
  };

  function quantasPecas(itens) {
    return (itens || []).reduce((soma, item) => soma + (Number(item.qty) || 1), 0);
  }

  function nomesDasPecas(itens) {
    const lista = itens || [];
    if (!lista.length) return "";
    if (lista.length === 1) return lista[0].qty > 1 ? `${lista[0].qty} de ${lista[0].name}` : lista[0].name;
    const resto = quantasPecas(lista.slice(1));
    return `${lista[0].name} e mais ${resto} ${resto === 1 ? "peça" : "peças"}`;
  }

  function situacaoDoPedido(pedido, agora = Date.now()) {
    if (pedido.status !== "pago") {
      return SEM_PAGAMENTO[pedido.status] || { chave: "outro", cor: "creme", curto: "Pedido registrado", titulo: "Pedido registrado", texto: "Se tiver dúvida, fale com a loja." };
    }
    const { retirada, pronto_ate: pronto, chega_ate: chega } = pedido.shipping || {};
    const uma = quantasPecas(pedido.items) === 1;
    const noPrazo = data => Boolean(data) && data >= diaDe(agora);
    switch (pedido.etapa) {
      case "aprovar":
        return { chave: "aprovar", cor: "azul", aberto: true, curto: "Falta aprovar a arte", titulo: "Falta aprovar a arte", texto: "A arte vai para o seu WhatsApp. A gente começa a fazer depois do seu ok." };
      case "pronto":
        return retirada
          ? { chave: "retirar", cor: "azul", aberto: true, curto: "Pronto para retirar", titulo: "Pronto para retirar", texto: "É na Asa Norte. A Janaina combina o dia com você pelo WhatsApp." }
          : { chave: "pronto", cor: "azul", aberto: true, curto: uma ? "Peça pronta" : "Peças prontas", titulo: uma ? "Sua peça está pronta" : "Suas peças estão prontas", texto: "Agora falta postar. O código de rastreio aparece aqui." };
      case "enviado":
        return { chave: "caminho", cor: "creme", aberto: true, curto: "A caminho", titulo: "Seu pedido está a caminho", texto: noPrazo(chega) ? "Deve chegar até" : "Acompanhe o pacote pelo código dos Correios ou da transportadora.", data: noPrazo(chega) ? porExtenso(chega) : "" };
      case "entregue":
        return { chave: "entregue", cor: "rosa", curto: retirada ? "Retirado" : "Entregue", titulo: retirada ? "Pedido retirado" : "Seu pedido chegou", texto: pedido.deliveredAt ? (retirada ? "Retirado em" : "Entregue em") : "Que bom ter você por aqui.", data: porExtenso(pedido.deliveredAt) };
      default: {
        const base = { chave: "fazendo", cor: "azul", aberto: true, curto: "Estamos fazendo", titulo: uma ? "Estamos fazendo sua peça" : "Estamos fazendo suas peças" };
        if (noPrazo(pronto)) return { ...base, texto: uma ? "Fica pronta até" : "Ficam prontas até", data: porExtenso(pronto) };
        return { ...base, texto: pronto ? "Está levando mais que o previsto. Se precisar, fale com a loja." : "Avisamos por e-mail quando sair daqui." };
      }
    }
  }

  function passosDoPedido(pedido) {
    if (pedido.status !== "pago") return [];
    const { retirada, prazo_frete_dias_uteis: frete } = pedido.shipping || {};
    const { etapa } = pedido;
    const passos = [{ nome: "Pagamento confirmado", texto: porExtenso(pedido.pagoEm) }];
    if (etapa === "aprovar") passos.push({ nome: "Aprovar a arte" });
    passos.push({ nome: etapa === "pronto" && !retirada ? "Pronto para postar" : "Fazendo suas peças" });
    if (retirada) passos.push({ nome: "Pronto para retirar" }, { nome: "Retirado" });
    else passos.push({
      nome: "A caminho",
      texto: pedido.shippedAt ? `Postado em ${porExtenso(pedido.shippedAt)}` : frete ? `O envio leva cerca de ${frete} ${frete === 1 ? "dia útil" : "dias úteis"}` : "",
    }, { nome: "Entregue" });
    const agora = etapa === "entregue" ? passos.length : etapa === "enviado" || (etapa === "pronto" && retirada) ? 2 : 1;
    return passos.map((passo, i) => ({ ...passo, estado: i < agora ? "feito" : i === agora ? "agora" : "" }));
  }

  return { situacaoDoPedido, passosDoPedido, nomesDasPecas, quantasPecas, porExtenso };
});
