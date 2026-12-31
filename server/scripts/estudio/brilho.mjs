import path from "node:path";
import sharp from "sharp";

const PASTA = path.join(import.meta.dirname, "../../img/prateleira");
const { data, info: { width, height } } = await sharp(path.join(PASTA, "larga-caneca-preta.webp")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const brilho = Buffer.alloc(width * height * 4, 255);
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const i = (y * width + x) * 4, luz = (data[i] + data[i + 1] + data[i + 2]) / 3;
  const noCorpo = x > width * 0.095 && x < width * 0.505 && y > height * 0.2 && y < height * 0.75 && data[i + 3] > 250;
  brilho[i + 3] = noCorpo ? Math.round(255 * Math.min(1, Math.max(0, (luz - 72) / 175))) : 0;
}
await sharp(brilho, { raw: { width, height, channels: 4 } }).blur(1.2).webp({ quality: 60, alphaQuality: 85 }).toFile(path.join(PASTA, "brilho-caneca.webp"));
