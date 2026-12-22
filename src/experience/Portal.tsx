"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { COLORES } from "@/lib/tipos";
import { Marca } from "./Marca";

export function Portal({ logo, alCruzar, alTerminar }: { logo: string | null; alCruzar(): void; alTerminar(): void }) {
  const raiz = useRef<HTMLDivElement>(null);
  const [saliendo, setSaliendo] = useState(false);
  const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (quieto()) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(".horizonte i", { scaleX: 0, duration: 0.9, stagger: 0.07, ease: "power2.inOut" })
        .from(".frase span", { yPercent: 105, duration: 1 }, 0.55)
        .from(".portal-marca, .portal-pie > *", { opacity: 0, y: 12, duration: 0.7, stagger: 0.1 }, 1.1);
    }, raiz);
    return () => ctx.revert();
  }, []);

  const entrar = () => {
    if (saliendo) return;
    setSaliendo(true);
    alCruzar();
    if (quieto()) return alTerminar();
    gsap.timeline({ onComplete: alTerminar })
      .to(".portal-marca, .portal-pie", { opacity: 0, duration: 0.3 })
      .to(".horizonte", { scaleY: 5, duration: 0.35, ease: "power2.in" }, 0)
      .to(".mitad-a", { yPercent: -101, duration: 1.2, ease: "power3.inOut" }, 0.25)
      .to(".mitad-b", { yPercent: 101, duration: 1.2, ease: "power3.inOut" }, 0.25)
      .to(".horizonte", { opacity: 0, duration: 0.6 }, 0.6);
  };

  return (
    <div className="portal" ref={raiz}>
      <div className="mitad mitad-a">
        <div className="portal-marca"><Marca logo={logo} grande /></div>
        <h1 className="frase"><span>Cruza el espejo.</span></h1>
      </div>
      <div className="horizonte" aria-hidden="true">
        {(["esmeralda", "magenta", "naranja", "rojo", "ocre", "azul", "violeta", "verde"] as const).map((c) => <i key={c} style={{ background: COLORES[c].borde }} />)}
      </div>
      <div className="mitad mitad-b">
        <div className="frase frase-r" aria-hidden="true"><span>Cruza el espejo.</span></div>
        <div className="portal-pie">
          <p>Descubre lo que hay detrás.</p>
          <button className="btn btn-p btn-xl" onClick={entrar} autoFocus>Entrar</button>
        </div>
      </div>
    </div>
  );
}
