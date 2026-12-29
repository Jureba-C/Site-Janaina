const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const sharp = require("sharp");
const lojaSsr = require("./loja-ssr.js");
const regras = require("../js/regras-produto.js");
const { imagemNaCor } = require("./cor-exata.js");
const { criarFila } = require("./fila-de-imagens.js");
const { textoEmCurvas, larguraDoTexto } = require("./texto-em-curvas.js");

const { comVaga } = criarFila({ esperando: 60 });

const RAIZ = path.join(__dirname, "..");
const PASTA = path.join(RAIZ, "img", "prateleira");
const LARGURA = 1200;
const ALTURA = 630;
const UNIDADE = ALTURA / 3.75;
const CARTAO = { largura: 2.9, altura: 2.75, base: 2.38 };
const BASE = 3.25 * UNIDADE;
const MEIO_DA_PECA = 832;
const VERSAO = 2;
const GUARDADAS = 100;
const memoria = new Map();

const PLACA = { largura: 548, canto: 20, meio: 256 };
const TITULO = { familia: "Fraunces", peso: 800 };
const NOMES = ["Lara", "Bia", "Theo", "Nina", "Davi", "Malu", "Vovó"];
const PAREDES = ["rosa", "creme", "salvia", "azul", "caramelo"];
const GRUDA_NA_PROXIMA = /^(de|do|da|dos|das|com|para|e|a|o|em|\d+)$/i;

function pecasDaCena(html){
  const lugar = /--x:([\d.-]+)%;--y:([\d.-]+)%;--w:([\d.-]+)%/.exec(html);
  const peca = /<img src="\/img\/prateleira\/(?:larga|mini|verso|estreita)-([^"?]+)[^"]*"/.exec(html)?.[1];
  if(!lugar || !peca) return null;
  const [x, y, w] = lugar.slice(1).map(v => Number(v) / 100);
  const arte = /<svg viewBox="0 0 150 130"([^>]*)>([\s\S]*?)<\/svg>/.exec(html);
  return { peca: `larga-${peca}`, x, y, w, arte: arte?.[2] || "", mistura: /multiply/.test(arte?.[1] || "") };
}

function paredeDoProduto(id, nome){
  return /\bip[êe]s?\b/i.test(nome) ? "azul" : PAREDES[Number(id) % PAREDES.length] || "rosa";
}

function cenaDoCartao({ id = 0, nome, config, foto = null, exemplo = NOMES[Number(id) % NOMES.length], variacoes = {}, titulo = nome }){
  const escolhas = regras.escolhasPadrao({ config });
  Object.assign(escolhas.variacoes, variacoes);
  const campos = config.personalizacao?.ativa ? config.personalizacao.campos : {};
  if(campos.nome?.ativo) escolhas.personalizacao = { ...escolhas.personalizacao, nome: exemplo };
  const html = lojaSsr.cenaDoItem({ nome, config, escolhas, cena: "cartao", fotos: {} });
  const tres = pecasDaCena(html);
  const soFoto = campos.nome?.ativo && config.personalizacao.artes?.length && !config.personalizacao.artes.includes("nome");
  const frase = soFoto ? "com a sua foto" : campos.nome?.ativo ? "com o nome que você quiser" : "enviamos para todo o Brasil";
  const parede = paredeDoProduto(id, nome);
  if(foto) return { parede, foto, titulo, frase };
  if(tres) return { ...tres, parede, titulo, frase };
  if(config.molde === "nenhum") return { parede, titulo, frase };
  const desenho = html.slice(html.indexOf("<svg"));
  return { parede, desenho: soFoto ? desenho.replace(/<\/svg>\s*$/, '<text x="180" y="212" text-anchor="middle" font-family="Allura" font-size="54" fill="#9E4A18">sua foto</text></svg>') : desenho, titulo, frase };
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
    return { linhas, tamanho: Math.min([74, 70, 58][n - 1], Math.floor(largura / maior * 100)) };
  });
  return opcoes.find(o => o.tamanho >= 52) || opcoes.reduce((a, b) => (b.tamanho > a.tamanho ? b : a));
}

function contornoDaPlaca(x, y, w, h, r){
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 0 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 0 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 0 ${x + r} ${y}Z`;
}

function svgDaPlaca(titulo, frase, esquerda){
  const { largura, canto, meio } = PLACA;
  const { tamanho, linhas } = tituloQueCabe(titulo, largura - 76);
  const passo = tamanho * 1.06;
  const altura = 30 + 118 + 14 + passo * linhas.length + 62 + 26;
  const topo = Math.max(44, meio - altura / 2);
  const x = esquerda + largura / 2;
  const primeira = topo + 30 + 118 + 14 + tamanho * 0.86;
  const ultima = primeira + passo * (linhas.length - 1);
  const logo = fs.readFileSync(path.join(RAIZ, "img", "logo.svg"), "utf8").replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$|<title>.*?<\/title>/g, "");
  const texto = lojaSsr.escapar;
  const textos = linhas.map((l, i) => `<text x="${x}" y="${(primeira + i * passo).toFixed(1)}" text-anchor="middle" font-family="Fraunces" font-weight="800" font-size="${tamanho}" letter-spacing="-0.5" fill="#323230">${texto(l)}</text>`).join("")
    + `<text x="${x}" y="${(ultima + 56).toFixed(1)}" text-anchor="middle" font-family="Allura" font-size="50" fill="#9E4A18">${texto(frase)}</text>`;
  const cordas = [esquerda + 92, esquerda + largura - 92].map(c => `<path d="M${c} -4V${topo + 8}" stroke="#A9763F" stroke-width="6"/><path d="M${c} -4V${topo + 8}" stroke="#E3BF8E" stroke-width="6" stroke-dasharray="5 4"/>`).join("");
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}">
    <defs><filter id="s" x="-20%" y="-20%" width="150%" height="160%"><feGaussianBlur stdDeviation="13"/></filter></defs>
    <g transform="translate(14 20)"><path d="${contornoDaPlaca(esquerda, topo, largura, altura, canto)}" fill="#5C281E" fill-opacity=".36" filter="url(#s)"/></g>
    ${cordas}
    <path d="${contornoDaPlaca(esquerda, topo + 3, largura, altura, canto)}" fill="#D0B793"/>
    <path d="${contornoDaPlaca(esquerda, topo, largura, altura, canto)}" fill="#FFFAF0"/>
    <path d="${contornoDaPlaca(esquerda + 10, topo + 10, largura - 20, altura - 20, canto)}" fill="none" stroke="#CD8A56" stroke-width="2"/>
    <g transform="translate(${x - 100} ${topo + 30}) scale(1.053)">${logo}</g>
    ${textoEmCurvas(textos)}</svg>`);
  return { svg, base: topo + altura };
}

async function camadasDaPeca({ peca, x, y, w, arte, mistura }, meio, aumento){
  const largura = Math.round(w * CARTAO.largura * UNIDADE * aumento);
  const altura = Math.round(largura * 130 / 150);
  const left = Math.round(meio - (0.5 - x) / w * largura);
  const top = Math.round(BASE - (CARTAO.base - y * CARTAO.altura) * UNIDADE * aumento);
  const origem = peca.includes("~") ? await imagemNaCor(peca) : path.join(PASTA, peca);
  const camadas = [await dentro(await sharp(origem).resize(largura, altura, { fit: "fill" }).png().toBuffer(), left, top, largura, altura)];
  if(arte){
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 150 130" width="${largura}" height="${altura}">${textoEmCurvas(arte)}</svg>`;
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

async function florDaMadeira(parede){
  const [de, largura, topo] = [385, 340, 512];
  const mascara = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${ALTURA - topo}"><defs><linearGradient id="m"><stop offset="0" stop-opacity="0"/><stop offset=".07"/><stop offset=".93"/><stop offset="1" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#m)"/></svg>`);
  const input = await sharp(parede).extract({ left: de, top: topo, width: largura, height: ALTURA - topo }).ensureAlpha().composite([{ input: mascara, blend: "dest-in" }]).png().toBuffer();
  return { input, left: 270, top: topo };
}

async function ramoDaPlaca(cor, base){
  const largura = 250;
  const { data, info } = await sharp(path.join(PASTA, `galho_${cor}.webp`)).flop().resize(largura).png().toBuffer({ resolveWithObject: true });
  const sombra = await sharp({ create: { width: info.width, height: info.height, channels: 4, background: { r: 92, g: 40, b: 30, alpha: 0.34 } } })
    .composite([{ input: data, blend: "dest-in" }]).png().toBuffer();
  const top = Math.round(Math.min(base - 46, 448));
  return [{ input: await sharp(sombra).blur(5).png().toBuffer(), left: 8, top: top + 12 }, { input: data, left: 0, top }];
}

async function polaroid({ foto, desenho }){
  const lado = 380;
  const dentroDela = foto
    ? await sharp(foto.dados).rotate().resize(lado, lado, { fit: "cover" }).png().toBuffer()
    : await sharp({ create: { width: lado, height: lado, channels: 3, background: "#FBEFE8" } })
      .composite([{ input: await sharp(Buffer.from(textoEmCurvas(desenho).replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${lado * 2}" height="${Math.round(lado * 2 * 380 / 360)}"`))).resize(lado, lado, { fit: "contain", background: "#0000" }).png().toBuffer() }])
      .png().toBuffer();
  const largura = lado + 36, altura = lado + 74;
  const papel = await sharp({ create: { width: largura, height: altura, channels: 4, background: "#FFFDF9" } })
    .composite([{ input: dentroDela, left: 18, top: 18 }]).png().toBuffer();
  const girado = await sharp(papel).rotate(3, { background: "#0000" }).png().toBuffer({ resolveWithObject: true });
  const { width, height } = girado.info;
  const sombra = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width + 80}" height="${height + 80}"><rect x="52" y="60" width="${largura}" height="${altura}" transform="rotate(3 ${width / 2 + 40} ${height / 2 + 40})" fill="#5C281E" fill-opacity=".42"/></svg>`))
    .blur(13).png().toBuffer();
  const left = Math.round(MEIO_DA_PECA + 10 - width / 2), top = 30;
  return [{ input: sombra, left: left - 40, top: Math.max(0, top - 40) }, { input: girado.data, left, top }];
}

async function pintar(cena, pecas){
  const parede = await sharp(path.join(PASTA, `paredeD_${cena.parede}.webp`)).resize({ height: ALTURA }).toBuffer({ resolveWithObject: true });
  const fundo = await sharp(parede.data).extract({ left: parede.info.width - LARGURA, top: 0, width: LARGURA, height: ALTURA }).toBuffer();
  const lado = cena.peca || pecas
    ? (await Promise.all((pecas || [{ ...cena, meio: MEIO_DA_PECA, aumento: 1.22 }]).map(p => camadasDaPeca(p, p.meio, p.aumento)))).flat()
    : cena.foto || cena.desenho ? await polaroid(cena) : [];
  const placa = svgDaPlaca(cena.titulo, cena.frase, lado.length ? 56 : 250);
  const camadas = [await florDaMadeira(parede.data), ...lado, { input: placa.svg }, ...await ramoDaPlaca(cena.parede, placa.base)];
  return sharp(fundo).composite(camadas).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}

function cartaoDaLoja(produto){
  const peca = (id, exemplo, meio, aumento, variacoes) => ({ ...cenaDoCartao({ id, exemplo, variacoes, ...produto(id) }), meio, aumento });
  return pintar(
    { parede: "rosa", titulo: "Presentes com o seu nome", frase: "do jeito que você imaginou" },
    [peca(47, "Bia", 703, 1.06), peca(2, "Lara", 928, 1.2, { cor: "rosa" })],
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
