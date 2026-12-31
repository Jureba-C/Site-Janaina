import "./estilos/loja.css";

declare global {
  interface Window { ArteRede?: { vigiar: (raiz: ParentNode) => void; incompleta: () => void } }
}

const EVENTOS_DE_PRESSA = ["pointerdown", "keydown", "touchstart", "focusin"] as const;
let cliquePendente: HTMLElement | null = null;

function guardarClique(evento: MouseEvent) {
  const alvo = (evento.target as Element | null)?.closest("button, [role=tab], [role=button]");
  if (alvo instanceof HTMLElement && !(alvo instanceof HTMLButtonElement && alvo.type === "submit")) cliquePendente = alvo;
}

function quandoForPreciso(): Promise<void> {
  const pintou = new Promise<void>(pronto => {
    if (!("PerformanceObserver" in window) || !PerformanceObserver.supportedEntryTypes?.includes("largest-contentful-paint")) return pronto();
    new PerformanceObserver((_, observador) => { observador.disconnect(); pronto(); }).observe({ type: "largest-contentful-paint", buffered: true });
    setTimeout(pronto, 2500);
  });
  const depoisDaPintura = pintou.then(() => new Promise<void>(pronto => {
    requestAnimationFrame(() => setTimeout(pronto, 0));
  }));
  const comPressa = new Promise<void>(pronto => {
    for (const nome of EVENTOS_DE_PRESSA) addEventListener(nome, () => pronto(), { once: true, passive: true, capture: true });
  });
  return Promise.race([depoisDaPintura, comPressa]);
}

function segurarFotosDistantes(): () => void {
  const guardadas = new Map<Element, [src: string, conjunto: string | null]>();
  const soltar = (foto: Element) => {
    const guardada = guardadas.get(foto);
    if (!guardada) return;
    guardadas.delete(foto);
    if (guardada[1] !== null) foto.setAttribute("srcset", guardada[1]);
    foto.setAttribute("src", guardada[0]);
  };
  const perto = new IntersectionObserver(vistas => vistas.forEach(v => { if (v.isIntersecting) soltar(v.target); }), { rootMargin: "100%" });
  for (const foto of document.querySelectorAll<HTMLImageElement>('img[loading="lazy"][src]')) {
    if (foto.complete || foto.parentElement?.tagName === "PICTURE" || foto.getBoundingClientRect().top < innerHeight * 2) continue;
    guardadas.set(foto, [foto.getAttribute("src")!, foto.getAttribute("srcset")]);
    foto.removeAttribute("srcset");
    foto.removeAttribute("src");
    perto.observe(foto);
  }
  return () => {
    perto.disconnect();
    [...guardadas.keys()].forEach(soltar);
  };
}

const ESPERAS = [1500, 4000, 10000, 20000];

async function comNovasTentativas<T>(carregar: () => Promise<T>): Promise<T> {
  for (const espera of ESPERAS) {
    try { return await carregar(); } catch {
      await new Promise<void>(pronto => {
        if (navigator.onLine) setTimeout(pronto, espera);
        else addEventListener("online", () => pronto(), { once: true });
      });
    }
  }
  return carregar();
}

addEventListener("click", guardarClique, { capture: true });

const soltarFotos = segurarFotosDistantes();
quandoForPreciso()
  .then(() => comNovasTentativas(() => import("./iniciar")))
  .finally(soltarFotos)
  .then(m => {
    m.iniciar();
    removeEventListener("click", guardarClique, { capture: true });
    const alvo = cliquePendente;
    cliquePendente = null;
    if (alvo?.isConnected) setTimeout(() => alvo.click(), 0);
  })
  .catch(() => window.ArteRede?.incompleta());
