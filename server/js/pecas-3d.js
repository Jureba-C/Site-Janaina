(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ArtePecas3d = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TONS = {
    caneca: {
      branca: "#FFFFFF", rosa: "#F2A7BE", azul: "#1E78C8", clara: "#6EC6EA", marinho: "#1F2E6B", vermelha: "#D7262E", laranja: "#F07A22",
      vinho: "#6E1F2E", alcapreta: "#1E1E1E", amarela: "#F6CF2E", verde: "#1E7A3E", limao: "#9ACD32", dourada: "#C9A24B", roxa: "#6B3F8F", magenta: "#A8328F",
    },
    coracao: { branca: "#FFFFFF", vermelha: "#C4242C", azul: "#2A9FD6", lilas: "#B79CD9", amarela: "#F6CF2E", preta: "#1E1E1E" },
    "colher-conica": { laranja: "#EE7623", amarela: "#EFCB45", vinho: "#A31F3A", azul: "#1F4A8C", preta: "#1E1E1E" },
    "colher-reta": { azul: "#1F8DB8", amarela: "#EFCB45", verde: "#7FC07F", laranja: "#EE7623", vermelha: "#D3202F", rosa: "#DE8DB4" },
    "colher-magica": { laranja: "#F58A1F", verde: "#5BB52A", azul: "#1D49B0", vermelha: "#D0141E", rosa: "#EC86AC", amarela: "#F8C81E" },
    "colher-quente": { laranja: "#F58A1F", verde: "#5BB52A", azul: "#1D49B0", vermelha: "#D0141E", rosa: "#EC86AC", amarela: "#F8C81E" },
    silicone: { azul: "#33239A", cinza: "#6F757D", turquesa: "#4597AE", preta: "#1E1E1E" },
    glow: { prata: "#C4C8CC", dourada: "#B98A45", azul: "#3E93C6" },
    faixa: { roxa: "#9A5BB5", turquesa: "#2DB3B5", dourada: "#C2A03C" },
    perolada: { prata: "#B9BCC0", dourada: "#E2B450", rosa: "#E9A3BB" },
    cheia: { verde: "#7FB59A", amarela: "#EFD27A", rosa: "#ECBCC0", azul: "#A9CFE6", agua: "#A8DCCB", prata: "#C9CDD2" },
    imperial: { verde: "#1E7A3E", vermelha: "#D7262E", azul: "#1E78C8", amarela: "#F6CF2E" },
    esmaltada: { verde: "#A9CB66", amarela: "#EFD27A", rosa: "#C07C6B" },
    xicara: { creme: "#F3EEE4", branca: "#FFFFFF", marrom: "#8A6A55", preta: "#2A2827", verde: "#B9D3B4", rosa: "#F0CFCF" },
    petit: { marrom: "#8A6A55", verde: "#B9D3B4", rosa: "#F0CFCF" },
    garrafa: { inox: "#C9CDD2", rosa: "#E7B9C1" },
    termica: { prata: "#C9CDD2", branca: "#F4F4F2" },
    glitter: { dourada: "#D8B868", rosa: "#EDB3C3", prata: "#C9CDD2" },
    grande: { rosa: "#F0CFCF", branca: "#F4F4F2" },
    ipe: { amarelo: "#F2C230", roxo: "#6A48D0", rosa: "#E8488C" },
    difusor: { azul: "#7FA9D6", dourado: "#D8B868", verde: "#8FBF9A" },
  };
  const nomeDoTom = (familia, tom) => (familia === "xicara" && tom === "creme" ? "xicara" : `${familia === "petit" ? "xicara" : familia}-${tom}`);

  const COM_COR_EXATA = [...new Set(Object.keys(TONS).map(familia => (familia === "petit" ? "xicara" : familia)))].filter(familia => familia !== "ipe");

  const PECAS_3D = [...new Set([
    ...COM_COR_EXATA.flatMap(familia => [`${familia}-base`, `${familia}-breu`]),
    ...Object.entries(TONS).flatMap(([familia, tons]) => Object.keys(tons).map(tom => nomeDoTom(familia, tom))),
    "caneca-preta", "mini", "perla", "silicone-coracao",
    "magica", "neon", "espelhada", "tigela", "vidro", "vidro-coracao", "vidro-jateado",
    "xicara-ipe", "xicara-mini", "xicara-expresso", "xicara-completa", "torre", "torre-4",
    "mason", "copo", "copo-transparente", "chopp", "cerveja", "cerveja-transparente", "whisky",
    "bicos", "basica", "esportiva", "mosquetao", "compacta", "infantil", "bambu", "celular", "termico", "inox",
    "azulejo", "botton", "abridor", "chaveiro", "chaveiro-borla", "presente", "buque", "ipe-amarelo", "ipe-rosa", "ipe-roxo",
    "espelho", "potinho", "quebra-24", "quebra-48", "quebra-60", "mousepad-retangular", "mousepad-apoio", "mousepad-ergonomico", "toalhinha", "mascara", "polaroid",
    "suporte", "suporte-buque", "borlas", "tampa", "pires", "coador-madeira", "coador-metal", "infusor", "cesta", "aberta", "caixinha",
  ])];
  const PECAS_COM_VERSO = PECAS_3D.filter(p => /^(caneca|coracao|cheia|imperial|esmaltada|mini|perla|colher|silicone|magica|glow|faixa|perolada|neon|espelhada|tigela|xicara|torre|vidro|mason|chopp|termico|inox)/.test(p));

  const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

  function tomMaisProximo(familia, hex) {
    const cor = rgb(hex);
    const distancia = (outro) => rgb(outro).reduce((s, v, i) => s + (v - cor[i]) ** 2, 0);
    const [tom] = Object.entries(TONS[familia]).reduce((a, b) => (distancia(b[1]) < distancia(a[1]) ? b : a));
    if (familia === "ipe" || TONS[familia][tom].toLowerCase() === hex.toLowerCase()) return nomeDoTom(familia, tom);
    return `${nomeDoTom(familia, "base")}~${hex.slice(1).toLowerCase()}`;
  }

  function clara(hex) {
    return Math.min(...rgb(hex)) >= 222;
  }

  function escura(hex) {
    return Math.max(...rgb(hex)) < 70;
  }

  const FORMATOS = {
    caneca: {
      mini: () => "mini",
      imperial: ({ alca }) => tomMaisProximo("imperial", alca),
      "perla-quadrada": () => "perla",
      esmaltada: ({ peca }) => tomMaisProximo("esmaltada", peca),
      colher: ({ modelo, alca, magica, fria }) => tomMaisProximo(fria ? "colher-magica" : magica ? "colher-quente" : modelo === "reta" ? "colher-reta" : "colher-conica", alca),
      silicone: ({ modelo, alca }) => (modelo === "coracao" ? "silicone-coracao" : tomMaisProximo("silicone", alca)),
      coracao: ({ alca }) => tomMaisProximo("coracao", alca),
      glow: ({ peca }) => tomMaisProximo("glow", peca),
      faixa: ({ alca }) => tomMaisProximo("faixa", alca),
      perolada: ({ peca }) => tomMaisProximo("perolada", peca),
      neon: () => "neon",
      espelhada: () => "espelhada",
      tigela: () => "tigela",
      vidro: ({ modelo }) => (/coracao/.test(modelo) ? "vidro-coracao" : /jateada/.test(modelo) ? "vidro-jateado" : "vidro"),
      inox: () => "inox",
    },
    xicara: {
      ipe: () => "xicara-ipe",
      torre: ({ modelo }) => (/4/.test(modelo) ? "torre-4" : "torre"),
      kit: ({ modelo }) => (/^expresso/.test(modelo) ? "xicara-expresso" : /^duplo/.test(modelo) ? "xicara-branca" : /^completo/.test(modelo) ? "xicara-completa" : "xicara-mini"),
      magica: ({ fria }) => (fria ? "xicara-preta" : "xicara-expresso"),
      petit: ({ alca }) => tomMaisProximo("petit", alca),
    },
    copo: {
      mason: () => "mason",
      chopp: () => "chopp",
      whisky: () => "whisky",
      jateado: () => "copo",
      cerveja: ({ modelo }) => (modelo === "transparente" ? "cerveja-transparente" : "cerveja"),
    },
    garrafa: {
      bicos: () => "bicos", basica: () => "basica", esportiva: () => "esportiva", mosquetao: () => "mosquetao", compacta: () => "compacta",
      infantil: () => "infantil", bambu: () => "bambu", celular: () => "celular", "copo-termico": () => "termico",
      termica: ({ peca }) => tomMaisProximo("termica", peca),
      glitter: ({ peca }) => tomMaisProximo("glitter", peca),
      grande: ({ peca }) => tomMaisProximo("grande", peca),
      difusor: ({ alca }) => tomMaisProximo("difusor", alca),
    },
    botton: { quadrado: ({ modelo }) => (modelo === "com-tessel" ? "chaveiro-borla" : "chaveiro"), abridor: () => "abridor" },
    caixa: { pote: () => "potinho", aberta: () => "aberta", caixinha: () => "caixinha" },
    flor: { ipe: ({ peca }) => tomMaisProximo("ipe", peca) },
    plano: {
      espelho: () => "espelho", toalhinha: () => "toalhinha", mascara: () => "mascara", polaroid: () => "polaroid", cesta: () => "cesta",
      quebra: ({ modelo }) => `quebra-${parseInt(modelo, 10) || 24}`,
      mousepad: ({ modelo }) => `mousepad-${{ "com-apoio": "apoio", ergonomico: "ergonomico" }[modelo] || "retangular"}`,
      suporte: () => "suporte", "suporte-buque": () => "suporte-buque", borlas: () => "borlas", tampa: () => "tampa", pires: () => "pires", infusor: () => "infusor",
      coador: ({ modelo }) => (modelo === "todo-de-metal" ? "coador-metal" : "coador-madeira"),
    },
  };

  function pecaEm3d({ nome, molde, formato, corPeca, corAlca, magica = false, modelo = "" }) {
    const peca = corPeca || "#FFFFFF";
    const alca = corAlca || peca;
    const doFormato = FORMATOS[molde]?.[formato];
    if (doFormato) return doFormato({ peca, alca, modelo, magica, fria: magica && escura(peca) });
    if (molde === "caneca") {
      if (escura(peca)) return magica ? "magica" : "caneca-preta";
      if (!clara(peca)) return tomMaisProximo("cheia", peca);
      return clara(alca) ? "caneca-branca" : tomMaisProximo("caneca", alca);
    }
    if (molde === "xicara") return tomMaisProximo("xicara", peca);
    if (molde === "garrafa") return tomMaisProximo("garrafa", peca);
    if (molde === "copo") return "copo-transparente";
    if (molde === "azulejo") return "azulejo";
    if (molde === "botton") return "botton";
    if (molde === "caixa") return /presente/i.test(nome) ? "caixinha" : "aberta";
    if (molde === "flor") return /ip[êe]/i.test(nome) ? "ipe-amarelo" : "buque";
    return null;
  }

  const VERSAO_DAS_FOTOS = 14;
  const enderecoDaFoto = (pasta, nome) => `/img/${pasta}/${nome}.webp?v=${VERSAO_DAS_FOTOS}`;

  const semCor = (peca) => peca.split("~")[0];

  return { PECAS_3D, PECAS_COM_VERSO, COM_COR_EXATA, semCor, pecaEm3d, enderecoDaFoto };
});
