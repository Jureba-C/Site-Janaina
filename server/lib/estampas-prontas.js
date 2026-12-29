const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const db = require("./db");

const PONTOS_POR_MM = 300 / 25.4;
const CREME = "#F7F2EA";
const BRANCO = "#FFFFFF";
const FORMATOS = {
  caneca: { largura: 240, altura: 95, moldes: ["caneca", "xicara"], sufixo: "" },
  garrafa: { largura: 200, altura: 150, moldes: ["garrafa"], sufixo: "-garrafa" },
  plana: { largura: 165, altura: 150, moldes: ["azulejo", "botton", "plano", "caixa"], sufixo: "-plana" },
};
const CATEDRAL = "M4 74h142M48 74c4-22 12-44 27-66M102 74c-4-22-12-44-27-66M58 74c3-20 8-42 17-66M92 74c-3-20-8-42-17-66M68 74c2-20 4-42 7-66M82 74c-2-20-4-42-7-66M75 8V2M72 5h6M14 74V54h10v20M118 74V44h4v30M126 74V44h4v30M116 44h16";
const CORACAO = "M0 8.500C-8 2.500-10-1.500-10-4.500a5 5 0 0 1 10-1.500a5 5 0 0 1 10 1.500C10-1.500 8 2.500 0 8.500Z";

const fundo = (f, cor) => `<rect width="${f.largura}" height="${f.altura}" fill="${cor}"/>`;
const repetir = (n, desenhar) => Array.from({ length: n }, (_, i) => desenhar(i)).join("");

function azulejos(f, [a, b, c], cor, lado) {
  let semente = 11;
  const sorte = n => Math.floor(((semente = (semente * 16807) % 2147483647) / 2147483647) * n);
  const colunas = Math.round(f.largura / lado), l = f.largura / colunas, linhas = Math.ceil(f.altura / l - 0.05), topo = (f.altura - linhas * l) / 2;
  const formas = [
    tinta => `<path d="M0 0H${l}A${l} ${l} 0 0 1 0 ${l}Z" fill="${tinta}"/>`,
    tinta => `<path d="M0 0A${l} ${l} 0 0 1 ${l} ${l}A${l} ${l} 0 0 1 0 0Z" fill="${tinta}"/>`,
    tinta => `<rect width="${l}" height="${l}" fill="${tinta}"/><circle cx="${l / 2}" cy="${l / 2}" r="${l * 0.27}" fill="${cor}"/>`,
    tinta => `<rect width="${l}" height="${l}" fill="${tinta}"/><path d="M0 0H${l}A${l} ${l} 0 0 1 0 ${l}Z" fill="${tinta === c ? a : c}"/>`,
    tinta => `<path d="M0 0H${l}A${l / 2} ${l / 2} 0 0 1 0 0ZM0 ${l}H${l}A${l / 2} ${l / 2} 0 0 0 0 ${l}Z" fill="${tinta}"/>`,
  ];
  return fundo(f, cor) + repetir(colunas * linhas, i => {
    const x = (i % colunas) * l, y = topo + Math.floor(i / colunas) * l;
    return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${sorte(4) * 90} ${l / 2} ${l / 2})">${formas[sorte(5)]([a, b, a, c][sorte(4)])}</g>`;
  });
}

function comMoldura(f, desenho, cor, traco, folga) {
  if (f !== FORMATOS.plana) return desenho;
  const caixa = (recuo, extra) => `<rect x="${folga + recuo}" y="${folga + recuo}" width="${f.largura - 2 * (folga + recuo)}" height="${f.altura - 2 * (folga + recuo)}" ${extra}/>`;
  return desenho + caixa(0, `fill="${cor}"`) + caixa(4, `fill="none" stroke="${traco}" stroke-width="1.1"`);
}

const onda = (f, y, amplitude, ciclos, fase, cor, paraCima = false) => {
  const pontos = Array.from({ length: 121 }, (_, i) => `${((i / 120) * f.largura).toFixed(2)} ${(y + amplitude * Math.sin((i / 120) * ciclos * 2 * Math.PI + fase)).toFixed(2)}`);
  return `<path d="M0 ${paraCima ? 0 : f.altura}L${pontos.join("L")}L${f.largura} ${paraCima ? 0 : f.altura}Z" fill="${cor}"/>`;
};

function ondas(f, [base, clara, escura, realce]) {
  const h = f.altura, ciclos = f === FORMATOS.plana ? 1 : 2, a = h * 0.045;
  return fundo(f, base)
    + onda(f, h * 0.24, a, ciclos, 0.6, realce, true) + onda(f, h * 0.215, a, ciclos, 0.6, clara, true) + onda(f, h * 0.13, a, ciclos, 2.2, escura, true)
    + onda(f, h * 0.74, a, ciclos, 3.4, clara) + onda(f, h * 0.82, a, ciclos, 4.8, realce) + onda(f, h * 0.845, a, ciclos, 4.8, escura);
}

function listras(f, cor) {
  const n = Math.round(f.largura / 16), passo = f.largura / n;
  return fundo(f, BRANCO) + repetir(n, i => `<rect x="${(i * passo + passo * 0.2).toFixed(2)}" width="${(passo * 0.42).toFixed(2)}" height="${f.altura}" fill="${cor}"/><rect x="${(i * passo + passo * 0.78).toFixed(2)}" width="${(passo * 0.07).toFixed(2)}" height="${f.altura}" fill="${cor}"/>`);
}

function coracoes(f, cor, claro) {
  const colunas = Math.round(f.largura / 17), passo = f.largura / colunas, linhas = Math.ceil(f.altura / 15) + 1;
  return fundo(f, BRANCO) + repetir((colunas + 1) * linhas, i => {
    const coluna = i % (colunas + 1), linha = Math.floor(i / (colunas + 1)), tipo = (coluna % colunas + linha) % 3;
    const x = (coluna + (linha % 2 ? 0.5 : 0)) * passo, y = linha * 15 + 2;
    return `<path transform="translate(${x.toFixed(2)} ${y}) scale(${tipo ? 0.56 : 0.72})" d="${CORACAO}" fill="${tipo === 2 ? "none" : tipo ? claro : cor}" stroke="${tipo === 1 ? claro : cor}" stroke-width="1.7"/>`;
  });
}

function sol(f) {
  const h = f.altura, n = Math.round(f.largura / (h * 0.46)), passo = f.largura / n, r = Math.min(passo * 0.5, h * 0.27);
  const leque = (x, y, vira) => `<g transform="translate(${x.toFixed(2)} ${y}) scale(1 ${vira})">${[["#D8512B", 1], ["#FFF4D6", 0.76], ["#E8742C", 0.54], ["#F7C63B", 0.27]].map(([cor, k]) => `<circle r="${(r * k).toFixed(2)}" fill="${cor}"/>`).join("")}</g>`;
  return fundo(f, "#F7C63B") + repetir(n, i => leque((i + 0.5) * passo, h, 1) + leque((i + 0.5) * passo, 0, 1)) + repetir(n, i => `<circle cx="${(i * passo).toFixed(2)}" cy="${h * 0.22}" r="${h * 0.028}" fill="#D8512B"/><circle cx="${(i * passo).toFixed(2)}" cy="${h * 0.78}" r="${h * 0.028}" fill="#D8512B"/>`) + `<circle cx="${f.largura}" cy="${h * 0.22}" r="${h * 0.028}" fill="#D8512B"/><circle cx="${f.largura}" cy="${h * 0.78}" r="${h * 0.028}" fill="#D8512B"/>`;
}

function faixa(f, cor, realce) {
  const h = f.altura, n = Math.round(f.largura / 8), passo = f.largura / n;
  const borda = y => `<rect y="${h * y - 0.7}" width="${f.largura}" height="1.4" fill="${BRANCO}"/>`;
  const dentes = (y, vira) => `<g transform="translate(0 ${h * y}) scale(1 ${vira})">${repetir(n, i => `<path d="M${(i * passo).toFixed(2)} 0h${passo.toFixed(2)}l${(-passo / 2).toFixed(2)} ${(passo * 0.8).toFixed(2)}Z" fill="${i % 2 ? realce : BRANCO}"/>`)}</g>`;
  return fundo(f, cor) + borda(0.235) + dentes(0.17, -1) + borda(0.2) + borda(0.765) + borda(0.8) + dentes(0.83, 1);
}

function corrida(f) {
  const { largura: w, altura: h } = f;
  const tira = (cor, y, a) => `<path d="M0 ${h * y}${repetir(4, i => `L${(w * (i + 0.8)) / 4} ${h * (y - 0.09)}L${(w * (i + 1)) / 4} ${h * y}`)}V${h * (y + a)}${repetir(4, i => `L${(w * (3.8 - i)) / 4} ${h * (y + a - 0.09)}L${(w * (3 - i)) / 4} ${h * (y + a)}`)}Z" fill="${cor}"/>`;
  return fundo(f, "#17336B") + tira("#2F7BD9", -0.02, 0.17) + tira("#F4B62C", 0.2, 0.035) + tira("#F4B62C", 0.83, 0.035) + tira("#2F7BD9", 0.91, 0.3);
}

function brasilia(f) {
  const n = Math.round(f.largura / 48), passo = f.largura / n, h = f.altura, e = passo / 165;
  const fila = y => repetir(n, i => `<g transform="translate(${(i * passo + passo * 0.045).toFixed(2)} ${y.toFixed(2)}) scale(${e.toFixed(4)})" fill="none" stroke="${BRANCO}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${CATEDRAL}"/></g>`);
  return fundo(f, "#1E6B4A") + `<rect y="${h * 0.9}" width="${f.largura}" height="${h * 0.1}" fill="#F2B632"/>` + fila(h * 0.89 - 74 * e) + `<rect width="${f.largura}" height="${h * 0.07}" fill="#F2B632"/>`;
}

const QUENTES = ["#171717", "#C75B24", "#E9A53A"], AZUIS = ["#2F62B5", "#17336B", "#F0B43A"];
const TONS_DAS_ONDAS = {
  verde: ["#1E6B4A", "#2F8C63", "#134A33", "#F2C14E"],
  terracota: ["#C9521C", "#E27A45", "#8F3510", "#FFE3C2"],
  marinho: ["#17336B", "#2F5FB0", "#0D2049", "#F4B62C"],
  azul: ["#2F62B5", "#6A97DC", "#1C4080", "#FFE08A"],
  vermelha: ["#B93230", "#DB6560", "#7E1C1D", "#FFD9C9"],
};

const DESENHOS = [
  { id: "mosaico", nome: "Mosaico", colecao: "Mosaicos", fundo: BRANCO, em: ["caneca", "garrafa", "plana"], desenhar: f => comMoldura(f, azulejos(f, QUENTES, CREME, 24), BRANCO, "#C75B24", 27) },
  { id: "ladrilho", nome: "Ladrilho azul", colecao: "Mosaicos", fundo: BRANCO, em: ["caneca", "garrafa", "plana"], desenhar: f => comMoldura(f, azulejos(f, AZUIS, CREME, 24), BRANCO, "#2F62B5", 27) },
  { id: "listras-terracota", nome: "Listras terracota", colecao: "Listras", fundo: BRANCO, em: ["caneca", "plana"], desenhar: f => listras(f, "#D9591F") },
  { id: "listras-verdes", nome: "Listras verdes", colecao: "Listras", fundo: BRANCO, em: ["caneca", "plana"], desenhar: f => listras(f, "#2E7F55") },
  { id: "listras-turquesa", nome: "Listras turquesa", colecao: "Listras", fundo: BRANCO, em: ["caneca", "plana"], desenhar: f => listras(f, "#2597A0") },
  { id: "coracoes", nome: "Corações", colecao: "Corações", fundo: BRANCO, em: ["caneca", "garrafa", "plana"], desenhar: f => coracoes(f, "#C23A36", "#F0A59C") },
  { id: "sol", nome: "Sol", colecao: "Cores", fundo: "#F7C63B", em: ["caneca", "garrafa", "plana"], desenhar: sol },
  { id: "faixa-verde", nome: "Faixa verde", colecao: "Cores", fundo: "#1E6B4A", em: ["caneca"], desenhar: f => faixa(f, "#1E6B4A", "#F2C14E") },
  { id: "faixa-vermelha", nome: "Faixa vermelha", colecao: "Cores", fundo: "#B93230", em: ["caneca", "garrafa"], desenhar: f => faixa(f, "#B93230", "#F2C14E") },
  ...Object.entries(TONS_DAS_ONDAS).map(([tom, cores]) => ({ id: `ondas-${tom}`, nome: tom === "verde" || tom === "vermelha" ? `Ondas ${tom}s` : tom === "azul" ? "Ondas azuis" : `Ondas ${tom}`, colecao: "Ondas", fundo: cores[0], em: ["caneca", "garrafa", "plana"], desenhar: f => ondas(f, cores) })),
  { id: "corrida", nome: "Corrida", colecao: "Esporte", fundo: "#17336B", em: ["caneca", "garrafa"], desenhar: corrida },
  { id: "brasilia-verde", nome: "Catedral verde", colecao: "Brasília", fundo: "#1E6B4A", em: ["caneca"], desenhar: brasilia },
];

const PRONTAS = DESENHOS.flatMap(({ em, id, desenhar, ...dados }) => em.map(formato => {
  const f = FORMATOS[formato];
  return { ...dados, id: `${id}${f.sufixo}`, moldes: f.moldes, formato, svg: () => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(f.largura * PONTOS_POR_MM)}" height="${Math.round(f.altura * PONTOS_POR_MM)}" viewBox="0 0 ${f.largura} ${f.altura}">${desenhar(f)}</svg>` };
}));

const gerarPng = pronta => sharp(Buffer.from(pronta.svg())).png({ palette: true, colours: 64 }).toBuffer();

const PASTA = path.join(__dirname, "estampas-prontas");
const arquivoDaPronta = (id, extensao) => path.join(PASTA, `${id}.${extensao}`);
const assinatura = pronta => crypto.createHash("sha256").update(pronta.svg()).digest("hex").slice(0, 16);

function semearEstampasProntas() {
  if (db.lerEstado("estampas_prontas_semeadas")) return 0;
  let novas = 0;
  for (const { id, nome, colecao, fundo: cor, moldes, formato } of PRONTAS) {
    if (db.lerEstampa(id)) continue;
    const { largura, altura } = FORMATOS[formato];
    const [original, textura, miniatura] = ["png", "jpg", "webp"].map(extensao => fs.readFileSync(arquivoDaPronta(id, extensao)));
    db.inserirEstampa({ id, nome, colecao, fundo: cor, moldes, largura: Math.round(largura * PONTOS_POR_MM), altura: Math.round(altura * PONTOS_POR_MM), originalMime: "image/png", original, textura, miniatura });
    novas++;
  }
  db.gravarEstado("estampas_prontas_semeadas", "1");
  return novas;
}

module.exports = { semearEstampasProntas, gerarPng, arquivoDaPronta, assinatura, PASTA, PRONTAS };
