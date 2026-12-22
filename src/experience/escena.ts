import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";
import { COLORES, type Area, type Piso, type Punto } from "@/lib/tipos";
import { cinta, MODULO, texturas, type Tramo } from "./fachada";
import { SENAL, VACIOS } from "./PlanoBase";
import { CARACOL } from "./Escalera";
import { centro, dentro, geometria, leerAnillos, logoDe, PLANO7 } from "./geometria";

const S = 0.01, ALTO = 1.25, LOSA = 0.12, CARA = -2.02, FONDO = 0x313131, FOV = 24;
const { ancho: W, alto: H } = PLANO7;

interface Nivel {
  piso: Piso; grupo: THREE.Group; espejo: THREE.Object3D; base: number; desfase: number; opacidad: number;
  mats: { m: THREE.Material & { opacity: number }; o: number }[];
  borde: THREE.MeshStandardMaterial;
  /** Fachada: se desvanece para mostrar el interior del piso elegido (piel = 0…1). */
  fachada: THREE.MeshStandardMaterial[]; interior: THREE.Group; piel: number; zonas: Zona[]; escalera?: THREE.Object3D;
}
interface Camara { r: number; t: number; f: number; y: number; dx: number; dy: number; x: number; z: number }
interface Zona { id: string; tipo: Area["tipo"]; x: number; y: number; alto: number; malla: THREE.Mesh; mat: THREE.MeshStandardMaterial; entrada: { m: THREE.Material & { opacity: number }; o: number }; o: number }
export type Proyector = (x: number, y: number, alto: number) => { x: number; y: number };
interface Opciones { alArea(id: string): void; alEscalera(): void; alTocar(piso: number): void; alSenalar(piso: number | null): void }

const aForma = (r: Punto[]) => new THREE.Shape(r.map(([x, y]) => new THREE.Vector2((x - W / 2) * S, (H / 2 - y) * S)));

/** Convierte anillos sueltos en formas con huecos según su anidamiento. */
function formas(anillos: Punto[][]) {
  const prof = anillos.map((a, i) => anillos.filter((b, j) => i !== j && dentro(a[0], b)).length);
  return anillos.flatMap((a, i) => {
    if (prof[i] % 2) return [];
    const f = aForma(a);
    anillos.forEach((b, j) => { if (prof[j] === prof[i] + 1 && dentro(b[0], a)) f.holes.push(aForma(b)); });
    return [f];
  });
}
function extruir(f: THREE.Shape[], alto: number, y = 0) {
  const g = new THREE.ExtrudeGeometry(f, { depth: alto, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}

export class Escena {
  private r: THREE.WebGLRenderer;
  private s = new THREE.Scene();
  private c = new THREE.PerspectiveCamera(FOV, 1, 0.5, 600);
  private ctl: OrbitControls;
  private niveles: Nivel[] = [];
  private techo!: Nivel;
  private bajo!: Nivel;
  private opacos: THREE.Mesh[] = [];
  private tocables: THREE.Mesh[] = [];
  private cam: Camara = { r: 60, t: -2.02, f: 1.1, y: 6, dx: 0, dy: 0, x: 0, z: 0 };
  private animando = false;
  private activa = true;
  private sucia = true;
  private raf = 0;
  private sel: number | null = null;
  private sobre: number | null = null;
  private quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private limpiar: (() => void)[] = [];
  private giro = false;
  private enPortal = false;
  private planta: Nivel | null = null;
  private sobreZona: string | null = null;
  private area: string | null = null;
  private reflejo!: THREE.Group;
  /** Se llama tras cada cuadro de la maqueta para recolocar los rótulos HTML. */
  alPintar: ((p: Proyector, cerca: boolean) => void) | null = null;

  constructor(private lienzo: HTMLCanvasElement, pisos: Piso[], areas: Area[], private op: Opciones) {
    this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "high-performance" });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.s.background = new THREE.Color(FONDO);
    this.s.fog = new THREE.Fog(FONDO, 80, 200);
    this.construir([...pisos].sort((a, b) => a.id - b.id), areas);

    this.ctl = new OrbitControls(this.c, lienzo);
    Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minPolarAngle: 0.25, maxPolarAngle: 1.52, rotateSpeed: 0.7, autoRotateSpeed: 0.5 });
    this.ctl.addEventListener("start", () => { this.giro = false; });
    this.escuchar();
    this.medir();
    this.colocar();
    const bucle = () => {
      this.raf = requestAnimationFrame(bucle);
      if (!this.activa) return;
      if (!this.animando) {
        this.ctl.autoRotate = this.giro && !this.quieto;
        if (this.ctl.update()) this.sucia = true;
        if (this.planta) this.limitar();
      }
      if (this.sucia) { this.sucia = false; this.r.render(this.s, this.c); this.rotular(); }
    };
    bucle();
  }

  private construir(pisos: Piso[], areas: Area[]) {
    const anillo = leerAnillos(PLANO7.contorno)[0], pts = anillo.map(([x, y]) => new THREE.Vector2((x - W / 2) * S, (y - H / 2) * S));
    const gLosa = extruir([aForma(anillo)], LOSA), gLineas = new THREE.EdgesGeometry(gLosa, 25);
    const muro = (t: Tramo) => cinta(pts, pts, LOSA, ALTO, MODULO[t]);
    const gVentanas = muro("ventanas"), gLocales = muro("locales"), gTerraza = muro("terraza");

    // Torre de hormigón en la esquina donde empieza la fachada curva, como en el edificio real.
    const esquina = new THREE.Vector2((397 - W / 2) * S, (119 - H / 2) * S), tan = new THREE.Vector2(-0.39, 0.92), nor = new THREE.Vector2(-0.92, -0.39);
    const giroTorre = Math.atan2(nor.x, nor.y);
    const enCara = (o: THREE.Object3D, a: number, fuera: number, y: number) => {
      o.position.set(esquina.x + tan.x * a + nor.x * fuera, y, esquina.y + tan.y * a + nor.y * fuera);
      o.rotation.y = giroTorre;
    };
    const gTorre = new THREE.BoxGeometry(1.25, ALTO, 1.1);

    const raiz = new THREE.Group(), reflejo = new THREE.Group();
    this.reflejo = reflejo;
    reflejo.scale.y = -1;
    this.s.add(raiz, reflejo);
    const PENDIENTE: Piso = { id: 0, nombre: "", estado: "pendiente", plano: null, ancho: W, alto: H };

    const nivel = (piso: Piso, base: number, tramo: Tramo, semilla: number, tocable: boolean, plantas = 1): Nivel => {
      const grupo = new THREE.Group(), interior = new THREE.Group(), mats: Nivel["mats"] = [], fachada: THREE.MeshStandardMaterial[] = [];
      const mat = (o = 1, extra: THREE.MeshStandardMaterialParameters = {}) => {
        const m = new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, opacity: o, ...extra });
        mats.push({ m, o });
        return m;
      };
      const con = tocable && piso.estado === "publicado";
      const borde = mat(1, { color: con ? 0xffffff : tocable ? 0xc9b3aa : 0x8d4a37 });
      const piel = (t: Tramo, k: number) => {
        const [map, emissiveMap] = texturas(t, k);
        const m = mat(1, { map, emissiveMap, emissive: 0xffffff, emissiveIntensity: tocable ? 0.75 : 0.4, side: THREE.DoubleSide });
        fachada.push(m);
        return m;
      };
      const mTorre = piel("torre", 1);
      for (let i = 0; i < plantas; i++) {
        const y = i * ALTO, t = i === 0 && plantas > 1 ? "locales" : tramo;
        const losa = new THREE.Mesh(gLosa, [mat(1, { color: tocable ? 0x414141 : 0x6b4438 }), borde]);
        const f = new THREE.Mesh(t === "locales" ? gLocales : t === "terraza" ? gTerraza : gVentanas, piel(t, semilla + i));
        const torre = new THREE.Mesh(gTorre, mTorre);
        enCara(torre, 0.35, -0.42, y + ALTO / 2);
        losa.position.y = f.position.y = y;
        losa.receiveShadow = f.castShadow = f.receiveShadow = torre.castShadow = true;
        losa.userData.piso = f.userData.piso = torre.userData.piso = piso.id;
        f.renderOrder = torre.renderOrder = 2;
        if (tocable) this.tocables.push(f, losa, torre); else this.opacos.push(f, torre);
        grupo.add(losa, f, torre);
      }
      if (con) {
        const linea = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true });
        mats.push({ m: linea, o: 1 });
        grupo.add(new THREE.LineSegments(gLineas, linea));
      }
      const espejo = grupo.clone();
      espejo.traverse((o) => { o.castShadow = false; });

      const zonas: Zona[] = [], geo = geometria(piso.plano);
      let escalera: THREE.Object3D | undefined;
      const punto = (x: number, y: number) => [(x - W / 2) * S, (y - H / 2) * S] as const;
      if (geo) {
        const MURO = 0.5, BLOQUE = 0.34, volumenes = leerAnillos(geo.bloques);
        const muros = new THREE.Mesh(extruir(formas(leerAnillos(geo.muros)), MURO, LOSA), mat(1, { color: 0xffffff, emissive: 0x555555 }));
        const macizos = new THREE.Mesh(extruir(formas(volumenes), BLOQUE, LOSA), mat(1, { color: 0x6a6a6a }));
        const muebles = new THREE.Mesh(extruir(formas(leerAnillos(geo.mobiliario).filter((x) => Math.abs(THREE.ShapeUtils.area(aForma(x).getPoints())) < 0.32)), 0.16, LOSA), mat(1, { color: 0x9b9b9b }));
        for (const m of [muros, macizos, muebles]) m.castShadow = m.receiveShadow = true;
        interior.add(muros, macizos, muebles);

        // Señalética plana: sobre el suelo o sobre el bloque que la contiene.
        const plano = (f: THREE.Shape[], y: number, m: THREE.Material) => {
          if (f.length) interior.add(new THREE.Mesh(new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2).translate(0, y, 0), m));
        };
        for (const k of Object.keys(SENAL) as (keyof typeof SENAL)[]) {
          const anillos = leerAnillos(geo.iconos[k]).filter((x) => { const [px, py] = centro(x); return Math.hypot(px - CARACOL.x, py - CARACOL.y) > 95; });
          const arriba = (x: Punto[]) => volumenes.some((v) => dentro(centro(x), v));
          const m = mat(1, { color: SENAL[k], emissive: SENAL[k], emissiveIntensity: 0.55 });
          plano(formas(anillos.filter(arriba)), LOSA + BLOQUE + 0.012, m);
          plano(formas(anillos.filter((x) => !arriba(x))), LOSA + 0.03, m);
        }
        if (piso.plano === "piso-8") plano(VACIOS.map((v) => aForma(v.split(" ").map((q) => q.split(",").map(Number) as Punto))), LOSA + 0.006, mat(1, { color: 0x000000 }));

        // Escalera de caracol: sube donde hay un piso encima; en el último baja hacia el inferior.
        const ultimo = pisos.at(-1)?.id === piso.id, [ex, ez] = punto(CARACOL.x, CARACOL.y), n = 18;
        escalera = new THREE.Group();
        const mPeldano = mat(1, { color: 0x007d86, emissive: 0x00585f }), mCanto = mat(1, { color: 0x00dff2, emissive: 0x00a5b4 });
        for (let i = 0; i < n; i++) {
          const ini = ((131 + (i * 240) / n) * Math.PI) / 180, fin = ((131 + ((i + 0.93) * 240) / n) * Math.PI) / 180;
          const f = new THREE.Shape();
          f.absarc(0, 0, 0.76, -ini, -fin, true); f.absarc(0, 0, 0.23, -fin, -ini, false);
          const g = new THREE.ExtrudeGeometry(f, { depth: 0.045, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2);
          const paso = new THREE.Mesh(g, [mPeldano, mCanto]);
          paso.position.set(ex, LOSA + (ultimo ? 0.02 + (0.2 * i) / n : 0.04 + (0.85 * i) / n), ez);
          paso.castShadow = true; paso.userData.escalera = true;
          escalera.add(paso);
        }
        interior.add(escalera);
      }
      for (const a of areas) if (a.pisoId === piso.id && a.zona.length > 2) {
        const es = a.tipo === "area", k = es && a.color === "crema" ? "#7d7c5e" : COLORES[a.color].borde, alto = es ? 0.28 : a.tipo === "servicio" ? 0.36 : 0.02;
        const o = es ? 1 : a.tipo === "estudio" ? 0.22 : a.tipo === "servicio" ? 0 : 0.06;
        const m = mat(o, { color: k, emissive: k, emissiveIntensity: 0.25, depthWrite: es });
        const malla = new THREE.Mesh(extruir([aForma(a.zona)], alto, LOSA), m);
        malla.castShadow = malla.receiveShadow = es;
        malla.userData.area = a.id;
        interior.add(malla);
        zonas.push({ id: a.id, tipo: a.tipo, x: a.x, y: a.y, alto: LOSA + alto, malla, mat: m, entrada: mats.at(-1)!, o });
        const logo = logoDe(piso.plano, a.id);
        if (logo) interior.add(new THREE.Mesh(new THREE.ShapeGeometry(formas(leerAnillos(logo))).rotateX(-Math.PI / 2).translate(0, LOSA + alto + 0.015, 0), mat(1, { color: 0xffffff, emissive: 0x999999 })));
      }
      interior.visible = false;
      grupo.add(interior);
      raiz.add(grupo); reflejo.add(espejo);
      grupo.position.y = espejo.position.y = base;
      return { piso, grupo, espejo, base, desfase: 0, opacidad: 1, mats, borde, fachada, interior, piel: 1, zonas, escalera };
    };

    // Solo los pisos del recorrido se pueden elegir; las plantas inferiores completan el edificio.
    const bajas = Math.max(1, (pisos[0]?.id ?? 2) - 1);
    this.bajo = nivel(PENDIENTE, 0.02, "ventanas", 20, false, bajas);
    this.niveles = pisos.map((p, i) => nivel(p, (bajas + i) * ALTO + 0.02, "ventanas", 40 + p.id, true));
    this.techo = nivel(PENDIENTE, (bajas + pisos.length) * ALTO + 0.02, "terraza", 60, false);

    // Remate: cubierta inclinada, cuerpo de ladrillo, antenas y parabólica.
    const extra = new THREE.Group();
    const mt = (p: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, transparent: true, ...p }); this.techo.mats.push({ m, o: 1 }); return m; };
    const eje = pts.reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(pts.length);
    const dentroDe = (k: number) => pts.map((p) => p.clone().sub(eje).multiplyScalar(k).add(eje));
    const [mapC, luzC] = texturas("cubierta", 3), alero = dentroDe(0.985), cumbre = dentroDe(0.86), yC = ALTO + 0.12, yT = yC + 1.15;
    const cubierta = new THREE.Mesh(cinta(alero, cumbre, yC, yT, MODULO.cubierta), mt({ map: mapC, emissiveMap: luzC, emissive: 0xffffff, emissiveIntensity: 0.4, side: THREE.DoubleSide, roughness: 0.55 }));
    const plana = (r: THREE.Vector2[], y: number, h: number, m: THREE.Material) => {
      const f = new THREE.Mesh(extruir([new THREE.Shape(r.map((p) => new THREE.Vector2(p.x, -p.y)))], h, y), m);
      f.castShadow = f.receiveShadow = true;
      extra.add(f);
    };
    cubierta.castShadow = cubierta.receiveShadow = true;
    extra.add(cubierta);
    plana(pts, ALTO, 0.12, mt({ color: 0x86868a }));
    plana(cumbre, yT - 0.04, 0.08, mt({ color: 0x5d666c }));
    const rojo = mt({ color: 0xa4553f }), blanco = mt({ color: 0xf2f2f2, emissive: 0x333333, side: THREE.DoubleSide }), granate = mt({ color: 0xc8443a });
    const caja = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
      const c = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      c.position.set(x, y + h / 2, z); c.castShadow = c.receiveShadow = true;
      extra.add(c);
    };
    const [cx, cz] = [-0.6, -1.4];
    caja(3.4, 1.05, 4.6, cx, yT, cz, rojo); caja(1.9, 0.5, 2.2, cx, yT + 1.05, cz - 0.6, rojo);
    const tubo = (a: THREE.Vector3, b: THREE.Vector3, g: number, m: THREE.Material) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(g, g, a.distanceTo(b), 5), m);
      t.position.copy(a).lerp(b, 0.5);
      t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      extra.add(t);
    };
    const antena = (x: number, z: number, y: number, alto: number) => {
      const esq = (i: number, h: number) => { const w = 0.3 * (1 - h / (alto * 1.25)), a = (i * Math.PI) / 2; return new THREE.Vector3(x + Math.cos(a) * w, y + h, z + Math.sin(a) * w); };
      const paso = alto / 8;
      for (let k = 0; k < 8; k++) for (let i = 0; i < 4; i++) {
        const m = k % 2 ? granate : blanco;
        tubo(esq(i, k * paso), esq(i, (k + 1) * paso), 0.028, m); tubo(esq(i, k * paso), esq(i + 1, (k + 1) * paso), 0.015, m);
      }
      tubo(new THREE.Vector3(x, y + alto, z), new THREE.Vector3(x, y + alto + 0.9, z), 0.02, blanco);
    };
    antena(cx - 0.8, cz - 1.7, yT + 1.05, 3); antena(cx + 0.6, cz - 1.9, yT + 1.05, 2.3);
    const plato = new THREE.Mesh(new THREE.SphereGeometry(1.5, 28, 10, 0, Math.PI * 2, 0, 0.72), blanco);
    const parabolica = new THREE.Group();
    plato.position.y = -1.5; plato.castShadow = true;
    parabolica.add(plato); parabolica.rotation.set(Math.PI - 0.5, 0, 0.55); parabolica.position.set(cx, yT + 2, cz + 1.3);
    extra.add(parabolica);
    tubo(new THREE.Vector3(cx, yT + 1, cz + 1.3), new THREE.Vector3(cx, yT + 2, cz + 1.3), 0.09, blanco);

    // Letrero de la esquina, con el logotipo calcado del plano del Piso 8.
    const cartel = new THREE.Group(), panel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.32, 0.1), mt({ color: 0x0c1430, emissive: 0x0c1430 }));
    const trazos = formas(leerAnillos(geometria("piso-8")!.logos["caracol-radio-derecha"]));
    const encendido = (arco: boolean) => {
      const f = trazos.filter((t) => (Math.min(...t.getPoints().map((p) => p.y)) > (H / 2 - 921) * S) === arco);
      const g = new THREE.ShapeGeometry(f).translate(-(1128.5 - W / 2) * S, -(H / 2 - 934.5) * S, 0).scale(1.55, 1.55, 1);
      const m = new THREE.Mesh(g, mt(arco ? { color: 0xff2a2a, emissive: 0xff2a2a } : { color: 0xffffff, emissive: 0xffffff }));
      m.position.z = 0.07;
      return m;
    };
    cartel.add(panel, encendido(false), encendido(true));
    enCara(cartel, 2.3, 0.16, ALTO / 2 + 0.04);
    extra.add(cartel);
    this.techo.grupo.add(extra); this.techo.espejo.add(extra.clone());

    // El suelo es el espejo: translúcido sobre el reflejo.
    const suelo = new THREE.Mesh(new THREE.CircleGeometry(260, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: FONDO, transparent: true, opacity: 0.8, depthWrite: false }));
    suelo.renderOrder = 5;
    this.s.add(suelo);
    for (const n of [this.bajo, ...this.niveles, this.techo]) n.grupo.traverse((o) => { o.renderOrder += 10; });

    this.s.add(new THREE.HemisphereLight(0xeaf2ff, 0x6a5a55, 1.9));
    const sol = new THREE.DirectionalLight(0xffffff, 2.2);
    sol.position.set(-24, 30, -4);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -18, right: 18, top: 22, bottom: -16, far: 90 });
    sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03;
    this.s.add(sol);
  }

  private escuchar() {
    const el = this.lienzo, rayo = new THREE.Raycaster(), v = new THREE.Vector2();
    const buscar = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      v.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
      rayo.setFromCamera(v, this.c);
      return (rayo.intersectObjects([...this.tocables, ...this.opacos], false)[0]?.object.userData.piso as number) || null;
    };
    const tocado = (e: PointerEvent) => {
      buscar(e);
      const n = this.planta!, o: THREE.Object3D[] = n.zonas.map((z) => z.malla);
      if (n.escalera) o.push(n.escalera);
      return rayo.intersectObjects(o, true)[0]?.object.userData;
    };
    const on = <K extends keyof HTMLElementEventMap>(t: K, f: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(t, f); this.limpiar.push(() => el.removeEventListener(t, f));
    };
    let ini: { x: number; y: number; id: number } | null = null;
    on("pointerdown", (e) => { ini = ini ? null : { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    on("pointercancel", () => { ini = null; });
    on("pointerup", (e) => {
      const i = ini; ini = null;
      if (!i || i.id !== e.pointerId || this.animando || Math.hypot(e.clientX - i.x, e.clientY - i.y) > 8) return;
      if (this.planta) {
        const u = tocado(e);
        if (u?.area) this.op.alArea(u.area as string); else if (u?.escalera) this.op.alEscalera();
        return;
      }
      const p = buscar(e);
      if (p !== null) this.op.alTocar(p);
    });
    on("pointermove", (e) => {
      if (e.pointerType !== "mouse" || e.buttons || this.animando) return;
      if (this.planta) {
        const u = tocado(e), z = (u?.area as string) ?? null;
        el.style.cursor = u ? "pointer" : "grab";
        if (z !== this.sobreZona) { this.sobreZona = z; this.resaltar(); }
        return;
      }
      const p = buscar(e);
      if (p !== this.sobre) { this.senalar(p); this.op.alSenalar(p); el.style.cursor = p === null ? "grab" : "pointer"; }
    });
    on("pointerleave", () => { this.senalar(null); this.op.alSenalar(null); });
    let ancho = 0;
    const ro = new ResizeObserver(() => {
      this.medir();
      const w = el.clientWidth, cambia = Math.abs(w - ancho) > 1; // la barra del navegador móvil solo cambia el alto
      ancho = w;
      if (this.enPortal) this.portal();
      else if (this.planta) { if (cambia && !this.animando) { Object.assign(this.cam, this.encuadre()); this.colocar(); } }
      else if (cambia && !this.animando) { this.leer(); this.cam.r = this.vista().r * (this.sel === null ? 1 : this.vista().cerca); this.cam.dx = this.vista().dx; this.colocar(); }
    });
    ro.observe(el.parentElement!);
    this.limpiar.push(() => ro.disconnect());
  }

  private medir() {
    const p = this.lienzo.parentElement!, w = p.clientWidth || 1, h = p.clientHeight || 1;
    this.r.setSize(w, h, false);
    this.c.aspect = w / h;
    this.c.updateProjectionMatrix();
    this.sucia = true;
  }

  /** Distancia para que el edificio completo quepa en cualquier proporción de pantalla. */
  private vista() {
    const t = Math.tan((FOV * Math.PI) / 360), alto = this.techo.base + 7;
    const r = Math.max((alto + 7.5) / (2 * t), 24 / (2 * t * this.c.aspect));
    // En escritorio el edificio cede sitio al texto de la izquierda.
    return { r, y: alto * 0.42, dx: this.movil ? 0 : 0.11, dy: this.movil ? 0.07 : 0, cerca: this.movil ? 0.95 : 0.8 };
  }
  private get movil() { return this.lienzo.clientWidth < 760; }
  private colocar() {
    const { r, t, f, y, dx, dy, x, z } = this.cam, w = this.lienzo.clientWidth || 1, h = this.lienzo.clientHeight || 1;
    // En móvil la ficha inferior tapa parte del lienzo: el edificio se desplaza hacia arriba.
    this.c.setViewOffset(w, h, -w * dx, h * dy, w, h);
    this.ctl.target.set(x, y, z);
    this.c.position.setFromSpherical(new THREE.Spherical(r, Math.max(f, 0.0001), t)).add(this.ctl.target);
    this.c.lookAt(this.ctl.target);
    const v = this.vista().r;
    this.ctl.minDistance = this.planta ? 7 : v * 0.3; this.ctl.maxDistance = this.planta ? this.lejos * 1.35 : v * 1.35;
    this.sucia = true;
  }
  private leer() {
    const e = new THREE.Spherical().setFromVector3(this.c.position.clone().sub(this.ctl.target));
    Object.assign(this.cam, { r: e.radius, t: e.theta, f: e.phi, y: this.ctl.target.y, x: this.ctl.target.x, z: this.ctl.target.z });
  }
  private volar(a: Partial<Camara>, dur = 1.3, ease = "power3.inOut", vueltas = 0) {
    this.enPortal = false;
    if (!this.animando) this.leer();
    if (a.t !== undefined) a.t += Math.round((this.cam.t - a.t) / (2 * Math.PI)) * 2 * Math.PI;
    this.cam.t -= vueltas * 2 * Math.PI;
    this.animando = true; this.ctl.enabled = false;
    gsap.killTweensOf(this.cam);
    return new Promise<void>((ok) => {
      gsap.to(this.cam, {
        ...a, duration: this.quieto ? 0.01 : dur, ease, onUpdate: () => this.colocar(),
        onInterrupt: ok, onComplete: () => { this.animando = false; this.ctl.enabled = true; ok(); },
      });
    });
  }
  private mover(n: Nivel, desfase: number, opacidad: number, dur = 0.9, piel = 1) {
    gsap.killTweensOf(n);
    n.grupo.visible = n.espejo.visible = true;
    gsap.to(n, {
      desfase, opacidad, piel, duration: this.quieto ? 0.01 : dur, ease: "power3.inOut", onUpdate: () => {
        n.grupo.position.y = n.espejo.position.y = n.base + n.desfase;
        n.mats.forEach(({ m, o }) => { m.opacity = o * n.opacidad; });
        n.fachada.forEach((m) => { m.opacity = n.opacidad * n.piel; m.depthWrite = m.opacity > 0.9; });
        n.interior.visible = n.piel < 0.98 && n.opacidad > 0.02;
        n.grupo.visible = n.espejo.visible = n.opacidad > 0.01;
        this.sucia = true;
      },
    });
  }
  private pintar() {
    for (const n of this.niveles) {
      const act = n.piso.id === this.sel, sob = n.piso.id === this.sobre;
      n.borde.color.set(act || sob ? 0xffff51 : n.piso.estado === "publicado" ? 0xffffff : 0xc9b3aa);
      n.borde.emissive.set(act ? 0xffff51 : 0x000000);
      n.borde.emissiveIntensity = 0.5;
    }
    this.sucia = true;
  }

  senalar(p: number | null) { this.sobre = p; this.pintar(); }

  /** Vista del portal: el horizonte parte la pantalla y el edificio se ve con su reflejo. */
  portal() {
    this.salirDePlanta();
    this.enPortal = true;
    const { r } = this.vista();
    gsap.killTweensOf(this.cam);
    this.animando = false; this.ctl.enabled = false; this.giro = false;
    Object.assign(this.cam, { r: r * 1.25, t: CARA, f: 1.55, y: 0.6, dx: 0, dy: 0, x: 0, z: 0 });
    this.colocar();
    this.animando = true;
  }
  entrar() { this.salirDePlanta(); const v = this.vista(); this.giro = true; return this.volar({ r: v.r, y: v.y, dx: v.dx, dy: v.dy, x: 0, z: 0, f: 1.12, t: CARA }, 2.2); }

  seleccionar(p: number | null) {
    this.salirDePlanta();
    this.sel = p;
    this.pintar();
    const i = this.niveles.findIndex((n) => n.piso.id === p), v = this.vista();
    if (i < 0) {
      [this.bajo, ...this.niveles, this.techo].forEach((n) => this.mover(n, 0, 1));
      return this.volar({ r: v.r, y: v.y, dx: v.dx, dy: v.dy, x: 0, z: 0, f: 1.12 });
    }
    this.giro = false;
    const alto = this.niveles.length > 1 ? 4.2 : 3;
    const ver = (n: Nivel) => (n.piso.estado === "publicado" ? 0.07 : 1);
    this.niveles.forEach((n, j) => this.mover(n, j > i ? alto : 0, j > i ? 0.16 : 1, 0.9, j === i ? ver(n) : 1));
    this.mover(this.bajo, 0, 1);
    this.mover(this.techo, alto, 0.16);
    return this.volar({ r: v.r * v.cerca, dx: v.dx, dy: v.dy, x: 0, z: 0, y: this.niveles[i].base + 0.4, f: 0.86 });
  }

  /** Desciende hasta la vista cenital, que coincide con la orientación del plano 2D. */
  aPlano(p: number) {
    this.salirDePlanta();
    this.sel = p; this.pintar(); this.giro = false;
    const i = this.niveles.findIndex((n) => n.piso.id === p);
    if (i < 0) return Promise.resolve();
    this.niveles.forEach((n, j) => this.mover(n, j > i ? 5 : 0, j === i ? 1 : 0, 0.7, 0));
    this.mover(this.bajo, 0, 0, 0.7);
    this.mover(this.techo, 5, 0, 0.7);
    const t = Math.tan((FOV * Math.PI) / 360);
    return this.volar({ r: Math.max(22 / (2 * t), 14.5 / (2 * t * this.c.aspect)), y: this.niveles[i].base, f: 0, t: 0, dx: 0, dy: 0, x: 0, z: 0 }, 1.25);
  }

  // ——— Maqueta: un solo piso, con muros levantados y zonas tocables ———
  private lejos = 60;
  private encuadre(): Camara {
    const t = Math.tan((FOV * Math.PI) / 360), w = this.lienzo.clientWidth || 1, h = this.lienzo.clientHeight || 1, movil = this.movil, n = this.planta!;
    const a = n.zonas.find((z) => z.id === this.area);
    this.lejos = Math.max(16.6 / (2 * t * (movil ? 0.74 : 0.86)), 12.6 / (2 * t * this.c.aspect * (movil ? 0.84 : 0.8)));
    const base = { f: 0.58, t: 0, y: n.base };
    if (!a) return { ...base, r: this.lejos, dx: movil ? 0.05 : 0, dy: movil ? -0.015 : -0.02, x: 0, z: 0.2 };
    // La zona elegida queda en la parte que la ficha no tapa.
    return { ...base, r: Math.max(this.lejos * 0.5, 17), dx: movil ? 0 : -200 / w, dy: movil ? 0.27 : 0, x: (a.x - W / 2) * S, z: (a.y - H / 2) * S };
  }
  private salirDePlanta() {
    if (!this.planta) return;
    this.planta = null; this.area = null; this.sobreZona = null;
    this.reflejo.visible = true;
    Object.assign(this.ctl, { enablePan: false, zoomToCursor: false, minPolarAngle: 0.25, maxPolarAngle: 1.52 });
    this.ctl.mouseButtons.LEFT = THREE.MOUSE.ROTATE; this.ctl.touches.ONE = THREE.TOUCH.ROTATE;
    this.lienzo.style.cursor = "grab";
  }
  /** Muestra un piso como maqueta. `sentido` ≠ 0 llega por la escalera: la cámara gira en espiral. */
  aPlanta(p: number, area: string | null, sentido = 0) {
    const i = this.niveles.findIndex((n) => n.piso.id === p), previa = this.planta;
    if (i < 0) return Promise.resolve();
    this.sel = p; this.sobre = null; this.pintar(); this.giro = false;
    this.planta = this.niveles[i]; this.area = area; this.reflejo.visible = false;
    Object.assign(this.ctl, { enablePan: true, screenSpacePanning: false, minPolarAngle: 0, maxPolarAngle: 1.15 });
    this.ctl.mouseButtons.LEFT = THREE.MOUSE.PAN; this.ctl.touches.ONE = THREE.TOUCH.PAN;
    this.niveles.forEach((n, j) => this.mover(n, j > i ? 5 : 0, j === i ? 1 : 0, 0.7, 0));
    this.mover(this.bajo, 0, 0, 0.7); this.mover(this.techo, 5, 0, 0.7);
    this.resaltar();
    return this.volar(this.encuadre(), sentido ? 1.8 : previa ? 1 : 1.4, "power3.inOut", sentido);
  }
  enfocar(area: string | null) {
    if (!this.planta || this.area === area) return;
    this.area = area; this.resaltar();
    this.volar(this.encuadre(), 1);
  }
  verTodo() { if (this.planta) this.volar(this.encuadre(), 0.7); }
  private resaltar() {
    if (!this.planta) return;
    for (const z of this.planta.zonas) {
      const sel = z.id === this.area, sob = z.id === this.sobreZona, bloque = z.tipo === "area";
      z.entrada.o = bloque ? (this.area && !sel ? 0.45 : 1) : sel ? 0.6 : sob ? 0.4 : z.o;
      z.mat.opacity = z.entrada.o * this.planta.opacidad;
      z.mat.emissiveIntensity = sel ? 0.75 : sob ? 0.55 : 0.25;
    }
    this.sucia = true;
  }
  private limitar() {
    const t = this.ctl.target, x = THREE.MathUtils.clamp(t.x, -6, 6), z = THREE.MathUtils.clamp(t.z, -9, 9), d = new THREE.Vector3(x - t.x, this.planta!.base - t.y, z - t.z);
    if (d.lengthSq() > 1e-8) { t.add(d); this.c.position.add(d); this.sucia = true; }
  }
  private rotular() {
    if (!this.planta || !this.alPintar) return;
    const w = this.lienzo.clientWidth, h = this.lienzo.clientHeight, v = new THREE.Vector3(), y0 = this.planta.base + this.planta.desfase;
    this.alPintar((x, y, alto) => {
      v.set((x - W / 2) * S, y0 + alto, (y - H / 2) * S).project(this.c);
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    }, this.c.position.distanceTo(this.ctl.target) < (this.movil ? 32 : 40));
  }
  alturaDe(id: string) { return this.planta?.zonas.find((z) => z.id === id)?.alto ?? LOSA; }
  redibujar() { this.sucia = true; }

  zoom(k: number) {
    if (this.animando) return;
    this.leer(); this.giro = false;
    this.volar({ r: THREE.MathUtils.clamp(this.cam.r * k, this.ctl.minDistance, this.ctl.maxDistance) }, 0.35, "power2.out");
  }
  girar(a: number) { if (!this.animando) { this.leer(); this.giro = false; this.volar({ t: this.cam.t + a }, 0.5, "power2.out"); } }
  activar(v: boolean) { this.activa = v; this.sucia = true; }

  destruir() {
    cancelAnimationFrame(this.raf);
    gsap.killTweensOf([this.cam, this.bajo, this.techo, ...this.niveles]);
    this.limpiar.forEach((f) => f());
    this.ctl.dispose();
    this.s.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const x of [m.material].flat() as THREE.MeshStandardMaterial[]) { x?.map?.dispose(); x?.emissiveMap?.dispose(); x?.dispose?.(); }
    });
    this.r.dispose();
  }
}
