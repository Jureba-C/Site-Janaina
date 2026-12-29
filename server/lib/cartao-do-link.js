const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const sharp = require("sharp");
const lojaSsr = require("./loja-ssr.js");
const regras = require("../js/regras-produto.js");
const { imagemNaCor } = require("./cor-exata.js");
const { criarFila } = require("./fila-de-imagens.js");
const { textoEmCurvas, larguraDoTexto } = require("./texto-em-curvas.js");
const { estampaEscolhida, comTexturasDentro } = require("./estampas.js");

const { comVaga } = criarFila({ esperando: 60 });

const RAIZ = path.join(__dirname, "..");
const PASTA = path.join(RAIZ, "img", "prateleira");
const LARGURA = 1200;
const ALTURA = 630;
const UNIDADE = ALTURA / 3.75;
const CARTAO = { largura: 2.9, altura: 2.75, base: 2.38 };
const BASE = 552;
const MEIO_DA_PECA = 850;
const VERSAO = 3;
const GUARDADAS = 100;
const memoria = new Map();

const TEXTO = { esquerda: 72, largura: 500 };
const TITULO = { familia: "Archivo", espaco: -1.2 };
const PAREDE = { arquivo: "salao_cinza.webp", largura: 2352, esquerda: 560, chao: 1025 };
const GRUDA_NA_PROXIMA = /^(de|do|da|dos|das|com|para|e|a|o|em|\d+)$/i;

function pecasDaCena(html){
  const lugar = /--x:([\d.-]+)%;--y:([\d.-]+)%;--w:([\d.-]+)%/.exec(html);
  const peca = /<img src="\/img\/prateleira\/(?:larga|mini|verso|estreita)-([^"?]+)[^"]*"/.exec(html)?.[1];
  if(!lugar || !peca) return null;
  const [x, y, w] = lugar.slice(1).map(v => Number(v) / 100);
  const arte = /<svg viewBox="0 0 150 130"([^>]*)>([\s\S]*?)<\/svg>/.exec(html);
  return { peca: `larga-${peca}`, x, y, w, arte: arte?.[2] || "", mistura: /multiply/.test(arte?.[1] || "") };
}

function cenaDoCartao({ nome, config, estampasDisponiveis = [], foto = null, exemplo = config.capa?.nome || "Seu nome", variacoes = {}, titulo = nome }){
  const produto = { config, estampasDisponiveis };
  const escolhas = regras.escolhasPadrao(produto);
  Object.assign(escolhas.variacoes, variacoes);
  const campos = config.personalizacao?.ativa ? config.personalizacao.campos : {};
  if(campos.nome?.ativo) escolhas.personalizacao = { ...escolhas.personalizacao, nome: exemplo };
  const html = lojaSsr.cenaDoItem({ nome, config, escolhas, cena: "cartao", fotos: {}, estampa: estampaEscolhida(produto, escolhas), fatias: 96 });
  const tres = pecasDaCena(html);
  const soFoto = campos.nome?.ativo && config.personalizacao.artes?.length && !config.personalizacao.artes.includes("nome");
  const frase = soFoto ? "Com a sua foto" : campos.nome?.ativo ? "Com o nome que você quiser" : "Enviamos para todo o Brasil";
  if(foto) return { foto, titulo, frase };
  if(tres) return { ...tres, titulo, frase };
  if(config.molde === "nenhum") return { titulo, frase };
  const desenho = html.slice(html.indexOf("<svg"));
  return { desenho: soFoto ? desenho.replace(/<\/svg>\s*$/, '<text x="180" y="212" text-anchor="middle" font-family="Archivo" font-size="38" fill="#151515">sua foto</text></svg>') : desenho, titulo, frase };
}

function versaoDoCartao(cena){
  const { foto, ...resto } = cena;
  return crypto.createHash("sha256").update(JSON.stringify([VERSAO, resto, foto?.id])).digest("hex").slice(0, 8);
}

function pedacos(texto){
  return texto.trim().split(/\s+/).reduce((lista, palavra, i, todas) => {
    if(i && GRUDA_NA_PROXIMA.test(todas[i - 1])) lista[lista.length - 1] += ` ${palavra}`;
    else lista.push(palavra);
    return lista;
  }, []);
}

function melhorQuebra(partes, linhas, medir){
  if(linhas === 1){
    const largura = medir(partes.join(" "));
    return { linhas: [partes.join(" ")], maior: largura, desvio: largura ** 2 };
  }
  let melhor = { maior: Infinity };
  for(let i = 1; i <= partes.length - linhas + 1; i++){
    const primeira = partes.slice(0, i).join(" ");
    const resto = melhorQuebra(partes.slice(i), linhas - 1, medir);
    const largura = medir(primeira);
    const maior = Math.max(largura, resto.maior);
    const desvio = largura ** 2 + resto.desvio;
    if(maior < melhor.maior || (maior === melhor.maior && desvio < melhor.desvio)) melhor = { linhas: [primeira, ...resto.linhas], maior, desvio };
  }
  return melhor;
}

function tituloQueCabe(texto, largura){
  const partes = pedacos(texto);
  const medir = linha => larguraDoTexto(linha, { ...TITULO, tamanho: 100 });
  const opcoes = [1, 2, 3].filter(n => n <= partes.length).map(n => {
    const { linhas, maior } = melhorQuebra(partes, n, medir);
    return { linhas, tamanho: Math.min([68, 64, 56][n - 1], Math.floor(largura / maior * 100)) };
  });
  return opcoes.find(o => o.tamanho >= 50) || opcoes.reduce((a, b) => (b.tamanho > a.tamanho ? b : a));
}

function svgDoTexto(titulo, frase, sozinho){
  const largura = sozinho ? LARGURA - TEXTO.esquerda * 2 : TEXTO.largura;
  const x = sozinho ? LARGURA / 2 : TEXTO.esquerda;
  const ancora = sozinho ? "middle" : "start";
  const { tamanho, linhas } = tituloQueCabe(titulo, largura);
  const passo = tamanho * 1.08;
  const alturaDoLogo = 124;
  const altura = alturaDoLogo + 44 + passo * linhas.length + 48;
  const topo = (ALTURA - altura) / 2;
  const primeira = topo + alturaDoLogo + 44 + tamanho * 0.78;
  const ultima = primeira + passo * (linhas.length - 1);
  const logo = fs.readFileSync(path.join(RAIZ, "img", "logo.svg"), "utf8").replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$|<title>.*?<\/title>/g, "");
  const texto = lojaSsr.escapar;
  const textos = linhas.map((l, i) => `<text x="${x}" y="${(primeira + i * passo).toFixed(1)}" text-anchor="${ancora}" font-family="Archivo" font-size="${tamanho}" letter-spacing="${(tamanho * TITULO.espaco / 100).toFixed(2)}" fill="#151515">${texto(l)}</text>`).join("")
    + `<text x="${x}" y="${(ultima + 58).toFixed(1)}" text-anchor="${ancora}" font-family="Figtree" font-size="32" fill="#4A4946">${texto(frase)}</text>`;
  const escala = alturaDoLogo / 112;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}"><g transform="translate(${sozinho ? x - 95 * escala : x - 16 * escala} ${topo}) scale(${escala})">${logo}</g>${textoEmCurvas(textos)}</svg>`);
}

async function camadasDaPeca({ peca, x, y, w, arte, mistura }, meio, aumento){
  const largura = Math.round(w * CARTAO.largura * UNIDADE * aumento);
  const altura = Math.round(largura * 130 / 150);
  const left = Math.round(meio - (0.5 - x) / w * largura);
  const top = Math.round(BASE - (CARTAO.base - y * CARTAO.altura) * UNIDADE * aumento);
  const origem = peca.includes("~") ? await imagemNaCor(peca) : path.join(PASTA, peca);
  const camadas = [await dentro(await sharp(origem).resize(largura, altura, { fit: "fill" }).png().toBuffer(), left, top, largura, altura)];
  if(arte){
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 150 130" width="${largura}" height="${altura}">${comTexturasDentro(textoEmCurvas(arte))}</svg>`;
    camadas.push({ ...await dentro(await sharp(Buffer.from(svg)).png().toBuffer(), left, top, largura, altura), ...(mistura ? { blend: "multiply" } : {}) });
  }
  return camadas;
}

async function dentro(imagem, left, top, largura, altura){
  const corte = { left: Math.max(0, -left), top: Math.max(0, -top) };
  corte.width = Math.min(largura - corte.left, LARGURA - Math.max(0, left));
  corte.height = Math.min(altura - corte.top, ALTURA - Math.max(0, top));
  return { input: await sharp(imagem).extract(corte).toBuffer(), left: Math.max(0, left), top: Math.max(0, top) };
}

async function quadro({ foto, desenho }){
  const largura = LARGURA - 630;
  const imagem = foto
    ? await sharp(foto.dados).rotate().resize(largura, ALTURA, { fit: "cover" }).png().toBuffer()
    : await sharp(Buffer.from(textoEmCurvas(comTexturasDentro(desenho)).replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1140"`)))
      .resize(largura - 60, ALTURA - 60, { fit: "contain", background: "#0000" }).png().toBuffer();
  return [{ input: imagem, left: 630 + (foto ? 0 : 30), top: foto ? 0 : 30 }];
}

async function pintar(cena, pecas){
  const fundo = await sharp(path.join(PASTA, PAREDE.arquivo)).resize({ width: PAREDE.largura })
    .extract({ left: PAREDE.esquerda, top: PAREDE.chao - BASE, width: LARGURA, height: ALTURA }).toBuffer();
  const lado = cena.peca || pecas
    ? (await Promise.all((pecas || [{ ...cena, meio: MEIO_DA_PECA, aumento: 1.3 }]).map(p => camadasDaPeca(p, p.meio, p.aumento)))).flat()
    : cena.foto || cena.desenho ? await quadro(cena) : [];
  return sharp(fundo).composite([...lado, { input: svgDoTexto(cena.titulo, cena.frase, !lado.length) }]).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}

function cartaoDaLoja(produto){
  const peca = (id, meio, aumento) => ({ ...cenaDoCartao(produto(id)), meio, aumento });
  return pintar(
    { titulo: "Presentes com o seu nome", frase: "Para você e para a sua empresa" },
    [peca(45, 672, 1.02), peca(2, 888, 1.16)],
  );
}

async function cartaoDoLink(cena){
  const chave = versaoDoCartao(cena);
  if(!memoria.has(chave)){
    if(memoria.size >= GUARDADAS) memoria.delete(memoria.keys().next().value);
    const feita = comVaga(() => pintar(cena));
    memoria.set(chave, feita);
    feita.catch(() => memoria.delete(chave));
  }
  return memoria.get(chave);
}

module.exports = { cenaDoCartao, versaoDoCartao, cartaoDoLink, cartaoDaLoja };
