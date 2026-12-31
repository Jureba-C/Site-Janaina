export function carregou(): Promise<void> {
  return document.readyState === "complete" ? Promise.resolve() : new Promise(pronto => addEventListener("load", () => pronto(), { once: true }));
}
