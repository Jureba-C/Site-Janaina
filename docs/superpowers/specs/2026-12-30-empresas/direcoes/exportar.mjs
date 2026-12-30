import fs from "node:fs";
import path from "node:path";
import { createRequire, stripTypeScriptTypes } from "node:module";

const SERVIDOR = path.join(import.meta.dirname, "../../../../../server"), SAIDA = process.argv[2];
const pedir = createRequire(path.join(SERVIDOR, "package.json")), { chromium } = pedir("playwright");
const { desenhar } = await import(path.join(SERVIDOR, "scripts/estudio/artes.mjs"));
const EXTRAS = ["prateleira/objetos-do-painel.js", "prateleira/lembrancas.js", "estudio/objetos.js"].map(a => fs.readFileSync(path.join(SERVIDOR, "scripts", a), "utf8")).join("\n");
const PAGINA = `<script type="importmap">{"imports":{"three":"http://cena.local/three/build/three.module.js","three/":"http://cena.local/three/"}}</script><script type="module">
import * as T from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { montarPeca } from "./modelo/pecas";
import { corposDaPeca, raioNaAltura } from "./modelo/formas";
window.exportar = async nome => {
  const g = montarPeca(nome); let i = 0, proporcao = 0;
  g.traverse(o => { if (o.isMesh) { o.name = "m" + i++; o.material = new T.MeshStandardMaterial({ name: o.name }); } });
  for (const { x, perfil, faixa: [de, ate] } of corposDaPeca(nome) || []) {
    const pontos = Array.from({ length: 120 }, (_, k) => de + (ate - de) * k / 119).map(y => new T.Vector2(raioNaAltura(perfil, y) + .0022, y));
    const f = new T.Mesh(new T.LatheGeometry(pontos, 200, -Math.PI * 2 * 258 / 336), new T.MeshStandardMaterial({ name: "arte" }));
    f.position.x = x; f.name = "arte"; g.add(f); proporcao = (ate - de) / (Math.PI * 2 * raioNaAltura(perfil, (de + ate) / 2));
  }
  const u = new Uint8Array(await new GLTFExporter().parseAsync(g, { binary: true })); let s = "";
  for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768));
  return { dados: btoa(s), proporcao };
};
window.pronto = true;
</script>`;
const navegador = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), pagina = await navegador.newPage();
pagina.on("pageerror", e => console.error(e.message));
await pagina.route("http://cena.local/**", rota => {
  const c = new URL(rota.request().url()).pathname;
  if (c.startsWith("/modelo/")) return rota.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(fs.readFileSync(path.join(SERVIDOR, "loja/src/modelo", `${path.basename(c)}.ts`), "utf8")) + (c.endsWith("/pecas") ? `\n${EXTRAS}` : "") });
  if (c.startsWith("/three/")) return rota.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(SERVIDOR, "node_modules", c)) });
  return rota.fulfill({ contentType: "text/html", body: PAGINA });
});
await pagina.goto("http://cena.local/");
await pagina.waitForFunction("window.pronto");
const proporcoes = {};
for (const nome of ["caneca-branca", "caneca-preta", "garrafa-inox", "termica-breu", "presente"]) {
  const { dados, proporcao } = await pagina.evaluate(n => window.exportar(n), nome);
  proporcoes[nome] = proporcao;
  fs.writeFileSync(path.join(SAIDA, `${nome}.glb`), Buffer.from(dados, "base64"));
}
const folha = await navegador.newPage();
for (const [arte, nome] of [["azulejo", "caneca-branca"], ["marcaTerra", "caneca-branca"], ["marcaEscura", "caneca-branca"], ["marca", "caneca-branca"], ["marcaPreta", "garrafa-inox"]]) {
  await folha.setViewportSize({ width: 2016, height: Math.round(2016 * proporcoes[nome]) });
  await folha.setContent(`<body style="margin:0">${desenhar(arte, proporcoes[nome])}`);
  await folha.evaluate("document.fonts.ready");
  await folha.screenshot({ path: path.join(SAIDA, `${arte}.png`), omitBackground: true });
}
await navegador.close();
