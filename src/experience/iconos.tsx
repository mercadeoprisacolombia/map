const T: Record<string, string> = {
  buscar: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5",
  cerrar: "M5 5l14 14M19 5L5 19",
  volver: "M10 5l-7 7 7 7M3 12h18",
  sube: "M5 15l7-7 7 7",
  baja: "M5 9l7 7 7-7",
  mas: "M12 5v14M5 12h14",
  menos: "M5 12h14",
  girarI: "M4 12a8 8 0 1 0 3-6.2M7 2v4h4",
  girarD: "M20 12a8 8 0 1 1-3-6.2M17 2v4h-4",
  encuadrar: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  lista: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  visto: "M5 12.5l4.5 4.5L19 7.5",
  sonido: "M4 9v6h4l5 4V5L8 9H4ZM16.5 8.5a5 5 0 0 1 0 7",
  mudo: "M4 9v6h4l5 4V5L8 9H4ZM17 9.5l5 5M22 9.5l-5 5",
  completa: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
};
export const Icono = ({ n }: { n: keyof typeof T | string }) => (
  <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={T[n]} /></svg>
);
