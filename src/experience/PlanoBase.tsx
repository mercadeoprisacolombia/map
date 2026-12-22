import { memo } from "react";
import type { Piso } from "@/lib/tipos";
import { PLANO7 } from "./geometria";

export const SENAL = { verde: "#00FFB0", cian: "#00DFF2", rosa: "#FF91FF", morado: "#8C69FF", amarillo: "#FFFF51" } as const;

const ROTULOS: [number, number, string[], number][] = [
  [740, 1051, ["RECEPCIÓN"], 15], [717, 1177, ["SEGURIDAD"], 15], [688, 1310, ["ENTRADA"], 15],
  [887, 500, ["ESCALERAS", "EMERGENCIA"], 11], [790, 1588, ["ESCALERAS", "EMERGENCIA"], 11],
];

/** Dibujo arquitectónico del piso, sin interacción. Un plano subido sustituye al incluido. */
export const PlanoBase = memo(function PlanoBase({ piso, rotulos = true }: { piso: Piso; rotulos?: boolean }) {
  if (piso.plano !== "piso-7") return piso.plano ? <image href={piso.plano} width={piso.ancho} height={piso.alto} /> : null;
  const p = PLANO7;
  return (
    <g fillRule="evenodd">
      <path d={p.macizos} fill="#5E5E5E" />
      <path d={p.mobiliario} fill="#939393" />
      <path d={p.muros} fill="#FFF" />
      <path d={p.escalera} fill="#007D86" />
      {(Object.keys(SENAL) as (keyof typeof SENAL)[]).map((k) => <path key={k} d={p.iconos[k]} fill={SENAL[k]} />)}
      {rotulos && ROTULOS.map(([x, y, l, t]) => (
        <text key={x} x={x} y={y} fontSize={t} className="rotulo">{l.map((s, i) => <tspan key={s} x={x} dy={i ? t * 1.15 : 0}>{s}</tspan>)}</text>
      ))}
    </g>
  );
});
