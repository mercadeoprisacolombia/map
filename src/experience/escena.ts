import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";
import { COLORES, type Area, type Piso, type Punto } from "@/lib/tipos";
import { dentro, leerAnillos, PLANO7 } from "./geometria";

const S = 0.01, ALTO = 1.9, LOSA = 0.16, FONDO = 0x313131, FOV = 24;
const { ancho: W, alto: H } = PLANO7;

interface Nivel {
  piso: Piso; grupo: THREE.Group; espejo: THREE.Object3D; base: number; desfase: number; opacidad: number;
  mats: { m: THREE.Material & { opacity: number }; o: number }[];
  borde: THREE.MeshStandardMaterial; fachada: THREE.MeshStandardMaterial;
}
interface Camara { r: number; t: number; f: number; y: number; dx: number }
interface Opciones { alTocar(piso: number): void; alSenalar(piso: number | null): void }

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
  private tocables: THREE.Mesh[] = [];
  private cam: Camara = { r: 60, t: 0.75, f: 1.1, y: 6, dx: 0 };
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
      }
      if (this.sucia) { this.sucia = false; this.r.render(this.s, this.c); }
    };
    bucle();
  }

  private construir(pisos: Piso[], areas: Area[]) {
    const contorno = leerAnillos(PLANO7.contorno)[0];
    const forma = [aForma(contorno)];
    const gLosa = extruir(forma, LOSA), gLineas = new THREE.EdgesGeometry(gLosa, 25);
    const gMuros = extruir(formas(leerAnillos(PLANO7.muros)), 0.75, LOSA);
    const gMacizos = extruir(formas(leerAnillos(PLANO7.macizos)).filter((f) => Math.abs(THREE.ShapeUtils.area(f.getPoints())) > 0.12), 0.7, LOSA);
    const gNucleo = extruir([aForma([[487, 1112], [962, 1140], [962, 1320], [830, 1430], [487, 1456]]), aForma([[622, 520], [935, 409], [962, 769], [562, 727]])], ALTO - LOSA, LOSA);

    // Fachada: una cinta vertical a lo largo del contorno real.
    const pts = contorno.map(([x, y]) => new THREE.Vector2((x - W / 2) * S, (y - H / 2) * S));
    const pos: number[] = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], y0 = LOSA, y1 = ALTO;
      pos.push(a.x, y0, a.y, a.x, y1, a.y, b.x, y0, b.y, b.x, y0, b.y, a.x, y1, a.y, b.x, y1, b.y);
    });
    const gFachada = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    gFachada.computeVertexNormals();

    // Montantes a distancia regular sobre el contorno.
    const mont: THREE.Matrix4[] = [];
    let resto = 0;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], d = a.distanceTo(b), ang = -Math.atan2(b.y - a.y, b.x - a.x);
      for (let t = resto; t < d; t += 0.62) {
        const p = a.clone().lerp(b, t / d);
        mont.push(new THREE.Matrix4().makeRotationY(ang).setPosition(p.x, LOSA + (ALTO - LOSA) / 2, p.y));
      }
      resto = (((resto - d) % 0.62) + 0.62) % 0.62;
    });
    const gMont = new THREE.BoxGeometry(0.03, ALTO - LOSA, 0.07);

    const raiz = new THREE.Group(), reflejo = new THREE.Group();
    reflejo.scale.y = -1;
    this.s.add(raiz, reflejo);

    const nivel = (piso: Piso, base: number): Nivel => {
      const grupo = new THREE.Group(), mats: Nivel["mats"] = [];
      const mat = (color: number | string, o = 1, extra: THREE.MeshStandardMaterialParameters = {}) => {
        const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, transparent: true, opacity: o, ...extra });
        mats.push({ m, o });
        return m;
      };
      const con = piso.estado === "publicado", techo = piso.id === Infinity;
      const borde = mat(con ? 0xffffff : 0x8a8a8a), tapa = mat(techo ? 0x5e5e5e : 0x414141);
      const losa = new THREE.Mesh(gLosa, [tapa, borde]);
      losa.receiveShadow = losa.castShadow = true;
      const linea = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
      mats.push({ m: linea, o: 0.55 });
      grupo.add(losa, new THREE.LineSegments(gLineas, linea));
      const fachada = mat(con ? 0x9fd8e0 : 0x5e5e5e, con ? 0.1 : 0.62, { side: THREE.DoubleSide, depthWrite: false, roughness: 0.3 });
      losa.userData.piso = piso.id;
      if (!techo) {
        const f = new THREE.Mesh(gFachada, fachada);
        f.userData.piso = piso.id;
        f.renderOrder = 2;
        this.tocables.push(f, losa);
        const im = new THREE.InstancedMesh(gMont, mat(con ? 0xffffff : 0x8a8a8a, con ? 0.55 : 0.75), mont.length);
        mont.forEach((m, i) => im.setMatrixAt(i, m));
        grupo.add(f, im);
        if (piso.plano === "piso-7") {
          const muros = new THREE.Mesh(gMuros, mat(0xffffff, 1, { emissive: 0x555555 }));
          muros.castShadow = true;
          grupo.add(muros, new THREE.Mesh(gMacizos, mat(0x6a6a6a)));
        } else if (!con) grupo.add(new THREE.Mesh(gNucleo, mat(0x4a4a4a)));
        for (const a of areas) if (a.pisoId === piso.id && a.zona.length > 2) {
          const es = a.tipo === "area", k = COLORES[a.color];
          const g = extruir([aForma(a.zona)], es ? 0.42 : 0.05, LOSA);
          const m = new THREE.Mesh(g, mat(k.borde, es ? 1 : 0.3, es ? { emissive: k.borde, emissiveIntensity: 0.25 } : {}));
          m.castShadow = es;
          grupo.add(m);
        }
      }
      const espejo = grupo.clone();
      espejo.traverse((o) => { o.castShadow = false; });
      raiz.add(grupo); reflejo.add(espejo);
      grupo.position.y = espejo.position.y = base;
      return { piso, grupo, espejo, base, desfase: 0, opacidad: 1, mats, borde, fachada };
    };

    this.niveles = pisos.map((p, i) => nivel(p, i * ALTO + 0.02));
    this.techo = nivel({ id: Infinity, nombre: "", estado: "pendiente", plano: null, ancho: W, alto: H }, pisos.length * ALTO + 0.02);
    // Cubierta: cuarto de máquinas y antena.
    const caseta = new THREE.MeshStandardMaterial({ color: 0x565656, transparent: true }), blanco = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true });
    this.techo.mats.push({ m: caseta, o: 1 }, { m: blanco, o: 1 });
    const extra = new THREE.Group();
    const cubo = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 3.2), caseta);
    cubo.position.set(0.3, 0.6, 3); cubo.castShadow = true;
    extra.add(cubo);
    const tubo = (a: THREE.Vector3, b: THREE.Vector3, g = 0.035) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(g, g, a.distanceTo(b), 6), blanco);
      m.position.copy(a).lerp(b, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      extra.add(m);
    };
    const esq = (i: number, h: number) => {
      const w = 0.5 * (1 - h / 5.2), a = (i * Math.PI) / 2 + Math.PI / 4;
      return new THREE.Vector3(0.3 + Math.cos(a) * w, 1.05 + h, 3 + Math.sin(a) * w);
    };
    for (let i = 0; i < 4; i++) {
      tubo(esq(i, 0), esq(i, 4.6));
      for (let h = 0; h < 4.4; h += 0.75) { tubo(esq(i, h), esq(i + 1, h), 0.018); tubo(esq(i, h), esq(i + 1, h + 0.75), 0.018); }
    }
    tubo(new THREE.Vector3(0.3, 5.5, 3), new THREE.Vector3(0.3, 7, 3), 0.025);
    this.techo.grupo.add(extra); this.techo.espejo.add(extra.clone());

    // El suelo es el espejo: translúcido sobre el reflejo.
    const suelo = new THREE.Mesh(new THREE.CircleGeometry(260, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: FONDO, transparent: true, opacity: 0.8, depthWrite: false }));
    suelo.renderOrder = 5;
    this.s.add(suelo);
    for (const n of [...this.niveles, this.techo]) n.grupo.traverse((o) => { o.renderOrder += 10; });

    this.s.add(new THREE.HemisphereLight(0xffffff, 0x555555, 2));
    const sol = new THREE.DirectionalLight(0xffffff, 2.2);
    sol.position.set(16, 34, 22);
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
      return (rayo.intersectObjects(this.tocables, false)[0]?.object.userData.piso as number) ?? null;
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
      const p = buscar(e);
      if (p !== null) this.op.alTocar(p);
    });
    on("pointermove", (e) => {
      if (e.pointerType !== "mouse" || e.buttons || this.animando) return;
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
    const t = Math.tan((FOV * Math.PI) / 360), alto = this.niveles.length * ALTO + 7;
    const r = Math.max((alto + 9) / (2 * t), 24 / (2 * t * this.c.aspect));
    // En escritorio el edificio cede sitio al texto de la izquierda.
    return { r, y: alto * 0.42, dx: this.movil ? 0 : 0.11, cerca: this.movil ? 0.95 : 0.8 };
  }
  private get movil() { return this.lienzo.clientWidth < 760; }
  private colocar() {
    const { r, t, f, y, dx } = this.cam, w = this.lienzo.clientWidth || 1, h = this.lienzo.clientHeight || 1;
    // En móvil la ficha inferior tapa parte del lienzo: el edificio se desplaza hacia arriba.
    this.c.setViewOffset(w, h, -w * dx, this.movil && !this.enPortal && f > 0.1 ? h * 0.07 : 0, w, h);
    this.ctl.target.set(0, y, 0);
    this.c.position.setFromSpherical(new THREE.Spherical(r, Math.max(f, 0.0001), t)).add(this.ctl.target);
    this.c.lookAt(this.ctl.target);
    const v = this.vista().r;
    this.ctl.minDistance = v * 0.3; this.ctl.maxDistance = v * 1.35;
    this.sucia = true;
  }
  private leer() {
    const e = new THREE.Spherical().setFromVector3(this.c.position.clone().sub(this.ctl.target));
    Object.assign(this.cam, { r: e.radius, t: e.theta, f: e.phi, y: this.ctl.target.y });
  }
  private volar(a: Partial<Camara>, dur = 1.3, ease = "power3.inOut") {
    this.enPortal = false;
    if (!this.animando) this.leer();
    if (a.t !== undefined) a.t += Math.round((this.cam.t - a.t) / (2 * Math.PI)) * 2 * Math.PI;
    this.animando = true; this.ctl.enabled = false;
    gsap.killTweensOf(this.cam);
    return new Promise<void>((ok) => {
      gsap.to(this.cam, {
        ...a, duration: this.quieto ? 0.01 : dur, ease, onUpdate: () => this.colocar(),
        onInterrupt: ok, onComplete: () => { this.animando = false; this.ctl.enabled = true; ok(); },
      });
    });
  }
  private mover(n: Nivel, desfase: number, opacidad: number, dur = 0.9) {
    gsap.killTweensOf(n);
    n.grupo.visible = n.espejo.visible = true;
    gsap.to(n, {
      desfase, opacidad, duration: this.quieto ? 0.01 : dur, ease: "power3.inOut", onUpdate: () => {
        n.grupo.position.y = n.espejo.position.y = n.base + n.desfase;
        n.mats.forEach(({ m, o }) => { m.opacity = o * n.opacidad; });
        n.grupo.visible = n.espejo.visible = n.opacidad > 0.01;
        this.sucia = true;
      },
    });
  }
  private pintar() {
    for (const n of this.niveles) {
      const act = n.piso.id === this.sel, sob = n.piso.id === this.sobre;
      n.borde.color.set(act || sob ? 0xffff51 : n.piso.estado === "publicado" ? 0xffffff : 0x8a8a8a);
      n.borde.emissive.set(act ? 0xffff51 : 0x000000);
      n.borde.emissiveIntensity = 0.5;
    }
    this.sucia = true;
  }

  senalar(p: number | null) { this.sobre = p; this.pintar(); }

  /** Vista del portal: el horizonte parte la pantalla y el edificio se ve con su reflejo. */
  portal() {
    this.enPortal = true;
    const { r } = this.vista();
    gsap.killTweensOf(this.cam);
    this.animando = false; this.ctl.enabled = false; this.giro = false;
    Object.assign(this.cam, { r: r * 1.25, t: 0.75, f: 1.55, y: 0.6, dx: 0 });
    this.colocar();
    this.animando = true;
  }
  entrar() { const v = this.vista(); this.giro = true; return this.volar({ r: v.r, y: v.y, dx: v.dx, f: 1.12, t: 0.75 }, 2.2); }

  seleccionar(p: number | null) {
    this.sel = p;
    this.pintar();
    const i = this.niveles.findIndex((n) => n.piso.id === p), v = this.vista();
    if (i < 0) {
      [...this.niveles, this.techo].forEach((n) => this.mover(n, 0, 1));
      return this.volar({ r: v.r, y: v.y, dx: v.dx, f: 1.12 });
    }
    this.giro = false;
    const alto = this.niveles.length > 1 ? 4.2 : 3;
    this.niveles.forEach((n, j) => this.mover(n, j > i ? alto : 0, j > i ? 0.22 : 1));
    this.mover(this.techo, alto, i === this.niveles.length - 1 ? 0.28 : 0.22);
    return this.volar({ r: v.r * v.cerca, dx: v.dx, y: this.niveles[i].base + 0.4, f: 0.86 });
  }

  /** Desciende hasta la vista cenital, que coincide con la orientación del plano 2D. */
  aPlano(p: number) {
    this.sel = p; this.pintar(); this.giro = false;
    const i = this.niveles.findIndex((n) => n.piso.id === p);
    if (i < 0) return Promise.resolve();
    this.niveles.forEach((n, j) => this.mover(n, j > i ? 5 : 0, j > i ? 0 : j < i ? 0 : 1, 0.7));
    this.mover(this.techo, 5, 0, 0.7);
    const t = Math.tan((FOV * Math.PI) / 360);
    return this.volar({ r: Math.max(22 / (2 * t), 14.5 / (2 * t * this.c.aspect)), y: this.niveles[i].base, f: 0, t: 0, dx: 0 }, 1.25);
  }

  zoom(k: number) {
    if (this.animando) return;
    this.leer(); this.giro = false;
    this.volar({ r: THREE.MathUtils.clamp(this.cam.r * k, this.ctl.minDistance, this.ctl.maxDistance) }, 0.35, "power2.out");
  }
  girar(a: number) { if (!this.animando) { this.leer(); this.giro = false; this.volar({ t: this.cam.t + a }, 0.5, "power2.out"); } }
  activar(v: boolean) { this.activa = v; this.sucia = true; }

  destruir() {
    cancelAnimationFrame(this.raf);
    gsap.killTweensOf([this.cam, this.techo, ...this.niveles]);
    this.limpiar.forEach((f) => f());
    this.ctl.dispose();
    this.s.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const x of [m.material].flat()) x?.dispose?.();
    });
    this.r.dispose();
  }
}
