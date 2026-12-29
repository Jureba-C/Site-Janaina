const path = require("node:path");
const sharp = require("sharp");
const lojaSsr = require("./loja-ssr.js");
const regras = require("../js/regras-produto.js");
const { imagemNaCor } = require("./cor-exata.js");
const { criarFila } = require("./fila-de-imagens.js");

const { comVaga } = criarFila({ esperando: 60 });

const PASTA = path.join(__dirname, "..", "img", "prateleira");
const LARGURA = 1200;
const ALTURA = 1138;
const GUARDADAS = 100;
const memoria = new Map();

function cenaDoProduto({ nome, config }, variacoes = {}){
  const escolhas = regras.escolhasPadrao({ config });
  for(const grupo of config.variacoes || []){
    if(grupo.opcoes.some(o => o.id === variacoes[grupo.id])) escolhas.variacoes[grupo.id] = variacoes[grupo.id];
  }
  const html = lojaSsr.cenaDoItem({ nome, config, escolhas, cena: "cartao", fotos: {} });
  const parede = /class="cena-fundo" src="\/img\/prateleira\/([^"?]+)[^"]*"/.exec(html)?.[1];
  const lugar = /--x:([\d.-]+)%;--y:([\d.-]+)%;--w:([\d.-]+)%/.exec(html);
  const peca = /<img src="\/img\/prateleira\/(?:larga|mini|verso|estreita)-([^"?]+)[^"]*"/.exec(html)?.[1];
  if(!parede || !lugar || !peca) return null;
  const [x, y, w] = lugar.slice(1).map(v => Number(v) / 100);
  return { parede, peca: `larga-${peca}`, x, y, w };
}

async function pintar({ parede, peca, x, y, w }){
  const largura = Math.round(w * LARGURA);
  const altura = Math.round(largura * 130 / 150);
  const origem = peca.includes("~") ? await imagemNaCor(peca) : path.join(PASTA, peca);
  const inteira = await sharp(origem).resize(largura, altura, { fit: "fill" }).png().toBuffer();
  const esquerda = Math.round(x * LARGURA);
  const topo = Math.round(y * ALTURA);
  const corte = { left: Math.max(0, -esquerda), top: Math.max(0, -topo) };
  corte.width = Math.min(largura - corte.left, LARGURA - Math.max(0, esquerda));
  corte.height = Math.min(altura - corte.top, ALTURA - Math.max(0, topo));
  const visivel = await sharp(inteira).extract(corte).toBuffer();
  return sharp(path.join(PASTA, parede))
    .resize(LARGURA, ALTURA, { fit: "cover" })
    .composite([{ input: visivel, left: Math.max(0, esquerda), top: Math.max(0, topo) }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}

function miniaturaParaEmail(origem, id, escolhas){
  const opcoes = new URLSearchParams(escolhas?.variacoes || {}).toString();
  return `${origem}/img/link/${Number(id)}.jpg${opcoes ? `?${opcoes}` : ""}`;
}

async function imagemDoLink(produto, variacoes){
  const cena = cenaDoProduto(produto, variacoes);
  if(!cena) return null;
  const chave = JSON.stringify(cena);
  if(!memoria.has(chave)){
    if(memoria.size >= GUARDADAS) memoria.delete(memoria.keys().next().value);
    const feita = comVaga(() => pintar(cena));
    memoria.set(chave, feita);
    feita.catch(() => memoria.delete(chave));
  }
  return memoria.get(chave);
}

module.exports = { imagemDoLink, cenaDoProduto, miniaturaParaEmail };
