import { arteDaMarca, type Arte } from "./artes";
import type { Marca } from "./marca";

const PECAS = { caneca: [0.3465, true], garrafa: [0.453, true], basica: [0.4939, true], chopp: [0.325, true], mousepad: [0.63 / 0.78, false], botton: [1, false], cor: [0.5, false] } as const;
type Lugar = [keyof typeof PECAS, Arte];

export const TOPO: ([keyof typeof PECAS, ...Arte[]])[] = [
  ["caneca", "mosaico", "lisa", "repetida"], ["caneca", "logoClaro", "pretaRepetida", "logoClaro"], ["caneca", "lisa", "repetida", "mosaico"], ["caneca", "faixa", "mosaico", "lisa"],
  ["garrafa", "logo"], ["garrafa", "logoClaro"], ["cor", "tinta"],
];
export const CENAS = {
  "equipe": [["garrafa", "rotulo"], ["caneca", "mosaico"], ["caneca", "logoClaro"]],
  "eventos": [["chopp", "logoClaro"], ["botton", "lisa"], ["cor", "tinta"]],
  "clientes": [["caneca", "faixa"], ["cor", "tinta"], ["caneca", "logoClaro"]],
  "fila": [["caneca", "mosaico"], ["caneca", "lisa"]],
  "peca-branca": [["caneca", "mosaico"]],
  "peca-alca": [["caneca", "logo"], ["cor", "tinta"]],
  "peca-preta": [["caneca", "logoClaro"]],
  "peca-inox": [["garrafa", "logo"]],
  "peca-basica": [["basica", "rotulo"]],
  "peca-chopp": [["chopp", "logoClaro"]],
  "peca-mousepad": [["mousepad", "mosaico"]],
  "peca-botton": [["botton", "lisa"]],
} satisfies Record<string, Lugar[]>;
export type Cena = keyof typeof CENAS;

export const pintarLugar = (marca: Marca, cor: string, [peca, arte]: Lugar) => arteDaMarca(marca, cor, arte, PECAS[peca][0], PECAS[peca][1]);
