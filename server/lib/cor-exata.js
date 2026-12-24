const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const { PECAS_3D, COM_COR_EXATA } = require("../js/pecas-3d.js");
const { criarFila } = require("./fila-de-imagens.js");

const { comVaga } = criarFila({ esperando: 60 });

const PASTA = path.join(__dirname, "..", "img", "prateleira");
const PEDIDO = /^(larga|mini|verso|bannerD_rosa|bannerC_rosa)([-_])([a-z0-9-]+?)-base~([0-9a-f]{6})\.webp$/;
const GUARDADAS = 300;
const BRANCO_ILUMINADO = 232;
const memoria = new Map();

function pedidoValido(arquivo){
  const achado = PEDIDO.exec(arquivo);
  if(!achado) return null;
  const [, modo, liga, familia, hex] = achado;
  if(!COM_COR_EXATA.includes(familia) || !PECAS_3D.includes(`${familia}-base`)) return null;
  return { prefixo: `${modo}${liga}`, familia, hex };
}

const pixels = (arquivo) => sharp(path.join(PASTA, arquivo)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

async function pintar({ prefixo, familia, hex }){
  const [base, breu] = await Promise.all(["base", "breu"].map(tom => pixels(`${prefixo}${familia}-${tom}.webp`)));
  const cor = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  const saida = Buffer.from(base.data);
  for(let i = 0; i < saida.length; i += 4){
    const [r, g, b] = [base.data[i], base.data[i + 1], base.data[i + 2]];
    const mudanca = Math.abs(r - breu.data[i]) + Math.abs(g - breu.data[i + 1]) + Math.abs(b - breu.data[i + 2]);
    const parte = Math.min(1, Math.max(0, (mudanca - 24) / 96));
    if(!parte) continue;
    const luz = (r * 0.2126 + g * 0.7152 + b * 0.0722) / BRANCO_ILUMINADO;
    const brilho = Math.min(1, Math.max(0, (luz - 1) * 6));
    for(let c = 0; c < 3; c++){
      const pintada = cor[c] * Math.min(1, luz);
      const comBrilho = pintada + (255 - pintada) * brilho * 0.6;
      saida[i + c] = Math.round(base.data[i + c] * (1 - parte) + comBrilho * parte);
    }
  }
  const { width, height } = base.info;
  return sharp(saida, { raw: { width, height, channels: 4 } }).webp({ quality: 82, alphaQuality: 92 }).toBuffer();
}

async function imagemNaCor(arquivo){
  const pedido = pedidoValido(arquivo);
  if(!pedido) return null;
  if(!memoria.has(arquivo)){
    if(memoria.size >= GUARDADAS) memoria.delete(memoria.keys().next().value);
    const feita = comVaga(() => pintar(pedido));
    memoria.set(arquivo, feita);
    feita.catch(() => memoria.delete(arquivo));
  }
  return memoria.get(arquivo);
}

module.exports = { imagemNaCor, pedidoValido };
