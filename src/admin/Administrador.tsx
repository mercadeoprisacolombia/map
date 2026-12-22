"use client";
import { useCallback, useEffect, useState } from "react";
import { COLORES, type Area, type Contenido } from "@/lib/tipos";
import { Ajustes } from "./Ajustes";
import { api } from "./api";
import { EditorArea } from "./EditorArea";
import { Pisos } from "./Pisos";

type Datos = Contenido & { sitio: string | null };
const falta = (a: Area) => (a.tipo === "servicio" ? [] : a.tipo === "estudio" ? [!a.descripcion && "descripción", !a.foto && "foto"] : [!a.descripcion && "descripción", !a.foto && "foto", !a.representante && "representante", !a.cargo && "cargo", (!a.video || a.demo) && "video"]).filter(Boolean) as string[];

function Acceso({ alEntrar }: { alEntrar(): void }) {
  const [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  return (
    <main className="acceso">
      <form onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setOcupado(true); setError("");
        try { await api("entrar", "POST", { usuario: f.get("usuario"), clave: f.get("clave") }); alEntrar(); }
        catch (x) { setError((x as Error).message); setOcupado(false); }
      }}>
        <h1>Administrador</h1>
        <div className="campo"><label htmlFor="usuario">Usuario</label><input id="usuario" name="usuario" autoComplete="username" autoCapitalize="none" required /></div>
        <div className="campo"><label htmlFor="clave">Contraseña</label><input id="clave" name="clave" type="password" autoComplete="current-password" required /></div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-p" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</button>
      </form>
    </main>
  );
}

export function Administrador({ dentro: d0 }: { dentro: boolean }) {
  const [dentro, setDentro] = useState(d0), [datos, setDatos] = useState<Datos | null>(null), [error, setError] = useState("");
  const [vista, setVista] = useState<"areas" | "pisos" | "ajustes">("areas"), [edita, setEdita] = useState<{ a: Area; nueva: boolean } | null>(null);
  const [aviso, setAviso] = useState(""), [q, setQ] = useState(""), [piso, setPiso] = useState("");

  const cargar = useCallback(() => api<Datos>("datos").then((d) => { setDatos(d); setError(""); }, (e) => setError(e.message)), []);
  useEffect(() => { if (dentro) cargar(); }, [dentro, cargar]);
  useEffect(() => { const f = () => setDentro(false); addEventListener("sesion-terminada", f); return () => removeEventListener("sesion-terminada", f); }, []);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(""), 4000); return () => clearTimeout(t); }, [aviso]);

  if (!dentro) return <Acceso alEntrar={() => setDentro(true)} />;
  if (!datos) return <main className="acceso">{error ? <div className="hueco"><p>{error}</p><button className="btn" onClick={cargar}>Reintentar</button></div> : <p>Cargando contenidos…</p>}</main>;

  const hecho = (m: string) => { setAviso(m); cargar(); };
  const nueva = () => {
    const p = datos.pisos.find((x) => String(x.id) === piso) ?? datos.pisos.find((x) => x.plano) ?? datos.pisos[0];
    setEdita({ nueva: true, a: { id: "", nombre: "", pisoId: p.id, tipo: "area", x: Math.round(p.ancho / 2), y: Math.round(p.alto / 2), zona: [], color: "azul", descripcion: "", foto: null, representante: null, cargo: null, video: null, subtitulos: null, estado: "borrador", demo: false } });
  };
  const lista = datos.areas.filter((a) => (!piso || String(a.pisoId) === piso) && `${a.nombre} ${a.representante ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="admin">
      <nav>
        <strong>Universo PRISA</strong>
        {([["areas", "Áreas"], ["pisos", "Pisos"], ["ajustes", "Marca y QR"]] as const).map(([k, t]) => <button key={k} aria-current={vista === k ? "page" : undefined} disabled={!!edita} onClick={() => setVista(k)}>{t}</button>)}
        <a href="/" target="_blank" rel="noreferrer">Ver el recorrido</a>
        <button onClick={async () => { await api("salir", "POST").catch(() => {}); setDatos(null); setDentro(false); }}>Salir</button>
      </nav>
      <main>
        {edita ? <EditorArea key={edita.a.id} inicial={edita.a} nueva={edita.nueva} datos={datos} alSalir={() => setEdita(null)} alGuardar={(m) => { setEdita(null); hecho(m); }} />
          : vista === "pisos" ? <Pisos datos={datos} hecho={hecho} />
          : vista === "ajustes" ? <Ajustes logo={datos.ajustes.logo} sitio={datos.sitio} hecho={hecho} />
          : <section>
            <header><h1>Áreas</h1><button className="btn btn-p" disabled={!datos.pisos.length} onClick={nueva}>Crear área</button></header>
            <div className="fila filtro"><input id="q" type="search" aria-label="Buscar" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} /><select id="fp" aria-label="Filtrar por piso" value={piso} onChange={(e) => setPiso(e.target.value)}><option value="">Todos los pisos</option>{datos.pisos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></div>
            <ul className="tabla">{lista.map((a) => (
              <li key={a.id}><button onClick={() => setEdita({ a, nueva: false })}>
                <i style={{ background: COLORES[a.color].fondo, borderColor: COLORES[a.color].borde }} />
                <span>{a.nombre}<small>Piso {a.pisoId}{falta(a).length ? `. Falta ${falta(a).join(", ")}` : ". Completa"}</small></span>
                <em className={a.estado}>{a.estado === "publicado" ? "Publicada" : "Borrador"}</em>
              </button></li>))}</ul>
            {!lista.length && <p className="hueco">No hay áreas con ese filtro.</p>}
          </section>}
      </main>
      <div className="aviso" role="status">{aviso && <p>{aviso}</p>}</div>
    </div>
  );
}
