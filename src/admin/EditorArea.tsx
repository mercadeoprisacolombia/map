"use client";
import { useState } from "react";
import { COLORES, type Area, type Color, type Contenido } from "@/lib/tipos";
import { api } from "./api";
import { Archivo } from "./Archivo";
import { Ubicacion } from "./Ubicacion";

const aId = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export function EditorArea({ inicial, nueva, datos, alSalir, alGuardar }: { inicial: Area; nueva: boolean; datos: Contenido; alSalir(): void; alGuardar(m: string): void }) {
  const [a, setA] = useState(inicial), [idManual, setIdManual] = useState(!nueva);
  const [error, setError] = useState(""), [ocupado, setOcupado] = useState(false), [borrar, setBorrar] = useState(false), [descartar, setDescartar] = useState(false);
  const poner = (c: Partial<Area>) => setA((p) => ({ ...p, ...c }));
  const piso = datos.pisos.find((p) => p.id === a.pisoId)!;
  const cambio = JSON.stringify(a) !== JSON.stringify(inicial);

  const hacer = async (f: () => Promise<unknown>, m: string) => {
    setOcupado(true); setError("");
    try { await f(); alGuardar(m); } catch (e) { setError((e as Error).message); setOcupado(false); }
  };
  return (
    <form className="editor" onSubmit={(e) => { e.preventDefault(); hacer(() => api(nueva ? "areas" : `areas/${a.id}`, nueva ? "POST" : "PUT", a), `${a.nombre}: cambios guardados.`); }}>
      <header>
        <h1>{nueva ? "Nueva área" : inicial.nombre}</h1>
        <div className="fila">
          {descartar ? <><span>¿Descartar los cambios?</span><button type="button" className="btn" onClick={alSalir}>Descartar</button><button type="button" className="btn" onClick={() => setDescartar(false)}>Seguir editando</button></>
            : <button type="button" className="btn" onClick={() => (cambio ? setDescartar(true) : alSalir())}>Volver a la lista</button>}
          <button className="btn btn-p" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar"}</button>
        </div>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="columnas">
        <div className="campos">
          <div className="campo"><label htmlFor="nombre">Nombre del área</label><input id="nombre" required maxLength={120} value={a.nombre} onChange={(e) => poner({ nombre: e.target.value, ...(idManual ? {} : { id: aId(e.target.value) }) })} /></div>
          <div className="campo"><label htmlFor="id">ID único</label><input id="id" required disabled={!nueva} value={a.id} onChange={(e) => { setIdManual(true); poner({ id: e.target.value }); }} /><p className="ayuda">Forma parte del enlace directo al área. No se puede cambiar después.</p></div>
          <div className="dos">
            <div className="campo"><label htmlFor="estado">Estado de publicación</label><select id="estado" value={a.estado} onChange={(e) => poner({ estado: e.target.value as Area["estado"] })}><option value="borrador">Borrador (no se muestra)</option><option value="publicado">Publicada</option></select></div>
            <div className="campo"><label htmlFor="piso">Piso</label><select id="piso" value={a.pisoId} onChange={(e) => poner({ pisoId: +e.target.value })}>{datos.pisos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></div>
          </div>
          <div className="campo"><label htmlFor="tipo">Tipo</label><select id="tipo" value={a.tipo} onChange={(e) => poner({ tipo: e.target.value as Area["tipo"] })}><option value="area">Área</option><option value="estudio">Estudio de grabación o video</option><option value="oficina">Oficina</option><option value="servicio">Baño o servicio</option></select></div>
          <fieldset className="campo"><legend>Color identificador</legend><div className="colores">{(Object.keys(COLORES) as Color[]).map((c) => (
            <label key={c} title={COLORES[c].nombre}><input type="radio" name="color" aria-label={COLORES[c].nombre} checked={a.color === c} onChange={() => poner({ color: c })} /><i style={{ background: COLORES[c].fondo, borderColor: COLORES[c].borde }} /></label>))}</div></fieldset>
          <div className="campo"><label htmlFor="descripcion">Descripción de funciones</label><textarea id="descripcion" rows={5} maxLength={3000} value={a.descripcion} onChange={(e) => poner({ descripcion: e.target.value })} /></div>
          <div className="dos">
            <div className="campo"><label htmlFor="representante">Representante</label><input id="representante" maxLength={120} value={a.representante ?? ""} onChange={(e) => poner({ representante: e.target.value || null })} /></div>
            <div className="campo"><label htmlFor="cargo">Cargo o responsabilidad</label><input id="cargo" maxLength={160} value={a.cargo ?? ""} onChange={(e) => poner({ cargo: e.target.value || null })} /></div>
          </div>
          <Archivo id="foto" etiqueta="Fotografía de las instalaciones" clase="imagen" valor={a.foto} alCambiar={(foto) => poner({ foto })} ayuda="JPG, PNG o WebP horizontal, hasta 15 MB." />
          <Archivo id="video" etiqueta="Video de presentación" clase="video" valor={a.video} alCambiar={(video) => poner({ video, demo: video === inicial.video && inicial.demo })} ayuda="MP4 (H.264) recomendado, hasta 400 MB. Para móvil conviene 720p." />
          <Archivo id="subtitulos" etiqueta="Subtítulos" clase="subtitulos" valor={a.subtitulos} alCambiar={(subtitulos) => poner({ subtitulos })} ayuda="Archivo .vtt en español." />
          <label className="check"><input type="checkbox" checked={a.demo} onChange={(e) => poner({ demo: e.target.checked })} />El video es de demostración (se avisa al visitante)</label>
          {!nueva && <div className="peligro">{borrar
            ? <><p>Se eliminará “{inicial.nombre}” y no se podrá recuperar.</p><div className="fila"><button type="button" className="btn btn-x" disabled={ocupado} onClick={() => hacer(() => api(`areas/${a.id}`, "DELETE"), `${inicial.nombre}: área eliminada.`)}>Eliminar definitivamente</button><button type="button" className="btn" onClick={() => setBorrar(false)}>Conservar</button></div></>
            : <button type="button" className="btn" onClick={() => setBorrar(true)}>Eliminar área</button>}</div>}
        </div>
        <Ubicacion area={a} piso={piso} otras={datos.areas.filter((x) => x.pisoId === a.pisoId && x.id !== a.id)} alCambiar={poner} />
      </div>
    </form>
  );
}
