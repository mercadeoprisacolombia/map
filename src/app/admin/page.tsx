import type { Metadata } from "next";
import { Administrador } from "@/admin/Administrador";
import { sesion } from "@/lib/auth";
import "@/admin/admin.css";

export const metadata: Metadata = { title: "Administrador | Dimensión Espejo", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function Pagina() {
  return <Administrador dentro={!!(await sesion())} />;
}
