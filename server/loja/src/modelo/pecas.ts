import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { corposDaPeca, raioNaAltura, type Ponto } from "./formas";

type Cor = [number, number, number];
type Curva = [number, number][];
type Opcoes = T.MeshPhysicalMaterialParameters;

let semente = 7;
export const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const tab = Array.from({ length: 65536 }, rnd);
const h = (x: number, y: number) => tab[(x & 255) + (y & 255) * 256];
const ruido = (x: number, y: number) => {
  const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v;
};
export const fbm = (x: number, y: number, n = 5) => {
  let s = 0, a = 0.5, t = 0;
  for (let i = 0; i < n; i++) { s += ruido(x, y) * a; t += a; x = x * 2.03 + 17; y = y * 2.03 + 31; a *= 0.5; }
  return s / t;
};
export function textura(w: number, hh: number, f: (u: number, v: number) => number[], srgb = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = hh;
  const g = c.getContext("2d")!, im = g.createImageData(w, hh);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    const p = f(x / w, y / hh), i = (y * w + x) * 4;
    im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 16;
  t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
  return t;
}
export const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
let detalhe = 2048;
export const usarDetalhe = (largura: number) => { detalhe = largura; };
export const madeira = (comp: number, alt: number, desl: number, cinza = false) => textura(detalhe, Math.max(64, Math.round(detalhe * alt / comp)), (u, v) => {
  const x = u * comp + desl, y = v * alt + desl * 3;
  const onda = fbm(x * 0.35, y * 1.6, 4) * 5.5 + fbm(x * 0.9, y * 5, 3) * 0.7;
  const anel = (y * 5.2 + onda) % 1, veio = Math.pow(Math.abs(anel - 0.5) * 2, 2.6);
  const fino = fbm(x * 3, y * 95, 3), poro = Math.pow(ruido(x * 7, y * 170), 9);
  if (cinza) { const k = 170 - veio * 38 - poro * 120 + (fino - 0.5) * 60; return [k, k, k]; }
  let c: number[] = mix([158, 104, 64], [190, 134, 88], fbm(x * 0.5, y * 0.9, 3));
  c = mix(c, [118, 70, 40], veio * 0.5);
  c = mix(c, [120, 70, 36], Math.max(0, fino - 0.5) * 1.1);
  return mix(c, [84, 46, 22], Math.min(1, poro * 0.8));
}, !cinza);
const guardadas = new Map<string, T.Texture>();
const umaVez = (chave: string, criar: () => T.Texture) => {
  if (!guardadas.has(chave)) guardadas.set(chave, criar());
  return guardadas.get(chave)!;
};
const grao = () => umaVez("grao", () => textura(512, 512, (u, v) => { const k = fbm(u * 30, v * 30, 5) * 170 + fbm(u * 150, v * 150, 3) * 60; return [k, k, k]; }, false));
const pontinhos = (cor: string) => umaVez(`glitter${cor}`, () => {
  const [r, g, b] = new T.Color(cor).convertLinearToSRGB().toArray().map(v => v * 255) as Cor;
  const t = textura(1024, 512, () => { const k = Math.random(), brilho = k > 0.95 ? 110 : k > 0.82 ? 48 : (k - 0.5) * 80; return [r + brilho, g + brilho, b + brilho]; });
  t.repeat.set(2, 1);
  return t;
});

const BORDA_DO_VIDRO = "float lado = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); diffuseColor.a = mix(diffuseColor.a, .78, pow(lado, 2.6)); outgoingLight *= 1. - .42 * pow(lado, 3.);\n#include <opaque_fragment>";
const soReflexo = <M extends T.Material>(m: M, forca = 0.3, deVidro = false): M => {
  m.customProgramCacheKey = () => `reflexo${forca}${deVidro}`;
  m.onBeforeCompile = s => {
    if (deVidro) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", BORDA_DO_VIDRO);
    s.fragmentShader = s.fragmentShader
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n iblIrradiance *= .1; radiance *= ${forca.toFixed(2)};`)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n clearcoatSpecularDirect = vec3(0.);" + (forca > 0.5 ? " reflectedLight.directSpecular = vec3(0.);" : ""));
  };
  return m;
};
const lustroso = (forca: number, brilho: number) => {
  const m = soReflexo(new T.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.4 }), brilho), base = m.onBeforeCompile;
  m.customProgramCacheKey = () => `lustroso${forca}${brilho}`;
  m.onBeforeCompile = (s, renderizador) => {
    base.call(m, s, renderizador);
    s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n totalEmissiveRadiance += pow(diffuseColor.rgb, vec3(1.25)) * ${forca.toFixed(2)};`);
  };
  return m;
};
export const ceramica = (cor: string, o: Opcoes = {}) => soReflexo(new T.MeshPhysicalMaterial({
  color: new T.Color(cor).multiplyScalar(0.86), roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.8, side: T.DoubleSide, ...o,
}));
const FOSCO: Opcoes = { roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.42, envMapIntensity: 0.5 };
const metal = (cor: string, o: Opcoes = {}, forca = 0.34) => soReflexo(new T.MeshPhysicalMaterial({ color: new T.Color(cor).multiplyScalar(0.95), metalness: 0.82, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.12, envMapIntensity: 0.8, side: T.DoubleSide, ...o }), forca);
const espelho = (cor: string) => metal(cor, { metalness: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.95 }, 1.05);
const glitter = (cor: string) => soReflexo(new T.MeshPhysicalMaterial({ map: pontinhos(cor), roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 0.6, side: T.DoubleSide }));
const vidro = (opacity: number, cor = "#EDF2F2") => soReflexo(new T.MeshPhysicalMaterial({ color: cor, transparent: true, opacity, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.8, side: T.DoubleSide, depthWrite: false }), 0.3, true);
const jateado = () => ceramica("#EAF0F0", { transparent: true, opacity: 0.7, roughness: 0.75, clearcoat: 0.3, clearcoatRoughness: 0.5, envMapIntensity: 0.4 });
const plastico = (cor: string) => ceramica(cor, { roughness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.25 });
const bambu = () => new T.MeshStandardMaterial({ map: umaVez("bambu", () => madeira(1, 0.4, 55)), color: new T.Color(1.75, 1.95, 1.95), roughness: 0.6 });

const LOUCA = "#EDEAE6", PRETO = "#24211F", ACO = "#D5D8DB";
const CORES: Record<string, string> = {
  rosa: "#DE7F9E", azul: "#2272BC", amarela: "#EDBB25", verde: "#2B7A4B", vermelha: "#C2302D", clara: "#5DB4DA", marinho: "#25336E", laranja: "#E0701F", roxa: "#66408A", vinho: "#7A2438", limao: "#93BE34", alcapreta: PRETO, magenta: "#98308A",
};
const DA_COLHER: Record<string, Record<string, string>> = {
  conica: { laranja: "#E0701F", amarela: "#E3BC3E", vinho: "#94203A", azul: "#214B8A", preta: PRETO },
  reta: { azul: "#2187B0", amarela: "#E3BC3E", verde: "#79B67A", laranja: "#E0701F", vermelha: "#C2242F", rosa: "#D184A9" },
  magica: { laranja: "#E77F1D", verde: "#56A82A", azul: "#1E48A6", vermelha: "#C01820", rosa: "#DE7FA3", amarela: "#EDBB25" },
};

let obj = new T.Group();
let livre: string | null = null;
const corDe = (tabela: Record<string, string>, tom: string) => livre ?? tabela[tom];
const add = (g: T.BufferGeometry, m: T.Material | T.Material[], x = 0, y = 0, z = 0, pai: T.Object3D = obj) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  pai.add(o);
  return o;
};
const torno = (pts: Curva | Ponto[], voltas = 128) => new T.LatheGeometry(
  new T.CatmullRomCurve3(pts.map(([r, y]) => new T.Vector3(r, y, 0)), false, "centripetal").getPoints(Math.min(300, pts.length * 22)).map(p => new T.Vector2(Math.max(0, p.x), p.y)), voltas);
const fio = (pts: [number, number, number][], raio: number, m: T.Material, x = 0, y = 0, z = 0, fechado = false, pai: T.Object3D = obj) =>
  add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), fechado, "centripetal"), 90, raio, 14, fechado), m, x, y, z, pai);
const alca = (pts: Curva, larg: number, esp: number, m: T.Material, x = 0, y = 0) => {
  const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0)), false, "centripetal"), g = new T.TubeGeometry(c, 110, 1, 24), n = g.attributes.position;
  for (let i = 0; i <= 110; i++) {
    const p = c.getPointAt(i / 110), tg = c.getTangentAt(i / 110), ex = 1 + 0.35 * Math.pow(Math.abs(i / 55 - 1), 6);
    for (let j = 0; j <= 24; j++) {
      const a = (j / 24) * Math.PI * 2, d = Math.cos(a) * esp * ex;
      n.setXYZ(i * 25 + j, p.x - tg.y * d, p.y + tg.x * d, Math.sin(a) * larg * ex);
    }
  }
  g.computeVertexNormals();
  return add(g, m, x, y);
};
const caixa = (w: number, a: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, a, d, 5, r);

const dentroDe = (perfil: Ponto[], parede: number, chao: number, ate = perfil[perfil.length - 1][1]): Ponto[] => {
  const passos = Array.from({ length: 9 }, (_, i) => ate - 0.035 - ((ate - 0.035 - chao - 0.05) * i) / 8);
  const [r, y] = perfil[perfil.length - 1];
  return [[r + 0.001, y], [r - 0.007, y - 0.009], ...passos.map((a): Ponto => [raioNaAltura(perfil, a) - parede, a]), [raioNaAltura(perfil, chao + 0.05) - parede - 0.04, chao + 0.008], [0, chao]];
};
const louca = (nome: string, fora: T.Material, dentro: T.Material, parede = 0.022, chao = 0.03) => {
  for (const c of corposDaPeca(nome)!) {
    add(torno(c.perfil), fora, c.x);
    add(torno(dentroDe(c.perfil, parede, c.perfil[0][1] + chao)), dentro, c.x);
  }
};
const casco = (nome: string, m: T.Material) => { const [c] = corposDaPeca(nome)!; return add(torno(c.perfil), m, c.x); };
const eixo = (nome: string) => corposDaPeca(nome)![0].x;

const ALCA_C: Curva = [[0.292, 0.6], [0.37, 0.612], [0.47, 0.585], [0.515, 0.48], [0.51, 0.33], [0.45, 0.2], [0.36, 0.15], [0.29, 0.165]];
const CORACAO: Curva = Array.from({ length: 49 }, (_, i) => {
  const t = -Math.PI / 2 + (i / 48) * Math.PI * 2;
  return [0.482 + Math.sin(t) ** 3 * 0.182, 0.385 + ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * 0.182];
});
const move = (pts: Curva, dx: number, ey = 1, ex = 1, dy = 0): Curva => pts.map(([x, y]) => [0.29 + (x - 0.29) * ex + dx, y * ey + dy]);

const colher = (m: T.Material, x: number, y: number, comprimento: number) => {
  const g = new T.Group();
  g.position.set(x, y, 0.012);
  g.rotation.z = -0.07;
  obj.add(g);
  fio([[0, 0, 0], [0, comprimento * 0.5, 0], [0, comprimento, 0]], 0.015, m, 0, 0, 0, false, g);
  const concha = add(new T.SphereGeometry(0.078, 40, 28), m, 0, comprimento + 0.07, 0, g);
  concha.scale.set(0.82, 1.28, 0.36);
};
const pires = (r: number, m: T.Material, x: number) => add(torno([[0, 0.012], [r * 0.44, 0.012], [r * 0.47, 0], [r * 0.56, 0.004], [r * 0.8, 0.034], [r * 0.98, 0.06], [r, 0.068], [r * 0.98, 0.073], [r * 0.79, 0.053], [r * 0.56, 0.026], [r * 0.48, 0.022], [0, 0.022]]), m, x);
const tampa = (r: number, de: number, ate: number, m: T.Material, x = 0) => add(torno([[0, de], [r - 0.008, de], [r - 0.001, de + 0.007], [r, de + 0.02], [r, ate - 0.022], [r - 0.004, ate - 0.007], [r - 0.016, ate], [0, ate]]), m, x);
const canudoDeVidro = (y: number, x: number) => fio([[x - 0.03, 0.12, 0], [x + 0.02, y, 0.01], [x + 0.034, y + 0.1, 0.01], [x + 0.075, y + 0.155, 0.01], [x + 0.13, y + 0.19, 0.01]], 0.0125, vidro(0.62, "#DDE9EA"));

const xicaraComPires = (nome: string, corpo: T.Material, interior: T.Material, prato: T.Material, asa: T.Material, raioDoPires: number) => {
  const [{ perfil, x }] = corposDaPeca(nome)!, topo = perfil[perfil.length - 1][1], r = raioNaAltura(perfil, topo * 0.6);
  pires(raioDoPires, prato, x);
  louca(nome, corpo, interior, 0.02, 0.03);
  const a = topo - 0.03;
  alca([[r - 0.014, a * 0.88], [r + 0.055, a * 0.92], [r + 0.125, a * 0.86], [r + 0.15, a * 0.68], [r + 0.115, a * 0.47], [r + 0.045, a * 0.4], [raioNaAltura(perfil, a * 0.4) - 0.01, a * 0.41]], 0.032, 0.018, asa, x);
};
const torre = (nome: string, e: number) => {
  const corpos = corposDaPeca(nome)!, m = ceramica(LOUCA), arame = metal("#B9BEC3");
  louca(nome, m, m, 0.02 * e, 0.03);
  for (const c of corpos) alca(([[0.312, 0.385], [0.37, 0.4], [0.43, 0.38], [0.45, 0.31], [0.42, 0.24], [0.36, 0.215], [0.3, 0.215]] as Curva).map(([a, b]) => [a * e, b * e + c.perfil[1][1] - 0.012 * e]), 0.036 * e, 0.02 * e, m, c.x);
  const x = corpos[0].x, r = 0.345 * e, alto = corpos[corpos.length - 1].perfil.at(-1)![1] + 0.022, grossura = 0.0085;
  const aro = (raio: number, y: number) => { const a = add(new T.TorusGeometry(raio, grossura, 12, 90), arame, x, y); a.rotation.x = Math.PI / 2; };
  aro(r * 1.3, 0.01);
  aro(r * 0.8, 0.03);
  for (const a of [0.62, 2.35, 3.93, 5.5]) {
    const cos = Math.cos(a), sen = Math.sin(a);
    fio([[cos * r * 1.3, 0.01, sen * r * 1.3], [cos * r * 1.02, 0.035, sen * r * 1.02], [cos * r, 0.1, sen * r], [cos * r, alto - 0.03, sen * r], [cos * r * 0.97, alto, sen * r * 0.97]], grossura, arame, x);
  }
  aro(r * 0.97, alto);
};
const copoDeBambu = (nome: string, m: T.Material, transparente: boolean) => {
  casco(nome, m).castShadow = !transparente;
  if (transparente) add(torno([[0, 0.004], [0.16, 0.004], [0.18, 0.014], [0.188, 0.045], [0.17, 0.075], [0, 0.08]]), vidro(0.5));
  tampa(0.186, 0.684, 0.732, bambu());
  canudoDeVidro(0.765, 0.045);
};

type Montador = (tom: string, nome: string) => void;
const caneca = (nome: string, fora: T.Material, dentro: T.Material, asa: T.Material, coracao = false) => {
  louca(nome, fora, dentro);
  alca(coracao ? CORACAO : ALCA_C, coracao ? 0.04 : 0.046, coracao ? 0.025 : 0.027, asa, eixo(nome));
};
const inteira = (nome: string, m: T.Material, dentro: T.Material = ceramica(LOUCA)) => caneca(nome, m, dentro, m);
const swell = (nome: string, m: T.Material, capa: T.Material) => {
  casco(nome, m);
  const y = corposDaPeca(nome)![0].perfil.at(-1)![1], r = corposDaPeca(nome)![0].perfil.at(-1)![0];
  add(torno([[0, y - 0.008], [r + 0.001, y - 0.008], [r + 0.003, y], [r - 0.002, y + 0.09], [r - 0.006, y + 0.112], [r - 0.02, y + 0.12], [0, y + 0.12]]), capa);
};

const FAMILIAS: Record<string, Montador> = {
  caneca(tom, nome) {
    const branco = ceramica(LOUCA);
    if (tom === "preta") { const m = ceramica(PRETO, { envMapIntensity: 0.62 }); caneca(nome, m, m, m); return; }
    if (tom === "dourada") {
      const ouro = espelho("#D9A94A"), x = eixo(nome);
      louca(nome, branco, branco);
      alca(move(ALCA_C, 0, 1.14), 0.044, 0.027, ouro, x);
      const fita = add(new T.TorusGeometry(0.302, 0.0095, 14, 120), ouro, x, 0.834);
      fita.rotation.x = Math.PI / 2;
      return;
    }
    const cor = livre ? ceramica(livre) : CORES[tom] ? ceramica(CORES[tom]) : branco;
    caneca(nome, branco, cor, cor);
  },
  coracao(tom, nome) {
    const cor = ceramica(corDe({ branca: LOUCA, vermelha: "#B8262D", azul: "#2B96C8", lilas: "#AB92CB", amarela: "#EDBB25", preta: PRETO }, tom));
    caneca(nome, ceramica(LOUCA), cor, cor, true);
  },
  cheia(tom) {
    const m = tom === "prata" ? metal(ACO) : ceramica(corDe({ azul: "#8FC4E4", rosa: "#EDB2BC", agua: "#93D6C2", verde: "#79AE93", amarela: "#E6C76C" }, tom), FOSCO);
    louca("caneca", m, tom === "prata" ? m : ceramica(LOUCA));
    alca(ALCA_C, 0.046, 0.027, m, eixo("caneca"));
  },
  magica: () => inteira("caneca", ceramica(PRETO, FOSCO)),
  glow: tom => inteira("caneca", glitter(corDe({ prata: "#999EA6", dourada: "#9E7236", azul: "#3787B8" }, tom))),
  perolada: tom => inteira("caneca", ceramica(corDe({ prata: "#8E9297", dourada: "#D09A30", rosa: "#E58BAA" }, tom), { metalness: 0.35, roughness: 0.32, sheen: 0.6, sheenColor: new T.Color("#FFE3EC") })),
  neon: () => inteira("caneca", ceramica("#C4F01E", { emissive: "#8FB800", emissiveIntensity: 0.22 })),
  espelhada: () => inteira("caneca", espelho("#D2A548")),
  faixa(tom, nome) {
    const branco = ceramica(LOUCA);
    caneca(nome, branco, branco, branco);
    add(torno([[0.2885, 0.014], [0.3055, 0.05], [0.3118, 0.1], [0.312, 0.22]]), glitter(corDe({ roxa: "#8F52AB", turquesa: "#29A6A8", dourada: "#B9962F" }, tom)), eixo(nome));
  },
  mini(_tom, nome) {
    const m = ceramica(LOUCA);
    louca(nome, m, m);
    alca([[0.238, 0.45], [0.31, 0.462], [0.39, 0.435], [0.42, 0.34], [0.395, 0.23], [0.32, 0.17], [0.238, 0.175]], 0.04, 0.024, m, eixo(nome));
  },
  imperial(tom, nome) {
    const cor = ceramica(corDe(CORES, tom));
    louca(nome, ceramica(LOUCA), cor);
    alca([[0.268, 0.625], [0.33, 0.672], [0.41, 0.69], [0.475, 0.655], [0.49, 0.575], [0.455, 0.475], [0.385, 0.375], [0.32, 0.29], [0.268, 0.235]], 0.034, 0.021, cor, eixo(nome));
  },
  perla(_tom, nome) {
    const m = ceramica("#A794C6"), x = eixo(nome), V = 96, N = 26, v: number[] = [], ix: number[] = [];
    louca(nome, m, m, 0.022, 0.04);
    for (let i = 0; i <= N; i++) {
      const t = i / N, s = t * t * (3 - 2 * t), y = 0.012 + t * 0.305, r = 0.186 + 0.072 * s - (i ? 0 : 0.012), p = 5.5 - 3.5 * s;
      for (let j = 0; j <= V; j++) {
        const a = (j / V) * Math.PI * 2 + 0.35, c = Math.cos(a), d = Math.sin(a), k = r / Math.pow(Math.abs(c) ** p + Math.abs(d) ** p, 1 / p);
        const gira = 0.35;
        v.push(k * (c * Math.cos(gira) - d * Math.sin(gira)), y, k * (c * Math.sin(gira) + d * Math.cos(gira)));
        if (i < N && j < V) { const q = i * (V + 1) + j; ix.push(q, q + 1, q + V + 1, q + 1, q + V + 2, q + V + 1); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    add(g, m, x);
    alca([[0.27, 0.62], [0.33, 0.645], [0.42, 0.63], [0.45, 0.555], [0.43, 0.46], [0.36, 0.405], [0.265, 0.4]], 0.036, 0.021, m, x);
  },
  esmaltada(tom, nome) {
    const m = ceramica(corDe({ verde: "#A2C75C", amarela: "#EBCB63", rosa: "#BC7362" }, tom)), x = eixo(nome);
    louca(nome, m, m, 0.02);
    const fita = add(new T.TorusGeometry(0.3435, 0.0072, 12, 130), espelho("#C99A3E"), x, 0.55);
    fita.rotation.x = Math.PI / 2;
    alca([[0.31, 0.41], [0.38, 0.425], [0.46, 0.4], [0.49, 0.315], [0.465, 0.22], [0.39, 0.165], [0.31, 0.17]], 0.04, 0.022, m, x);
  },
  colher(tom, nome) {
    const cor = ceramica(corDe(DA_COLHER[tom === "quente" ? "magica" : tom], nome.split("-")[2])), x = eixo(nome), fora = tom === "magica" ? ceramica(PRETO, FOSCO) : ceramica(LOUCA);
    louca(nome, fora, cor, 0.022, 0.03);
    alca(tom === "reta"
      ? [[0.285, 0.52], [0.36, 0.525], [0.46, 0.5], [0.505, 0.4], [0.47, 0.27], [0.38, 0.215], [0.285, 0.21]]
      : [[0.285, 0.575], [0.36, 0.595], [0.455, 0.565], [0.5, 0.45], [0.47, 0.3], [0.38, 0.2], [0.27, 0.17]], 0.036, 0.022, /magica|quente/.test(tom) ? fora : cor, x);
    colher(cor, x + 0.395, 0.085, 0.62);
  },
  silicone(tom, nome) {
    const coracao = tom === "coracao", m = ceramica(LOUCA), borracha = ceramica(corDe({ coracao: "#D98A97", azul: "#35269A", cinza: "#6C727A", turquesa: "#4391A8", preta: PRETO }, tom), { roughness: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.5 }), x = eixo(nome);
    louca(nome, m, m);
    add(torno([[0, 0], [0.19, 0], [0.222, 0.004], [0.232, 0.02], [0.2665, 0.13], [0.2665, 0.14], [0.262, 0.142]]), borracha, x);
    add(torno([[0.288, 0.7], [0.309, 0.702], [0.312, 0.712], [0.312, 0.742], [0.304, 0.757], [0.26, 0.772], [0.16, 0.784], [0, 0.786]]), borracha, x);
    const bico = add(caixa(0.1, 0.022, 0.05, 0.01), borracha, x, 0.783, 0.18);
    bico.rotation.x = 0.1;
    alca(coracao ? CORACAO : ALCA_C, 0.042, 0.025, m, x);
  },
  tigela(_tom, nome) {
    const m = ceramica(LOUCA);
    louca(nome, m, m, 0.024, 0.035);
    alca([[0.375, 0.46], [0.44, 0.475], [0.52, 0.45], [0.545, 0.36], [0.51, 0.265], [0.43, 0.215], [0.35, 0.215]], 0.04, 0.023, m, eixo(nome));
  },
  vidro(tom, nome) {
    const x = eixo(nome), fosco = tom === "jateado";
    casco(nome, fosco ? jateado() : vidro(0.13)).castShadow = fosco;
    if (fosco) add(torno(dentroDe(corposDaPeca(nome)![0].perfil, 0.022, 0.05)), ceramica("#E3E8E7", { roughness: 0.8, clearcoat: 0.2 }), x);
    else {
      add(torno(dentroDe(corposDaPeca(nome)![0].perfil, 0.024, 0.07)), vidro(0.1), x).castShadow = false;
      add(torno([[0, 0.004], [0.26, 0.004], [0.276, 0.016], [0.28, 0.045], [0.262, 0.07], [0, 0.07]]), vidro(0.5), x);
    }
    const asa = fosco ? jateado() : vidro(0.6);
    alca(tom === "coracao" ? move(CORACAO, -0.015, 0.97) : move(ALCA_C, -0.012, 0.96), 0.038, 0.026, asa, x);
  },
  mason(_tom, nome) {
    const x = eixo(nome), prata = metal("#C6CACD");
    casco(nome, vidro(0.2, "#EEF4F2")).castShadow = false;
    add(torno([[0, 0.012], [0.19, 0.012], [0.212, 0.035], [0.205, 0.065], [0, 0.07]]), vidro(0.5, "#EEF4F2"), x);
    for (const y of [0.505, 0.53]) { const a = add(new T.TorusGeometry(y === 0.505 ? 0.2185 : 0.212, 0.0055, 10, 90), vidro(0.5, "#EEF4F2"), x, y); a.rotation.x = Math.PI / 2; }
    alca([[0.218, 0.47], [0.3, 0.485], [0.38, 0.465], [0.405, 0.38], [0.4, 0.24], [0.365, 0.165], [0.29, 0.135], [0.218, 0.135]], 0.036, 0.026, vidro(0.6, "#EEF4F2"), x);
    add(torno([[0, 0.585], [0.188, 0.585], [0.194, 0.591], [0.194, 0.618], [0.198, 0.623], [0.194, 0.628], [0.194, 0.655], [0.186, 0.664], [0.168, 0.664], [0.163, 0.658], [0, 0.658]]), prata, x);
    const listras = textura(64, 256, (u, v) => ((u * 2 + v * 9) % 1 < 0.42 ? [203, 45, 62] : [250, 246, 242]));
    const canudo = add(new T.CylinderGeometry(0.0165, 0.0165, 0.86, 24), ceramica("#FFFFFF", { map: listras }), x + 0.05, 0.505, 0.01);
    canudo.rotation.z = -0.1;
  },
  copo(tom, nome) { copoDeBambu(nome, tom === "transparente" ? vidro(0.14) : jateado(), tom === "transparente"); },
  chopp(_tom, nome) {
    const x = eixo(nome);
    add(torno([[0, 0.1], [0.19, 0.1], [0.212, 0.115], [0.2165, 0.18], [0.217, 0.4], [0.219, 0.6], [0.219, 0.615], [0.2, 0.62], [0, 0.62]]), ceramica("#CC6A00", { emissive: "#B85400", emissiveIntensity: 0.2, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.4, envMapIntensity: 0.25 }), x);
    add(torno([[0, 0.612], [0.2, 0.612], [0.219, 0.616], [0.222, 0.67], [0.224, 0.76], [0.214, 0.79], [0.175, 0.81], [0.1, 0.82], [0, 0.823]]), new T.MeshStandardMaterial({ color: "#FBF3E2", roughness: 0.95, bumpMap: grao(), bumpScale: 0.8 }), x);
    casco(nome, vidro(0.02)).castShadow = false;
    add(torno([[0, 0.004], [0.22, 0.004], [0.238, 0.016], [0.242, 0.045], [0.236, 0.105], [0.2, 0.115], [0, 0.115]]), vidro(0.5), x);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, g = add(new T.SphereGeometry(0.026, 16, 12), vidro(0.3), x + Math.cos(a) * 0.226, 0.06, Math.sin(a) * 0.226); g.scale.set(1, 1.5, 1); g.castShadow = false; }
    alca([[0.226, 0.63], [0.31, 0.65], [0.41, 0.625], [0.45, 0.52], [0.445, 0.34], [0.4, 0.215], [0.32, 0.18], [0.226, 0.2]], 0.042, 0.031, vidro(0.62), x);
  },
  cerveja(tom, nome) {
    const m = tom === "transparente" ? vidro(0.2) : jateado();
    casco(nome, m);
    if (tom !== "transparente") add(torno(dentroDe(corposDaPeca(nome)![0].perfil, 0.014, 0.23)), ceramica("#E3E8E7", { roughness: 0.8, clearcoat: 0.2 }));
    add(torno([[0, 0], [0.135, 0], [0.147, 0.006], [0.146, 0.015], [0.1, 0.028], [0.05, 0.05], [0.034, 0.085], [0.033, 0.13], [0.042, 0.17], [0.07, 0.205], [0, 0.212]]), tom === "transparente" ? vidro(0.5) : m);
  },
  whisky(_tom, nome) {
    add(torno([[0, 0.085], [0.2, 0.085], [0.211, 0.098], [0.217, 0.16], [0.224, 0.27], [0.2255, 0.292], [0.222, 0.3], [0.2, 0.301], [0, 0.301]]), ceramica("#DDA059", { emissive: "#C98A3A", emissiveIntensity: 0.1, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.4, envMapIntensity: 0.25 }));
    casco(nome, vidro(0.03)).castShadow = false;
    add(torno([[0, 0.004], [0.2, 0.004], [0.217, 0.016], [0.222, 0.045], [0.214, 0.08], [0, 0.083]]), vidro(0.58));
  },
  xicara(tom, nome) {
    const branco = ceramica(LOUCA);
    if (!tom || tom === "ipe") {
      const m = tom ? branco : ceramica("#E9E1CF");
      louca("xicara", m, m, 0.022, 0.035);
      alca([[0.312, 0.385], [0.37, 0.402], [0.45, 0.385], [0.48, 0.31], [0.45, 0.235], [0.375, 0.2], [0.3, 0.2]], 0.038, 0.021, m, eixo("xicara"));
      return;
    }
    const petit = corDe({ marrom: "#6B4636", verde: "#B4D3BD", rosa: "#EBC3C1" }, tom);
    if (petit) { const cor = ceramica(petit, FOSCO), fora = ceramica(LOUCA, FOSCO); xicaraComPires(nome, fora, cor, cor, tom === "marrom" ? cor : fora, 0.41); return; }
    if (tom === "preta") { const m = ceramica(PRETO, { ...FOSCO, clearcoat: 0.7 }); xicaraComPires(nome, m, branco, branco, m, 0.42); return; }
    xicaraComPires(nome, branco, branco, branco, branco, tom === "branca" ? 0.44 : tom === "completa" ? 0.45 : tom === "mini" ? 0.43 : 0.4);
    if (tom === "completa") {
      const g = new T.Group();
      g.position.set(-0.25, 0.088, 0.31);
      g.scale.setScalar(1.25);
      g.rotation.set(0, 0.5, 0.05);
      obj.add(g);
      fio([[0, 0, 0], [0.13, 0.008, 0], [0.3, 0.014, 0]], 0.0125, branco, 0, 0, 0, false, g);
      add(new T.SphereGeometry(0.05, 32, 22), branco, -0.045, 0, 0, g).scale.set(1.25, 0.3, 0.8);
    }
  },
  torre(tom, nome) { torre(nome, tom === "4" ? 0.5 : 0.78); },
  garrafa(tom, nome) {
    if (tom === "rosa" || livre) {
      const m = ceramica(livre ?? "#E79CAE", FOSCO);
      casco(nome, m);
      tampa(0.09, 0.768, 0.925, m);
      return;
    }
    swell(nome, metal(ACO), metal("#C2C5C9"));
  },
  compacta: (_tom, nome) => swell(nome, metal("#A79C90"), metal("#B9B3AB")),
  termica: (tom, nome) => swell(nome, livre ? ceramica(livre) : tom === "branca" ? ceramica(LOUCA) : metal(ACO), metal("#B9BDC1")),
  glitter: (tom, nome) => swell(nome, glitter(corDe({ dourada: "#D9B25A", rosa: "#DE8FB5", prata: "#C9CBCF" }, tom)), metal("#C2C5C9")),
  bicos(_tom, nome) {
    const x = eixo(nome), preto = plastico("#2A2827");
    casco(nome, metal(ACO));
    tampa(0.098, 0.7, 0.785, preto, x);
    add(torno([[0, 0.78], [0.05, 0.78], [0.044, 0.82], [0.04, 0.845], [0.052, 0.85], [0.054, 0.875], [0.046, 0.888], [0, 0.89]]), preto, x);
    const outro = new T.Group();
    outro.position.set(0.24, 0, 0.12);
    obj.add(outro);
    add(torno([[0, 0], [0.09, 0], [0.098, 0.008], [0.098, 0.068], [0.09, 0.08], [0.05, 0.084], [0.044, 0.12], [0.052, 0.13], [0.052, 0.155], [0.044, 0.166], [0, 0.168]]), preto, 0, 0, 0, outro);
    const argola = add(new T.TorusGeometry(0.036, 0.009, 12, 40), preto, 0.128, 0.03, 0, outro);
    argola.rotation.x = Math.PI / 2;
  },
  basica(_tom, nome) {
    const aco = metal(ACO);
    casco(nome, aco);
    add(torno([[0, 0.745], [0.077, 0.745], [0.079, 0.753], [0.078, 0.85], [0.07, 0.885], [0.045, 0.903], [0, 0.908]]), metal("#C2C5C9"));
  },
  esportiva(_tom, nome) {
    const cinza = plastico("#4B4F54"), claro = plastico("#8D9297");
    casco(nome, metal(ACO));
    tampa(0.168, 0.628, 0.765, cinza);
    for (const y of [0.655, 0.735]) { const a = add(new T.TorusGeometry(0.1685, 0.004, 10, 90), claro, 0, y); a.rotation.x = Math.PI / 2; }
    const g = new T.Group();
    g.position.set(-0.02, 0.765, 0);
    obj.add(g);
    const curva = new T.Shape();
    curva.moveTo(-0.13, 0);
    curva.quadraticCurveTo(-0.02, 0.05, 0.07, 0.125);
    curva.quadraticCurveTo(0.12, 0.16, 0.19, 0.168);
    curva.quadraticCurveTo(0.12, 0.1, 0.1, 0);
    const bico = add(new T.ExtrudeGeometry(curva, { depth: 0.075, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 4, curveSegments: 20 }), claro, 0, 0, -0.0375, g);
    bico.castShadow = true;
  },
  mosquetao(_tom, nome) {
    const preto = plastico("#2A2827"), aco = metal("#8E959C");
    casco(nome, ceramica(LOUCA));
    tampa(0.07, 0.725, 0.79, preto);
    fio([[-0.045, 0.785, 0], [-0.048, 0.86, 0], [0, 0.895, 0], [0.048, 0.86, 0], [0.045, 0.785, 0]], 0.013, preto);
    fio([[0.03, 0.86, 0.02], [0.085, 0.872, 0.025], [0.135, 0.82, 0.03], [0.175, 0.71, 0.03], [0.165, 0.665, 0.03], [0.125, 0.675, 0.03], [0.075, 0.78, 0.03]], 0.0105, aco, 0, 0, 0, true);
  },
  infantil(_tom, nome) {
    const lilas = plastico("#8D7CC4"), rosa = plastico("#EFB6CC"), roxo = plastico("#6F5FB0");
    casco(nome, ceramica(LOUCA));
    tampa(0.168, 0.598, 0.7, rosa);
    add(torno([[0, 0.698], [0.166, 0.698], [0.168, 0.71], [0.162, 0.765], [0.13, 0.808], [0.06, 0.825], [0, 0.827]]), lilas);
    const botao = add(new T.SphereGeometry(0.04, 28, 20), plastico("#D9486E"), 0, 0.722, 0.158);
    botao.scale.set(1, 0.8, 0.45);
    fio([[0.1, 0.785, 0], [0.18, 0.845, 0], [0.235, 0.845, 0], [0.25, 0.79, 0], [0.215, 0.735, 0], [0.155, 0.725, 0]], 0.02, roxo);
    add(caixa(0.13, 0.03, 0.09, 0.012), roxo, -0.03, 0.832, 0);
  },
  bambu(_tom, nome) {
    const aco = metal("#C2C5C9");
    casco(nome, ceramica(LOUCA));
    tampa(0.103, 0.668, 0.782, aco);
    tampa(0.098, 0.782, 0.822, bambu());
    fio([[-0.106, 0.735, 0], [-0.122, 0.8, 0], [-0.112, 0.885, 0], [-0.06, 0.937, 0], [0, 0.95, 0], [0.06, 0.937, 0], [0.112, 0.885, 0], [0.122, 0.8, 0], [0.106, 0.735, 0]], 0.0095, aco);
  },
  celular(_tom, nome) {
    const menta = plastico("#C9E2D6");
    casco(nome, ceramica(LOUCA));
    tampa(0.134, 0.705, 0.79, menta);
    add(torno([[0, 0.785], [0.09, 0.785], [0.085, 0.83], [0.066, 0.85], [0.06, 0.885], [0, 0.888]]), menta);
    const braco = new T.Group();
    braco.position.set(-0.07, 0.83, 0);
    braco.rotation.z = 0.5;
    obj.add(braco);
    add(caixa(0.26, 0.022, 0.075, 0.01), menta, -0.12, 0.01, 0, braco);
    add(caixa(0.03, 0.06, 0.075, 0.01), menta, -0.24, 0.032, 0, braco);
  },
  grande(tom, nome) {
    const m = livre ? ceramica(livre) : tom === "branca" ? ceramica(LOUCA) : ceramica("#EDB3B4", FOSCO), borracha = plastico(livre ?? (tom === "branca" ? "#E4E2DE" : "#E7A3A8"));
    casco(nome, m);
    tampa(0.152, 0.718, 0.81, borracha);
    add(torno([[0, 0.805], [0.085, 0.805], [0.08, 0.86], [0.07, 0.875], [0, 0.878]]), borracha);
    fio([[0.075, 0.845, 0], [0.16, 0.865, 0], [0.225, 0.83, 0], [0.235, 0.74, 0], [0.205, 0.67, 0]], 0.02, borracha);
  },
  difusor(tom, nome) {
    const cor = ceramica(corDe({ azul: "#2F4F86", dourado: "#C39A4B", verde: "#2F5D4C" }, tom), { metalness: 0.45, roughness: 0.3 }), aco = metal("#A9AEB3");
    casco(nome, vidro(0.16)).castShadow = false;
    add(torno([[0, 0.05], [0.1, 0.05], [0.12, 0.065], [0.124, 0.1], [0.124, 0.64], [0.118, 0.69]]), vidro(0.14)).castShadow = false;
    add(torno([[0, 0.004], [0.115, 0.004], [0.135, 0.014], [0.141, 0.035], [0.12, 0.05], [0, 0.05]]), vidro(0.5));
    add(torno([[0, 0.62], [0.08, 0.62], [0.088, 0.628], [0.09, 0.72], [0, 0.72]]), aco);
    tampa(0.131, 0.71, 0.74, aco);
    tampa(0.137, 0.74, 0.895, cor);
  },
  termico(_tom, nome) {
    const x = eixo(nome), preto = plastico("#2A2827");
    casco(nome, metal(ACO));
    tampa(0.158, 0, 0.095, preto, x);
    add(torno([[0, 0.725], [0.218, 0.725], [0.226, 0.733], [0.228, 0.765], [0.22, 0.785], [0.19, 0.79], [0.185, 0.777], [0, 0.777]]), preto, x);
    const aba = add(caixa(0.09, 0.022, 0.07, 0.01), preto, x + 0.24, 0.785, 0);
    aba.rotation.z = 0.15;
    alca([[0.19, 0.66], [0.28, 0.672], [0.385, 0.668], [0.408, 0.63], [0.402, 0.48], [0.385, 0.375], [0.34, 0.355], [0.165, 0.36]], 0.04, 0.024, preto, x);
  },
  inox(_tom, nome) {
    const x = eixo(nome), aco = metal(ACO), preto = plastico("#2A2827");
    casco(nome, aco);
    alca([[0.255, 0.485], [0.33, 0.495], [0.425, 0.485], [0.45, 0.42], [0.447, 0.24], [0.42, 0.135], [0.335, 0.115], [0.255, 0.125]], 0.042, 0.024, preto, x);
    add(torno([[0, 0.548], [0.262, 0.548], [0.274, 0.554], [0.276, 0.578], [0.268, 0.592], [0.225, 0.595], [0.218, 0.588], [0, 0.588]]), preto, x);
    add(caixa(0.075, 0.018, 0.06, 0.008), preto, x, 0.596, 0.13);
  },
  botton() {
    const g = emPe(0.012);
    const disco = add(torno([[0, 0.052], [0.12, 0.051], [0.22, 0.046], [0.275, 0.036], [0.297, 0.02], [0.302, 0.004], [0.298, -0.01], [0.285, -0.016], [0, -0.016]]), ceramica(LOUCA), 0, 0.302, 0, g);
    disco.rotation.x = Math.PI / 2;
    const aro = add(torno([[0.297, -0.02], [0.305, -0.014], [0.3065, 0], [0.303, 0.01], [0.299, 0.014]]), metal("#C9CCD0"), 0, 0.302, 0, g);
    aro.rotation.x = Math.PI / 2;
  },
  abridor() {
    const g = emPe(0.012), aco = metal("#C9CCD0");
    const frente = new T.Group();
    frente.position.set(-0.1, 0.262, 0.03);
    frente.rotation.x = Math.PI / 2;
    g.add(frente);
    add(torno([[0, 0.044], [0.12, 0.043], [0.2, 0.038], [0.24, 0.028], [0.257, 0.014], [0.26, 0], [0.25, -0.014], [0, -0.014]]), ceramica(LOUCA), 0, 0, 0, frente);
    const costas = new T.Group();
    costas.position.set(0.2, 0.25, -0.05);
    costas.rotation.x = Math.PI / 2;
    g.add(costas);
    add(torno([[0, 0.004], [0.2, 0.004], [0.222, 0.012], [0.236, 0.022], [0.247, 0.016], [0.25, 0], [0.24, -0.014], [0, -0.014]]), aco, 0, 0, 0, costas);
    const boca = add(new T.TorusGeometry(0.105, 0.02, 14, 50, Math.PI * 1.35), aco, 0, 0.02, 0.02, costas);
    boca.rotation.set(-Math.PI / 2, 0, -0.55);
    fio([[-0.06, 0.018, -0.07], [0, 0.026, -0.03], [0.06, 0.018, -0.07]], 0.017, aco, 0, 0, 0, false, costas);
    argolas(g, aco, 0.05, 0.53);
  },
  chaveiro() {
    const g = emPe(0.01);
    add(caixa(0.5, 0.5, 0.035, 0.017), vidro(0.75, "#EEF4F5"), 0, 0.25, 0, g);
    add(caixa(0.45, 0.45, 0.02, 0.009), ceramica(LOUCA), 0, 0.25, 0.012, g);
    argolas(g, metal("#C9CCD0"), 0, 0.515);
  },
  presente(tom) {
    const papel = new T.MeshStandardMaterial({ color: "#F2ECE4", roughness: 0.75, bumpMap: grao(), bumpScale: 0.15 }), ouro = ceramica(tom === "rosa" ? "#E397AC" : "#E9B75B", { roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.22, envMapIntensity: 0.5 });
    const g = new T.Group();
    g.rotation.y = -0.3;
    obj.add(g);
    add(caixa(0.5, 0.4, 0.42, 0.008), papel, 0, 0.2, 0, g);
    add(caixa(0.525, 0.115, 0.445, 0.008), papel, 0, 0.4, 0, g);
    for (const [w, a, d, y] of [[0.066, 0.402, 0.426, 0.2], [0.066, 0.118, 0.451, 0.4005], [0.506, 0.402, 0.066, 0.2], [0.531, 0.118, 0.066, 0.4005]]) add(new T.BoxGeometry(w, a, d), ouro, 0, y, 0, g);
    const laco = (pts: [number, number, number][], larg: number) => {
      const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = 70, v: number[] = [], ix: number[] = [];
      for (let i = 0; i <= n; i++) {
        const p = c.getPoint(i / n), w = larg * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, (i / n) * 1.05)));
        v.push(p.x, p.y, p.z - w, p.x, p.y, p.z + w);
        if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const b = new T.BufferGeometry();
      b.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      b.setIndex(ix);
      b.computeVertexNormals();
      return b;
    };
    for (const s of [-1, 1]) {
      add(laco([[0, 0.463, 0], [s * 0.07, 0.55, 0.01], [s * 0.17, 0.6, 0.02], [s * 0.215, 0.55, 0.03], [s * 0.16, 0.487, 0.03], [s * 0.06, 0.468, 0.02], [0, 0.463, 0]], 0.05), ouro, 0, 0, 0, g);
      add(laco([[0, 0.47, 0.03], [s * 0.07, 0.475, 0.1], [s * 0.12, 0.465, 0.19], [s * 0.145, 0.4, 0.245], [s * 0.165, 0.31, 0.25]], 0.034), ouro, 0, 0, 0, g);
    }
    add(caixa(0.066, 0.05, 0.075, 0.018), ouro, 0, 0.478, 0.012, g);
  },
  azulejo() {
    const g = new T.Group();
    g.position.set(0, 0.085, 0.04);
    g.rotation.x = -0.14;
    obj.add(g);
    add(caixa(0.64, 0.64, 0.062, 0.014), ceramica("#E8E5E0"), 0, 0.33, 0, g);
    const preto = plastico("#1F1D1C");
    for (const l of [-1, 1]) {
      add(caixa(0.045, 0.022, 0.3, 0.008), preto, l * 0.17, 0.012, -0.01);
      add(caixa(0.045, 0.1, 0.03, 0.01), preto, l * 0.17, 0.052, 0.055);
      add(caixa(0.045, 0.055, 0.02, 0.008), preto, l * 0.17, 0.115, 0.095);
      add(caixa(0.045, 0.02, 0.1, 0.008), preto, l * 0.17, 0.085, 0.05);
      add(caixa(0.045, 0.36, 0.024, 0.008), preto, l * 0.17, 0.19, -0.06).rotation.x = -0.14;
    }
    obj.rotation.y = -0.32;
  },
  buque() {
    const papel = new T.MeshStandardMaterial({ color: "#C99B6B", roughness: 0.9, bumpMap: grao(), bumpScale: 0.5, side: T.DoubleSide });
    add(torno([[0.05, 0], [0.075, 0.004], [0.09, 0.08], [0.125, 0.22], [0.18, 0.36], [0.2, 0.4], [0.196, 0.402], [0.172, 0.36], [0.1, 0.2]]), papel);
    add(torno([[0.094, 0.1], [0.108, 0.115], [0.112, 0.135], [0.108, 0.155], [0.112, 0.165]]), ceramica("#FFF4E4", { clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.4 }));
    const tons = ["#DFA1AC", "#F0D9B8", "#F7EDE0", "#E9B824", "#C9788A", "#E8C6A0"].map(c => new T.MeshStandardMaterial({ color: c, roughness: 0.6 })), haste = new T.MeshStandardMaterial({ color: "#9A8A5B", roughness: 0.9 });
    for (let i = 0; i < 46; i++) {
      const q = Math.sqrt((i + 0.5) / 46), a = i * 2.39996, fim = new T.Vector3(Math.cos(a) * q * 0.27, 0.72 - q * q * 0.2 + rnd() * 0.07, Math.sin(a) * q * 0.2);
      fio([[fim.x * 0.3, 0.22, fim.z * 0.3], [fim.x * 0.72, 0.45, fim.z * 0.72], [fim.x, fim.y, fim.z]], 0.0035, haste);
      const n = 26 + Math.floor(rnd() * 14), rr = 0.028 + rnd() * 0.018, im = new T.InstancedMesh(new T.SphereGeometry(0.0095, 10, 8), tons[i % 6], n), aux = new T.Object3D();
      for (let k = 0; k < n; k++) {
        const y = 1 - (2 * (k + 0.5)) / n, s = Math.sqrt(1 - y * y), b = k * 2.39996;
        aux.position.set(fim.x + Math.cos(b) * s * rr, fim.y + y * rr, fim.z + Math.sin(b) * s * rr);
        aux.updateMatrix();
        im.setMatrixAt(k, aux.matrix);
      }
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      obj.add(im);
    }
  },
  ipe(tom) {
    const cores = tom === "rosa" ? ["#E8488C", "#F573AB", "#D42C74"] : tom === "roxo" ? ["#5A36C4", "#7350DB", "#43259E"] : ["#F9A800", "#FFBE0A", "#F09000"];
    const bolas = [[-0.2, 0.5, 0.02, 0.118], [-0.1, 0.665, -0.03, 0.122], [0.085, 0.71, 0, 0.118], [0.225, 0.565, 0.03, 0.125], [0.055, 0.515, 0.1, 0.12], [0.17, 0.425, 0.09, 0.092], [-0.055, 0.43, -0.06, 0.1]];
    const fios = lustroso(0.08, 0.1), fiapo = new T.CapsuleGeometry(0.0075, 0.03, 3, 7), aux = new T.Object3D(), cima = new T.Vector3(0, 1, 0);
    const cera: Opcoes = { roughness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.22, envMapIntensity: 0.4 }, marrom = ceramica("#6B4934", cera);
    for (const [bx, by, bz, br] of bolas) {
      const n = 1150, im = new T.InstancedMesh(fiapo, fios, n), c = new T.Color();
      for (let i = 0; i < n; i++) {
        const y = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - y * y), a = i * 2.39996, d = new T.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), fora = rnd();
        aux.position.set(bx, by, bz).addScaledVector(d, br * (0.84 + fora * 0.2));
        d.x += (rnd() - 0.5) * 0.7; d.y += (rnd() - 0.5) * 0.7; d.z += (rnd() - 0.5) * 0.7;
        aux.quaternion.setFromUnitVectors(cima, d.normalize());
        aux.updateMatrix();
        im.setMatrixAt(i, aux.matrix);
        im.setColorAt(i, c.set(cores[Math.floor(rnd() * 3)]).multiplyScalar(0.62 + fora * 0.4 + rnd() * 0.08));
      }
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      obj.add(im);
      add(new T.SphereGeometry(br * 0.87, 28, 20), new T.MeshStandardMaterial({ color: cores[2], roughness: 1 }), bx, by, bz);
      fio([[0, 0.27, 0], [bx * 0.35, 0.27 + (by - 0.27) * 0.45, bz * 0.4], [bx, by, bz]], 0.0085, marrom);
    }
    for (const [f, cor] of [[0, "#6B4934"], [Math.PI, "#DDBF92"]] as [number, string][]) {
      const pts = Array.from({ length: 60 }, (_, i) => { const u = i / 59, a = u * 15 + f; return new T.Vector3(Math.cos(a) * 0.0125 + Math.sin(u * 3) * 0.015, 0.07 + u * 0.23, Math.sin(a) * 0.0125); });
      add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, 0.0135, 9), ceramica(cor, cera));
    }
    const verniz: Opcoes = { clearcoat: 1, clearcoatRoughness: 0.16, envMapIntensity: 0.4, roughness: 0.6 };
    const casca = ceramica("#FFFFFF", { map: madeira(0.7, 0.1, 61), color: "#9C7355", ...verniz }), face = ceramica("#D9A871", { color: "#D9A871", ...verniz });
    add(new T.CylinderGeometry(0.15, 0.158, 0.085, 60), [casca, face, face], 0, 0.0425);
    for (const q of [0.13, 0.1, 0.068, 0.035]) add(new T.TorusGeometry(q, 0.0016, 6, 60), casca, 0, 0.0855).rotation.x = Math.PI / 2;
  },
};

function emPe(y: number) {
  const g = new T.Group();
  g.position.set(0, y, 0.06);
  g.rotation.x = -0.2;
  obj.add(g);
  return g;
}
function argolas(g: T.Group, m: T.Material, x: number, y: number) {
  for (const [r, dx, dy, gira] of [[0.026, 0, 0, 0.9], [0.03, 0.004, 0.045, 0.2], [0.095, 0.01, 0.16, 0.12]]) add(new T.TorusGeometry(r, r * 0.13, 14, 60), m, x + dx, y + dy, 0.01, g).rotation.y = gira;
}

const sombraDeVidro = new T.MeshDepthMaterial({ side: T.DoubleSide });
sombraDeVidro.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace("void main() {", "void main() {\n if (fract(dot(floor(gl_FragCoord.xy), vec2(.7548777, .5698403))) > .62) discard;");
};

function sombrearVidros(grupo: T.Group) {
  grupo.traverse(o => {
    const m = o as T.Mesh, material = m.material as T.MeshPhysicalMaterial | undefined;
    if (!m.isMesh || !material?.transparent || material.map || material.opacity > 0.5) return;
    m.castShadow = true;
    m.receiveShadow = false;
    m.customDepthMaterial = sombraDeVidro;
  });
}

export function montarPeca(nome: string): T.Group {
  obj = new T.Group();
  const [peca, hex] = nome.split("~");
  const [familia, tom = ""] = peca.split("-");
  livre = hex ? `#${hex}` : /-breu$/.test(peca) ? "#141414" : /-base$/.test(peca) ? LOUCA : null;
  FAMILIAS[familia](tom, peca);
  livre = null;
  sombrearVidros(obj);
  return obj;
}

export function luzDoEstudio(renderizador: T.WebGLRenderer, resolucao = 256): T.Texture {
  const e = new T.Scene();
  e.add(new T.Mesh(new T.SphereGeometry(20, 96, 64), new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 d;float g(vec3 n,vec3 a,float k){return exp(k*(dot(n,normalize(a))-1.));}float j(vec3 n,vec3 a,vec2 t,float b){a=normalize(a);vec3 d=normalize(cross(vec3(0.,1.,0.),a)),c=cross(a,d);float f=dot(n,a);if(f<=0.)return 0.;vec2 p=vec2(dot(n,d),dot(n,c))/f;vec2 q=smoothstep(t+b,t-b,abs(p));return q.x*q.y;}void main(){vec3 n=normalize(d);float h=smoothstep(-1.,1.,n.y);vec3 c=mix(vec3(.42,.3,.24),vec3(.86,.76,.71),h);c+=vec3(5.2,4.8,4.4)*g(n,vec3(-.95,.35,.62),7.);c+=vec3(1.3,1.2,1.15)*g(n,vec3(1.,.2,.3),6.);c+=vec3(1.2,1.1,1.05)*g(n,vec3(0.,1.,.3),4.);c+=vec3(62.,60.,56.)*j(n,vec3(-.98,.3,.42),vec2(.17,.95),.07);c+=vec3(11.,10.5,9.8)*j(n,vec3(1.,.25,.05),vec2(.1,.9),.05);gl_FragColor=vec4(c,1.);}",
  })));
  const gerador = new T.PMREMGenerator(renderizador), textura = gerador.fromScene(e, 0.008, 0.1, 100, { size: resolucao }).texture;
  gerador.dispose();
  return textura;
}

export function iluminar(raiz: T.Object3D, ambiente: T.Texture) {
  raiz.traverse(o => {
    const m = (o as T.Mesh).material;
    for (const material of Array.isArray(m) ? m : m ? [m] : []) if ((material as T.MeshPhysicalMaterial).clearcoat) (material as T.MeshPhysicalMaterial).envMap = ambiente;
  });
}
