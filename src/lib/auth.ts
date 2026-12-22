import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";

const COOKIE = "espejo_sesion";
const DURACION = 12 * 3600e3;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const FALSO = `${"0".repeat(32)}:${"0".repeat(128)}`;

const intentos = new Map<string, { n: number; hasta: number }>();

export function verificarClave(clave: string, guardada: string) {
  const [sal, h] = guardada.split(":");
  return timingSafeEqual(scryptSync(clave, sal, 64), Buffer.from(h, "hex"));
}

export async function entrar(usuario: string, clave: string): Promise<"ok" | "error" | "bloqueado"> {
  const u = usuario.trim().toLowerCase(), ahora = Date.now();
  const i = intentos.get(u);
  if (i && i.hasta < ahora) intentos.delete(u);
  else if (i && i.n >= 8) return "bloqueado";
  const fila = db().prepare("SELECT clave FROM admins WHERE usuario=?").get(u);
  // Se verifica siempre, exista o no el usuario, para no revelarlo por el tiempo de respuesta.
  const ok = verificarClave(clave, (fila?.clave as string) ?? FALSO) && !!fila;
  if (!ok) {
    if (intentos.size > 5000) intentos.clear();
    intentos.set(u, { n: (intentos.get(u)?.n ?? 0) + 1, hasta: ahora + 15 * 60e3 });
    return "error";
  }
  intentos.delete(u);
  const token = randomBytes(32).toString("base64url");
  db().prepare("DELETE FROM sesiones WHERE vence<?").run(ahora);
  db().prepare("INSERT INTO sesiones VALUES (?,?,?)").run(hash(token), u, ahora + DURACION);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "strict", path: "/", maxAge: DURACION / 1000,
    secure: (process.env.SITE_URL ?? "").startsWith("https://"),
  });
  return "ok";
}

export async function sesion(): Promise<string | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const f = db().prepare("SELECT usuario FROM sesiones WHERE token=? AND vence>?").get(hash(t), Date.now());
  return (f?.usuario as string) ?? null;
}

export async function salir() {
  const c = await cookies(), t = c.get(COOKIE)?.value;
  if (t) db().prepare("DELETE FROM sesiones WHERE token=?").run(hash(t));
  c.delete(COOKIE);
}
