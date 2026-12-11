# Genesis

Salón arcade latino para celular y tableta: juegos HTML cortos, monedas semanales, moneda dorada diaria con reto grabado y Gran Tabla. Nombre de trabajo; el nombre público está pendiente.

## Ramas
- `main`: versión oficial. Solo se fusiona cuando Cristian lo confirma.
- Una rama por avance (`fase1-...`).

## Despliegue
- Vercel privado, equipo Home. Despliega con cada push; sirve de vista previa y respaldo.

## Estructura (fase 1)
- `index.html` + `comun/salon.js`: el salón con cuatro pestañas (Salón, Gran Tabla, Repeticiones, Perfil), por ancla (#salon, #tabla, #repeticiones, #perfil).
- `comun/maquina.js` + `comun/maquina.css`: motor común de las máquinas (jugar, repetir, clip de reels, reto y Gran Tabla).
- `juegos/catalogo.js`: lista de máquinas, reto del día (cambia de máquina cada día) y semana de las marcas.
- `juegos/motor.js`: simulación común (azar con semilla, validar entradas, simular).
- `juegos/<id>/sim.js` (reglas, sin seno ni coseno para que la repetición sea idéntica), `dibujo.js` e `index.html` (se genera con `node herramientas/paginas.mjs`).
- `api/`: `partida/iniciar` (semilla firmada), `partida/enviar` (el servidor repite la partida y guarda), `tabla`, `repeticion`, `cuenta`.
- `supabase/`: esquema de base de datos y reglas de acceso.

## Máquinas
| Máquina | Género | Control | Puntos |
|---|---|---|---|
| Fichas | Atrapar | izquierda / derecha | ficha +1, estrella +5; 3 piedras y se acaba |
| Salto | Corredor | un toque (doble salto en el aire) | obstáculo +1, moneda +3; un golpe y se acaba |
| Torre | Apilar | un toque | piso +1, exacto +3; tres exactos ensanchan |
| Meteoros | Disparos | izquierda / derecha, dispara sola | meteoro 1 / 3 / 5; 3 escudos |
| Ritmo | Ritmo | tres carriles | exacto +3, bien +1, por multiplicador hasta ×4; canción de 51 s |

Todas duran 90 s como máximo. Para agregar una: crear `juegos/<id>/sim.js` y `dibujo.js`, sumarla a `juegos/catalogo.js` y a `api/_lib/juegos.js`, y correr `node herramientas/paginas.mjs`.

## Pruebas
- `npm run probar`: simulaciones de todas las máquinas (repetición idéntica cuadro a cuadro), servidor y trampas.
- `JSDOM_DIR=… node pruebas/interfaz.test.js`: navegador simulado; juega cada máquina tocando sus botones, compara la repetición y recorre las pestañas.

## Sitio de niños
Se construye después, en otro dominio, recortando funciones y catálogo del sitio general: sin anuncios, sin foro ni tienda y sin texto libre.

## Fase 1
Arcade, monedas semanales, moneda dorada, repeticiones guardadas como acciones y Gran Tabla, primero para adultos. Se juega sin cuenta; el registro llega para competir o guardar. Perfil de niño sin texto libre.

## Arte
Paleta arcade propia, distinta del canal «Latinos juegan» y de los libros de Pixi. Neón violeta (elegida el 10 dic 2026): fondo #2A1A4A, panel #5B3A8C, magenta #FF3DCB, cian #2EE6E6, lima #7CFF4F, naranja #FF8A1F, texto #F3EAFF. Todo vive en variables de `comun/estilo.css`.

## Secretos
Nunca subir claves ni archivos `.env`. Las claves de Supabase viven en las variables de entorno de Vercel.

## Base de datos (Supabase)
- Conectada desde el Marketplace de Vercel el 11 dic 2026 (plan gratis, región Washington iad1). Vista previa y versión oficial comparten la misma base.
- Tablas: `perfiles`, `monedas`, `retos` (reto del día), `marcas` (mejor partida de la semana por cuenta y máquina), `anuncios_config`. El esquema vive en `supabase/esquema.sql` y se puede volver a aplicar sin romper nada.
- Cuentas: `api/cuenta` (crear, entrar, renovar, yo). La cuenta se crea confirmada, sin correo de verificación; antes de abrir al público conviene activar la verificación por correo.
- La Gran Tabla solo muestra cuentas: el reto del día (una moneda dorada por cuenta y día) y las marcas de la semana de cada máquina. Cada fila tiene su repetición.
