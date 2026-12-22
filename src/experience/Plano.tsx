"use client";
import { useCallback, useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { COLORES, type Area, type Piso } from "@/lib/tipos";
import { caja, geometria, leerAnillos, logoDe } from "./geometria";
import { Escalera } from "./Escalera";
import { Icono } from "./iconos";
import { PlanoBase } from "./PlanoBase";

interface Props { piso: Piso; areas: Area[]; sel: string | null; visitadas: Set<string>; pisos: Piso[]; giro: number; alElegir(id: string): void; alSubir(piso: Piso): void }

/** Parte un nombre en líneas cortas para que quepa bajo su punto. */
export function lineas(a: Area) {
  const t = (a.representante && a.tipo === "oficina" ? a.representante : a.nombre.split(" · ")[0]).toUpperCase();
  const r: string[] = [];
  for (const w of t.split(/\s+/)) {
    const u = r.at(-1);
    if (u !== undefined && w === "/") r[r.length - 1] = `${u}/`;
    else if (u !== undefined && u.length + w.length < 9) r[r.length - 1] = `${u} ${w}`;
    else r.push(w);
  }
  return r;
}

export function Plano({ piso, areas, sel, visitadas, pisos, giro, alElegir, alSubir }: Props) {
  const svg = useRef<SVGSVGElement>(null), mundo = useRef<SVGGElement>(null);
  const v = useRef({ x: 0, y: 0, k: 0.3 }), min = useRef(0.1);
  const arrastro = useRef(false);

  const marco = useMemo(() => {
    const g = geometria(piso.plano);
    if (g) return caja(leerAnillos(g.contorno)[0]);
    return { x: 0, y: 0, w: piso.ancho, h: piso.alto };
  }, [piso]);

  const pintar = useCallback(() => {
    const { x, y, k } = v.current;
    mundo.current?.setAttribute("transform", `translate(${x} ${y}) scale(${k})`);
    // Los puntos conservan un tamaño legible y táctil a cualquier zoom.
    svg.current?.style.setProperty("--p", String(Math.min(1.7, Math.max(0.85, k * 1.7)) / k));
    svg.current?.classList.toggle("cerca", k > 0.62);
  }, []);

  const encuadre = useCallback(() => {
    const { clientWidth: w, clientHeight: h } = svg.current!, movil = w < 760;
    const m = movil ? { l: 62, r: 14, t: 112, b: 96 } : { l: 110, r: 80, t: 96, b: 40 };
    const k = Math.min((w - m.l - m.r) / marco.w, (h - m.t - m.b) / marco.h);
    min.current = k * 0.7;
    return { k, x: m.l + (w - m.l - m.r - marco.w * k) / 2 - marco.x * k, y: m.t + (h - m.t - m.b - marco.h * k) / 2 - marco.y * k };
  }, [marco]);

  const ir = useCallback((d: { x: number; y: number; k: number }, dur = 0.8) => {
    gsap.killTweensOf(v.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) dur = 0;
    if (!dur) { Object.assign(v.current, d); pintar(); return; }
    gsap.to(v.current, { ...d, duration: dur, ease: "power3.inOut", onUpdate: pintar });
  }, [pintar]);

  const zoom = useCallback((f: number, cx?: number, cy?: number, dur = 0) => {
    const { clientWidth: w, clientHeight: h } = svg.current!, a = v.current;
    const px = cx ?? w / 2, py = cy ?? h / 2, k = Math.min(5, Math.max(min.current, a.k * f)), q = k / a.k;
    ir({ k, x: px - (px - a.x) * q, y: py - (py - a.y) * q }, dur);
  }, [ir]);

  const primera = useRef(true);
  useEffect(() => { ir(encuadre(), 0); primera.current = true; }, [encuadre, ir]);

  // Al elegir un área, el plano se acerca a ella y la deja en la parte que la ficha no cubre.
  useEffect(() => {
    const a = areas.find((x) => x.id === sel), { clientWidth: w, clientHeight: h } = svg.current!;
    if (!a) { if (!primera.current) ir(encuadre()); primera.current = false; return; }
    primera.current = false;
    const movil = w < 760, k = Math.max(encuadre().k * 1.9, movil ? 0.62 : 0.9);
    ir({ k, x: (movil ? w / 2 : (w - 460) / 2 + 30) - a.x * k, y: (movil ? h * 0.2 : h / 2) - a.y * k }, 1);
  }, [sel, areas, encuadre, ir]);

  useEffect(() => {
    const el = svg.current!, dedos = new Map<number, { x: number; y: number }>();
    let viaje = 0;
    const loc = (e: { clientX: number; clientY: number }) => { const b = el.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const baja = (e: PointerEvent) => { gsap.killTweensOf(v.current); if (!dedos.size) { viaje = 0; arrastro.current = false; } dedos.set(e.pointerId, loc(e)); };
    const mueve = (e: PointerEvent) => {
      const a = dedos.get(e.pointerId);
      if (!a) return;
      const b = loc(e);
      if (dedos.size === 1) { v.current.x += b.x - a.x; v.current.y += b.y - a.y; }
      else if (dedos.size === 2) {
        const o = [...dedos].find(([i]) => i !== e.pointerId)![1];
        v.current.x += (b.x - a.x) / 2; v.current.y += (b.y - a.y) / 2;
        zoom(Math.hypot(b.x - o.x, b.y - o.y) / (Math.hypot(a.x - o.x, a.y - o.y) || 1), (b.x + o.x) / 2, (b.y + o.y) / 2);
      }
      viaje += Math.hypot(b.x - a.x, b.y - a.y);
      if (viaje > 8) arrastro.current = true;
      dedos.set(e.pointerId, b);
      // El plano nunca se pierde fuera de la pantalla.
      const { k } = v.current, w = el.clientWidth, h = el.clientHeight;
      v.current.x = Math.min(w * 0.7 - marco.x * k, Math.max(w * 0.3 - (marco.x + marco.w) * k, v.current.x));
      v.current.y = Math.min(h * 0.7 - marco.y * k, Math.max(h * 0.3 - (marco.y + marco.h) * k, v.current.y));
      pintar();
    };
    const sube = (e: PointerEvent) => { dedos.delete(e.pointerId); };
    const rueda = (e: WheelEvent) => { e.preventDefault(); const p = loc(e); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y); };
    let ancho = el.clientWidth;
    const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - ancho) > 1) { ancho = el.clientWidth; ir(encuadre(), 0); } });
    ro.observe(el);
    el.addEventListener("pointerdown", baja);
    addEventListener("pointermove", mueve); addEventListener("pointerup", sube); addEventListener("pointercancel", sube);
    el.addEventListener("wheel", rueda, { passive: false });
    return () => {
      ro.disconnect(); gsap.killTweensOf(v.current);
      el.removeEventListener("pointerdown", baja); el.removeEventListener("wheel", rueda);
      removeEventListener("pointermove", mueve); removeEventListener("pointerup", sube); removeEventListener("pointercancel", sube);
    };
  }, [encuadre, ir, marco, pintar, zoom]);

  const tocar = (id: string) => { if (!arrastro.current) alElegir(id); };
  return (
    <div className={`plano${giro ? (giro > 0 ? " subiendo" : " bajando") : ""}`}>
      <svg ref={svg} role="group" aria-label={`Plano del ${piso.nombre}`} className={sel ? "con-sel" : undefined}>
        <g ref={mundo}>
          <PlanoBase piso={piso} />
          {areas.map((a) => a.zona.length > 2 && (
            <polygon key={a.id} points={a.zona.join(" ")} onClick={() => tocar(a.id)} className={`zona ${a.tipo}${a.id === sel ? " sel" : ""}`}
              style={{ "--f": COLORES[a.color].fondo, "--b": COLORES[a.color].borde } as React.CSSProperties} />
          ))}
          {areas.map((a) => { const l = logoDe(piso.plano, a.id); return l && <path key={a.id} d={l} className={`marca${a.id === sel ? " sel" : ""}`} fillRule="evenodd" />; })}
          {geometria(piso.plano) && <Escalera piso={piso} pisos={pisos} alSubir={(p) => { if (!arrastro.current) alSubir(p); }} />}
          {areas.map((a) => (
            <g key={a.id} transform={`translate(${a.x} ${a.y})`}>
              <g className={`punto ${a.tipo}${a.id === sel ? " sel" : ""}${visitadas.has(a.id) ? " visto" : ""}${logoDe(piso.plano, a.id) ? " con-logo" : ""}`} role="button" tabIndex={0}
                aria-label={`${a.nombre}${visitadas.has(a.id) ? ", visitada" : ""}`} style={{ "--f": COLORES[a.color].fondo, "--b": COLORES[a.color].borde } as React.CSSProperties}
                onClick={() => tocar(a.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alElegir(a.id); } }}>
                <title>{a.nombre}</title>
                <circle className="toque" r="15" />
                <circle className="onda" r="8" />
                <circle className="disco" r="8" />
                {visitadas.has(a.id) && <path className="tic" d="M-3.6 .2-1 2.8 3.8-2.6" />}
                <text y="19">{lineas(a).map((l, i) => <tspan key={i} x="0" dy={i ? 10 : 0}>{l}</tspan>)}</text>
              </g>
            </g>
          ))}
        </g>
      </svg>
      <div className="mandos" role="group" aria-label="Controles del plano">
        <button className="btn-i" onClick={() => zoom(1.5, undefined, undefined, 0.3)} aria-label="Acercar"><Icono n="mas" /></button>
        <button className="btn-i" onClick={() => zoom(0.67, undefined, undefined, 0.3)} aria-label="Alejar"><Icono n="menos" /></button>
        <button className="btn-i" onClick={() => ir(encuadre())} aria-label="Ver todo el plano"><Icono n="encuadrar" /></button>
      </div>
    </div>
  );
}
