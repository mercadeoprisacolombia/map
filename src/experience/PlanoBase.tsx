import { memo } from "react";
import type { Piso } from "@/lib/tipos";
import { geometria } from "./geometria";

export const SENAL = { verde: "#00FFB0", cian: "#00DFF2", rosa: "#FF91FF", morado: "#8C69FF", amarillo: "#FFFF51" } as const;

type Rotulo = [x: number, y: number, lineas: string[], cuerpo: number];
const EMERGENCIA: Rotulo[] = [[887, 500, ["ESCALERAS", "EMERGENCIA"], 11], [790, 1588, ["ESCALERAS", "EMERGENCIA"], 11]];
export const ROTULOS: Record<string, Rotulo[]> = {
  "piso-7": [[740, 1051, ["RECEPCIÓN"], 15], [717, 1177, ["SEGURIDAD"], 15], [688, 1310, ["ENTRADA"], 15], ...EMERGENCIA],
  "piso-8": EMERGENCIA,
};
export const VACIOS = ["605,981 650,967 716,961 668,1103 588,1097", "759,960 815,963 815,1112 708,1109"];

/** Dibujo arquitectónico del piso, sin interacción. Un plano subido sustituye al incluido. */
export const PlanoBase = memo(function PlanoBase({ piso, rotulos = true }: { piso: Piso; rotulos?: boolean }) {
  const p = geometria(piso.plano), ocho = piso.plano === "piso-8";
  if (!p) return piso.plano ? <image href={piso.plano} width={piso.ancho} height={piso.alto} /> : null;
  return (
    <g fillRule="evenodd">
      <path d={p.macizos} fill="#5E5E5E" />
      <path d={p.mobiliario} fill="#939393" />
      <path d={p.muros} fill="#FFF" />
      {ocho && <>
        <defs>
          <linearGradient id="sube"><stop offset="0" stopColor="#007D86" /><stop offset=".5" stopColor="#007D86" stopOpacity="0" /></linearGradient>
          <radialGradient id="vacio"><stop offset=".35" /><stop offset="1" stopOpacity=".25" /></radialGradient>
        </defs>
        {VACIOS.map((v) => <polygon key={v} points={v} fill="url(#vacio)" stroke="#939393" />)}
      </>}
      <path d={p.escalera} fill={ocho ? "url(#sube)" : "#007D86"} />
      {(Object.keys(SENAL) as (keyof typeof SENAL)[]).map((k) => <path key={k} d={p.iconos[k]} fill={SENAL[k]} />)}
      {rotulos && ROTULOS[piso.plano!].map(([x, y, l, t]) => (
        <text key={`${x}-${y}`} x={x} y={y} fontSize={t} className="rotulo">{l.map((s, i) => <tspan key={s} x={x} dy={i ? t * 1.15 : 0}>{s}</tspan>)}</text>
      ))}
    </g>
  );
});
