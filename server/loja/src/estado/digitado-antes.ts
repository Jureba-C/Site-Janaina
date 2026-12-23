type Campo = HTMLInputElement | HTMLTextAreaElement;

const DE_TEXTO = "textarea, input:is([type=text], [type=search], [type=email], [type=tel], :not([type]))";
const DE_MARCAR = "input:is([type=checkbox], [type=radio])";

function escrever(campo: Campo, valor: string) {
  const dono = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  campo.value = "";
  Object.getOwnPropertyDescriptor(dono.prototype, "value")?.set?.call(campo, valor);
  campo.dispatchEvent(new Event("input", { bubbles: true }));
}

export function guardarDigitado(raiz: HTMLElement): () => void {
  const textos = new Map<Campo, string>();
  const marcados = new Map<HTMLInputElement, boolean>();
  for (const campo of raiz.querySelectorAll<Campo>(DE_TEXTO)) if (campo.value !== campo.defaultValue) textos.set(campo, campo.value);
  for (const campo of raiz.querySelectorAll<HTMLInputElement>(DE_MARCAR)) if (campo.checked !== campo.defaultChecked) marcados.set(campo, campo.checked);
  const anotar = (evento: Event) => {
    const campo = evento.target as HTMLInputElement;
    if (campo.matches(DE_TEXTO)) textos.set(campo, campo.value);
    else if (campo.matches(DE_MARCAR)) marcados.set(campo, campo.checked);
  };
  raiz.addEventListener("input", anotar, { capture: true });
  return () => {
    raiz.removeEventListener("input", anotar, { capture: true });
    for (const [campo, valor] of textos) if (campo.isConnected && valor) escrever(campo, valor);
    for (const [campo, marcado] of marcados) {
      if (!campo.isConnected) continue;
      campo.checked = !marcado;
      campo.click();
    }
  };
}
