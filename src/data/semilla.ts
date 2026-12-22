import type { Area, Color, Contenido, Piso, Punto } from "@/lib/tipos";

// Zonas y nombres leídos de los planos entregados de los pisos 7 y 8. Lo que el plano no dice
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

export const pisos: Piso[] = [8, 7, 6].map((n) => ({
  id: n, nombre: `Piso ${n}`, estado: n >= 7 ? "publicado" : "pendiente",
  plano: n >= 7 ? `piso-${n}` : null, ancho: 1350, alto: 1920,
}));

const enPiso = (pisoId: number, l: Area[]) => l.map((a) => ({ ...a, pisoId }));

const piso7: Area[] = [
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

const piso8 = enPiso(8, [
  area("servicio-informativo-izquierda", "Servicio Informativo · Costado izquierdo", "naranja", 456, 412, [[355, 332], [601, 406], [557, 552], [311, 479]]),
  area("focus", "Focus", "violeta", 406, 590, [[305, 492], [551, 566], [507, 711], [261, 638]]),
  area("digital-musicales", "Digital Musicales", "lima", 358, 745, [[258, 657], [503, 731], [460, 877], [213, 803]]),
  area("audiencias-servicio-informativo-digital", "Audiencias / Servicio Informativo Digital", "lima", 252, 950, [[206, 843], [359, 891], [327, 1030], [372, 1070], [340, 1166], [166, 1136], [164, 985]]),
  area("servicio-informativo-derecha", "Servicio Informativo · Costado derecho", "rojo", 1128, 520, rect(1025, 388, 1231, 704)),
  area("deportes", "Deportes", "rojo", 1128, 758, rect(1025, 722, 1231, 821)),
  // Emisoras y marcas: el punto se aparta para dejar ver su logotipo.
  area("caracol-radio-derecha", "Caracol Radio · Costado derecho", "rojo", 1130, 1000, [[1012, 861], [1256, 861], [1256, 977], [1222, 977], [1127, 1049], [1105, 1034], [1075, 1026], [1045, 1027], [1021, 1034], [1014, 960]]),
  area("los-40", "LOS40", "lima", 925, 1000, [[818, 966], [961, 966], [947, 1115], [818, 1111]]),
  area("tropicana", "Tropicana", "ocre", 286, 1323, [[115, 1297], [312, 1297], [291, 1405], [113, 1410]]),
  area("besame", "Bésame", "granate", 136, 1437, [[113, 1413], [290, 1408], [278, 1508], [117, 1517]]),
  area("radio-acktiva", "Radio Acktiva", "magenta", 258, 1531, [[118, 1521], [277, 1512], [277, 1612], [126, 1626]]),
  area("caracol-radio-izquierda", "Caracol Radio · Costado izquierdo", "rojo", 196, 1735, [[126, 1631], [279, 1616], [291, 1645], [312, 1664], [197, 1793], [141, 1748]]),
  area("radio-santa-fe", "La 1070 AM Radio Santa Fe", "esmeralda", 408, 1690, [[370, 1672], [390, 1664], [410, 1648], [582, 1764], [584, 1776], [379, 1809]]),
  area("as", "AS", "rojo", 1078, 1636, [[984, 1553], [1022, 1557], [1062, 1550], [1122, 1655], [937, 1655], [940, 1604]]),

  oficina("oficina-stiven-arce", "Stiven Arce", 424, 190, [[397, 121], [526, 172], [471, 291], [430, 263], [397, 236], [352, 223]]),
  oficina("oficina-gustavo-jaramillo", "Gustavo Jaramillo", 545, 245, [[528, 173], [616, 207], [558, 333], [515, 314], [473, 291]]),
  oficina("oficina-alejandro-santos", "Alejandro Santos", 690, 285, [[618, 208], [833, 290], [837, 360], [750, 368], [665, 360], [560, 333]]),
  oficina("oficina-gabriel-de-las-casas", "Gabriel de las Casas", 888, 255, [[836, 156], [941, 156], [944, 304], [890, 297], [836, 288]]),
  oficina("oficina-diana-calderon", "Diana Calderón", 985, 262, [[943, 156], [1028, 156], [1028, 312], [946, 305]]),
  oficina("oficina-bernardo-jaramillo", "Bernardo Jaramillo", 1080, 262, [[1029, 156], [1127, 156], [1130, 304], [1080, 311], [1029, 312]]),
  oficina("oficina-orlando-villar", "Orlando Villar", 1200, 240, [[1129, 156], [1258, 156], [1258, 268], [1195, 292], [1131, 304]]),
  oficina("oficina-jhon-cepeda", "Jhon Cepeda", 696, 480, [[622, 518], [650, 478], [690, 445], [730, 424], [769, 414], [762, 459], [732, 541]]),
  oficina("oficina-vicente-moros", "Vicente Moros", 664, 578, [[620, 521], [732, 543], [709, 635], [599, 606]]),
  oficina("oficina-sebastian-garcia", "Sebastian Garcia", 640, 668, [[598, 609], [708, 638], [698, 732], [574, 697]]),
  oficina("oficina-camilo-ramirez", "Camilo Ramirez", 622, 762, [[572, 700], [698, 734], [685, 827], [550, 799]]),
  oficina("oficina-carlos-montoya", "Carlos Montoya", 600, 862, [[549, 803], [684, 830], [671, 919], [600, 918], [525, 911]]),
  oficina("oficina-paulo-munoz", "Paulo Muñoz", 826, 752, [[774, 712], [879, 712], [879, 794], [757, 794]]),
  oficina("oficina-felipe-reyes", "Felipe Reyes", 490, 1240, [[436, 1201], [551, 1201], [551, 1290], [412, 1290]]),
]);

// Salas con micrófono o cámara en el plano. La numeración es provisional: el plano no las nombra.
const cabinas = [409, 454, 498, 543, 590, 638, 687, 745];
const salas: [x: number, y: number, zona: Punto[]][] = [
  ...cabinas.slice(1).map((y, i): [number, number, Punto[]] => [963, (cabinas[i] + y) / 2, rect(936, cabinas[i] + 2, 992, y - 2)]),
  [475, 1350, [[411, 1292], [551, 1292], [551, 1406], [396, 1406]]],
  [475, 1455, [[396, 1409], [551, 1409], [551, 1502], [401, 1502]]],
  [304, 1744, [[312, 1666], [330, 1671], [367, 1672], [377, 1810], [242, 1833], [199, 1796]]],
  [512, 1643, [[427, 1590], [551, 1583], [582, 1760], [412, 1643], [424, 1618]]],
  [921, 1554, [[883, 1507], [962, 1507], [981, 1550], [939, 1602], [883, 1602]]],
  [1130, 1355, [[1023, 1285], [1060, 1293], [1100, 1287], [1131, 1260], [1178, 1301], [1257, 1301], [1257, 1402], [1061, 1439], [1030, 1390], [1017, 1330]]],
  [1196, 1468, [[1104, 1434], [1257, 1405], [1257, 1526], [1135, 1509], [1128, 1465]]],
  [1173, 1583, [[1135, 1512], [1257, 1529], [1257, 1574], [1218, 1574], [1218, 1656], [1125, 1656], [1079, 1574], [1115, 1545]]],
];
const lugar = (id: string, nombre: string, tipo: Area["tipo"], color: Color, x: number, y: number, zona: Punto[], descripcion: string): Area =>
  ({ ...oficina(id, null, x, y, zona, color, nombre), tipo, descripcion, estado: "publicado" });
const estudios = enPiso(8, [
  ...salas.map(([x, y, z], i) => lugar(`estudio-grabacion-${i + 1}`, `Estudio de grabación ${i + 1}`, "estudio", "cian", x, y, z, "Estudio de grabación de audio.")),
  lugar("estudio-video", "Estudio de video", "estudio", "cian", 890, 1247, rect(833, 1202, 950, 1293), "Estudio de grabación de video y audio."),
]);
const banos = [7, 8].flatMap((n) => enPiso(n, [
  lugar(`bano-mujeres-${n}`, "Baño de mujeres", "servicio", "rosa", 640, 1710, [[567, 1656], [676, 1620], [709, 1755], [585, 1776]], ""),
  lugar(`bano-hombres-${n}`, "Baño de hombres", "servicio", "rosa", 735, 1690, [[679, 1620], [740, 1618], [742, 1650], [795, 1650], [815, 1739], [711, 1754]], ""),
  lugar(`bano-accesible-${n}`, "Baño accesible", "servicio", "rosa", 590, 1613, [[554, 1584], [611, 1580], [626, 1643], [567, 1653]], ""),
]));

export const areas: Area[] = [...piso7, ...piso8, ...estudios, ...banos];

export const semilla: Contenido = { pisos, areas, ajustes: { logo: null } };
/** Lo que ve el público. */
export const publico = (c: Contenido): Contenido => ({ ...c, areas: c.areas.filter((a) => a.estado === "publicado") });
