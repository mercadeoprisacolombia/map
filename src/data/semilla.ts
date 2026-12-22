import type { Area, Color, Contenido, Piso, Punto } from "@/lib/tipos";

// Zonas y nombres leídos del plano entregado del Piso 7. Lo que el plano no dice
// (funciones, cargos, representantes) se deja vacío: nada aquí es inventado.
const VIDEO = "/demo/video-demo.mp4", SUBS = "/demo/subtitulos-demo.vtt";

const area = (id: string, nombre: string, color: Color, x: number, y: number, zona: Punto[]): Area => ({
  id, nombre, pisoId: 7, tipo: "area", x, y, zona, color, descripcion: "", foto: null,
  representante: null, cargo: null, video: VIDEO, subtitulos: SUBS, estado: "publicado", demo: true,
});
const oficina = (id: string, persona: string | null, x: number, y: number, zona: Punto[], color: Color = "crema", nombre?: string): Area => ({
  id, nombre: nombre ?? `Oficina de ${persona}`, pisoId: 7, tipo: "oficina", x, y, zona, color, descripcion: "", foto: null,
  representante: persona, cargo: null, video: null, subtitulos: null, estado: persona ? "publicado" : "borrador", demo: false,
});
const rect = (a: number, b: number, c: number, d: number): Punto[] => [[a, b], [c, b], [c, d], [a, d]];

export const pisos: Piso[] = [7, 6, 5, 4, 3, 2, 1].map((n) => ({
  id: n, nombre: `Piso ${n}`, estado: n === 7 ? "publicado" : "pendiente",
  plano: n === 7 ? "piso-7" : null, ancho: 1350, alto: 1920,
}));

export const areas: Area[] = [
  area("compras", "Compras", "esmeralda", 431, 410, [[356, 305], [572, 388], [507, 558], [291, 476]]),
  area("financiera", "Financiera", "magenta", 361, 602, [[286, 497], [501, 579], [436, 749], [221, 666]]),
  area("audiovisual", "Audiovisual", "violeta", 310, 1236, rect(182, 1148, 439, 1367)),
  area("direccion-proyectos-especiales", "Dirección Proyectos Especiales", "verde", 310, 1446, rect(182, 1382, 439, 1581)),
  area("rrhh", "R.R.H.H", "magenta", 1105, 462, rect(1000, 375, 1210, 586)),
  area("podcast", "Podcast", "naranja", 1123, 626, rect(1068, 605, 1178, 669)),
  area("puestos-rotativos-pautas", "Puestos Rotativos / Pautas", "rojo", 1105, 756, rect(1000, 682, 1210, 893)),
  area("sistemas", "Sistemas", "ocre", 1105, 1070, rect(1000, 908, 1210, 1270)),
  area("ep-america", "EP América", "azul", 1080, 1352, [[1000, 1290], [1210, 1290], [1210, 1376], [1000, 1499]]),
  area("cpd", "CPD · Centro de Procesamiento de Datos", "crema", 745, 815, [[562, 727], [750, 765], [812, 772], [962, 769], [962, 852], [850, 880], [725, 889], [620, 884], [531, 870]]),

  oficina("oficina-catalina-ramirez", "Catalina Ramirez", 424, 190, [[397, 121], [526, 172], [471, 291], [430, 263], [397, 236], [352, 223]]),
  oficina("oficina-catalina-ramirez-2", "Catalina Ramirez", 545, 245, [[528, 173], [616, 207], [558, 333], [515, 314], [473, 291]], "crema", "Oficina de Catalina Ramirez (2)"),
  oficina("oficina-catherin-pabon", "Catherin Pabon", 888, 262, [[836, 156], [941, 156], [944, 304], [890, 297], [836, 288]]),
  oficina("oficina-liliana-rincon", "Liliana Rincon", 985, 262, [[943, 156], [1028, 156], [1028, 312], [946, 305]]),
  oficina("oficina-gloria-suarez", "Gloria Suarez", 1080, 262, [[1029, 156], [1127, 156], [1130, 304], [1080, 311], [1029, 312]]),
  oficina("oficina-carolina-madrid", "Carolina Madrid", 1200, 240, [[1129, 156], [1258, 156], [1258, 268], [1195, 292], [1131, 304]]),
  oficina("oficina-jorge-lopez", "Jorge Lopez", 226, 805, [[187, 740], [379, 770], [320, 794], [270, 830], [231, 877], [159, 870]]),

  // Marcados en el plano con un icono o un círculo, pero sin nombre: quedan en borrador.
  oficina("sin-identificar-1", null, 690, 285, [[618, 208], [833, 290], [837, 360], [750, 368], [665, 360], [560, 333]], "crema", "Oficina sin identificar 1"),
  oficina("sin-identificar-2", null, 770, 450, [[836, 409], [836, 567], [782, 569], [622, 519], [660, 465], [725, 420], [790, 409]], "crema", "Oficina sin identificar 2"),
  oficina("sin-identificar-3", null, 920, 1060, [[877, 981], [963, 981], [963, 1141], [877, 1137]], "crema", "Oficina sin identificar 3"),
  oficina("sin-identificar-4", null, 897, 1262, rect(832, 1201, 962, 1324), "crema", "Oficina sin identificar 4"),
  oficina("sin-identificar-5", null, 195, 1690, [[143, 1630], [180, 1625], [220, 1640], [244, 1690], [220, 1750], [180, 1755]], "crema", "Oficina sin identificar 5"),
  oficina("sin-identificar-6", null, 375, 1760, [[326, 1712], [370, 1708], [413, 1694], [434, 1801], [326, 1820]], "crema", "Oficina sin identificar 6"),
  oficina("sin-identificar-7", null, 275, 1765, [[222, 1750], [246, 1692], [324, 1711], [324, 1820], [242, 1834]], "rojo", "Espacio rojo sin identificar"),
  oficina("sin-identificar-8", null, 520, 1650, [[498, 1590], [550, 1585], [567, 1690], [476, 1701]], "naranja", "Espacio naranja sin identificar"),
  oficina("sin-identificar-9", null, 982, 1620, [[937, 1546], [1029, 1570], [1029, 1656], [936, 1656]], "azul", "Espacio azul sin identificar 1"),
  oficina("sin-identificar-10", null, 1123, 1610, [[1030, 1571], [1085, 1560], [1147, 1528], [1217, 1576], [1217, 1656], [1030, 1656]], "azul", "Espacio azul sin identificar 2"),
  oficina("sin-identificar-11", null, 1220, 1500, [[1194, 1416], [1258, 1416], [1258, 1574], [1218, 1574], [1149, 1527], [1182, 1480]], "azul", "Espacio azul sin identificar 3"),
];

export const semilla: Contenido = { pisos, areas, ajustes: { logo: null } };
/** Lo que ve el público. */
export const publico = (c: Contenido): Contenido => ({ ...c, areas: c.areas.filter((a) => a.estado === "publicado") });
