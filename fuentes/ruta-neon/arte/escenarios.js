// Persever Z · cómo se ve cada pista: relieve, escenarios, horas del día y qué hay a los lados. No cambia las reglas.
// La hora avanza con la carrera: cada vuelta el cielo, la luz y las sombras son otras.
import { largoMapa, zonaEn } from '../datos.js';
import { azarFijo } from './marco.js';

// Escenario: suelo (dos tonos y adornos), acera (franja entre bordillo y barrera), asfalto, bordillo, línea, mar (1 derecha, 2 los dos), valla y fondos del horizonte.
// textura: dibujo del suelo (sal, flores, lava, ceniza; si no, matas). brasa: los adornos del suelo tienen luz propia. fluye: el suelo corre (lava).
// agua: [tono, tono, destello] del agua; claro: [cuánto tapa el agua al reflejo cerca, lejos]; onda: cuánto se mueve. roca: rampa de la pared; grieta: con lava.
export const ZONAS = {
  malecon: { suelo: [[214, 150, 150], [200, 134, 142], [230, 172, 160]], acera: [[186, 158, 176], [170, 142, 164]], asfalto: [92, 82, 120], bordillo: [[250, 246, 255], [232, 60, 130]], linea: [255, 255, 255], valla: 'riel', lejos: 'ciudad', cerca: 'hoteles' },
  playa: { suelo: [[236, 196, 146], [226, 182, 134], [250, 216, 166]], acera: [[214, 170, 132], [202, 156, 122]], asfalto: [98, 88, 122], bordillo: [[250, 246, 255], [40, 190, 206]], linea: [255, 255, 255], valla: 'riel', mar: 1, orilla: 3300, lejos: 'cabo', cerca: null },
  puente: { suelo: [[150, 146, 176], [138, 134, 166], [160, 156, 184]], acera: [[150, 146, 176], [138, 134, 166]], asfalto: [88, 84, 116], bordillo: [[236, 234, 250], [180, 176, 206]], linea: [255, 220, 90], valla: 'baranda', mar: 2, orilla: 0, hondo: 2600, lejos: 'ciudad', cerca: null },
  puerto: { suelo: [[132, 120, 146], [120, 108, 136], [146, 134, 156]], acera: [[122, 112, 140], [112, 102, 132]], asfalto: [90, 82, 116], bordillo: [[250, 246, 255], [255, 150, 40]], linea: [255, 255, 255], valla: 'muro', lejos: 'ciudad', cerca: 'gruas' },
  barrio: { suelo: [[206, 150, 128], [194, 138, 120], [222, 170, 142]], acera: [[178, 150, 158], [164, 138, 150]], asfalto: [96, 84, 116], bordillo: [[250, 246, 255], [250, 190, 50]], linea: [255, 220, 90], valla: 'riel', lejos: 'ciudad', cerca: 'loma' },
  bosque: { suelo: [[74, 122, 84], [64, 110, 78], [102, 150, 92]], acera: [[126, 112, 100], [114, 100, 92]], asfalto: [100, 98, 120], bordillo: [[246, 246, 250], [226, 54, 60]], linea: [255, 255, 255], valla: 'madera', lejos: 'volcan', cerca: 'pinos' },
  mirador: { suelo: [[132, 142, 96], [120, 130, 90], [154, 160, 106]], acera: [[150, 132, 112], [138, 120, 104]], asfalto: [104, 100, 120], bordillo: [[246, 246, 250], [226, 54, 60]], linea: [255, 255, 255], valla: 'riel', lejos: 'volcan', cerca: 'lomas' },
  canon: { suelo: [[214, 130, 88], [200, 116, 80], [232, 152, 102]], acera: [[194, 120, 88], [180, 108, 82]], asfalto: [110, 94, 112], bordillo: [[250, 244, 240], [214, 84, 50]], linea: [255, 230, 120], valla: 'roca', lejos: 'mesas', cerca: 'mesas2' },
  agaves: { suelo: [[176, 120, 84], [164, 108, 78], [190, 136, 94]], acera: [[182, 134, 98], [170, 122, 90]], asfalto: [104, 92, 112], bordillo: [[250, 244, 240], [70, 160, 150]], linea: [255, 255, 255], valla: 'madera', lejos: 'volcan', cerca: 'lomas' },
  avenida: { suelo: [[84, 72, 118], [74, 62, 108], [96, 84, 130]], acera: [[112, 98, 140], [100, 86, 130]], asfalto: [78, 74, 116], bordillo: [[240, 236, 255], [236, 50, 150]], linea: [255, 150, 70], valla: 'riel', lejos: 'metro', cerca: 'metro2' },
  centro: { suelo: [[72, 64, 112], [64, 56, 102], [86, 76, 126]], acera: [[104, 94, 140], [94, 84, 130]], asfalto: [74, 72, 114], bordillo: [[240, 236, 255], [46, 220, 230]], linea: [255, 255, 255], valla: 'riel', lejos: 'metro', cerca: 'metro2' },
  autopista: { suelo: [[70, 66, 108], [62, 58, 98], [82, 78, 120]], acera: [[98, 92, 132], [88, 82, 122]], asfalto: [76, 74, 112], bordillo: [[240, 236, 255], [255, 150, 40]], linea: [255, 255, 255], valla: 'muro', lejos: 'metro', cerca: 'metro2' },
  salar: { suelo: [[226, 232, 248], [212, 220, 242], [250, 252, 255]], acera: [[204, 212, 238], [190, 200, 230]], asfalto: [128, 126, 156], bordillo: [[250, 250, 255], [64, 150, 236]], linea: [255, 196, 60], valla: 'estacas', textura: 'sal', lejosSuelo: [[222, 230, 247], [210, 219, 242]], lejos: 'andes', cerca: null },
  isla: { suelo: [[206, 176, 150], [192, 160, 138], [226, 200, 170]], acera: [[196, 170, 150], [182, 156, 140]], asfalto: [120, 114, 140], bordillo: [[250, 250, 255], [240, 120, 60]], linea: [255, 255, 255], valla: 'estacas', lejos: 'andes', cerca: 'cardones' },
  laguna: { suelo: [[214, 150, 150], [200, 134, 140], [240, 190, 180]], acera: [[206, 176, 176], [192, 160, 164]], asfalto: [116, 108, 138], bordillo: [[250, 250, 255], [240, 90, 130]], linea: [255, 255, 255], valla: 'estacas', mar: 2, hondo: 46, agua: [[196, 66, 84], [172, 52, 80], [255, 214, 206]], claro: [7, 9], onda: 0.6, lejos: 'andes', cerca: null },
  trenes: { suelo: [[200, 172, 150], [186, 158, 140], [222, 198, 172]], acera: [[172, 146, 136], [158, 134, 128]], asfalto: [112, 104, 128], bordillo: [[250, 250, 255], [230, 110, 50]], linea: [255, 196, 60], valla: 'muro', lejos: 'andes', cerca: 'vagones' },
  espejo: { suelo: [[214, 224, 246], [200, 212, 240], [250, 252, 255]], acera: [[206, 216, 242], [192, 204, 234]], asfalto: [120, 120, 156], bordillo: [[250, 250, 255], [170, 90, 240]], linea: [255, 255, 255], valla: 'estacas', mar: 2, hondo: 30, agua: [[206, 222, 250], [186, 206, 244], [255, 255, 255]], claro: [3, 5], onda: 0.2, mojado: 0.75, lejos: 'andes', cerca: null },
  ceniza: { suelo: [[74, 66, 82], [64, 56, 74], [255, 130, 40]], acera: [[92, 82, 96], [80, 72, 88]], asfalto: [84, 76, 96], bordillo: [[240, 226, 226], [236, 60, 40]], linea: [255, 170, 60], valla: 'riel', textura: 'ceniza', brasa: true, lejos: 'erupcion', cerca: 'sierraN' },
  lava: { suelo: [[150, 44, 26], [126, 34, 26], [255, 120, 26]], acera: [[62, 54, 70], [52, 44, 62]], asfalto: [78, 70, 90], bordillo: [[250, 220, 160], [255, 110, 30]], linea: [255, 170, 60], valla: 'columnas', textura: 'lava', lejosSuelo: [[150, 50, 26], [128, 38, 26]], brasa: true, fluye: 1.4, lejos: 'erupcion', cerca: null },
  basalto: { suelo: [[66, 58, 76], [56, 48, 68], [92, 82, 100]], acera: [[86, 76, 92], [74, 66, 84]], asfalto: [82, 74, 96], bordillo: [[240, 226, 226], [255, 150, 40]], linea: [255, 255, 255], valla: 'muro', textura: 'ceniza', lejos: 'erupcion', cerca: 'sierraN' },
  crater: { suelo: [[60, 50, 68], [50, 42, 60], [255, 120, 30]], acera: [[78, 66, 82], [66, 56, 74]], asfalto: [80, 70, 92], bordillo: [[250, 220, 160], [236, 60, 40]], linea: [255, 170, 60], valla: 'roca', roca: 'basalto', grieta: true, textura: 'ceniza', brasa: true, lejos: 'erupcion', cerca: 'sierraN' },
  cempasuchil: { suelo: [[72, 118, 62], [58, 102, 58], [255, 150, 26]], acera: [[186, 126, 96], [172, 112, 90]], asfalto: [104, 86, 112], bordillo: [[255, 250, 240], [255, 140, 20]], linea: [255, 220, 90], valla: 'madera', textura: 'flores', lejosSuelo: [[186, 134, 42], [160, 118, 46]], lejos: 'cerros', cerca: null },
  pueblo: { suelo: [[178, 138, 124], [164, 124, 116], [200, 160, 140]], acera: [[190, 152, 140], [174, 138, 130]], asfalto: [108, 90, 116], bordillo: [[255, 250, 240], [226, 50, 130]], linea: [255, 220, 90], valla: 'riel', textura: 'empedrado', lejos: 'cerros', cerca: 'pueblito' },
  velas: { suelo: [[96, 84, 96], [84, 72, 88], [255, 160, 50]], acera: [[170, 120, 110], [156, 108, 104]], asfalto: [98, 82, 110], bordillo: [[255, 250, 240], [140, 80, 220]], linea: [255, 220, 90], valla: 'madera', textura: 'flores', lejosSuelo: [[156, 108, 74], [138, 96, 72]], lejos: 'cerros', cerca: null },
  feria: { suelo: [[150, 112, 116], [138, 102, 110], [176, 134, 130]], acera: [[164, 126, 136], [150, 114, 128]], asfalto: [96, 82, 112], bordillo: [[255, 250, 240], [40, 200, 210]], linea: [255, 255, 255], valla: 'muro', lejos: 'cerros', cerca: 'ruedas' },
  alebrijes: { suelo: [[64, 84, 92], [54, 72, 84], [120, 230, 190]], acera: [[120, 100, 140], [108, 88, 130]], asfalto: [90, 78, 116], bordillo: [[255, 250, 240], [226, 50, 200]], linea: [255, 220, 90], valla: 'riel', textura: 'flores', lejosSuelo: [[86, 142, 136], [76, 126, 124]], lejos: 'cerros', cerca: 'pueblito' },
  puentenoche: { suelo: [[110, 106, 150], [100, 96, 140], [120, 116, 160]], acera: [[110, 106, 150], [100, 96, 140]], asfalto: [74, 72, 112], bordillo: [[220, 218, 244], [160, 156, 200]], linea: [255, 220, 90], valla: 'baranda', mar: 2, orilla: 0, hondo: 2600, lejos: 'metro', cerca: null },
};

// Horas: colores del cielo de arriba al horizonte, luz del ambiente, cuánto de noche, niebla, sol o luna (altura sobre el horizonte y radio en px de 360), nubes, estrellas y lluvia.
const HORAS = {
  costa: [
    { cielo: [[58, 44, 128], [118, 62, 152], [206, 88, 150], [255, 132, 122], [255, 186, 112], [255, 230, 156]], amb: [1.02, 0.92, 0.9], noche: 0.05, niebla: [250, 172, 146], sol: { y: 62, r: 42, c: [[255, 250, 190], [255, 210, 90], [255, 120, 110]] }, nubes: [[150, 80, 150], [226, 116, 150], [255, 176, 150], [255, 226, 180]], astros: 0 },
    { cielo: [[26, 14, 74], [74, 24, 108], [154, 36, 122], [238, 70, 112], [255, 130, 86], [255, 200, 108]], amb: [0.9, 0.7, 0.84], noche: 0.62, niebla: [214, 84, 122], sol: { y: 24, r: 50, c: [[255, 238, 130], [255, 150, 70], [255, 50, 120]] }, nubes: [[74, 28, 108], [150, 40, 124], [240, 90, 110], [255, 170, 96]], astros: 0.35 },
    { cielo: [[8, 7, 38], [20, 13, 70], [50, 22, 100], [104, 34, 118], [172, 58, 122], [228, 112, 112]], amb: [0.58, 0.48, 0.8], noche: 1, niebla: [98, 42, 108], sol: { y: -34, r: 50, c: [[255, 190, 90], [255, 90, 80], [214, 30, 110]] }, nubes: [[30, 18, 74], [56, 26, 98], [104, 38, 116], [170, 62, 120]], astros: 1 },
  ],
  montana: [
    { cielo: [[34, 50, 112], [76, 88, 152], [148, 122, 182], [228, 150, 180], [255, 190, 164], [255, 230, 184]], amb: [0.84, 0.8, 0.98], noche: 0.4, niebla: [222, 178, 200], sol: { y: 16, r: 32, c: [[255, 255, 236], [255, 236, 170], [255, 196, 150]] }, nubes: [[132, 112, 176], [196, 140, 184], [255, 190, 180], [255, 232, 206]], astros: 0.3 },
    { cielo: [[36, 92, 172], [78, 142, 208], [140, 188, 226], [204, 216, 220], [250, 226, 188], [255, 240, 206]], amb: [1.04, 1, 0.92], noche: 0, niebla: [222, 210, 208], sol: { y: 96, r: 28, c: [[255, 255, 244], [255, 250, 210], [255, 232, 170]] }, nubes: [[150, 162, 206], [204, 206, 226], [246, 238, 236], [255, 255, 255]], astros: 0 },
    { cielo: [[24, 86, 188], [56, 134, 224], [112, 180, 242], [174, 212, 244], [220, 232, 238], [242, 242, 228]], amb: [1.08, 1.05, 1], noche: 0, niebla: [198, 216, 234], sol: { y: 170, r: 26, c: [[255, 255, 250], [255, 255, 226], [255, 244, 190]] }, nubes: [[156, 180, 222], [208, 220, 240], [244, 248, 255], [255, 255, 255]], astros: 0 },
  ],
  noche: [
    { cielo: [[8, 5, 30], [17, 9, 52], [38, 15, 80], [74, 22, 106], [130, 32, 120], [196, 54, 122]], amb: [0.54, 0.48, 0.8], noche: 1, niebla: [72, 28, 96], sol: { y: 176, r: 20, luna: true, c: [[250, 250, 255], [226, 226, 250], [186, 186, 230]] }, nubes: [[20, 12, 54], [40, 18, 80], [74, 24, 104], [124, 38, 122]], astros: 1 },
    { cielo: [[10, 12, 36], [18, 19, 54], [31, 29, 74], [48, 43, 96], [74, 60, 118], [104, 76, 132]], amb: [0.5, 0.52, 0.8], noche: 1, niebla: [54, 46, 92], sol: { y: 190, r: 20, luna: true, c: [[150, 150, 180], [120, 120, 160], [90, 90, 130]] }, nubes: [[22, 22, 58], [34, 33, 76], [52, 48, 98], [76, 66, 122]], astros: 0.1, lluvia: 1 },
    { cielo: [[14, 16, 60], [32, 30, 96], [70, 48, 128], [134, 72, 144], [212, 108, 144], [252, 166, 140]], amb: [0.68, 0.6, 0.86], noche: 0.9, niebla: [128, 74, 128], sol: { y: 210, r: 20, luna: true, c: [[250, 240, 250], [226, 214, 240], [196, 180, 220]] }, nubes: [[50, 36, 104], [98, 54, 128], [190, 92, 144], [250, 160, 150]], astros: 0.5 },
  ],
  // el salar pasa de la tarde celeste a la noche con la Vía Láctea reflejada en el agua
  salar: [
    { cielo: [[30, 96, 196], [70, 146, 230], [128, 192, 246], [190, 222, 250], [230, 238, 248], [255, 246, 226]], amb: [1.05, 1.03, 1.04], noche: 0, niebla: [222, 230, 246], sol: { y: 122, r: 25, c: [[255, 255, 250], [255, 252, 220], [255, 240, 180]] }, nubes: [[170, 192, 232], [214, 226, 246], [246, 250, 255], [255, 255, 255]], astros: 0, clima: { sal: 1 } },
    { cielo: [[52, 40, 126], [112, 66, 164], [198, 96, 176], [255, 134, 158], [255, 186, 150], [255, 232, 184]], amb: [1.0, 0.86, 0.98], noche: 0.35, niebla: [250, 184, 190], sol: { y: 26, r: 40, c: [[255, 252, 206], [255, 202, 120], [255, 120, 130]] }, nubes: [[136, 82, 170], [220, 116, 176], [255, 170, 176], [255, 226, 204]], astros: 0.25, clima: { sal: 0.6 } },
    { cielo: [[5, 6, 30], [10, 14, 58], [22, 28, 92], [48, 46, 124], [92, 70, 152], [148, 104, 176]], amb: [0.6, 0.6, 0.94], noche: 1, niebla: [72, 62, 128], sol: { y: -44, r: 40, c: [[255, 190, 120], [255, 110, 110], [170, 50, 130]] }, nubes: [[16, 18, 66], [34, 34, 98], [66, 54, 132], [112, 84, 160]], astros: 1, via: 1, clima: { sal: 0.5 } },
  ],
  volcan: [
    { cielo: [[34, 14, 36], [74, 22, 44], [136, 38, 46], [206, 70, 44], [250, 124, 54], [255, 194, 100]], amb: [0.94, 0.74, 0.74], noche: 0.6, niebla: [170, 76, 66], sol: { y: 34, r: 34, c: [[255, 240, 160], [255, 160, 70], [240, 60, 50]] }, nubes: [[52, 24, 44], [104, 36, 48], [176, 62, 52], [246, 130, 70]], astros: 0, clima: { ceniza: 1, brasas: 0.4 } },
    { cielo: [[16, 8, 28], [38, 12, 40], [78, 20, 46], [134, 34, 44], [196, 62, 44], [246, 118, 60]], amb: [0.78, 0.56, 0.66], noche: 0.85, niebla: [112, 42, 52], sol: { y: 4, r: 36, c: [[255, 214, 120], [255, 110, 50], [200, 30, 50]] }, nubes: [[30, 14, 36], [64, 22, 44], [122, 38, 46], [196, 74, 50]], astros: 0.15, clima: { ceniza: 0.7, brasas: 0.8 } },
    { cielo: [[8, 5, 22], [20, 8, 34], [46, 12, 44], [92, 20, 48], [156, 36, 44], [232, 84, 46]], amb: [0.64, 0.44, 0.62], noche: 1, niebla: [84, 26, 46], sol: { y: -40, r: 36, c: [[255, 180, 90], [240, 70, 40], [160, 20, 50]] }, nubes: [[18, 9, 30], [42, 14, 38], [88, 24, 44], [164, 48, 46]], astros: 0.4, clima: { ceniza: 0.5, brasas: 1 } },
  ],
  feria: [
    { cielo: [[44, 34, 116], [102, 46, 146], [190, 62, 146], [250, 104, 110], [255, 160, 84], [255, 220, 128]], amb: [1.0, 0.84, 0.86], noche: 0.35, niebla: [244, 146, 122], sol: { y: 40, r: 40, c: [[255, 250, 180], [255, 190, 80], [255, 100, 90]] }, nubes: [[120, 60, 150], [206, 88, 142], [255, 146, 116], [255, 212, 150]], astros: 0.1, clima: { petalos: 1 } },
    { cielo: [[20, 14, 70], [54, 24, 106], [112, 36, 130], [188, 60, 130], [246, 112, 104], [255, 178, 108]], amb: [0.82, 0.64, 0.84], noche: 0.8, niebla: [176, 78, 122], sol: { y: 6, r: 42, c: [[255, 230, 130], [255, 140, 80], [240, 60, 110]] }, nubes: [[56, 28, 104], [118, 42, 124], [212, 80, 118], [255, 160, 110]], astros: 0.5, farolillos: 0.6, clima: { petalos: 1 } },
    { cielo: [[7, 7, 38], [15, 14, 72], [34, 24, 104], [70, 36, 128], [124, 52, 138], [196, 84, 136]], amb: [0.62, 0.52, 0.86], noche: 1, niebla: [82, 44, 118], sol: { y: 196, r: 24, luna: true, c: [[255, 246, 220], [250, 226, 180], [226, 190, 160]] }, nubes: [[24, 18, 76], [50, 28, 102], [94, 40, 122], [156, 64, 134]], astros: 1, farolillos: 1, clima: { petalos: 0.8 } },
  ],
};
// Relieve: [distancia, altura] por vuelta (un auto mide 480). Solo se ve; no cambia la velocidad.
const RELIEVE = {
  costa: [[0, 0], [2200, 0], [3600, 520], [5200, -160], [6600, 0], [8200, 900], [10200, 1500], [11800, 700], [13200, 0], [16600, 0], [18000, 620], [19200, 120], [20000, 0]],
  montana: [[0, 0], [1800, 300], [3400, 1900], [4800, 1200], [6400, 2700], [8000, 1900], [9000, 1500], [11600, 1500], [13000, 300], [14600, 1300], [16200, -300], [17800, 900], [19200, 100], [20000, 0]],
  salar: [[0, 0], [3000, 0], [4400, 260], [6200, 1100], [7800, 420], [8800, 0], [16800, 0], [18000, 180], [19200, 0], [20000, 0]],
  volcan: [[0, 0], [2000, 200], [3600, 1500], [5000, 700], [6400, 1700], [8200, 600], [9400, 300], [13800, 300], [15400, 2100], [16800, 1500], [18200, 700], [19400, 0], [20000, 0]],
  feria: [[0, 0], [2400, 0], [3800, 700], [5400, 1300], [7000, 500], [8600, 1000], [10400, 200], [11400, 0], [15400, 0], [16800, 760], [18400, 260], [20000, 0]],
  noche: [[0, 0], [2600, 0], [4000, 820], [5600, 200], [7400, 1100], [9200, 100], [10800, 760], [12600, 0], [15800, 0], [17000, 1200], [18600, 900], [20000, 0]],
};

export function mezclaHora(id, t) { // t de 0 (salida) a 1 (meta)
  const H = HORAS[id], q = Math.max(0, Math.min(0.9999, t)) * (H.length - 1), i = Math.floor(q), u = q - i, a = H[i], b = H[i + 1], k = u * u * (3 - 2 * u), m = (x, y) => x + (y - x) * k, v = (x, y) => x.map((c, j) => m(c, y[j]));
  return { cielo: a.cielo.map((c, j) => v(c, b.cielo[j])), amb: v(a.amb, b.amb), noche: m(a.noche, b.noche), niebla: v(a.niebla, b.niebla), sol: { y: m(a.sol.y, b.sol.y), r: m(a.sol.r, b.sol.r), luna: a.sol.luna, c: a.sol.c.map((c, j) => v(c, b.sol.c[j])) }, nubes: a.nubes.map((c, j) => v(c, b.nubes[j])), astros: m(a.astros, b.astros), lluvia: m(a.lluvia || 0, b.lluvia || 0), via: m(a.via || 0, b.via || 0), farolillos: m(a.farolillos || 0, b.farolillos || 0), clima: Object.keys({ ...a.clima, ...b.clima }).map((q) => [q, m((a.clima || {})[q] || 0, (b.clima || {})[q] || 0)]) };
}

export function altura(id) {
  const p = RELIEVE[id], n = p.length - 1, L = p[n][0];
  return (d) => { const f = ((d % L) + L) % L; let i = 0; while (i < n - 1 && f > p[i + 1][0]) i += 1; const [t0, a] = p[i], [t1, b] = p[i + 1], h = t1 - t0, u = (f - t0) / h, q = i > 0 ? p[i - 1] : [p[n - 1][0] - L, p[n - 1][1]], s = i < n - 1 ? p[i + 2] : [p[1][0] + L, p[1][1]], ma = ((b - q[1]) / (t1 - q[0])) * h, mb = ((s[1] - a) / (s[0] - t0)) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * b + (u3 - u2) * mb; };
}

// ---------- qué hay a los lados, por escenario. paso: cada cuánto; lat: a qué distancia de la barrera; las cosas se alternan.
const LADOS = {
  malecon: { cosas: [['palmera', 520, 160], ['farol', 520, 60, 260], ['hotel', 2300, 1500], ['arbusto', 1040, 420, 130], ['espectacular', 4600, 900, 1200]] },
  playa: { cosas: [['palmera', 760, 190], ['farol', 1040, 60, 500]], izq: [['casa', 1500, 1100], ['arbusto', 760, 360, 300], ['espectacular', 3000, 800, 800]], der: [['sombrilla', 420, 620, 100], ['sombrilla', 640, 1100, 260], ['palapa', 2100, 900, 900], ['salvavidas', 3600, 760, 1700]] },
  puente: { cosas: [['farol', 780, 40]] },
  puerto: { cosas: [['farol', 1040, 60]], izq: [['contenedores', 900, 800], ['grua', 3000, 1500, 700], ['contenedores', 1500, 1700, 400]], der: [['contenedores', 900, 800], ['grua', 2600, 1600, 1300]] },
  barrio: { cosas: [['casa', 800, 860], ['palmera', 1600, 150, 420], ['farol', 1040, 60, 200], ['arbusto', 800, 300, 380]] },
  bosque: { cosas: [['pino', 330, 340], ['pino', 420, 900, 160], ['pino', 500, 1700, 260], ['arbusto', 700, 170, 100], ['roca', 1700, 300, 600], ['cabana', 5200, 1500, 2400]] },
  mirador: { cosas: [['pino', 1200, 420, 300], ['arbusto', 520, 190], ['roca', 900, 260, 200], ['poste', 1300, 120, 0], ['espectacular', 4200, 760, 1600]] },
  canon: { cosas: [] },
  agaves: { cosas: [['agave', 230, 300], ['agave', 230, 720, 110], ['agave', 230, 1180, 40], ['agave', 260, 1700, 150], ['molino', 3400, 1500, 1500], ['poste', 1300, 120, 0], ['saguaro', 1900, 240, 900]] },
  avenida: { cosas: [['farol', 640, 40], ['palmera', 640, 190, 320], ['espectacular', 1900, 640, 480], ['rascacielos', 1700, 2300, 300], ['arbusto', 640, 520, 160]] },
  centro: { cosas: [['rascacielos', 820, 1500], ['farol', 820, 40, 200], ['hotel', 3300, 1300, 1000], ['espectacular', 2600, 560, 1500]] },
  autopista: { cosas: [['farol', 780, 40], ['espectacular', 1700, 700, 800], ['rascacielos', 1500, 2500, 200]] },
  puentenoche: { cosas: [['farol', 700, 40]] },
  salar: { cosas: [['montonSal', 620, 520], ['montonSal', 900, 1500, 300], ['banderas', 2100, 420, 900], ['hotelSal', 4600, 1500, 2600], ['llama', 1700, 700, 1300], ['farolRiel', 1040, 60, 200]] },
  isla: { cosas: [['cardon', 420, 300], ['cardon', 560, 900, 200], ['cardon', 700, 1600, 100], ['rocaC', 760, 260, 300], ['llama', 1500, 420, 700]] },
  laguna: { cosas: [['flamencos', 620, 420], ['flamencos', 900, 1300, 300], ['geiser', 1900, 1900, 900], ['farolRiel', 1040, 60, 200]] },
  trenes: { cosas: [['vagon', 1500, 700], ['locomotora', 3000, 900, 700], ['vagon', 1900, 1900, 500], ['poste', 1300, 120, 0], ['cardon', 1700, 420, 1100]] },
  espejo: { cosas: [['banderas', 1300, 380, 300], ['farolRiel', 860, 60, 200]] },
  ceniza: { cosas: [['arbolSeco', 560, 340], ['arbolSeco', 760, 1000, 200], ['piedraLava', 900, 300, 300], ['fumarola', 1500, 900, 700], ['antorcha', 860, 60, 200]] },
  lava: { cosas: [['piedraLava', 520, 260], ['basaltos', 1300, 700, 300], ['fumarola', 1300, 1300, 800], ['antorcha', 760, 60, 200]] },
  basalto: { cosas: [['basaltos', 620, 460], ['basaltos', 760, 1300, 200], ['campanario', 5200, 1500, 1500], ['antorcha', 860, 60, 200], ['piedraLava', 1200, 280, 700]] },
  crater: { cosas: [['antorcha', 900, 60, 200]] },
  cempasuchil: { cosas: [['cempa', 260, 240], ['cempa', 300, 640, 120], ['cempa', 340, 1180, 60], ['velas', 760, 100, 200], ['catrina', 3300, 640, 1700], ['molino', 5200, 1700, 2600]] },
  pueblo: { cosas: [['casa', 760, 820], ['farolPapel', 640, 60, 200], ['cempa', 520, 220, 100], ['iglesia', 5000, 1700, 2300], ['puesto', 2300, 420, 900]] },
  velas: { cosas: [['tumba', 420, 420], ['tumba', 520, 1000, 200], ['velas', 420, 110, 100], ['altar', 2100, 640, 900], ['cempa', 420, 260, 300], ['cipres', 900, 1500, 200]] },
  feria: { cosas: [['puesto', 780, 520], ['rueda', 4200, 2300, 1500], ['carrusel', 3200, 1200, 700], ['farolPapel', 640, 60, 200], ['globo', 2600, 2500, 900]] },
  alebrijes: { cosas: [['alebrije', 1100, 640, 300], ['farolPapel', 560, 60, 200], ['cempa', 420, 240, 100], ['cipres', 700, 1300, 200]] },
};
// lo único que se deja junto a la salida (ahí van las gradas) y lo que alumbra la ruta
const DE_SALIDA = ['farol', 'palmera', 'farolRiel', 'antorcha', 'farolPapel', 'velas', 'cempa'];
export const ALUMBRA = { farol: 1, farolRiel: 0.9, antorcha: 1, farolPapel: 1, velas: 0.7 };
const FIJAS = ['farol', 'poste', 'agave', 'farolRiel', 'antorcha', 'farolPapel', 'cempa'];
// Cosas que cruzan por encima de la ruta: [distancia, tipo, dato]
const ARCOS = {
  costa: [[3700, 'senal', 0], [6900, 'papel', 1], [17700, 'papel', 0], [18500, 'papel', 1], [19300, 'papel', 2]],
  montana: [[5200, 'senal', 2], [13000, 'arcoRoca', 0], [15600, 'arcoRoca', 1], [18300, 'papel', 1]],
  salar: [[4300, 'senal', 3], [18200, 'papel', 1], [19100, 'papel', 0]],
  volcan: [[3000, 'arcoLava', 0], [8800, 'senal', 4], [14300, 'arcoLava', 1], [17300, 'arcoLava', 0]],
  feria: [[1700, 'flores', 0], [3400, 'flores', 1], [5400, 'papel', 0], [6400, 'papel', 1], [7400, 'papel', 2], [9900, 'flores', 0], [16300, 'papel', 2], [17300, 'flores', 1], [18300, 'papel', 0], [19200, 'flores', 0]],
  noche: [[1500, 'senal', 0], [5400, 'senal', 1], [8600, 'neon', 0], [9600, 'neon', 1], [10700, 'neon', 2]],
};
const PUENTES = { costa: [[9200, 10900, 12200]], noche: [[16700, 18100, 19400]] }; // torres de los puentes atirantados

const LISTAS = {};
// Lista de cosas de una vuelta, ordenada por distancia: { w, lat, tipo, v, esp }. dentro: va del lado de la ruta (arcos)
export function cosasDe(M, barrera, curvas) {
  if (LISTAS[M.id]) return LISTAS[M.id];
  const L = largoMapa(M), l = [], r = azarFijo(M.id.length * 131 + 7), P = M.pits[0], enPits = (w) => w > P[0] - 1500 && w < P[2] + 500;
  M.zonas.forEach(([f0, z], i) => {
    const a = f0 * L, b = (i + 1 < M.zonas.length ? M.zonas[i + 1][0] : 1) * L, D = LADOS[z];
    for (const lado of [-1, 1]) for (const [tipo, paso, afuera, corre = 0] of [...(D.cosas || []), ...((lado < 0 ? D.izq : D.der) || [])]) {
      let n = 0; for (let w = a + corre + (lado > 0 ? paso * 0.5 : 0) + 40; w < b - 60; w += paso) {
        n += 1; if ((w < 1500 || w > L - 900) && !DE_SALIDA.includes(tipo)) continue; if (lado > 0 && enPits(w)) continue;
        const suelto = FIJAS.includes(tipo) ? 0 : 1, ww = w + (r() - 0.5) * paso * 0.3 * suelto, lat = barrera(M, ww, lado) + afuera + r() * 120 * suelto; l.push({ w: ww, lat: lado * lat, tipo, v: Math.floor(r() * 97), esp: lado > 0, escala: suelto ? 0.9 + r() * 0.22 : 1 });
      }
    }
  });
  // salida y meta: gradas con público y banderas a los dos lados
  for (let k = 0; k < 4; k += 1) for (const lado of [-1, 1]) { l.push({ w: 260 + k * 330, lat: lado * 2560, tipo: 'gradas', v: k, esp: lado > 0, escala: 1 }); if (k < 3 && !ZONAS[zonaEn(M, L - 300 - k * 330)].hondo) l.push({ w: L - 300 - k * 330, lat: lado * 2560, tipo: 'gradas', v: k + 1, esp: lado > 0, escala: 1 }); }
  for (let k = 0; k < 6; k += 1) for (const lado of [-1, 1]) l.push({ w: k * 260 + 60, lat: lado * 1640, tipo: 'bandera', v: k + (lado > 0 ? 1 : 0), esp: false, escala: 0.9 });
  // curvas: tres flechas afuera antes de entrar y dos ya dentro
  let d0 = 0; for (const [largo, c] of M.tramos) { if (c) for (const q of [-700, -350, 0, 420, 840]) if (q < largo - 200) { const w = d0 + q, lado = c > 0 ? -1 : 1; if (w > 1300 && !(lado > 0 && enPits(w))) l.push({ w, lat: lado * (barrera(M, w, lado) + 130), tipo: c > 0 ? 'curvaD' : 'curvaI', v: 0, esp: false, escala: 1 }); } d0 += largo; }
  // pits: letreros antes de la entrada, talleres a lo largo y llantas en la punta del muro
  for (const [ent, , sal] of M.pits) { for (const q of [3000, 2200, 1400]) l.push({ w: ent - q, lat: barrera(M, ent - q, 1) + 330, tipo: 'letreroPits', v: 0, esp: false, escala: 1 }); let n = 0; for (let w = ent + 620; w < sal - 500; w += 260) { n += 1; l.push({ w, lat: 2860, tipo: 'taller', v: n, esp: true, escala: 1 }); } l.push({ w: ent - 120, lat: 1980, tipo: 'llantas', v: 0, esp: false, escala: 1 }); }
  for (const [w, arco, dato] of ARCOS[M.id]) l.push({ w, lat: 0, arco, dato }); for (const w of (PUENTES[M.id] || []).flat()) l.push({ w, lat: 0, arco: 'torrePuente', dato: 0 });
  l.push({ w: 0, lat: 0, arco: 'meta', dato: 0 }); for (const [ent] of M.pits) l.push({ w: ent - 600, lat: 0, arco: 'pits', dato: 0 }); l.push({ w: curvas, lat: 0, arco: 'pits3', dato: 0 });
  l.sort((a, b) => a.w - b.w); LISTAS[M.id] = l; return l;
}
