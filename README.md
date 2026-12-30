# SIO · Rediseño del sitio — v1

Sitio estático (HTML + CSS + JS vanilla) generado con un script de Python sin dependencias.

```
build.py                 ← genera todas las páginas (python build.py)
src/partials/            ← sprite de íconos, barra superior, header (menú) y footer compartidos
src/pages/index.html     ← contenido de la home
assets/css, assets/js    ← estilos y comportamiento
assets/img/              ← logos (SVG en alta), clientes, banners (hero/), fondos de cards (bg/), capturas reales (shots/) y sellos (cert/)
*.html (raíz)            ← páginas generadas; se versionan para que GitHub Pages las sirva tal cual
```

## Páginas
| Menú | Páginas |
|---|---|
| Inicio | `index.html` |
| Soluciones | `soluciones.html`, `saman-solution`, `saman-hc`, `saman-fca`, `saman-hcm`, `saman-soft`, `health-sq`, `saman-rips` |
| Nosotros | `nosotros.html` |
| Trabaja con nosotros | `trabaja-con-nosotros.html` (vacantes: lista `VACANTES` en `build.py`) |
| Soporte | `soporte.html` (canal por software; el ticket es externo: `https://tbg.sio.com.co/login`) |
| Contacto | `contacto.html` |

## Flujo de trabajo
1. Editar el contenido en `build.py` (páginas internas) o en `src/` (home y componentes compartidos).
2. Ejecutar `python build.py` para regenerar los `.html`.
3. Probar en local: `npx http-server . -p 5180 -c-1`.

> El menú, el footer y el sprite se editan una sola vez en `src/partials/` y se propagan a todas las páginas.

> **URLs limpias:** los enlaces internos se generan sin `.html` (`/saman-rips`, `/soporte`; la home es `./`). GitHub Pages y `http-server` sirven `nombre.html` en `/nombre` por sí solos. Si el sitio se mueve a Apache/Nginx hace falta una regla de reescritura (p. ej. `.htaccess` con `RewriteCond %{REQUEST_FILENAME}.html -f`).

## Marca (extraída del sitio actual)
| Token | Valor | Origen |
|---|---|---|
| `--yellow` | `#F4D53B` | color global del sitio (swoosh del logo) |
| `--blue` | `#1C4593` | azul del logo / titulares |
| `--navy` | `#092862` | azul oscuro del sitio |
| `--ink` | `#00102E` | fondo oscuro del tema |
| Subsistemas | `#17998A #7B3A8F #0F4C7A #63C3CC #F59E1B #EB5757` | diagrama original de SAMAN SOLUTION |

Tipografía: el sitio actual usa Montserrat. La propuesta usa **Plus Jakarta Sans** (display) + **Inter** (texto) + **JetBrains Mono** (pills) para lograr el look de la plantilla de referencia. Se cambia en una línea (`--font-display`).

## Estructura / jerarquía
Inicio → Soluciones (mega-menú) → Nosotros → Trabaja con nosotros → **Soporte** (página interna con enlace al ticket) → Contacto.
Peso visual: SAMAN SOLUTION (la suite que integra todos los aplicativos: panel oscuro a pantalla completa + hub interactivo) > Saman HC / FCA / HCM / Soft / Health SQ / Saman RIPS (cuadrícula de 6, cada uno con su landing). Los servicios BPO y de datos (gestión documental, gestión de información, suministros, servicios públicos, gobierno de datos, centro de negocios) se retiraron: el cliente indicó que ya no se ofrecen.

## Material del cliente (carpeta Drive "VENTANAS")
- **Datos de la empresa** (docs INFORMACIÓN): Edificio Centro Empresarial Versalles, Calle 22 Norte # 3N–15, piso 4, barrio San Vicente (Cali) · Tel. 300 677 0106 · mercadeo@sio.com.co. Ya aplicados en footer, home y contacto.
- **Logos en alta** (RECURSOS): `.ai` convertidos a SVG (`logo-sio.svg`, `logo-sio-white.svg`, `logo-saman-solution.svg`); favicons regenerados desde el PNG @4x; `assets/img/cert/` con ISO 27001 Bureau Veritas, Oracle Partner, Oracle Cloud Infrastructure, DIAN y el reconocimiento IHCE del Ministerio de Salud.
- **Pantallazos reales** (SOLUCIONES): Saman RIPS → `assets/img/shots/rips-*.jpg`; Health SQ → `assets/img/shots/hsq-*` (hero, recorrido por 3 pantallas y explorador de 9 módulos con recortes del menú). Saman Soft → `assets/img/shots/soft-*.jpg`; SAMAN HC y SAMAN FCA (sacados de sus videos) → `hc-*.jpg`, `fca-*.jpg` y recortes de menú `fca-menu-*.png`, en la página de SAMAN SOLUTION. En capturas y fotogramas se difuminaron nombres de personas y números de documento. Los videos (60 MB y 4 de FCA) no se publicaron por peso. SAMAN HCM (correcciones del cliente, 2026-11-18) se arma con fotogramas del video de SAMAN FCA de la carpeta SAMAN HCM del Drive: hoja de vida del empleado (`hcm-hv-*.jpg`, formularios vacíos) y recortes del menú de nómina (`hcm-menu-*.png`, con difuminado de los módulos que no son de HCM), más `hcm-suite.jpg` para el explorador de la suite. Health SQ suma el módulo PAMEC (`hsq-menu-pamec.png`). No se usó la pantalla de inicio de sesión de Health SQ porque muestra el logo de un cliente (Comfandi).
- **Soporte** (doc INFORMACIÓN): The Bug Genie atiende a Saman RIPS, Health SQ, SAMAN HC, SAMAN HCM y SAMAN FCA. **Pendiente:** aplicativo de soporte para Saman Soft (se muestra como "Próximamente").
- **Home:** el monitor del hero muestra una pantalla real de SAMAN HC (`assets/img/shots/home-hero.webp`, fotograma del video escalado 2x y afinado para pantallas retina); ya no hay mockup de ejemplo.
- **PDF "pared lateral"**: panel "Tecnología que respalda tu operación" reconstruido en `nosotros.html`.

## WhatsApp flotante
Botón fijo abajo a la derecha en todas las páginas (`src/partials/footer.html`, estilos `.wa-float`): círculo amarillo con el ícono sobre píldora azul corporativa, anillo pulsante y etiqueta "¿Hablamos?" que se abre al pasar el mouse y unos segundos al cargar. Enlaza a `https://wa.me/573185067331` con un mensaje inicial; cambiar el número/mensaje en esa línea del partial.

## Correcciones del cliente, vol. 2 (2026-11-26)
- **Subsistemas de SAMAN SOLUTION** (infografía del cliente): Asistencial → SAMAN HC; Administrativo, financiero y contable → SAMAN FCA; Documentos electrónicos → Saman Soft; RIPS y RDA → Saman RIPS/RDA; Calidad en salud → Health SQ; Talento humano → SAMAN HCM. Actualizados el hub de la home (y de SAMAN SOLUTION) con el logo de cada aplicativo y su enlace, las tarjetas «Todo lo que cubre cada subsistema» (con logos), las cifras, la FAQ y los textos de Soluciones y Nosotros. Ya no existen los subsistemas «Comercial» ni «Análisis y reportes».
- **Saman RIPS/RDA**: nuevo nombre y logo (`logo-saman-rips.png`, del Drive «Recurso 2.png»); el logo es más cuadrado y tiene reglas de alto propias en CSS. La landing menciona el RDA solo en texto: no hay pantallas del RDA dentro de Saman RIPS/RDA (las de RDA que hay son de SAMAN HC).
- **Soporte en el menú**: sin recuadro, solo el punto verde (también en el menú móvil); al estar en la página toma la píldora amarilla como las demás.
- **SAMAN HC móvil**: sección `#hc-movil` en `saman-hc` con un recorrido dentro de un celular (`phone_tour()` en build.py, estilos `.tour.is-phone`). Pantallas `hc-movil-*.jpg` sacadas de los 4 videos de la carpeta «SAMAN HC MÓVIL» del Drive: solo pantallas sin datos de pacientes (menú, evolución SOAP, orden médica, monitoreo hemodinámico, resultados clínicos) y se retiró el control flotante de la grabadora de pantalla. Los videos traen censos con nombres de pacientes y médicos: no se usaron.
- **Nosotros**: el bloque «Tecnología que respalda tu operación» pasó justo debajo del hero.

## Asistente virtual de SAMAN HC (2026-11-26)
- Sección `#asistente-virtual` en `saman-hc` (después de SAMAN HC móvil): chatbot **en desarrollo** para que los pacientes consulten sus citas y sus órdenes médicas. `chatbot_section()` / `chatbot_demo()` en build.py, estilos `.cb-*`, lógica `[data-chatbot]` en main.js.
- La ventana de chat es una **demostración ilustrativa con datos ficticios**: se anima sola al verla (saludo → validación de identidad → próxima cita → órdenes) y luego deja probar las consultas de ejemplo; el botón de la cabecera la repite. Los guiones están en `<template data-step>` dentro de `chatbot_demo()`; las fechas se calculan desde el día de visita (siempre días hábiles), para que nunca se vean vencidas. Con «movimiento reducido» se muestra sin animación.
- «Estado del proyecto»: Concepto (listo) → Desarrollo (en curso) → Lanzamiento (próximamente).

## Producción (migración a cPanel)
- Paquete listo para subir: `python deploy/package.py` → `deploy/sio-sitio-produccion.zip` (con `.htaccess`, redirecciones 301 desde las URLs del WordPress anterior, `robots.txt`, `sitemap.xml`, `404.html`, canonical/Open Graph y `enviar.php` para los formularios). Guía paso a paso y bloqueadores: `deploy/LEEME.md`.
- Los formularios usan `data-endpoint="enviar.php"` solo en el paquete de producción; en GitHub Pages siguen como maqueta.

## Pendientes de validar con SIO
- Asistente virtual de SAMAN HC: canal (web, WhatsApp, app), nombre del asistente, fecha estimada de lanzamiento y si la validación de identidad y los estados de las órdenes que muestra la demo corresponden a lo que se está construyendo.
- WhatsApp: `+57 318 506 7331` (dato del sitio anterior; el doc nuevo solo trae el teléfono 300 677 0106).
- SAMAN HC / HCM / FCA: por los logos y pantallas son Historia Clínica, Sistemas de gestión de recursos humanos y Financiero-Contable-Administrativo; confirmar si tendrán página propia (el cliente confirmó que tienen landing independiente: `saman-hc`, `saman-fca`, `saman-hcm`; la interna de SAMAN SOLUTION es la suite: explorador con la pantalla y la información de cada Saman; HCM ya tiene recorrido y explorador de nómina con pantallas reales del video de FCA).
- Saman Soft → pestaña «Documento soporte» reutiliza la captura de Documentos con movimiento: falta la captura de la ventana propia. La home aún dice «10 años de conservación documental» (dato del doc INFORMACIÓN) mientras Soft ahora dice «según la vigencia del contrato»: confirmar.
- Trabaja con nosotros: no hay vacantes cargadas (muestra "Por ahora no tenemos vacantes") y el correo de hojas de vida es `mercadeo@sio.com.co`; confirmar el de talento humano.
- Mockup del producto: es ilustrativo (datos de ejemplo). Reemplazar por capturas reales de SAMAN SOLUTION.
- Logos de clientes: recortados de una imagen de 1024 px; pedir originales vectoriales/alta resolución.
- Formulario: solo maqueta (sin backend).
- Algunos clientes con alt genérico ("Logo de cliente") por logos poco legibles.
