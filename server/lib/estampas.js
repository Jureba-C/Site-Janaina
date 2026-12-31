const crypto = require("node:crypto");
const sharp = require("sharp");
const db = require("./db");
const regras = require("../js/regras-produto.js");

const FORMATOS_ACEITOS = new Set(["jpeg", "png", "webp", "tiff"]);
const LIMITE_BYTES = 30 * 1024 * 1024;
const LIMITE_PIXELS = 120000000;
const LARGURA_TEXTURA = 2048;
const LARGURA_DA_LOJA = 1024;
const LARGURA_LEVE = 480;

const PONTOS_POR_MM = 300 / 25.4;
const TAMANHOS_IDEAIS = Object.fromEntries(regras.MOLDES_COM_ESTAMPA.map(molde => {
  const m = regras.MEDIDAS_DO_MOLDE[molde];
  return [molde, { mm: [m.largura, m.altura], px: [Math.round(m.largura * PONTOS_POR_MM), Math.round(m.altura * PONTOS_POR_MM)] }];
}));

async function prepararImagens(buffer) {
  let meta;
  try {
    meta = await sharp(buffer, { failOn: "error", limitInputPixels: LIMITE_PIXELS }).metadata();
  } catch {
    throw { status: 415, message: "Esse arquivo não é uma imagem que a gente consiga abrir. Envie PNG ou JPG." };
  }
  if (!FORMATOS_ACEITOS.has(meta.format)) throw { status: 415, message: "Formato não aceito. Envie PNG, JPG, WEBP ou TIFF." };
  if (!meta.width || !meta.height || meta.width < 600 || meta.height < 250) {
    throw { status: 415, message: "Imagem pequena demais para estampa. Use pelo menos 2835 × 1122 px na caneca." };
  }
  const girada = sharp(buffer, { limitInputPixels: LIMITE_PIXELS }).rotate();
  const original = meta.format === "jpeg" || meta.format === "png"
    ? { mime: `image/${meta.format}`, data: buffer }
    : { mime: "image/png", data: await girada.clone().png().toBuffer() };
  const textura = await girada.clone()
    .resize({ width: LARGURA_TEXTURA, withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
  const miniatura = await girada.clone()
    .resize({ width: 360, height: 240, fit: "cover" })
    .flatten({ background: "#ffffff" })
    .webp({ quality: 80 })
    .toBuffer();
  const vira = (meta.orientation || 1) >= 5;
  return {
    largura: vira ? meta.height : meta.width,
    altura: vira ? meta.width : meta.height,
    originalMime: original.mime,
    original: original.data,
    textura,
    miniatura,
  };
}

function novoId(nome) {
  const base = String(nome || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 30) || "estampa";
  return `${base}-${crypto.randomBytes(3).toString("hex")}`;
}

function estampaPublica(e) {
  const versao = e.updated_at || 0;
  return {
    id: e.id,
    nome: String(e.nome).replace(/\s*\(exemplo\)\s*$/i, ""),
    colecao: e.colecao,
    preco: Number(e.preco) || 0,
    proporcao: e.largura && e.altura ? Math.round((e.largura / e.altura) * 1000) / 1000 : 2.105,
    fundo: e.fundo || null,
    miniatura: `/api/estampas/${e.id}/miniatura?v=${versao}`,
    textura: `/api/estampas/${e.id}/textura?v=${versao}&w=${LARGURA_DA_LOJA}`,
    leve: `/api/estampas/${e.id}/textura?v=${versao}&w=${LARGURA_LEVE}`,
  };
}

function estampasDisponiveis(config) {
  if (!config || !config.estampas || !config.estampas.ativa) return [];
  const ativas = db.listarEstampas().filter(e => e.ativa && (!e.moldes.length || e.moldes.includes(config.molde)));
  const ids = config.estampas.ids || [];
  const lista = ids.length ? ids.map(id => ativas.find(e => e.id === id)).filter(Boolean) : ativas;
  return lista.map(estampaPublica);
}

function comEstampas(produto) {
  if (!produto) return produto;
  return { ...produto, estampasDisponiveis: estampasDisponiveis(produto.config) };
}

function estampaEscolhida(produto, escolhas) {
  const id = escolhas?.personalizacao?.estampa;
  return (id && produto.estampasDisponiveis.find(e => e.id === id)) || null;
}

function comTexturasDentro(svg) {
  return svg.replace(/\/api\/estampas\/([\w-]+)\/textura[^"]*/g, (_, id) => {
    const imagem = db.imagemDaEstampa(id, "textura");
    return imagem ? `data:${imagem.mime};base64,${Buffer.from(imagem.data).toString("base64")}` : "";
  });
}

module.exports = {
  estampaEscolhida,
  comTexturasDentro,
  LIMITE_BYTES, TAMANHOS_IDEAIS, LARGURA_DA_LOJA, LARGURA_LEVE,
  prepararImagens, novoId, estampaPublica, estampasDisponiveis, comEstampas,
};
