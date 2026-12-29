export function Logo({ compacto = false }: { compacto?: boolean }) {
  return <img className={`logo${compacto ? " logo-compacto" : ""}`} src="/img/logo.svg" alt="Arte Canecas" width={compacto ? 112 : 190} height={compacto ? 66 : 112} />;
}
