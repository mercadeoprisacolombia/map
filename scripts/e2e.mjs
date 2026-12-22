// Pruebas funcionales sobre la compilación de producción, con base de datos temporal.
// Uso: npm run build && npm run test:e2e          Requiere Playwright con Chromium.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const DIR = mkdtempSync(path.join(tmpdir(), "espejo-")), P = 3219, U = `http://localhost:${P}`, FOTOS = process.env.CAPTURAS;
const env = { ...process.env, DATA_DIR: DIR, PORT: String(P), HOSTNAME: "127.0.0.1", SITE_URL: "" };
const CLAVE = "clave-de-prueba-123";
assert.equal(spawnSync("node", ["scripts/crear-admin.mjs", "prueba"], { env, input: CLAVE + "\n" }).status, 0);
const srv = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(P)], { env, stdio: ["ignore", "ignore", "inherit"] });
for (let i = 0; i < 60; i++) { if (await fetch(U).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 200)); }

const nav = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errores = [];
let fallos = 0;
async function prueba(nombre, opciones, f) {
  const t = Date.now(), c = await nav.newContext(opciones), p = await c.newPage();
  p.setDefaultTimeout(25000);
  p.on("pageerror", (e) => errores.push(`${nombre}: ${e.message}`));
  const foto = (n) => FOTOS && p.screenshot({ path: path.join(FOTOS, `${n}.png`) });
  try { await f(p, foto, c); console.log(`✓ ${nombre} (${Date.now() - t} ms)`); }
  catch (e) { fallos++; console.log(`✗ ${nombre}\n  ${e.stack.split("\n").slice(0, 6).join("\n  ")}`); await foto(`fallo-${nombre.replace(/\W+/g, "-")}`); }
  await c.close();
}
const boton = (p, name, exact) => p.getByRole("button", { name, exact });
const esc = { viewport: { width: 1280, height: 800 } }, { deviceScaleFactor: _, ...movil } = devices["iPhone 13"];
const sinScroll = async (p) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "desborde horizontal");
const en3d = (p) => p.locator(".etiquetas").waitFor(), en2d = async (p) => { await boton(p, "Ver plano 2D").click(); await p.locator(".plano").waitFor(); };
const calma = { reducedMotion: "reduce" };

await Promise.all([
  prueba("recorrido completo en escritorio", esc, async (p, foto) => {
    await p.goto(U); await p.waitForTimeout(3500); await foto("d1-portal");
    await boton(p, "Entrar").click();
    await p.getByRole("heading", { name: "Elige un piso" }).waitFor(); await p.waitForTimeout(3000); await foto("d2-edificio");
    await boton(p, "Piso 7", true).click(); await p.waitForTimeout(3000); await foto("d3-piso");
    await boton(p, "Explorar el plano").click();
    await en3d(p); await p.waitForTimeout(1500); await foto("d4-plano");
    await boton(p, "Compras", true).click();
    await p.getByRole("heading", { name: "Compras" }).waitFor(); await p.waitForTimeout(1300); await foto("d5-ficha");
    assert.equal(new URL(p.url()).hash, "#area-compras");
    await p.goBack(); assert.equal(await p.locator(".ficha").count(), 0);
    await p.goBack(); await p.getByRole("heading", { name: "Piso 7" }).waitFor();
  }),
  prueba("plano: zoom, arrastre y ficha", { ...esc, ...calma }, async (p) => {
    await p.goto(`${U}/#plano-7`); await en2d(p);
    const tr = () => p.locator(".plano svg > g").first().getAttribute("transform"), k = async () => +(await tr()).match(/scale\((.+)\)/)[1];
    const k0 = await k(); await boton(p, "Acercar").click(); assert.ok(await k() > k0);
    await p.mouse.move(640, 400); await p.mouse.wheel(0, -300); await p.waitForTimeout(100); assert.ok(await k() > k0 * 1.6);
    const antes = await tr();
    await p.mouse.down(); await p.mouse.move(740, 460, { steps: 5 }); await p.mouse.up();
    assert.notEqual(await tr(), antes); assert.equal(await p.locator(".ficha").count(), 0, "arrastrar no abre fichas");
    await boton(p, "Ver todo el plano").click(); assert.equal(await k(), k0);
    const z = await p.locator(".zona.area").nth(0).boundingBox();
    await p.mouse.click(z.x + z.width / 2, z.y + z.height * 0.25); await p.locator(".ficha").waitFor();
    await p.keyboard.press("Escape"); assert.equal(await p.locator(".ficha").count(), 0);
    await boton(p, /^Piso 6/).click(); await p.getByText("El plano del Piso 6 aún no está disponible").waitFor();
  }),
  prueba("edificio 3D: tocar un piso y sus mandos", { ...esc, ...calma }, async (p) => {
    await p.goto(`${U}/#edificio`); await boton(p, "Acercar").waitFor(); await p.waitForTimeout(700);
    await p.locator("canvas").click({ position: { x: 830, y: 430 } });
    await p.waitForFunction(() => /^#piso-[678]$/.test(location.hash));
    for (const b of ["Alejar", "Girar a la derecha", "Acercar"]) await boton(p, b).click();
  }),
  prueba("piso 8: emisoras, cambio de piso y selector", { ...esc, ...calma }, async (p, foto) => {
    await p.goto(`${U}/#plano-8`); await en2d(p); await foto("d8-plano8");
    assert.equal(await p.locator(".ascensor button").count(), 3); assert.equal(await p.locator(".marca").count(), 8);
    await boton(p, "LOS40", true).click(); await p.getByRole("heading", { name: "LOS40" }).waitFor(); await foto("d9-los40");
    await boton(p, "Piso 7", true).first().click(); await boton(p, "Compras", true).waitFor();
    assert.equal(await p.title(), "Universo PRISA");
  }),
  prueba("escalera, estudios y baños", { ...esc, ...calma }, async (p, foto) => {
    await p.goto(`${U}/#plano-8`); await en2d(p);
    await boton(p, "Oficina de Diana Calderón", true).waitFor(); await boton(p, "Bajar por la escalera al Piso 7").click(); await boton(p, "Compras", true).waitFor(); assert.equal(new URL(p.url()).hash, "#plano-7"); await foto("e1-piso7");
    await p.locator(".escalera").click({ position: { x: 4, y: 40 } }); await boton(p, "Focus", true).waitFor(); await foto("e2-piso8");
    await p.locator(".zona.estudio").nth(12).click(); await p.locator(".ficha").waitFor(); assert.match(await p.locator(".ficha h2").innerText(), /^Estudio de grabación \d+$/); await foto("e3-estudio");
    assert.equal(await p.getByText("Representante por confirmar").count(), 0);
    await boton(p, /Directorio/).click(); await p.getByRole("searchbox").fill("bano"); assert.equal(await p.locator(".dir li").count(), 6); await foto("e4-banos");
    await p.locator(".dir li button").first().click(); await p.getByRole("heading", { name: /^Baño/ }).waitFor(); await foto("e5-bano");
    await p.goto(`${U}/#plano-7`); await boton(p, "Bajar por la escalera al Piso 6").click(); await boton(p, "Ir al Piso 7").click(); await boton(p, "Compras", true).waitFor();
  }),
  prueba("maqueta 3D: zonas, arrastre, escalera y cambio a 2D", { ...esc, ...calma }, async (p, foto) => {
    await p.goto(`${U}/#plano-7`); await en3d(p); await p.waitForTimeout(1200);
    const lugar = async (n) => { const b = await boton(p, n, true).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); return { x: b[0], y: b[1] }; };
    const a = await lugar("Sistemas");
    await p.mouse.move(a.x - 25, a.y + 45); await p.mouse.down(); await p.mouse.move(a.x - 90, a.y + 10, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(700);
    assert.equal(await p.locator(".ficha").count(), 0, "arrastrar no abre fichas"); const b = await lugar("Sistemas"); assert.ok(Math.abs(b.x - a.x) > 20, "el arrastre mueve la maqueta");
    await boton(p, "Ver todo el piso").click(); await p.waitForTimeout(500);
    const c = await lugar("Sistemas"); await p.mouse.click(c.x - 25, c.y + 45); await p.getByRole("heading", { name: "Sistemas" }).waitFor(); await foto("f1-ficha3d");
    await boton(p, "Volver al plano").click(); await boton(p, "Subir por la escalera al Piso 8").click(); await boton(p, "Focus", true).waitFor(); await p.waitForTimeout(700); await foto("f2-piso8");
    await boton(p, "Estudio de video", true).focus(); await p.keyboard.press("Enter"); await p.getByRole("heading", { name: "Estudio de video" }).waitFor(); await p.keyboard.press("Escape");
    await en2d(p); await boton(p, "Ver en 3D").click(); await en3d(p); assert.equal(await p.locator(".plano").count(), 0);
  }),
  prueba("video: no arranca solo, subtítulos y mandos", { ...esc, ...calma }, async (p, foto) => {
    await p.goto(`${U}/#area-sistemas`); await p.locator(".ficha").waitFor();
    const v = (f) => p.locator("video").evaluate(f);
    assert.ok(await v((x) => x.paused && !x.autoplay));
    await boton(p, /^Reproducir/).click(); await p.waitForFunction(() => document.querySelector("video").currentTime > 0.6);
    assert.equal(await v((x) => x.textTracks[0].mode), "showing"); assert.equal(await v((x) => x.textTracks[0].cues.length), 3); assert.equal(await v((x) => x.textTracks[0].cues[0].line), -4, "subtítulos sobre los controles"); await foto("d6-video");
    await boton(p, "Subtítulos").click(); assert.equal(await v((x) => x.textTracks[0].mode), "hidden");
    await boton(p, "Silenciar").click(); assert.ok(await v((x) => x.muted));
    await boton(p, "Pausar").click(); assert.ok(await v((x) => x.paused));
  }),
  prueba("directorio: búsqueda, filtro y visitadas", { ...esc, ...calma }, async (p, foto) => {
    await p.goto(`${U}/#area-podcast`); await p.locator(".ficha").waitFor(); await boton(p, /Directorio/).click();
    const d = p.getByRole("dialog"); await d.getByText("1 de 61 visitadas").waitFor(); await foto("d7-directorio");
    await d.getByRole("searchbox").fill("direccion"); assert.equal(await d.locator("li").count(), 1);
    await d.getByRole("searchbox").fill("rrhh"); assert.equal(await d.locator("li").count(), 1);
    await d.getByRole("searchbox").fill("zzz"); await d.getByText("Sin resultados").waitFor(); await boton(d, "Ver todas las áreas").click();
    await boton(d, "Piso 6", true).click(); await d.getByText("Este piso aún no tiene áreas publicadas").waitFor();
    await boton(d, "Todos").click(); await d.getByRole("searchbox").fill("jorge"); await d.locator("li button").click();
    await p.getByRole("heading", { name: "Oficina de Jorge Lopez" }).waitFor(); await p.getByText("Todavía no hay video").waitFor();
    await p.reload(); await boton(p, /Directorio/).getByText("2/61").waitFor();
    assert.equal(await p.getByText(/sin identificar/i).count(), 0, "los borradores no se publican");
  }),
  prueba("recorrido táctil en teléfono", movil, async (p, foto) => {
    await p.goto(U); await p.waitForTimeout(3500); await foto("m1-portal"); await boton(p, "Entrar").tap();
    await p.getByRole("heading", { name: "Elige un piso" }).waitFor(); await p.waitForTimeout(3000); await foto("m2-edificio"); await sinScroll(p);
    await boton(p, "Piso 7", true).tap(); await p.waitForTimeout(3000); await foto("m3-piso");
    await boton(p, "Explorar el plano").tap(); await en3d(p); await p.waitForTimeout(1500); await foto("m4-plano");
    await boton(p, "Audiovisual").tap(); await p.locator(".ficha").waitFor(); await p.waitForTimeout(1300); await foto("m5-ficha"); await sinScroll(p);
    await boton(p, "Volver al plano").tap(); await p.locator(".ficha").waitFor({ state: "detached" });
    await boton(p, /Directorio/).tap(); await p.getByRole("dialog").waitFor(); await p.waitForTimeout(600); await foto("m6-directorio"); await sinScroll(p);
  }),
  prueba("API: protección y validación", {}, async (_p, _f, c) => {
    const o = { Origin: U }, r = c.request;
    for (const [m, u] of [["get", "datos"], ["post", "areas"], ["delete", "areas/compras"], ["post", "subir?clase=imagen"], ["put", "ajustes"]])
      assert.equal((await r[m](`${U}/api/admin/${u}`, { headers: o, data: m === "get" ? undefined : {} })).status(), 401, u);
    const entrar = (usuario, clave, h = o) => r.post(`${U}/api/admin/entrar`, { headers: h, data: { usuario, clave } });
    assert.equal((await entrar("prueba", CLAVE, { Origin: "https://otro.example" })).status(), 403);
    assert.equal((await entrar("prueba", CLAVE, {})).status(), 403);
    for (let i = 0; i < 8; i++) assert.equal((await entrar("nadie", "x")).status(), 401);
    assert.equal((await entrar("nadie", "x")).status(), 429);
    assert.equal((await entrar("prueba", CLAVE)).status(), 200);
    const { areas } = await (await r.get(`${U}/api/admin/datos`)).json(), a = areas.find((x) => x.id === "cpd");
    const put = (d) => r.put(`${U}/api/admin/areas/cpd`, { headers: o, data: { ...a, ...d } });
    for (const d of [{ color: "fucsia" }, { video: "javascript:alert(1)" }, { video: "https://youtube.com/watch?v=1" }, { x: "a" }, { nombre: "" }, { pisoId: 99 }, { zona: [[1, 2]] }]) assert.equal((await put(d)).status(), 400, JSON.stringify(d));
    const sube = (clase, data) => r.post(`${U}/api/admin/subir?clase=${clase}`, { headers: { ...o, "Content-Type": "application/octet-stream" }, data });
    assert.equal((await sube("imagen", Buffer.from("<html><script>alert(1)</script></html>"))).status(), 400);
    const mp4 = readFileSync("public/demo/video-demo.mp4"), { url } = await (await sube("video", mp4)).json();
    const g = await r.get(U + url, { headers: { Range: "bytes=100-199" } });
    assert.equal(g.status(), 206); assert.deepEqual(await g.body(), mp4.subarray(100, 200));
    assert.equal((await r.get(`${U}/media/..%2Fespejo.db`)).status(), 404);
    assert.equal((await r.delete(`${U}/api/admin/pisos/7`, { headers: o })).status(), 409);
    await r.post(`${U}/api/admin/salir`, { headers: o }); assert.equal((await r.get(`${U}/api/admin/datos`)).status(), 401);
  }),
]);

// Modifica contenidos, por eso va después de las pruebas públicas.
await prueba("administrador: crear, ubicar, editar y eliminar", { ...esc, ...calma }, async (p, foto, c) => {
  await p.goto(`${U}/admin`); await p.getByLabel("Usuario").fill("prueba"); await p.getByLabel("Contraseña").fill("mala"); await boton(p, "Entrar").click();
  await p.getByText("no coinciden").waitFor(); await p.getByLabel("Contraseña").fill(CLAVE); await boton(p, "Entrar").click();
  await boton(p, "Crear área").waitFor(); await foto("a1-lista"); await boton(p, "Crear área").click();
  await p.getByLabel("Nombre del área").fill("Área de Prueba"); assert.equal(await p.getByLabel("ID único").inputValue(), "area-de-prueba");
  await p.getByLabel("Estado de publicación").selectOption("publicado"); await p.getByLabel("Descripción de funciones").fill("Texto de prueba");
  const pl = p.getByTestId("plano-admin"); await boton(p, "Dibujar zona").click();
  for (const [x, y] of [[250, 250], [300, 250], [300, 300]]) await pl.click({ position: { x, y } });
  await boton(p, "Terminar zona").click();
  await p.locator("#foto ~ .fila input[type=file]").setInputFiles("assets/plano-piso-7/plano-base.png"); await p.locator("img.previa").waitFor(); await foto("a2-editor");
  await boton(p, "Guardar", true).click(); await p.getByText("cambios guardados").waitFor();
  const q = await c.newPage(); await q.goto(`${U}/#area-area-de-prueba`); await q.getByText("Texto de prueba").waitFor(); await q.waitForFunction(() => document.querySelector(".ficha-foto img")?.naturalWidth > 0);
  await boton(p, /Área de Prueba/).click(); await p.getByLabel("Representante").fill("Persona de prueba"); await boton(p, "Guardar", true).click(); await p.getByText("cambios guardados").first().waitFor();
  await q.reload(); await q.getByText("Persona de prueba").waitFor();
  await boton(p, /Área de Prueba/).click(); await boton(p, "Eliminar área").click(); await boton(p, "Eliminar definitivamente").click(); await p.getByText("área eliminada").waitFor();
  await boton(p, "Pisos", true).click(); await boton(p, /^6 Piso 6/).click();
  await p.locator("#p6 ~ .fila input[type=file]").setInputFiles("assets/plano-piso-7/plano-completo.png"); await p.locator("img.previa").waitFor();
  await p.locator("#e6").selectOption("publicado"); await boton(p, "Guardar piso").click(); await p.getByText("Piso 6: cambios guardados").waitFor();
  await q.goto(`${U}/#plano-6`); await q.reload(); await q.locator(".plano image").waitFor();
  await boton(p, "Marca y QR").click(); await p.getByAltText(/Código QR/).waitFor(); await foto("a3-ajustes");
  await boton(p, "Salir").click(); await p.getByLabel("Usuario").waitFor();
});

await nav.close(); srv.kill(); rmSync(DIR, { recursive: true, force: true });
if (errores.length) { console.log("Errores de página:\n" + errores.join("\n")); fallos++; }
process.exit(fallos ? 1 : 0);
