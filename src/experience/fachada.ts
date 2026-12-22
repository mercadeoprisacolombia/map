import * as THREE from "three";

// Texturas de la fachada, dibujadas a partir de la foto del edificio: ladrillo, ventanas
// cuadradas con derrame lateral, terraza con pórticos de hormigón y cubierta metálica inclinada.
export type Tramo = "ventanas" | "locales" | "terraza" | "cubierta" | "torre";
export const MODULO: Record<Tramo, number> = { ventanas: 0.86, locales: 1.6, terraza: 1.15, cubierta: 1.9, torre: 1 };
export const REPITE = 12; // módulos por textura
const LADRILLO = "#a4553f", HORMIGON = "#86868a", VIDRIO = "#17191d";

/** Aleatorio con semilla: el edificio se ve igual en cada visita. */
const azar = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export function texturas(tipo: Tramo, semilla: number) {
  const P = 96, A = tipo === "torre" ? P : P * REPITE, r = azar(semilla * 7919 + 13);
  const crear = () => { const c = document.createElement("canvas"); c.width = A; c.height = P; return c; };
  const c = crear(), l = crear(), g = c.getContext("2d")!, luz = l.getContext("2d")!;
  luz.fillStyle = "#000"; luz.fillRect(0, 0, A, P);
  const pinta = (color: string, x: number, y: number, w: number, h: number) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const forma = (color: string, ...p: number[]) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  const enciende = (color: string, x: number, y: number, w: number, h: number) => { pinta(color, x, y, w, h); luz.fillStyle = color; luz.fillRect(x, y, w, h); };
  const ladrillo = () => {
    pinta(LADRILLO, 0, 0, A, P);
    for (let y = 0; y < P; y += 4) for (let x = (y / 4) % 2 ? -6 : 0; x < A; x += 12) pinta(r() < 0.5 ? `rgba(60,20,10,${r() * 0.22})` : `rgba(255,180,140,${r() * 0.1})`, x, y, 11, 3);
  };

  if (tipo === "torre") {
    pinta(HORMIGON, 0, 0, P, P);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) pinta(`rgba(0,0,0,${r() * 0.14})`, i * 24, j * 24, 24, 24);
    for (let i = 0; i < P; i += 24) { pinta("#5f5f64", i, 0, 1.5, P); pinta("#5f5f64", 0, i, P, 1.5); }
  } else if (tipo === "terraza") {
    pinta(VIDRIO, 0, 0, A, P);
    for (let i = 0; i < REPITE; i++) {
      const x = i * P;
      forma("#5d5c5e", x + 12, 14, x + 46, 30, x + 46, 74, x + 12, 88);
      if (r() < 0.35) enciende(r() < 0.5 ? "#8f8566" : "#77858a", x + 50, 34, 34, 34);
      pinta("#3a3a3d", x + 12, 66, 84, 2.5);
      pinta(HORMIGON, x, 0, 12, P);
    }
    pinta(HORMIGON, 0, 0, A, 14); pinta("#a09f9f", 0, 0, A, 3); pinta(LADRILLO, 0, 86, A, 10);
  } else if (tipo === "cubierta") {
    pinta("#8fa6b2", 0, 0, A, P);
    for (let x = 0; x < A; x += 16) pinta("rgba(40,60,70,.2)", x, 0, 1, P);
    for (let i = 0; i < REPITE; i++) {
      const x = i * P;
      forma("#7a3d2e", x + 20, 24, x + 80, 24, x + 88, 78, x + 24, 78);
      forma("#8d4836", x + 62, 24, x + 80, 24, x + 88, 78, x + 62, 78);
      pinta(VIDRIO, x + 28, 42, 15, 32); pinta(VIDRIO, x + 47, 42, 15, 32); pinta("#c9d3d8", x + 20, 22, 60, 2);
      if (r() < 0.3) enciende("#b7a46f", x + 47, 44, 15, 28);
    }
  } else if (tipo === "locales") {
    ladrillo();
    for (let i = 0; i < REPITE; i++) {
      const x = i * P;
      pinta(VIDRIO, x + 12, 18, 72, 78);
      if (r() < 0.6) enciende(r() < 0.7 ? "#e2b469" : "#cfd8d2", x + 15, 34, 66, 60);
      for (const k of [30, 48, 66]) pinta("#2b2a2b", x + k, 18, 2, 78);
      pinta("#2b2a2b", x + 12, 30, 72, 3);
    }
  } else {
    ladrillo();
    for (let i = 0; i < REPITE; i++) {
      const x = i * P + 20, y = 24, w = 40, h = 44, n = r();
      forma("#7c3a2a", x - 2, y - 5, x + w + 18, y - 5, x + w + 18, y + h - 3, x + w, y + h + 2, x - 2, y + h + 2);
      pinta("rgba(30,8,4,.35)", x - 2, y - 5, w + 20, 5);
      if (n < 0.16) enciende("#f3cf86", x, y, w, h);
      else if (n < 0.36) enciende("#d5e3d6", x, y, w, h);
      else {
        pinta(VIDRIO, x, y, w, h);
        if (n < 0.62) pinta("#a9acae", x, y, w, h * (0.35 + r() * 0.6)); // persianas
        else pinta("rgba(140,170,190,.16)", x, y, w * 0.5, h);
      }
      pinta("#2b2a2b", x + w / 2 - 1, y, 2, h); pinta("#b5674f", x - 3, y + h + 2, w + 8, 3);
    }
  }
  return [c, l].map((x) => {
    const t = new THREE.CanvasTexture(x);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }) as [THREE.CanvasTexture, THREE.CanvasTexture];
}

/** Superficie que une dos anillos del contorno (vertical si son iguales) con UV por longitud real. */
export function cinta(abajo: THREE.Vector2[], arriba: THREE.Vector2[], y0: number, y1: number, modulo: number) {
  const pos: number[] = [], uv: number[] = [];
  const total = abajo.reduce((s, a, i) => s + a.distanceTo(abajo[(i + 1) % abajo.length]), 0);
  const ancho = (total / Math.round(total / modulo)) * REPITE; // número entero de ventanas: sin corte en la unión
  let s = 0;
  abajo.forEach((a, i) => {
    const j = (i + 1) % abajo.length, b = abajo[j], c = arriba[i], d = arriba[j], e = s + a.distanceTo(b);
    pos.push(a.x, y0, a.y, c.x, y1, c.y, b.x, y0, b.y, b.x, y0, b.y, c.x, y1, c.y, d.x, y1, d.y);
    uv.push(s / ancho, 0, s / ancho, 1, e / ancho, 0, e / ancho, 0, s / ancho, 1, e / ancho, 1);
    s = e;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
