import { useEffect, useState } from "react";

export function useDigitado(nome: string, escrevendo: boolean): string {
  const [letras, setLetras] = useState<number | null>(null);
  useEffect(() => {
    if (!escrevendo) { setLetras(null); return; }
    const total = [...nome].length;
    let quantas = 1;
    setLetras(1);
    const relogio = setInterval(() => {
      quantas += 1;
      if (quantas < total) { setLetras(quantas); return; }
      setLetras(null);
      clearInterval(relogio);
    }, 130);
    return () => clearInterval(relogio);
  }, [nome, escrevendo]);
  return letras === null ? nome : [...nome].slice(0, letras).join("");
}
