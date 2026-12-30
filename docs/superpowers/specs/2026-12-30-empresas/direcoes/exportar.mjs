import fs from "node:fs";
import path from "node:path";
import { createRequire, stripTypeScriptTypes } from "node:module";

const SERVIDOR = path.join(import.meta.dirname, "../../../../../server"), SAIDA = process.argv[2];
const pedir = createRequire(path.join(SERVIDOR, "package.json")), { chromium } = pedir("playwright");
const EXTRAS = ["prateleira/objetos-do-painel.js", "prateleira/lembrancas.js", "estudio/objetos.js"].map(a => fs.readFileSync(path.join(SERVIDOR, "scripts", a), "utf8")).join("\n");
const PAGINA = `<script type="importmap">{"imports":{"three":"http://cena.local/three/build/three.module.js","three/":"http://cena.local/three/"}}</script><script type="module">
import * as T from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { montarPeca } from "./modelo/pecas";
import { corposDaPeca, raioNaAltura } from "./modelo/formas";
const PLANAS = { botton: 0, 'mousepad-retangular': 1 };
window.exportar = async nome => {
  const g = montarPeca(nome); let i = 0, plana = null;
  g.traverse(o => { if (o.isMesh) { o.name = "m" + i++; o.material = new T.MeshStandardMaterial({ name: o.name }); } });
  if (nome in PLANAS) {
    g.updateMatrixWorld(true);
    g.traverse(o => { if (o.name === "m" + PLANAS[nome]) plana = o; });
    const f = new T.Mesh(plana.geometry.clone().applyMatrix4(plana.matrixWorld), new T.MeshStandardMaterial({ name: "arte" })), b = new T.Box3().setFromObject(f), v = f.geometry.attributes.position;
    f.geometry.setAttribute("uv", new T.Float32BufferAttribute(Array.from({ length: v.count }, (_, k) => [(v.getX(k) - b.min.x) / (b.max.x - b.min.x), (v.getY(k) - b.min.y) / (b.max.y - b.min.y)]).flat(), 2));
    f.position.z = .002; f.name = "arte"; g.add(f);
  }
  for (const { x, perfil, faixa: [de, fim] } of corposDaPeca(nome) || []) {
    const ate = nome === "basica" ? .5 : fim;
    console.log(nome, ((ate - de) / (Math.PI * 2 * raioNaAltura(perfil, (de + ate) / 2))).toFixed(4));
    const pontos = Array.from({ length: 120 }, (_, k) => de + (ate - de) * k / 119).map(y => new T.Vector2(raioNaAltura(perfil, y) + .0022, y));
    const f = new T.Mesh(new T.LatheGeometry(pontos, 200, -Math.PI), new T.MeshStandardMaterial({ name: "arte" }));
    f.position.x = x; f.name = "arte"; g.add(f);
  }
  const u = new Uint8Array(await new GLTFExporter().parseAsync(g, { binary: true })); let s = "";
  for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768));
  return btoa(s);
};
window.pronto = true;
</script>`;
const navegador = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), pagina = await navegador.newPage();
pagina.on("console", m => console.log(m.text()));
pagina.on("pageerror", e => console.error(e.message));
await pagina.route("http://cena.local/**", rota => {
  const c = new URL(rota.request().url()).pathname;
  if (c.startsWith("/modelo/")) return rota.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(fs.readFileSync(path.join(SERVIDOR, "loja/src/modelo", `${path.basename(c)}.ts`), "utf8")) + (c.endsWith("/pecas") ? `\n${EXTRAS}` : "") });
  if (c.startsWith("/three/")) return rota.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(SERVIDOR, "node_modules", c)) });
  return rota.fulfill({ contentType: "text/html", body: PAGINA });
});
await pagina.goto("http://cena.local/");
await pagina.waitForFunction("window.pronto");
for (const nome of ["caneca-branca", "caneca-preta", "garrafa-inox", "termica-breu", "basica", "chopp", "mousepad-retangular", "botton", "presente"])
  fs.writeFileSync(path.join(SAIDA, `${nome}.glb`), Buffer.from(await pagina.evaluate(n => window.exportar(n), nome), "base64"));
await navegador.close();
