import fs from "node:fs";
import path from "node:path";
import { createRequire, stripTypeScriptTypes } from "node:module";

export const VISTAS = { bannerD: [11.2, 3.75, 3.25], bannerM: [3.8, 4.6, 4.1], cartao3: [4.4, 3.1, 2.62], capa: [5.2, 4.08, 3.6] };
const fila = (n, x0, passo, e, z0, z1) => Array.from({ length: n }, (_, i) => ["caneca-branca", +(x0 + passo * i).toFixed(4), e, +(z0 + (z1 - z0) * i / (n - 1)).toFixed(3), "logo"]);
export const CENAS = {
  bannerD_grafite: fila(4, 0.565, 0.114, 0.71, -0.4, 0.4),
  bannerM_grafite: fila(3, 0.205, 0.25, 0.53, -0.4, 0.4),
  bannerD_cinza: [["termica-breu", 0.53, 0.95, -0.3, "logo"], ["caneca-preta", 0.655, 0.8, 0.1, "logo"], ["botton", 0.785, 0.5, 0.5, "logo"], ["inox", 0.885, 0.76, -0.2, "logo"]],
  bannerM_cinza: [["termica-breu", 0.17, 0.62, -0.3, "logo"], ["caneca-preta", 0.44, 0.56, 0.1, "logo"], ["inox", 0.79, 0.5, -0.3, "logo"]],
  bannerD_terra: [["caneca-alcapreta", 0.55, 0.78, -0.3, "Rafael"], ["caneca-branca", 0.705, 0.9, 0.2, "Júlia"], ["caneca-preta", 0.87, 0.78, -0.3, "Marcos"]],
  bannerM_terra: [["caneca-alcapreta", 0.25, 0.54, -0.1, "Rafael"], ["caneca-branca", 0.68, 0.62, 0.2, "Júlia"]],
  bannerD_claro: [["ipe-amarelo", 0.74, 1.08, -0.1, ""]],
  bannerM_claro: [["ipe-amarelo", 0.5, 0.9, -0.1, ""]],
  cartao3_equipe: [["termica-branca", 0.23, 0.78, -0.3, "logo"], ["caneca-preta", 0.6, 0.86, 0.1, "logo"]],
  cartao3_eventos: [["abridor", 0.34, 0.8, -0.2, "logo"], ["botton", 0.72, 0.72, 0.2, "logo"]],
  cartao3_clientes: [["presente", 0.3, 0.98, -0.3, ""], ["xicara-preta", 0.73, 0.92, 0.2, "logo"]],
  capa_empresa: [["garrafa-inox", 0.22, 0.98, -0.3, "logo"], ["caneca-branca", 0.6, 1.02, 0.1, "logo"]],
};
export function neutralizar(data, canais) {
  for (let i = 0; i < data.length; i += canais) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]], peso = Math.max(0, Math.min(1, (50 - Math.max(r, g, b) + Math.min(r, g, b)) / 20)), cinza = r * 0.3 + g * 0.59 + b * 0.11;
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * (1 - peso) + cinza * peso);
  }
}
const TOM = { equipe: "cinza", eventos: "terra", clientes: "cinza", empresa: "grafite" };

export async function gerarCenas(SERVIDOR, destino, so) {
  const pedir = createRequire(path.join(SERVIDOR, "package.json")), playwright = pedir("playwright"), sharp = pedir("sharp");
  const base = path.join(SERVIDOR, "scripts/prateleira"), trocar = (texto, de, para) => { if (!(de instanceof RegExp ? de.test(texto) : texto.includes(de))) throw new Error(`não achei ${de}`); return texto.replace(de, para); };
  let html = fs.readFileSync(path.join(base, "cena.html"), "utf8");
  html = trocar(html, "const PAREDES = {", 'const PAREDES = { grafite: [[43, 43, 44], [49, 49, 50], "#2E2E2F"], cinza: [[205, 205, 203], [213, 213, 211], "#D1D1CF"], claro: [[232, 232, 230], [239, 239, 237], "#ECECEA"], terra: [[138, 66, 32], [146, 72, 36], "#8E4523"],');
  html = trocar(html, "const VISTA = {", `const VISTA = { ${Object.entries(VISTAS).filter(([v]) => v !== "bannerD").map(([v, [L, A, b]]) => `${v}: { L: ${L}, A: ${A}, base: ${b}, PX: 280, dec: "" }`).join(", ")},`);
  html = html.replace(/dec: (['"])[a-z]+\1/g, 'dec: ""');
  html = trocar(html, "if (!qual) for (const m of VISTA", "if (false) for (const m of VISTA");
  html = trocar(html, /of \{ salao: \[\[-5\.9[\s\S]*?\}\[vista\] \|\| \[\]/, "of []");
  html = trocar(html, "if (qual) {} else if (FOLHAGEM)", "if (true) {} else if (FOLHAGEM)");
  html = trocar(html, /const mat = \(c, a, d\) => [^\n]*/, "const mat = () => new T.MeshStandardMaterial({ color: PAR[2], roughness: .85 });");
  html = html.replace("#FFE9D0", "#FFFFFF").replace("#FFF3F0", "#FFFFFF").replace('"#FFF6F2", "#DDB0A4"', '"#FFFFFF", "#C9C9C9"');
  html = trocar(html, /if \(!qual\) \{\s*if \(!mobile\)/, "if (false) { if (!mobile)");
  const navegador = await playwright.chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  for (const [nome, pecas] of Object.entries(CENAS)) {
    if (so && !nome.includes(so)) continue;
    const [vista, tom] = nome.split("_"), pagina = await navegador.newPage(), erros = [];
    pagina.on("pageerror", e => erros.push(e.message));
    await pagina.route("http://cena.local/**", rota => {
      const c = new URL(rota.request().url()).pathname;
      if (c.startsWith("/modelo/")) return rota.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(fs.readFileSync(path.join(SERVIDOR, "loja/src/modelo", `${path.basename(c)}.ts`), "utf8")) + (c.endsWith("/pecas") ? ["objetos-do-painel.js", "lembrancas.js"].map(a => "\n" + fs.readFileSync(path.join(base, a), "utf8")).join("") : "") });
      return c.startsWith("/three/") ? rota.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(SERVIDOR, "node_modules", c)) }) : rota.fulfill({ contentType: "text/html", body: html });
    });
    await pagina.goto(`http://cena.local/#${vista}_${TOM[tom] || tom}::${pecas.map(([p, x, e, z]) => [p, x, e, z].join(",")).join(";")}`);
    await pagina.waitForFunction("window.pronto", null, { timeout: 120000 }).catch(() => { throw new Error(`${nome}: ${erros.join("; ")}`); });
    const png = Buffer.from((await pagina.evaluate("saida.toDataURL('image/png')")).split(",")[1], "base64");
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    neutralizar(data, 3);
    await sharp(data, { raw: info }).webp({ quality: 86 }).toFile(path.join(destino, `${nome}.webp`));
    await pagina.close();
    console.log(nome);
  }
  await navegador.close();
}
if (process.argv[1] === import.meta.filename) await gerarCenas(path.join(import.meta.dirname, "../../../../server"), path.join(import.meta.dirname, "cenas"), process.argv[2]);
