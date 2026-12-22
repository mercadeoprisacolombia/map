"use client";
import { useEffect, useRef, useState } from "react";
import { COLORES, TIPOS, type Contenido } from "@/lib/tipos";
import { Icono } from "./iconos";

const TITULOS = { area: "Áreas", estudio: "Estudios de grabación y video", oficina: "Oficinas", servicio: "Baños" };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f.]/g, "").toLowerCase();

interface Props { contenido: Contenido; visitadas: Set<string>; actual: string | null; alElegir(id: string): void; alCerrar(): void; alBorrar(): void }

export function Directorio({ contenido: { pisos, areas }, visitadas, actual, alElegir, alCerrar, alBorrar }: Props) {
  const [q, setQ] = useState(""), [piso, setPiso] = useState<number | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current!; d.showModal(); return () => d.close(); }, []);

  const n = norm(q.trim());
  const lista = areas.filter((a) => (piso === null || a.pisoId === piso) && (!n || norm(`${a.nombre} ${a.representante ?? ""} ${a.cargo ?? ""}`).includes(n)));
  const visitables = areas.filter((a) => a.tipo !== "servicio");
  const vistas = visitables.filter((a) => visitadas.has(a.id)).length;
  const sinPlano = piso !== null && pisos.find((p) => p.id === piso)?.estado !== "publicado";

  return (
    <dialog ref={dlg} className="directorio" aria-labelledby="dir-t" onCancel={(e) => { e.preventDefault(); alCerrar(); }} onClick={(e) => { if (e.target === dlg.current) alCerrar(); }}>
      <div className="dir">
        <header>
          <h2 id="dir-t">Directorio de áreas</h2>
          <button className="btn-i" onClick={alCerrar} aria-label="Cerrar el directorio"><Icono n="cerrar" /></button>
          <label className="busca"><Icono n="buscar" /><input id="buscar-area" type="search" placeholder="Busca un área o una persona" aria-label="Buscar" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <div className="filtros" role="group" aria-label="Filtrar por piso">
            <button aria-pressed={piso === null} onClick={() => setPiso(null)}>Todos</button>
            {pisos.map((p) => <button key={p.id} aria-pressed={piso === p.id} aria-label={p.nombre} onClick={() => setPiso(p.id)}>{p.id}</button>)}
          </div>
        </header>
        <div className="dir-lista">
          {TIPOS.map((t) => {
            const l = lista.filter((a) => a.tipo === t).sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }));
            return l.length > 0 && (
              <section key={t}>
                <h3>{TITULOS[t]}</h3>
                <ul>{l.map((a) => (
                  <li key={a.id}><button onClick={() => alElegir(a.id)} aria-current={a.id === actual || undefined}>
                    <i style={{ background: COLORES[a.color].fondo, borderColor: COLORES[a.color].borde }} />
                    <span>{a.nombre}<small>Piso {a.pisoId}</small></span>
                    {a.tipo !== "servicio" && visitadas.has(a.id) && <em><Icono n="visto" />Visitada</em>}
                  </button></li>
                ))}</ul>
              </section>
            );
          })}
          {!lista.length && <div className="hueco"><strong>{sinPlano && !n ? "Este piso aún no tiene áreas publicadas" : "Sin resultados"}</strong><span>{sinPlano && !n ? "Su plano está en preparación." : "Prueba con otro nombre u otro piso."}</span>
            <button className="btn" onClick={() => { setQ(""); setPiso(null); }}>Ver todas las áreas</button></div>}
        </div>
        <footer>
          <progress max={visitables.length || 1} value={vistas} aria-label="Áreas visitadas" />
          <p>{vistas} de {visitables.length} visitadas{vistas > 0 && <button className="enlace" onClick={alBorrar}>Borrar mi recorrido</button>}</p>
        </footer>
      </div>
    </dialog>
  );
}
