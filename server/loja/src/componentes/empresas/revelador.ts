import { enderecoDaFoto } from "../../compartilhado";

const VAGAS = 6, ARTE = [1024, 512];
const VERTICE = `#version 300 es
in vec2 canto; out vec2 p;
void main() { p = vec2(canto.x, 1. - canto.y); gl_Position = vec4(canto * 2. - 1., 0., 1.); }`;
const PINTURA = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
in vec2 p; out vec4 saida;
uniform sampler2D foto, camadas, mapa;
uniform sampler2DArray artes;
uniform vec2 tela;

vec3 ler(ivec2 q) {
  ivec3 c = ivec3(texelFetch(mapa, clamp(q, ivec2(0), textureSize(mapa, 0) - 1), 0).rgb * 255. + .5);
  int n = (c.r << 16) | (c.g << 8) | c.b;
  return vec3(float((n >> 10) & 1023) / 1023., float(n & 1023) / 1023., float(n >> 20));
}
void main() {
  vec3 fundo = texture(foto, p).rgb;
  float area = texture(camadas, vec2(p.x, p.y / 3.)).r;
  saida = vec4(fundo, 1.);
  if (area < .004) return;
  vec2 q = p * vec2(textureSize(mapa, 0)) - .5, f = fract(q);
  ivec2 o = ivec2(floor(q));
  vec3 a = ler(o), b = ler(o + ivec2(1, 0)), c = ler(o + ivec2(0, 1)), d = ler(o + ivec2(1, 1));
  vec4 peso = vec4((1. - f.x) * (1. - f.y), f.x * (1. - f.y), (1. - f.x) * f.y, f.x * f.y), quem = vec4(a.z, b.z, c.z, d.z);
  float vaga = 0., maior = -1.;
  for (int i = 0; i < 4; i++) if (quem[i] > .5 && peso[i] > maior) { maior = peso[i]; vaga = quem[i]; }
  if (vaga < .5) return;
  peso *= vec4(equal(quem, vec4(vaga)));
  vec2 uv = (a.xy * peso.x + b.xy * peso.y + c.xy * peso.z + d.xy * peso.w) / dot(peso, vec4(1.));
  vec2 escala = vec2(textureSize(mapa, 0)) / tela, dx = vec2(.002, 0.), dy = vec2(0., .004);
  if (a.z == b.z && a.z == vaga) dx = (b.xy - a.xy) * escala.x;
  if (a.z == c.z && a.z == vaga) dy = (c.xy - a.xy) * escala.y;
  vec4 tinta = textureGrad(artes, vec3(uv, vaga - 1.), dx, dy);
  float luz = texture(camadas, vec2(p.x, (1. + p.y) / 3.)).r, brilho = texture(camadas, vec2(p.x, (2. + p.y) / 3.)).r;
  vec3 pintada = tinta.rgb * luz + brilho * (tinta.a - dot(tinta.rgb, vec3(.3, .59, .11)));
  saida.rgb = fundo * (1. - tinta.a * area) + pintada * area;
}`;

const carregar = (nome: string) => { const i = new Image(); i.src = enderecoDaFoto("empresas", nome); return i.decode().then(() => i); };

interface Folha { textura: WebGLTexture; proporcao: number }

export function criarRevelador(tela: HTMLCanvasElement, aoVoltar = () => {}) {
  const gl = tela.getContext("webgl2", { alpha: false, antialias: false })!;
  if (!gl) return null;
  let programa: WebGLProgram, listas: WebGLTexture, lugares: Record<string, WebGLUniformLocation | null>;
  let texturas = new Map<string, Promise<Folha>>(), postas: (HTMLCanvasElement | undefined)[] = [];
  const rascunho = document.createElement("canvas");
  [rascunho.width, rascunho.height] = ARTE;
  const lapis = rascunho.getContext("2d")!;

  const textura = (alvo: number, minimo: number, maximo: number, borda: number = gl.CLAMP_TO_EDGE) => {
    const t = gl.createTexture()!;
    gl.bindTexture(alvo, t);
    gl.texParameteri(alvo, gl.TEXTURE_MIN_FILTER, minimo); gl.texParameteri(alvo, gl.TEXTURE_MAG_FILTER, maximo);
    gl.texParameteri(alvo, gl.TEXTURE_WRAP_S, borda); gl.texParameteri(alvo, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const preparar = () => {
    programa = gl.createProgram()!;
    for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, PINTURA]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(programa, s);
    }
    gl.bindAttribLocation(programa, 0, "canto"); gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return false;
    gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    lugares = Object.fromEntries(["foto", "camadas", "mapa", "artes", "tela"].map(n => [n, gl.getUniformLocation(programa, n)]));
    ["foto", "camadas", "mapa", "artes"].forEach((n, i) => gl.uniform1i(lugares[n], i));
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.activeTexture(gl.TEXTURE3);
    listas = textura(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, ARTE[0], ARTE[1], VAGAS);
    const nitido = gl.getExtension("EXT_texture_filter_anisotropic");
    if (nitido) gl.texParameteri(gl.TEXTURE_2D_ARRAY, nitido.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    texturas = new Map(); postas = [];
    return true;
  };
  if (!preparar()) return null;
  tela.addEventListener("webglcontextlost", e => e.preventDefault());
  tela.addEventListener("webglcontextrestored", () => { if (preparar()) aoVoltar(); });

  const abrirTextura = (nome: string, unidade: number) => {
    let folha = texturas.get(nome);
    if (!folha) {
      texturas.set(nome, folha = carregar(nome).then(foto => {
        const filtro = unidade === 2 ? gl.NEAREST : gl.LINEAR;
        gl.activeTexture(gl.TEXTURE0 + unidade);
        const t = textura(gl.TEXTURE_2D, filtro, filtro);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto);
        return { textura: t, proporcao: foto.naturalHeight / foto.naturalWidth };
      }));
      folha.catch(() => texturas.delete(nome));
    }
    return folha;
  };
  const porArtes = (artes: HTMLCanvasElement[]) => {
    let mudou = false;
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, listas);
    artes.forEach((arte, camada) => {
      if (postas[camada] === arte) return;
      lapis.clearRect(0, 0, ARTE[0], ARTE[1]);
      lapis.imageSmoothingQuality = "high"; lapis.drawImage(arte, 0, 0, ARTE[0], ARTE[1]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, camada, ARTE[0], ARTE[1], 1, gl.RGBA, gl.UNSIGNED_BYTE, rascunho);
      postas[camada] = arte; mudou = true;
    });
    if (mudou) gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  };

  return {
    abrirCena: (cena: string, cor: string) => Promise.all([`${cena}-${cor}`, `${cena}-camadas`, `${cena}-mapa`].map(abrirTextura)),
    revelar(cena: Folha[], largura: number, artes: HTMLCanvasElement[]) {
      const l = Math.round(largura), a = Math.round(largura * cena[0].proporcao);
      if (tela.width !== l || tela.height !== a) { tela.width = l; tela.height = a; }
      gl.viewport(0, 0, l, a);
      porArtes(artes);
      cena.forEach(({ textura: t }, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      gl.uniform2f(lugares.tela, l, a);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
export type Revelador = NonNullable<ReturnType<typeof criarRevelador>>;
