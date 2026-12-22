import { COLORES, type Area, type Piso, type Punto } from "./tipos";

export class ErrorDeDatos extends Error {}
type Obj = Record<string, unknown>;
const falla = (m: string): never => { throw new ErrorDeDatos(m); };

const texto = (v: unknown, campo: string, max: number, obligatorio = false) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (obligatorio && !s) falla(`Falta ${campo}.`);
  if (s.length > max) falla(`${campo}: máximo ${max} caracteres.`);
  return s;
};
const numero = (v: unknown, campo: string, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : falla(`${campo} no es válido.`);
const uno = <T extends string>(v: unknown, op: readonly T[], campo: string): T =>
  op.includes(v as T) ? (v as T) : falla(`${campo} no es válido.`);

export function enlace(v: unknown, campo: string, ext: RegExp): string | null {
  const s = texto(v, campo, 600);
  if (!s) return null;
  if (/^\/(media|demo)\/[\w-]+\.\w+$/.test(s)) return s;
  let u: URL;
  try { u = new URL(s); } catch { return falla(`${campo}: escribe una dirección https:// completa o sube un archivo.`); }
  if (u.protocol !== "https:") falla(`${campo}: la dirección debe empezar por https://.`);
  if (!ext.test(u.pathname)) falla(`${campo}: el enlace debe apuntar directamente al archivo (${ext.source.match(/[a-z0-9]+/g)!.filter((x) => x !== "i").join(", ")}). Los enlaces de YouTube no funcionan aquí.`);
  return u.href;
}
export const EXT = { imagen: /\.(jpg|jpeg|png|webp|svg)$/i, video: /\.(mp4|webm)$/i, subtitulos: /\.(vtt)$/i };

export function validarArea(v: unknown): Area {
  const o = (v ?? {}) as Obj;
  const id = texto(o.id, "el ID", 80, true);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) falla("El ID solo admite minúsculas, números y guiones.");
  if (!Array.isArray(o.zona) || o.zona.length > 60) falla("La zona no es válida.");
  const zona = (o.zona as unknown[]).map((p): Punto => {
    if (!Array.isArray(p) || p.length !== 2) falla("La zona no es válida.");
    const q = p as unknown[];
    return [numero(q[0], "La zona", -100, 20000), numero(q[1], "La zona", -100, 20000)];
  });
  if (zona.length && zona.length < 3) falla("La zona necesita al menos 3 esquinas.");
  return {
    id, zona,
    nombre: texto(o.nombre, "el nombre", 120, true),
    pisoId: numero(o.pisoId, "El piso", -20, 200),
    tipo: uno(o.tipo, ["area", "oficina"] as const, "El tipo"),
    x: numero(o.x, "La ubicación", 0, 20000), y: numero(o.y, "La ubicación", 0, 20000),
    color: uno(o.color, Object.keys(COLORES) as Area["color"][], "El color"),
    descripcion: texto(o.descripcion, "La descripción", 3000),
    foto: enlace(o.foto, "Fotografía", EXT.imagen),
    representante: texto(o.representante, "Representante", 120) || null,
    cargo: texto(o.cargo, "Cargo", 160) || null,
    video: enlace(o.video, "Video", EXT.video),
    subtitulos: enlace(o.subtitulos, "Subtítulos", EXT.subtitulos),
    estado: uno(o.estado, ["publicado", "borrador"] as const, "El estado"),
    demo: o.demo === true,
  };
}

export function validarPiso(v: unknown): Piso {
  const o = (v ?? {}) as Obj;
  const id = numero(o.id, "El número de piso", -20, 200);
  if (!Number.isInteger(id)) falla("El número de piso debe ser entero.");
  const plano = o.plano === "piso-7" || o.plano === "piso-8" ? o.plano : enlace(o.plano, "Plano", EXT.imagen);
  const estado = uno(o.estado, ["publicado", "pendiente"] as const, "El estado");
  if (estado === "publicado" && !plano) falla("Para publicar el piso primero sube su plano.");
  return { id, plano, estado, nombre: texto(o.nombre, "el nombre", 60, true), ancho: numero(o.ancho, "El ancho", 50, 20000), alto: numero(o.alto, "El alto", 50, 20000) };
}
