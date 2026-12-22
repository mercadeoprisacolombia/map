// Convierte los planos base (PNG) en geometría vectorial por capas.
// Uso: npm run plano:vectorizar [-- 8]   →  src/data/piso-7.json, piso-8.json
import sharp from "sharp";
import potrace from "potrace";
import { writeFileSync } from "node:fs";

// Rótulos del PNG (x, y, ancho, alto, gris de fondo): se borran y se componen como texto real.
const ESCALERAS = [[845, 489, 84, 28, 88], [748, 1577, 84, 28, 88]];
const PISOS = {
  7: { dir: "assets/plano-piso-7", textos: [[688, 1034, 104, 22, 88], [664, 1161, 108, 21, 49], [643, 1295, 90, 20, 49], ...ESCALERAS] },
  8: {
    dir: "assets/plano-piso-8", textos: ESCALERAS,
    // Vacíos (doble altura) con degradado: se dibujan como polígonos.
    vacios: [[580, 955, 140, 152], [704, 955, 109, 160]],
    // Salas que solo aparecen en el plano completo.
    completar: [[435, 1090, 210, 112], [735, 1117, 222, 80], [881, 710, 118, 158], [880, 1345, 90, 164], [837, 1515, 36, 45]],
    logos: {
      "caracol-radio-derecha": [1055, 903, 147, 63], "los-40": [845, 1020, 95, 57], tropicana: [133, 1333, 142, 38], besame: [149, 1430, 114, 56],
      "radio-acktiva": [135, 1543, 129, 47], "caracol-radio-izquierda": [157, 1650, 108, 46], "radio-santa-fe": [398, 1712, 90, 40], as: [982, 1582, 76, 52],
    },
  },
};
const ESCALERA = [375, 905, 168, 152]; // la escalera de caracol se traza solo por sus líneas
const en = ([a, b, w, h], x, y) => x >= a && x < a + w && y >= b && y < b + h;

for (const [numero, P] of Object.entries(PISOS).filter(([n]) => !process.argv[2] || n === process.argv[2])) {
const leer = (f) => sharp(`${P.dir}/${f}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { data, info } = await leer("plano-base"), { data: completo } = await leer("plano-completo");
const { width: W, height: H } = info;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 3;
  if (P.completar?.some((r) => en(r, x, y))) for (let j = 0; j < 3; j++) data[i + j] = completo[i + j];
  if (P.vacios?.some((r) => en(r, x, y)) && data[i] < 200) data.fill(49, i, i + 3);
  // Los iconos cian (micrófonos, cámaras) están en el plano completo.
  if (P.logos && !en(ESCALERA, x, y) && completo[i] < 90 && completo[i + 1] > 170 && completo[i + 2] > 200) { data[i] = 0; data[i + 1] = 223; data[i + 2] = 242; }
}
const lum = Buffer.alloc(W * H), sat = Buffer.alloc(W * H);
for (let i = 0; i < W * H; i++) {
  const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  lum[i] = (r + g + b) / 3;
  sat[i] = Math.max(r, g, b) - Math.min(r, g, b);
}
const enTexto = (x, y) => P.textos.find((r) => en(r, x, y));
const cercaDeColor = Buffer.alloc(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sat[y * W + x] > 40)
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const X = x + dx, Y = y + dy;
    if (X >= 0 && Y >= 0 && X < W && Y < H) cercaDeColor[Y * W + X] = 1;
  }

async function trazar(canal, umbral, turd = 40, tol = 0.5, K = 2, [rx, ry, W, H] = [0, 0, info.width, info.height]) {
  const grande = await sharp(canal, { raw: { width: W, height: H, channels: 1 } })
    .resize(W * K, H * K, { kernel: "cubic" }).toColourspace("b-w").raw().toBuffer();
  const mono = Buffer.from(grande.map((v) => (v > umbral ? 0 : 255)));
  const png = await sharp(mono, { raw: { width: W * K, height: H * K, channels: 1 } }).png().toBuffer();
  const svg = await new Promise((ok, no) =>
    potrace.trace(png, { turdSize: turd, optTolerance: tol, threshold: 128 }, (e, s) => (e ? no(e) : ok(s))));
  return simplificar(svg.match(/ d="([^"]*)"/)[1], tol, K, rx, ry);
}

// Aplana las curvas y elimina puntos redundantes (Ramer–Douglas–Peucker).
function simplificar(d, tol, K, rx, ry) {
  const t = d.match(/[MCLZ]|-?\d+(?:\.\d+)?/g) ?? [], anillos = [];
  let i = 0, cmd = "", r = [];
  const n = () => +t[i++] / K;
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) cmd = t[i++];
    if (cmd === "Z") continue;
    if (cmd === "M") { r = [[n(), n()]]; anillos.push(r); cmd = "L"; }
    else if (cmd === "L") r.push([n(), n()]);
    else {
      const [x0, y0] = r.at(-1), [a, b, c, e, x, y] = [n(), n(), n(), n(), n(), n()];
      for (let s = 1; s <= 4; s++) {
        const u = s / 4, v = 1 - u;
        r.push([v ** 3 * x0 + 3 * v * v * u * a + 3 * v * u * u * c + u ** 3 * x, v ** 3 * y0 + 3 * v * v * u * b + 3 * v * u * u * e + u ** 3 * y]);
      }
    }
  }
  const rdp = (p) => {
    if (p.length < 3) return p;
    const [a, b] = [p[0], p.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let m = 0, k = 0;
    for (let j = 1; j < p.length - 1; j++) {
      const q = p[j], h = L < 1e-6 ? Math.hypot(q[0] - a[0], q[1] - a[1])
        : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L;
      if (h > m) { m = h; k = j; }
    }
    return m <= tol ? [a, b] : [...rdp(p.slice(0, k + 1)).slice(0, -1), ...rdp(p.slice(k))];
  };
  return anillos.map((a) => { const m = a.length >> 1; return [...rdp(a.slice(0, m + 1)).slice(0, -1), ...rdp(a.slice(m))]; })
    .filter((a) => a.length > 3)
    .map((a) => "M" + a.map(([x, y]) => `${+(x + rx).toFixed(1)} ${+(y + ry).toFixed(1)}`).join("L") + "Z").join("");
}
const capa = (f) => { const b = Buffer.alloc(W * H); for (let i = 0; i < W * H; i++) b[i] = f(i, i % W, (i / W) | 0); return b; };

const gris = capa((i, x, y) => enTexto(x, y)?.[4] ?? (cercaDeColor[i] ? Math.min(lum[i], 88) : lum[i]));
const macizos = await trazar(gris, 68, 400);
const mobiliario = await trazar(gris, 122, 40, 0.3);
const muros = await trazar(gris, 205, 200);
// Iconos: una capa por cada color de señalética del plano.
const SENAL = { verde: [0, 255, 170], cian: [0, 225, 245], rosa: [255, 145, 250], morado: [140, 105, 255], amarillo: [255, 255, 70] };
const claves = Object.keys(SENAL);
const colorDe = (i) => {
  let mejor = "", d = 1e9;
  const max = Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) || 1;
  for (const k of claves) {
    const e = SENAL[k].reduce((s, v, j) => s + (v - (data[i * 3 + j] * 255) / max) ** 2, 0);
    if (e < d) { d = e; mejor = k; }
  }
  return mejor;
};
const enEscalera = (x, y) => en(ESCALERA, x, y);
const iconos = {};
for (const k of claves) iconos[k] = await trazar(capa((i, x, y) =>
  sat[i] <= 40 || colorDe(i) !== k ? 0 : enEscalera(x, y) ? (lum[i] > (P.logos ? 98 : 118) ? 255 : 0) : sat[i]), 70, 30, 0.2);
const escalera = await trazar(capa((i, x, y) => (enEscalera(x, y) ? sat[i] : 0)), 60, 400);

// Logotipos: se calcan tal cual, en su sitio.
const logos = {};
for (const [k, r] of Object.entries(P.logos ?? {})) {
  const [a, b, w, h] = r, c = Buffer.alloc(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y + b) * W + x + a) * 3; c[y * w + x] = Math.min(completo[i], completo[i + 1], completo[i + 2]); }
  logos[k] = await trazar(c, 128, 4, 0.1, 6, r);
}

// Bloques macizos (ascensores, baños, ductos) para la maqueta 3D, sin mobiliario ni bordes difuminados.
let mascara = capa((i, x, y) => ((enTexto(x, y)?.[4] === 88 || (sat[i] > 40 && !enEscalera(x, y)) || (sat[i] <= 40 && lum[i] > 72 && lum[i] < 118)) ? 255 : 0));
for (const extremo of [Math.min, Math.min, Math.min, Math.max, Math.max, Math.max]) {
  const m = mascara;
  mascara = capa((i, x, y) => (x && y && x < W - 1 && y < H - 1 ? extremo(m[i], m[i - 1], m[i + 1], m[i - W], m[i + W]) : 0));
}
const bloques = await trazar(mascara, 128, 1500 * 4, 1);

// Contorno del edificio: inunda desde fuera; lo que no se alcanza es interior.
const fuera = Buffer.alloc(W * H), cola = [0]; fuera[0] = 1;
while (cola.length) {
  const i = cola.pop(), x = i % W, y = (i / W) | 0;
  for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
    const j = Y * W + X;
    if (X < 0 || Y < 0 || X >= W || Y >= H || fuera[j] || lum[j] > 110) continue;
    fuera[j] = 1; cola.push(j);
  }
}
const contorno = await trazar(capa((i) => (fuera[i] ? 0 : 255)), 128, 5000, 0.6);
const out = { ancho: W, alto: H, contorno, macizos, mobiliario, muros, escalera, iconos, logos, bloques };
writeFileSync(`src/data/piso-${numero}.json`, JSON.stringify(out));
console.log(`Piso ${numero}: ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
}
