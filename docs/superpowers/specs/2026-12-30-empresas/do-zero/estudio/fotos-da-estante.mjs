import path from "node:path"; import fs from "node:fs"; import { createRequire } from "node:module";
const sharp = createRequire("/Users/caio/Códigos/Janaina - Cara Nova/server/package.json")("sharp"), [DE, PARA, so] = process.argv.slice(2);
await Promise.all([["sua", "vitrine"], ["suam", "vitrineM"]].flatMap(([de, para]) => ["azul", "verde", "laranja", "vinho", "amarelo", "preto"].filter(c => !so || c === so).map(async c => {
  const f = sharp(path.join(DE, `${de}@${c}-foto.png`)), { width, height } = await f.metadata(), p = await f.removeAlpha().raw().toBuffer();
  for (let i = 0; i < p.length; i += 3) { const g = Math.random() + Math.random() - 1; for (let k = i; k < i + 3; k++) p[k] = Math.min(255, Math.max(0, Math.round(p[k] + g))); }
  await sharp(p, { raw: { width, height, channels: 3 } }).webp({ quality: 91, smartSubsample: true }).toFile(path.join(PARA, `${para}@${c}-foto.webp`));
}).concat((async () => {
  const foto = await sharp(path.join(DE, `${de}@azul-foto.png`)).metadata(), { width, height } = foto, l = width >> 1, mapa = fs.readFileSync(path.join(DE, `${de}-mapa.bin`));
  const partes = await Promise.all(["area", "luz", "brilho"].map(n => sharp(path.join(DE, `${de}-${n}.png`)).greyscale().raw().toBuffer()));
  await sharp(Buffer.concat(partes), { raw: { width, height: height * 3, channels: partes[0].length / width / height } }).webp({ quality: 86 }).toFile(path.join(PARA, `${para}-camadas.webp`));
  await sharp(mapa, { raw: { width: l, height: mapa.length / 3 / l, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(path.join(PARA, `${para}-mapa.webp`));
})())));
