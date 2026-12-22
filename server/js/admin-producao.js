(function(){
  "use strict";

  const { janela, avisar, esconderAviso, escapar: esc } = window.ArteJanela;
  const ABAS = [["aprovar", "Aprovar"], ["produzir", "Produzir"], ["pronto", "Embalar"], ["enviado", "A caminho"]];
  const NOME_DA_ABA = Object.fromEntries(ABAS);
  const CONFERIR = ["Peça certa, nome certo", "Quantidade certa", "Bem embalada"];
  const MAXIMO_POR_VEZ = 20;
  const ENVELHECE_MS = 5 * 60 * 1000;
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const ESPERA_DA_ETIQUETA_MS = 150000;

  let aj = null;
  let pedidos = [];
  let aba = null;
  let aberto = null;
  let qual = 0;
  let face = "frente";
  let busca = "";
  let soAtrasados = false;
  let escolhidos = null;
  let ocupado = false;
  let ligado = false;
  let atualizadoEm = 0;
  const conferidos = new Map();
  const fretes = new Map();
  const errosDeEnvio = new Map();
  const buscandoFrete = new Set();

  const el = id => document.getElementById(id);
  const tela = () => el("producaoTela");
  const visivel = () => !tela().closest(".admin-tab-panel").classList.contains("d-none");
  const ic = nome => `<i class="bi ${nome}" aria-hidden="true"></i>`;
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const semQuebra = texto => String(texto).replaceAll(" ", "\u00a0");
  const cliente = p => p.address?.nome || p.customer?.nome || "Cliente";
  const primeiro = p => cliente(p).trim().split(" ")[0];
  const telefone = p => p.customer?.telefone || p.address?.telefone;
  const numero = p => p.reference.slice(0, 8).toUpperCase();
  const totalDePecas = p => p.items.reduce((soma, item) => soma + (Number(item.qty) || 1), 0);
  const comPrazo = p => p.etapa !== "enviado" && p.prazo;
  const atrasado = p => Boolean(comPrazo(p) && p.prazo.faltam < 0);
  const temArquivos = p => p.items.some(item => item.temArte);
  const pronta = (p, i) => p.andamento.prontas.includes(i);
  const faltando = p => p.items.findIndex((_, i) => !pronta(p, i));
  const rastreioDe = p => p.trackingCode || p.rastreioGuardado;
  const normalizar = texto => String(texto || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const caminhoDoItem = (p, i) => `/api/admin/pedidos/${encodeURIComponent(p.reference)}/itens/${i}`;

  function dia(texto){
    const [, mes, d] = String(texto || "").split("-");
    return d ? `${Number(d)} ${MESES[Number(mes) - 1]}` : "";
  }

  function textoDoPrazo(p){
    if(p.etapa === "enviado"){
      const quando = p.shippedAt ? new Date(p.shippedAt) : null;
      return ["", quando ? `Postado em ${quando.getDate()} ${MESES[quando.getMonth()]}` : "Postado"];
    }
    if(!p.prazo) return ["", ""];
    const { faltam, data } = p.prazo;
    if(faltam < 0) return ["late", `${ic("bi-exclamation-triangle-fill")} Atrasado ${plural(-faltam, "dia", "dias")}`];
    if(faltam === 0) return ["hoje", `${ic("bi-clock-fill")} Para hoje`];
    return ["", faltam === 1 ? "Para amanhã" : `Até ${dia(data)}`];
  }

  function ordenar(lista){
    return [...lista].sort((a, b) => a.etapa === "enviado" && b.etapa === "enviado"
      ? (a.shippedAt || 0) - (b.shippedAt || 0)
      : String(a.prazo?.data || "9").localeCompare(String(b.prazo?.data || "9")) || (a.pagoEm || 0) - (b.pagoEm || 0));
  }

  function daLista(){
    const termo = normalizar(busca).replace(/^#/, "");
    return ordenar(pedidos.filter(p => termo
      ? normalizar(cliente(p)).includes(termo) || normalizar(p.reference).startsWith(termo)
      : soAtrasados ? atrasado(p) : p.etapa === aba));
  }

  function imagem(p, i, { cena = "cartao", lado = "frente", alt = "" } = {}){
    return `<peca-do-pedido data-ref="${esc(p.reference)}" data-item="${i}" data-cena="${cena}" data-lado="${lado}" data-foto="${esc(p.items[i].photoUrl || "")}" ${alt ? `role="img" aria-label="${esc(alt)}"` : 'aria-hidden="true"'}></peca-do-pedido>`;
  }

  function nomes(lista){
    if(lista.length === 1) return cliente(lista[0]);
    if(lista.length === 2) return lista.map(primeiro).join(" e ");
    return `${lista.slice(0, 2).map(primeiro).join(", ")} e mais ${lista.length - 2}`;
  }

  const TAREFAS = [
    { id: "atrasados", vale: atrasado, um: "atrasado", varios: "atrasados", icone: "bi-exclamation-triangle-fill", classe: "late" },
    { id: "produzir", vale: p => p.etapa === "produzir" && p.prazo?.faltam === 0, um: "para produzir", varios: "para produzir", icone: "bi-brush" },
    { id: "pronto", vale: p => p.etapa === "pronto" && !atrasado(p), um: "para embalar", varios: "para embalar", icone: "bi-box-seam" },
    { id: "aprovar", vale: p => p.etapa === "aprovar" && !p.andamento.mandouArte && !atrasado(p), um: "arte para mandar", varios: "artes para mandar", icone: "bi-send" },
  ];

  function resumo(){
    const linhas = TAREFAS.map(t => ({ ...t, lista: ordenar(pedidos.filter(t.vale)) })).filter(t => t.lista.length);
    const linha = (id, classe, icone, titulo, sub) => `<button type="button" data-tarefa="${esc(id)}" class="${classe || ""}">${ic(icone)}<span><strong>${titulo}</strong><small>${esc(sub)}</small></span>${ic("bi-chevron-right")}</button>`;
    if(linhas.length) return `<h1>Para fazer hoje</h1><div class="hojes">${linhas.map(t => linha(t.id, t.classe, t.icone, plural(t.lista.length, t.um, t.varios), nomes(t.lista))).join("")}</div>`;
    const proximo = ordenar(pedidos.filter(p => p.etapa === "produzir"))[0];
    return `<h1>Tudo em dia</h1>${proximo ? `<div class="hojes">${linha("proximo", "", "bi-brush", "Quer adiantar a próxima?", `${cliente(proximo)}, até ${dia(proximo.prazo?.data)}`)}</div>` : ""}`;
  }

  function cartao(p){
    const [classe, texto] = textoDoPrazo(p);
    const marcado = escolhidos?.has(p.reference);
    return `<button type="button" class="cartao${marcado ? " on" : ""}" data-pedido="${esc(p.reference)}"${escolhidos ? ` aria-pressed="${Boolean(marcado)}"` : ""}>
      <span class="parede">${imagem(p, 0)}${escolhidos ? `<span class="marca">${marcado ? ic("bi-check-lg") : ""}</span>` : ""}</span>
      <strong>${esc(cliente(p))}</strong><small class="${classe}">${texto}</small>${totalDePecas(p) > 1 ? `<small>${totalDePecas(p)} peças</small>` : ""}</button>`;
  }

  function somaDoQueProduzir(){
    const grupos = new Map();
    for(const p of pedidos.filter(o => o.etapa === "produzir")){
      p.items.forEach((item, i) => {
        if(pronta(p, i)) return;
        const nome = [item.name, item.peca.variacao].filter(Boolean).join(", ");
        grupos.set(nome, (grupos.get(nome) || 0) + (Number(item.qty) || 1));
      });
    }
    return [...grupos].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function telaDaLista(){
    const lista = daLista();
    const soma = somaDoQueProduzir();
    return `${resumo()}
      <div class="abas" role="tablist" aria-label="Etapas">${ABAS.map(([id, texto]) => `<button type="button" class="aba" role="tab" aria-selected="${!busca && !soAtrasados && aba === id}" data-aba="${id}">${texto}</button>`).join("")}</div>
      <div class="achar"><label>${ic("bi-search")}<input id="producaoBusca" type="search" placeholder="Buscar pedido" aria-label="Buscar pedido por nome ou número" value="${esc(busca)}" autocomplete="off"></label><button type="button" class="leve" data-a="varios">${escolhidos ? "Cancelar" : "Escolher vários"}</button></div>
      <div class="grade">${lista.map(cartao).join("") || `<p class="nada">${busca ? "Nenhum pedido com esse nome ou número." : "Nada nesta etapa agora."}</p>`}</div>
      <details class="listas" data-guarda="listas"><summary class="leve">Listas e planilhas ${ic("bi-chevron-down")}</summary><div class="mais">
        ${soma.length ? `<div class="soma"><h2>Tudo o que falta produzir</h2><ul>${soma.map(([nome, n]) => `<li><b>${n}</b> ${esc(nome)}</li>`).join("")}</ul></div>` : ""}
        <button type="button" data-a="postagem">Imprimir lista para levar aos Correios</button>
        <button type="button" data-a="planilha" data-planilha="planilha-producao">Baixar planilha de produção</button>
        <button type="button" data-a="planilha" data-planilha="planilha-envios">Baixar planilha de envios</button>
      </div></details>`;
  }

  function passoDoEnvio(p){
    if(!p.andamento.conferiu) return "conferir";
    if(p.shipping?.retirada) return p.andamento.avisouRetirada ? "retirar" : "avisar";
    if(p.temEtiqueta) return p.andamento.imprimiu ? "postar" : "imprimir";
    return p.rastreioGuardado ? "postar" : "comprar";
  }

  function precoDaEtiqueta(p){
    const frete = fretes.get(p.reference);
    return frete ? semQuebra(aj.formatMoney(frete.preco)) : "";
  }

  function telaDoPasso(p){
    const passo = passoDoEnvio(p);
    const ordem = p.shipping?.retirada ? ["conferir", "avisar", "retirar"] : ["conferir", "comprar", "imprimir", "postar"];
    const erro = errosDeEnvio.get(p.reference);
    const marcados = conferidos.get(p.reference) || new Set();
    const cidade = [p.address?.cidade, p.address?.uf].filter(Boolean).join(", ");
    const servico = String(p.shipping?.name || "Envio").split("·").pop().trim();
    const rastreio = rastreioDe(p);
    const [titulo, corpo] = {
      conferir: () => ["Confira antes de fechar", `<div class="checar">${CONFERIR.map((texto, i) => `<button type="button" class="${marcados.has(i) ? "on" : ""}" data-a="conferir" data-i="${i}" aria-pressed="${marcados.has(i)}"><span class="marca">${marcados.has(i) ? ic("bi-check-lg") : ""}</span>${texto}</button>`).join("")}</div>`],
      avisar: () => ["Avise que está pronto", telefone(p) ? "<p>O WhatsApp abre com a mensagem escrita. É só enviar.</p>" : "<p>Este pedido não tem WhatsApp. Avise a cliente por outro meio.</p>"],
      retirar: () => ["Esperando a retirada", "<p>Quando a cliente levar o pedido, toque em Cliente retirou.</p>"],
      comprar: () => erro
        ? [erro.titulo, `<p>${esc(erro.message)}</p><p>Se preferir postar no balcão, use "Já tenho o rastreio".</p>`]
        : ["Compre a etiqueta", `<p>${esc(servico)} para ${esc(cidade)}</p><p class="preco" aria-live="polite">${precoDaEtiqueta(p) || "Vendo o preço"}</p>`],
      imprimir: () => ["Imprima e cole no pacote", `<p>A etiqueta está paga.${rastreio ? ` Rastreio ${esc(rastreio)}.` : ""}</p>`],
      postar: () => ["Leve aos Correios", `${rastreio ? `<p>Rastreio ${esc(rastreio)}.</p>` : ""}<p>A cliente só é avisada quando você tocar em Já postei.</p>`],
    }[passo]();
    const n = ordem.indexOf(passo);
    return `<section class="passo"><small>Passo ${n + 1} de ${ordem.length}</small><div class="bolas" aria-hidden="true">${ordem.map((_, i) => `<i class="${i < n ? "f" : i === n ? "a" : ""}"></i>`).join("")}</div><h3>${esc(titulo)}</h3>${corpo}</section>`;
  }

  function acoes(p){
    const juntos = [];
    const pri = (a, icone, texto, classe = "", extra = "") => `<button type="button" class="pri ${classe}" data-a="${a}"${extra}>${ic(icone)}${texto}</button>`;
    const link = (a, icone, texto, url) => `<a class="pri zap" data-a="${a}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${ic(icone)}${texto}</a>`;
    const leve = (a, texto) => juntos.push(`<button type="button" class="leve" data-a="${a}">${texto}</button>`);
    let principal = "";
    if(p.etapa === "aprovar"){
      principal = p.andamento.mandouArte ? pri("aprovou", "bi-check-lg", "Cliente aprovou") : pri("mandar", "bi-whatsapp", "Mandar a arte", "zap");
      leve(...(p.andamento.mandouArte ? ["mandar", "Mandar de novo"] : ["aprovou", "Cliente já aprovou"]));
    } else if(p.etapa === "produzir"){
      const falta = faltando(p);
      const baixou = p.andamento.baixou || !temArquivos(p);
      principal = falta < 0 ? pri("embalar", "bi-box-seam", "Tudo pronto, embalar")
        : !baixou ? pri("baixartudo", "bi-download", "Baixar tudo para produzir")
        : pronta(p, qual) ? pri("proxima", "bi-arrow-right", "Ir para a próxima peça")
        : pri("peca", "bi-check-lg", p.items.length > 1 ? "Esta peça está pronta" : "A peça está pronta");
      leve("ficha", "Imprimir ficha");
      if(!baixou && falta >= 0) leve("jabaixei", "Já baixei");
    } else if(p.etapa === "enviado"){
      principal = pri("entregue", "bi-check-lg", "Já chegou");
      leve("verchegou", "Ver se chegou");
    } else {
      const passo = passoDoEnvio(p);
      const url = passo === "avisar" ? whatsappDaRetirada(p) : null;
      const completos = conferidos.get(p.reference)?.size === CONFERIR.length;
      principal = {
        conferir: () => pri("fechar", "bi-box-seam", completos ? "Pode fechar o pacote" : "Marque os três itens", "", completos ? "" : " disabled"),
        avisar: () => url ? link("avisar", "bi-whatsapp", "Avisar no WhatsApp", url) : pri("avisar", "bi-check-lg", "Já avisei"),
        retirar: () => pri("retirou", "bi-check-lg", "Cliente retirou"),
        comprar: () => errosDeEnvio.has(p.reference) ? pri("tentarfrete", "bi-arrow-repeat", "Tentar de novo") : pri("comprar", "bi-tag", "Comprar etiqueta", "", fretes.has(p.reference) ? "" : " disabled"),
        imprimir: () => pri("imprimir", "bi-printer", "Imprimir etiqueta"),
        postar: () => pri("postei", "bi-send", "Já postei"),
      }[passo]();
      if(passo === "comprar") leve("rastreio", "Já tenho o rastreio");
      if(passo === "avisar" && url) leve("avisar", "Já avisei");
      if(passo === "postar" && p.temEtiqueta) leve("imprimir", "Imprimir de novo");
    }
    return `<div class="fazer">${principal}${juntos.length ? `<div class="junto">${juntos.join("")}</div>` : ""}</div>`;
  }

  function maisOpcoes(p){
    const item = p.items[qual];
    const base = caminhoDoItem(p, qual);
    const linhas = [];
    const botao = (a, texto, extra = "") => linhas.push(`<button type="button" data-a="${a}"${extra}>${texto}</button>`);
    const link = (url, texto, extra = "download") => linhas.push(`<a href="${esc(url)}" ${extra}>${texto}</a>`);
    if(p.etapa === "aprovar" || p.etapa === "produzir"){
      if(item.temArte){
        link(`${base}/producao.svg`, "Arte para Corel ou Illustrator");
        botao("png", item.temVerso ? "Arte da frente em PNG" : "Arte em PNG", ' data-lado="frente"');
        if(item.temVerso) botao("png", "Arte do verso em PNG", ' data-lado="verso"');
      }
      const estampa = item.escolhas?.personalizacao?.estampa;
      if(estampa) link(`/api/admin/estampas/${encodeURIComponent(estampa)}/original`, "Estampa original");
      (item.fotos || []).forEach((id, n) => link(`/api/personalizacao/fotos/${encodeURIComponent(id)}?tamanho=original&baixar=1`, item.fotos.length > 1 ? `Foto ${n + 1} que a cliente mandou` : "Foto que a cliente mandou"));
      if(temArquivos(p) && (p.andamento.baixou || p.etapa === "aprovar")) botao("baixartudo", p.andamento.baixou ? "Baixar tudo de novo" : "Baixar todos os arquivos");
    }
    if(p.etapa === "produzir" && pronta(p, qual)) botao("peca", "Esta peça ainda não está pronta");
    if(p.etapa !== "produzir" && p.etapa !== "enviado") botao("ficha", "Imprimir ficha");
    if(!p.shipping?.retirada && (p.etapa === "pronto" || p.etapa === "enviado")) botao("copiar", "Copiar endereço", ` data-texto="${esc(`${cliente(p)}\n${enderecoEmLinha(p)}`)}"`);
    if(p.etapa === "pronto" && !p.shipping?.retirada && rastreioDe(p)) botao("rastreio", "Trocar o rastreio");
    if(p.etapa === "enviado"){
      const url = aj.whatsappPostagemUrl(p);
      if(url) link(url, "Mandar o rastreio no WhatsApp", 'target="_blank" rel="noopener noreferrer"');
    }
    if(p.etapa === "enviado" || p.etapa === "pronto" || (p.etapa === "produzir" && p.aprovarArte)) botao("voltar", "Voltar uma etapa");
    botao("completo", "Ver o pedido completo");
    return `<details data-guarda="mais"><summary class="leve">Mais opções ${ic("bi-chevron-down")}</summary><div class="mais">${linhas.join("")}</div></details>`;
  }

  function escritosDe(item){
    const { peca } = item;
    return [["Nome", peca.nome], [item.temVerso ? "Frase no verso" : "Frase", peca.frase], ["Data", peca.data]].filter(([, texto]) => texto);
  }

  function miudosDe({ peca }){
    return [["Letra", peca.letra], ["Cor do texto", peca.corTexto], ["Arte", peca.arte], ["Estampa", peca.estampa], ["Adicional", peca.adicionais], ["Impressão", peca.medida && semQuebra(peca.medida)]].filter(([, texto]) => texto);
  }

  function conferencia({ peca }){
    return peca.aceiteEm ? [["Cliente conferiu em", new Date(peca.aceiteEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })]] : [];
  }

  function recado(p){
    const { peca } = p.items[qual];
    const outras = p.items.map((item, i) => i !== qual && (item.peca.observacoes || item.peca.resolucaoBaixa) ? i : -1).filter(i => i >= 0);
    const partes = [];
    if(peca.observacoes) partes.push(`<b>Recado da cliente</b><p>${esc(peca.observacoes)}</p>`);
    if(peca.resolucaoBaixa) partes.push(`<b class="perigo">${ic("bi-exclamation-triangle-fill")} Foto pequena</b><p>Pode sair serrilhada. A cliente sabe e aceitou.</p>`);
    const aviso = outras.map(i => `<button type="button" class="leve" data-a="qual" data-i="${i}">${ic("bi-exclamation-triangle-fill")} Tem recado na peça ${i + 1}</button>`).join("");
    return `${partes.length ? `<div class="bilhete">${partes.join("")}</div>` : ""}${aviso}`;
  }

  function detalhes(p){
    const item = p.items[qual];
    const cores = item.peca.variacoes.map(v => `<span class="variacao">${v.hex ? `<span class="cor" style="background:${esc(v.hex)}"></span>` : ""}${esc(v.nome)}</span>`).join(", ");
    return `<p class="produto"><b>${esc(item.qty)}</b> ${esc(item.name)}${cores ? `, ${cores}` : ""}</p>
      <ul class="escritos">${escritosDe(item).map(([rotulo, texto]) => `<li><div><small>${rotulo}</small><strong>${esc(texto)}</strong></div><button type="button" class="leve" data-a="copiar" data-texto="${esc(texto)}" aria-label="Copiar ${rotulo.toLowerCase()}">Copiar</button></li>`).join("")}</ul>
      <dl class="miudo">${[...miudosDe(item), ...conferencia(item)].map(([rotulo, texto]) => `<div><dt>${rotulo}</dt><dd>${esc(texto)}</dd></div>`).join("")}</dl>`;
  }

  function telaDoPedido(p){
    const item = p.items[qual];
    const n = p.items.length;
    const [classe, prazo] = textoDoPrazo(p);
    const embalando = p.etapa === "pronto";
    const lado = item.temVerso ? face : "frente";
    const entrega = p.etapa === "enviado" ? "" : p.shipping?.retirada ? ", a cliente retira" : ", com envio";
    const rastreio = p.etapa === "enviado" && p.trackingCode
      ? `<ul class="escritos"><li><div><small>Rastreio</small><strong>${esc(p.trackingCode)}</strong></div><button type="button" class="leve" data-a="copiar" data-texto="${esc(p.trackingCode)}">Copiar</button></li></ul>` : "";
    return `<div class="volta"><button type="button" class="leve" data-a="lista">${ic("bi-arrow-left")}Todos os pedidos</button></div>
      <article class="obra${embalando ? " embala" : ""}">
        <div class="visto"><div class="palco">${imagem(p, qual, { cena: "palco", lado, alt: `${item.name} de ${cliente(p)}, ${lado}` })}</div>
          ${item.temVerso ? `<div class="faces"><button type="button" data-a="face" data-lado="frente" aria-pressed="${lado === "frente"}">Frente</button><button type="button" data-a="face" data-lado="verso" aria-pressed="${lado === "verso"}">Verso</button></div>` : ""}
          ${n > 1 ? `<div class="pecas">${p.items.map((x, i) => `<button type="button" data-a="qual" data-i="${i}" aria-pressed="${i === qual}" aria-label="Peça ${i + 1}, ${esc(x.name)}${pronta(p, i) ? ", pronta" : ""}"><span class="parede">${imagem(p, i)}</span>${pronta(p, i) ? ic("bi-check-lg") : ""}</button>`).join("")}</div>` : ""}</div>
        <div class="ficha"><h1 tabindex="-1">${esc(cliente(p))}</h1><p class="estado"><span class="${classe}">${prazo}</span>${entrega}${p.etapa === "produzir" && n > 1 ? `. ${p.andamento.prontas.length} de ${n} prontas` : ""}</p>
          ${embalando ? telaDoPasso(p) : rastreio + recado(p) + detalhes(p)}
          ${acoes(p)}
          ${maisOpcoes(p)}
          ${embalando ? recado(p) + detalhes(p) : ""}
        </div></article>`;
  }

  function telaVazia(){
    return `<div class="vazio"><div class="parede"><img class="fundo" src="img/prateleira/cartao_rosa.webp" alt=""><img class="peca" src="img/prateleira/mini-caneca-branca.webp" alt=""></div><h1>Nenhum pedido por enquanto</h1><p>Quando uma cliente pagar, a peça aparece aqui.</p></div>`;
  }

  function desenharLote(){
    const barra = el("producaoLote");
    barra.hidden = !escolhidos || !visivel() || Boolean(aberto);
    if(barra.hidden) return;
    const n = escolhidos.size;
    const demais = n > MAXIMO_POR_VEZ;
    const travado = n && !demais ? "" : " disabled";
    barra.innerHTML = `<span role="status">${demais ? `Escolha até ${MAXIMO_POR_VEZ} por vez` : n ? plural(n, "pedido escolhido", "pedidos escolhidos") : "Toque nos pedidos que quer juntar"}</span><button type="button" class="pri" data-a="baixarvarios"${travado}>${ic("bi-download")}Baixar arquivos</button><div class="junto"><button type="button" class="leve" data-a="fichas"${travado}>Imprimir fichas</button></div>`;
  }

  function chaveDoFoco(no){
    if(!no || !tela().contains(no)) return null;
    if(no.id) return `#${CSS.escape(no.id)}`;
    const dados = Object.entries(no.dataset).map(([nome, valor]) => `[data-${nome}="${CSS.escape(valor)}"]`).join("");
    return dados || null;
  }

  function desenhar(){
    if(!aj) return;
    const p = pedidos.find(x => x.reference === aberto);
    if(p){
      aba = p.etapa;
      if(qual >= p.items.length) qual = 0;
    }
    const foco = chaveDoFoco(document.activeElement);
    const abertos = [...tela().querySelectorAll("details[open]")].map(d => d.dataset.guarda);
    tela().innerHTML = p ? telaDoPedido(p) : pedidos.length ? telaDaLista() : telaVazia();
    for(const nome of abertos) tela().querySelector(`details[data-guarda="${nome}"]`)?.setAttribute("open", "");
    if(foco) tela().querySelector(foco)?.focus({ preventScroll: true });
    document.body.classList.toggle("dentro", Boolean(p) && visivel());
    desenharLote();
    if(p?.etapa === "pronto" && passoDoEnvio(p) === "comprar") buscarFrete(p);
  }

  function abrir(referencia, { historico = true } = {}){
    const p = pedidos.find(x => x.reference === referencia);
    aberto = p ? referencia : null;
    qual = p ? Math.max(0, p.etapa === "produzir" ? faltando(p) : 0) : 0;
    face = "frente";
    esconderAviso();
    if(historico && p) history.pushState({ producao: referencia }, "");
    tela().querySelectorAll("details[open]").forEach(d => d.removeAttribute("open"));
    desenhar();
    scrollTo(0, 0);
    if(p) tela().querySelector("h1")?.focus({ preventScroll: true });
  }

  function fecharPedido(){
    if(history.state?.producao) history.back();
    else abrir(null);
  }

  async function mandar(p, metodo, caminho, corpo = {}, espera = 20000){
    let res;
    try {
      res = await aj.fetchWithTimeout(`/api/admin/orders/${encodeURIComponent(p.reference)}/${caminho}`, {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: metodo === "GET" ? undefined : JSON.stringify(corpo),
      }, espera);
    } catch(err) {
      const demorou = err.name === "AbortError";
      throw Object.assign(new Error(demorou ? "Atualize a página e confira o pedido antes de tocar de novo." : "Nada se perdeu. Confira a conexão e toque de novo."), {
        titulo: demorou ? "A resposta demorou demais" : navigator.onLine ? "A loja não respondeu" : "Você está sem internet",
        semResposta: true,
      });
    }
    const dados = await res.json().catch(() => ({}));
    if(res.ok) return dados;
    if(res.status === 401) throw Object.assign(new Error("Nada se perdeu. Entre de novo no painel para continuar."), { titulo: "Seu acesso terminou", status: 401 });
    throw Object.assign(new Error(dados.error || "Nada se perdeu. Espere um pouco e toque de novo."), dados, { titulo: dados.titulo || "Não deu para fazer agora", status: res.status });
  }

  const mostrarErro = err => janela({ titulo: err.titulo || "Não deu certo", texto: err.message });

  async function recarregar(){
    if(!await aj.recarregar()) avisar("Salvo. Atualize a página para ver a lista nova.");
  }

  async function executar(trabalho, { texto = "", desfazer = null } = {}){
    if(ocupado) return false;
    ocupado = true;
    tela().setAttribute("aria-busy", "true");
    esconderAviso();
    try {
      await trabalho();
      await recarregar();
      if(texto) avisar(texto, desfazer);
      return true;
    } catch(err) {
      if(err.status === 409) await aj.recarregar();
      esconderAviso();
      mostrarErro(err);
      return false;
    } finally {
      ocupado = false;
      tela().removeAttribute("aria-busy");
    }
  }

  const voltar = (p, de) => mandar(p, "POST", "voltar-etapa", { de, confirmado: true });
  const marco = (p, nome, feito = true) => mandar(p, "PATCH", "andamento", { marco: nome, feito });

  function desfazerVoltando(p, de){
    return async () => {
      if(!await executar(() => voltar(p, de))) return;
      abrir(p.reference, { historico: aberto !== p.reference });
      avisar("Desfeito.");
    };
  }

  async function avancar(p, trabalho, de, texto){
    if(!await executar(trabalho, { texto, desfazer: desfazerVoltando(p, de) })) return;
    qual = 0;
    face = "frente";
    desenhar();
    scrollTo(0, 0);
  }

  async function buscarFrete(p){
    const ref = p.reference;
    if(fretes.has(ref) || errosDeEnvio.has(ref) || buscandoFrete.has(ref)) return;
    buscandoFrete.add(ref);
    try {
      fretes.set(ref, await mandar(p, "GET", "frete-atual", undefined, 30000));
    } catch(err) {
      errosDeEnvio.set(ref, err);
    }
    buscandoFrete.delete(ref);
    if(aberto === ref) desenhar();
  }

  async function comprarEtiqueta(p){
    const ref = p.reference;
    let precoNovo = null;
    await janela({
      titulo: `Comprar a etiqueta de ${precoDaEtiqueta(p)}?`,
      texto: "O valor sai do seu saldo no Melhor Envio.",
      sim: "Comprar", nao: "Agora não", esperando: "Comprando",
      fazer: async () => {
        try {
          await mandar(p, "POST", "generate-label", { preco: fretes.get(ref).preco }, ESPERA_DA_ETIQUETA_MS);
          errosDeEnvio.delete(ref);
        } catch(err) {
          if(err.precoNovo) precoNovo = err.precoNovo;
          else if(!err.compraIncerta && !err.jaTemEtiqueta) errosDeEnvio.set(ref, err);
          if(err.compraIncerta) setTimeout(() => mostrarErro(err));
        }
        await aj.recarregar();
      },
    });
    if(precoNovo){
      fretes.set(ref, { ...fretes.get(ref), preco: precoNovo });
      desenhar();
      if(await janela({ titulo: "O preço mudou", texto: `Nada foi comprado. Agora a etiqueta custa ${semQuebra(aj.formatMoney(precoNovo))}.`, sim: "Ver de novo", nao: "Agora não" })) return comprarEtiqueta(p);
      return;
    }
    if(pedidos.find(x => x.reference === ref)?.temEtiqueta){
      errosDeEnvio.delete(ref);
      avisar("Etiqueta comprada.");
    }
    desenhar();
  }

  async function imprimirEtiqueta(p){
    const folha = window.open("", "_blank");
    if(folha){
      folha.opener = null;
      folha.document.title = "Etiqueta";
      folha.document.body.textContent = "Abrindo a etiqueta...";
    }
    let url = "";
    const deu = await executar(async () => { ({ url } = await mandar(p, "POST", "etiqueta", {}, 60000)); });
    if(!deu) return folha?.close();
    if(folha && !folha.closed) folha.location.replace(url);
    else janela({ titulo: "A etiqueta está pronta", html: `<p><a class="leve" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Abrir a etiqueta</a></p>`, sim: "Fechar" });
  }

  function jaPostei(p){
    const codigo = p.rastreioGuardado;
    const texto = !p.temEmail ? "Este pedido não tem e-mail. Depois, mande o rastreio pelo WhatsApp."
      : codigo && codigo === p.andamento.avisado ? `${primeiro(p)} já tem este rastreio e não recebe outro aviso.`
      : `${primeiro(p)} recebe o rastreio por e-mail agora.`;
    let digitado = "";
    return janela({
      titulo: "O pacote já foi postado?", texto, sim: "Já postei", nao: "Ainda não",
      campo: codigo ? null : { rotulo: "Código de rastreio" },
      fazer: async valor => { digitado = codigo ? "" : valor; },
    }).then(sim => sim && avancar(p, () => mandar(p, "POST", "postei", digitado ? { codigo: digitado } : {}), "enviado", "Foi para A caminho."));
  }

  async function guardarRastreio(p){
    await janela({
      titulo: "Qual é o rastreio?", texto: "Está no recibo dos Correios. A cliente ainda não é avisada.",
      sim: "Guardar", nao: "Agora não", esperando: "Guardando", campo: { rotulo: "Código de rastreio", valor: p.rastreioGuardado },
      fazer: async codigo => {
        await mandar(p, "PUT", "rastreio-guardado", { codigo });
        errosDeEnvio.delete(p.reference);
        await recarregar();
      },
    });
  }

  async function voltarUmaEtapa(p){
    const para = { produzir: "aprovar", pronto: "produzir", enviado: "pronto" }[p.etapa];
    const refazer = { aprovar: "arte-aprovada", produzir: "pronto", pronto: "postei" }[para];
    const avisos = [p.temEtiqueta && "A etiqueta já foi paga e continua guardada neste pedido.", p.etapa === "enviado" && "O aviso que a cliente recebeu não é apagado. Ela não recebe outro."].filter(Boolean);
    if(avisos.length && !await janela({ titulo: `Voltar para ${NOME_DA_ABA[para]}?`, texto: avisos.join(" "), sim: "Voltar", nao: "Deixar como está" })) return;
    const foi = await executar(() => voltar(p, p.etapa), { texto: `Voltou para ${NOME_DA_ABA[para]}.`, desfazer: () => executar(() => mandar(p, "POST", refazer), { texto: "Desfeito." }) });
    if(foi) scrollTo(0, 0);
  }

  function oQueFoiPedido(p){
    const mais = p.items.length - 1;
    return `*${p.items[0].name}*${mais > 0 ? ` e mais ${plural(mais, "peça", "peças")}` : ""}`;
  }

  function mensagem(p, linhas){
    return aj.whatsappUrl(telefone(p), [`Olá, ${primeiro(p)}! Aqui é a Janaina, da Arte Canecas 💛`, "", ...linhas].join("\n"));
  }

  const whatsappDaArte = p => mensagem(p, [
    `A arte do seu pedido #${numero(p)} (${oQueFoiPedido(p)}) está pronta. Vou te mandar a imagem aqui.`,
    "Confere com carinho o nome, a frase e a data e me diz se posso produzir?",
  ]);
  const whatsappDaRetirada = p => mensagem(p, [
    `Seu pedido #${numero(p)} (${oQueFoiPedido(p)}) ficou pronto! 🎉`,
    "Qual o melhor dia e horário para você retirar?",
  ]);

  function mandarArte(p){
    const url = whatsappDaArte(p);
    const pecas = p.items.map((item, i) => ({ item, i })).filter(({ item }) => item.temArte);
    const pedido = janela({
      titulo: "Mande a arte para a cliente",
      html: `<ol class="roteiro"><li><button type="button" class="leve" data-roteiro="baixar">${ic("bi-download")}Baixar a imagem</button></li>
        <li>${url ? `<a class="leve" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${ic("bi-whatsapp")}Abrir a conversa</a>` : "Este pedido não tem WhatsApp. Mande por outro meio."}</li><li>Anexe a imagem e envie.</li></ol>`,
      sim: "Já mandei", nao: "Agora não",
    });
    const baixar = document.querySelector('.janela [data-roteiro="baixar"]');
    baixar?.addEventListener("click", async () => {
      baixar.disabled = true;
      baixar.textContent = "Preparando a imagem";
      try {
        for(const { item, i } of pecas) for(const lado of item.temVerso ? ["frente", "verso"] : ["frente"]) await aj.baixarArtePng(p.reference, i, lado, "previa");
        baixar.textContent = "Imagem baixada";
      } catch {
        baixar.disabled = false;
        baixar.textContent = "Não baixou. Tocar de novo";
      }
    });
    return pedido.then(sim => sim && executar(() => marco(p, "mandouArte")));
  }

  function enderecoEmLinha(p){
    const a = p.address || {};
    return [[a.rua, a.numero].filter(Boolean).join(", "), a.complemento, a.bairro, [a.cidade, a.uf].filter(Boolean).join("/"), a.cep ? `CEP ${aj.mascararCep(a.cep)}` : ""].filter(Boolean).join(", ");
  }

  async function baixarArquivo(url, nomePadrao){
    let res;
    try {
      res = await aj.fetchWithTimeout(url, {}, 120000);
    } catch {
      throw Object.assign(new Error("Nada se perdeu. Confira a conexão e toque de novo."), { titulo: "O arquivo não baixou" });
    }
    if(!res.ok) throw Object.assign(new Error((await res.json().catch(() => ({}))).error || "Espere um pouco e toque de novo."), { titulo: "O arquivo não baixou" });
    const endereco = URL.createObjectURL(await res.blob());
    const link = document.createElement("a");
    link.href = endereco;
    link.download = (res.headers.get("Content-Disposition") || "").match(/filename="([^"]+)"/)?.[1] || nomePadrao;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(endereco), 60000);
  }

  async function baixarTudo(lista){
    if(ocupado) return;
    const aMarcar = lista.filter(p => p.etapa === "produzir" && !p.andamento.baixou);
    const deu = await executar(async () => {
      avisar("Juntando os arquivos", null, true);
      await baixarArquivo(`/api/admin/producao/arquivos.zip?pedidos=${lista.map(p => encodeURIComponent(p.reference)).join(",")}`, "producao.zip");
      for(const p of aMarcar) await marco(p, "baixou");
    }, { texto: "Arquivos baixados." });
    if(deu && escolhidos){
      escolhidos = null;
      desenhar();
    }
  }

  function folha(p){
    const entrega = p.shipping?.retirada ? "A cliente retira" : `Envio, ${String(p.shipping?.name || "").split("·").pop().trim()}`;
    return `<section class="a4"><header><div><h2>${esc(cliente(p))}</h2><p>Pedido ${esc(numero(p))}. ${esc(entrega)}. ${plural(totalDePecas(p), "peça", "peças")}.</p></div>${p.prazo ? `<p class="quando">Entregar até<b>${esc(dia(p.prazo.data))}</b></p>` : ""}</header>
      ${p.items.map((item, i) => {
        const { peca } = item;
        const lados = item.temVerso ? ["frente", "verso"] : ["frente"];
        const linhas = [["Cor", peca.variacao], ...escritosDe(item).map(l => [...l, true]), ...miudosDe(item), ["Atenção", peca.resolucaoBaixa ? "Foto pequena. A cliente aceitou." : ""]].filter(l => l[1]);
        return `<div class="item ${p.items.length === 1 ? "sozinha" : ""}"><div class="imgs ${lados.length > 1 ? "duas" : ""}">${lados.map(lado => `<figure>${imagem(p, i, { lado, alt: lado })}${lados.length > 1 ? (lado === "frente" ? "Frente" : "Verso") : ""}</figure>`).join("")}</div>
          <div><h3><b>${esc(item.qty)}×</b> ${esc(item.name)}</h3><dl>${linhas.map(([rotulo, texto, grande]) => `<dt>${rotulo}</dt><dd class="${grande ? "texto" : ""}">${esc(texto)}</dd>`).join("")}</dl>
          <div class="quad"><span>Produzida</span><span>Textos conferidos</span><span>Embalada</span></div></div>
          ${peca.observacoes ? `<p class="nota"><b>Recado da cliente:</b> ${esc(peca.observacoes)}</p>` : ""}</div>`;
      }).join("")}</section>`;
  }

  function imprimirPapel(html, classe){
    const papel = el("papel");
    papel.className = `novo ${classe}`;
    papel.innerHTML = html;
    document.body.classList.add("imprimindo");
    window.addEventListener("afterprint", () => {
      document.body.classList.remove("imprimindo");
      papel.innerHTML = "";
    }, { once: true });
    return papel;
  }

  async function imprimirFichas(lista){
    const caixa = document.createElement("dialog");
    caixa.className = "novo folhas";
    caixa.setAttribute("aria-label", lista.length > 1 ? "Fichas dos pedidos" : "Ficha do pedido");
    caixa.innerHTML = `<nav><button type="button" class="leve" data-fechar>Fechar</button><button type="button" class="pri" data-imprimir disabled>${ic("bi-printer")}Imprimir ou salvar PDF</button></nav>${ordenar(lista).map(folha).join("")}`;
    document.body.appendChild(caixa);
    caixa.addEventListener("close", () => caixa.remove());
    caixa.querySelector("[data-fechar]").addEventListener("click", () => caixa.close());
    const botao = caixa.querySelector("[data-imprimir]");
    botao.addEventListener("click", async () => {
      botao.disabled = true;
      const papel = imprimirPapel([...caixa.querySelectorAll(".a4")].map(a => a.outerHTML).join(""), "");
      await Promise.all([...papel.querySelectorAll("peca-do-pedido")].map(x => x.completa()));
      window.print();
      botao.disabled = false;
    });
    caixa.showModal();
    await Promise.all([...caixa.querySelectorAll("peca-do-pedido")].map(x => x.completa()));
    botao.disabled = false;
  }

  function imprimirPostagem(){
    const lista = ordenar(pedidos.filter(p => p.etapa === "pronto" && !p.shipping?.retirada));
    if(!lista.length) return janela({ titulo: "Nada para postar agora", texto: "Quando um pedido estiver em Embalar, ele entra nesta lista." });
    imprimirPapel(`<h1>Para postar</h1><p>${new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}, ${plural(lista.length, "pacote", "pacotes")}</p><ol>${lista.map(p => `
      <li><span class="caixinha"></span><div><strong>${esc(cliente(p))}</strong><p>${esc(enderecoEmLinha(p))}</p><p>${esc(p.shipping?.name || "")}${rastreioDe(p) ? `. Rastreio ${esc(rastreioDe(p))}` : ""}</p><p>${p.items.map(item => `${esc(item.qty)}× ${esc(item.name)}`).join(", ")}</p></div></li>`).join("")}</ol>`, "postagem");
    window.print();
  }

  async function verSeChegou(p){
    let resposta = null;
    if(!await executar(async () => { resposta = await mandar(p, "POST", "conferir-entrega", {}, 20000); })) return;
    if(resposta.entregue) avisar("Chegou! O pedido foi concluído.", desfazerVoltando(p, "entregue"));
    else janela(resposta.semResposta
      ? { titulo: "Ainda sem notícia", texto: "Os Correios não informaram a entrega. Tente de novo mais tarde." }
      : { titulo: "Ainda não chegou", texto: resposta.ultimoEvento ? `Última notícia: ${resposta.ultimoEvento}.` : "O pacote está a caminho." });
  }

  const ACOES = {
    lista: () => fecharPedido(),
    varios(){ escolhidos = escolhidos ? null : new Set(); desenhar(); },
    face(p, b){ face = b.dataset.lado; desenhar(); },
    qual(p, b){ qual = Number(b.dataset.i); face = "frente"; desenhar(); scrollTo({ top: 0, behavior: "smooth" }); },
    proxima(p){ qual = Math.max(0, faltando(p)); face = "frente"; desenhar(); scrollTo(0, 0); },
    async copiar(p, b){
      const texto = b.textContent;
      b.textContent = await aj.copiarTexto(b.dataset.texto) ? "Copiado" : "Não copiou";
      setTimeout(() => { b.textContent = texto; }, 1600);
    },
    mandar: p => mandarArte(p),
    aprovou: p => avancar(p, () => mandar(p, "POST", "arte-aprovada"), "produzir", "Foi para Produzir."),
    baixartudo: p => baixarTudo([p]),
    jabaixei: p => executar(() => marco(p, "baixou")),
    async peca(p){
      const i = qual;
      const vaiFicar = !pronta(p, i);
      const marcar = estado => () => mandar(p, "PATCH", "andamento", { peca: i, pronta: estado });
      const deu = await executar(marcar(vaiFicar), { texto: vaiFicar ? "Peça pronta." : "Peça desmarcada.", desfazer: () => executar(marcar(!vaiFicar)).then(ok => { if(ok){ qual = i; desenhar(); } }) });
      const atual = pedidos.find(x => x.reference === p.reference);
      if(!deu || !vaiFicar || !atual || faltando(atual) < 0) return;
      qual = faltando(atual);
      face = "frente";
      desenhar();
      scrollTo(0, 0);
    },
    embalar: p => avancar(p, () => mandar(p, "POST", "pronto"), "pronto", "Foi para Embalar."),
    conferir(p, b){
      const marcados = conferidos.get(p.reference) || new Set();
      const i = Number(b.dataset.i);
      marcados[marcados.has(i) ? "delete" : "add"](i);
      conferidos.set(p.reference, marcados);
      desenhar();
    },
    fechar: p => executar(async () => { await marco(p, "conferiu"); conferidos.delete(p.reference); }, { texto: "Pacote conferido.", desfazer: () => executar(() => marco(p, "conferiu", false)) }),
    avisar: p => executar(() => marco(p, "avisouRetirada"), { texto: "Marcado como avisado.", desfazer: () => executar(() => marco(p, "avisouRetirada", false)) }),
    retirou: p => avancar(p, () => mandar(p, "PATCH", "delivered"), "entregue", "Pedido entregue."),
    entregue: p => avancar(p, () => mandar(p, "PATCH", "delivered"), "entregue", "Pedido entregue."),
    comprar: p => comprarEtiqueta(p),
    tentarfrete(p){ errosDeEnvio.delete(p.reference); fretes.delete(p.reference); desenhar(); },
    imprimir: p => imprimirEtiqueta(p),
    postei: p => jaPostei(p),
    rastreio: p => guardarRastreio(p),
    verchegou: p => verSeChegou(p),
    voltar: p => voltarUmaEtapa(p),
    completo: p => aj.verPedidoCompleto(p.reference),
    ficha: p => imprimirFichas([p]),
    fichas: () => imprimirFichas(pedidos.filter(p => escolhidos.has(p.reference))),
    baixarvarios: () => baixarTudo(pedidos.filter(p => escolhidos.has(p.reference))),
    postagem: () => imprimirPostagem(),
    planilha: (p, b) => executar(() => baixarArquivo(`/api/admin/${b.dataset.planilha}.xlsx`, `${b.dataset.planilha}.xlsx`)),
    png: (p, b) => executar(() => aj.baixarArtePng(p.reference, qual, b.dataset.lado)),
  };

  function abrirTarefa(id){
    busca = "";
    const tarefa = TAREFAS.find(t => t.id === id);
    const lista = tarefa ? pedidos.filter(tarefa.vale) : ordenar(pedidos.filter(p => p.etapa === "produzir")).slice(0, 1);
    if(lista.length === 1) return abrir(lista[0].reference);
    soAtrasados = id === "atrasados";
    if(!soAtrasados) aba = id;
    desenhar();
    tela().querySelector(".grade").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function aoClicar(e){
    const alvo = e.target.closest("[data-tarefa],[data-aba],[data-pedido],[data-a]");
    if(!alvo) return;
    const { tarefa, aba: etapa, pedido, a } = alvo.dataset;
    if(tarefa) return abrirTarefa(tarefa);
    if(etapa){
      aba = etapa;
      busca = "";
      soAtrasados = false;
      return desenhar();
    }
    if(pedido){
      if(!escolhidos) return abrir(pedido);
      escolhidos[escolhidos.has(pedido) ? "delete" : "add"](pedido);
      return desenhar();
    }
    return ACOES[a]?.(pedidos.find(p => p.reference === aberto), alvo);
  }

  function ligar(){
    ligado = true;
    tela().addEventListener("click", aoClicar);
    el("producaoLote").addEventListener("click", aoClicar);
    tela().addEventListener("input", e => {
      if(e.target.id !== "producaoBusca") return;
      const cursor = e.target.selectionStart;
      busca = e.target.value;
      desenhar();
      el("producaoBusca").setSelectionRange(cursor, cursor);
    });
    window.addEventListener("popstate", e => { if(visivel()) abrir(e.state?.producao || null, { historico: false }); });
    document.addEventListener("visibilitychange", () => {
      if(document.visibilityState === "visible" && !ocupado && !document.querySelector("dialog[open]") && Date.now() - atualizadoEm > ENVELHECE_MS) aj.recarregar();
    });
  }

  window.ArteAdminProducao = {
    render(lista, opcoes){
      aj = opcoes.ajudantes;
      pedidos = lista.filter(p => NOME_DA_ABA[p.etapa]);
      atualizadoEm = Date.now();
      if(escolhidos) for(const ref of escolhidos) if(!pedidos.some(p => p.reference === ref)) escolhidos.delete(ref);
      if(aberto && !pedidos.some(p => p.reference === aberto)){
        aberto = null;
        if(history.state?.producao) history.replaceState(null, "");
      }
      aba ||= ["produzir", "pronto", "aprovar", "enviado"].find(id => pedidos.some(p => p.etapa === id)) || "produzir";
      if(ligado) return desenhar();
      ligar();
      abrir(history.state?.producao || null, { historico: false });
    },
    abrir,
    aoTrocarDeAba(){
      if(!aj) return;
      aberto = null;
      if(history.state?.producao) history.replaceState(null, "");
      escolhidos = null;
      esconderAviso();
      desenhar();
    },
  };
})();
