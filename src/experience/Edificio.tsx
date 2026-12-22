"use client";
import { useEffect, useRef, useState } from "react";
import type { Contenido } from "@/lib/tipos";
import type { Escena } from "./escena";
import { Icono } from "./iconos";
import type { Ruta } from "./ruta";

interface Props {
  contenido: Contenido; ruta: Ruta; cruzando: boolean;
  alTocar(piso: number): void; alSenalar(piso: number | null): void; alLlegar(): void;
}

export function Edificio({ contenido, ruta, cruzando, alTocar, alSenalar, alLlegar }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [escena, setEscena] = useState<Escena | null>(null);
  const cb = useRef({ alTocar, alSenalar, alLlegar });
  cb.current = { alTocar, alSenalar, alLlegar };
  const [estado, setEstado] = useState<"cargando" | "listo" | "sin3d">("cargando");
  const previa = useRef<{ escena: Escena | null; vista: Ruta["vista"]; piso: number | null; cruzo: boolean }>({ escena: null, vista: "portal", piso: null, cruzo: false });

  useEffect(() => {
    let vivo = true, propia: Escena | null = null;
    import("./escena").then(({ Escena }) => {
      if (!vivo || !lienzo.current) return;
      propia = new Escena(lienzo.current, contenido.pisos, contenido.areas, {
        alTocar: (p) => cb.current.alTocar(p), alSenalar: (p) => cb.current.alSenalar(p),
      });
      setEscena(propia);
      setEstado("listo");
    }).catch((e) => { console.error(e); if (vivo) setEstado("sin3d"); });
    return () => { vivo = false; propia?.destruir(); };
  }, [contenido]);

  useEffect(() => {
    if (estado === "cargando") return;
    const e = escena, antes = previa.current;
    let vigente = true;
    previa.current = { escena, vista: ruta.vista, piso: ruta.piso, cruzo: ruta.vista === "portal" && cruzando };
    if (ruta.vista === "portal") {
      e?.activar(true);
      if (cruzando) e?.entrar(); else e?.portal();
    } else if (ruta.vista === "edificio") {
      if (antes.escena === e && antes.vista === "edificio" && antes.piso === ruta.piso) return;
      e?.activar(true);
      if (antes.vista === "portal" && ruta.piso === null) { if (!antes.cruzo || antes.escena !== e) e?.entrar(); }
      else e?.seleccionar(ruta.piso);
    } else {
      // Al llegar desde el edificio se desciende al plano; con un enlace directo se abre sin espera.
      const llegar = () => { if (vigente) { cb.current.alLlegar(); setTimeout(() => vigente && e?.activar(false), 500); } };
      if (e && antes.vista === "edificio") e.aPlano(ruta.piso!).then(llegar); else llegar();
    }
    return () => { vigente = false; };
  }, [estado, escena, ruta.vista, ruta.piso, cruzando]);

  return (
    <div className="edificio" inert={ruta.vista !== "edificio"}>
      <canvas ref={lienzo} aria-label="Edificio en 3D. Usa el selector de pisos para elegir uno." role="img" />
      {estado === "cargando" && ruta.vista !== "portal" && <div className="cargando" role="status"><i /><span>Levantando el edificio</span></div>}
      {estado === "sin3d" && <div className="aviso-3d"><p>Este dispositivo no puede mostrar el edificio en 3D. Elige un piso en el selector para ver su plano.</p></div>}
      {ruta.vista === "edificio" && estado === "listo" && (
        <div className="mandos" role="group" aria-label="Controles de la vista 3D">
          <button className="btn-i" onClick={() => escena?.zoom(0.78)} aria-label="Acercar"><Icono n="mas" /></button>
          <button className="btn-i" onClick={() => escena?.zoom(1.28)} aria-label="Alejar"><Icono n="menos" /></button>
          <button className="btn-i" onClick={() => escena?.girar(-0.8)} aria-label="Girar a la izquierda"><Icono n="girarI" /></button>
          <button className="btn-i" onClick={() => escena?.girar(0.8)} aria-label="Girar a la derecha"><Icono n="girarD" /></button>
        </div>
      )}
    </div>
  );
}
