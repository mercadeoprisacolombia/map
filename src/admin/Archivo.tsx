"use client";
import { useState } from "react";
import { api } from "./api";

const ACEPTA = { imagen: ".jpg,.jpeg,.png,.webp,.svg", video: ".mp4,.webm", subtitulos: ".vtt" };

/** Campo de medio: sube un archivo o acepta un enlace https directo. */
export function Archivo({ id, etiqueta, clase, valor, alCambiar, ayuda }: {
  id: string; etiqueta: string; clase: keyof typeof ACEPTA; valor: string | null; alCambiar(v: string | null): void; ayuda?: string;
}) {
  const [subiendo, setSubiendo] = useState(false), [error, setError] = useState("");
  const subir = async (f?: File) => {
    if (!f) return;
    setSubiendo(true); setError("");
    try { alCambiar((await api<{ url: string }>(`subir?clase=${clase}`, "POST", f)).url); }
    catch (e) { setError((e as Error).message); }
    setSubiendo(false);
  };
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {valor && clase === "imagen" && <img className="previa" src={valor} alt="" />}
      {valor && clase === "video" && <video className="previa" src={valor} controls preload="metadata" />}
      <input id={id} type="text" placeholder="https:// o sube un archivo" value={valor ?? ""} onChange={(e) => alCambiar(e.target.value || null)} />
      <div className="fila">
        <label className="btn">{subiendo ? "Subiendo…" : "Subir archivo"}<input type="file" className="oculto" accept={ACEPTA[clase]} disabled={subiendo} onChange={(e) => { subir(e.target.files?.[0]); e.target.value = ""; }} /></label>
        {valor && <button type="button" className="btn" onClick={() => alCambiar(null)}>Quitar</button>}
      </div>
      {error ? <p className="error" role="alert">{error}</p> : ayuda && <p className="ayuda">{ayuda}</p>}
    </div>
  );
}
