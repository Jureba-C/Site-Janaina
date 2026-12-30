import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const AQUI = import.meta.dirname, SERVIDOR = path.join(AQUI, "../../../../server"), LOJA = process.env.LOJA || "http://localhost:4620";
const pedir = createRequire(path.join(SERVIDOR, "package.json"));
const { build } = await import(pathToFileURL(path.join(SERVIDOR, "node_modules/vite/dist/node/index.js")).href);
const daLoja = ["react/jsx-runtime", "react-dom/client", "react"].map(nome => ({ find: new RegExp(`^${nome}$`), replacement: pedir.resolve(nome) }));
const montar = async () => {
  const saida = await build({ configFile: false, logLevel: "error", root: AQUI, define: { "process.env.NODE_ENV": '"production"' }, oxc: { jsx: { runtime: "automatic" } }, resolve: { alias: daLoja }, build: { write: false, minify: false, rollupOptions: { input: path.join(AQUI, "exemplo.tsx"), output: { format: "iife" } } } });
  return [saida].flat()[0].output.find(a => a.type === "chunk").code;
};
const { readFile } = await import("node:fs/promises");
http.createServer(async (pedido, resposta) => {
  try {
    if (pedido.url === "/exemplo.js") return resposta.writeHead(200, { "content-type": "text/javascript" }).end(await montar());
    if (pedido.url === "/exemplo.css") return resposta.writeHead(200, { "content-type": "text/css" }).end(await readFile(path.join(AQUI, "exemplo.css")));
    const direcao = pedido.url.match(/^\/direcoes\/([a-z]+\.webp)?$/);
    if (direcao) return resposta.writeHead(200, { "content-type": direcao[1] ? "image/webp" : "text/html; charset=utf-8" }).end(await readFile(path.join(AQUI, "direcoes", direcao[1] || "index.html")));
    const abrir = pedido.url === "/", r = await fetch(LOJA + (abrir ? "/empresas" : pedido.url));
    const tipo = r.headers.get("content-type") || "application/octet-stream";
    if (!abrir) return resposta.writeHead(r.status, { "content-type": tipo }).end(Buffer.from(await r.arrayBuffer()));
    const pagina = (await r.text()).replace(/<script\b[\s\S]*?<\/script>/g, "").replace(/(<main[^>]*>)[\s\S]*?<\/main>/, '$1<div id="exemplo"></div></main>').replace("</head>", '<link rel="stylesheet" href="/exemplo.css"></head>').replace("</body>", '<script src="/exemplo.js"></script></body>');
    resposta.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(pagina);
  } catch (e) { resposta.writeHead(500).end(e.message); }
}).listen(4650, "127.0.0.1", () => console.log("http://localhost:4650"));
