import { enderecoDaFoto } from "../../compartilhado";

export type Modo = "girar" | "fundir" | "tinta";
export interface Vaga { atual: HTMLCanvasElement; proxima?: HTMLCanvasElement; modo: Modo }
export interface Quadro { vagas: Vaga[]; voltas?: number[]; passos?: number[]; filme?: HTMLVideoElement; misto?: number }

const VAGAS = 8, ARTE = [1024, 512];
const VERTICE = `#version 300 es
in vec2 canto; out vec2 p;
void main() { p = vec2(canto.x, 1. - canto.y); gl_Position = vec4(canto * 2. - 1., 0., 1.); }`;
const PINTURA = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
in vec2 p; out vec4 saida;
uniform sampler2D foto, camadas, filme, mapa;
uniform sampler2DArray artes;
uniform float misto, voltas[${VAGAS}], passos[${VAGAS}];
uniform bool funde[${VAGAS}], troca[${VAGAS}], cheia[${VAGAS}];
uniform vec2 tela;

vec3 ler(ivec2 q) {
  ivec3 c = ivec3(texelFetch(mapa, clamp(q, ivec2(0), textureSize(mapa, 0) - 1), 0).rgb * 255. + .5);
  int n = (c.r << 16) | (c.g << 8) | c.b;
  return vec3(float((n >> 9) & 2047) / 2047., float(n & 511) / 511., float(n >> 20));
}
void main() {
  vec3 fundo = texture(foto, p).rgb;
  float area = texture(camadas, vec2(p.x, p.y / 3.)).r;
  if (misto > 0.) {
    fundo = mix(fundo, texture(filme, vec2(p.x, p.y * .5)).rgb, misto);
    area = mix(area, smoothstep(.06, .94, texture(filme, vec2(p.x, min(1., .5005 + p.y * .5))).r), misto);
  }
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
  int n = int(vaga) - 1;
  float camada = float(n * 2);
  vec4 tinta = vec4(0.);
  if (!troca[n]) tinta = textureGrad(artes, vec3(uv, camada), dx, dy);
  else if (funde[n]) tinta = mix(textureGrad(artes, vec3(uv, camada), dx, dy), textureGrad(artes, vec3(uv, camada + 1.), dx, dy), voltas[n]);
  else for (int i = 0; i < 8; i++) {
    float u = uv.x - voltas[n] - passos[n] * (float(i) / 7. - .5);
    tinta += textureGrad(artes, vec3(u, uv.y, camada + step(u, -.25)), dx, dy) / 8.;
  }
  float luz = texture(camadas, vec2(p.x, (1. + p.y) / 3.)).r, brilho = texture(camadas, vec2(p.x, (2. + p.y) / 3.)).r;
  if (cheia[n]) { luz = mix(luz, min(1., dot(fundo, vec3(.3, .59, .11)) * 1.2), misto); brilho = mix(brilho, .1, misto); }
  vec3 pintada = tinta.rgb * luz + brilho * (tinta.a - dot(tinta.rgb, vec3(.3, .59, .11)));
  saida.rgb = fundo * (1. - tinta.a * area) + pintada * area;
}`;

const carregar = (nome: string) => { const i = new Image(); i.src = enderecoDaFoto("empresas", nome); return i.decode().then(() => i); };

export function criarRevelador(tela: HTMLCanvasElement, aoVoltar = () => {}) {
  const gl = tela.getContext("webgl2", { alpha: false, antialias: false })!;
  if (!gl) return null;
  let programa: WebGLProgram, listas: WebGLTexture, video: WebGLTexture, lugares: Record<string, WebGLUniformLocation | null>;
  let cenas = new Map<string, Promise<{ proporcao: number; texturas: WebGLTexture[] }>>(), postas: (HTMLCanvasElement | undefined)[] = [];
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
    lugares = Object.fromEntries(["foto", "camadas", "filme", "mapa", "artes", "misto", "voltas", "passos", "funde", "troca", "cheia", "tela"].map(n => [n, gl.getUniformLocation(programa, n)]));
    ["foto", "camadas", "mapa", "filme", "artes"].forEach((n, i) => gl.uniform1i(lugares[n], i));
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.activeTexture(gl.TEXTURE3);
    video = textura(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
    gl.activeTexture(gl.TEXTURE4);
    listas = textura(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, ARTE[0], ARTE[1], VAGAS * 2);
    const nitido = gl.getExtension("EXT_texture_filter_anisotropic");
    if (nitido) gl.texParameteri(gl.TEXTURE_2D_ARRAY, nitido.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    cenas = new Map(); postas = [];
    return true;
  };
  if (!preparar()) return null;
  tela.addEventListener("webglcontextlost", e => e.preventDefault());
  tela.addEventListener("webglcontextrestored", () => { if (preparar()) aoVoltar(); });

  const abrirCena = (nome: string) => {
    let cena = cenas.get(nome);
    if (!cena) {
      cenas.set(nome, cena = Promise.all(["foto", "camadas", "mapa"].map(p => carregar(`${nome}-${p}`))).then(fotos => ({
        proporcao: fotos[0].naturalHeight / fotos[0].naturalWidth,
        texturas: fotos.map((f, i) => {
          gl.activeTexture(gl.TEXTURE0 + i);
          const filtro = i === 2 ? gl.NEAREST : gl.LINEAR, t = textura(gl.TEXTURE_2D, filtro, filtro);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f);
          return t;
        }),
      })));
      cena.catch(() => cenas.delete(nome));
    }
    return cena;
  };
  const porArtes = (vagas: Vaga[]) => {
    let mudou = false;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, listas);
    vagas.forEach((v, n) => [v.atual, v.proxima].forEach((arte, i) => {
      const camada = n * 2 + i;
      if (!arte || postas[camada] === arte) return;
      lapis.clearRect(0, 0, ARTE[0], ARTE[1]);
      lapis.imageSmoothingQuality = "high"; lapis.drawImage(arte, 0, 0, ARTE[0], ARTE[1]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, camada, ARTE[0], ARTE[1], 1, gl.RGBA, gl.UNSIGNED_BYTE, rascunho);
      postas[camada] = arte; mudou = true;
    }));
    if (mudou) gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  };

  return {
    abrirCena,
    revelar({ proporcao, texturas }: { proporcao: number; texturas: WebGLTexture[] }, largura: number, { vagas, voltas = [], passos = [], filme, misto = 0 }: Quadro) {
      const l = Math.round(largura), a = Math.round(largura * proporcao), cheio = (v: number[]) => Float32Array.from({ length: VAGAS }, (_, i) => v[i] ?? 0);
      if (tela.width !== l || tela.height !== a) { tela.width = l; tela.height = a; }
      gl.viewport(0, 0, l, a);
      porArtes(vagas);
      texturas.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      if (filme && misto > 0) {
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, video);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, filme);
      }
      gl.uniform1f(lugares.misto, filme ? misto : 0);
      gl.uniform1fv(lugares.voltas, cheio(voltas)); gl.uniform1fv(lugares.passos, cheio(passos));
      gl.uniform1iv(lugares.funde, Int32Array.from({ length: VAGAS }, (_, i) => Number(Boolean(vagas[i]) && vagas[i].modo !== "girar")));
      gl.uniform1iv(lugares.cheia, Int32Array.from({ length: VAGAS }, (_, i) => Number(vagas[i]?.modo === "tinta")));
      gl.uniform1iv(lugares.troca, Int32Array.from({ length: VAGAS }, (_, i) => Number(Boolean(vagas[i]?.proxima))));
      gl.uniform2f(lugares.tela, l, a);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
export type Revelador = NonNullable<ReturnType<typeof criarRevelador>>;
