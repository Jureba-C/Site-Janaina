import path from "node:path"; import { createRequire } from "node:module";
const sharp = createRequire("/Users/caio/Códigos/Janaina - Cara Nova/server/package.json")("sharp"), [DE, PARA] = process.argv.slice(2);
await Promise.all(["nichos", "nichosM", "boas", "evento", "ano", ..."branca alca preta inox basica termica mousepad botton".split(" ").map(n => `u_${n}`)].map(n => sharp(path.join(DE, `${n}.png`)).webp({ quality: 88, smartSubsample: true }).toFile(path.join(PARA, `${n}-3.webp`))));
