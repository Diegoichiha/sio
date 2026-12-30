# Migración de sio.com.co al hosting (cPanel · Colombia Hosting)

Estado de partida (revisado el 2026-12-30, solo lectura):
- El sitio actual es **WordPress** (LiteSpeed, PHP 7.4) y **todavía tiene spam inyectado** (texto de casino en polaco en el home). Por eso se **reemplaza limpio**, no se sube «encima».
- DNS en **GoDaddy** (`ns47/ns48.domaincontrol.com`), correo en **Google Workspace** (MX de Google), registro A → `190.8.176.86`. **No se toca el DNS ni el correo.**
- Hay un subdominio `tbg.sio.com.co` (The Bug Genie, soporte) que **no se debe tocar**.
- Los dos PDF del pie (política del SGSI y certificado ISO/IEC 27001) ya viven **dentro del sitio nuevo** (`assets/docs/`): no queda nada que conservar del WordPress. Las direcciones viejas de esos PDF (`/wp-content/uploads/2025/10/…`) redirigen a las nuevas.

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
1. Asegurarse de tener el **respaldo** del paso 3 (después de borrar no hay vuelta atrás).
2. Eliminar **todo el WordPress** de `public_html` (`wp-admin`, `wp-includes`, `wp-content`, todos los `wp-*.php`, `index.php`, `.htaccess` viejo, etc.; no se conserva nada), **sin tocar** las carpetas de subdominios (p. ej. la de `tbg`), `cgi-bin`, `.well-known` ni `_nuevo`. Revisar también archivos `.php` extraños: el spam suele venir con puertas traseras.
3. Mover el contenido de `_nuevo` a `public_html` (incluido el `.htaccess`, que es un archivo oculto: activar «Mostrar archivos ocultos») y borrar `_nuevo`.
4. **Versión de PHP (8.2 o superior).** El sitio es estático; solo `enviar.php` usa PHP y está probado por lectura para 7.4–8.4. Al reemplazar el `.htaccess` viejo se pierde el bloque que cPanel escribe para elegir la versión, así que: cPanel → **MultiPHP Manager** → marcar `sio.com.co` → elegir **PHP 8.2 o 8.3** → *Aplicar* (cPanel vuelve a escribir ese bloque en el `.htaccess`). Luego, en **Seleccionar versión de PHP / Extensiones**, comprobar que `mbstring` esté activa (lo está por defecto).
5. **Cambiar todas las contraseñas** (cPanel, FTP, base de datos, correo del administrador) y eliminar la base de datos de WordPress tras confirmar el respaldo: la intrusión pudo entrar por ahí.

## 6. Verificación posterior
- `https://sio.com.co`, `http://`, `www.` → todos terminan en `https://sio.com.co/`.
- `/nosotros`, `/saman-hc`, `/contacto` abren sin `.html`; una ruta inexistente muestra la 404 del sitio.
- URLs viejas (`/compania/`, `/saman-hc-movil/`, `/gestion-documental/`…) redirigen con 301.
- El formulario llega al correo (y no a spam); `tbg.sio.com.co` sigue funcionando.
- Enviar `https://sio.com.co/sitemap.xml` a Google Search Console.
