export async function api<T>(ruta: string, metodo = "GET", datos?: unknown): Promise<T> {
  const archivo = datos instanceof Blob;
  const r = await fetch(`/api/admin/${ruta}`, {
    method: metodo, body: datos === undefined ? undefined : archivo ? datos : JSON.stringify(datos),
    headers: datos === undefined ? undefined : { "Content-Type": archivo ? "application/octet-stream" : "application/json" },
  }).catch(() => { throw new Error("No hay conexión con el servidor. Inténtalo de nuevo."); });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && ruta !== "entrar") dispatchEvent(new Event("sesion-terminada"));
  if (!r.ok) throw new Error(j.error ?? "No se pudo completar la operación.");
  return j;
}
