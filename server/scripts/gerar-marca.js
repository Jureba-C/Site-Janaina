const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const sharp = require("sharp");

const RAIZ = path.join(__dirname, "..");

const CANECA_COM_FLOR = (cor, traco) => `
  <g fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 18v12a8 8 0 0 0 8 8h4a8 8 0 0 0 8-8V18"/>
    <path d="M28 22h2a4 4 0 0 1 0 8h-2"/>
    <path d="M18 30c0-6 1-13 3-20"/>
    ${[0, 72, 144, 216, 288].map(a => `<ellipse cx="21" cy="4.5" rx="1.7" ry="3.2" transform="rotate(${a} 21 8)"/>`).join("")}
  </g>`;

function svgDoIcone(tamanho){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${tamanho}" height="${tamanho}">
  <rect width="48" height="48" rx="12" fill="#151515"/>
  <g transform="translate(5 3) scale(0.95)">${CANECA_COM_FLOR("#FFFFFF", 3)}</g>
</svg>`;
}

function icoComPngs(pngs){
  const cabecalho = Buffer.alloc(6);
  cabecalho.writeUInt16LE(0, 0);
  cabecalho.writeUInt16LE(1, 2);
  cabecalho.writeUInt16LE(pngs.length, 4);
  let deslocamento = 6 + 16 * pngs.length;
  const entradas = pngs.map(({ tamanho, dados }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(tamanho >= 256 ? 0 : tamanho, 0);
    e.writeUInt8(tamanho >= 256 ? 0 : tamanho, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(dados.length, 8);
    e.writeUInt32LE(deslocamento, 12);
    deslocamento += dados.length;
    return e;
  });
  return Buffer.concat([cabecalho, ...entradas, ...pngs.map(p => p.dados)]);
}

async function gerar(){
  fs.writeFileSync(path.join(RAIZ, "img", "icone.svg"), svgDoIcone(48));
  const pngs = await Promise.all([16, 32, 48].map(async tamanho => ({ tamanho, dados: await sharp(Buffer.from(svgDoIcone(tamanho * 4))).resize(tamanho, tamanho).png().toBuffer() })));
  fs.writeFileSync(path.join(RAIZ, "favicon.ico"), icoComPngs(pngs));
  await sharp(Buffer.from(svgDoIcone(720))).resize(180, 180).png({ compressionLevel: 9 }).toFile(path.join(RAIZ, "apple-touch-icon.png"));

  fs.writeFileSync(path.join(RAIZ, "img", "logo.svg"), require("./gerar-logo.js").montar());
  await sharp(path.join(RAIZ, "img", "logo.svg"), { density: 300 }).resize(380).png({ compressionLevel: 9 }).toFile(path.join(RAIZ, "img", "logo-loja.png"));

  process.env.DB_PATH ||= path.join(fs.mkdtempSync(path.join(os.tmpdir(), "marca-")), "vazio.db");
  const { effectiveProduct, getProductOverridesMap } = require("../lib/catalogo.js");
  await require("../lib/estampas-prontas.js").semearEstampasProntas();
  const { estampasDisponiveis } = require("../lib/estampas.js");
  const cartao = await require("../lib/cartao-do-link.js").cartaoDaLoja(id => {
    const { name, config } = effectiveProduct(id, getProductOverridesMap());
    return { nome: name, config, estampasDisponiveis: estampasDisponiveis(config) };
  });
  fs.writeFileSync(path.join(RAIZ, "img", "og-loja.jpg"), cartao);
  await require("./logo-email.js").gerar();
  console.log("Marca gerada: img/logo-loja.png, img/og-loja.jpg, img/icone.svg, favicon.ico, apple-touch-icon.png e o logo dos e-mails.");
}

if(require.main === module){
  gerar().catch(err => { console.error(err); process.exit(1); });
}

module.exports = { gerar, icoComPngs };
