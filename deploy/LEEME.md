# Migración de sio.com.co al hosting (cPanel · Colombia Hosting)

Estado de partida (revisado el 2026-12-30, solo lectura):
- El sitio actual es **WordPress** (LiteSpeed, PHP 7.4) y **todavía tiene spam inyectado** (texto de casino en polaco en el home). Por eso se **reemplaza limpio**, no se sube «encima».
- DNS en **GoDaddy** (`ns47/ns48.domaincontrol.com`), correo en **Google Workspace** (MX de Google), registro A → `190.8.176.86`. **No se toca el DNS ni el correo.**
- Hay un subdominio `tbg.sio.com.co` (The Bug Genie, soporte) que **no se debe tocar**.
- El sitio nuevo enlaza dos PDF que viven en el WordPress: `wp-content/uploads/2025/10/PO-SI-01-POLITICA-Y-OBJETIVOS-DEL-SGSI-3-1-2.pdf` (50 KB) y `…/SOLUCIONES_INTEGRALES_DE_OFICINA_27K_V2-1.pdf` (460 KB). Están en el pie de todas las páginas: hay que conservar esa carpeta.

## 1. Generar el paquete
```powershell
python deploy/package.py --destino mercadeo@sio.com.co --remitente formulario@sio.com.co
```
Crea `dist/` y `deploy/sio-sitio-produccion.zip` (páginas, `assets/`, `.htaccess`, `robots.txt`, `sitemap.xml`, `404.html`, `enviar.php`). `--destino` acepta varios correos separados por coma.

## 2. Antes de salir (bloqueadores)
1. **Correo del formulario.** El dominio tiene SPF `include:_spf.google.com ~all` y DMARC `p=reject`: el correo que `enviar.php` manda desde el servidor sería rechazado o iría a spam. Solución más simple: en GoDaddy → DNS, editar el TXT de SPF a `v=spf1 ip4:190.8.176.86 include:_spf.google.com ~all` (la IP es la del hosting; confirmarla en cPanel). Alternativa: enviar por SMTP de Google Workspace.
2. **Destinatario** del formulario y del CV (hoy `mercadeo@sio.com.co`, provisional) y **WhatsApp** (318 506 7331, sin confirmar).
3. **Habeas data (Ley 1581):** el formulario dice «Al enviar aceptas ser contactado…» pero no enlaza una política de tratamiento de datos.

## 3. Respaldo (obligatorio antes de tocar nada)
cPanel → **Backup** → *Descargar una copia completa de la cuenta* (o *Backup Wizard*). Guardarla fuera del hosting.

## 4. Probar el sitio nuevo sin tocar el actual
1. cPanel → **Administrador de archivos** → `public_html` → crear la carpeta `_nuevo`.
2. Subir `sio-sitio-produccion.zip` dentro de `_nuevo` y **Extraer**.
3. Abrir `https://sio.com.co/_nuevo/` y revisar páginas, imágenes y el formulario (el envío real lo prueba el correo que llegue).

## 5. Salir a producción
1. Mover **`wp-content/uploads/2025/10/`** (los 2 PDF) a una carpeta segura y devolverla después; o, si se prefiere, pedir que Claude los incorpore al sitio como `assets/docs/` (requiere descargarlos del sitio actual).
2. Eliminar **todo el WordPress** de `public_html` (`wp-admin`, `wp-includes`, `wp-content`, todos los `wp-*.php`, `index.php`, `.htaccess` viejo, etc.), **sin tocar** las carpetas de subdominios (p. ej. la de `tbg`), `cgi-bin`, `.well-known` ni `_nuevo`. Revisar también archivos `.php` extraños: el spam suele venir con puertas traseras.
3. Mover el contenido de `_nuevo` a `public_html` (incluido el `.htaccess`, que es un archivo oculto: activar «Mostrar archivos ocultos») y borrar `_nuevo`.
4. Devolver `wp-content/uploads/2025/10/` con sus 2 PDF.
5. **Cambiar todas las contraseñas** (cPanel, FTP, base de datos, correo del administrador) y eliminar la base de datos de WordPress tras confirmar el respaldo: la intrusión pudo entrar por ahí.

## 6. Verificación posterior
- `https://sio.com.co`, `http://`, `www.` → todos terminan en `https://sio.com.co/`.
- `/nosotros`, `/saman-hc`, `/contacto` abren sin `.html`; una ruta inexistente muestra la 404 del sitio.
- URLs viejas (`/compania/`, `/saman-hc-movil/`, `/gestion-documental/`…) redirigen con 301.
- El formulario llega al correo (y no a spam); `tbg.sio.com.co` sigue funcionando.
- Enviar `https://sio.com.co/sitemap.xml` a Google Search Console.
