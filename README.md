# Dimensión Espejo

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
| Planta, muros, mobiliario, zonas y nombres del Piso 7 | Tomados del plano entregado |
| Colores | Los del mapa original, no los del brief |
| Volumen del edificio, número de pisos y antena | Conceptuales; el visitante lo ve indicado en pantalla |
| Pisos 1 a 6 | Sin plano; muestran un aviso |
| Descripciones, cargos, representantes de área y fotografías | Vacíos, a la espera de contenido real |
| Video | De demostración, rotulado como tal |
| Logotipo | Falta el archivo oficial; se sube en *Marca y QR*. Mientras tanto se ve el nombre en texto |
| 11 espacios marcados en el plano sin nombre | En borrador, solo visibles en el administrador |

## Contenidos

En `/admin` se crean, editan, publican y eliminan áreas; se coloca su punto y se dibuja su zona sobre el plano; se suben fotos, videos y subtítulos `.vtt`; se agregan pisos o se reemplazan sus planos; y se genera el código QR.

Cada vista tiene dirección propia, útil para imprimir varios QR: `/#edificio`, `/#piso-7`, `/#plano-7`, `/#area-compras`.

Los videos deben ser archivos MP4 o WebM (subidos o por enlace directo). No se admiten enlaces de YouTube.

## Publicar

Los contenidos viven en `DATA_DIR` (SQLite y archivos subidos), así que hace falta un servidor con **disco persistente**. No funciona en alojamientos sin disco, como Vercel, sin adaptar `src/lib/db.ts` y `src/lib/archivos.ts`.

```bash
docker build -t dimension-espejo .
docker run -d -p 3000:3000 -v espejo-datos:/datos -e SITE_URL=https://tu-dominio dimension-espejo
docker exec -it <contenedor> npm run admin:crear -- tu-usuario
```

Define `SITE_URL` con `https://`: activa la cookie segura y la dirección del QR. Haz copia de seguridad de `DATA_DIR`.

## Estructura

- `src/experience/`: recorrido público. `escena.ts` es el edificio (Three.js), `Plano.tsx` el plano SVG, `ruta.ts` la navegación.
- `src/admin/` y `src/app/api/admin/`: administrador y su API protegida.
- `src/lib/`: base de datos, sesiones, validación y archivos.
- `src/data/`: contenido inicial y geometría del Piso 7, generada desde el PNG con `npm run plano:vectorizar`.

## Pruebas

```bash
npm run build && npm run test:e2e
```

`npm run demo:html` genera un único HTML con el recorrido público, sin administrador.
