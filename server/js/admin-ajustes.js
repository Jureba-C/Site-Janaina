(function(){
  "use strict";

  const { janela, avisar, escapar: esc, pedir, ic, campos } = window.ArteJanela;
  const { texto, area, escolha, liga, marca, dois } = campos;
  const MAXIMO_DE_PRODUTOS = 3;
  const EVENTOS_POR_VEZ = 20;
  const ENVIO_MS = 60000;
  const HORA_MS = 60 * 60 * 1000;
  const ORIGENS = [["whatsapp", "WhatsApp"], ["instagram", "Instagram"]];
  const SITUACAO = { rascunho: "Rascunho", enviando: "Enviando", concluida: "Enviada", cancelada: "Cancelada" };
  const GRUPOS_DE_EVENTOS = [["tudo", "Tudo"], ["critico", "Só os graves"], ["acessos", "Acessos"], ["pagamentos", "Pagamentos"]];
  const ROTAS = { depoimentos: "/api/admin/depoimentos", novidades: "/api/admin/campanhas", avisos: "/api/admin/aviso-de-venda", seguranca: "/api/admin/eventos?dias=30" };

  let aj = null;
  let mensagens = [];
  let grupo = "tudo";
  let ate = EVENTOS_POR_VEZ;
  const dados = {};
  const falhou = {};

  const pessoas = n => n === 1 ? "1 pessoa" : `${n} pessoas`;
  const quando = ms => new Date(ms).toLocaleString("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const alvo = () => document.getElementById("lojaTela");
  const ler = nome => alvo().querySelector(`[data-j=${nome}]`);
  const valor = nome => ler(nome).value.trim();
  const itemAberto = () => {
    const [parte, id] = String(tela.vista.aberto || "").split("/");
    const lista = { depoimentos: dados.depoimentos?.depoimentos, novidades: dados.novidades?.campanhas }[parte];
    return id && lista?.find(x => String(x.id) === id);
  };
  const linha = (abre, titulo, sub, direita = "", classe = "") => `<li><button type="button" class="linha${classe}" data-abre="${abre}"><span><strong>${esc(titulo)}</strong><small>${esc(sub)}</small></span>${direita}${ic("bi-chevron-right")}</button></li>`;
  const linhaComBotao = (titulo, sub, acao, botao) => `<li class="linha"><span><strong>${titulo}</strong><small>${sub}</small></span><button type="button" class="leve" data-a="${acao}">${botao}</button></li>`;
  const cabecaComNovo = (titulo, abre, botao) => `<div class="cab"><h1 tabindex="-1">${titulo}</h1>${botao ? `<button type="button" class="pri" data-abre="${abre}">${ic("bi-plus-lg")}${botao}</button>` : ""}</div>`;
  const bilhete = (titulo, corpo) => `<div class="bilhete"><b>${titulo}</b><p>${corpo}</p></div>`;
  const tarefasParadas = em => !em || Date.now() - new Date(em).getTime() > HORA_MS;

  function listaDeDepoimentos({ depoimentos, max }){
    const cheio = depoimentos.length >= max;
    return `${cabecaComNovo("Depoimentos", "depoimentos/novo", cheio ? "" : "Novo")}<div class="estreito">
      <p class="estado">Elogios que chegaram pelo WhatsApp ou Instagram. Na loja eles aparecem sem estrelas, porque não vieram de um pedido. Conforme chegam avaliações de quem comprou, elas tomam o lugar deles.${cheio ? ` Cabem ${max}. Apague um para colocar outro.` : ""}</p>
      <ul class="lista">${depoimentos.map(d => linha(`depoimentos/${d.id}`, d.texto, `${[d.nome, d.cidade].filter(Boolean).join(", ")}, pelo ${d.origem === "instagram" ? "Instagram" : "WhatsApp"}${d.status === "oculto" ? ". Escondido" : ""}`, d.fotoUrl ? `<img class="retrato" src="${esc(d.fotoUrl)}" alt="" loading="lazy">` : "", " curto")).join("") || `<li class="nada">Nenhum depoimento ainda.</li>`}</ul></div>`;
  }

  function fichaDoDepoimento(d, { depoimentos }){
    const lugar = depoimentos.indexOf(d);
    return `<div class="estreito"><h1 tabindex="-1">${d ? `Depoimento de ${esc(d.nome)}` : "Novo depoimento"}</h1>
      ${area("O que a cliente escreveu", 'data-j="texto" maxlength="600"', d?.texto || "", "Cole do jeito que ela mandou, sem melhorar o texto. Elogio inventado é crime pelo Código de Defesa do Consumidor.")}
      ${dois(texto("Primeiro nome", 'data-j="nome" maxlength="40" placeholder="Maria"', d?.nome || ""), texto("Cidade (opcional)", 'data-j="cidade" maxlength="60" placeholder="Brasília"', d?.cidade || ""))}
      ${escolha("Veio por", 'data-j="origem"', ORIGENS, d?.origem || "whatsapp")}
      ${d && depoimentos.length > 1 ? escolha("Lugar na loja", 'data-j="lugar"', depoimentos.map((_, i) => [String(i), `${i + 1}º`]), String(lugar)) : ""}
      ${d ? `<div class="ligas">${liga("Aparece na loja", 'data-j="aparece"', d.status !== "oculto")}</div>${tela.maisOpcoes(`<button type="button" data-a="apagardepoimento">Apagar depoimento</button>`)}`
        : `<button type="button" class="enviar baixo" data-a="fotododepoimento">${ic("bi-camera")}<span>Foto que ela mandou</span><small>Opcional. Só se ela autorizou a foto.</small></button><input type="file" data-j="foto" accept="image/jpeg,image/png,image/webp" hidden>
           ${marca("A mensagem é real e a cliente deixou publicar na loja.", 'data-j="autorizou"', false)}`}
      ${tela.botaoSalvar("salvardepoimento", d ? "Salvar" : "Colocar na loja")}</div>`;
  }

  const naFila = c => c.status === "concluida" && (c.contagem?.enviados || 0) + (c.contagem?.falharam || 0) < (c.contagem?.total || 0);
  const situacao = c => naFila(c) ? "Saindo aos poucos" : SITUACAO[c.status] || c.status;
  const andamento = c => c.status === "rascunho" ? "Ainda não foi enviada" : `${c.contagem?.enviados || 0} de ${c.contagem?.total || 0} e-mails enviados${c.contagem?.falharam ? `, ${c.contagem.falharam} com erro` : ""}`;

  function listaDeNovidades({ campanhas, inscritas }){
    return `${cabecaComNovo("Novidades por e-mail", "novidades/novo", "Escrever")}<div class="estreito">
      <p class="estado">${inscritas ? `${pessoas(inscritas)} na lista.` : "Ninguém na lista ainda."} São as pessoas que deixaram o e-mail na loja. Quem pede para sair não recebe mais.</p>
      <ul class="lista">${campanhas.map(c => linha(`novidades/${c.id}`, c.assunto, `${situacao(c)}. ${andamento(c)}`)).join("") || `<li class="nada">Nenhuma novidade escrita ainda.</li>`}</ul></div>`;
  }

  function fichaDaNovidade(c, { inscritas, ultimaRodadaDoCron }){
    const provas = `<div class="junto esq"><button type="button" class="leve" data-a="vernovidade">Ver como fica</button><button type="button" class="leve" data-a="testarnovidade">Mandar um teste para mim</button>${c?.status === "rascunho" ? `<button type="button" class="leve" data-a="guardarnovidade">Guardar</button>` : ""}</div>`;
    const apagar = tela.maisOpcoes(`<button type="button" data-a="apagarnovidade">Apagar novidade</button>`);
    if(c && c.status !== "rascunho"){
      const enviando = c.status === "enviando";
      return `<div class="estreito"><h1 tabindex="-1">${esc(c.assunto)}</h1><p class="estado">${esc(situacao(c))}. ${andamento(c)}.</p>
        ${enviando && tarefasParadas(ultimaRodadaDoCron) ? bilhete("O envio automático está parado", "Toque no botão para mandar um grupo de cada vez e avise o Caio.") : ""}
        <p class="mensagem">${esc(c.corpo)}</p>${provas}
        ${enviando ? tela.maisOpcoes(`<button type="button" data-a="cancelarnovidade">Parar o envio</button>`) + tela.botaoSalvar("rodarnovidade", "Mandar mais alguns agora") : c.status === "cancelada" ? apagar : ""}</div>`;
    }
    const produtos = window.ArteAdminProdutos.lista().filter(p => !p.hidden).map(p => [String(p.id), p.name]);
    return `<div class="estreito"><h1 tabindex="-1">${c ? "Novidade" : "Nova novidade"}</h1>
      ${texto("Assunto do e-mail", 'data-j="assunto" maxlength="120" placeholder="Chegaram as canecas de Natal"', c?.assunto || "")}
      ${texto("Frase de abertura (opcional)", 'data-j="chamada" maxlength="120" placeholder="Feitas uma a uma, com o nome de quem você ama"', c?.chamada || "", "Aparece ao lado do assunto antes de a pessoa abrir.")}
      ${area("Mensagem", 'data-j="corpo" maxlength="2000"', c?.corpo || "", "Escreva como você fala no WhatsApp. Pule uma linha para separar os parágrafos.")}
      <h2 class="mini-titulo">Produtos no e-mail</h2><p class="ajuda">Se quiser, mostre até ${MAXIMO_DE_PRODUTOS}.</p>
      ${Array.from({ length: MAXIMO_DE_PRODUTOS }, (_, i) => escolha(`Produto ${i + 1}`, "data-produto", [["", "Nenhum"], ...produtos], String(c?.produtos[i] || ""))).join("")}
      ${c ? `${provas}${apagar}${inscritas ? tela.botaoSalvar("enviarnovidade", `Enviar para ${pessoas(inscritas)}`) : `<p class="nada">Dá para enviar quando alguém deixar o e-mail na loja.</p>`}` : tela.botaoSalvar("guardarnovidade", "Guardar rascunho")}</div>`;
  }

  function telaDasMensagens(){
    return `<div class="estreito"><h1 tabindex="-1">Mensagens</h1><p class="estado">Chegam pelo formulário de contato da loja. Depois de responder, apague para ela sair da lista.</p>
      <ul>${mensagens.map(m => {
        const zap = aj.whatsappUrl(m.telefone, `Olá, ${String(m.nome).trim().split(" ")[0]}! Aqui é a Janaina, da Arte Canecas 💛 Recebi a sua mensagem pelo site e já te respondo por aqui.`);
        return `<li class="fala" data-mensagem="${m.id}"><div><h2 class="de-quem">${esc(m.nome)}</h2><blockquote>${esc(m.mensagem)}</blockquote><small>${[m.ocasiao, m.telefone, quando(m.createdAt)].filter(Boolean).map(esc).join(", ")}</small>
          <div class="junto esq">${zap ? `<a class="pri curto zap" href="${esc(zap)}" target="_blank" rel="noopener noreferrer">${ic("bi-whatsapp")}Responder</a>` : ""}<button type="button" class="leve" data-a="apagarmensagem">Apagar</button></div></div></li>`;
      }).join("") || `<li class="nada">Nenhuma mensagem por enquanto.</li>`}</ul></div>`;
  }

  function telaDosAvisos(d){
    const pronto = d.para && d.smtpConfigurado;
    return `<div class="estreito"><h1 tabindex="-1">Avisos e Instagram</h1>
      ${pronto ? "" : bilhete("Você ainda não recebe aviso de venda", `${d.para ? "Falta ligar o envio de e-mails" : "Falta cadastrar o seu e-mail"} na hospedagem. Peça ao Caio.`)}
      ${d.presos ? bilhete(d.presos === 1 ? "1 aviso de venda não saiu" : `${d.presos} avisos de venda não saíram`, `Confira a aba Pedidos e avise o Caio.${d.ultimoErro ? ` Detalhe para ele: ${esc(d.ultimoErro)}` : ""}`) : ""}
      ${tarefasParadas(d.tarefasEm) ? bilhete("As tarefas automáticas estão paradas", `${d.tarefasEm ? `A última vez foi em ${quando(d.tarefasEm)}.` : "Elas ainda não rodaram nenhuma vez."} São elas que confirmam a entrega e pedem a avaliação. Avise o Caio para conferir o agendamento.`) : ""}
      <ul class="lista">${pronto ? linhaComBotao("Aviso de venda", `Cada venda é avisada em ${esc(d.para)}.${d.ultimoEnviadoEm ? ` O último saiu em ${quando(d.ultimoEnviadoEm)}.` : ""}`, "testaraviso", "Testar") : ""}
      ${linhaComBotao("Instagram", "Se as fotos sumiram da página inicial, reconecte.", "instagram", "Reconectar")}</ul></div>`;
  }

  const telaDaCopia = () => `<div class="estreito"><h1 tabindex="-1">Cópia de segurança</h1><p class="estado">Guarde num pendrive ou na nuvem. São dados das clientes: não mande para ninguém.</p>
    <ul class="lista">${linhaComBotao("Planilha com tudo", "Clientes, pedidos, pagamentos e mensagens. Abre no Excel.", "planilhacompleta", "Baixar")}${linhaComBotao("Cópia protegida", "A loja inteira. Só abre com a chave do Caio.", "copiaprotegida", "Baixar")}</ul></div>`;

  function telaDaSeguranca({ eventos }){
    const { visiveis, linha: linhaDoEvento, resumo } = window.ArteAdminSeguranca;
    const lista = visiveis(eventos, grupo);
    const sobra = lista.length - ate;
    return `<div class="estreito"><h1 tabindex="-1">Segurança</h1>${resumo(eventos)}
      <div class="cab-da-lista"><h2 class="mini-titulo">Últimos 30 dias</h2><select data-grupo-de-eventos aria-label="Mostrar">${GRUPOS_DE_EVENTOS.map(([v, t]) => `<option value="${v}"${v === grupo ? " selected" : ""}>${t}</option>`).join("")}</select></div>
      <ul class="lista">${lista.slice(0, ate).map(linhaDoEvento).join("") || `<li class="nada">Nada por aqui.</li>`}</ul>${sobra > 0 ? `<button type="button" class="leve" data-a="maiseventos">Ver mais ${Math.min(EVENTOS_POR_VEZ, sobra)}</button>` : ""}
      <h2 class="mini-titulo">Achou algo estranho?</h2><p class="ajuda">Desconecte todos os aparelhos. Só este continua no painel, e as clientes entram de novo com a senha.</p>
      <div class="junto esq"><button type="button" class="leve" data-a="desconectar">Desconectar todo mundo</button></div></div>`;
  }

  const PARTES = {
    depoimentos: ["Depoimentos", listaDeDepoimentos, fichaDoDepoimento],
    novidades: ["Novidades por e-mail", listaDeNovidades, fichaDaNovidade],
    mensagens: ["Mensagens", telaDasMensagens],
    avisos: ["Avisos e Instagram", telaDosAvisos],
    copia: ["Cópia de segurança", telaDaCopia],
    seguranca: ["Segurança", telaDaSeguranca],
  };

  const SALAS = [
    ["O que a cliente vê", "O que você muda aqui chega até as clientes.", "bi-shop", "rosa", [
      ["regras", "prazo", "Prazo, frete e descontos"],
      ["categorias", "categorias", "Categorias"],
      ["depoimentos", "depoimentos", "Depoimentos"],
      ["novidades", "novidades", `Novidades por <span class="junto-assim">e-mail</span>`],
    ]],
    ["Só você vê", "Fica no painel. A cliente não tem acesso.", "bi-lock", "creme", [
      ["mensagens", "mensagens", "Mensagens"],
      ["avisos", "avisos", "Avisos e Instagram"],
      ["copia", "copia", "Cópia de segurança"],
      ["seguranca", "seguranca", "Segurança"],
    ]],
  ];

  const SITUACOES = {
    regras(){
      const dias = window.ArteAdminProdutos.prazo();
      return dias ? [dias === 1 ? "1 dia útil" : `${dias} dias úteis`] : ["Falta o prazo", true];
    },
    categorias: () => [`${window.ArteAdminProdutos.categorias().length} na loja`],
    depoimentos({ depoimentos }){
      const n = depoimentos.filter(d => d.status !== "oculto").length;
      return [n ? `${n} ${n === 1 ? "aparece" : "aparecem"} na loja` : "Nenhum na loja"];
    },
    novidades: ({ inscritas }) => [inscritas ? `${pessoas(inscritas)} na lista` : "Ninguém na lista"],
    mensagens: () => mensagens.length ? [`${mensagens.length} para responder`, true] : ["Nenhuma"],
    avisos: d => d.para && d.smtpConfigurado && !d.presos && !tarefasParadas(d.tarefasEm) ? ["Tudo funcionando"] : ["Precisa de atenção", true],
    copia: () => ["Guardar num arquivo"],
    seguranca({ eventos }){
      const n = window.ArteAdminSeguranca.graves(eventos);
      return n ? [n === 1 ? "1 alerta grave" : `${n} alertas graves`, true] : ["Nenhum alerta grave"];
    },
  };

  function situacaoDaSala(parte){
    if(ROTAS[parte] && !dados[parte]) return `<small>${falhou[parte] ? "Sem conexão" : "Carregando"}</small>`;
    const [dizer, atencao] = SITUACOES[parte](dados[parte]);
    return `<small${atencao ? ' class="tem"' : ""}>${dizer}</small>`;
  }

  function telaDaParte(aberto){
    const [parte, id] = aberto.split("/");
    const [titulo, lista, ficha] = PARTES[parte];
    const topo = tela.volta(id ? titulo : "Ajustes da loja");
    if(ROTAS[parte] && !dados[parte]) return `${topo}<div class="estreito"><h1 tabindex="-1">${titulo}</h1>${falhou[parte] ? `<p class="nada">Não deu para carregar. Confira a conexão.</p><button type="button" class="leve" data-a="denovo">Tentar de novo</button>` : `<p class="nada" role="status">Carregando</p>`}</div>`;
    const item = itemAberto();
    return topo + (id && (item || id === "novo") ? ficha(item, dados[parte]) : lista(dados[parte]));
  }

  const telaDosAjustes = () => `<div class="ajustes"><h1>Ajustes da loja</h1>${SALAS.map(([quemVe, explica, icone, parede, salas]) => `<section class="ala ${parede}"><h2>${ic(icone)}${quemVe}</h2><p>${explica}</p><ul class="salas">${salas.map(([abre, objeto, titulo]) => `<li><button type="button" class="sala" data-abre="${abre}"><span class="cena ${parede}"><img src="img/painel/${objeto}.webp" alt="" width="560" height="485"></span><strong>${titulo}</strong><span data-situacao="${abre}">${situacaoDaSala(abre)}</span></button></li>`).join("")}</ul></section>`).join("")}</div>`;

  async function carregar(parte){
    try {
      dados[parte] = await pedir("GET", ROTAS[parte]);
      falhou[parte] = false;
    } catch {
      falhou[parte] = true;
    }
  }

  async function aoAbrir(aberto){
    if(aberto === null){
      await Promise.all(Object.keys(ROTAS).map(async parte => {
        await carregar(parte);
        const lugar = alvo().querySelector(`[data-situacao=${parte}]`);
        if(lugar) lugar.innerHTML = situacaoDaSala(parte);
      }));
      return;
    }
    const [parte, id] = String(aberto || "").split("/");
    if(!ROTAS[parte] || (id && dados[parte])) return;
    if(parte === "seguranca") ate = EVENTOS_POR_VEZ;
    await carregar(parte);
    if(tela.vista.aberto === aberto && !tela.sujo()) tela.desenhar("loja");
  }

  async function salvarDepoimento(nome, botao){
    const d = itemAberto();
    const deu = await tela.salvando(botao, async () => {
      const corpo = { texto: valor("texto"), nome: valor("nome"), cidade: valor("cidade"), origem: valor("origem") };
      if(!corpo.texto) tela.falta("Cole a mensagem da cliente.");
      if(!corpo.nome) tela.falta("Escreva o primeiro nome da cliente.");
      if(d){
        await pedir("PATCH", `${ROTAS.depoimentos}/${d.id}`, { ...corpo, status: ler("aparece").checked ? "publicado" : "oculto" });
        const ids = dados.depoimentos.depoimentos.map(x => x.id);
        const de = ids.indexOf(d.id);
        const para = Number(ler("lugar")?.value ?? de);
        if(para !== de){
          ids.splice(para, 0, ...ids.splice(de, 1));
          await pedir("PUT", `${ROTAS.depoimentos}/ordem`, { ids });
        }
      } else {
        if(!ler("autorizou").checked) tela.falta("Marque que a cliente deixou publicar a mensagem.");
        const envio = new FormData();
        for(const [chave, conteudo] of Object.entries(corpo)) envio.append(chave, conteudo);
        envio.append("consentimento", "true");
        if(ler("foto").files[0]) envio.append("foto", ler("foto").files[0]);
        await pedir("POST", ROTAS.depoimentos, envio, ENVIO_MS);
      }
      await carregar("depoimentos");
    });
    if(!deu) return;
    tela.limpar();
    tela.voltar("loja", d ? "Depoimento salvo." : "Está na loja.");
  }

  async function guardar(){
    const c = itemAberto();
    if(c && (c.status !== "rascunho" || !tela.sujo())) return c;
    const corpo = { assunto: valor("assunto"), chamada: valor("chamada"), corpo: valor("corpo"), produtos: [...new Set([...alvo().querySelectorAll("[data-produto]")].map(s => Number(s.value)).filter(Boolean))] };
    if(!corpo.assunto) tela.falta("Escreva o assunto do e-mail.");
    if(!corpo.corpo) tela.falta("Escreva a mensagem.");
    const { campanha } = await pedir(c ? "PATCH" : "POST", c ? `${ROTAS.novidades}/${c.id}` : ROTAS.novidades, corpo);
    if(c) Object.assign(c, campanha);
    else dados.novidades.campanhas.unshift(campanha);
    mostrarNovidade(campanha);
    return campanha;
  }

  function mostrarNovidade(campanha){
    tela.limpar();
    tela.vista.aberto = `novidades/${campanha.id}`;
    history.replaceState({ tela: "loja", id: tela.vista.aberto }, "");
    tela.desenhar("loja");
  }

  async function acaoDaNovidade(caminho){
    const c = itemAberto();
    const resposta = await pedir("POST", `${ROTAS.novidades}/${c.id}/${caminho}`);
    if(resposta.campanha) mostrarNovidade(Object.assign(c, resposta.campanha));
    return resposta;
  }

  const baixar = (nome, endereco, arquivo) => (_, botao) => tela.salvando(botao, () => window.ArteAdminProducao.baixarArquivo(endereco, arquivo), "Preparando").then(deu => deu && avisar(`${nome} baixada.`));

  const acoes = {
    denovo: () => aoAbrir(tela.vista.aberto),
    salvardepoimento: salvarDepoimento,
    fotododepoimento: () => ler("foto").click(),
    apagardepoimento(){
      const d = itemAberto();
      tela.apagar(`Apagar o depoimento de ${d.nome}?`, "Ele sai da loja e não volta. Para só esconder, desligue \"Aparece na loja\".", `${ROTAS.depoimentos}/${d.id}`, () => {
        dados.depoimentos.depoimentos = dados.depoimentos.depoimentos.filter(x => x !== d);
        tela.limpar();
        tela.voltar("loja", "Depoimento apagado.");
      });
    },
    async guardarnovidade(nome, botao){ if(await tela.salvando(botao, guardar)) avisar("Rascunho guardado. Mande um teste para você antes de enviar."); },
    async vernovidade(){
      let previa = null;
      if(!await tela.executar(async () => { previa = await pedir("GET", `${ROTAS.novidades}/${(await guardar()).id}/previa`); })) return;
      janela({ titulo: previa.assunto, html: `<div class="previa" tabindex="0">${esc(previa.texto)}</div>`, sim: "Fechar" });
    },
    async testarnovidade(nome, botao){
      let destino = "";
      if(await tela.salvando(botao, async () => { await guardar(); ({ destino } = await acaoDaNovidade("teste")); }, "Enviando")) avisar(`Teste enviado para ${destino}.`);
    },
    async enviarnovidade(){
      if(!await tela.executar(guardar)) return;
      const { inscritas } = dados.novidades;
      if(!await janela({ titulo: `Enviar para ${pessoas(inscritas)}?`, texto: "Depois que os e-mails saem, não dá para voltar atrás.", sim: "Enviar", nao: "Ainda não" })) return;
      if(await tela.executar(() => acaoDaNovidade("enviar"))) avisar("Enviando. Os e-mails saem aos poucos.");
    },
    async rodarnovidade(nome, botao){
      let novos = 0;
      if(await tela.salvando(botao, async () => { ({ novos } = await acaoDaNovidade("rodar")); }, "Enviando")) avisar(novos ? `Mais ${novos} ${novos === 1 ? "e-mail entrou" : "e-mails entraram"} na fila.` : "Todos já estão na fila.");
    },
    async cancelarnovidade(){
      if(!await janela({ titulo: "Parar o envio?", texto: "Quem ainda não recebeu fica sem receber. Quem já recebeu não muda.", sim: "Parar", nao: "Continuar enviando" })) return;
      if(await tela.executar(() => acaoDaNovidade("cancelar"))) avisar("Envio parado.");
    },
    apagarnovidade(){
      const c = itemAberto();
      tela.apagar("Apagar esta novidade?", "O texto some e não volta.", `${ROTAS.novidades}/${c.id}`, () => {
        dados.novidades.campanhas = dados.novidades.campanhas.filter(x => x !== c);
        tela.limpar();
        tela.voltar("loja", "Novidade apagada.");
      });
    },
    apagarmensagem(nome, botao){
      const id = Number(botao.closest("[data-mensagem]").dataset.mensagem);
      tela.apagar("Apagar esta mensagem?", "Ela some e não volta.", `/api/admin/contact-messages/${id}`, () => {
        mensagens = mensagens.filter(m => m.id !== id);
        tela.desenhar("loja");
        avisar("Mensagem apagada.");
      });
    },
    async testaraviso(nome, botao){
      let para = "";
      if(await tela.salvando(botao, async () => { ({ para } = await pedir("POST", `${ROTAS.avisos}/testar`)); }, "Enviando")) avisar(`Enviado para ${para}. Confira também o spam.`);
    },
    async instagram(nome, botao){
      let usuario = "";
      if(await tela.salvando(botao, async () => {
        const resposta = await pedir("POST", "/api/admin/instagram/reconnect");
        if(!resposta.ok) throw Object.assign(new Error(`Avise o Caio. Detalhe para ele: ${resposta.error || "sem resposta do Instagram"}`), { titulo: "O Instagram não conectou" });
        usuario = resposta.username;
      }, "Conectando")) avisar(`Conectado como @${usuario}.`);
    },
    planilhacompleta: baixar("Planilha", "/api/admin/export.xlsx", "loja.xlsx"),
    copiaprotegida: baixar("Cópia", "/api/admin/backup", "arte-canecas.db.enc"),
    maiseventos(){ ate += EVENTOS_POR_VEZ; tela.desenhar("loja"); },
    async desconectar(){
      if(!await janela({ titulo: "Desconectar todo mundo?", texto: "Todas as clientes e os outros aparelhos do painel saem da conta. Só este continua conectado.", sim: "Desconectar", nao: "Deixar como está" })) return;
      let derrubadas = 0;
      if(!await tela.executar(async () => { ({ derrubadas } = await pedir("POST", "/api/admin/derrubar-sessoes")); await carregar("seguranca"); })) return;
      tela.desenhar("loja");
      avisar(derrubadas === 1 ? "1 aparelho desconectado." : `${derrubadas} aparelhos desconectados.`);
    },
  };

  const tela = window.ArteAdminProdutos.usar("loja", "lojaTela", {
    achar: aberto => PARTES[String(aberto || "").split("/")[0]] && aberto,
    ficha: telaDaParte, lista: telaDosAjustes, acoes, aoAbrir,
    emProdutos: ["regras", "categorias"],
  });

  alvo().addEventListener("change", e => {
    if(e.target.matches("[data-grupo-de-eventos]")){
      grupo = e.target.value;
      ate = EVENTOS_POR_VEZ;
      tela.desenhar("loja");
      alvo().querySelector("[data-grupo-de-eventos]").focus();
    }
    if(e.target.matches("[data-j=foto]") && e.target.files[0]) alvo().querySelector(".enviar small").textContent = e.target.files[0].name;
  });

  window.ArteAdminAjustes = { mensagens: () => mensagens.length, receber(lista, ajudantes){ mensagens = lista; aj = ajudantes; } };
})();
