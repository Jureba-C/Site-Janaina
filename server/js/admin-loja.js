(function(){
  "use strict";

  const MOLDES = [
    ["caneca", "Caneca (cilíndrica, com alça)"],
    ["xicara", "Xícara com pires"],
    ["garrafa", "Garrafa ou térmico"],
    ["copo", "Copo ou vidro"],
    ["azulejo", "Azulejo"],
    ["plano", "Peça plana (mousepad, quebra-cabeça, agenda)"],
    ["botton", "Botton, ímã ou chaveiro redondo"],
    ["caixa", "Caixa ou embalagem"],
    ["flor", "Ipê ou flor"],
    ["foto", "Molde por foto (qualquer outra peça)"],
    ["nenhum", "Sem prévia"],
  ];
  const FORMATOS_DO_COPO = [["", "Copo reto"], ["chopp", "Caneca de chopp"], ["cerveja", "Copo de cerveja"], ["whisky", "Copo baixo (whisky)"], ["mason", "Mason jar"], ["jateado", "Jateado"]];
  const PREVIAS = [["", "Não muda a prévia"], ["alca", "Muda a cor da alça e do interior"], ["peca", "Muda a cor da peça"], ["tamanho", "Tamanho"]];
  const CAMPOS = [["nome", "Nome", 20, 40], ["frase", "Frase", 60, 120], ["data", "Data", 20, 30], ["observacoes", "Observações", 240, 240]];
  const ARTES = [["nome", "Só o nome"], ["flor", "Florzinha"], ["brasilia", "Brasília"], ["fotos", "Com fotos"], ["foto", "Só foto"]];

  let raiz = null;
  let config = null;
  let fotosDoProduto = [];
  let categorias = [];
  const regras = window.ArteRegrasProduto;
  const { escapar: esc, ic } = window.ArteJanela;
  const { texto, numero, area: campoDeTexto, escolha, cor, liga, marca, dois, secao } = window.ArteJanela.campos;
  const LETRAS = regras.LETRAS.map(l => [l.id, l.nome]);
  const MOLDES_COM_ESTAMPA = regras.MOLDES_COM_ESTAMPA;

  function blocoDeTamanho(molde){
    const padrao = regras.MEDIDAS_DO_MOLDE[molde];
    if(!padrao) return "";
    const t = config.tamanho || {};
    const redondo = molde === "botton";
    const limites = `min="${regras.TAMANHO_MINIMO}" max="${regras.TAMANHO_MAXIMO}" step="0.5"`;
    const ajuda = padrao.cilindro ? "Largura é a volta da peça que recebe a arte." : redondo ? "Diâmetro da face do boton." : "Só a parte que recebe a arte.";
    const largura = numero(redondo ? "Diâmetro (mm)" : "Largura (mm)", `data-tamanho="largura" ${limites} placeholder="${padrao.largura}"`, t.largura || "");
    return `${redondo ? largura : dois(largura, numero("Altura (mm)", `data-tamanho="altura" ${limites} placeholder="${padrao.altura}"`, t.altura || ""))}
      <p class="ajuda">${ajuda} É a medida do arquivo que você imprime. Vazio vale ${redondo ? padrao.largura : `${padrao.largura} × ${padrao.altura}`} mm. Se a variação tiver medida no nome, como "20×20 cm", vale a dela.</p>`;
  }

  function lerTamanho(molde){
    const padrao = regras.MEDIDAS_DO_MOLDE[molde];
    const campo = (k) => Number(raiz.querySelector(`[data-tamanho=${k}]`)?.value);
    const largura = campo("largura");
    if(!padrao || !largura) return null;
    const altura = molde === "botton" ? largura : (campo("altura") || padrao.altura);
    return { largura, altura };
  }

  function blocoDeEstampas(){
    const e = config.estampas || { ativa: false, ids: [], obrigatoria: false };
    const propria = e.propria || { padrao: false, imagem: false, preco: 0 };
    const marcadas = new Set(e.ids || []);
    const todas = window.ArteAdminProdutos.estampas().filter(x => !x.moldes?.length || x.moldes.includes(config.molde) || marcadas.has(x.id));
    const capa = config.capa || {};
    const lista = todas.length
      ? `<p class="ajuda">Marque as que este produto oferece. Nenhuma marcada vale todas, até as que você colocar depois.</p>
        <div class="tecidos">${todas.map(x => `<label class="tecido${x.ativa ? "" : " fora"}"><img src="${esc(x.miniatura)}" alt="" loading="lazy"><span><input type="checkbox" data-estampa="${esc(x.id)}"${marcadas.has(x.id) ? " checked" : ""}>${esc(x.nome)}${x.ativa ? "" : " (escondida)"}</span></label>`).join("")}</div>`
      : `<p class="ajuda">Você ainda não tem estampas. Coloque a primeira na aba Estampas.</p>`;
    return `${liga("Esta peça aceita estampa", 'data-campo="estampas-ativa"', e.ativa)}
      ${liga("Sempre sai com estampa", 'data-campo="estampas-obrigatoria"', e.obrigatoria, "A cliente não pode escolher sem estampa")}
      ${lista}
      <h3 class="mini-titulo">Capa do produto</h3>
      <p class="ajuda">É como a peça aparece na loja e como ela abre para a cliente. O nome é só de exemplo e nunca vai no pedido.</p>
      ${dois(escolha("Estampa da capa", 'data-campo="capa-estampa"', [["", "Sem estampa"], ...todas.map(x => [x.id, x.nome])], capa.estampa || ""), texto("Nome de exemplo", `data-campo="capa-nome" maxlength="${regras.LIMITE_DO_NOME}"`, capa.nome || ""))}
      <h3 class="mini-titulo">Estampa criada pela cliente</h3>
      ${liga("Montar um padrão", 'data-campo="propria-padrao"', propria.padrao, "Desenho ou foto dela repetidos na peça")}
      ${liga("Mandar uma imagem inteira", 'data-campo="propria-imagem"', propria.imagem)}
      ${numero("Valor extra (R$)", 'data-campo="propria-preco" min="0" max="500" step="0.01"', propria.preco || 0)}`;
  }

  const tirar = (acao, nome) => `<button type="button" class="seta" data-acao="${acao}" aria-label="Tirar ${nome}">${ic("bi-x-lg")}</button>`;
  const incluir = (acao, texto, extra = "") => `<button type="button" class="leve" data-acao="${acao}"${extra}>${ic("bi-plus-lg")}${texto}</button>`;

  function linhaDeOpcao(opcao, comCor){
    return `
      <div class="opcao" data-opcao data-id="${esc(opcao.id || "")}">
        ${comCor ? `<input type="color" data-campo="hex" value="${esc(opcao.hex || "#FFFFFF")}" aria-label="Cor">` : ""}
        <input type="text" data-campo="nome" value="${esc(opcao.nome)}" placeholder="Nome, como Rosa" aria-label="Nome da opção" maxlength="60">
        ${tirar("tirar-opcao", opcao.nome || "opção")}
        <div class="opcao-pe"><label>Soma R$ <input type="number" inputmode="decimal" data-campo="preco" value="${esc(opcao.preco || 0)}" step="0.01"></label>${marca("Esgotado", 'data-campo="esgotado"', opcao.esgotado)}</div>
      </div>`;
  }

  function blocoDeGrupo(grupo){
    const comCor = grupo.previa === "alca" || grupo.previa === "peca" || grupo.opcoes.some(o => o.hex);
    return `
      <fieldset class="grupo-de-opcoes" data-grupo data-id="${esc(grupo.id)}">
        ${texto("O que a cliente escolhe", 'data-campo="nome-grupo" placeholder="Cor da alça" maxlength="60"', grupo.nome)}
        ${escolha("Na imagem da peça", 'data-campo="previa"', PREVIAS, grupo.previa || "")}
        <div class="opcoes" data-opcoes>${grupo.opcoes.map(o => linhaDeOpcao(o, comCor)).join("")}</div>
        <div class="junto esq">${incluir("mais-opcao", "Nova opção")}<button type="button" class="leve" data-acao="tirar-grupo">Tirar esta escolha</button></div>
      </fieldset>`;
  }

  function linhaDeCombinacao(c){
    const adicionais = config.adicionais.filter(a => a.id);
    return `
      <div class="grupo-de-opcoes" data-combinacao>
        ${config.variacoes.filter(g => g.id).map(g => escolha(esc(g.nome), `data-comb-grupo="${esc(g.id)}"`, [["", "Qualquer"], ...g.opcoes.filter(o => o.id).map(o => [o.id, o.nome])], c.variacoes[g.id] || "")).join("")}
        ${adicionais.map(a => marca(`Com ${esc(a.nome)}`, `data-comb-adicional="${esc(a.id)}"`, c.adicionais.includes(a.id))).join("")}
        ${escolha("Situação", "data-comb-situacao", [["esgotado", "Esgotado"], ["pausado", "Pausado"], ["nao-existe", "Não existe (some da loja)"]], c.situacao)}
        <button type="button" class="leve" data-acao="tirar-combinacao">Tirar esta combinação</button>
      </div>`;
  }

  const linhaDeFaixa = (min, preco) => `<div class="faixa" data-faixa>${numero("A partir de", 'data-faixa-min min="2" step="1"', min)}${numero("R$ cada", 'data-faixa-preco min="0" step="0.01"', preco)}${tirar("tirar-faixa", "faixa")}</div>`;

  function lerCombinacoes(){
    return [...raiz.querySelectorAll("[data-combinacao]")].map(linha => ({
      variacoes: Object.fromEntries([...linha.querySelectorAll("[data-comb-grupo]")].filter(s => s.value).map(s => [s.dataset.combGrupo, s.value])),
      adicionais: [...linha.querySelectorAll("[data-comb-adicional]")].filter(c => c.checked).map(c => c.dataset.combAdicional),
      situacao: linha.querySelector("[data-comb-situacao]").value,
    }));
  }

  const listar = (itens, vazio) => {
    const lista = itens.filter(Boolean).join(", ");
    return lista ? esc(lista[0].toUpperCase() + lista.slice(1)) : vazio;
  };

  function resumos(){
    const p = config.personalizacao || {};
    const padrao = regras.MEDIDAS_DO_MOLDE[config.molde];
    const t = config.tamanho || padrao;
    const { largura, altura, comprimento } = config.caixa;
    const decimal = n => String(n).replace(".", ",");
    return {
      cores: listar(config.variacoes.map(g => `${g.opcoes.length} em ${g.nome}`), "Sem escolhas"),
      adicionais: listar([...config.adicionais.map(a => a.nome), config.faixas.length && `desconto a partir de ${config.faixas[0].min}`], "Nenhum"),
      escreve: p.ativa ? listar([...CAMPOS.filter(c => p.campos?.[c[0]]?.ativo).map(c => c[1]), p.fotos?.max && `até ${p.fotos.max} ${p.fotos.max === 1 ? "foto" : "fotos"}`], "Personalização ligada") : "Sem personalização",
      impressao: t ? `${decimal(t.largura)} × ${decimal(t.altura)} mm` : "Tipo da peça e medidas",
      estampas: config.estampas?.ativa ? (config.estampas.ids?.length ? `${config.estampas.ids.length} ligadas` : "Todas ligadas") : "Desligadas",
      caixa: `${decimal(config.peso)} kg, ${decimal(largura)} × ${decimal(altura)} × ${decimal(comprimento)} cm`,
      onde: listar(categorias.filter(c => config.categorias.includes(c.slug)).map(c => c.label), "Nenhuma categoria"),
    };
  }

  const caixaDeCategoria = c => marca(esc(c.label), `data-categoria="${esc(c.slug)}"`, config.categorias.includes(c.slug));

  function render(selos){
    const p = config.personalizacao || {};
    const campos = p.campos || {};
    const area = config.moldeFoto?.area || { x: 0.25, y: 0.25, w: 0.5, h: 0.4 };
    const r = resumos();
    raiz.innerHTML = `
      ${secao("cores", "Cores, tamanhos e preços", r.cores, `
        <p class="ajuda">O valor de cada opção soma no preço do produto. Use menos, como -5, para descontar.</p>
        <div data-grupos>${config.variacoes.map(blocoDeGrupo).join("")}</div>
        ${incluir("mais-grupo", "Nova escolha")}
        <h3 class="mini-titulo">Combinação sem estoque</h3>
        <p class="ajuda">Para parar só um encontro, como caneca rosa com tampa de bambu, e vender o resto. Opção nova aparece aqui depois de salvar.</p>
        <div data-combinacoes>${(config.combinacoes || []).map(linhaDeCombinacao).join("")}</div>
        ${incluir("mais-combinacao", "Parar uma combinação", config.variacoes.length || config.adicionais.length ? "" : " disabled")}`)}
      ${secao("adicionais", "Adicionais e quantidade", r.adicionais, `
        <div class="opcoes" data-adicionais>${config.adicionais.map(a => linhaDeOpcao(a, false)).join("")}</div>
        ${incluir("mais-adicional", "Novo adicional")}
        <h3 class="mini-titulo">Preço por quantidade</h3>
        <div data-faixas>${config.faixas.map(f => linhaDeFaixa(f.min, f.preco)).join("")}</div>
        ${incluir("mais-faixa", "Novo preço por quantidade")}
        ${numero("Pedido mínimo", 'data-campo="qtdMinima" min="1" max="100" step="1"', config.qtdMinima || 1)}`)}
      ${secao("escreve", "O que a cliente escreve", r.escreve, `
        ${liga("A cliente personaliza esta peça", 'data-campo="pers-ativa"', p.ativa)}
        ${CAMPOS.map(([idCampo, rotulo, padrao, maximo]) => {
          const c = campos[idCampo] || {};
          return `<div class="escrito" data-campo-pers="${idCampo}">${liga(rotulo, 'data-pers="ativo"', c.ativo)}
            <div class="so-ligado">${dois(texto("Como aparece", 'data-pers="rotulo" maxlength="40"', c.rotulo || rotulo), numero("Limite de letras", `data-pers="limite" min="1" max="${maximo}" step="1"`, c.limite || padrao))}${marca("Precisa preencher", 'data-pers="obrigatorio"', c.obrigatorio)}</div></div>`;
        }).join("")}
        ${liga("Tem frase do outro lado", 'data-campo="verso"', p.verso)}
        <h3 class="mini-titulo">Fotos</h3>
        ${dois(numero("Mínimo", 'data-campo="fotos-min" min="0" max="8" step="1"', p.fotos?.min || 0), numero("Máximo", 'data-campo="fotos-max" min="0" max="8" step="1"', p.fotos?.max || 0))}
        ${escolha("Formato da foto", 'data-campo="fotos-formato"', [["circulo", "Círculo"], ["quadrado", "Quadrado"]], p.fotos?.formato || "circulo")}
        <h3 class="mini-titulo">Artes prontas</h3><div class="caixinhas">${ARTES.map(([v, t]) => marca(t, `data-arte="${v}"`, (p.artes || []).includes(v))).join("")}</div>
        <h3 class="mini-titulo">Letras</h3><div class="caixinhas">${LETRAS.map(([v, t]) => marca(t, `data-letra="${v}"`, (p.letras || []).includes(v))).join("")}</div>
        <h3 class="mini-titulo">Cores do texto</h3><p class="ajuda">A loja só mostra as que dão para ler na cor da peça.</p>
        <div class="caixinhas">${regras.CORES_DO_TEXTO.map(c => marca(esc(c.nome), `data-cor-texto="${esc(c.id)}"`, !p.coresTexto || p.coresTexto.includes(c.id))).join("")}</div>`)}
      ${secao("impressao", "Impressão", r.impressao, `
        ${escolha("Tipo de peça", 'data-campo="molde"', MOLDES, config.molde)}
        <div data-so-copo${config.molde === "copo" ? "" : " hidden"}>${escolha("Formato do copo", 'data-campo="formato"', FORMATOS_DO_COPO, config.formato || "")}</div>
        <div data-bloco-tamanho>${blocoDeTamanho(config.molde)}</div>
        ${dois(cor("Cor da peça", 'data-campo="corPeca"', config.corPeca || "#FFFFFF"), cor("Cor da alça", 'data-campo="corAlca"', config.corAlca || config.corPeca || "#FFFFFF"))}
        ${liga("Caneca mágica", 'data-campo="magica"', config.magica, "A arte aparece com o calor")}
        <div data-so-foto${config.molde === "foto" ? "" : " hidden"}>
          <p class="ajuda">Escolha a foto e ajuste o retângulo onde a arte entra.</p>
          ${escolha("Foto", 'data-campo="moldeFoto"', fotosDoProduto.length ? fotosDoProduto.map((f, i) => [f, `Foto ${i + 1}`]) : [["", "Coloque uma foto e salve primeiro"]], config.moldeFoto?.foto || fotosDoProduto[0] || "")}
          <div data-molde-previa></div>
          ${dois(...[["x", "Esquerda (%)"], ["y", "Topo (%)"], ["w", "Largura (%)"], ["h", "Altura (%)"]].map(([k, t]) => numero(t, `data-area="${k}" min="0" max="100" step="1"`, Math.round(area[k] * 100))))}
          ${marca("Peça curva", 'data-area="curva"', area.curva)}
        </div>`)}
      ${secao("estampas", "Estampas", r.estampas, `<div data-bloco-estampas>${blocoDeEstampas()}</div>`)}
      ${secao("caixa", "Peso e caixa", r.caixa, `
        <p class="ajuda">De uma peça já embalada. É com isso que o frete é calculado.</p>
        ${dois(numero("Peso (kg)", 'data-campo="peso" min="0.01" max="30" step="0.01"', config.peso), ...[["largura", "Largura (cm)"], ["altura", "Altura (cm)"], ["comprimento", "Comprimento (cm)"]].map(([k, t]) => numero(t, `data-caixa="${k}" min="1" max="100" step="0.5"`, config.caixa[k])))}`)}
      ${secao("onde", "Onde aparece na loja", r.onde, `
        <h3 class="mini-titulo">Tipo</h3><div class="caixinhas" data-categorias="tipo">${categorias.filter(c => c.grupo !== "ocasiao").map(caixaDeCategoria).join("")}</div>
        <h3 class="mini-titulo">Ocasião</h3><div class="caixinhas" data-categorias="ocasiao">${categorias.filter(c => c.grupo === "ocasiao").map(caixaDeCategoria).join("")}</div>
        <button type="button" class="leve" data-a="novacategoria">${ic("bi-plus-lg")}Nova categoria</button>`)}
      ${secao("outras", "Outras informações", "Selos, código, medida e cuidados", `
        ${selos}
        ${dois(texto("Medida", 'data-campo="medida" placeholder="325 ml" maxlength="40"', config.medida), texto("Código", 'data-campo="codigo" placeholder="CAN-BRA-325" maxlength="30"', config.codigo))}
        ${escolha("Aviso na loja", 'data-campo="aviso"', [["", "Nenhum"], ["ultimas", "Últimas unidades"], ["consultar", "Consultar disponibilidade"]], config.aviso || "")}
        ${campoDeTexto("Cuidados com a peça", 'data-campo="cuidados" maxlength="600"', config.cuidados)}`)}`;
    renderMoldeFoto();
  }

  function renderMoldeFoto(){
    const alvo = raiz.querySelector("[data-molde-previa]");
    if(!alvo) return;
    const foto = raiz.querySelector("[data-campo=moldeFoto]")?.value;
    if(!foto){ alvo.innerHTML = ""; return; }
    const v = (k) => Number(raiz.querySelector(`[data-area=${k}]`).value) || 0;
    alvo.innerHTML = `<div class="molde-foto"><img src="${esc(foto)}" alt=""><span style="left:${v("x")}%;top:${v("y")}%;width:${v("w")}%;height:${v("h")}%"></span></div>`;
  }

  function ler(principal){
    const valor = (sel) => raiz.querySelector(sel);
    const num = (el, padrao) => { const n = Number(el && el.value); return Number.isFinite(n) ? n : padrao; };
    const categoriasMarcadas = [...raiz.querySelectorAll("[data-categoria]")].filter(c => c.checked).map(c => c.dataset.categoria);
    const lista = [principal, ...categoriasMarcadas].filter(Boolean);
    const grupoDe = (el) => ({
      id: el.dataset.id || "",
      nome: el.querySelector("[data-campo=nome-grupo]").value,
      previa: el.querySelector("[data-campo=previa]").value || null,
      opcoes: [...el.querySelectorAll("[data-opcao]")].map(opcaoDe),
    });
    function opcaoDe(el){
      const hex = el.querySelector("[data-campo=hex]");
      return {
        id: el.dataset.id || "",
        nome: el.querySelector("[data-campo=nome]").value,
        preco: num(el.querySelector("[data-campo=preco]"), 0),
        esgotado: el.querySelector("[data-campo=esgotado]").checked,
        ...(hex ? { hex: hex.value } : {}),
      };
    }
    const campos = {};
    raiz.querySelectorAll("[data-campo-pers]").forEach(linha => {
      if(!linha.querySelector("[data-pers=ativo]").checked) return;
      campos[linha.dataset.campoPers] = {
        ativo: true,
        obrigatorio: linha.querySelector("[data-pers=obrigatorio]").checked,
        limite: num(linha.querySelector("[data-pers=limite]"), 20),
        rotulo: linha.querySelector("[data-pers=rotulo]").value,
      };
    });
    const molde = valor("[data-campo=molde]").value;
    return {
      ...config,
      categorias: [...new Set(lista)],
      medida: valor("[data-campo=medida]").value,
      codigo: valor("[data-campo=codigo]").value,
      aviso: valor("[data-campo=aviso]").value || null,
      cuidados: valor("[data-campo=cuidados]").value,
      molde,
      formato: molde === "copo" ? valor("[data-campo=formato]").value : config.formato,
      corPeca: valor("[data-campo=corPeca]").value,
      corAlca: valor("[data-campo=corAlca]").value,
      magica: valor("[data-campo=magica]").checked,
      tamanho: lerTamanho(molde),
      moldeFoto: molde === "foto" ? {
        foto: valor("[data-campo=moldeFoto]").value || null,
        area: { x: num(valor("[data-area=x]"), 25) / 100, y: num(valor("[data-area=y]"), 25) / 100, w: num(valor("[data-area=w]"), 50) / 100, h: num(valor("[data-area=h]"), 40) / 100, curva: valor("[data-area=curva]").checked },
      } : null,
      variacoes: [...raiz.querySelectorAll("[data-grupo]")].map(grupoDe),
      adicionais: [...raiz.querySelectorAll("[data-adicionais] [data-opcao]")].map(opcaoDe),
      combinacoes: lerCombinacoes(),
      qtdMinima: num(valor("[data-campo=qtdMinima]"), 1),
      faixas: [...raiz.querySelectorAll("[data-faixa]")].map(f => ({ min: num(f.querySelector("[data-faixa-min]"), 0), preco: num(f.querySelector("[data-faixa-preco]"), 0) })),
      personalizacao: {
        ativa: valor("[data-campo=pers-ativa]").checked,
        campos,
        letras: [...raiz.querySelectorAll("[data-letra]")].filter(c => c.checked).map(c => c.dataset.letra),
        coresTexto: [...raiz.querySelectorAll("[data-cor-texto]")].every(c => c.checked) ? null : [...raiz.querySelectorAll("[data-cor-texto]")].filter(c => c.checked).map(c => c.dataset.corTexto),
        artes: [...raiz.querySelectorAll("[data-arte]")].filter(c => c.checked).map(c => c.dataset.arte),
        fotos: { min: num(valor("[data-campo=fotos-min]"), 0), max: num(valor("[data-campo=fotos-max]"), 0), formato: valor("[data-campo=fotos-formato]").value },
        verso: valor("[data-campo=verso]").checked,
      },
      estampas: {
        ativa: valor("[data-campo=estampas-ativa]").checked && MOLDES_COM_ESTAMPA.includes(molde),
        obrigatoria: valor("[data-campo=estampas-obrigatoria]").checked,
        ids: raiz.querySelector("[data-estampa]") ? [...raiz.querySelectorAll("[data-estampa]")].filter(c => c.checked).map(c => c.dataset.estampa) : config.estampas?.ids || [],
        propria: {
          padrao: valor("[data-campo=propria-padrao]").checked,
          imagem: valor("[data-campo=propria-imagem]").checked,
          preco: num(valor("[data-campo=propria-preco]"), 0),
        },
      },
      capa: { ...config.capa, estampa: valor("[data-campo=capa-estampa]").value || null, nome: valor("[data-campo=capa-nome]").value },
      peso: num(valor("[data-campo=peso]"), 0.45),
      caixa: {
        largura: num(valor("[data-caixa=largura]"), 12),
        altura: num(valor("[data-caixa=altura]"), 12),
        comprimento: num(valor("[data-caixa=comprimento]"), 12),
      },
    };
  }

  function ligar(){
    raiz.addEventListener("click", (e) => {
      const acao = e.target.closest("[data-acao]")?.dataset.acao;
      if(!acao) return;
      e.preventDefault();
      if(acao === "tirar-opcao") e.target.closest("[data-opcao]").remove();
      if(acao === "tirar-grupo") e.target.closest("[data-grupo]").remove();
      if(acao === "tirar-faixa") e.target.closest("[data-faixa]").remove();
      if(acao === "tirar-combinacao") e.target.closest("[data-combinacao]").remove();
      if(acao === "mais-combinacao") raiz.querySelector("[data-combinacoes]").insertAdjacentHTML("beforeend", linhaDeCombinacao({ variacoes: {}, adicionais: [], situacao: "esgotado" }));
      if(acao === "mais-opcao"){
        const grupo = e.target.closest("[data-grupo]");
        const comCor = ["alca", "peca"].includes(grupo.querySelector("[data-campo=previa]").value);
        grupo.querySelector("[data-opcoes]").insertAdjacentHTML("beforeend", linhaDeOpcao({ nome: "", preco: 0 }, comCor));
      }
      if(acao === "mais-grupo") raiz.querySelector("[data-grupos]").insertAdjacentHTML("beforeend", blocoDeGrupo({ id: "", nome: "", previa: null, opcoes: [{ nome: "", preco: 0 }] }));
      if(acao === "mais-adicional") raiz.querySelector("[data-adicionais]").insertAdjacentHTML("beforeend", linhaDeOpcao({ nome: "", preco: 0 }, false));
      if(acao === "mais-faixa") raiz.querySelector("[data-faixas]").insertAdjacentHTML("beforeend", linhaDeFaixa(11, ""));
    });
    raiz.addEventListener("change", (e) => {
      if(e.target.matches("[data-campo=molde]")){
        raiz.querySelector("[data-so-copo]").hidden = e.target.value !== "copo";
        raiz.querySelector("[data-so-foto]").hidden = e.target.value !== "foto";
        config.tamanho = null;
        raiz.querySelector("[data-bloco-tamanho]").innerHTML = blocoDeTamanho(e.target.value);
      }
      if(e.target.matches("[data-campo=previa]")){
        const grupo = e.target.closest("[data-grupo]");
        const atual = grupoDeElemento(grupo);
        grupo.outerHTML = blocoDeGrupo({ ...atual, previa: e.target.value || null });
      }
      renderMoldeFoto();
    });
    raiz.addEventListener("input", (e) => { if(e.target.matches("[data-area]")) renderMoldeFoto(); });
  }

  function grupoDeElemento(el){
    return {
      id: el.dataset.id || "",
      nome: el.querySelector("[data-campo=nome-grupo]").value,
      previa: el.querySelector("[data-campo=previa]").value || null,
      opcoes: [...el.querySelectorAll("[data-opcao]")].map(o => ({
        id: o.dataset.id || "",
        nome: o.querySelector("[data-campo=nome]").value,
        preco: Number(o.querySelector("[data-campo=preco]").value) || 0,
        esgotado: o.querySelector("[data-campo=esgotado]").checked,
        hex: o.querySelector("[data-campo=hex]")?.value,
      })),
    };
  }

  function problemas(){
    const lista = [];
    const conferir = (linhas, onde) => {
      const vistos = new Set();
      linhas.forEach(el => {
        const nome = el.querySelector("[data-campo=nome]").value.trim();
        const id = el.dataset.id || regras.apelidoDe(nome);
        if(!nome || !regras.apelidoDe(nome)) lista.push(`${onde}: tem uma opção sem nome.`);
        else if(vistos.has(id)) lista.push(`${onde}: a opção "${nome}" está repetida.`);
        vistos.add(id);
      });
    };
    raiz.querySelectorAll("[data-grupo]").forEach(g => {
      const nome = g.querySelector("[data-campo=nome-grupo]").value.trim() || "Variação sem nome";
      if(!g.querySelector("[data-campo=nome-grupo]").value.trim()) lista.push("Tem uma variação sem nome.");
      const opcoes = [...g.querySelectorAll("[data-opcao]")];
      if(!opcoes.length) lista.push(`${nome}: coloque pelo menos uma opção.`);
      conferir(opcoes, nome);
      if(opcoes.length && opcoes.every(o => o.querySelector("[data-campo=esgotado]").checked)) lista.push(`${nome}: todas as opções estão esgotadas. Marque o produto inteiro como esgotado.`);
    });
    conferir([...raiz.querySelectorAll("[data-adicionais] [data-opcao]")], "Adicionais");
    if(lerCombinacoes().some(c => !Object.keys(c.variacoes).length && !c.adicionais.length)) lista.push("Combinações sem estoque: escolha pelo menos uma opção em cada linha.");
    raiz.querySelectorAll("[data-tamanho]").forEach(c => {
      const n = Number(c.value);
      if(c.value && (!Number.isFinite(n) || n < regras.TAMANHO_MINIMO || n > regras.TAMANHO_MAXIMO)) lista.push(`Área de impressão: use entre ${regras.TAMANHO_MINIMO} e ${regras.TAMANHO_MAXIMO} mm.`);
    });
    return [...new Set(lista)];
  }

  window.ArteAdminLoja = {
    abrir(produto, listaDeCategorias, elemento, selos){
      raiz = elemento;
      config = JSON.parse(JSON.stringify(produto.config));
      fotosDoProduto = produto.photos;
      categorias = listaDeCategorias;
      ligar();
      render(selos);
    },
    ler,
    problemas,
    novaCategoria(c){
      categorias = [...categorias, c];
      raiz.querySelector(`[data-categorias=${c.grupo === "ocasiao" ? "ocasiao" : "tipo"}]`).insertAdjacentHTML("beforeend", marca(esc(c.label), `data-categoria="${esc(c.slug)}"`, true));
    },
  };
})();
