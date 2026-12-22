import type { Metadata } from "next";
import { Administrador } from "@/admin/Administrador";
import { sesion } from "@/lib/auth";
import "@/admin/admin.css";

export const metadata: Metadata = { title: "Administrador | Universo PRISA", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function Pagina() {
  return <Administrador dentro={!!(await sesion())} />;
}
