const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const RAIZ = path.join(__dirname, "..");
const PORTA = 3396;

test("em manutenção, a página aparece com os estilos e as imagens dela", async t => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "manutencao-"));
  const origem = `http://localhost:${PORTA}`;
  const filho = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server.js"], {
    cwd: RAIZ, stdio: "ignore",
    env: { ...process.env, DB_PATH: path.join(pasta, "loja.db"), PORT: String(PORTA), CLIENT_ORIGIN: origem, NODE_ENV: "test", MAINTENANCE_MODE: "true", MP_ACCESS_TOKEN: "TEST-fake" },
  });
  t.after(() => { filho.kill(); fs.rmSync(pasta, { recursive: true, force: true }); });
  const pedir = rota => fetch(origem + rota, { headers: { accept: "text/html,*/*" } });
  let resposta;
  for(const limite = Date.now() + 15000; !resposta && Date.now() < limite;){
    resposta = await pedir("/").catch(() => new Promise(r => setTimeout(r, 150)));
  }
  assert.strictEqual(resposta?.status, 503);
  const html = await resposta.text();
  assert.match(html, /A loja volta em alguns minutos/);
  const arquivos = [...html.matchAll(/(?:href|src|srcset)="(\/(?:css|img)\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(arquivos.length >= 6);
  for(const arquivo of arquivos) assert.strictEqual((await pedir(arquivo)).status, 200, arquivo);
  assert.strictEqual((await pedir("/produto/1")).status, 503);
  assert.strictEqual((await pedir("/js/admin.js")).status, 503);
  assert.strictEqual((await pedir("/api/products")).status, 503);
});
