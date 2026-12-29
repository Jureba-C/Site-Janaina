import type { CSSProperties } from "react";

type Borradas = Record<string, [miniatura: string, proporcao: number]>;

let borradas: Borradas = {};

export function usarBorradas(novas: Borradas) {
  borradas = novas;
}

const achar = (nome: string) => borradas[nome.split("~")[0].replace(/^(larga|verso|vestida)-/, "mini-")];
const comoFundo = (b: Borradas[string] | undefined) => (b ? `url(data:image/webp;base64,${b[0]})` : undefined);

export function borrao(nome: string, noCelular?: string): CSSProperties | undefined {
  const grande = achar(nome), pequeno = noCelular ? achar(noCelular) : undefined;
  if (!grande) return undefined;
  return { "--borrao": comoFundo(grande), "--proporcao": grande[1], "--borrao-m": comoFundo(pequeno), "--proporcao-m": pequeno?.[1] } as CSSProperties;
}
