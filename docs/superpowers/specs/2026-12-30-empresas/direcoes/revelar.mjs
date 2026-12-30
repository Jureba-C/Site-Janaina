import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const sharp = createRequire(path.join(import.meta.dirname, "../../../../../server/package.json"))("sharp");
const [DE, PARA, so] = [process.argv[2], path.join(import.meta.dirname, "../foto"), process.argv[3]];
fs.mkdirSync(PARA, { recursive: true });
for (const nome of fs.readdirSync(DE).filter(a => a.endsWith("-mapa.bin")).map(a => a.slice(0, -9)).filter(n => !so || n === so)) {
  const foto = sharp(path.join(DE, `${nome}-foto.png`)), { width, height } = await foto.metadata(), mapa = fs.readFileSync(path.join(DE, `${nome}-mapa.bin`)), l = Math.floor(width / 2);
  const pontos = await foto.removeAlpha().raw().toBuffer();
  for (let i = 0; i < pontos.length; i++) pontos[i] = Math.min(255, Math.max(0, pontos[i] + Math.round((Math.random() + Math.random() + Math.random() - 1.5) * 3.2)));
  await sharp(pontos, { raw: { width, height, channels: 3 } }).webp({ quality: 93, smartSubsample: true }).toFile(path.join(PARA, `${nome}-foto.webp`));
  const partes = await Promise.all(["area", "luz", "brilho"].map(p => sharp(path.join(DE, `${nome}-${p}.png`)).greyscale().raw().toBuffer()));
  await sharp(Buffer.concat(partes), { raw: { width, height: height * 3, channels: partes[0].length / width / height } }).webp({ quality: 86 }).toFile(path.join(PARA, `${nome}-camadas.webp`));
  await sharp(mapa, { raw: { width: l, height: mapa.length / 3 / l, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(path.join(PARA, `${nome}-mapa.webp`));
}
const quadros = path.join(DE, "filme");
if (fs.existsSync(path.join(quadros, "a113.png"))) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", path.join(quadros, "c%03d.png"), "-framerate", "30", "-i", path.join(quadros, "a%03d.png"),
  "-filter_complex", "[0][1]vstack,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryslow", "-crf", "21", "-g", "114", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", path.join(PARA, "topo-giro.mp4")]);
