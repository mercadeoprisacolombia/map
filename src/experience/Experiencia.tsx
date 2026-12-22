"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Contenido } from "@/lib/tipos";
import { Directorio } from "./Directorio";
import { Edificio } from "./Edificio";
import { masCercano } from "./Escalera";
import { Ficha } from "./Ficha";
import { Icono } from "./iconos";
import { Marca } from "./Marca";
import { Plano } from "./Plano";
import { Portal } from "./Portal";
import { escribirRuta, leerRuta, type Ruta } from "./ruta";

const CLAVE = "espejo:visitadas";
const guardar = (s: Set<string>) => { try { localStorage.setItem(CLAVE, JSON.stringify([...s])); } catch { /* sin almacenamiento */ } };

export function Experiencia({ contenido }: { contenido: Contenido }) {
  const { pisos, areas, ajustes } = contenido;
  const [ruta, setRuta] = useState<Ruta>({ vista: "portal", piso: null, area: null });
  const [listo, setListo] = useState(false);
  const [cruzando, setCruzando] = useState(false);
  const [enPlano, setEnPlano] = useState(false);
  const [dir, setDir] = useState(false);
  const [giro, setGiro] = useState(0); // sentido de la escalera: 1 sube, -1 baja
  const [sobre, setSobre] = useState<number | null>(null);
  const [visitadas, setVisitadas] = useState<Set<string>>(new Set());

  useEffect(() => {
    const leer = () => setRuta(leerRuta(location.hash, contenido));
    leer();
    try { const v = JSON.parse(localStorage.getItem(CLAVE) ?? "[]"); if (Array.isArray(v)) setVisitadas(new Set(v)); } catch { /* sin almacenamiento */ }
    setListo(true);
    addEventListener("hashchange", leer);
    return () => removeEventListener("hashchange", leer);
  }, [contenido]);

  const ir = useCallback((r: Partial<Ruta>, giroNuevo = 0) => {
    const n: Ruta = { vista: "edificio", piso: null, area: null, ...r };
    setRuta(n);
    setDir(false);
    setGiro(giroNuevo);
    const h = escribirRuta(n);
    if (location.hash !== h) location.hash = h;
  }, []);

  useEffect(() => {
    if (ruta.vista !== "plano") setEnPlano(false);
    if (ruta.vista !== "portal") setCruzando(false);
    if (ruta.area) setVisitadas((v) => { if (v.has(ruta.area!)) return v; const n = new Set(v).add(ruta.area!); guardar(n); return n; });
  }, [ruta]);

  const piso = pisos.find((p) => p.id === ruta.piso) ?? null;
  const area = areas.find((a) => a.id === ruta.area) ?? null;
  const delPiso = useMemo(() => areas.filter((a) => a.pisoId === ruta.piso), [areas, ruta.piso]);
  const visitables = areas.filter((a) => a.tipo !== "servicio");
  const propias = visitables.filter((a) => visitadas.has(a.id)).length;
  const cuantas = (t: string, uno: string, varios: string) => { const n = delPiso.filter((a) => a.tipo === t).length; return n ? [`${n} ${n === 1 ? uno : varios}`] : []; };
  const resumen = [...cuantas("area", "área", "áreas"), ...cuantas("estudio", "estudio", "estudios"), ...cuantas("oficina", "oficina", "oficinas")].join(", ").replace(/, ([^,]*)$/, " y $1");
  const plano = ruta.vista === "plano" && piso;
  const disponible = piso && masCercano(piso, pisos);

  // Tocar un piso lo selecciona; tocarlo de nuevo entra en su plano.
  const tocar = (p: number) => ir(ruta.piso === p && ruta.vista === "edificio" ? { vista: "plano", piso: p } : { piso: p });

  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || dir || document.fullscreenElement) return;
      if (ruta.area) ir({ vista: "plano", piso: ruta.piso });
      else if (ruta.vista === "plano") ir({ piso: ruta.piso });
    };
    addEventListener("keydown", t);
    return () => removeEventListener("keydown", t);
  }, [ruta, dir, ir]);

  return (
    <main className={`exp v-${ruta.vista}${area ? " con-ficha" : ""}`}>
      <Edificio contenido={contenido} ruta={ruta} cruzando={cruzando} alTocar={tocar} alSenalar={setSobre} alLlegar={() => setEnPlano(true)} />

      {plano && enPlano && (piso.estado === "publicado" && piso.plano
        ? <Plano key={piso.id} piso={piso} areas={delPiso} sel={ruta.area} visitadas={visitadas} pisos={pisos} giro={giro}
          alElegir={(id) => ir({ vista: "plano", piso: piso.id, area: id })} alSubir={(p) => ir({ vista: "plano", piso: p.id }, Math.sign(p.id - piso.id))} />
        : <div className="sin-plano">
          <strong className="cifra" aria-hidden="true">{piso.id}</strong>
          <h2>El plano del {piso.nombre} aún no está disponible</h2>
          <p>Se podrá explorar cuando se publique.</p>
          <div className="fila">
            {disponible && <button className="btn btn-p" onClick={() => ir({ vista: "plano", piso: disponible.id })}>Ir al {disponible.nombre}</button>}
            <button className="btn" onClick={() => ir({ piso: piso.id })}>Volver al edificio</button>
          </div>
        </div>)}

      {listo && ruta.vista !== "portal" && (
        <>
          <header className="cabecera">
            <button className="cab-marca" onClick={() => ir({})} aria-label="Universo PRISA, volver al edificio"><Marca logo={ajustes.logo} /></button>
            <nav aria-label="Dónde estás">
              <button onClick={() => ir({})} aria-current={!piso ? "page" : undefined}>Edificio</button>
              {piso && <button onClick={() => ir({ vista: ruta.area ? "plano" : ruta.vista, piso: piso.id })} aria-current={!area ? "page" : undefined}>{piso.nombre}</button>}
              {area && <span aria-current="page">{area.nombre.split(" · ")[0]}</span>}
            </nav>
            <button className="btn cab-dir" onClick={() => setDir(true)}><Icono n="lista" /><span>Directorio</span><small aria-label={`${propias} de ${visitables.length} visitadas`}>{propias}/{visitables.length}</small></button>
          </header>

          <nav className="ascensor" aria-label="Elegir piso">
            {pisos.map((p) => (
              <button key={p.id} className={p.estado} aria-current={p.id === ruta.piso ? "true" : undefined} data-sobre={p.id === sobre || undefined}
                aria-label={`${p.nombre}${p.estado === "publicado" ? "" : ", plano no disponible"}`}
                onClick={() => ir({ vista: ruta.vista === "plano" ? "plano" : "edificio", piso: p.id })}>{p.id}</button>
            ))}
          </nav>

          {ruta.vista === "edificio" && (
            <section className="pie" aria-live="polite">
              {piso ? <>
                <h1>{piso.nombre}</h1>
                <p>{piso.estado === "publicado" ? `${resumen} para descubrir.` : "El plano de este piso está en preparación."}</p>
                {piso.estado === "publicado" && <button className="btn btn-p" onClick={() => ir({ vista: "plano", piso: piso.id })}>Explorar el plano</button>}
              </> : <>
                <h1>Elige un piso</h1>
                <p>Gira el edificio y toca uno de los pisos marcados con una línea blanca.</p>
              </>}
              <small>Recreación inspirada en la fachada real. No está a escala.</small>
            </section>
          )}
        </>
      )}

      {area && piso && enPlano && <Ficha key={area.id} area={area} piso={piso} alVolver={() => ir({ vista: "plano", piso: piso.id })} />}
      {dir && <Directorio contenido={contenido} visitadas={visitadas} actual={ruta.area} alCerrar={() => setDir(false)}
        alElegir={(id) => ir({ vista: "plano", piso: areas.find((a) => a.id === id)!.pisoId, area: id })} alBorrar={() => { const s = new Set<string>(); guardar(s); setVisitadas(s); }} />}
      {listo && ruta.vista === "portal" && <Portal logo={ajustes.logo} alCruzar={() => setCruzando(true)} alTerminar={() => ir({})} />}
    </main>
  );
}
