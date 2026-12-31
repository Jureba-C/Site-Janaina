"use strict";

const PAGINAS = "paginas-1";
const ARQUIVOS = "arquivos-1";
const IMAGENS = "imagens-1";
const BASE = "base-6";
const LIMITES = { [PAGINAS]: 40, [ARQUIVOS]: 80, [IMAGENS]: 300, [BASE]: 1 };
const SEM_INTERNET = "/sem-internet.html";
const ESPERA_DA_PAGINA = 10000;
const DA_LOJA = /^\/(?:$|busca$|empresas$|categoria\/|produto\/)/;
const DE_IMAGEM = /^\/(?:img|api\/products\/photos|api\/estampas)\/|^\/(?:favicon\.ico|apple-touch-icon\.png)$/;
const DE_ARQUIVO = /^\/(?:css|js)\//;
const NUNCA_MUDA = /^\/js\/loja\/[^/]+-[\w-]{8}\.(?:js|css)$|^\/api\/products\/photos\//;

function chaveDaPagina(url){
  if(url.pathname !== "/busca") return url.origin + url.pathname;
  const limpa = new URL("/busca", url.origin);
  for(const nome of ["q", "favoritos"]) if(url.searchParams.has(nome)) limpa.searchParams.set(nome, url.searchParams.get(nome));
  return limpa.href;
}

function gaveta(url){
  if(url.origin !== location.origin || url.pathname.endsWith(".mp4")) return null;
  if(DE_IMAGEM.test(url.pathname)) return IMAGENS;
  if(DE_ARQUIVO.test(url.pathname)) return ARQUIVOS;
  return DA_LOJA.test(url.pathname) ? PAGINAS : null;
}

async function guardar(nome, chave, resposta){
  if(!resposta.ok || resposta.redirected || resposta.status !== 200) return;
  const cache = await caches.open(nome);
  await cache.put(chave, resposta);
  const chaves = await cache.keys();
  await Promise.all(chaves.slice(0, Math.max(0, chaves.length - LIMITES[nome])).map(c => cache.delete(c)));
}

const guardarSemErro = (...dados) => guardar(...dados).catch(() => {});

async function buscarEGuardar(evento, nome, chave){
  const resposta = await fetch(evento.request);
  evento.waitUntil(guardarSemErro(nome, chave, resposta.clone()));
  return resposta;
}

async function abrirPagina(evento, url){
  const daLoja = DA_LOJA.test(url.pathname);
  const chave = chaveDaPagina(url);
  const guardada = daLoja ? await (await caches.open(PAGINAS)).match(chave) : undefined;
  const daRede = daLoja ? buscarEGuardar(evento, PAGINAS, chave) : fetch(evento.request);
  if(guardada) evento.waitUntil(daRede.catch(() => {}));
  try{
    if(!guardada) return await daRede;
    const resposta = await Promise.race([daRede, new Promise(pronto => setTimeout(pronto, ESPERA_DA_PAGINA, guardada))]);
    return resposta.status >= 500 ? guardada : resposta;
  }catch{
    return guardada || await caches.match(SEM_INTERNET) || Response.error();
  }
}

async function abrirArquivo(evento, url, nome){
  const chave = url.href;
  const guardada = await (await caches.open(nome)).match(chave);
  if(guardada && (NUNCA_MUDA.test(url.pathname) || url.searchParams.has("v"))) return guardada;
  const daRede = buscarEGuardar(evento, nome, chave);
  if(!guardada) return daRede;
  if(nome === ARQUIVOS && !url.pathname.endsWith(".woff2")) return daRede.catch(() => guardada);
  evento.waitUntil(daRede.catch(() => {}));
  return guardada;
}

async function guardarVisita(enderecos){
  let faltaram = 0;
  for(const endereco of enderecos){
    const url = new URL(endereco);
    const nome = gaveta(url);
    if(!nome) continue;
    const chave = nome === PAGINAS ? chaveDaPagina(url) : url.href;
    if(await (await caches.open(nome)).match(chave)) continue;
    const resposta = await fetch(chave).catch(() => null);
    if(resposta?.ok) await guardarSemErro(nome, chave, resposta);
    else faltaram++;
  }
  return faltaram;
}

async function preparar(){
  const pagina = await fetch(SEM_INTERNET, { cache: "no-cache" });
  const html = await pagina.clone().text();
  const partes = [...html.matchAll(/(?:href|src|srcset)="(\/(?:css|js|img)\/[^"]+)"/g)].map(m => new URL(m[1], location.origin).href);
  if(!pagina.ok || await guardarVisita(new Set(partes))) throw new Error("a tela de sem internet não veio inteira");
  await guardar(BASE, SEM_INTERNET, pagina);
}

self.addEventListener("install", evento => {
  self.skipWaiting();
  evento.waitUntil(preparar());
});

self.addEventListener("activate", evento => {
  evento.waitUntil((async () => {
    for(const nome of await caches.keys()) if(!(nome in LIMITES)) await caches.delete(nome);
    await self.clients.claim();
  })());
});

self.addEventListener("message", evento => {
  if(Array.isArray(evento.data?.guardar)) evento.waitUntil(guardarVisita(evento.data.guardar));
});

self.addEventListener("fetch", evento => {
  const { request } = evento;
  const url = new URL(request.url);
  if(request.method !== "GET" || url.origin !== location.origin || request.headers.has("range")) return;
  if(request.mode === "navigate"){
    evento.respondWith(abrirPagina(evento, url));
    return;
  }
  const nome = gaveta(url);
  if(nome && nome !== PAGINAS) evento.respondWith(abrirArquivo(evento, url, nome));
});
