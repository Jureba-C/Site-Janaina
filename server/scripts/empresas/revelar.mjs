import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const SERVIDOR = path.join(import.meta.dirname, "../.."), DE = process.argv[2], PARA = path.join(SERVIDOR, "img/empresas");
const sharp = createRequire(path.join(SERVIDOR, "package.json"))("sharp");
const CORES = ["azul", "verde", "laranja", "vinho", "amarelo", "preto"];
const FOTOS = ["topo", "topoM", "ocasiao-chegada", "ocasiao-evento", "ocasiao-fim-de-ano", ...["branca", "alca", "preta", "inox", "basica", "termica", "mousepad", "botton"].map(p => `peca-${p}`)];
const de = nome => path.join(DE, nome), para = nome => path.join(PARA, `${nome}.webp`);

async function comGrao(nome) {
  const foto = sharp(de(`${nome}.png`)), { width, height } = await foto.metadata(), p = await foto.removeAlpha().raw().toBuffer();
  for (let i = 0; i < p.length; i += 3) { const g = Math.random() + Math.random() - 1; for (let k = i; k < i + 3; k++) p[k] = Math.min(255, Math.max(0, Math.round(p[k] + g))); }
  await sharp(p, { raw: { width, height, channels: 3 } }).webp({ quality: 91, smartSubsample: true }).toFile(para(nome));
}
async function camadas(cena) {
  const { width, height } = await sharp(de(`${cena}-azul.png`)).metadata(), l = width >> 1, mapa = fs.readFileSync(de(`${cena}-mapa.bin`));
  const partes = await Promise.all(["area", "luz", "brilho"].map(n => sharp(de(`${cena}-${n}.png`)).greyscale().raw().toBuffer()));
  await sharp(Buffer.concat(partes), { raw: { width, height: height * 3, channels: partes[0].length / width / height } }).webp({ quality: 86 }).toFile(para(`${cena}-camadas`));
  await sharp(mapa, { raw: { width: l, height: mapa.length / 3 / l, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(para(`${cena}-mapa`));
}

const tem = nome => fs.existsSync(de(nome));
await Promise.all([
  ...FOTOS.filter(n => tem(`${n}.png`)).map(n => sharp(de(`${n}.png`)).webp({ quality: 88, smartSubsample: true }).toFile(para(n))),
  ...["vitrine", "vitrineM"].flatMap(v => [...CORES.map(c => `${v}-${c}`).filter(n => tem(`${n}.png`)).map(comGrao), ...(tem(`${v}-mapa.bin`) ? [camadas(v)] : [])]),
]);
