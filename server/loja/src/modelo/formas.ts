export type Ponto = [raio: number, y: number];

export interface Corpo {
  x: number;
  perfil: Ponto[];
  faixa: [de: number, ate: number];
}

const reto = (r: number, h: number): Ponto[] => [
  [0, 0.012], [r - 0.065, 0.012], [r - 0.06, 0], [r - 0.038, 0], [r - 0.023, 0.014], [r - 0.006, 0.05], [r, 0.1], [r, h * 0.55], [r, h - 0.04], [r - 0.001, h - 0.012], [r - 0.007, h], [r - 0.014, h - 0.003],
];
const conica = (r: number, h: number): Ponto[] => [
  [0, 0.012], [r * 0.6, 0.012], [r * 0.62, 0], [r * 0.7, 0], [r * 0.755, 0.02], [r * 0.84, 0.11], [r * 0.93, 0.24], [r * 0.985, 0.38], [r, 0.5], [r, h - 0.04], [r - 0.001, h - 0.012], [r - 0.007, h], [r - 0.014, h - 0.003],
];
const garrafa = (r: number, ombro: number, topo: number, gargalo: number): Ponto[] => [
  [0, 0], [r - 0.022, 0], [r - 0.006, 0.01], [r, 0.035], [r, 0.1], [r, ombro * 0.6], [r, ombro], [r - (r - gargalo) * 0.22, ombro + (topo - ombro) * 0.42], [gargalo + (r - gargalo) * 0.24, ombro + (topo - ombro) * 0.8], [gargalo, topo], [gargalo, topo + 0.012],
];
const swell = (r: number, h: number): Ponto[] => [
  [0, 0], [r - 0.02, 0], [r - 0.005, 0.01], [r, 0.04], [r, h * 0.2], [r, h * 0.46], [r * 0.97, h * 0.54], [r * 0.84, h * 0.65], [r * 0.66, h * 0.75], [r * 0.55, h * 0.83], [r * 0.53, h * 0.87],
];
const empilhavel = (e: number, y: number): Ponto[] => ([
  [0, 0.012], [0.185, 0.012], [0.19, 0], [0.215, 0.002], [0.226, 0.014], [0.236, 0.07], [0.248, 0.128], [0.29, 0.165], [0.312, 0.2], [0.318, 0.25], [0.32, 0.36], [0.321, 0.438], [0.317, 0.45], [0.309, 0.449],
] as Ponto[]).map(([r, a]) => [r * e, a * e + y]);
const copinho = (r: number, h: number, afina: number, y = 0.03): Ponto[] => ([
  [0, 0], [r * afina - 0.03, 0], [r * afina - 0.012, 0.008], [r * (afina + (1 - afina) * 0.6), h * 0.13], [r * 0.985, h * 0.32], [r, h * 0.5], [r, h - 0.02], [r - 0.005, h], [r - 0.012, h - 0.003],
] as Ponto[]).map(([x, a]) => [x, a + y]);

const um = (perfil: Ponto[], de: number, ate: number, x = 0): Corpo[] => [{ x, perfil, faixa: [de, ate] }];

export const FORMAS: Record<string, Corpo[]> = {
  "caneca": um(reto(0.31, 0.74), 0.04, 0.715, -0.1),
  "coracao": um(reto(0.31, 0.74), 0.04, 0.715, -0.12),
  "caneca-dourada": um(reto(0.31, 0.84), 0.04, 0.8, -0.1),
  "mini": um(reto(0.255, 0.55), 0.04, 0.525, -0.08),
  "imperial": um(reto(0.285, 0.78), 0.04, 0.755, -0.1),
  "perla": um([[0, 0.29], [0.2, 0.29], [0.252, 0.31], [0.275, 0.35], [0.284, 0.42], [0.286, 0.55], [0.286, 0.68], [0.285, 0.71], [0.279, 0.72], [0.271, 0.717]], 0.33, 0.69, -0.08),
  "esmaltada": um([[0, 0.01], [0.27, 0.01], [0.275, 0], [0.296, 0.004], [0.312, 0.022], [0.32, 0.07], [0.322, 0.2], [0.323, 0.4], [0.327, 0.485], [0.343, 0.53], [0.35, 0.542], [0.347, 0.554], [0.337, 0.553]], 0.04, 0.49, -0.1),
  "colher": um(conica(0.3, 0.74), 0.17, 0.715, -0.12),
  "colher-reta": um(reto(0.3, 0.7), 0.04, 0.675, -0.12),
  "silicone": um(conica(0.3, 0.72), 0.16, 0.7, -0.1),
  "faixa": um(reto(0.31, 0.74), 0.25, 0.715, -0.1),
  "tigela": um([[0, 0.014], [0.17, 0.014], [0.18, 0], [0.205, 0.002], [0.23, 0.02], [0.3, 0.085], [0.355, 0.185], [0.38, 0.31], [0.386, 0.45], [0.387, 0.55], [0.383, 0.565], [0.374, 0.562]], 0.14, 0.54, -0.1),
  "vidro": um([[0, 0], [0.265, 0], [0.284, 0.012], [0.291, 0.04], [0.293, 0.12], [0.294, 0.4], [0.295, 0.69], [0.295, 0.706], [0.288, 0.712], [0.281, 0.704]], 0.09, 0.67, -0.1),
  "mason": um([[0, 0], [0.19, 0], [0.216, 0.015], [0.226, 0.05], [0.227, 0.3], [0.226, 0.46], [0.216, 0.52], [0.186, 0.565], [0.178, 0.59], [0.178, 0.6]], 0.07, 0.46, -0.08),
  "copo": um([[0, 0], [0.165, 0], [0.186, 0.01], [0.198, 0.045], [0.2, 0.12], [0.2, 0.35], [0.2, 0.56], [0.194, 0.6], [0.174, 0.645], [0.168, 0.67], [0.171, 0.688], [0.165, 0.692]], 0.05, 0.57),
  "chopp": um([[0, 0], [0.225, 0], [0.242, 0.012], [0.248, 0.04], [0.244, 0.11], [0.236, 0.17], [0.235, 0.45], [0.238, 0.75], [0.238, 0.768], [0.231, 0.774], [0.225, 0.766]], 0.19, 0.67, -0.1),
  "cerveja": um([[0, 0.2], [0.05, 0.2], [0.1, 0.225], [0.145, 0.285], [0.17, 0.38], [0.176, 0.48], [0.168, 0.62], [0.154, 0.78], [0.148, 0.875], [0.145, 0.884], [0.138, 0.878]], 0.32, 0.72),
  "whisky": um([[0, 0], [0.205, 0], [0.222, 0.012], [0.229, 0.04], [0.238, 0.2], [0.254, 0.5], [0.254, 0.514], [0.247, 0.518], [0.241, 0.508]], 0.1, 0.49),
  "xicara": um(empilhavel(1, 0), 0.17, 0.43, -0.08),
  "torre": [0, 1].map(i => ({ x: -0.04, perfil: empilhavel(0.78, 0.045 + i * 0.335), faixa: [0.045 + i * 0.335 + 0.13, 0.045 + i * 0.335 + 0.336] })),
  "torre-4": [0, 1, 2, 3].map(i => ({ x: -0.03, perfil: empilhavel(0.5, 0.035 + i * 0.213), faixa: [0.035 + i * 0.213 + 0.085, 0.035 + i * 0.213 + 0.216] })),
  "xicara-branca": um(copinho(0.265, 0.4, 0.72), 0.12, 0.41, -0.05),
  "xicara-mini": um(copinho(0.25, 0.32, 0.66), 0.11, 0.33, -0.05),
  "xicara-expresso": um(copinho(0.225, 0.42, 0.88), 0.08, 0.43, -0.05),
  "xicara-completa": um(copinho(0.245, 0.45, 0.88), 0.08, 0.46, -0.05),
  "xicara-preta": um(copinho(0.225, 0.42, 0.88), 0.08, 0.43, -0.05),
  ...Object.fromEntries(["marrom", "verde", "rosa", "base", "breu"].map(tom => [`xicara-${tom}`, um(copinho(0.25, 0.36, 0.68), 0.12, 0.37, -0.05)])),
  "garrafa": um(swell(0.13, 0.9), 0.05, 0.42),
  "compacta": um(swell(0.15, 0.84), 0.05, 0.39),
  "termica": um(swell(0.13, 0.9), 0.05, 0.42),
  "glitter": um(swell(0.13, 0.9), 0.05, 0.42),
  "bicos": um(garrafa(0.155, 0.6, 0.7, 0.085), 0.05, 0.6, -0.06),
  "basica": um(garrafa(0.145, 0.58, 0.74, 0.072), 0.05, 0.58),
  "esportiva": um(garrafa(0.165, 0.58, 0.63, 0.15), 0.05, 0.58),
  "mosquetao": um(garrafa(0.165, 0.58, 0.72, 0.06), 0.05, 0.58),
  "infantil": um(garrafa(0.17, 0.54, 0.6, 0.15), 0.05, 0.54),
  "bambu": um(garrafa(0.15, 0.56, 0.66, 0.098), 0.05, 0.56),
  "celular": um(garrafa(0.16, 0.62, 0.7, 0.125), 0.05, 0.62),
  ...Object.fromEntries(["rosa", "base", "breu"].map(tom => [`garrafa-${tom}`, um(garrafa(0.155, 0.64, 0.75, 0.088), 0.05, 0.64)])),
  "grande": um(garrafa(0.205, 0.6, 0.71, 0.145), 0.05, 0.6),
  "difusor": um([[0, 0], [0.12, 0], [0.14, 0.01], [0.148, 0.035], [0.148, 0.1], [0.148, 0.4], [0.148, 0.67], [0.14, 0.7], [0.12, 0.715]], 0.08, 0.6),
  "termico": um([[0, 0.09], [0.14, 0.09], [0.155, 0.1], [0.16, 0.2], [0.168, 0.33], [0.186, 0.46], [0.205, 0.6], [0.212, 0.72], [0.213, 0.735]], 0.2, 0.7, -0.08),
  "inox": um(reto(0.265, 0.56), 0.04, 0.53, 0.02),
};

const NO_CORPO_DA_CANECA = /^(cheia-\w+|magica|(glow|perolada)-\w+|neon|espelhada)$/;

export const corposDaPeca = (nome: string): Corpo[] | undefined => { const peca = nome.split("~")[0]; return FORMAS[NO_CORPO_DA_CANECA.test(peca) ? "caneca" : peca] ?? FORMAS[peca.split("-").slice(0, 2).join("-")] ?? FORMAS[peca.split("-")[0]]; };

const MEIO_DO_CONJUNTO: Record<string, number> = { "abridor": 0.045, "espelho": 0.044, "coador-madeira": 0.04, "infusor": 0.036, "coador-metal": 0.03, "tampa": 0.03, "ipe-roxo": 0.023 };

export const eixoDaPeca = (peca: string): number => corposDaPeca(peca)?.[0].x ?? MEIO_DO_CONJUNTO[peca] ?? 0;

export function raioNaAltura(perfil: Ponto[], y: number): number {
  const i = perfil.findIndex(([, a], k) => k > 0 && a >= y && perfil[k - 1][1] < y);
  if (i < 0) return perfil[perfil.length - 1][0];
  const [[r0, y0], [r1, y1]] = [perfil[i - 1], perfil[i]];
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
}

export const INCLINA = (12 * Math.PI) / 180;
const DESCE = Math.sin(INCLINA);
export const ENCOLHE = Math.cos(INCLINA);
export const naTela = (y: number, z = 0) => 95 - 100 * (y * ENCOLHE - z * DESCE);

export interface CorpoNaTela { cx: number; cy: number; raio: number; queda: number; altura: number; contorno: string; lados: [number, number][] }

function contornar(perfil: Ponto[], [de, ate]: [number, number]): [number, number][] {
  const passos = Array.from({ length: 40 }, (_, i) => de + ((ate - de) * i) / 39).map(y => ({ r: raioNaAltura(perfil, y) * 100, y: naTela(y) }));
  const fundo = Math.max(...passos.map(p => p.y + p.r * DESCE)), topo = naTela(ate);
  return Array.from({ length: 30 }, (_, i) => {
    const y = topo + (fundo - topo) * Math.sin((i / 29) * (Math.PI / 2));
    return [y, Math.max(...passos.map(p => { const d = (y - p.y) / (p.r * DESCE); return Math.abs(d) < 1 ? p.r * Math.sqrt(1 - d * d) : 0; }))];
  });
}

const naTelaPorPeca = new Map<string, CorpoNaTela[] | undefined>();
export function corposNaTela(peca: string): CorpoNaTela[] | undefined {
  if (!naTelaPorPeca.has(peca)) naTelaPorPeca.set(peca, corposDaPeca(peca)?.map(({ x, perfil, faixa }) => {
    const meio = (faixa[0] + faixa[1]) / 2, raio = raioNaAltura(perfil, meio), boca = raioNaAltura(perfil, faixa[1]) * 100, lado = contornar(perfil, faixa);
    const lados = Array.from({ length: 30 }, (_, i) => faixa[1] - ((faixa[1] - faixa[0]) * i) / 29).map((y): [number, number] => [(meio - y) * 100 * ENCOLHE, raioNaAltura(perfil, y) / raio]);
    const pontos = [...lado.map(([y, m]) => [m, y]), ...lado.reverse().map(([y, m]) => [-m, y])].map(([m, y]) => `L${m.toFixed(1)} ${(y - naTela(meio, raio)).toFixed(1)}`).join("");
    const topo = (naTela(faixa[1]) - naTela(meio, raio)).toFixed(1);
    return {
      cx: 55 + x * 100, cy: naTela(meio, raio), raio: raio * 100, queda: raio * 100 * DESCE, altura: (faixa[1] - faixa[0]) * 100 * ENCOLHE, lados,
      contorno: `M${(-boca).toFixed(1)} ${topo}A${boca.toFixed(1)} ${(boca * DESCE).toFixed(1)} 0 0 0 ${boca.toFixed(1)} ${topo}${pontos}Z`,
    };
  }));
  return naTelaPorPeca.get(peca);
}

export const escalaDaArte = (raio: number, altura: number, area: { raio?: number | null; altura: number }) => Math.min(raio / (area.raio || 110), (altura * 0.94) / (area.altura || 1));
