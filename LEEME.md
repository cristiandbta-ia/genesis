# Genesis

Salón arcade latino para celular y tableta: juegos HTML cortos, monedas semanales, moneda dorada diaria con reto grabado y Gran Tabla. Nombre de trabajo; el nombre público está pendiente.

## Ramas
- `main`: versión oficial. Solo se fusiona cuando Cristian lo confirma.
- Una rama por avance (`fase1-...`).

## Despliegue
- Vercel privado, equipo Home. Despliega con cada push; sirve de vista previa y respaldo.

## Estructura (fase 1)
- Raíz (`index.html`, `comun/`, `config/`, `api/`): sitio general para adultos.
- `supabase/`: esquema de base de datos y reglas de acceso.
- `juegos/`: máquinas del salón (juegos HTML).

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
- Tablas: `perfiles`, `monedas`, `retos` (Gran Tabla), `anuncios_config`. El esquema vive en `supabase/esquema.sql` y se puede volver a aplicar sin romper nada.
- Cuentas: `api/cuenta` (crear, entrar, renovar, yo). La cuenta se crea confirmada, sin correo de verificación; antes de abrir al público conviene activar la verificación por correo.
- La Gran Tabla solo muestra retos de cuentas: una moneda dorada por cuenta y día.
