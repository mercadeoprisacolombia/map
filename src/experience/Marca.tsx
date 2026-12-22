/**
 * Logotipo. Si se ha subido el oficial desde el administrador se muestra tal cual, sin alterarlo.
 * Mientras tanto aparece el nombre compuesto en la tipografía de la interfaz: no es un logotipo.
 */
export function Marca({ logo, grande }: { logo: string | null; grande?: boolean }) {
  return logo
    ? <img className={grande ? "logo logo-g" : "logo"} src={logo} alt="Dimensión Espejo" />
    : <span className={grande ? "nombre nombre-g" : "nombre"}>Dimensión Espejo</span>;
}
