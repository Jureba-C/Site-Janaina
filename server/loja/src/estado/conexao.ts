export function motivoDaFalha(erro: unknown, padrao: string): string {
  if (erro instanceof TypeError) return "Sem internet agora. Confira a conexão e tente de novo.";
  return erro instanceof Error ? erro.message : padrao;
}
