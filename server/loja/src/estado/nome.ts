import { useSyncExternalStore } from "react";
import { regras } from "../compartilhado";

const CHAVE = "arte_nome_v1";
let nome = "";
let carregado = false;
const ouvintes = new Set<() => void>();

function avisar() {
  for (const ouvinte of ouvintes) ouvinte();
}

function carregar() {
  carregado = true;
  try {
    nome = regras.limparNome(localStorage.getItem(CHAVE) || "");
  } catch {
    return;
  }
}

function recarregar() {
  const antes = nome;
  carregar();
  if (nome !== antes) avisar();
}

function assinar(ouvinte: () => void) {
  if (!ouvintes.size) {
    addEventListener("storage", recarregar);
    addEventListener("pageshow", recarregar);
  }
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
    if (ouvintes.size) return;
    removeEventListener("storage", recarregar);
    removeEventListener("pageshow", recarregar);
  };
}

export function nomeGuardado(): string {
  if (!carregado) carregar();
  return nome;
}

export function guardarNome(valor: string) {
  const limpo = regras.limparNome(valor);
  if (limpo === nomeGuardado()) return;
  nome = limpo;
  try {
    if (limpo) localStorage.setItem(CHAVE, limpo);
    else localStorage.removeItem(CHAVE);
  } catch {
    nome = limpo;
  }
  avisar();
}

export function useNome(): string {
  return useSyncExternalStore(assinar, nomeGuardado, () => "");
}
