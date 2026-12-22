# Universo PRISA

Recorrido digital de Caracol Radio: portal, edificio 3D, planos interactivos, fichas de área con video, directorio y administrador de contenidos.

## Empezar

Requiere Node 22.13 o superior.

```bash
npm ci
npm run admin:crear -- tu-usuario
npm run dev
```

El recorrido queda en `http://localhost:3000` y el administrador en `/admin` (no hay ningún enlace público hacia él).

## Qué es real y qué es de ejemplo

| Elemento | Estado |
| --- | --- |
| Planta, muros, mobiliario, zonas, nombres y logotipos de los pisos 7 y 8 | Tomados de los planos entregados |
| Colores | Los de los mapas originales, no los del brief |
| Edificio 3D | Recreación inspirada en la foto de la fachada sobre la planta real; no está a escala |
| Piso 6 | Sin plano; muestra un aviso |
| Salas del piso 8 con micrófono o cámara | Estudios de grabación (1 a 15) y de video; la numeración es provisional |
| Descripciones, cargos, representantes de área y fotografías | Vacíos, a la espera de contenido real |
| Video | De demostración, rotulado como tal |
| Logotipo | Falta el archivo oficial; se sube en *Marca y QR*. Mientras tanto se ve el nombre en texto |
| 11 espacios marcados en el plano del piso 7 sin nombre | En borrador, solo visibles en el administrador |

## Contenidos

En `/admin` se crean, editan, publican y eliminan áreas; se coloca su punto y se dibuja su zona sobre el plano; se suben fotos, videos y subtítulos `.vtt`; se agregan pisos o se reemplazan sus planos; y se genera el código QR.

Los pisos se exploran como maqueta 3D o plano 2D (botón 3D/2D). Los planos subidos como imagen solo tienen vista 2D: para la maqueta hay que vectorizarlos con el script.

Cada vista tiene dirección propia, útil para imprimir varios QR: `/#edificio`, `/#piso-7`, `/#plano-7`, `/#plano-8`, `/#area-compras`.

Los videos deben ser archivos MP4 o WebM (subidos o por enlace directo). No se admiten enlaces de YouTube.

## Publicar

Los contenidos viven en `DATA_DIR` (SQLite y archivos subidos), así que hace falta un servidor con **disco persistente**. No funciona en alojamientos sin disco, como Vercel, sin adaptar `src/lib/db.ts` y `src/lib/archivos.ts`.

```bash
docker build -t universo-prisa .
docker run -d -p 3000:3000 -v prisa-datos:/datos -e SITE_URL=https://tu-dominio universo-prisa
docker exec -it <contenedor> npm run admin:crear -- tu-usuario
```

Define `SITE_URL` con `https://`: activa la cookie segura y la dirección del QR. Haz copia de seguridad de `DATA_DIR`.

## Estructura

- `src/experience/`: recorrido público. `escena.ts` es el edificio (Three.js), `fachada.ts` sus texturas, `Plano.tsx` el plano 2D y `Etiquetas.tsx` los rótulos de la maqueta 3D, `ruta.ts` la navegación.
- `src/admin/` y `src/app/api/admin/`: administrador y su API protegida.
- `src/lib/`: base de datos, sesiones, validación y archivos.
- `src/data/`: contenido inicial y geometría de los pisos 7 y 8, generada desde los PNG con `npm run plano:vectorizar`.

## Pruebas

```bash
npm run build && npm run test:e2e
```

`npm run demo:html` genera un único HTML con el recorrido público, sin administrador.

## GitHub Pages

El recorrido público está en https://mercadeoprisacolombia.github.io/map/. GitHub Pages sirve el `index.html` de la raíz, que se genera con `npm run demo:html` a partir de `src/data/semilla.ts`: tras cambiar contenidos o código, ejecútalo y sube el resultado. No lo edites a mano. El administrador no funciona ahí, porque necesita servidor.
