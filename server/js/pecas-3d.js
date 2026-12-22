(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ArtePecas3d = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TONS = {
    caneca: {
      branca: "#FFFFFF", rosa: "#F2A7BE", azul: "#1E78C8", clara: "#6EC6EA", marinho: "#1F2E6B", vermelha: "#D7262E", laranja: "#F07A22",
      vinho: "#6E1F2E", preta: "#1E1E1E", amarela: "#F6CF2E", verde: "#1E7A3E", limao: "#9ACD32", dourada: "#C9A24B", roxa: "#6B3F8F",
    },
    cheia: { verde: "#7FB59A", amarela: "#EFD27A", rosa: "#ECBCC0", azul: "#A9CFE6", agua: "#A8DCCB", prata: "#C9CDD2" },
    xicara: { creme: "#F3EEE4", branca: "#FFFFFF", marrom: "#8A6A55", preta: "#2A2827", verde: "#B9D3B4", rosa: "#F0CFCF" },
    garrafa: { inox: "#C9CDD2", branca: "#F4F4F2", rosa: "#E7B9C1", dourada: "#D8B868", azul: "#7FA9D6", verde: "#8FBF9A" },
  };
  const COPOS = ["mason", "chopp", "cerveja", "whisky"];
  const nomeDoTom = (familia, tom) => (familia === "xicara" && tom === "creme" ? "xicara" : `${familia}-${tom}`);

  const PECAS_3D = [
    ...Object.entries(TONS).flatMap(([familia, tons]) => Object.keys(tons).map(tom => nomeDoTom(familia, tom))),
    "caneca-coracao", "torre", "vidro", "copo", ...COPOS, "termico", "azulejo", "botton", "chaveiro", "placa", "mdf", "presente", "buque", "ipe-amarelo", "ipe-rosa",
  ];
  const PECAS_COM_VERSO = PECAS_3D.filter(p => /^(caneca|cheia|xicara|torre|vidro|mason|chopp)/.test(p));

  const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

  function tomMaisProximo(familia, hex) {
    const cor = rgb(hex);
    const distancia = (outro) => rgb(outro).reduce((s, v, i) => s + (v - cor[i]) ** 2, 0);
    const [tom] = Object.entries(TONS[familia]).reduce((a, b) => (distancia(b[1]) < distancia(a[1]) ? b : a));
    return nomeDoTom(familia, tom);
  }

  function clara(hex) {
    return Math.min(...rgb(hex)) >= 222;
  }

  function escura(hex) {
    return Math.max(...rgb(hex)) < 70;
  }

  function pecaEm3d({ nome, molde, formato, corPeca, corAlca }) {
    const peca = corPeca || "#FFFFFF";
    const alca = corAlca || peca;
    if (molde === "caneca") {
      if (/^caneca de vidro/i.test(nome)) return "vidro";
      if (escura(peca)) return "caneca-preta";
      if (!clara(peca)) return tomMaisProximo("cheia", peca);
      if (formato === "coracao") return "caneca-coracao";
      return clara(alca) ? "caneca-branca" : tomMaisProximo("caneca", alca);
    }
    if (molde === "xicara") return /^torre/i.test(nome) ? "torre" : tomMaisProximo("xicara", peca);
    if (molde === "garrafa") return formato === "copo-termico" ? "termico" : tomMaisProximo("garrafa", peca);
    if (molde === "copo") return COPOS.includes(formato) ? formato : "copo";
    if (molde === "azulejo") return "azulejo";
    if (molde === "botton") return formato === "quadrado" ? "chaveiro" : "botton";
    if (molde === "plano") return "placa";
    if (molde === "caixa") return /presente/i.test(nome) ? "presente" : "mdf";
    if (molde === "flor") return /ip[êe]/i.test(nome) ? "ipe-amarelo" : "buque";
    return null;
  }

  return { PECAS_3D, PECAS_COM_VERSO, pecaEm3d };
});
