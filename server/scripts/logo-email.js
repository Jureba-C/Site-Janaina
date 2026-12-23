const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const ORIGEM = path.join(__dirname, "..", "img", "logo-loja.png");
const DESTINO = path.join(__dirname, "..", "img", "logo-loja-email.png");

const FUNDO = "#F6E1DE";
const LARGURA = 960;
const ALTURA = 344;
const LARGURA_DO_LOGO = 340;

async function gerar() {
  const logo = await sharp(ORIGEM).resize(LARGURA_DO_LOGO).png().toBuffer();

  await sharp({ create: { width: LARGURA, height: ALTURA, channels: 3, background: FUNDO } })
    .composite([{ input: logo, gravity: "centre" }])
    .png({ compressionLevel: 9, palette: true })
    .toFile(DESTINO);

  const { size } = fs.statSync(DESTINO);
  console.log(`${path.basename(DESTINO)} — ${LARGURA}x${ALTURA}, ${(size / 1024).toFixed(1)} KB`);
}

if (require.main === module) {
  gerar().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { DESTINO, FUNDO, gerar };
