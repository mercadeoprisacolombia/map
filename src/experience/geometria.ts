import p7 from "@/data/piso-7.json";
import p8 from "@/data/piso-8.json";
import type { Punto } from "@/lib/tipos";

export interface Geometria {
  ancho: number; alto: number; contorno: string; macizos: string; mobiliario: string; muros: string; escalera: string;
  iconos: Record<"verde" | "cian" | "rosa" | "morado" | "amarillo", string>;
  /** Volúmenes de la maqueta 3D. */
  bloques: string;
  /** Logotipos calcados del plano, por ID de área. */
  logos: Record<string, string>;
}
/** Planos vectoriales incluidos. Los demás se suben como imagen desde el administrador. */
export const PLANOS: Record<string, Geometria> = { "piso-7": p7 as Geometria, "piso-8": p8 as unknown as Geometria };
export const PLANO7 = PLANOS["piso-7"];
export const geometria = (plano: string | null): Geometria | undefined => (plano ? PLANOS[plano] : undefined);
export const logoDe = (plano: string | null, area: string) => geometria(plano)?.logos[area];

export const leerAnillos = (d: string): Punto[][] =>
  d.split("M").filter(Boolean).map((s) => s.replace("Z", "").split("L").map((p) => p.split(" ").map(Number) as Punto));

export const centro = (z: Punto[]): Punto => {
  const c = caja(z);
  return [c.x + c.w / 2, c.y + c.h / 2];
};
export const caja = (z: Punto[]) => {
  const xs = z.map((p) => p[0]), ys = z.map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};
export const dentro = ([x, y]: Punto, r: Punto[]) => {
  let d = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) d = !d;
  return d;
};
