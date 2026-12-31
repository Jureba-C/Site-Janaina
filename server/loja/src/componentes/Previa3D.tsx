import { useEffect, useId, useRef, useState } from "react";
import * as THREE from "three";
import { svgComoImagem } from "../estado/arteEmImagem";
import { urlDaFotoEnviada } from "../estado/fotos";
import { enderecoDaFoto, regras } from "../compartilhado";
import { corposDaPeca, corposNaTela, eixoDaPeca, escalaDaArte, raioNaAltura, ENCOLHE, INCLINA, type Corpo } from "../modelo/formas";
import { iluminar, luzDoEstudio, montarPeca, usarDetalhe } from "../modelo/pecas";
import type { ConfigProduto, Escolhas, EstampaPublica } from "../tipos";
import { Arte, coresDaPeca, geometria, useMedirTexto, type Lado } from "./Previa";
import { CENAS, COM_BRILHO, misturaDaArte } from "./Peca3d";

THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  "vec3 CustomToneMapping( vec3 color ) { vec3 x = color * 1.02; vec3 f = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); return mix(min(color, 1.), f, .45); }",
);
usarDetalhe(256);

const [LARGURA, ALTURA, BASE] = CENAS.palco;
const ESCALA = 2.63 * 1.02;
const FOLGA = 0.16;
const VOLTA = Math.PI * 2;

function descartar(raiz: THREE.Object3D) {
  raiz.traverse(objeto => {
    const malha = objeto as THREE.Mesh;
    malha.geometry?.dispose();
    for (const material of [malha.material].flat()) material?.dispose();
  });
}

function criarFaixa({ x, perfil, faixa: [de, ate] }: Corpo, textura: THREE.Texture): THREE.Mesh {
  const pontos = Array.from({ length: 40 }, (_, i) => de + ((ate - de) * i) / 39).map(y => new THREE.Vector2(raioNaAltura(perfil, y) + 0.004, y));
  const faixa = new THREE.Mesh(new THREE.LatheGeometry(pontos, 128, -Math.PI), new THREE.ShaderMaterial({
    uniforms: { arte: { value: textura } },
    vertexShader: "varying vec2 lugar; void main() { lugar = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 lugar; uniform sampler2D arte; void main() { gl_FragColor = texture2D(arte, lugar); }",
    transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetUnits: -6000,
  }));
  faixa.position.x = x;
  faixa.renderOrder = 5;
  return faixa;
}

let fotoDoBrilho: THREE.Texture | undefined;
function criarBrilho(faixa: THREE.Mesh, aoChegar: () => void): THREE.Mesh {
  const reta = corposNaTela("caneca-branca")![0];
  const foto = fotoDoBrilho ??= new THREE.TextureLoader().load(enderecoDaFoto("prateleira", "brilho-caneca"), aoChegar);
  const brilho = new THREE.Mesh(faixa.geometry, new THREE.ShaderMaterial({
    uniforms: { foto: { value: foto }, meio: { value: new THREE.Vector2(reta.cx, reta.cy) }, corpo: { value: new THREE.Vector3(reta.raio, reta.queda, reta.altura) } },
    vertexShader: "varying float lado, alto; void main() { lado = normalize(normalMatrix * vec3(normal.x, 0., normal.z)).x; alto = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying float lado, alto; uniform sampler2D foto; uniform vec2 meio; uniform vec3 corpo; void main() { vec2 onde = meio + vec2(lado * corpo.x, sqrt(max(0., 1. - lado * lado)) * corpo.y + (.5 - alto) * corpo.z); gl_FragColor = vec4(1., 1., 1., texture2D(foto, vec2(onde.x / 150., 1. - onde.y / 130.)).a * .26); }",
    transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetUnits: -6200,
  }));
  brilho.position.x = faixa.position.x;
  brilho.renderOrder = 6;
  return brilho;
}

function sombraMacia(): THREE.ShadowMaterial {
  const material = new THREE.ShadowMaterial({ color: "#262626", opacity: 0.36 });
  material.onBeforeCompile = programa => {
    programa.vertexShader = programa.vertexShader.replace("void main() {", "varying vec2 noChao;\nvoid main() {\n noChao = position.xy;");
    programa.fragmentShader = programa.fragmentShader
      .replace("void main() {", `varying vec2 noChao;
        float macia() {
          vec4 c = vDirectionalShadowCoord[0];
          vec3 p = c.xyz / c.w;
          float longe = max(0., length(noChao) - .8), abre = clamp(.006 + .085 * longe, .006, .1), vira = interleavedGradientNoise(gl_FragCoord.xy) * 6.2832, soma = 0.;
          for (int i = 0; i < 40; i++) {
            float a = float(i) * 2.39996 + vira;
            soma += texture(directionalShadowMap[0], vec3(p.xy + vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 40.) * abre, p.z));
          }
          return mix(soma / 40., 1., smoothstep(.2, 2.2, longe));
        }
        void main() {`)
      .replace("getShadowMask()", "macia()");
  };
  return material;
}

interface Palco {
  renderizador: THREE.WebGLRenderer;
  grupo: THREE.Group;
  luz: THREE.Texture;
  textura: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  redesenhar: () => void;
  girarPara: (lado: Lado) => void;
}

const imagensCarregadas = new Map<string, Promise<HTMLImageElement>>();

function carregarImagem(url: string): Promise<HTMLImageElement> {
  let pedido = imagensCarregadas.get(url);
  if (!pedido) {
    pedido = new Promise((resolver, rejeitar) => {
      const imagem = new Image();
      imagem.decoding = "async";
      imagem.onload = () => resolver(imagem);
      imagem.onerror = () => { imagensCarregadas.delete(url); rejeitar(new Error("a imagem não carregou")); };
      imagem.src = url;
    });
    imagensCarregadas.set(url, pedido);
  }
  return pedido;
}

function desenharEstampa(contexto: CanvasRenderingContext2D, imagem: HTMLImageElement, largura: number, altura: number, estampa: EstampaPublica, molde: string) {
  const volta = regras.voltaDaPeca(molde as Parameters<typeof regras.voltaDaPeca>[0]);
  const w = volta.cobertura * largura;
  const h = Math.min(w / (estampa.proporcao || 2.105) / ENCOLHE, altura);
  const alvo = w / (h * ENCOLHE);
  const iw = imagem.naturalWidth, ih = imagem.naturalHeight;
  const sw = iw / ih > alvo ? ih * alvo : iw;
  const sh = iw / ih > alvo ? ih : iw / alvo;
  const x = volta.inicioNaTextura * largura;
  for (const deslocamento of [0, -largura]) contexto.drawImage(imagem, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x + deslocamento, (altura - h) / 2, w, h);
}

function escreverAviso(contexto: CanvasRenderingContext2D, porUnidade: number, largura: number, altura: number) {
  contexto.fillStyle = "rgba(246, 241, 234, .85)";
  contexto.textAlign = "center";
  contexto.font = `${3.5 * porUnidade}px "Josefin Sans", sans-serif`;
  contexto.letterSpacing = `${0.49 * porUnidade}px`;
  for (const x of [0, largura / 2, largura]) {
    contexto.fillText("A ARTE APARECE", x, altura / 2 - 2 * porUnidade);
    contexto.fillText("COM O CALOR", x, altura / 2 + 3.4 * porUnidade);
  }
}

export default function Previa3D({ peca, config, escolhas, lado, estampa = null, aquecida, rotulo, aoAbrir }: {
  peca: string;
  config: ConfigProduto;
  escolhas: Escolhas;
  lado: Lado;
  estampa?: EstampaPublica | null;
  aquecida: boolean;
  rotulo: string;
  aoAbrir: () => void;
}) {
  const alvo = useRef<HTMLDivElement>(null);
  const svgs = useRef<Partial<Record<Lado, SVGSVGElement | null>>>({});
  const palco = useRef<Palco | null>(null);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState("");
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const medir = useMedirTexto();
  const cores = coresDaPeca(config, escolhas, aquecida);
  const tinta = cores.tinta;
  const fria = config.magica && !aquecida;
  const { frenteDaArte: area } = geometria(config.molde, config, cores, "frente", id, null);
  const lados: Lado[] = config.personalizacao.verso ? ["frente", "verso"] : ["frente"];
  const larguraDaArte = area.largura * (1 + 2 * FOLGA);
  const alturaDaArte = area.altura * (1 + 2 * FOLGA);

  useEffect(() => {
    const caixa = alvo.current;
    if (!caixa) return;
    let renderizador: THREE.WebGLRenderer;
    try {
      renderizador = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setErro("Seu aparelho não conseguiu abrir o 3D. A prévia mostra a mesma arte.");
      return;
    }
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tela = renderizador.domElement;
    renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderizador.toneMapping = THREE.CustomToneMapping;
    renderizador.shadowMap.enabled = true;
    renderizador.shadowMap.type = THREE.PCFShadowMap;
    tela.setAttribute("role", "img");
    tela.setAttribute("aria-label", rotulo);
    tela.tabIndex = 0;
    caixa.appendChild(tela);

    const mundo = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-LARGURA / 2, LARGURA / 2, BASE, BASE - ALTURA, 0.1, 40);
    camera.position.set(0, Math.sin(INCLINA) * 15, Math.cos(INCLINA) * 15);
    camera.lookAt(0, 0, 0);
    const sol = new THREE.DirectionalLight("#FFFFFF", 2.7);
    sol.position.set(-0.62, 1.15, 0.72).normalize().multiplyScalar(10);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    Object.assign(sol.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 0.5, far: 20 });
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.012;
    sol.shadow.radius = 9;
    const ceu = new THREE.HemisphereLight("#FFFFFF", "#000000", 1.65);
    ceu.position.set(0, 0.75, 0.6);
    mundo.add(sol, ceu, new THREE.HemisphereLight("#FFFFFF", "#CFCFCE", 0.62));
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), sombraMacia());
    chao.rotation.x = -Math.PI / 2;
    chao.receiveShadow = true;
    const grupo = new THREE.Group();
    grupo.scale.setScalar(ESCALA);
    mundo.add(chao, grupo);

    const canvas = document.createElement("canvas");
    const textura = new THREE.CanvasTexture(canvas);
    textura.premultiplyAlpha = true;
    textura.anisotropy = renderizador.capabilities.getMaxAnisotropy();

    let quadro = 0, visivel = true, ultimo = 0, impulso = 0, destino: number | null = null, sozinho = !reduzido, dedo: number | null = null;
    let giro = lado === "verso" ? Math.PI : 0;
    const desenhar = (agora: number) => {
      const passo = Math.min(0.05, (agora - ultimo) / 1000 || 0.016);
      ultimo = agora;
      quadro = 0;
      if (destino !== null) {
        giro += (destino - giro) * (reduzido ? 1 : Math.min(1, passo * 6));
        if (Math.abs(destino - giro) < 0.002) { giro = destino; destino = null; }
      } else if (dedo === null) {
        giro += (sozinho ? 0.32 : impulso) * passo;
        impulso *= Math.exp(-passo * 4);
      }
      grupo.rotation.y = giro;
      renderizador.render(mundo, camera);
      if (visivel && !document.hidden && (sozinho || destino !== null || Math.abs(impulso) > 0.02)) redesenhar();
    };
    const redesenhar = () => { if (!quadro) quadro = requestAnimationFrame(desenhar); };
    const girarPara = (novo: Lado) => {
      const base = novo === "verso" ? Math.PI : 0;
      destino = base + Math.round((giro - base) / VOLTA) * VOLTA;
      sozinho = false;
      impulso = 0;
      redesenhar();
    };

    let xAnterior = 0, horaAnterior = 0;
    const pegar = (e: PointerEvent) => {
      dedo = e.pointerId;
      sozinho = false;
      destino = null;
      impulso = 0;
      xAnterior = e.clientX;
      horaAnterior = e.timeStamp;
      tela.setPointerCapture(e.pointerId);
    };
    const mover = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return;
      const anda = ((e.clientX - xAnterior) / Math.max(1, tela.clientWidth)) * VOLTA;
      giro += anda;
      impulso = reduzido ? 0 : anda / Math.max(0.008, (e.timeStamp - horaAnterior) / 1000);
      xAnterior = e.clientX;
      horaAnterior = e.timeStamp;
      redesenhar();
    };
    const soltar = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return;
      if (e.timeStamp - horaAnterior > 80) impulso = 0;
      dedo = null;
      redesenhar();
    };
    const teclar = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      sozinho = false;
      destino = (destino ?? giro) + (e.key === "ArrowLeft" ? -0.35 : 0.35);
      redesenhar();
    };
    const perder = (e: Event) => { e.preventDefault(); cancelAnimationFrame(quadro); quadro = 0; };
    const trocarAba = () => { if (!document.hidden) redesenhar(); };
    tela.addEventListener("pointerdown", pegar);
    tela.addEventListener("pointermove", mover);
    tela.addEventListener("pointerup", soltar);
    tela.addEventListener("pointercancel", soltar);
    tela.addEventListener("keydown", teclar);
    tela.addEventListener("webglcontextlost", perder);
    tela.addEventListener("webglcontextrestored", redesenhar);
    document.addEventListener("visibilitychange", trocarAba);
    const tamanho = new ResizeObserver(() => {
      renderizador.setSize(caixa.clientWidth, caixa.clientHeight, false);
      redesenhar();
    });
    tamanho.observe(caixa);
    const naTela = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) redesenhar(); });
    naTela.observe(caixa);

    const luz = luzDoEstudio(renderizador);
    palco.current = { renderizador, grupo, luz, textura, canvas, redesenhar, girarPara };

    return () => {
      cancelAnimationFrame(quadro);
      tamanho.disconnect();
      naTela.disconnect();
      document.removeEventListener("visibilitychange", trocarAba);
      tela.removeEventListener("webglcontextlost", perder);
      tela.removeEventListener("webglcontextrestored", redesenhar);
      descartar(mundo);
      textura.dispose();
      luz.dispose();
      sol.dispose();
      renderizador.dispose();
      renderizador.forceContextLoss();
      tela.remove();
      palco.current = null;
    };
  }, []);

  useEffect(() => {
    const atual = palco.current;
    const corpos = corposDaPeca(peca);
    if (!atual || !corpos) return;
    const objeto = montarPeca(peca);
    objeto.position.x = -eixoDaPeca(peca);
    iluminar(objeto, atual.luz);
    const [{ perfil, faixa }] = corpos;
    const volta = VOLTA * raioNaAltura(perfil, (faixa[0] + faixa[1]) / 2);
    const nitidez = (atual.renderizador.domElement.parentElement!.clientWidth * atual.renderizador.getPixelRatio() * ESCALA) / LARGURA;
    atual.canvas.width = Math.min(4096, Math.max(900, Math.round(volta * nitidez * 1.1)));
    atual.canvas.height = Math.round(((faixa[1] - faixa[0]) * atual.canvas.width) / volta);
    atual.textura.dispose();
    for (const corpo of corpos) {
      const faixaDaArte = criarFaixa(corpo, atual.textura);
      objeto.add(faixaDaArte);
      if (COM_BRILHO.test(peca)) objeto.add(criarBrilho(faixaDaArte, atual.redesenhar));
    }
    atual.grupo.add(objeto);
    atual.redesenhar();
    return () => {
      atual.grupo.remove(objeto);
      descartar(objeto);
    };
  }, [peca]);

  useEffect(() => { palco.current?.renderizador.domElement.setAttribute("aria-label", rotulo); }, [rotulo]);

  const primeiroLado = useRef(true);
  useEffect(() => {
    if (primeiroLado.current) primeiroLado.current = false;
    else palco.current?.girarPara(lado);
  }, [lado]);

  useEffect(() => {
    let cancelado = false;
    const espera = setTimeout(async () => {
      const atual = palco.current;
      const contexto = atual?.canvas.getContext("2d");
      const corpo = corposNaTela(peca)?.[0];
      if (!atual || !contexto || !corpo) return;
      try {
        const { width, height } = atual.canvas;
        const porUnidade = width / (VOLTA * corpo.raio);
        const escala = escalaDaArte(corpo.raio, corpo.altura, area) * porUnidade;
        const w = larguraDaArte * escala, h = (alturaDaArte * escala) / ENCOLHE;
        const imagemDoLado = (qual: Lado) => {
          const svg = svgs.current[qual];
          return svg && !fria ? svgComoImagem(svg, Math.round(w), Math.round(h)) : null;
        };
        const [imagemDaEstampa, frente, verso] = await Promise.all([
          estampa && !fria ? carregarImagem(estampa.textura).catch(() => null) : null,
          imagemDoLado("frente"),
          imagemDoLado("verso"),
        ]);
        if (cancelado) return;
        contexto.clearRect(0, 0, width, height);
        if (imagemDaEstampa && estampa) desenharEstampa(contexto, imagemDaEstampa, width, height, estampa, config.molde);
        if (frente) contexto.drawImage(frente, (width - w) / 2, (height - h) / 2, w, h);
        if (verso) for (const x of [0, width]) contexto.drawImage(verso, x - w / 2, (height - h) / 2, w, h);
        if (fria) escreverAviso(contexto, porUnidade, width, height);
        const mistura = !fria && misturaDaArte(peca, tinta, Boolean(estampa)) === "multiply" ? THREE.MultiplyBlending : THREE.NormalBlending;
        atual.grupo.traverse(objeto => {
          const material = (objeto as THREE.Mesh).material;
          if (material instanceof THREE.ShaderMaterial && material.uniforms.arte) material.blending = mistura;
        });
        atual.textura.needsUpdate = true;
        atual.redesenhar();
        setPronto(true);
        aoAbrir();
      } catch {
        if (!cancelado) setErro("Não deu para desenhar a arte no 3D agora. A prévia continua valendo.");
      }
    }, pronto ? 120 : 0);
    return () => { cancelado = true; clearTimeout(espera); };
  }, [escolhas, aquecida, medir, estampa, peca]);

  return (
    <div className={`previa-3d${pronto ? " pronta" : ""}`}>
      <div ref={alvo} className="previa-3d-palco" />
      <div className="arte-escondida-caixa" aria-hidden="true">
        {config.personalizacao.ativa && area.largura > 0 && !fria ? lados.map(qual => (
          <svg key={qual} ref={svg => { svgs.current[qual] = svg; }} viewBox={`${-larguraDaArte / 2} ${-alturaDaArte / 2} ${larguraDaArte} ${alturaDaArte}`} width={larguraDaArte} height={alturaDaArte} preserveAspectRatio="none" className="arte-escondida">
            <Arte config={config} escolhas={escolhas} lado={qual} largura={area.largura} altura={area.altura} tinta={tinta} urlDaFoto={urlDaFotoEnviada} medir={medir} idBase={`${id}-${qual}`} exemplos comContorno={Boolean(estampa)} />
          </svg>
        )) : null}
      </div>
      {erro ? <p className="previa-3d-aviso" role="alert">{erro}</p> : pronto ? null : <p className="previa-3d-aviso" role="status">Preparando o 3D…</p>}
    </div>
  );
}
