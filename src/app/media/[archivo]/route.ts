import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { MIME } from "@/lib/archivos";
import { MEDIA_DIR } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Sirve los archivos subidos. Admite rangos, imprescindible para video en iPhone. */
export async function GET(req: Request, { params }: { params: Promise<{ archivo: string }> }) {
  const { archivo } = await params;
  const m = archivo.match(/^[\w-]+\.(\w+)$/);
  if (!m || !MIME[m[1]]) return new Response("No encontrado", { status: 404 });
  const ruta = path.join(/* turbopackIgnore: true */ MEDIA_DIR, archivo);
  const info = await stat(ruta).catch(() => null);
  if (!info?.isFile()) return new Response("No encontrado", { status: 404 });
  const h = new Headers({
    "Content-Type": MIME[m[1]], "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable",
    // Un SVG subido nunca puede ejecutar código, ni abierto directamente.
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox", "X-Content-Type-Options": "nosniff",
  });
  let a = 0, b = info.size - 1, status = 200;
  const r = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (r && (r[1] || r[2])) {
    if (r[1]) { a = +r[1]; if (r[2]) b = Math.min(+r[2], b); } else a = Math.max(0, info.size - +r[2]);
    if (a > b) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
    status = 206;
    h.set("Content-Range", `bytes ${a}-${b}/${info.size}`);
  }
  h.set("Content-Length", String(b - a + 1));
  return new Response(Readable.toWeb(createReadStream(ruta, { start: a, end: b })) as ReadableStream, { status, headers: h });
}
