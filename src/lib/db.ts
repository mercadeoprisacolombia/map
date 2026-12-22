import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { publico, semilla } from "@/data/semilla";
import type { Ajustes, Area, Contenido, Piso } from "./tipos";

export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || "./data");
export const MEDIA_DIR = path.join(DATA_DIR, "media");

// Única puerta a la base de datos: para migrar a otro motor basta reemplazar este módulo.
const g = globalThis as unknown as { __db?: DatabaseSync };

export function db() {
  if (g.__db) return g.__db;
  mkdirSync(MEDIA_DIR, { recursive: true });
  const d = new DatabaseSync(path.join(DATA_DIR, "espejo.db"));
  d.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000;
    CREATE TABLE IF NOT EXISTS pisos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, estado TEXT NOT NULL, plano TEXT, ancho INTEGER NOT NULL, alto INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS areas (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, pisoId INTEGER NOT NULL REFERENCES pisos(id), tipo TEXT NOT NULL,
      x REAL NOT NULL, y REAL NOT NULL, zona TEXT NOT NULL, color TEXT NOT NULL, descripcion TEXT NOT NULL, foto TEXT, representante TEXT, cargo TEXT,
      video TEXT, subtitulos TEXT, estado TEXT NOT NULL, demo INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT);
    CREATE TABLE IF NOT EXISTS admins (usuario TEXT PRIMARY KEY, clave TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sesiones (token TEXT PRIMARY KEY, usuario TEXT NOT NULL REFERENCES admins(usuario) ON DELETE CASCADE, vence INTEGER NOT NULL);`);
  g.__db = d;
  d.exec("BEGIN IMMEDIATE");
  // La semilla se carga una sola vez; borrar un área no la hace reaparecer.
  if (!d.prepare("SELECT 1 FROM ajustes WHERE clave='semilla'").get()) {
    semilla.pisos.forEach(guardarPiso);
    semilla.areas.forEach(guardarArea);
    d.prepare("INSERT INTO ajustes VALUES ('semilla','3')").run();
  } else actualizarSemilla(d);
  d.exec("COMMIT");
  return d;
}

/** Incorpora el contenido inicial de versiones nuevas sin tocar lo que ya se editó. */
function actualizarSemilla(d: DatabaseSync) {
  const v = Number(d.prepare("SELECT valor FROM ajustes WHERE clave='semilla'").get()!.valor);
  if (v >= 3) return;
  if (v < 2) { // La primera versión tenía los pisos 1 a 7.
    d.exec("DELETE FROM pisos WHERE id<6 AND plano IS NULL AND id NOT IN (SELECT pisoId FROM areas)");
    if (!existePiso(8)) guardarPiso(semilla.pisos.find((p) => p.id === 8)!);
  }
  const nuevas = ["alejandro-santos", "gabriel-de-las-casas", "diana-calderon", "bernardo-jaramillo", "orlando-villar"].map((x) => `oficina-${x}`);
  semilla.areas.filter((a) => ((v < 2 && a.pisoId === 8) || nuevas.includes(a.id) || a.tipo === "estudio" || a.tipo === "servicio") && existePiso(a.pisoId) && !existeArea(a.id)).forEach(guardarArea);
  d.exec("UPDATE ajustes SET valor='3' WHERE clave='semilla'");
}

export function guardarPiso(p: Piso) {
  db().prepare(`INSERT INTO pisos VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
    nombre=excluded.nombre, estado=excluded.estado, plano=excluded.plano, ancho=excluded.ancho, alto=excluded.alto`)
    .run(p.id, p.nombre, p.estado, p.plano, p.ancho, p.alto);
}
export function guardarArea(a: Area) {
  db().prepare(`INSERT INTO areas VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
    nombre=excluded.nombre, pisoId=excluded.pisoId, tipo=excluded.tipo, x=excluded.x, y=excluded.y, zona=excluded.zona, color=excluded.color,
    descripcion=excluded.descripcion, foto=excluded.foto, representante=excluded.representante, cargo=excluded.cargo, video=excluded.video,
    subtitulos=excluded.subtitulos, estado=excluded.estado, demo=excluded.demo`)
    .run(a.id, a.nombre, a.pisoId, a.tipo, a.x, a.y, JSON.stringify(a.zona), a.color, a.descripcion, a.foto, a.representante, a.cargo, a.video, a.subtitulos, a.estado, a.demo ? 1 : 0);
}
export const borrarArea = (id: string) => db().prepare("DELETE FROM areas WHERE id=?").run(id).changes > 0;
export const borrarPiso = (id: number) => db().prepare("DELETE FROM pisos WHERE id=?").run(id).changes > 0;
export const existeArea = (id: string) => !!db().prepare("SELECT 1 FROM areas WHERE id=?").get(id);
export const existePiso = (id: number) => !!db().prepare("SELECT 1 FROM pisos WHERE id=?").get(id);
export const areasEnPiso = (id: number) => Number(db().prepare("SELECT COUNT(*) n FROM areas WHERE pisoId=?").get(id)!.n);
export const guardarAjustes = (a: Ajustes) =>
  db().prepare("INSERT INTO ajustes VALUES ('logo',?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor").run(a.logo);

export function contenidoCompleto(): Contenido {
  const d = db();
  const pisos = d.prepare("SELECT * FROM pisos ORDER BY id DESC").all().map((p) => ({ ...p })) as unknown as Piso[];
  const areas = d.prepare("SELECT * FROM areas ORDER BY tipo, nombre COLLATE NOCASE").all()
    .map((a) => ({ ...a, zona: JSON.parse(a.zona as string), demo: !!a.demo })) as unknown as Area[];
  const logo = (d.prepare("SELECT valor FROM ajustes WHERE clave='logo'").get()?.valor as string) ?? null;
  return { pisos, areas, ajustes: { logo } };
}
export const contenidoPublico = () => publico(contenidoCompleto());
