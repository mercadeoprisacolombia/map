// Crea un administrador o cambia su contraseña.
// Uso: npm run admin:crear -- <usuario>      (la contraseña se pide por teclado)
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";

const usuario = process.argv[2]?.trim().toLowerCase();
if (!usuario) { console.error("Uso: npm run admin:crear -- <usuario>"); process.exit(1); }
const rl = createInterface({ input: process.stdin, output: process.stdout });
const clave = await rl.question("Contraseña (mínimo 12 caracteres): ");
rl.close();
if (clave.length < 12) { console.error("La contraseña debe tener al menos 12 caracteres."); process.exit(1); }

const dir = path.resolve(process.env.DATA_DIR || "./data");
mkdirSync(dir, { recursive: true });
const d = new DatabaseSync(path.join(dir, "espejo.db"));
d.exec(`CREATE TABLE IF NOT EXISTS admins (usuario TEXT PRIMARY KEY, clave TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sesiones (token TEXT PRIMARY KEY, usuario TEXT NOT NULL REFERENCES admins(usuario) ON DELETE CASCADE, vence INTEGER NOT NULL);`);
const sal = randomBytes(16).toString("hex");
d.prepare("INSERT INTO admins VALUES (?,?) ON CONFLICT(usuario) DO UPDATE SET clave=excluded.clave").run(usuario, `${sal}:${scryptSync(clave, sal, 64).toString("hex")}`);
d.prepare("DELETE FROM sesiones WHERE usuario=?").run(usuario);
console.log(`Listo: ${usuario} ya puede entrar en /admin.`);
