import { Experiencia } from "@/experience/Experiencia";
import { contenidoPublico } from "@/lib/db";

export const dynamic = "force-dynamic";
export default function Pagina() {
  return <Experiencia contenido={contenidoPublico()} />;
}
