// Empaqueta el recorrido público con los datos iniciales en un único HTML que se abre sin servidor.
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";

const { outputFiles } = await build({
  entryPoints: ["scripts/demo.tsx"], bundle: true, minify: true, write: false, outdir: "dist", format: "iife", target: "es2022", jsx: "automatic",
  loader: { ".woff2": "dataurl", ".mp4": "dataurl", ".vtt": "dataurl" }, define: { "process.env.NODE_ENV": '"production"' }, charset: "utf8",
});
const de = (x) => outputFiles.find((f) => f.path.endsWith(x)).text;
const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Universo PRISA</title>
<meta name="claude:search" content="Recorrido virtual interactivo de un edificio de oficinas de radio. Se cruza un portal, se elige un piso en un edificio 3D, se explora su plano y se abren fichas de cada área con video. Fondo grafito, muros blancos y zonas de colores. Mapa interactivo, tour virtual, directorio de áreas.">
<style>${de(".css").replaceAll("</style", "<\\/style")}</style></head>
<body><div id="raiz"></div><script>${de(".js").replaceAll("</script", "<\\/script")}</script></body></html>`;
mkdirSync("dist", { recursive: true });
writeFileSync("dist/universo-prisa-demo.html", html);
writeFileSync("index.html", html); // lo que sirve GitHub Pages desde la raíz
console.log(`dist/universo-prisa-demo.html  ${(html.length / 1048576).toFixed(2)} MB`);
