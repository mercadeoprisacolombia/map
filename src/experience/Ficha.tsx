"use client";
import { useEffect, useRef, useState } from "react";
import { COLORES, type Area, type Piso } from "@/lib/tipos";
import { caja, logoDe } from "./geometria";
import { Icono } from "./iconos";
import { PlanoBase } from "./PlanoBase";
import { Video } from "./Video";

export function Ficha({ area: a, piso, alVolver }: { area: Area; piso: Piso; alVolver(): void }) {
  const titulo = useRef<HTMLHeadingElement>(null), raiz = useRef<HTMLElement>(null);
  const [foto, setFoto] = useState<"cargando" | "lista" | "error">("cargando");
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); raiz.current?.scrollTo(0, 0); }, [a.id]);
  const c = COLORES[a.color];
  const z = a.zona.length > 2 ? caja(a.zona) : { x: a.x - 100, y: a.y - 60, w: 200, h: 120 };
  const alto = Math.max(z.h * 1.5, (z.w * 1.5 * 9) / 16), ancho = (alto * 16) / 9;
  const hayFoto = a.foto && foto !== "error";
  // Un baño no tiene representante ni video; un estudio, solo si se le asignan.
  const equipo = a.tipo === "area" || a.tipo === "oficina", servicio = a.tipo === "servicio";

  return (
    <aside className="ficha" ref={raiz} aria-label={`Ficha de ${a.nombre}`} style={{ "--f": c.fondo, "--b": c.borde } as React.CSSProperties}>
      <div className="ficha-barra"><button className="btn" onClick={alVolver}><Icono n="volver" />Volver al plano</button></div>
      <figure className="ficha-foto">
        {hayFoto
          ? <><img src={a.foto!} alt={`Instalaciones de ${a.nombre}`} onLoad={() => setFoto("lista")} onError={() => setFoto("error")} ref={(i) => { if (i?.complete && i.naturalWidth) setFoto("lista"); }} />{foto === "cargando" && <div className="giro" />}</>
          : <>
            <svg viewBox={`${z.x + z.w / 2 - ancho / 2} ${z.y + z.h / 2 - alto / 2} ${ancho} ${alto}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <PlanoBase piso={piso} rotulos={false} />
              {a.zona.length > 2 && <polygon points={a.zona.join(" ")} fill={c.fondo} fillOpacity={a.tipo === "oficina" ? 0 : 1} stroke={c.borde} strokeWidth="5" />}
              {logoDe(piso.plano, a.id) && <path d={logoDe(piso.plano, a.id)} fill="#fff" fillRule="evenodd" />}
            </svg>
            {!servicio && <figcaption>{a.foto ? "La fotografía no se pudo cargar" : "Fotografía pendiente"}</figcaption>}
          </>}
      </figure>
      <div className="ficha-cuerpo">
        <header>
          <h2 ref={titulo} tabIndex={-1}>{a.nombre.split(" · Costado")[0]}</h2>
          <p className="tenue">{piso.nombre}{a.nombre.includes(" · Costado") && `, ${a.nombre.split(" · ")[1].toLowerCase()}`}</p>
        </header>
        {(!servicio || a.descripcion) && <section>
          <h3>{equipo ? "Qué hace" : "Qué es"}</h3>
          {a.descripcion ? a.descripcion.split(/\n+/).map((p, i) => <p key={i}>{p}</p>) : <p className="tenue">La descripción de funciones está en preparación.</p>}
        </section>}
        {(equipo || a.representante) && <section>
          <h3>{equipo ? "Quién la representa" : "A cargo"}</h3>
          <p className="persona">{a.representante ?? <span className="tenue">Representante por confirmar</span>}</p>
          <p className={a.cargo ? undefined : "tenue"}>{a.cargo ?? "Cargo por confirmar"}</p>
        </section>}
        {(equipo || a.video) && <section>
          <h3>Presentación</h3>
          {a.video
            ? <><Video key={a.id} src={a.video} subtitulos={a.subtitulos} titulo={`Presentación de ${a.nombre}`} demo={a.demo} />{a.demo && <p className="nota">Video de ejemplo. No es material real del área.</p>}</>
            : <div className="hueco"><strong>Todavía no hay video</strong><span>Estará aquí cuando se publique la presentación.</span></div>}
        </section>}
      </div>
    </aside>
  );
}
