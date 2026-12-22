// Convierte el plano base (PNG) en geometría vectorial por capas.
// Uso: npm run plano:vectorizar   →  src/data/piso-7.json
import sharp from "sharp";
import potrace from "potrace";
import { writeFileSync } from "node:fs";

const SRC = "assets/plano-piso-7/plano-base.png";
const K = 2; // sobremuestreo para curvas limpias
// Rótulos del PNG: se borran del trazo y se vuelven a componer como texto real.
const TEXTOS = [
  // x, y, ancho, alto, gris de fondo
  [688, 1034, 104, 22, 88], [664, 1161, 108, 21, 49], [643, 1295, 90, 20, 49],
  [845, 489, 84, 28, 88], [748, 1577, 84, 28, 88],
];
const ESCALERA = [375, 905, 168, 152]; // la escalera de caracol se traza solo por sus líneas

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const lum = Buffer.alloc(W * H), sat = Buffer.alloc(W * H);
for (let i = 0; i < W * H; i++) {
  const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  lum[i] = (r + g + b) / 3;
  sat[i] = Math.max(r, g, b) - Math.min(r, g, b);
}
const enTexto = (x, y) => TEXTOS.find(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
const cercaDeColor = Buffer.alloc(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sat[y * W + x] > 40)
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const X = x + dx, Y = y + dy;
    if (X >= 0 && Y >= 0 && X < W && Y < H) cercaDeColor[Y * W + X] = 1;
  }

async function trazar(canal, umbral, turd = 40, tol = 0.5) {
  const grande = await sharp(canal, { raw: { width: W, height: H, channels: 1 } })
    .resize(W * K, H * K, { kernel: "cubic" }).toColourspace("b-w").raw().toBuffer();
  const mono = Buffer.from(grande.map((v) => (v > umbral ? 0 : 255)));
  const png = await sharp(mono, { raw: { width: W * K, height: H * K, channels: 1 } }).png().toBuffer();
  const svg = await new Promise((ok, no) =>
    potrace.trace(png, { turdSize: turd, optTolerance: tol, threshold: 128 }, (e, s) => (e ? no(e) : ok(s))));
  return simplificar(svg.match(/ d="([^"]*)"/)[1], tol);
}

// Aplana las curvas y elimina puntos redundantes (Ramer–Douglas–Peucker).
function simplificar(d, tol) {
  const t = d.match(/[MCLZ]|-?\d+(?:\.\d+)?/g), anillos = [];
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
    .map((a) => "M" + a.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join("L") + "Z").join("");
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
const enEscalera = (x, y) => { const [a, b, w, h] = ESCALERA; return x >= a && x < a + w && y >= b && y < b + h; };
const iconos = {};
for (const k of claves) iconos[k] = await trazar(capa((i, x, y) =>
  sat[i] <= 40 || colorDe(i) !== k ? 0 : enEscalera(x, y) ? (lum[i] > 118 ? 255 : 0) : sat[i]), 70, 30, 0.2);
const escalera = await trazar(capa((i, x, y) => (enEscalera(x, y) ? sat[i] : 0)), 60, 400);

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
const out = { ancho: W, alto: H, contorno, macizos, mobiliario, muros, escalera, iconos };
writeFileSync("src/data/piso-7.json", JSON.stringify(out));
for (const [k, v] of Object.entries(out)) console.log(k, JSON.stringify(v).length);
