import type { NextRequest } from "next/server";
import { entrar, salir, sesion } from "@/lib/auth";
import { esClase, guardarArchivo } from "@/lib/archivos";
import * as bd from "@/lib/db";
import { enlace, ErrorDeDatos, EXT, validarArea, validarPiso } from "@/lib/validar";

export const dynamic = "force-dynamic";
const json = (d: unknown, status = 200) => Response.json(d, { status, headers: { "Cache-Control": "no-store" } });
const error = (m: string, s: number) => json({ error: m }, s);

async function manejar(req: NextRequest, { params }: { params: Promise<{ ruta: string[] }> }) {
  const [recurso, id] = (await params).ruta, m = req.method;
  try {
    // Defensa CSRF adicional a SameSite=Strict.
    if (m !== "GET") {
      const o = req.headers.get("origin");
      const anfitrion = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
      if (!o || !URL.canParse(o) || new URL(o).host !== anfitrion) return error("Origen no permitido.", 403);
    }
    if (recurso === "entrar" && m === "POST") {
      const b = await req.json();
      if (typeof b?.usuario !== "string" || typeof b?.clave !== "string" || b.clave.length > 200 || b.usuario.length > 200) return error("Datos no válidos.", 400);
      const r = await entrar(b.usuario, b.clave);
      if (r === "bloqueado") return error("Demasiados intentos. Espera 15 minutos.", 429);
      return r === "ok" ? json({ ok: true }) : error("El usuario o la contraseña no coinciden.", 401);
    }
    if (!(await sesion())) return error("La sesión terminó. Vuelve a entrar.", 401);
    const ruta = `${m} ${recurso}`;

    if (ruta === "POST salir") { await salir(); return json({ ok: true }); }
    if (ruta === "GET datos") return json({ ...bd.contenidoCompleto(), sitio: process.env.SITE_URL || null });
    if (ruta === "POST subir") {
      const c = req.nextUrl.searchParams.get("clase");
      if (!esClase(c) || !req.body) return error("Archivo no válido.", 400);
      return json({ url: await guardarArchivo(req.body, c) });
    }
    if (ruta === "POST areas" || (ruta === "PUT areas" && id)) {
      const a = validarArea(await req.json());
      if (!bd.existePiso(a.pisoId)) return error("Ese piso no existe.", 400);
      if (m === "POST" && bd.existeArea(a.id)) return error("Ya existe un área con ese ID.", 409);
      if (m === "PUT" && (a.id !== id || !bd.existeArea(id))) return error("El área ya no existe.", 404);
      bd.guardarArea(a);
      return json(a);
    }
    if (ruta === "DELETE areas" && id) return bd.borrarArea(id) ? json({ ok: true }) : error("El área ya no existe.", 404);
    if (ruta === "POST pisos" || (ruta === "PUT pisos" && id)) {
      const p = validarPiso(await req.json());
      if (m === "POST" && bd.existePiso(p.id)) return error("Ese piso ya existe.", 409);
      if (m === "PUT" && (String(p.id) !== id || !bd.existePiso(p.id))) return error("El piso ya no existe.", 404);
      bd.guardarPiso(p);
      return json(p);
    }
    if (ruta === "DELETE pisos" && id) {
      const n = bd.areasEnPiso(+id);
      if (n) return error(`Este piso tiene ${n} áreas. Muévelas o elimínalas primero.`, 409);
      return bd.borrarPiso(+id) ? json({ ok: true }) : error("El piso ya no existe.", 404);
    }
    if (ruta === "PUT ajustes") {
      const a = { logo: enlace((await req.json())?.logo, "Logotipo", EXT.imagen) };
      bd.guardarAjustes(a);
      return json(a);
    }
    return error("No encontrado.", 404);
  } catch (e) {
    if (e instanceof ErrorDeDatos) return error(e.message, 400);
    if (e instanceof SyntaxError) return error("Datos no válidos.", 400);
    console.error(e);
    return error("No se pudo completar la operación. Inténtalo de nuevo.", 500);
  }
}
export { manejar as GET, manejar as POST, manejar as PUT, manejar as DELETE };
