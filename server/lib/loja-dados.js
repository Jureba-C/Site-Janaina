const db = require("./db.js");
const catalogo = require("./catalogo.js");
const regras = require("../js/regras-produto.js");
const pricing = require("../js/pricing.js");
const produtoUrl = require("../js/produto-url.js");
const marca = require("../marca.json");
const estampas = require("./estampas.js");
const { ocasioesDePresente } = require("./presentes.js");

const POR_PAGINA = 24;
const NA_VITRINE = 8;

function normalizar(texto){
  return String(texto == null ? "" : texto)
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().trim();
}

function precoMinimo(p){
  const config = p.config;
  let preco = regras.precoBase(p, config.qtdMinima || 1);
  let variavel = config.faixas.length > 0;
  for(const grupo of config.variacoes){
    const disponiveis = grupo.opcoes.filter(o => !o.esgotado);
    const precos = (disponiveis.length ? disponiveis : grupo.opcoes).map(o => o.preco);
    preco += Math.min(...precos);
    if(new Set(precos).size > 1) variavel = true;
  }
  const disponiveis = estampas.estampasDisponiveis(config);
  if(disponiveis.length){
    const extras = disponiveis.map(e => e.preco || 0);
    if(config.estampas.obrigatoria) preco += Math.min(...extras);
    if(new Set(extras).size > 1 || (!config.estampas.obrigatoria && Math.max(...extras) > 0)) variavel = true;
  }
  return { valor: regras.round2(preco), aPartirDe: variavel };
}

const MAX_CORES_NO_CARTAO = 6;

function coresDoProduto(config){
  const grupo = config.variacoes.find(g => g.id === "cor" && g.opcoes.some(o => o.hex));
  if(!grupo) return [];
  return grupo.opcoes.filter(o => o.hex && !o.esgotado).map(o => o.hex).slice(0, MAX_CORES_NO_CARTAO);
}

function corDeVitrine(config){
  let { corPeca, corAlca } = config;
  for(const grupo of config.variacoes){
    const opcao = grupo.opcoes.find(o => !o.esgotado) || grupo.opcoes[0];
    if(!opcao || !opcao.hex) continue;
    if(grupo.previa === "alca") corAlca = opcao.hex;
    if(grupo.previa === "peca") corPeca = opcao.hex;
  }
  return { corPeca, corAlca };
}

const ARTES_DE_FOTO = ["foto", "fotos"];

function arteDeVitrine(config){
  const pers = config.personalizacao;
  const arte = pers.artes[0] || "nome";
  return {
    arte,
    letra: pers.letras[0] || "cursiva",
    recebeNome: Boolean(pers.ativa && pers.campos.nome && pers.campos.nome.ativo && !ARTES_DE_FOTO.includes(arte) && !["foto", "nenhum"].includes(config.molde)),
  };
}

function fotosDaLoja(p){
  return p.photos.filter(foto => !foto.startsWith("/img/provisorias/"));
}

function resumo(id, p){
  const minimo = precoMinimo(p);
  const disponiveis = estampas.estampasDisponiveis(p.config);
  return {
    id,
    nome: p.name,
    preco: p.price,
    precoMinimo: minimo.valor,
    aPartirDe: minimo.aPartirDe,
    foto: fotosDaLoja(p)[0] || null,
    selos: p.badges || [],
    esgotado: Boolean(p.soldOut),
    endereco: produtoUrl.caminhoDoProduto(id, p.name),
    medida: p.config.medida,
    molde: p.config.molde,
    ...corDeVitrine(p.config),
    ...arteDeVitrine(p.config),
    magica: p.config.magica,
    formato: p.config.formato,
    aviso: p.config.aviso,
    personalizavel: p.config.personalizacao.ativa,
    qtdEstampas: disponiveis.length,
    cores: coresDoProduto(p.config),
    tipo: p.config.categorias[0] || null,
    estampaVitrine: disponiveis.length && p.config.estampas && p.config.estampas.obrigatoria ? disponiveis[0] : null,
  };
}

function todosVisiveis(){
  const overrides = catalogo.getProductOverridesMap();
  return catalogo.getAllProductIds()
    .map(id => ({ id, p: catalogo.effectiveProduct(id, overrides) }))
    .filter(({ p }) => p && !p.hidden);
}

function categoriasComContagem(visiveis){
  const contagem = new Map();
  for(const { p } of visiveis) for(const slug of p.config.categorias) contagem.set(slug, (contagem.get(slug) || 0) + 1);
  return catalogo.getAllCategories().map(c => ({ slug: c.slug, nome: c.label, grupo: c.grupo === "ocasiao" ? "ocasiao" : "tipo", quantidade: contagem.get(c.slug) || 0 }));
}

function dadosDaLoja(visiveis){
  return {
    nome: marca.nomeLoja,
    responsavel: marca.responsavel,
    whatsapp: marca.whatsappDigitos,
    whatsappFormatado: marca.whatsappFormatado,
    instagram: marca.instagram,
    email: marca.email,
    cnpj: /^0{2}\.0{3}/.test(marca.cnpj) ? null : marca.cnpj,
    cidade: "Asa Norte · Brasília — DF",
    prazoProducao: db.prazoDeProducao(),
    freteGratisAcima: db.freteGratisAcima(),
    regrasPagamento: pricing.PAYMENT_RULES,
    categorias: categoriasComContagem(visiveis),
    retirada: String(process.env.RETIRADA_ATIVA || "true").toLowerCase() !== "false",
  };
}

const TIPOS_DO_TOPO = [
  { src: "/img/provisorias/canecas-alca-colorida.jpg", legenda: "Canecas", alt: "Canecas com alça e interior coloridos", link: "/categoria/canecas", titulo: "Canecas com o seu nome", frase: "do jeito que você imaginou", botao: "Criar a minha" },
  { src: "/img/provisorias/xicaras-casamento.jpg", legenda: "Xícaras e kits", alt: "Xícaras de casamento empilhadas", link: "/categoria/xicaras-e-kits", titulo: "Casamentos e padrinhos", frase: "lembrança que fica", botao: "Ver xícaras e kits" },
  { src: "/img/provisorias/garrafa-professores.jpg", legenda: "Garrafas", alt: "Garrafa personalizada com fotos de alunos", link: "/categoria/garrafas-e-termicos", titulo: "Garrafas personalizadas", frase: "para o dia a dia", botao: "Ver garrafas" },
  { src: "/img/provisorias/ipe-amarelo.jpg", legenda: "Ipês Brasília", alt: "Ipê amarelo feito à mão", link: "/categoria/ipes-brasilia", categoria: "ipes-brasilia", molde: "flor", titulo: "Ipês de Brasília", frase: "brasiliense de coração", botao: "Ver coleção" },
  { src: "/img/provisorias/caneca-caixa-presente.jpg", legenda: "Presentes", alt: "Caneca com caixa de presente e laço", link: "/categoria/acessorios-e-embalagens", categoria: "acessorios-e-embalagens", molde: "caixa", titulo: "Presentes prontos", frase: "com laço e cartão", botao: "Ver presentes" },
];

function destaques(disponiveis){
  return TIPOS_DO_TOPO.map(({ categoria, molde, ...destaque }) => {
    if(!molde) return { ...destaque, peca: null };
    const pecas = comCategoria(disponiveis, categoria).filter(({ p }) => p.config.molde === molde).map(({ id, p }) => resumo(id, p));
    if(!pecas.length) return null;
    const comFoto = pecas.find(peca => peca.foto);
    return comFoto ? { ...destaque, src: comFoto.foto, alt: comFoto.nome, peca: null } : { ...destaque, src: null, peca: pecas[0] };
  }).filter(Boolean);
}

const CANECA_DO_BANNER = 2;
const CORES_DO_BANNER = ["rosa", "azul", "verde", "amarelo"];

function canecaDoBanner(disponiveis){
  const principal = disponiveis.find(({ id }) => id === CANECA_DO_BANNER);
  const grupo = principal && principal.p.config.variacoes.find(g => g.previa === "alca");
  const comCor = grupo ? grupo.opcoes.filter(o => o.hex && !o.esgotado) : [];
  if(comCor.length){
    const preferidas = CORES_DO_BANNER.map(id => comCor.find(o => o.id === id)).filter(Boolean);
    const cores = [...new Set([...preferidas, ...comCor])].slice(0, CORES_DO_BANNER.length).map(({ id, nome, hex }) => ({ id, nome, hex }));
    return { produto: resumo(principal.id, principal.p), cores, totalDeCores: comCor.length };
  }
  const outra = disponiveis.map(({ id, p }) => resumo(id, p)).find(r => r.molde === "caneca" && r.recebeNome);
  return outra ? { produto: outra, cores: [], totalDeCores: 0 } : null;
}

function ipesDaHome(disponiveis){
  const ipes = comCategoria(disponiveis, "ipes-brasilia").map(({ id, p }) => resumo(id, p));
  const flor = ipes.find(r => r.molde === "flor");
  const [primeira, ...outras] = ipes.filter(r => r !== flor);
  return [primeira, flor, ...outras].filter(Boolean).slice(0, 3);
}

function pedidosDaHome(disponiveis){
  const peca = (categoria, molde) => {
    const daOcasiao = comCategoria(disponiveis, categoria);
    const achada = daOcasiao.find(({ p }) => p.config.molde === molde) || daOcasiao[0];
    return achada ? resumo(achada.id, achada.p) : null;
  };
  return { casamento: peca("casamento", "xicara"), empresas: peca("empresas", "garrafa") };
}

function comCategoria(visiveis, slug){
  return visiveis.filter(({ p }) => p.config.categorias.includes(slug));
}

const ABAS_POR_TIPO = [
  { id: "canecas", nome: "Canecas" },
  { id: "garrafas-e-termicos", nome: "Garrafas" },
  { id: "xicaras-e-kits", nome: "Xícaras" },
  { id: "vidros-e-copos", nome: "Vidros" },
  { id: "botons", nome: "Botons" },
];

function intercalarPorTipo(lista){
  const filas = new Map();
  for(const item of lista){
    const tipo = item.p.config.categorias[0] || "";
    if(!filas.has(tipo)) filas.set(tipo, []);
    filas.get(tipo).push(item);
  }
  const resultado = [];
  for(let rodada = 0; resultado.length < lista.length; rodada++){
    for(const fila of filas.values()) if(fila[rodada]) resultado.push(fila[rodada]);
  }
  return resultado;
}

function vitrines(visiveis){
  const disponiveis = visiveis.filter(({ p }) => !p.soldOut);
  const comSelo = (selo) => disponiveis.filter(({ p }) => p.badges.includes(selo));
  const personalizaveis = disponiveis.filter(({ p }) => p.config.personalizacao.ativa);
  const maisPedidas = [...comSelo("Mais pedida"), ...intercalarPorTipo(personalizaveis)];
  const unicos = (lista) => {
    const vistos = new Set();
    return lista.filter(({ id }) => (vistos.has(id) ? false : vistos.add(id))).slice(0, NA_VITRINE).map(({ id, p }) => resumo(id, p));
  };
  return [
    { id: "mais-pedidas", nome: "Mais pedidas", produtos: unicos(maisPedidas) },
    ...ABAS_POR_TIPO.map(aba => ({ ...aba, produtos: unicos(comCategoria(disponiveis, aba.id)) })),
  ];
}

const MOLDE_DO_TIPO = { "ipes-brasilia": "flor", "acessorios-e-embalagens": "caixa", "lembrancas": "azulejo" };

function tiposDaHome(visiveis){
  const disponiveis = visiveis.filter(({ p }) => !p.soldOut);
  return categoriasComContagem(visiveis)
    .filter(c => c.grupo === "tipo" && c.quantidade > 0)
    .map(c => {
      const doTipo = disponiveis.filter(({ p }) => p.config.categorias.includes(c.slug) && p.config.molde !== "nenhum");
      const exemplo = doTipo.find(({ p }) => p.config.molde === MOLDE_DO_TIPO[c.slug]) || (c.slug !== "canecas" && doTipo.find(({ p }) => p.config.molde !== "caneca")) || doTipo[0];
      return {
        slug: c.slug,
        nome: c.nome,
        quantidade: c.quantidade,
        exemplo: exemplo ? resumo(exemplo.id, exemplo.p) : null,
      };
    });
}

const CARTOES_DE_AVALIACAO = 6;

function avaliacoesDaHome(){
  const avaliacoes = db.avaliacoesPublicadas(CARTOES_DE_AVALIACAO);
  const sobra = CARTOES_DE_AVALIACAO - avaliacoes.length;
  const depoimentos = sobra > 0 ? db.depoimentosPublicados(sobra) : [];
  const overrides = catalogo.getProductOverridesMap();
  const { total, media } = db.notaMedia();
  return {
    total,
    media: total ? media : 0,
    itens: [
      ...avaliacoes.map(r => ({
        tipo: "avaliacao",
        nota: r.rating,
        texto: r.comment || "",
        quem: [r.customer_first_name, r.customer_city].filter(Boolean).join(" · "),
        produto: catalogo.effectiveProduct(r.product_id, overrides)?.name || "",
        foto: r.photo_id ? `/api/avaliacoes/fotos/${r.photo_id}` : null,
      })),
      ...depoimentos.map(d => ({
        tipo: "depoimento",
        nota: 0,
        texto: d.texto || "",
        quem: [d.cliente_nome, d.cliente_cidade].filter(Boolean).join(" · "),
        origem: d.origem === "instagram" ? "Instagram" : "WhatsApp",
        foto: d.photo_id ? `/api/depoimentos/fotos/${d.photo_id}` : null,
      })),
    ],
  };
}

function paginaInicio(){
  const visiveis = todosVisiveis();
  const disponiveis = visiveis.filter(({ p }) => !p.soldOut);
  return {
    loja: dadosDaLoja(visiveis),
    pagina: {
      tipo: "inicio",
      destaques: destaques(disponiveis),
      canecaDoBanner: canecaDoBanner(disponiveis),
      ocasioes: ocasioesDePresente(disponiveis, resumo),
      tipos: tiposDaHome(visiveis),
      vitrines: vitrines(visiveis),
      ipes: ipesDaHome(disponiveis),
      pedidos: pedidosDaHome(disponiveis),
      avaliacoes: avaliacoesDaHome(),
    },
    caminho: "/",
  };
}

function textoDeBusca(p, rotulos){
  return normalizar([p.name, p.config.medida, p.config.codigo, ...p.config.categorias.map(s => rotulos.get(s) || s)].join(" "));
}

function raizDaPalavra(palavra){
  return palavra.length > 4 ? palavra.replace(/(as|os|es|a|o|e|s)$/, "") : palavra.replace(/s$/, "");
}

function buscar(visiveis, termo){
  const palavras = normalizar(termo).split(/\s+/).filter(Boolean).map(raizDaPalavra);
  if(!palavras.length) return visiveis;
  const rotulos = new Map(catalogo.getAllCategories().map(c => [c.slug, c.label]));
  return visiveis
    .map(item => {
      const texto = textoDeBusca(item.p, rotulos);
      const nome = normalizar(item.p.name);
      if(!palavras.every(pal => texto.includes(pal))) return null;
      const pontos = palavras.reduce((s, pal) => s + (nome.includes(pal) ? 2 : 1), 0) + (item.p.soldOut ? -5 : 0);
      return { ...item, pontos };
    })
    .filter(Boolean)
    .sort((a, b) => b.pontos - a.pontos);
}

function paginaBusca(termo, favoritos){
  const visiveis = todosVisiveis();
  const limpo = String(termo || "").trim().slice(0, 80);
  const achados = favoritos ? [] : buscar(visiveis, limpo);
  return {
    loja: dadosDaLoja(visiveis),
    pagina: { tipo: "busca", termo: limpo, favoritos: Boolean(favoritos), produtos: achados.map(({ id, p }) => resumo(id, p)) },
    caminho: "/busca",
  };
}

function sugestoes(termo, limite){
  const visiveis = todosVisiveis();
  return buscar(visiveis, termo).slice(0, limite).map(({ id, p }) => resumo(id, p));
}

function porIds(ids){
  const pedidos = new Set(ids);
  return todosVisiveis().filter(({ id }) => pedidos.has(id)).map(({ id, p }) => resumo(id, p));
}

const ORDENS = new Set(["destaque", "menor-preco", "maior-preco", "nome"]);
const FAIXA = /^(\d{1,5})-(\d{1,5})?$/;

function paginaCategoria(slug, consulta){
  const visiveis = todosVisiveis();
  const categorias = categoriasComContagem(visiveis);
  const categoria = categorias.find(c => c.slug === slug);
  if(!categoria) return null;
  const filtros = {
    ordem: ORDENS.has(consulta.ordem) ? consulta.ordem : "destaque",
    preco: FAIXA.test(String(consulta.preco || "")) ? String(consulta.preco) : "",
    outra: categorias.some(c => c.slug === consulta.outra && c.grupo !== categoria.grupo) ? String(consulta.outra) : "",
  };
  let lista = comCategoria(visiveis, slug).map(({ id, p }) => resumo(id, p));
  const nestaCategoria = new Set(lista.map(r => r.id));
  const outras = categorias
    .filter(c => c.slug !== slug && c.grupo !== categoria.grupo)
    .map(c => ({ ...c, quantidade: comCategoria(visiveis, c.slug).filter(({ id }) => nestaCategoria.has(id)).length }))
    .filter(c => c.quantidade > 0);
  if(filtros.outra){
    const comOutra = new Set(comCategoria(visiveis, filtros.outra).map(({ id }) => id));
    lista = lista.filter(r => comOutra.has(r.id));
  }
  if(filtros.preco){
    const [, min, max] = FAIXA.exec(filtros.preco);
    lista = lista.filter(r => r.precoMinimo >= Number(min) && (max === undefined || r.precoMinimo <= Number(max)));
  }
  if(filtros.ordem === "menor-preco") lista.sort((a, b) => a.precoMinimo - b.precoMinimo);
  if(filtros.ordem === "maior-preco") lista.sort((a, b) => b.precoMinimo - a.precoMinimo);
  if(filtros.ordem === "nome") lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  if(filtros.ordem === "destaque") lista.sort((a, b) => Number(a.esgotado) - Number(b.esgotado));
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const pagina = Math.min(paginas, Math.max(1, Number.parseInt(consulta.pagina, 10) || 1));
  return {
    loja: dadosDaLoja(visiveis),
    pagina: {
      tipo: "categoria", categoria, filtros, total: lista.length, pagina, paginas,
      produtos: lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA),
      outras,
    },
    caminho: `/categoria/${slug}`,
  };
}

const NOMES_DOS_EXTRAS = ["Tampa de bambu para caneca", "Caixa de presente", "Mini buquê de flores secas", "Caixa de MDF com tampa personalizada"];

function paginaProduto(id){
  const visiveis = todosVisiveis();
  const achado = visiveis.find(item => item.id === id);
  if(!achado) return null;
  const { p } = achado;
  const categorias = catalogo.getAllCategories();
  const principal = categorias.find(c => c.slug === p.config.categorias[0]);
  const extras = NOMES_DOS_EXTRAS
    .map(nome => visiveis.find(item => item.p.name === nome))
    .filter(item => item && item.id !== id)
    .map(({ id: i, p: x }) => resumo(i, x));
  const candidatos = visiveis.filter(item => item.id !== id && !item.p.soldOut);
  const ocasioes = new Set(p.config.categorias.slice(1));
  const mesmoTipo = candidatos.filter(item => item.p.config.categorias[0] === p.config.categorias[0]).slice(0, 2);
  const outrosTipos = intercalarPorTipo(candidatos.filter(item =>
    item.p.config.categorias[0] !== p.config.categorias[0] && item.p.config.categorias.some(c => ocasioes.has(c))
  ));
  const vistos = new Set();
  const relacionados = [...mesmoTipo, ...outrosTipos, ...candidatos]
    .filter(item => (vistos.has(item.id) ? false : vistos.add(item.id)))
    .slice(0, 4)
    .map(({ id: i, p: x }) => resumo(i, x));
  const avaliacoes = db.avaliacoesDoProduto(id, 6);
  return {
    loja: dadosDaLoja(visiveis),
    pagina: {
      tipo: "produto",
      produto: {
        ...resumo(id, p),
        fotos: fotosDaLoja(p),
        descricao: p.description || null,
        config: p.config,
        estampasDisponiveis: estampas.estampasDisponiveis(p.config),
        categoriaPrincipal: principal ? { slug: principal.slug, nome: principal.label } : null,
      },
      extras,
      relacionados,
      avaliacoes: {
        total: avaliacoes.total,
        media: avaliacoes.media,
        itens: avaliacoes.itens.map(r => ({ nota: r.rating, texto: r.comment || "", quem: [r.customer_first_name, r.customer_city].filter(Boolean).join(" · ") })),
      },
    },
    caminho: produtoUrl.caminhoDoProduto(id, p.name),
  };
}

module.exports = { TIPOS_DO_TOPO, paginaInicio, paginaBusca, paginaCategoria, paginaProduto, sugestoes, porIds, resumo, precoMinimo, normalizar };
