const { PECAS_3D } = require("../js/pecas-3d.js");

const PECAS_DO_BANNER = {
  rosa: [
    { peca: "caneca-amarela", larga: [0.555, 0.8, -0.35], estreita: [0.53, 0.37, -0.3] },
    { peca: "caneca-rosa", larga: [0.695, 1.02, 0.1], estreita: [0.785, 0.55, 0.1] },
  ],
  creme: [
    { peca: "presente", estreita: [0.2, 0.36, -0.25] },
    { peca: "torre", larga: [0.56, 0.98, -0.3], estreita: [0.55, 0.46, -0.3] },
    { peca: "xicara", larga: [0.71, 0.92, 0.25], estreita: [0.8, 0.46, 0.2] },
  ],
  salvia: [
    { peca: "termico", estreita: [0.21, 0.36, -0.25] },
    { peca: "garrafa-inox", larga: [0.54, 1, 0], estreita: [0.5, 0.42, -0.1] },
    { peca: "garrafa-rosa", larga: [0.65, 1, -0.35], estreita: [0.665, 0.42, -0.3] },
    { peca: "copo", larga: [0.75, 0.95, 0.2], estreita: [0.85, 0.42, 0.15] },
  ],
  azul: [
    { peca: "ipe-amarelo", estreita: [0.2, 0.34, -0.45] },
    { peca: "ipe-rosa", larga: [0.555, 0.82, -0.35], estreita: [0.5, 0.4, -0.3] },
    { peca: "ipe-amarelo", larga: [0.7, 1.02, 0.05], estreita: [0.77, 0.56, 0.05] },
  ],
  caramelo: [
    { peca: "azulejo", estreita: [0.2, 0.42, -0.25] },
    { peca: "buque", larga: [0.525, 0.98, -0.6], estreita: [0.47, 0.44, -0.5] },
    { peca: "presente", larga: [0.56, 0.86, 0.1], estreita: [0.5, 0.38, 0.1] },
    { peca: "coracao-vermelha", larga: [0.688, 0.88, 0.1], estreita: [0.77, 0.48, 0.1] },
  ],
};

const DA_FRENTE = PECAS_DO_BANNER.rosa.at(-1).peca;
const OUTRAS_CORES = PECAS_3D.filter(p => p.startsWith("caneca-") && ![DA_FRENTE, "caneca-preta", "caneca-magenta"].includes(p));

const CENAS_DO_BANNER = [["bannerD", "larga"], ["bannerC", "estreita"]].flatMap(([vista, lugar]) =>
  Object.entries(PECAS_DO_BANNER).flatMap(([parede, pecas]) =>
    [null, ...(parede === "rosa" ? OUTRAS_CORES : [])].map(cor => ({
      nome: [vista, parede, cor].filter(Boolean).join("_"),
      pecas: pecas.filter(p => p[lugar]).map((p, i, visiveis) => [cor && i === visiveis.length - 1 ? cor : p.peca, ...p[lugar]]),
    }))));

module.exports = { PECAS_DO_BANNER, CENAS_DO_BANNER };
