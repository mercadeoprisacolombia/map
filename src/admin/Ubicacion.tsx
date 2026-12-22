"use client";
import { useRef, useState } from "react";
import { PlanoBase } from "@/experience/PlanoBase";
import { COLORES, type Area, type Piso, type Punto } from "@/lib/tipos";

/** Coloca el punto y dibuja la zona del área directamente sobre el plano. */
export function Ubicacion({ area, piso, otras, alCambiar }: { area: Area; piso: Piso; otras: Area[]; alCambiar(c: Partial<Area>): void }) {
  const svg = useRef<SVGSVGElement>(null);
  const [trazo, setTrazo] = useState<Punto[] | null>(null);
  const [zoom, setZoom] = useState(1);
  const c = COLORES[area.color], u = piso.ancho / 1350 / zoom ** 0.5;

  const tocar = (e: React.MouseEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    const x = Math.round(Math.min(piso.ancho, Math.max(0, p.x))), y = Math.round(Math.min(piso.alto, Math.max(0, p.y)));
    if (trazo) setTrazo([...trazo, [x, y]]); else alCambiar({ x, y });
  };
  const terminar = () => {
    const n = trazo!.length;
    alCambiar({ zona: trazo!, x: Math.round(trazo!.reduce((s, p) => s + p[0], 0) / n), y: Math.round(trazo!.reduce((s, p) => s + p[1], 0) / n) });
    setTrazo(null);
  };
  if (!piso.plano) return <p className="hueco">Este piso todavía no tiene plano. Súbelo en la pestaña Pisos para ubicar el área.</p>;
  return (
    <div className="ubicacion">
      <p className="ayuda" aria-live="polite">{trazo ? `Toca cada esquina de la zona. Llevas ${trazo.length}; se necesitan al menos 3.` : "Toca el plano para mover el punto."}</p>
      <div className="lienzo">
        <svg ref={svg} viewBox={`0 0 ${piso.ancho} ${piso.alto}`} style={{ width: `${zoom * 100}%` }} onClick={tocar} data-testid="plano-admin">
          <PlanoBase piso={piso} />
          {otras.filter((a) => a.zona.length > 2).map((a) => <polygon key={a.id} points={a.zona.join(" ")} fill="none" stroke={COLORES[a.color].borde} strokeWidth={3 * u} strokeDasharray={`${8 * u}`} />)}
          {!trazo && area.zona.length > 2 && <polygon points={area.zona.join(" ")} fill={c.fondo} fillOpacity=".8" stroke={c.borde} strokeWidth={6 * u} />}
          {trazo && <><polygon points={trazo.join(" ")} fill={c.borde} fillOpacity=".4" stroke="#FFFF51" strokeWidth={5 * u} />{trazo.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9 * u} fill="#FFFF51" />)}</>}
          {!trazo && <circle cx={area.x} cy={area.y} r={20 * u} fill={c.borde} stroke="#fff" strokeWidth={6 * u} />}
        </svg>
      </div>
      <div className="fila">
        {trazo ? <>
          <button type="button" className="btn btn-p" disabled={trazo.length < 3} onClick={terminar}>Terminar zona</button>
          <button type="button" className="btn" disabled={!trazo.length} onClick={() => setTrazo(trazo.slice(0, -1))}>Deshacer</button>
          <button type="button" className="btn" onClick={() => setTrazo(null)}>Cancelar</button>
        </> : <button type="button" className="btn" onClick={() => setTrazo([])}>Dibujar zona</button>}
        <button type="button" className="btn" onClick={() => setZoom(zoom === 1 ? 2 : 1)}>{zoom === 1 ? "Ampliar" : "Reducir"}</button>
      </div>
    </div>
  );
}
