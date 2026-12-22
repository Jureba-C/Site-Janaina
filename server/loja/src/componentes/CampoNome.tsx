import { useEffect, useRef, useState } from "react";
import { regras } from "../compartilhado";
import { guardarNome, useNome } from "../estado/nome";
import { Icone } from "./Icone";

export function CampoNome({ id, aoTocar, focar = false, exemplo }: { id: string; aoTocar?: () => void; focar?: boolean; exemplo?: string }) {
  const nome = useNome();
  const [texto, setTexto] = useState(nome);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setTexto(t => (regras.limparNome(t) === nome ? t : nome));
  }, [nome]);
  useEffect(() => {
    if (focar) campo.current?.focus();
  }, [focar]);
  const mudar = (valor: string) => {
    setTexto(valor);
    guardarNome(valor);
  };
  return (
    <div className="campo-nome">
      <label htmlFor={id}>Escreva um nome</label>
      <span className="campo-nome-caixa">
        <input ref={campo} id={id} type="text" value={texto} placeholder={exemplo} maxLength={regras.LIMITE_DO_NOME} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done"
          onFocus={aoTocar} onChange={e => mudar(e.target.value)} onBlur={() => setTexto(nome)} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} />
        {texto ? <button type="button" aria-label="Apagar o nome" onClick={() => { mudar(""); campo.current?.focus(); }}><Icone nome="fechar" tamanho={18} /></button> : null}
      </span>
    </div>
  );
}

export function FaixaDoNome() {
  const nome = useNome();
  const [trocando, setTrocando] = useState(false);
  if (!nome && !trocando) return null;
  return (
    <div className="faixa-nome">
      {trocando ? (
        <>
          <CampoNome id="nome-da-lista" focar />
          <button type="button" className="botao-link" onClick={() => setTrocando(false)}>Pronto</button>
        </>
      ) : (
        <>
          <p>Mostrando com o nome <strong className="cursiva">{nome}</strong></p>
          <button type="button" className="botao-link" onClick={() => setTrocando(true)}>Trocar</button>
        </>
      )}
    </div>
  );
}
