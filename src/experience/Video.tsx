"use client";
import { useRef, useState } from "react";
import { Icono } from "./iconos";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Reproductor propio: nunca arranca solo y no descarga el video hasta que se pide. */
export function Video({ src, subtitulos, titulo, demo }: { src: string; subtitulos: string | null; titulo: string; demo: boolean }) {
  const v = useRef<HTMLVideoElement>(null), caja = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState<"quieto" | "cargando" | "error">("quieto");
  const [toca, setToca] = useState(false), [inicio, setInicio] = useState(false);
  const [t, setT] = useState(0), [d, setD] = useState(0), [mudo, setMudo] = useState(false), [subs, setSubs] = useState(true);

  const alternar = () => {
    const x = v.current!;
    if (!x.paused) return x.pause();
    setInicio(true);
    x.play().catch((e) => { if (e.name !== "AbortError") setSt("error"); });
  };
  const verSubs = (on: boolean) => { const p = v.current?.textTracks[0]; if (p) p.mode = on ? "showing" : "hidden"; };
  // Los subtítulos se elevan para que los controles no los tapen.
  const elevar = () => { for (const c of v.current?.textTracks[0]?.cues ?? []) if ((c as VTTCue).line === "auto") (c as VTTCue).line = -4; };
  const completa = () => {
    const x = v.current as HTMLVideoElement & { webkitEnterFullscreen?(): void };
    if (document.fullscreenElement) document.exitFullscreen();
    else if (caja.current?.requestFullscreen) caja.current.requestFullscreen().catch(() => x.webkitEnterFullscreen?.());
    else x.webkitEnterFullscreen?.();
  };
  if (st === "error") return <div className="hueco"><strong>El video no se pudo reproducir</strong><span>Revisa la conexión y vuelve a intentarlo.</span><button className="btn" onClick={() => { setSt("quieto"); setInicio(false); setToca(false); setT(0); }}>Reintentar</button></div>;
  return (
    <div className="video" ref={caja}>
      <video ref={v} src={src} playsInline preload="none" aria-label={titulo} onClick={alternar}
        onPlay={() => { setToca(true); verSubs(subs); }} onPause={() => setToca(false)} onEnded={() => { setInicio(false); setT(0); }}
        onWaiting={() => setSt("cargando")} onPlaying={() => setSt("quieto")} onError={() => setSt("error")}
        onLoadedMetadata={(e) => setD(e.currentTarget.duration)} onTimeUpdate={(e) => { setT(e.currentTarget.currentTime); elevar(); }}>
        {subtitulos && <track kind="subtitles" src={subtitulos} srcLang="es" label="Español" default />}
      </video>
      {!inicio && <button className="video-inicio" onClick={alternar} aria-label={`Reproducir: ${titulo}`}><i /><span>{demo ? "Ver video de demostración" : "Ver presentación"}</span></button>}
      {st === "cargando" && <div className="giro" role="status" aria-label="Cargando video" />}
      {inicio && (
        <div className="video-mandos">
          <button className={toca ? "pausa" : "play"} onClick={alternar} aria-label={toca ? "Pausar" : "Reproducir"}><i /></button>
          <input type="range" min={0} max={d || 1} step={0.1} value={t} aria-label="Avance del video" aria-valuetext={`${mmss(t)} de ${mmss(d)}`}
            style={{ "--a": `${(t / (d || 1)) * 100}%` } as React.CSSProperties} onChange={(e) => { v.current!.currentTime = +e.target.value; setT(+e.target.value); }} />
          <output>{mmss(t)}</output>
          <button onClick={() => { v.current!.muted = !mudo; setMudo(!mudo); }} aria-label="Silenciar" aria-pressed={mudo}><Icono n={mudo ? "mudo" : "sonido"} /></button>
          {subtitulos && <button className="cc" onClick={() => { verSubs(!subs); setSubs(!subs); }} aria-label="Subtítulos" aria-pressed={subs}>CC</button>}
          <button onClick={completa} aria-label="Pantalla completa"><Icono n="completa" /></button>
        </div>
      )}
    </div>
  );
}
