import type { FotoEnviada } from "../tipos";

const locais = new Map<string, string>();

export function lembrarFotoLocal(id: string, arquivo: Blob) {
  if (typeof URL === "undefined" || !URL.createObjectURL) return;
  locais.set(id, URL.createObjectURL(arquivo));
}

export function urlDaFotoEnviada(foto: Pick<FotoEnviada, "id" | "chave">): string | null {
  return locais.get(foto.id) ?? `/api/personalizacao/fotos/${foto.id}?chave=${foto.chave}`;
}

const LADO_MAXIMO = 3000;
const TEMPO_LIMITE_MS = 90000;

async function reduzir(arquivo: File): Promise<Blob> {
  if (typeof createImageBitmap === "undefined" || arquivo.size < 1_500_000) return arquivo;
  try {
    const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
    const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
    if (escala === 1 && arquivo.size < 4_000_000) { bitmap.close(); return arquivo; }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    const contexto = canvas.getContext("2d");
    if (!contexto) { bitmap.close(); return arquivo; }
    contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>(ok => canvas.toBlob(ok, "image/jpeg", 0.92));
    return blob && blob.size < arquivo.size ? blob : arquivo;
  } catch {
    return arquivo;
  }
}

export async function enviarFoto(arquivo: File): Promise<{ id: string; chave: string; largura: number; altura: number }> {
  const dados = new FormData();
  const pronto = await reduzir(arquivo);
  dados.append("foto", pronto, pronto === arquivo ? arquivo.name : "foto.jpg");
  let resposta: Response;
  try {
    resposta = await fetch("/api/personalizacao/fotos", { method: "POST", body: dados, credentials: "same-origin", signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
  } catch (e) {
    if (e instanceof DOMException && e.name === "TimeoutError") throw new Error("A foto demorou demais para enviar. Confira a internet e tente de novo.");
    throw new Error("Sem conexão para enviar a foto. Confira a internet e tente de novo.");
  }
  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(corpo.error || "Não deu para enviar a foto. Tente de novo.");
  return { id: corpo.id, chave: corpo.chave, largura: corpo.largura, altura: corpo.altura };
}
