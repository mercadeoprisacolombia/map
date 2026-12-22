import type { Contenido } from "@/lib/tipos";

/** Toda la navegación vive en el fragmento de la URL: funciona el botón atrás y cada área tiene enlace propio. */
export type Ruta = { vista: "portal" | "edificio" | "plano"; piso: number | null; area: string | null };

export function leerRuta(hash: string, c: Contenido): Ruta {
  const h = hash.replace(/^#/, "");
  const a = h.startsWith("area-") && c.areas.find((x) => x.id === h.slice(5));
  if (a) return { vista: "plano", piso: a.pisoId, area: a.id };
  const m = h.match(/^(piso|plano)-(-?\d+)$/);
  if (m && c.pisos.some((p) => p.id === +m[2])) return { vista: m[1] === "piso" ? "edificio" : "plano", piso: +m[2], area: null };
  return { vista: h === "edificio" || h.startsWith("area-") || m ? "edificio" : "portal", piso: null, area: null };
}
export const escribirRuta = (r: Ruta) =>
  r.area ? `#area-${r.area}` : r.piso !== null ? `#${r.vista === "plano" ? "plano" : "piso"}-${r.piso}` : r.vista === "edificio" ? "#edificio" : "";
