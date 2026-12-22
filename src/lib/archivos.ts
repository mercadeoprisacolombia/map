import "server-only";
import { randomUUID } from "node:crypto";
import { open, rm } from "node:fs/promises";
import path from "node:path";
import { MEDIA_DIR } from "./db";
import { ErrorDeDatos } from "./validar";

export const MIME: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm", vtt: "text/vtt; charset=utf-8",
};
const LIMITE = { imagen: 15, video: 400, subtitulos: 1 } as const; // MB
export type Clase = keyof typeof LIMITE;
export const esClase = (c: string | null): c is Clase => !!c && c in LIMITE;

/** El tipo se decide por el contenido real, nunca por el nombre del archivo. */
function detectar(b: Buffer, clase: Clase): string | null {
  const t = b.toString("latin1", 0, 4096);
  if (clase === "imagen") {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
    if (t.startsWith("\x89PNG\r\n")) return "png";
    if (t.startsWith("RIFF") && t.slice(8, 12) === "WEBP") return "webp";
    if (/^(\xef\xbb\xbf)?\s*(<\?xml|<!--|<!DOCTYPE svg|<svg)/i.test(t) && /<svg[\s>]/i.test(t)) return "svg";
  } else if (clase === "video") {
    if (t.slice(4, 8) === "ftyp") return "mp4";
    if (b.readUInt32BE(0) === 0x1a45dfa3) return "webm";
  } else if (/^(\xef\xbb\xbf)?WEBVTT/.test(t)) return "vtt";
  return null;
}

export async function guardarArchivo(cuerpo: ReadableStream<Uint8Array>, clase: Clase) {
  const max = LIMITE[clase] * 1048576, lector = cuerpo.getReader();
  let ini = Buffer.alloc(0), fin = false;
  while (ini.length < 4096 && !fin) {
    const r = await lector.read();
    if (r.done) fin = true; else ini = Buffer.concat([ini, r.value]);
  }
  const ext = ini.length > 11 ? detectar(ini, clase) : null;
  if (!ext) {
    await lector.cancel();
    throw new ErrorDeDatos({ imagen: "Usa una imagen JPG, PNG, WebP o SVG.", video: "Usa un video MP4 o WebM.", subtitulos: "Usa un archivo de subtítulos .vtt." }[clase]);
  }
  const nombre = `${randomUUID()}.${ext}`, ruta = path.join(/* turbopackIgnore: true */ MEDIA_DIR, nombre);
  const f = await open(ruta, "wx");
  try {
    let total = ini.length;
    await f.write(ini);
    while (!fin) {
      const r = await lector.read();
      if (r.done) break;
      total += r.value.length;
      if (total > max) throw new ErrorDeDatos(`El archivo supera el máximo de ${LIMITE[clase]} MB.`);
      await f.write(r.value);
    }
    if (total > max) throw new ErrorDeDatos(`El archivo supera el máximo de ${LIMITE[clase]} MB.`);
  } catch (e) {
    await f.close();
    await rm(ruta, { force: true });
    await lector.cancel().catch(() => {});
    throw e;
  }
  await f.close();
  return `/media/${nombre}`;
}
