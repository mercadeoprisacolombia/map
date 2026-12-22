import type { Piso } from "@/lib/tipos";
import { geometria } from "./geometria";

// Centro de la escalera de caracol, igual en todos los planos incluidos.
export const CARACOL = { x: 459, y: 985 };

export const masCercano = (de: Piso, pisos: Piso[]) =>
  pisos.filter((p) => p.id !== de.id && p.estado === "publicado").sort((a, b) => Math.abs(a.id - de.id) - Math.abs(b.id - de.id))[0];

export function contiguos(piso: Piso, pisos: Piso[]) {
  const orden = [...pisos].sort((a, b) => a.id - b.id), i = orden.findIndex((p) => p.id === piso.id);
  return [{ p: orden[i + 1], sube: true }, { p: orden[i - 1], sube: false }].filter((s) => s.p);
}

/** La escalera de caracol conecta los pisos: cada flecha lleva al contiguo. */
export function Escalera({ piso, pisos, alSubir }: { piso: Piso; pisos: Piso[]; alSubir(p: Piso): void }) {
  const salidas = contiguos(piso, pisos);
  const directo = masCercano(piso, pisos) ?? salidas[0]?.p;
  if (!directo) return null;
  return (
    <>
      <path className="escalera" d={geometria(piso.plano)!.escalera} onClick={() => alSubir(directo)}><title>{`Escalera al ${directo.nombre}`}</title></path>
      <g transform={`translate(${CARACOL.x} ${CARACOL.y})`}>
        {salidas.map(({ p, sube }, n) => {
          const nombre = `${sube ? "Subir" : "Bajar"} por la escalera al ${p.nombre}`;
          return (
            <g key={p.id} className="peldano" role="button" tabIndex={0} aria-label={nombre} onClick={() => alSubir(p)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alSubir(p); } }}>
              <title>{nombre}</title>
              <g transform={`translate(0 ${salidas.length > 1 ? (n ? 13.5 : -13.5) : 0})`}>
                <rect x="-22" y="-12" width="44" height="24" />
                <path d={sube ? "M-15 3l5-6 5 6" : "M-15-3l5 6 5-6"} />
                <text x="8" y="5">{p.id}</text>
              </g>
            </g>
          );
        })}
      </g>
    </>
  );
}
