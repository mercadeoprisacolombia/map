export type Punto = [number, number];

/** Colores tomados de los planos originales: relleno y borde de cada zona. */
export const COLORES = {
  esmeralda: { nombre: "Esmeralda", fondo: "#004027", borde: "#009C58" },
  magenta: { nombre: "Magenta", fondo: "#440042", borde: "#9F009E" },
  violeta: { nombre: "Violeta", fondo: "#260042", borde: "#58009F" },
  verde: { nombre: "Verde", fondo: "#004000", borde: "#009C00" },
  rojo: { nombre: "Rojo", fondo: "#460000", borde: "#A80000" },
  ocre: { nombre: "Ocre", fondo: "#413600", borde: "#9E8000" },
  azul: { nombre: "Azul", fondo: "#002941", borde: "#006A9D" },
  naranja: { nombre: "Naranja", fondo: "#441E00", borde: "#A54600" },
  lima: { nombre: "Lima", fondo: "#313F00", borde: "#7C9A00" },
  granate: { nombre: "Granate", fondo: "#46001D", borde: "#A8004B" },
  cian: { nombre: "Cian (estudios)", fondo: "#007D86", borde: "#00DFF2" },
  rosa: { nombre: "Rosa (baños)", fondo: "#565656", borde: "#FF91FF" },
  crema: { nombre: "Crema (oficinas)", fondo: "#4A4A4A", borde: "#FFFDA3" },
} as const;
export type Color = keyof typeof COLORES;

/** "servicio" = baños y similares: aparecen en el plano y el directorio, pero no cuentan como visita. */
export const TIPOS = ["area", "estudio", "oficina", "servicio"] as const;
export type Tipo = (typeof TIPOS)[number];

export interface Piso {
  id: number;
  nombre: string;
  estado: "publicado" | "pendiente";
  /** "piso-7" o "piso-8" = geometría vectorial incluida; una URL = plano subido; null = sin plano. */
  plano: string | null;
  ancho: number;
  alto: number;
}

export interface Area {
  id: string;
  nombre: string;
  pisoId: number;
  tipo: Tipo;
  x: number;
  y: number;
  zona: Punto[];
  color: Color;
  descripcion: string;
  foto: string | null;
  representante: string | null;
  cargo: string | null;
  video: string | null;
  subtitulos: string | null;
  estado: "publicado" | "borrador";
  /** Marca el contenido de ejemplo para que el visitante lo distinga. */
  demo: boolean;
}

export interface Ajustes { logo: string | null }
export interface Contenido { pisos: Piso[]; areas: Area[]; ajustes: Ajustes }
