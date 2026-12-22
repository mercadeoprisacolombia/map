"use client";
import { useState } from "react";
import type { Contenido, Piso } from "@/lib/tipos";
import { geometria } from "@/experience/geometria";
import { api } from "./api";
import { Archivo } from "./Archivo";

const medir = (url: string) => new Promise<{ ancho: number; alto: number }>((ok, no) => {
  const i = new Image();
  i.onload = () => ok({ ancho: i.naturalWidth || 1350, alto: i.naturalHeight || 1920 });
  i.onerror = () => no(new Error("No se pudo leer el plano."));
  i.src = url;
});

function FilaPiso({ p, nuevo, areas, hecho }: { p: Piso; nuevo?: boolean; areas: number; hecho(m: string): void }) {
  const [v, setV] = useState(p), [error, setError] = useState(""), [borrar, setBorrar] = useState(false), [abierto, setAbierto] = useState(!!nuevo);
  const hacer = async (f: () => Promise<unknown>, m: string) => { setError(""); try { await f(); hecho(m); } catch (e) { setError((e as Error).message); } };
  const guardar = () => hacer(async () => {
    // Las coordenadas de las áreas usan las medidas del plano: se leen del propio archivo.
    const m = v.plano && !geometria(v.plano) ? await medir(v.plano) : v.plano ? { ancho: 1350, alto: 1920 } : {};
    await api(nuevo ? "pisos" : `pisos/${v.id}`, nuevo ? "POST" : "PUT", { ...v, ...m });
  }, `${v.nombre}: cambios guardados.`);
  return (
    <li className="piso">
      {!nuevo && <button type="button" className="piso-t" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}><b>{p.id}</b><span>{p.nombre}<small>{areas} áreas</small></span><em className={p.estado}>{p.estado === "publicado" ? "Publicado" : "Pendiente"}</em></button>}
      {abierto && (
        <div className="piso-c">
          <div className="dos">
            <div className="campo"><label htmlFor={`n${p.id}`}>Número</label><input id={`n${p.id}`} type="number" disabled={!nuevo} value={v.id} onChange={(e) => setV({ ...v, id: +e.target.value, nombre: `Piso ${e.target.value}` })} /></div>
            <div className="campo"><label htmlFor={`m${p.id}`}>Nombre</label><input id={`m${p.id}`} value={v.nombre} onChange={(e) => setV({ ...v, nombre: e.target.value })} /></div>
          </div>
          <div className="campo"><label htmlFor={`e${p.id}`}>Estado</label><select id={`e${p.id}`} value={v.estado} onChange={(e) => setV({ ...v, estado: e.target.value as Piso["estado"] })}><option value="pendiente">Pendiente</option><option value="publicado">Publicado</option></select></div>
          {geometria(v.plano) ? <div className="campo"><label>Plano</label><p>Plano vectorial incluido.</p><button type="button" className="btn" onClick={() => setV({ ...v, plano: null })}>Reemplazar plano</button></div>
            : <Archivo id={`p${p.id}`} etiqueta="Plano" clase="imagen" valor={v.plano} alCambiar={(plano) => setV({ ...v, plano })} ayuda="SVG o PNG con fondo transparente o #313131. Si cambian las medidas, revisa la ubicación de las áreas." />}
          {geometria(p.plano) && v.plano !== p.plano && <button type="button" className="btn" onClick={() => setV({ ...v, plano: p.plano })}>Restaurar el plano incluido</button>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="fila">
            <button type="button" className="btn btn-p" onClick={guardar}>{nuevo ? "Crear piso" : "Guardar piso"}</button>
            {!nuevo && (borrar ? <><button type="button" className="btn btn-x" onClick={() => hacer(() => api(`pisos/${p.id}`, "DELETE"), `${p.nombre}: piso eliminado.`)}>Eliminar definitivamente</button><button type="button" className="btn" onClick={() => setBorrar(false)}>Conservar</button></>
              : <button type="button" className="btn" onClick={() => setBorrar(true)}>Eliminar piso</button>)}
          </div>
        </div>
      )}
    </li>
  );
}

export function Pisos({ datos, hecho }: { datos: Contenido; hecho(m: string): void }) {
  const [nuevo, setNuevo] = useState(false);
  const sig = Math.max(0, ...datos.pisos.map((p) => p.id)) + 1;
  return (
    <section>
      <header><h1>Pisos y planos</h1><button className="btn btn-p" onClick={() => setNuevo(!nuevo)}>{nuevo ? "Cancelar" : "Agregar piso"}</button></header>
      <ul className="pisos">
        {nuevo && <FilaPiso nuevo p={{ id: sig, nombre: `Piso ${sig}`, estado: "pendiente", plano: null, ancho: 1350, alto: 1920 }} areas={0} hecho={(m) => { setNuevo(false); hecho(m); }} />}
        {datos.pisos.map((p) => <FilaPiso key={JSON.stringify(p)} p={p} areas={datos.areas.filter((a) => a.pisoId === p.id).length} hecho={hecho} />)}
      </ul>
    </section>
  );
}
