(function(){
  "use strict";

  const { janela, avisar, esconderAviso, escapar: esc, pedir, ic, campos } = window.ArteJanela;
  const { texto, numero, area, escolha, liga, marca, dois, secao } = campos;
  const TELAS = { produtos: "produtosTela", estampas: "estampasTela", cupons: "cuponsTela" };
  const PRIMEIRO_CRIADO_AQUI = 1000;
  const MAXIMO_DE_FOTOS = 8;
  const FOTO_LARGURA = 800;
  const FOTO_ALTURA = 1200;
  const FOTO_QUALIDADE = 0.9;
  const ENVIO_MS = 60000;
  const DIFERENCA_DE_FORMATO = 0.15;
  const PROVISORIA = "/img/provisorias/";
  const PECAS = { caneca: "Caneca", xicara: "Xícara", garrafa: "Garrafa", copo: "Copo", botton: "Botton", azulejo: "Azulejo", plano: "Placa", caixa: "Caixa" };
  const CATEGORIA_PELO_NOME = [
    ["Garrafas e térmicos", /\bgarrafas?\b|\btermic[oa]s?\b|\bsqueeze\b/],
    ["Xícaras e kits", /\bxicaras?\b|\bpires\b/],
    ["Vidros e copos", /\bcopos?\b|\bvidro\b|\bchopp\b|\bwhisky\b|\bmason\b|\btacas?\b/],
    ["Ipês Brasília", /\bipes?\b/],
    ["Acessórios e embalagens", /\bcaixas?\b|\btampas?\b|\bbuque\b|\bcoador\b|\bdifusor\b|\bcesta\b|\btessel\b/],
    ["Lembranças", /\bazulejos?\b|\bchaveiros?\b|\bquebra-cabeca\b|\bmousepad\b|\bbottons?\b|\bimas?\b|\bpolaroid\b|\bagenda\b|\bcaderno\b/],
    ["Canecas", /\bcanecas?\b/],
  ];

  let aj = null;
  let produtos = [];
  let categorias = [];
  let selos = [];
  let regras = {};
  let estampas = [];
  let cupons = [];
  let tamanhos = {};
  let moldes = [];
  let ligado = false;
  let ocupado = false;
  let navegando = false;
  let recado = "";
  let deFora = false;
  let fotos = [];
  let fotoAberta = 0;
  let original = null;
  let configOriginal = "";
  let arquivoDaEstampa = null;
  const vista = { produtos: { aberto: null, filtro: "", busca: "", rolagem: 0 }, estampas: { aberto: null, filtro: "", busca: "", rolagem: 0 }, cupons: { aberto: null, rolagem: 0 } };

  const tela = nome => document.getElementById(TELAS[nome]);
  const visivel = nome => !tela(nome).closest(".admin-tab-panel").classList.contains("d-none");
  const normalizar = t => String(t || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const produtoDe = id => produtos.find(p => p.id === Number(id));
  const estampaDe = id => estampas.find(e => e.id === id);
  const cupomDe = codigo => cupons.find(c => c.code === codigo);
  const campo = nome => tela("produtos").querySelector(`[data-p=${nome}]`);
  const opcoesDeCategoria = () => categorias.map(c => [c.slug, c.label]);
  const nomeDaCategoria = slug => categorias.find(c => c.slug === slug)?.label;
  const preco = p => esc(aj.formatMoney(p.price)).replaceAll(" ", "\u00a0");
  const fotoReal = p => p.photos.find(f => !f.startsWith(PROVISORIA));
  const enderecoDaCena = (p, cena) => {
    const marcaDaVersao = [...JSON.stringify(p.config)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 0);
    return `/api/admin/products/${p.id}/cena.html?cena=${cena}&v=${marcaDaVersao}`;
  };
  const imagem = (p, cena = "cartao") => fotoReal(p) ? `<img class="foto" src="${esc(fotoReal(p))}" alt="" loading="lazy">` : `<peca-do-pedido data-endereco="${esc(enderecoDaCena(p, cena))}" aria-hidden="true"></peca-do-pedido>`;
  const volta = t => `<div class="volta"><button type="button" class="leve" data-a="voltar">${ic("bi-arrow-left")}${deFora ? "Ajustes da loja" : t}</button></div>`;
  const cabeca = (t, novo) => `<div class="cab"><h1>${t}</h1><button type="button" class="pri" data-abre="novo">${ic("bi-plus-lg")}${novo}</button></div>`;
  const achar = (nome, dica, opcoes) => `<div class="achar"><label>${ic("bi-search")}<input type="search" data-busca placeholder="${dica}" aria-label="${dica}" value="${esc(vista[nome].busca)}" autocomplete="off"></label>
    <select data-filtro aria-label="Mostrar">${opcoes.map(([v, t]) => `<option value="${esc(v)}"${v === vista[nome].filtro ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></div>`;
  const maisOpcoes = corpo => `<details data-guarda="mais"><summary class="leve">Mais opções ${ic("bi-chevron-down")}</summary><div class="mais">${corpo}</div></details>`;
  const botaoSalvar = (acao, t) => `<div class="fazer"><button type="button" class="pri" data-a="${acao}">${t}</button></div>`;

  function situacao(p){
    if(p.hidden) return ["bi-eye-slash", "Escondido"];
    return p.soldOut ? ["bi-x-circle", "Esgotado"] : null;
  }

  function gradeDeProdutos(){
    const { filtro, busca } = vista.produtos;
    const itens = produtos.filter(p => normalizar(p.name).includes(normalizar(busca)) && (!filtro || (filtro === ":fora" ? situacao(p) : p.category === filtro || p.config.categorias.includes(filtro))));
    return itens.map(p => {
      const s = situacao(p);
      return `<button type="button" class="cartao${s ? " fora" : ""}" data-abre="${p.id}"><span class="parede">${imagem(p)}</span><strong>${esc(p.name)}</strong><small>${s ? `${ic(s[0])} ${s[1]}` : preco(p)}</small></button>`;
    }).join("") || `<p class="nada">Nenhum produto aqui.</p>`;
  }

  function telaDosProdutos(){
    const usadas = categorias.filter(c => produtos.some(p => p.category === c.slug || p.config.categorias.includes(c.slug)));
    return `${cabeca("Produtos", "Novo produto")}
      ${achar("produtos", "Buscar produto", [["", "Todos"], ...usadas.map(c => [c.slug, c.label]), [":fora", "Fora de venda"]])}
      <div class="grade" data-lista>${gradeDeProdutos()}</div>
      <div class="pe"><button type="button" class="leve" data-abre="ordem">Mudar a ordem na loja</button><button type="button" class="leve" data-abre="categorias">Categorias</button><button type="button" class="leve" data-abre="regras">Prazo, frete e descontos</button></div>`;
  }

  function telaDaOrdem(nome){
    const itens = nome === "produtos" ? produtos.map(p => [p.id, p.name, `<span class="parede mini">${imagem(p)}</span>`]) : estampas.map(e => [e.id, e.nome, `<img class="pano mini" src="${esc(e.miniatura)}" alt="" loading="lazy">`]);
    return `${volta(nome === "produtos" ? "Produtos" : "Estampas")}<div class="estreito ordem"><h1 tabindex="-1">Ordem na loja</h1><p class="estado">O primeiro da lista aparece primeiro para a cliente. Toque no número para levar direto a um lugar.</p>
      <ul class="lista">${itens.map(([id, titulo, foto], i) => `<li class="linha" data-id="${esc(id)}"><button type="button" class="lugar" data-a="lugar" aria-label="${esc(titulo)}, lugar ${i + 1}. Mudar">${i + 1}</button>${foto}<span><strong>${esc(titulo)}</strong></span><button type="button" class="seta" data-a="subir" aria-label="Subir ${esc(titulo)}"${i ? "" : " disabled"}>${ic("bi-arrow-up")}</button><button type="button" class="seta" data-a="descer" aria-label="Descer ${esc(titulo)}"${i < itens.length - 1 ? "" : " disabled"}>${ic("bi-arrow-down")}</button></li>`).join("")}</ul></div>`;
  }

  function telaDasCategorias(){
    const grupo = (titulo, lista) => `<h2 class="mini-titulo">${titulo}</h2><ul class="lista">${lista.map(c => {
      const quantos = produtos.filter(p => p.config.categorias.includes(c.slug)).length;
      return `<li class="linha" data-slug="${esc(c.slug)}"><span><strong>${esc(c.label)}</strong><small>${quantos === 1 ? "1 produto" : `${quantos} produtos`}</small></span>${c.builtin ? "" : `<button type="button" class="leve" data-a="renomear">Mudar nome</button><button type="button" class="seta" data-a="apagarcategoria" aria-label="Apagar ${esc(c.label)}">${ic("bi-trash3")}</button>`}</li>`;
    }).join("")}</ul>`;
    return `${volta("Produtos")}<div class="estreito"><h1 tabindex="-1">Categorias</h1><p class="estado">São os grupos que a cliente vê no menu da loja. As que vieram com a loja não mudam de nome.</p>
      <div class="junto esq"><button type="button" class="leve" data-a="novacategoria">${ic("bi-plus-lg")}Nova categoria</button></div>
      ${grupo("Tipo de produto", categorias.filter(c => c.grupo !== "ocasiao"))}${grupo("Ocasião", categorias.filter(c => c.grupo === "ocasiao"))}
      <div class="pe"><button type="button" class="leve" data-a="organizar">Organizar os produtos pelo nome</button></div></div>`;
  }

  function telaDasRegras(){
    const regra = regras.regrasDeDesconto.find(r => r.id === regras.regraDesconto);
    return `${volta("Produtos")}<div class="estreito"><h1 tabindex="-1">Prazo, frete e descontos</h1><p class="estado">Vale para a loja inteira.</p>
      ${numero("Prazo de produção (dias úteis)", 'data-regra="prazo" min="1" max="90" step="1"', regras.prazoProducao || "", "Vazio, a loja mostra \"a confirmar\".")}
      ${numero("Frete grátis a partir de (R$)", 'data-regra="frete" min="1" step="1"', regras.freteGratisAcima || "", "Vazio, a loja não oferece. Vale para o envio mais barato.")}
      ${escolha("Cupom junto com o desconto do Pix", 'data-regra="desconto"', regras.regrasDeDesconto.map(r => [r.id, r.nome]), regras.regraDesconto, `<span data-explica>${esc(regra?.explicacao || "")}</span>`)}
      <h2 class="mini-titulo">Guias de impressão</h2><p class="ajuda">Mostram corte, margem e alça para a cliente nestas categorias.</p>
      <div class="caixinhas">${categorias.map(c => marca(esc(c.label), `data-guia="${esc(c.slug)}"`, !regras.gabaritoEm || regras.gabaritoEm.includes(c.slug))).join("")}</div>
      ${botaoSalvar("salvarregras", "Salvar")}</div>`;
  }

  function painelDeFotos(p){
    const foto = fotos[fotoAberta];
    const muitas = fotos.length > 1;
    return `<div class="palco foto-do-produto">${foto ? `<img class="foto" src="${esc(foto.url || foto.ver)}" alt="Foto ${fotoAberta + 1} do produto">` : p ? `<peca-do-pedido data-endereco="${esc(enderecoDaCena(p, "palco"))}" role="img" aria-label="Peça em 3D"></peca-do-pedido>` : `<button type="button" class="enviar" data-a="maisfotos">${ic("bi-camera")}Colocar fotos</button>`}</div>
      ${foto ? `<div class="junto"><button type="button" class="leve" data-a="ajustar">Ajustar</button>${fotoAberta ? `<button type="button" class="leve" data-a="capa">Usar como capa</button>` : ""}<button type="button" class="leve" data-a="tirarfoto">Tirar</button></div>` : ""}
      ${fotos.length ? `<div class="fotos">${fotos.map((f, i) => `<button type="button" data-a="verfoto" data-i="${i}" aria-pressed="${i === fotoAberta}" aria-label="Foto ${i + 1}${i ? "" : ", capa"}"><img src="${esc(f.url || f.ver)}" alt="">${i ? "" : "<small>Capa</small>"}</button>`).join("")}</div>` : ""}
      ${muitas ? `<div class="junto"><button type="button" class="leve" data-a="fotoantes"${fotoAberta ? "" : " disabled"}>${ic("bi-arrow-left")}Mover</button><button type="button" class="leve" data-a="fotodepois"${fotoAberta < fotos.length - 1 ? "" : " disabled"}>Mover${ic("bi-arrow-right")}</button></div>` : ""}
      ${!fotos.length && p ? `<p class="ajuda">Sem foto, a loja mostra a peça em 3D.</p>` : ""}
      ${(fotos.length || p) && fotos.length < MAXIMO_DE_FOTOS ? `<div class="junto"><button type="button" class="leve" data-a="maisfotos">${ic("bi-camera")}Colocar fotos</button></div>` : ""}`;
  }

  function telaDoProduto(p){
    const novo = !p;
    p ||= { name: "", price: "", category: categorias[0]?.slug, description: "" };
    const caixinhasDeSelo = `<div class="caixinhas">${selos.map(s => marca(esc(s), `data-selo="${esc(s)}"`, p.badges?.includes(s))).join("")}</div>`;
    return `${volta("Produtos")}<div class="obra"><div class="visto" data-fotos>${painelDeFotos(novo ? null : p)}</div>
      <div class="ficha"><h1 tabindex="-1">${novo ? "Novo produto" : esc(p.name)}</h1>
      ${texto("Nome", 'data-p="nome" maxlength="120"', p.name)}
      ${dois(numero("Preço (R$)", 'data-p="preco" min="0.01" max="99999" step="0.01"', p.price), escolha("Categoria", 'data-p="categoria"', opcoesDeCategoria(), p.category || ""))}
      ${area("Descrição", 'data-p="descricao" maxlength="500"', p.description || "")}
      ${novo ? `<p class="ajuda">Depois de criar, você escolhe cores, medidas e o que a cliente escreve.</p>` : `<div class="ligas">${liga("Aparece na loja", 'data-p="aparece"', !p.hidden)}${liga("Esgotado", 'data-p="esgotado"', p.soldOut)}</div>
      <h2 class="mini-titulo">Detalhes</h2><div data-detalhes></div>
      ${maisOpcoes(`<a href="${esc(p.slug)}" target="_blank" rel="noopener">Ver na loja</a>${p.id >= PRIMEIRO_CRIADO_AQUI ? `<button type="button" data-a="apagarproduto">Apagar produto</button>` : ""}`)}`}
      ${botaoSalvar("salvarproduto", novo ? "Criar produto" : "Salvar")}</div></div>
      <template data-selos>${caixinhasDeSelo}</template><input type="file" data-arquivos accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden>`;
  }

  function telaDasEstampas(){
    const { filtro, busca } = vista.estampas;
    const itens = estampas.filter(e => (!filtro || e.colecao === filtro) && normalizar(e.nome).includes(normalizar(busca)));
    const grade = itens.map(e => `<button type="button" class="cartao${e.ativa ? "" : " fora"}" data-abre="${esc(e.id)}"><img class="pano" src="${esc(e.miniatura)}" alt="" loading="lazy"><strong>${esc(e.nome)}</strong><small>${e.ativa ? esc((e.moldes?.length ? e.moldes : moldes).map(m => PECAS[m] || m).join(", ")) : `${ic("bi-eye-slash")} Escondida`}</small></button>`).join("");
    if(!estampas.length) return `${cabeca("Estampas", "Nova estampa")}<p class="nada">Estampa é a arte que cobre a peça toda. Coloque a primeira com o mesmo arquivo que você usa para imprimir.</p>`;
    return `${cabeca("Estampas", "Nova estampa")}<p class="estado">A arte que cobre a peça toda. Para ligar num produto, abra o produto e vá em Estampas.</p>
      ${achar("estampas", "Buscar estampa", [["", "Todas"], ...[...new Set(estampas.map(e => e.colecao))].map(c => [c, c])])}
      <div class="grade panos" data-lista>${grade || `<p class="nada">Nenhuma estampa aqui.</p>`}</div>
      ${estampas.length > 1 ? `<div class="pe"><button type="button" class="leve" data-abre="ordem">Mudar a ordem na loja</button></div>` : ""}`;
  }

  function formatosDiferentes(e){
    if(!e.largura || !e.altura) return "";
    const nomes = (e.moldes?.length ? e.moldes : moldes).filter(m => tamanhos[m] && Math.abs(e.largura / e.altura / (tamanhos[m].mm[0] / tamanhos[m].mm[1]) - 1) > DIFERENCA_DE_FORMATO).map(m => PECAS[m] || m);
    return nomes.length ? `<div class="bilhete"><b>O formato muda em algumas peças</b><p>Em ${esc(nomes.join(", "))}, a loja corta a estampa pelo centro.</p></div>` : "";
  }

  function telaDaEstampa(e){
    const servem = e?.moldes?.length ? e.moldes : moldes;
    return `${volta("Estampas")}<div class="estreito"><h1 tabindex="-1">${e ? esc(e.nome) : "Nova estampa"}</h1>
      ${e ? `${e.exemplo ? `<p class="estado">Estampa de exemplo. Troque pela sua quando quiser.</p>` : ""}<img class="pano" src="${esc(e.imagem || e.miniatura)}" alt="">${formatosDiferentes(e)}` : `<button type="button" class="enviar" data-a="arquivo">${ic("bi-image")}<span>Escolher o arquivo</span><small>O mesmo que você usa para imprimir</small></button><input type="file" data-estampa-arquivo accept="image/png,image/jpeg,image/webp,image/tiff" hidden>`}
      ${texto("Nome", 'data-e="nome" maxlength="60" placeholder="Flores do cerrado"', e?.nome || "")}
      ${dois(texto("Coleção", 'data-e="colecao" maxlength="40" placeholder="Flores" list="colecoes"', e?.colecao || ""), numero("Valor extra (R$)", 'data-e="preco" min="0" max="500" step="0.01"', e?.preco || 0))}
      <datalist id="colecoes">${[...new Set(estampas.map(x => x.colecao))].map(c => `<option value="${esc(c)}">`).join("")}</datalist>
      ${secao("pecas", "Em quais peças serve", servem.length === moldes.length ? "Todas" : esc(servem.map(m => PECAS[m] || m).join(", ")), moldes.map(m => liga(PECAS[m] || m, `data-molde="${esc(m)}"`, servem.includes(m), tamanhos[m] ? `Ideal: ${tamanhos[m].mm.join(" × ")} mm, ${tamanhos[m].px.join(" × ")} px` : "")).join(""))}
      ${e ? `<div class="ligas">${liga("Aparece na loja", 'data-e="ativa"', e.ativa)}</div>${maisOpcoes(`<a href="/api/admin/estampas/${encodeURIComponent(e.id)}/original" download>Baixar o arquivo original</a><button type="button" data-a="apagarestampa">Apagar estampa</button>`)}` : ""}
      ${botaoSalvar("salvarestampa", e ? "Salvar" : "Criar estampa")}</div>`;
  }

  const RECADOS_DO_CUPOM = {
    "boas-vindas": `<div class="bilhete"><b>Este é o cupom de boas-vindas</b><p>A loja manda ele sozinha para quem deixa o e-mail. Se você apagar, a pessoa não recebe desconto nenhum.</p></div>`,
    aniversario: `<div class="bilhete"><b>Este é o cupom de aniversário</b><p>Só funciona para quem tem conta na loja, até 30 dias depois do aniversário.</p></div>`,
  };

  function telaDosCupons(){
    return `${cabeca("Cupons", "Novo cupom")}<div class="estreito"><p class="estado">A cliente digita o código no carrinho e ganha o desconto.</p>
      <ul class="lista">${cupons.map(c => `<li><button type="button" class="linha" data-abre="${esc(c.code)}"><span><strong>${esc(c.code)}</strong>${c.description ? `<small>${esc(c.description)}</small>` : ""}</span><b>${String(c.percentOff).replace(".", ",")}%</b>${ic("bi-chevron-right")}</button></li>`).join("") || `<li class="nada">Nenhum cupom ainda.</li>`}</ul></div>`;
  }

  function telaDoCupom(c){
    return `${volta("Cupons")}<div class="estreito"><h1 tabindex="-1">${c ? esc(c.code) : "Novo cupom"}</h1>
      ${RECADOS_DO_CUPOM[c?.automatico] || ""}
      ${c ? "" : texto("Código", 'data-c="codigo" maxlength="20" autocapitalize="characters" spellcheck="false" placeholder="NATAL15"', "", "O que a cliente digita. De 3 a 20 letras ou números.")}
      ${numero("Desconto (%)", 'data-c="desconto" min="1" max="90" step="1"', c?.percentOff ?? "", "De 1 a 90.")}
      ${texto("Para que serve", 'data-c="descricao" maxlength="200" placeholder="Promoção de Natal"', c?.description || "", "Só você vê.")}
      ${c ? maisOpcoes(`<button type="button" data-a="apagarcupom">Apagar cupom</button>`) : ""}
      ${botaoSalvar("salvarcupom", c ? "Salvar" : "Criar cupom")}</div>`;
  }

  const usos = {};
  const FICHAS = { produtos: [produtoDe, telaDoProduto, telaDosProdutos], estampas: [estampaDe, telaDaEstampa, telaDasEstampas], cupons: [cupomDe, telaDoCupom, telaDosCupons] };
  const retrato = nome => JSON.stringify([
    [...tela(nome).querySelectorAll("input, select:not([data-grupo-de-eventos]), textarea")].map(c => c.type === "checkbox" ? c.checked : c.value),
    nome === "produtos" ? fotos.map(f => f.url || f.ver) : 0,
  ]);
  const sujo = () => original !== null && retrato(original.nome) !== original.retrato;
  const guardarRetrato = nome => { original = { nome, retrato: retrato(nome) }; };

  function soltarFotos(){
    for(const f of fotos) if(f.ver) URL.revokeObjectURL(f.ver);
    fotos = [];
    fotoAberta = 0;
    arquivoDaEstampa = null;
  }

  function desenhar(nome){
    const alvo = tela(nome);
    const { aberto } = vista[nome];
    const eProdutos = nome === "produtos";
    const [achado, ficha, lista] = FICHAS[nome];
    const item = achado(aberto);
    const fixas = eProdutos ? { ordem: () => telaDaOrdem(nome), categorias: telaDasCategorias, regras: telaDasRegras } : nome !== "estampas" ? {} : { ordem: () => telaDaOrdem(nome) };
    const formulario = aberto === "novo" || aberto === "regras" || Boolean(item);
    soltarFotos();
    if(original?.nome === nome) original = null;
    if(eProdutos && item) fotos = item.photos.filter(f => !f.startsWith(PROVISORIA)).map(url => ({ url }));
    if(fixas[aberto]) alvo.innerHTML = fixas[aberto]();
    else if(formulario) alvo.innerHTML = ficha(item);
    else { vista[nome].aberto = null; alvo.innerHTML = lista(); }
    if(eProdutos && item){
      window.ArteAdminLoja.abrir(item, categorias, alvo.querySelector("[data-detalhes]"), alvo.querySelector("template[data-selos]").innerHTML);
      configOriginal = JSON.stringify(window.ArteAdminLoja.ler(item.category || ""));
    }
    if(formulario) guardarRetrato(nome);
    if(visivel(nome)) document.body.classList.toggle("dentro", vista[nome].aberto !== null);
  }

  function abrir(nome, id, { historico = true, vemDosAjustes = false } = {}){
    if(id === null && deFora && nome === "produtos"){
      deFora = false;
      aj.trocarDeAba("loja");
      if(recado) avisar(recado);
      recado = "";
      return;
    }
    if(historico) deFora = vemDosAjustes;
    if(vista[nome].aberto === null) vista[nome].rolagem = scrollY;
    vista[nome].aberto = id;
    if(!visivel(nome)){
      navegando = true;
      aj.trocarDeAba(nome);
      navegando = false;
    }
    if(historico && id !== null) history.pushState({ tela: nome, id }, "");
    esconderAviso();
    desenhar(nome);
    scrollTo(0, id === null ? vista[nome].rolagem : 0);
    tela(nome).querySelector("h1[tabindex]")?.focus({ preventScroll: true });
    if(recado) avisar(recado);
    recado = "";
    usos[nome]?.aoAbrir(id);
  }

  const perguntarSaida = () => janela({ titulo: "Sair sem salvar?", texto: "O que você mudou aqui vai se perder.", sim: "Sair sem salvar", nao: "Continuar aqui" });

  async function voltar(nome, aviso = ""){
    if(sujo() && !await perguntarSaida()) return;
    original = null;
    recado = aviso;
    if(history.state?.tela === nome) history.back();
    else abrir(nome, null);
  }

  async function executar(trabalho){
    if(ocupado) return false;
    ocupado = true;
    try {
      await trabalho();
      return true;
    } catch(err) {
      janela({ titulo: err.titulo || "Não deu certo", texto: err.message });
      return false;
    } finally {
      ocupado = false;
    }
  }

  async function salvando(botao, trabalho, enquanto = "Salvando"){
    const { textContent } = botao;
    botao.disabled = true;
    botao.textContent = enquanto;
    const deu = await executar(trabalho);
    botao.disabled = false;
    botao.textContent = textContent;
    return deu;
  }

  const falta = mensagem => { throw Object.assign(new Error(mensagem), { titulo: "Falta uma coisa" }); };

  function desenharNaFoto(imagemPronta, x, y, largura, altura){
    const tela2d = Object.assign(document.createElement("canvas"), { width: FOTO_LARGURA, height: FOTO_ALTURA });
    const pincel = tela2d.getContext("2d");
    pincel.fillStyle = "#ffffff";
    pincel.fillRect(0, 0, FOTO_LARGURA, FOTO_ALTURA);
    pincel.drawImage(imagemPronta, x, y, largura, altura, 0, 0, FOTO_LARGURA, FOTO_ALTURA);
    return new Promise((resolver, rejeitar) => tela2d.toBlob(b => b ? resolver(b) : rejeitar(new Error("Não deu para preparar a foto.")), "image/jpeg", FOTO_QUALIDADE));
  }

  async function lerImagem(origem, nome = "esta foto"){
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = origem;
    try { await img.decode(); } catch { throw new Error(`Não deu para abrir ${nome}. Tente uma foto JPG ou PNG.`); }
    return img;
  }

  async function encaixar(arquivo){
    const origem = URL.createObjectURL(arquivo);
    try {
      const img = await lerImagem(origem, arquivo.name);
      const escala = Math.max(FOTO_LARGURA / img.naturalWidth, FOTO_ALTURA / img.naturalHeight);
      const largura = FOTO_LARGURA / escala;
      const altura = FOTO_ALTURA / escala;
      const blob = await desenharNaFoto(img, (img.naturalWidth - largura) / 2, (img.naturalHeight - altura) / 2, largura, altura);
      return { blob, ver: URL.createObjectURL(blob), arquivo };
    } finally {
      URL.revokeObjectURL(origem);
    }
  }

  const redesenharFotos = () => { tela("produtos").querySelector("[data-fotos]").innerHTML = painelDeFotos(produtoDe(vista.produtos.aberto)); };

  function receberFotos(arquivos){
    const lugares = MAXIMO_DE_FOTOS - fotos.length;
    return executar(async () => {
      try {
        for(const arquivo of arquivos.slice(0, lugares)){
          fotos.push(await encaixar(arquivo));
          fotoAberta = fotos.length - 1;
        }
      } finally {
        redesenharFotos();
      }
      if(arquivos.length > lugares) avisar(`Cabem ${MAXIMO_DE_FOTOS} fotos. As outras ficaram de fora.`);
    });
  }

  async function ajustarFoto(){
    const foto = fotos[fotoAberta];
    const temporaria = foto.arquivo ? URL.createObjectURL(foto.arquivo) : "";
    let img;
    if(!await executar(async () => { img = await lerImagem(temporaria || foto.url); })) return;
    const resposta = janela({
      titulo: "Ajustar a foto", texto: "Arraste para escolher o que aparece.", sim: "Usar assim", nao: "Cancelar", esperando: "Preparando",
      html: `<div class="recorte" tabindex="0" role="application" aria-label="Arraste a foto ou use as setas do teclado"></div><label class="zoom">${ic("bi-search")}<input type="range" min="1" max="3" step="0.01" value="1" aria-label="Aproximar"></label>`,
      fazer: async () => {
        const e = escala();
        const blob = await desenharNaFoto(img, -x / e, -y / e, palco.clientWidth / e, palco.clientHeight / e);
        if(foto.ver) URL.revokeObjectURL(foto.ver);
        fotos[fotoAberta] = { blob, ver: URL.createObjectURL(blob), arquivo: foto.arquivo || await fetch(foto.url).then(r => r.blob()) };
      },
    });
    const palco = document.querySelector(".janela .recorte");
    const zoom = document.querySelector(".janela .zoom input");
    const base = Math.max(palco.clientWidth / img.naturalWidth, palco.clientHeight / img.naturalHeight);
    const escala = () => base * Number(zoom.value);
    let antes = escala();
    let x = (palco.clientWidth - img.naturalWidth * antes) / 2;
    let y = (palco.clientHeight - img.naturalHeight * antes) / 2;
    let dedo = null;
    img.alt = "";
    img.draggable = false;
    palco.append(img);
    const pintar = () => {
      const largura = img.naturalWidth * escala();
      const altura = img.naturalHeight * escala();
      x = Math.min(0, Math.max(palco.clientWidth - largura, x));
      y = Math.min(0, Math.max(palco.clientHeight - altura, y));
      Object.assign(img.style, { width: `${largura}px`, height: `${altura}px`, transform: `translate(${x}px, ${y}px)` });
    };
    const aproximar = (cx = palco.clientWidth / 2, cy = palco.clientHeight / 2) => {
      const vezes = escala() / antes;
      x = cx - (cx - x) * vezes;
      y = cy - (cy - y) * vezes;
      antes = escala();
      pintar();
    };
    zoom.addEventListener("input", () => aproximar());
    palco.addEventListener("pointerdown", e => { dedo = [e.clientX - x, e.clientY - y]; palco.setPointerCapture(e.pointerId); });
    palco.addEventListener("pointermove", e => { if(dedo){ x = e.clientX - dedo[0]; y = e.clientY - dedo[1]; pintar(); } });
    for(const fim of ["pointerup", "pointercancel"]) palco.addEventListener(fim, () => { dedo = null; });
    palco.addEventListener("wheel", e => {
      e.preventDefault();
      const canto = palco.getBoundingClientRect();
      zoom.value = Number(zoom.value) * (e.deltaY < 0 ? 1.08 : 1 / 1.08);
      aproximar(e.clientX - canto.left, e.clientY - canto.top);
    }, { passive: false });
    palco.addEventListener("keydown", e => {
      const passo = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
      if(!passo) return;
      e.preventDefault();
      x += passo[0];
      y += passo[1];
      pintar();
    });
    pintar();
    const usou = await resposta;
    if(temporaria) URL.revokeObjectURL(temporaria);
    if(usou) redesenharFotos();
  }

  function categoriaPeloNome(nome){
    const rotulo = CATEGORIA_PELO_NOME.find(([, regra]) => regra.test(normalizar(nome)))?.[0];
    return rotulo && categorias.find(c => c.label === rotulo);
  }

  function completarNovo(e){
    if(vista.produtos.aberto !== "novo" || !e.target.dataset.p) return;
    if(["categoria", "descricao"].includes(e.target.dataset.p)) e.target.dataset.escolhida = "1";
    const nome = campo("nome").value.trim();
    if(!campo("categoria").dataset.escolhida) campo("categoria").value = categoriaPeloNome(nome)?.slug || campo("categoria").value;
    if(!campo("descricao").dataset.escolhida) campo("descricao").value = nome ? `${nome}, personalizado pela Arte Canecas em Brasília. Da linha ${nomeDaCategoria(campo("categoria").value).toLowerCase()}, com a personalização inclusa no valor.` : "";
  }

  async function mandarFotos(id){
    for(const [i, foto] of fotos.entries()){
      if(!foto.blob) continue;
      const envio = new FormData();
      envio.append("photo", new File([foto.blob], `produto-${id}.jpg`, { type: "image/jpeg" }));
      const { photoUrl } = await pedir("POST", `/api/admin/products/${id}/photo`, envio, ENVIO_MS);
      if(foto.ver) URL.revokeObjectURL(foto.ver);
      fotos[i] = { url: photoUrl };
    }
    return fotos.map(f => f.url);
  }

  function dadosDoProduto(){
    const dados = { name: campo("nome").value.trim(), price: Number(campo("preco").value), description: campo("descricao").value.trim(), category: campo("categoria").value };
    if(dados.name.length < 2) falta("Escreva o nome do produto.");
    if(!(dados.price > 0)) falta("Coloque o preço do produto.");
    return dados;
  }

  function guardarProduto(p){
    const i = produtos.findIndex(x => x.id === p.id);
    if(i < 0) produtos.push(p);
    else produtos[i] = p;
  }

  async function criarProduto(botao){
    let criado = null;
    let semFoto = false;
    const deu = await salvando(botao, async () => {
      criado = await pedir("POST", "/api/admin/products", { ...dadosDoProduto(), badges: [] });
      guardarProduto(criado);
      if(!fotos.length) return;
      try { guardarProduto(await pedir("PATCH", `/api/admin/products/${criado.id}`, { photos: await mandarFotos(criado.id) })); }
      catch { semFoto = true; }
    });
    if(!deu) return;
    original = null;
    vista.produtos.aberto = criado.id;
    history.replaceState({ tela: "produtos", id: criado.id }, "");
    recado = semFoto ? "" : "Produto criado. Ele já aparece na loja.";
    abrir("produtos", criado.id, { historico: false });
    if(semFoto) janela({ titulo: "O produto foi criado sem as fotos", texto: "Alguma foto não subiu. Coloque as fotos de novo e toque em Salvar." });
  }

  async function salvarProduto(nome, botao){
    if(vista.produtos.aberto === "novo") return criarProduto(botao);
    const p = produtoDe(vista.produtos.aberto);
    const deu = await salvando(botao, async () => {
      const dados = { ...dadosDoProduto(), soldOut: campo("esgotado").checked, hidden: !campo("aparece").checked, badges: [...tela("produtos").querySelectorAll("[data-selo]:checked")].map(s => s.dataset.selo) };
      const avisos = window.ArteAdminLoja.problemas();
      if(avisos.length) falta(avisos.join(" "));
      const antes = { name: p.name, price: p.price, description: p.description || "", category: p.category || "", soldOut: Boolean(p.soldOut), hidden: Boolean(p.hidden), badges: selos.filter(s => p.badges.includes(s)) };
      const mudou = Object.fromEntries(Object.entries(dados).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(antes[k])));
      const config = window.ArteAdminLoja.ler(dados.category);
      if(JSON.stringify(config) !== configOriginal){
        mudou.config = config;
        delete mudou.category;
      }
      const enderecos = await mandarFotos(p.id);
      const provisorias = p.photos.filter(f => f.startsWith(PROVISORIA));
      if(JSON.stringify(enderecos) !== JSON.stringify(p.photos.filter(f => !provisorias.includes(f)))) mudou.photos = [...enderecos, ...provisorias].slice(0, MAXIMO_DE_FOTOS);
      if(Object.keys(mudou).length) guardarProduto(await pedir("PATCH", `/api/admin/products/${p.id}`, mudou));
    });
    if(!deu) return;
    original = null;
    voltar("produtos", "Salvo na loja.");
  }

  async function salvarEstampa(nome, botao){
    const e = estampaDe(vista.estampas.aberto);
    const alvo = tela("estampas");
    const deu = await salvando(botao, async () => {
      const valor = k => alvo.querySelector(`[data-e=${k}]`).value.trim();
      const servem = [...alvo.querySelectorAll("[data-molde]:checked")].map(m => m.dataset.molde);
      if(!e && !arquivoDaEstampa) falta("Escolha o arquivo da estampa.");
      if(valor("nome").length < 2) falta("Escreva o nome da estampa.");
      if(valor("colecao").length < 2) falta("Escreva a coleção, como Flores ou Brasília.");
      if(!servem.length) falta("Escolha pelo menos uma peça em que a estampa serve.");
      const dados = { nome: valor("nome"), colecao: valor("colecao"), preco: Number(valor("preco")) || 0, moldes: servem.length === moldes.length ? [] : servem };
      if(e) await pedir("PATCH", `/api/admin/estampas/${encodeURIComponent(e.id)}`, { ...dados, ativa: alvo.querySelector("[data-e=ativa]").checked });
      else {
        const envio = new FormData();
        for(const [k, v] of Object.entries(dados)) envio.append(k, v);
        envio.append("arquivo", arquivoDaEstampa);
        await pedir("POST", "/api/admin/estampas", envio, ENVIO_MS);
      }
      original = null;
      await carregarEstampas().catch(() => {});
    });
    if(deu) voltar("estampas", e ? "Salvo na loja." : "Estampa criada. Agora ligue nos produtos.");
  }

  async function salvarCupom(nome, botao){
    const c = cupomDe(vista.cupons.aberto);
    const valor = k => tela(nome).querySelector(`[data-c=${k}]`).value.trim();
    const deu = await salvando(botao, async () => {
      const codigo = c?.code || normalizar(valor("codigo")).toUpperCase().replace(/\s+/g, "");
      const dados = { percentOff: Number(valor("desconto")), description: valor("descricao") };
      if(!/^[A-Z0-9]{3,20}$/.test(codigo)) falta("O código precisa ter de 3 a 20 letras ou números.");
      if(!(dados.percentOff >= 1 && dados.percentOff <= 90)) falta("Coloque um desconto de 1 a 90.");
      const salvo = c ? await pedir("PATCH", `/api/admin/coupons/${encodeURIComponent(c.code)}`, dados) : await pedir("POST", "/api/admin/coupons", { code: codigo, ...dados });
      if(c) Object.assign(c, salvo);
      else cupons.unshift(salvo);
    });
    if(!deu) return;
    original = null;
    voltar(nome, c ? "Cupom salvo." : "Cupom criado. Já vale na loja.");
  }

  async function salvarRegras(nome, botao){
    const alvo = tela("produtos");
    const valor = k => alvo.querySelector(`[data-regra=${k}]`).value;
    const guias = [...alvo.querySelectorAll("[data-guia]")];
    const marcadas = guias.filter(g => g.checked).map(g => g.dataset.guia);
    const novas = { prazoProducao: Number(valor("prazo")) || null, freteGratisAcima: Number(valor("frete")) || null, regraDesconto: valor("desconto"), gabaritoEm: marcadas.length === guias.length ? null : marcadas };
    const envios = { prazoProducao: ["prazo-producao", "dias"], freteGratisAcima: ["frete-gratis", "valor"], regraDesconto: ["regra-desconto", "regra"], gabaritoEm: ["gabarito-categorias", "categorias"] };
    const deu = await salvando(botao, async () => {
      for(const [chave, [rota, corpo]] of Object.entries(envios)){
        if(JSON.stringify(novas[chave]) === JSON.stringify(regras[chave] || null)) continue;
        await pedir("PUT", `/api/admin/${rota}`, { [corpo]: novas[chave] });
        regras[chave] = novas[chave];
      }
    });
    if(!deu) return;
    original = null;
    voltar("produtos", "Salvo na loja.");
  }

  let salvandoOrdem = false;
  let ordemMudou = false;
  async function guardarOrdem(nome){
    ordemMudou = true;
    if(salvandoOrdem) return;
    salvandoOrdem = true;
    try {
      while(ordemMudou){
        ordemMudou = false;
        const ids = (nome === "produtos" ? produtos : estampas).map(x => x.id);
        await pedir("PUT", nome === "produtos" ? "/api/admin/products/order" : "/api/admin/estampas/ordem", { ids });
      }
      avisar("Ordem salva na loja.");
    } catch(err) {
      await janela({ titulo: "A ordem não foi salva", texto: err.message });
      aj.recarregarTudo();
    } finally {
      salvandoOrdem = false;
    }
  }

  function levar(nome, botao, conta){
    const lista = nome === "produtos" ? produtos : estampas;
    const { id } = botao.closest("[data-id]").dataset;
    const de = lista.findIndex(x => String(x.id) === id);
    const para = Math.min(lista.length - 1, Math.max(0, conta(de)));
    if(para === de) return;
    lista.splice(para, 0, ...lista.splice(de, 1));
    desenhar(nome);
    const linha = tela(nome).querySelector(`[data-id="${CSS.escape(id)}"]`);
    (linha.querySelector(`[data-a=${botao.dataset.a}]:not(:disabled)`) || linha.querySelector(".lugar")).focus({ preventScroll: true });
    linha.scrollIntoView({ block: "nearest" });
    guardarOrdem(nome);
  }

  async function novaCategoria(){
    let criada = null;
    await janela({
      titulo: "Nova categoria", sim: "Criar", nao: "Agora não", esperando: "Criando", campo: { rotulo: "Nome, como Formatura", valor: "" },
      html: escolha("O que ela é", 'id="grupoDaCategoria"', [["tipo", "Tipo de produto"], ["ocasiao", "Ocasião"]], "tipo"),
      fazer: async label => { criada = await pedir("POST", "/api/admin/categories", { label, grupo: document.getElementById("grupoDaCategoria").value }); },
    });
    if(!criada) return;
    categorias.push(criada);
    if(vista.produtos.aberto === "categorias") desenhar("produtos");
    else {
      window.ArteAdminLoja.novaCategoria(criada);
      campo("categoria").add(new Option(criada.label, criada.slug));
    }
    avisar("Categoria criada.");
  }

  async function organizar(){
    const mudancas = produtos.filter(p => p.category !== "botons").map(p => ({ p, para: categoriaPeloNome(p.name) })).filter(m => m.para && m.para.slug !== m.p.category);
    if(!mudancas.length) return janela({ titulo: "Já está tudo organizado", texto: "Todos os produtos estão na categoria que combina com o nome." });
    const linhas = mudancas.slice(0, 8).map(m => `<li><strong>${esc(m.p.name)}</strong><small>De ${esc(nomeDaCategoria(m.p.category) || "sem categoria")} para ${esc(m.para.label)}</small></li>`).join("");
    const sim = await janela({ titulo: mudancas.length === 1 ? "1 produto muda de categoria" : `${mudancas.length} produtos mudam de categoria`, html: `<ul class="mudancas">${linhas}</ul>${mudancas.length > 8 ? `<p>E mais ${mudancas.length - 8}.</p>` : ""}`, sim: "Organizar", nao: "Deixar como está" });
    if(!sim) return;
    const deu = await executar(async () => { for(const { p, para } of mudancas) guardarProduto(await pedir("PATCH", `/api/admin/products/${p.id}`, { category: para.slug })); });
    desenhar("produtos");
    if(deu) avisar("Produtos organizados.");
  }

  async function apagar(titulo, texto, caminho, depois){
    if(!await janela({ titulo, texto, sim: "Apagar", nao: "Deixar como está" })) return;
    if(await executar(() => pedir("DELETE", caminho))) depois();
  }

  const categoriaDe = botao => categorias.find(c => c.slug === botao.closest("[data-slug]").dataset.slug);
  function moverFoto(passo){
    const [foto] = fotos.splice(fotoAberta, 1);
    fotoAberta += passo;
    fotos.splice(fotoAberta, 0, foto);
    redesenharFotos();
  }

  const ACOES = {
    voltar: nome => voltar(nome),
    salvarproduto: salvarProduto,
    salvarestampa: salvarEstampa,
    salvarregras: salvarRegras,
    salvarcupom: salvarCupom,
    novacategoria: novaCategoria,
    organizar,
    subir: (nome, botao) => levar(nome, botao, i => i - 1),
    descer: (nome, botao) => levar(nome, botao, i => i + 1),
    async lugar(nome, botao){
      const lugar = await janela({ titulo: "Levar para qual lugar?", texto: `De 1 a ${(nome === "produtos" ? produtos : estampas).length}. O 1 aparece primeiro.`, sim: "Levar", nao: "Deixar como está", campo: { rotulo: "Número do lugar", valor: "", tipo: "number" } });
      if(Number(lugar) >= 1) levar(nome, botao, () => Math.round(Number(lugar)) - 1);
    },
    maisfotos(){ const entrada = tela("produtos").querySelector("[data-arquivos]"); entrada.value = ""; entrada.click(); },
    verfoto(nome, botao){ fotoAberta = Number(botao.dataset.i); redesenharFotos(); },
    ajustar: ajustarFoto,
    capa: () => moverFoto(-fotoAberta),
    fotoantes: () => moverFoto(-1),
    fotodepois: () => moverFoto(1),
    tirarfoto(){
      const indice = fotoAberta;
      const [tirada] = fotos.splice(indice, 1);
      fotoAberta = Math.max(0, indice - 1);
      redesenharFotos();
      avisar("Foto tirada.", () => { fotos.splice(indice, 0, tirada); fotoAberta = indice; redesenharFotos(); });
    },
    arquivo: () => tela("estampas").querySelector("[data-estampa-arquivo]").click(),
    apagarproduto(){
      const p = produtoDe(vista.produtos.aberto);
      apagar(`Apagar ${p.name}?`, "Ele sai da loja e não volta. Para só tirar da loja, desligue \"Aparece na loja\".", `/api/admin/products/${p.id}`, () => {
        produtos = produtos.filter(x => x.id !== p.id);
        original = null;
        voltar("produtos", "Produto apagado.");
      });
    },
    apagarestampa(){
      const e = estampaDe(vista.estampas.aberto);
      apagar(`Apagar ${e.nome}?`, "O arquivo também é apagado e não volta. Para só tirar da loja, desligue \"Aparece na loja\".", `/api/admin/estampas/${encodeURIComponent(e.id)}`, () => {
        estampas = estampas.filter(x => x.id !== e.id);
        original = null;
        voltar("estampas", "Estampa apagada.");
      });
    },
    apagarcupom(){
      const c = cupomDe(vista.cupons.aberto);
      apagar(`Apagar ${c.code}?`, "Ele para de funcionar na loja na hora. Pedidos já feitos não mudam.", `/api/admin/coupons/${encodeURIComponent(c.code)}`, () => {
        cupons = cupons.filter(x => x !== c);
        original = null;
        voltar("cupons", "Cupom apagado.");
      });
    },
    async renomear(nome, botao){
      const c = categoriaDe(botao);
      if(!await janela({ titulo: "Qual é o nome novo?", sim: "Mudar", nao: "Deixar como está", esperando: "Mudando", campo: { rotulo: "Nome da categoria", valor: c.label }, fazer: async label => { c.label = (await pedir("PATCH", `/api/admin/categories/${encodeURIComponent(c.slug)}`, { label })).label; } })) return;
      desenhar("produtos");
      avisar("Nome trocado.");
    },
    apagarcategoria(nome, botao){
      const c = categoriaDe(botao);
      const usam = produtos.filter(p => p.config.categorias.includes(c.slug)).map(p => p.name);
      if(usam.length) return janela({ titulo: "Essa categoria está em uso", texto: `Tire ela destes produtos antes de apagar, em "Onde aparece na loja": ${usam.slice(0, 6).join(", ")}${usam.length > 6 ? ` e mais ${usam.length - 6}` : ""}.` });
      return apagar(`Apagar a categoria ${c.label}?`, "Nenhum produto usa ela. Não dá para desfazer.", `/api/admin/categories/${encodeURIComponent(c.slug)}`, () => {
        categorias = categorias.filter(x => x !== c);
        desenhar("produtos");
        avisar("Categoria apagada.");
      });
    },
  };

  function aoMudar(nome, e){
    const alvo = e.target;
    if(alvo.matches("[data-arquivos]")) return receberFotos([...alvo.files]);
    if(alvo.matches("[data-estampa-arquivo]") && alvo.files[0]){
      [arquivoDaEstampa] = alvo.files;
      const botao = tela(nome).querySelector(".enviar");
      const ver = URL.createObjectURL(arquivoDaEstampa);
      botao.querySelector("span").textContent = "Trocar o arquivo";
      botao.querySelector("small").textContent = arquivoDaEstampa.name;
      const img = Object.assign(new Image(), { className: "pano", alt: "", onload: () => { botao.querySelector("i, img").replaceWith(img); URL.revokeObjectURL(ver); }, src: ver });
      return undefined;
    }
    if(alvo.dataset.regra === "desconto") tela(nome).querySelector("[data-explica]").textContent = regras.regrasDeDesconto.find(r => r.id === alvo.value)?.explicacao || "";
    return undefined;
  }

  function aoDigitar(nome, e){
    const chave = "busca" in e.target.dataset ? "busca" : "filtro" in e.target.dataset ? "filtro" : null;
    if(!chave) return nome === "produtos" ? completarNovo(e) : undefined;
    vista[nome][chave] = e.target.value;
    if(nome === "produtos") tela(nome).querySelector("[data-lista]").innerHTML = gradeDeProdutos();
    else {
      const molde = document.createElement("template");
      molde.innerHTML = telaDasEstampas();
      tela(nome).querySelector("[data-lista]").replaceWith(molde.content.querySelector("[data-lista]"));
    }
    return undefined;
  }

  function ligar(){
    ligado = true;
    if(TELAS[history.state?.tela]) history.replaceState(null, "");
    for(const nome of Object.keys(TELAS)){
      tela(nome).addEventListener("click", e => {
        const alvo = e.target.closest("[data-abre],[data-a]");
        if(!alvo || ocupado) return;
        if(usos[nome]?.emProdutos.includes(alvo.dataset.abre)) abrir("produtos", alvo.dataset.abre, { vemDosAjustes: true });
        else if(alvo.dataset.abre) abrir(nome, alvo.dataset.abre);
        else ACOES[alvo.dataset.a]?.(nome, alvo);
      });
      tela(nome).addEventListener("change", e => aoMudar(nome, e));
      tela(nome).addEventListener("input", e => aoDigitar(nome, e));
    }
    const fichario = tela("produtos");
    fichario.addEventListener("dragover", e => { if(e.target.closest("[data-fotos]")) e.preventDefault(); });
    fichario.addEventListener("drop", e => {
      if(!e.target.closest("[data-fotos]")) return;
      e.preventDefault();
      receberFotos([...e.dataTransfer.files]);
    });
    window.addEventListener("beforeunload", e => { if(sujo()) e.preventDefault(); });
    window.addEventListener("popstate", async e => {
      const { tela: nome, id } = e.state || {};
      const aqui = TELAS[nome] ? nome : !nome && Object.keys(TELAS).find(visivel);
      if(!aqui) return;
      if(!sujo()) return abrir(aqui, nome ? id : null, { historico: false });
      history.pushState({ tela: aqui, id: vista[aqui].aberto }, "");
      if(!await perguntarSaida()) return;
      original = null;
      history.back();
    });
  }

  async function carregarEstampas(){
    const dados = await pedir("GET", "/api/admin/estampas");
    estampas = dados.estampas;
    tamanhos = dados.tamanhos;
    moldes = dados.moldes;
  }

  window.ArteAdminProdutos = {
    lista: () => produtos,
    estampas: () => estampas,
    cupons: () => cupons,
    categorias: () => categorias,
    prazo: () => regras.prazoProducao,
    usar(nome, container, { achar: acharItem, ficha, lista, acoes, ...uso }){
      TELAS[nome] = container;
      vista[nome] = { aberto: null, rolagem: 0 };
      FICHAS[nome] = [acharItem, ficha, lista];
      usos[nome] = uso;
      Object.assign(ACOES, acoes);
      return { vista: vista[nome], volta, maisOpcoes, botaoSalvar, desenhar, voltar, executar, salvando, apagar, falta, sujo, limpar: () => { original = null; } };
    },
    imagem: id => produtoDe(id) ? imagem(produtoDe(id)) : "",
    async render(dados, ajudantes){
      aj = ajudantes;
      if(!ligado) ligar();
      await carregarEstampas().catch(() => {});
      if(sujo()) return;
      produtos = dados.products;
      categorias = dados.categories;
      selos = dados.availableBadges;
      regras = dados;
      cupons = dados.coupons;
      for(const nome of Object.keys(TELAS)) desenhar(nome);
    },
    aoTrocarDeAba(){
      if(!aj || navegando) return;
      deFora = false;
      if(TELAS[history.state?.tela]) history.replaceState(null, "");
      for(const nome of Object.keys(TELAS)){
        if(!(sujo() && original.nome === nome)){
          vista[nome].aberto = null;
          desenhar(nome);
        }
        if(visivel(nome)){
          document.body.classList.toggle("dentro", vista[nome].aberto !== null);
          usos[nome]?.aoAbrir(vista[nome].aberto);
        }
      }
    },
  };
})();
