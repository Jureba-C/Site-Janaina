import { useId } from "react";

export function ParedeDoEstudio({ className }: { className?: string }) {
  return (
    <div className={`estudio-parede${className ? ` ${className}` : ""}`} aria-hidden="true">
      <span className="estudio-janela" />
    </div>
  );
}

function DesenhoDaBandeja({ id }: { id: string }) {
  const veios = Array.from({ length: 26 }, (_, i) => {
    const y = 10 + i * 5.2;
    const pontos = Array.from({ length: 21 }, (_, k) => {
      const x = k * 30;
      return `${x} ${(y + Math.sin(x * 0.011 + i * 0.9) * 3 + Math.sin(x * 0.05 + i) * 0.8).toFixed(1)}`;
    });
    return <path key={i} d={`M${pontos.join("L")}`} stroke={`rgba(${110 + (i % 5) * 6},${70 + (i % 7) * 4},40,${(0.1 + (i % 4) * 0.05).toFixed(2)})`} strokeWidth={0.8 + (i % 3) * 0.5} fill="none" />;
  });
  return (
    <g>
      <defs>
        <clipPath id={`${id}-tampo`}><ellipse cx="300" cy="66" rx="290" ry="58" /></clipPath>
      </defs>
      <ellipse cx="300" cy="80" rx="292" ry="60" fill="#8C5F3E" />
      <ellipse cx="300" cy="74" rx="291" ry="59" fill="#A87650" />
      <g clipPath={`url(#${id}-tampo)`}>
        <rect width="600" height="150" fill="#C99B6E" />
        {veios}
      </g>
      <ellipse cx="300" cy="66" rx="290" ry="58" fill="none" stroke="#B38259" strokeWidth="2" />
    </g>
  );
}

export function BandejaNoSvg({ cx, cy, rx }: { cx: number; cy: number; rx: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const escala = rx / 290;
  return (
    <g transform={`translate(${cx - 300 * escala} ${cy - 66 * escala}) scale(${escala})`} aria-hidden="true">
      <DesenhoDaBandeja id={id} />
    </g>
  );
}
