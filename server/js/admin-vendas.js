(function(){
  "use strict";

  const { escapar: esc, ic, campos } = window.ArteJanela;
  const MESES_NA_TELA = 6;
  const MAIS_VENDIDOS = 5;
  const FORMAS = { pix: "Pix", card: "Cartão ou boleto" };
  const tela = document.getElementById("vendasTela");

  let aj = null;
  let pedidos = [];
  let escolhido = MESES_NA_TELA - 1;

  const dinheiro = valor => esc(aj.formatMoney(valor)).replaceAll(" ", "\u00a0");
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const soma = (lista, conta) => lista.reduce((total, x) => total + conta(x), 0);
  const nomeDoMes = (data, tamanho) => data.toLocaleDateString("pt-BR", { month: tamanho }).replace(".", "");

  function meses(){
    const hoje = new Date();
    const pagos = pedidos.filter(p => p.status === "pago");
    return Array.from({ length: MESES_NA_TELA }, (_, i) => {
      const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - (MESES_NA_TELA - 1 - i), 1);
      const fim = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 1);
      const doMes = pagos.filter(p => p.createdAt >= inicio.getTime() && p.createdAt < fim.getTime());
      return { inicio, pedidos: doMes, total: soma(doMes, p => p.total) };
    });
  }

  function juntar(lista, chave, valor){
    const grupos = new Map();
    for(const x of lista) grupos.set(chave(x), (grupos.get(chave(x)) || 0) + valor(x));
    return [...grupos].sort((a, b) => b[1] - a[1]);
  }

  function barras(linhas, mostrar){
    const maior = Math.max(...linhas.map(l => l[1]));
    return `<ul class="barras">${linhas.map(([nome, valor]) => `<li><span>${esc(nome)}</span><b>${mostrar(valor)}</b><i style="width:${Math.max(2, Math.round(valor / maior * 100))}%"></i></li>`).join("")}</ul>`;
  }

  function maisNumeros(doMes, itens){
    const categoria = new Map(window.ArteAdminProdutos.lista().map(p => [p.id, p.category]));
    const nomes = new Map(window.ArteAdminProdutos.categorias().map(c => [c.slug, c.label]));
    const pagos = pedidos.filter(p => p.status === "pago");
    const vendido = soma(pagos, p => p.total);
    const linha = (nome, valor) => `<div><dt>${nome}</dt><dd>${valor}</dd></div>`;
    const doMesEmBarras = doMes.length ? `<h2 class="mini-titulo">Como pagaram</h2>${barras(juntar(doMes, p => FORMAS[p.paymentMethod] || FORMAS.card, p => p.total), dinheiro)}
      <h2 class="mini-titulo">Por categoria, sem o frete</h2>${barras(juntar(itens, i => nomes.get(categoria.get(i.id)) || "Sem categoria", i => (i.unitPrice || 0) * i.qty), dinheiro)}` : "";
    return campos.secao("numeros", "Ver mais números", "Pagamento, categorias e total da loja", `${doMesEmBarras}
      <h2 class="mini-titulo">Desde o começo da loja</h2><dl class="conta">${linha("Total vendido", dinheiro(vendido))}${linha("Pedidos pagos", pagos.length)}${linha("Média por pedido", dinheiro(pagos.length ? vendido / pagos.length : 0))}</dl>
      <h2 class="mini-titulo">Como estão todos os pedidos</h2>${barras(juntar(pedidos, window.ArteAdminPedidos.nomeDaSituacao, () => 1), String)}`);
  }

  function desenhar(){
    const aberto = tela.querySelector("details")?.open;
    const lista = meses();
    const maior = Math.max(1, ...lista.map(m => m.total));
    const { inicio, pedidos: doMes, total } = lista[escolhido];
    const itens = doMes.flatMap(p => p.items);
    const grafico = lista.map((m, i) => `<button type="button" data-mes="${i}" aria-pressed="${i === escolhido}" aria-label="${nomeDoMes(m.inicio, "long")}: ${dinheiro(m.total)}, ${plural(m.pedidos.length, "pedido pago", "pedidos pagos")}">
      <b>${m.total ? Math.round(m.total).toLocaleString("pt-BR") : ""}</b><i style="height:${Math.max(3, Math.round(m.total / maior * 150))}px"></i><span>${nomeDoMes(m.inicio, "short")}</span></button>`).join("");
    tela.innerHTML = `<div class="estreito"><h1>Vendas do mês</h1>
      <div aria-live="polite"><p class="grana">${dinheiro(total)}</p><p class="estado">em ${nomeDoMes(inicio, "long")}, ${doMes.length ? plural(doMes.length, "pedido pago", "pedidos pagos") : "nenhum pedido pago"}</p></div>
      <div class="meses" role="group" aria-label="Escolher o mês">${grafico}</div><p class="ajuda">Toque em um mês para ver os números dele.</p>
      ${itens.length ? `<h2 class="mini-titulo">Mais vendidos em ${nomeDoMes(inicio, "long")}</h2>${barras(juntar(itens, i => i.name, i => i.qty).slice(0, MAIS_VENDIDOS), n => plural(n, "peça", "peças"))}` : ""}
      ${pedidos.length ? maisNumeros(doMes, itens) : ""}</div>`;
    if(aberto) tela.querySelector("details").open = true;
  }

  tela.addEventListener("click", e => {
    const botao = e.target.closest("[data-mes]");
    if(!botao) return;
    escolhido = Number(botao.dataset.mes);
    desenhar();
    tela.querySelector(`[data-mes="${escolhido}"]`).focus({ preventScroll: true });
  });

  window.ArteAdminVendas = { pedidosDoMes: () => meses().at(-1).pedidos.length, render(lista, ajudantes){ pedidos = lista; aj = ajudantes; desenhar(); } };
})();
