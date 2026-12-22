import { createRoot } from "react-dom/client";
import "@fontsource-variable/montserrat/wght.css";
import "../src/app/globals.css";
import video from "../public/demo/video-demo.mp4";
import subtitulos from "../public/demo/subtitulos-demo.vtt";
import { publico, semilla } from "../src/data/semilla";
import { Experiencia } from "../src/experience/Experiencia";

const c = publico(semilla);
c.areas = c.areas.map((a) => (a.video ? { ...a, video, subtitulos } : a));
createRoot(document.getElementById("raiz")!).render(<Experiencia contenido={c} />);
