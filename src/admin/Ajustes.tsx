"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { api } from "./api";
import { Archivo } from "./Archivo";

export function Ajustes({ logo: inicial, sitio, hecho }: { logo: string | null; sitio: string | null; hecho(m: string): void }) {
  const [logo, setLogo] = useState(inicial), [url, setUrl] = useState(sitio ?? ""), [svg, setSvg] = useState(""), [error, setError] = useState("");
  useEffect(() => { if (!sitio) setUrl(location.origin); }, [sitio]);
  useEffect(() => {
    if (!/^https?:\/\/\S+$/.test(url)) { setSvg(""); return; }
    QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 4 }).then(setSvg, () => setSvg(""));
  }, [url]);
  const img = svg && `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  return (
    <section className="ajustes">
      <header><h1>Marca y código QR</h1></header>
      <div className="columnas">
        <div className="campos">
          <Archivo id="logo" etiqueta="Logotipo de Dimensión Espejo" clase="imagen" valor={logo} alCambiar={setLogo} ayuda="Se muestra sin alterar, sobre fondo grafito. Usa SVG o PNG transparente." />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-p" onClick={async () => { setError(""); try { await api("ajustes", "PUT", { logo }); hecho("Logotipo guardado."); } catch (e) { setError((e as Error).message); } }}>Guardar logotipo</button>
        </div>
        <div className="campos">
          <div className="campo"><label htmlFor="url">Dirección del código QR</label><input id="url" value={url} onChange={(e) => setUrl(e.target.value.trim())} />
            <p className={/\/\/(localhost|127\.)/.test(url) ? "error" : "ayuda"}>{/\/\/(localhost|127\.)/.test(url) ? "Esta dirección solo funciona en este equipo. Escribe la pública antes de imprimir." : "Añade #area-compras, por ejemplo, para llevar directo a un área."}</p></div>
          {img ? <><img className="qr" src={img} alt={`Código QR de ${url}`} /><a className="btn" href={img} download="qr-dimension-espejo.svg">Descargar QR en SVG</a></> : <p className="hueco">Escribe una dirección completa para generar el código.</p>}
        </div>
      </div>
    </section>
  );
}
