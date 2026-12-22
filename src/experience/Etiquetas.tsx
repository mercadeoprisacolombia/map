"use client";
import { useEffect, useRef } from "react";
import { COLORES, type Area, type Piso } from "@/lib/tipos";
import type { Escena } from "./escena";
import { CARACOL, contiguos } from "./Escalera";
import { logoDe } from "./geometria";
import { Icono } from "./iconos";
import { lineas } from "./Plano";
import { ROTULOS } from "./PlanoBase";

interface Props { escena: Escena; piso: Piso; pisos: Piso[]; areas: Area[]; sel: string | null; visitadas: Set<string>; alElegir(id: string): void; alSubir(p: Piso): void }

/** Rótulos HTML sobre la maqueta 3D: siempre legibles, táctiles y accesibles con teclado. */
export function Etiquetas({ escena, piso, pisos, areas, sel, visitadas, alElegir, alSubir }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = raiz.current!, hijos = [...el.children] as HTMLElement[];
    const datos = hijos.map((h) => ({ h, x: +h.dataset.x!, y: +h.dataset.y!, alto: h.dataset.id ? escena.alturaDe(h.dataset.id) : +h.dataset.alto! }));
    escena.alPintar = (proyectar, cerca) => {
      el.classList.toggle("cerca", cerca);
      for (const d of datos) { const p = proyectar(d.x, d.y, d.alto); d.h.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; }
    };
    escena.redibujar();
    return () => { escena.alPintar = null; };
  }, [escena, areas.length]);

  return (
    <div className={`etiquetas${sel ? " con-sel" : ""}`} ref={raiz}>
      {(ROTULOS[piso.plano ?? ""] ?? []).map(([x, y, l]) => <span key={`${x}-${y}`} className="eti-rotulo" data-x={x} data-y={y} data-alto={0.5}><b>{l.map((t) => <i key={t}>{t}</i>)}</b></span>)}
      {areas.map((a) => (
        <button key={a.id} data-id={a.id} data-x={a.x} data-y={a.y} onClick={() => alElegir(a.id)} aria-label={`${a.nombre}${visitadas.has(a.id) ? ", visitada" : ""}`}
          className={`eti ${a.tipo}${a.id === sel ? " sel" : ""}${visitadas.has(a.id) ? " visto" : ""}${logoDe(piso.plano, a.id) ? " con-logo" : ""}`} style={{ "--b": COLORES[a.color].borde } as React.CSSProperties}>
          <b><em>{visitadas.has(a.id) && <Icono n="visto" />}</em>{(a.tipo === "area" || a.tipo === "oficina") && lineas(a).map((t, i) => <i key={i}>{t}</i>)}</b>
        </button>
      ))}
      <div className="eti-escalera" data-x={CARACOL.x} data-y={CARACOL.y} data-alto={0.55}>
        <b>{contiguos(piso, pisos).map(({ p, sube }) => (
          <button key={p.id} onClick={() => alSubir(p)} aria-label={`${sube ? "Subir" : "Bajar"} por la escalera al ${p.nombre}`}><Icono n={sube ? "sube" : "baja"} />{p.id}</button>
        ))}</b>
      </div>
    </div>
  );
}
