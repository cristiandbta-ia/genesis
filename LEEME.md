# Genesis

Salón arcade latino para celular y tableta: juegos HTML cortos, monedas semanales, moneda dorada diaria con reto grabado y Gran Tabla. Nombre de trabajo; el nombre público está pendiente.

## Ramas
- `main`: versión oficial. Solo se fusiona cuando Cristian lo confirma.
- Una rama por avance (`fase1-...`).

## Despliegue
- Vercel privado, equipo Home. Despliega con cada push; sirve de vista previa y respaldo.

## Estructura (fase 1)
- `sitio/`: sitio general (adultos).
- `ninos/`: sitio de niños, sin foro, tienda, subidas ni anuncios. El código de anuncios no existe aquí.
- `supabase/`: esquema de base de datos y reglas de acceso.
- `juegos/`: máquinas del salón (juegos HTML).

## Fase 1
Arcade, monedas semanales, moneda dorada, repeticiones guardadas como acciones, Gran Tabla y perfil de niño cerrado. Se juega sin cuenta; el registro llega para competir o guardar. Perfil de niño sin texto libre.

## Arte
Paleta arcade propia, distinta del canal «Latinos juegan» y de los libros de Pixi. Pendiente de elegir entre tres propuestas.

## Secretos
Nunca subir claves ni archivos `.env`. Las claves de Supabase viven en las variables de entorno de Vercel.
