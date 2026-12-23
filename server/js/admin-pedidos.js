(function(){
  "use strict";

  const { janela, avisar, esconderAviso, escapar: esc, pedir } = window.ArteJanela;
  const SITUACOES = { falta: "Falta pagar", producao: "Em produção", enviado: "A caminho", entregue: "Entregue", cancelado: "Não deu certo" };
  const SEM_PAGAMENTO = { "pendente": "Falta pagar", "em análise": "Pagamento em análise", "recusado": "Pagamento recusado", "cancelado": "Cancelado", "reembolsado": "Dinheiro devolvido", "estornado": "Pagamento estornado" };
  const GRUPOS = { compraram: "Já compraram", parou: "Não terminaram", nunca: "Sem compra" };
  const PAROU_MINIMO_MS = 60 * 60 * 1000;
  const PAROU_MAXIMO_MS = 14 * 24 * 60 * 60 * 1000;
  const POR_VEZ = 40;
  const TELAS = { pedidos: "pedidosTela", clientes: "clientesTela" };

  let aj = null;
  let pedidos = [];
  let clientes = [];
  let emails = [];
  let ocupado = false;
  let navegando = false;
  let ligado = false;
  const vista = { pedidos: { aberto: null, filtro: "", busca: "", ate: POR_VEZ }, clientes: { aberto: null, filtro: "", busca: "", ate: POR_VEZ } };

  const tela = nome => document.getElementById(TELAS[nome]);
  const visivel = nome => !tela(nome).closest(".admin-tab-panel").classList.contains("d-none");
  const telaVisivel = () => Object.keys(TELAS).find(visivel);
  const ic = nome => `<i class="bi ${nome}" aria-hidden="true"></i>`;
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const dinheiro = valor => esc(aj.formatMoney(valor)).replaceAll(" ", "\u00a0");
  const normalizar = texto => String(texto || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const quemE = p => p.address?.nome || p.customer?.nome || "Cliente";
  const primeiroNome = nome => String(nome || "").trim().split(" ")[0];
  const telefoneDe = p => p.customer?.telefone || p.address?.telefone;
  const pago = p => p.status === "pago";
  const recente = p => p.status === "pendente" && Date.now() - p.createdAt >= PAROU_MINIMO_MS && Date.now() - p.createdAt <= PAROU_MAXIMO_MS;

  function dia(ms){
    if(!ms) return "";
    const data = new Date(ms);
    const ano = data.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" };
    return data.toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...ano }).replace(/ de /g, "\u00a0").replace(/\./g, "");
  }

  function situacao(p){
    if(pago(p)) return p.etapa === "entregue" || p.etapa === "enviado" ? p.etapa : "producao";
    return p.status === "pendente" || p.status === "em análise" ? "falta" : "cancelado";
  }
  const nomeDaSituacao = p => pago(p) ? SITUACOES[situacao(p)] : SEM_PAGAMENTO[p.status] || p.status;

  function achar(dica, opcoes, nome){
    const { filtro, busca } = vista[nome];
    return `<div class="achar"><label>${ic("bi-search")}<input type="search" data-busca placeholder="${dica}" aria-label="${dica}" value="${esc(busca)}" autocomplete="off"></label>
      <select data-filtro aria-label="Mostrar">${opcoes.map(([valor, texto]) => `<option value="${valor}"${valor === filtro ? " selected" : ""}>${texto}</option>`).join("")}</select></div>`;
  }

  const imagem = (p, i) => `<span class="parede mini"><peca-do-pedido data-ref="${esc(p.reference)}" data-item="${i}" data-foto="${esc(p.items[i]?.photoUrl || "")}" aria-hidden="true"></peca-do-pedido></span>`;
  const linha = (abre, id, foto, titulo, sub, valor) => `<li><button type="button" class="linha" data-abre="${abre}" data-id="${esc(id)}">${foto}<span><strong>${esc(titulo)}</strong><small>${esc(sub)}</small></span>${valor ? `<b>${valor}</b>` : ""}${ic("bi-chevron-right")}</button></li>`;
  const linhaDoPedido = p => linha("pedidos", p.reference, imagem(p, 0), quemE(p), `${nomeDaSituacao(p)}, ${dia(p.createdAt)}`, dinheiro(p.total));

  function lista(nome, itens, desenha, vazio){
    const { ate } = vista[nome];
    return `<ul class="lista">${itens.slice(0, ate).map(desenha).join("") || `<li class="nada">${vazio}</li>`}</ul>${itens.length > ate ? `<button type="button" class="leve" data-a="vermais">Ver mais ${Math.min(POR_VEZ, itens.length - ate)}</button>` : ""}`;
  }

  function listaDePedidos(){
    const { filtro, busca } = vista.pedidos;
    const termo = normalizar(busca).replace(/^#/, "");
    const itens = pedidos.filter(p => (!filtro || (filtro === "parou" ? recente(p) : situacao(p) === filtro)) && (!termo || normalizar(quemE(p)).includes(termo) || p.reference.startsWith(termo)));
    return lista("pedidos", itens, linhaDoPedido, busca ? "Nenhum pedido com esse nome ou número." : "Nenhum pedido aqui.");
  }

  function telaDosPedidos(){
    const parados = pedidos.filter(recente);
    const nomes = [...new Set(parados.map(p => primeiroNome(quemE(p))))];
    return `<div class="estreito"><h1>Pedidos</h1>
      ${parados.length ? `<div class="hojes"><button type="button" data-a="parados">${ic("bi-chat-heart")}<span><strong>${plural(parados.length, "compra sem terminar", "compras sem terminar")}</strong><small>${esc(nomes.slice(0, 2).join(nomes.length > 2 ? ", " : " e "))}${nomes.length > 2 ? ` e mais ${nomes.length - 2}` : ""}. Uma mensagem pode ajudar.</small></span>${ic("bi-chevron-right")}</button></div>` : ""}
      ${achar("Buscar pedido", [["", "Todos"], ...Object.entries(SITUACOES), ["parou", "Compras sem terminar"]], "pedidos")}
      <div data-lista>${listaDePedidos()}</div></div>`;
  }

  function dado(rotulo, valor){
    return valor ? `<li><div><small>${rotulo}</small><strong>${esc(valor)}</strong></div><button type="button" class="leve" data-a="copiar" data-texto="${esc(valor)}" aria-label="Copiar ${rotulo.toLowerCase()}">Copiar</button></li>` : "";
  }

  const secao = (nome, titulo, sub, corpo) => `<details class="sec" data-guarda="${nome}"><summary><span><strong>${titulo}</strong><small>${sub}</small></span>${ic("bi-chevron-down")}</summary><div>${corpo}</div></details>`;
  const mais = linhas => `<details data-guarda="mais"><summary class="leve">Mais opções ${ic("bi-chevron-down")}</summary><div class="mais">${linhas.filter(Boolean).join("")}</div></details>`;
  const opcao = (a, texto, extra = "") => `<button type="button" data-a="${a}"${extra}>${texto}</button>`;
  const externo = (url, texto, classe = "") => url ? `<a ${classe} href="${esc(url)}" target="_blank" rel="noopener noreferrer">${texto}</a>` : "";
  const botaoDoZap = url => externo(url, `${ic("bi-whatsapp")}Chamar no WhatsApp`, 'class="pri zap"');

  function mensagemDoPedido(p){
    const nome = primeiroNome(quemE(p));
    return aj.whatsappUrl(telefoneDe(p), situacao(p) === "falta"
      ? `Olá, ${nome}! Aqui é a Janaina, da Arte Canecas 💛 Vi que você começou uma compra no site (${p.items.map(i => i.name).join(", ")}). Posso ajudar a finalizar?`
      : `Olá, ${nome}! Aqui é a Janaina, da Arte Canecas 💛 Estou falando sobre o seu pedido #${p.reference.slice(0, 8).toUpperCase()}.`);
  }

  function itemDoPedido(p, item, i){
    const { peca } = item;
    const sub = [peca?.variacao, ...[peca?.nome, peca?.frase, peca?.data].filter(Boolean).map(t => `"${t}"`)].filter(Boolean).join(", ");
    return `<li class="linha">${imagem(p, i)}<span><strong>${esc(item.qty)} ${esc(item.name)}</strong>${sub ? `<small>${esc(sub)}</small>` : ""}</span>${item.unitPrice != null ? `<b>${dinheiro(item.unitPrice * item.qty)}</b>` : ""}</li>`;
  }

  function arquivosDoPedido(p){
    const partes = p.items.map((item, i) => {
      const base = `/api/admin/pedidos/${encodeURIComponent(p.reference)}/itens/${i}`;
      const linhas = [
        ...(item.temArte ? [`<a href="${base}/producao.svg" download>Arte para Corel ou Illustrator</a>`, opcao("png", item.temVerso ? "Arte da frente em PNG" : "Arte em PNG", ` data-i="${i}" data-lado="frente"`)] : []),
        item.temVerso && opcao("png", "Arte do verso em PNG", ` data-i="${i}" data-lado="verso"`),
        ...(item.fotos || []).map((id, n) => `<a href="/api/personalizacao/fotos/${encodeURIComponent(id)}?tamanho=original&amp;baixar=1" download>${item.fotos.length > 1 ? `Foto ${n + 1} que a cliente mandou` : "Foto que a cliente mandou"}</a>`),
      ].filter(Boolean);
      return linhas.length ? `${p.items.length > 1 ? `<h3 class="mini-titulo">${esc(item.name)}</h3>` : ""}<div class="mais">${linhas.join("")}</div>` : "";
    }).join("");
    return partes ? secao("arquivos", "Arquivos da arte", "Para produzir ou guardar", partes) : "";
  }

  function avisoDaPostagem(p){
    if(!p.trackingCode) return "";
    const aviso = p.avisoDePostagem;
    if(aviso?.enviadoEm) return `A cliente recebeu o rastreio em ${dia(aviso.enviadoEm)}.`;
    if(aviso?.ultimoErro) return "O e-mail com o rastreio não saiu. Mande pelo WhatsApp.";
    return aviso ? "O e-mail com o rastreio está na fila." : "A cliente ainda não recebeu o rastreio.";
  }

  function telaDoPedido(p){
    const s = situacao(p);
    const conta = (rotulo, valor, classe = "") => `<div class="${classe}"><dt>${rotulo}</dt><dd>${valor}</dd></div>`;
    const a = p.address || {};
    const endereco = [[a.rua, a.numero].filter(Boolean).join(", "), a.complemento, a.bairro, [a.cidade, a.uf].filter(Boolean).join("/"), a.cep && `CEP ${aj.mascararCep(a.cep)}`].filter(Boolean).join(", ");
    const zap = mensagemDoPedido(p);
    const rastreioNoZap = aj.whatsappPostagemUrl(p);
    const nota = p.avaliacao ? `Nota da cliente: ${String(p.avaliacao.media).replace(".", ",")} de 5.` : "";
    const aviso = s === "enviado" ? avisoDaPostagem(p) : "";
    const principal = { falta: botaoDoZap(zap), cancelado: botaoDoZap(zap), entregue: `<button type="button" class="pri" data-a="avaliacao">${ic("bi-star")}Pedir avaliação</button>` }[s] ?? `<button type="button" class="pri" data-a="producao">Abrir na Produção${ic("bi-arrow-right")}</button>`;
    return `<div class="volta"><button type="button" class="leve" data-a="voltar">${ic("bi-arrow-left")}Voltar</button></div>
      <div class="estreito"><h1 tabindex="-1">${esc(quemE(p))}</h1><p class="estado">${nomeDaSituacao(p)}, pedido de ${dia(p.createdAt)}</p>
      <ul class="lista">${p.items.map((item, i) => itemDoPedido(p, item, i)).join("")}</ul>
      <dl class="conta">${conta(p.shipping?.retirada ? "Retirada" : "Frete", p.shippingPrice ? dinheiro(p.shippingPrice) : "Grátis")}
        ${p.discount > 0 ? conta(`Cupom ${esc(p.couponCode || "")}`, `-${dinheiro(p.discount)}`) : ""}${p.pixDiscount > 0 ? conta("Desconto do Pix", `-${dinheiro(p.pixDiscount)}`) : ""}
        ${conta(`Total${pago(p) ? `, pago ${p.paymentMethod === "pix" ? "no Pix" : "no cartão ou boleto"}` : ""}`, dinheiro(p.total), "soma")}</dl>
      ${nota || aviso ? `<p class="estado">${esc([nota, aviso].filter(Boolean).join(" "))}</p>` : ""}
      <div class="fazer">${principal}</div>
      ${secao("dados", "Dados da cliente", "Telefone, e-mail e endereço", `<ul class="escritos">${dado("Nome", quemE(p))}${dado("WhatsApp", telefoneDe(p))}${dado("E-mail", p.customer?.email)}${dado("Endereço", endereco)}${dado("CPF", aj.mascararCpf(p.customer?.cpf || a.cpf))}${dado("Rastreio", p.trackingCode)}</ul>`)}
      ${arquivosDoPedido(p)}
      ${mais([
        principal.includes("zap") ? "" : externo(zap, "Chamar no WhatsApp"),
        externo(rastreioNoZap, "Mandar o rastreio no WhatsApp"),
        p.trackingCode && opcao("reenviar", "Mandar o rastreio de novo por e-mail"),
        p.trackingCode && s === "enviado" && opcao("rastreio", "Corrigir o rastreio"),
        s === "enviado" && opcao("avaliacao", "Pedir avaliação"),
        s === "entregue" && opcao("naochegou", p.shipping?.retirada ? "Ainda não foi retirado" : "Ainda não chegou"),
        opcao("copiar", "Copiar número do pedido", ` data-texto="${esc(p.reference.slice(0, 8).toUpperCase())}"`),
        !pago(p) && !["reembolsado", "estornado"].includes(p.status) && opcao("apagar", "Apagar pedido"),
      ])}</div>`;
  }

  function juntarClientes({ customers, contas, subscribers }){
    const conhecidos = new Set(customers.map(c => normalizar(c.email)).filter(Boolean));
    const novo = (identity, nome, origem, extra) => ({ identity, nome, origem, totalOrders: 0, paidOrders: 0, totalSpent: 0, orders: [], ...extra });
    const dasContas = contas.filter(a => !a.jaComprou && !conhecidos.has(normalizar(a.email))).map(a => {
      conhecidos.add(normalizar(a.email));
      return novo(`conta:${a.id}`, a.name, "Criou conta na loja", { email: a.email, telefone: a.telefone, aniversario: a.aniversario, lastOrderAt: a.createdAt });
    });
    const doCupom = subscribers.filter(s => !s.unsubscribedAt && !conhecidos.has(normalizar(s.email))).map(s => novo(`cupom:${s.email}`, "", "Pediu o cupom", { email: s.email, lastOrderAt: s.createdAt }));
    const semCompra = [...customers.filter(c => !c.paidOrders), ...dasContas, ...doCupom].sort((a, b) => (b.lastOrderAt || 0) - (a.lastOrderAt || 0));
    return [...customers.filter(c => c.paidOrders), ...semCompra].map(c => ({ ...c, nome: c.nome && c.nome !== "—" ? c.nome : c.email || "Sem nome" }));
  }

  const parouDe = c => c.orders.some(recente);
  const noGrupo = (c, grupo) => !grupo || (grupo === "compraram" ? c.paidOrders > 0 : grupo === "parou" ? parouDe(c) : !c.paidOrders);

  function clientesDaLista(){
    const { filtro, busca } = vista.clientes;
    const termo = normalizar(busca);
    const digitos = busca.replace(/\D/g, "");
    return clientes.filter(c => noGrupo(c, filtro) && (!termo || normalizar(`${c.nome} ${c.email || ""}`).includes(termo) || (digitos.length > 3 && String(c.telefone || "").replace(/\D/g, "").includes(digitos))));
  }

  function resumoDaCliente(c){
    if(c.paidOrders) return `${plural(c.paidOrders, "pedido", "pedidos")}, último em ${dia(c.lastOrderAt)}`;
    return c.orders.length ? `Começou e não pagou, ${dia(c.lastOrderAt)}` : `${c.origem}, ${dia(c.lastOrderAt)}`;
  }

  const listaDeClientes = () => lista("clientes", clientesDaLista(), c => linha("clientes", c.identity, "", c.nome, resumoDaCliente(c), c.paidOrders ? dinheiro(c.totalSpent) : ""), vista.clientes.busca ? "Nenhuma cliente com esse nome." : "Nenhuma cliente aqui ainda.");

  function telaDosClientes(){
    return `<div class="estreito"><h1>Clientes</h1>${achar("Buscar cliente", [["", "Todas"], ...Object.entries(GRUPOS)], "clientes")}
      <div data-lista>${listaDeClientes()}</div>
      <details class="listas" data-guarda="baixar"><summary class="leve">Baixar listas ${ic("bi-chevron-down")}</summary><div class="mais">${opcao("csvclientes", "Clientes desta lista em planilha")}${emails.length ? opcao("csvemails", `${plural(emails.length, "e-mail", "e-mails")} do cupom de boas-vindas`) : ""}</div></details></div>`;
  }

  function telaDaCliente(c){
    const nome = c.nome.includes("@") ? "" : `, ${primeiroNome(c.nome)}`;
    const zap = aj.whatsappUrl(c.telefone, parouDe(c)
      ? `Olá${nome}! Aqui é a Janaina, da Arte Canecas 💛 Vi que você começou uma compra no site. Posso ajudar a finalizar?`
      : c.paidOrders ? `Olá${nome}! Aqui é a Janaina, da Arte Canecas 💛 Tudo bem?`
      : `Olá${nome}! Aqui é a Janaina, da Arte Canecas 💛 Vi que você se cadastrou na loja. Posso ajudar a escolher um presente?`);
    const deles = c.orders.map(o => pedidos.find(p => p.reference === o.reference)).filter(Boolean);
    return `<div class="volta"><button type="button" class="leve" data-a="voltar">${ic("bi-arrow-left")}Voltar</button></div>
      <div class="estreito"><h1 tabindex="-1">${esc(c.nome)}</h1><p class="estado">${esc(resumoDaCliente(c))}${c.paidOrders ? `. Comprou ${dinheiro(c.totalSpent)} no total` : ""}</p>
      <ul class="escritos">${dado("WhatsApp", c.telefone)}${dado("E-mail", c.email)}${c.aniversario ? `<li><div><small>Aniversário</small><strong>${esc(c.aniversario)}</strong></div></li>` : ""}</ul>
      ${zap ? `<div class="fazer">${botaoDoZap(zap)}</div>` : ""}
      ${deles.length ? `<h2 class="mini-titulo">Pedidos</h2><ul class="lista">${deles.map(p => linha("pedidos", p.reference, imagem(p, 0), p.items[0] ? `${p.items[0].name}${p.items.length > 1 ? ` e mais ${p.items.length - 1}` : ""}` : "Pedido", `${nomeDaSituacao(p)}, ${dia(p.createdAt)}`, dinheiro(p.total))).join("")}</ul>` : ""}</div>`;
  }

  const abertoEm = nome => nome === "pedidos" ? pedidos.find(p => p.reference === vista.pedidos.aberto) : clientes.find(c => c.identity === vista.clientes.aberto);

  function desenhar(nome){
    const alvo = tela(nome);
    const item = abertoEm(nome);
    const guardados = [...alvo.querySelectorAll("details[open]")].map(d => d.dataset.guarda);
    alvo.innerHTML = nome === "pedidos" ? (item ? telaDoPedido(item) : telaDosPedidos()) : (item ? telaDaCliente(item) : telaDosClientes());
    for(const guarda of guardados) alvo.querySelector(`details[data-guarda="${guarda}"]`)?.setAttribute("open", "");
    if(visivel(nome)) document.body.classList.toggle("dentro", Boolean(item));
  }

  function abrir(nome, id, { historico = true } = {}){
    navegando = true;
    aj.trocarDeAba(nome);
    navegando = false;
    vista[nome].aberto = id;
    if(historico && abertoEm(nome)) history.pushState({ tela: nome, id }, "");
    tela(nome).querySelectorAll("details[open]").forEach(d => d.removeAttribute("open"));
    esconderAviso();
    desenhar(nome);
    scrollTo(0, 0);
    tela(nome).querySelector("h1[tabindex]")?.focus({ preventScroll: true });
  }

  function voltar(nome){
    if(history.state?.tela) history.back();
    else abrir(nome, null);
  }

  async function executar(trabalho, texto = ""){
    if(ocupado) return false;
    ocupado = true;
    try {
      await trabalho();
      if(texto) avisar(texto);
      return true;
    } catch(err) {
      janela({ titulo: err.titulo || "Não deu certo", texto: err.message });
      return false;
    } finally {
      ocupado = false;
    }
  }

  const mandar = (p, metodo, caminho, corpo, espera) => pedir(metodo, `/api/admin/orders/${encodeURIComponent(p.reference)}${caminho}`, corpo, espera);

  function baixarCsv(arquivo, cabecalho, linhas){
    const celula = valor => `"${String(valor ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(new Blob(["\ufeff" + [cabecalho, ...linhas].map(l => l.map(celula).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: arquivo });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  const ACOES = {
    voltar: nome => voltar(nome),
    vermais(nome){ vista[nome].ate += POR_VEZ; redesenharLista(nome); },
    parados(){ Object.assign(vista.pedidos, { filtro: "parou", busca: "", ate: POR_VEZ }); desenhar("pedidos"); },
    async copiar(nome, p, botao){
      const texto = botao.textContent;
      botao.textContent = await aj.copiarTexto(botao.dataset.texto) ? "Copiado" : "Não copiou";
      setTimeout(() => { botao.textContent = texto; }, 1600);
    },
    producao: (nome, p) => aj.abrirNaProducao(p.reference),
    png: (nome, p, botao) => executar(() => aj.baixarArtePng(p.reference, Number(botao.dataset.i), botao.dataset.lado), "Imagem baixada."),
    async avaliacao(nome, p){
      if(await janela({ titulo: "Pedir avaliação?", texto: `${primeiroNome(quemE(p))} recebe um e-mail com o link para contar o que achou.`, sim: "Mandar", nao: "Agora não", esperando: "Mandando", fazer: () => mandar(p, "POST", "/pedir-avaliacao") })) avisar("Convite enviado.");
    },
    async reenviar(nome, p){
      if(await janela({ titulo: "Mandar o rastreio de novo?", texto: `${primeiroNome(quemE(p))} recebe outro e-mail com o código ${p.trackingCode}.`, sim: "Mandar", nao: "Agora não", esperando: "Mandando", fazer: () => mandar(p, "POST", "/avisar-postagem") })){
        await aj.recarregar();
        avisar("Rastreio enviado.");
      }
    },
    async rastreio(nome, p){
      if(await janela({ titulo: "Qual é o rastreio certo?", texto: "A cliente recebe o código novo por e-mail.", sim: "Trocar e avisar", nao: "Agora não", esperando: "Trocando", campo: { rotulo: "Código de rastreio", valor: p.trackingCode }, fazer: codigo => mandar(p, "PATCH", "/tracking", { trackingCode: codigo }) })){
        await aj.recarregar();
        avisar("Rastreio trocado.");
      }
    },
    async naochegou(nome, p){
      if(!await executar(() => mandar(p, "POST", "/voltar-etapa", { de: "entregue", confirmado: true }))) return;
      await aj.recarregar();
      avisar(p.shipping?.retirada ? "Voltou para Embalar." : "Voltou para A caminho.");
    },
    async apagar(nome, p){
      if(!await janela({ titulo: `Apagar o pedido de ${primeiroNome(quemE(p))}?`, texto: "Ele não foi pago e sai do painel. Não dá para desfazer.", sim: "Apagar", nao: "Deixar como está" })) return;
      if(!await executar(() => mandar(p, "DELETE", ""))) return;
      voltar(nome);
      await aj.recarregar();
      avisar("Pedido apagado.");
    },
    csvclientes(){
      baixarCsv(`clientes${vista.clientes.filtro ? `-${vista.clientes.filtro}` : ""}.csv`, ["Nome", "E-mail", "Telefone", "Aniversário", "Origem", "Pedidos pagos", "Pedidos totais", "Total gasto", "Última data"],
        clientesDaLista().map(c => [c.nome, c.email, c.telefone, c.aniversario, c.origem || "Fez pedido", c.paidOrders, c.totalOrders, c.totalSpent.toFixed(2).replace(".", ","), new Date(c.lastOrderAt).toLocaleDateString("pt-BR")]));
    },
    csvemails(){ baixarCsv("lista-de-emails.csv", ["E-mail", "Cadastrou em"], emails.map(s => [s.email, new Date(s.createdAt).toLocaleDateString("pt-BR")])); },
  };

  function redesenharLista(nome){
    tela(nome).querySelector("[data-lista]").innerHTML = nome === "pedidos" ? listaDePedidos() : listaDeClientes();
  }

  function ligar(){
    ligado = true;
    for(const nome of Object.keys(TELAS)){
      tela(nome).addEventListener("click", e => {
        const alvo = e.target.closest("[data-abre],[data-a]");
        if(!alvo) return;
        if(alvo.dataset.abre) return abrir(alvo.dataset.abre, alvo.dataset.id);
        return ACOES[alvo.dataset.a]?.(nome, abertoEm(nome), alvo);
      });
      tela(nome).addEventListener("input", e => {
        const campo = "busca" in e.target.dataset ? "busca" : "filtro" in e.target.dataset ? "filtro" : null;
        if(!campo) return;
        Object.assign(vista[nome], { [campo]: e.target.value, ate: POR_VEZ });
        redesenharLista(nome);
      });
    }
    window.addEventListener("popstate", e => {
      const { tela: nome, id } = e.state || {};
      if(nome && !TELAS[nome]) return;
      if(TELAS[nome]) abrir(nome, id, { historico: false });
      else if(telaVisivel()) abrir(telaVisivel(), null, { historico: false });
    });
  }

  window.ArteAdminPedidos = {
    nomeDaSituacao,
    clientes: () => clientes,
    abrir,
    render(lista, ajudantes){
      aj = ajudantes;
      pedidos = [...lista].sort((a, b) => b.createdAt - a.createdAt);
      if(!ligado) ligar();
      desenhar("pedidos");
      desenhar("clientes");
    },
    renderClientes(dados){
      clientes = juntarClientes(dados);
      emails = dados.subscribers;
      desenhar("clientes");
    },
    aoTrocarDeAba(){
      if(!aj || navegando) return;
      if(TELAS[history.state?.tela]) history.replaceState(null, "");
      for(const nome of Object.keys(TELAS)){
        vista[nome].aberto = null;
        desenhar(nome);
      }
    },
  };
})();
