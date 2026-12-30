#!/usr/bin/env python3
"""
SIO · empaqueta el sitio para el hosting (cPanel / LiteSpeed).

Uso:   python deploy/package.py [--destino correo1,correo2] [--remitente formulario@sio.com.co]

1. Regenera las páginas (build.py).
2. Arma dist/ con las páginas, assets/, .htaccess, robots.txt, sitemap.xml, 404.html y enviar.php.
   - Añade canonical y Open Graph a cada página (el sitio de pruebas en GitHub Pages queda igual).
   - Conecta los formularios a enviar.php (con trampa anti-spam) y deja 404.html con rutas absolutas.
3. Genera deploy/sio-sitio-produccion.zip, listo para subir a public_html.
"""
import argparse
import datetime
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DIST = os.path.join(ROOT, 'dist')
ZIP = os.path.join(HERE, 'sio-sitio-produccion.zip')
DOMINIO = 'sio.com.co'
BASE = f'https://{DOMINIO}'

# URLs del WordPress anterior -> página equivalente del sitio nuevo (301, conserva el posicionamiento)
REDIRECCIONES = [
    (r'^wp-content/uploads/2025/10/(.+\.pdf)$', '/assets/docs/$1'),  # los 2 PDF ahora viven dentro del sitio nuevo
    (r'^compania/?$', '/nosotros'),
    (r'^politica-de-sgsi/?$', '/nosotros'),
    (r'^saman-hc-movil/?$', '/saman-hc#hc-movil'),
    (r'^(servicios-publicos|gobierno-de-datos|gestion-documental|gestion-de-informacion|suministro-tecnologicos|centro-de-negocio)/?$', '/soluciones'),
    (r'^contact/?$', '/contacto'),
    (r'^(team|services|blog|sample-page|pagina-ejemplo)/?$', '/'),
    (r'^[0-9]{4}/[0-9]{2}/[0-9]{2}/.+$', '/'),
    (r'^(wp-sitemap.*\.xml|sitemap_index\.xml)$', '/sitemap.xml'),
    (r'^(category|tag|author|feed|comments)(/.*)?$', '/'),
]

SOLO_DOMINIO = f'RewriteCond %{{HTTP_HOST}} ^(www\\.)?{re.escape(DOMINIO)}$ [NC]'


def htaccess():
    redir = '\n'.join(
        f'{SOLO_DOMINIO}\nRewriteRule {patron} {destino} [R=301,NE,L]' for patron, destino in REDIRECCIONES)
    return f'''# SIO · sitio estático en cPanel (LiteSpeed lee estas reglas igual que Apache).
# Las redirecciones solo afectan a {DOMINIO}: los subdominios (p. ej. tbg.{DOMINIO}) no se tocan.

Options -Indexes
DirectoryIndex index.html index.php
ErrorDocument 404 /404.html

<IfModule mod_rewrite.c>
RewriteEngine On

# 1) www -> dominio sin www, siempre por https (se respeta /.well-known para el SSL automático)
RewriteCond %{{HTTP_HOST}} ^www\\.{re.escape(DOMINIO)}$ [NC]
RewriteCond %{{REQUEST_URI}} !^/\\.well-known/
RewriteRule ^ {BASE}%{{REQUEST_URI}} [R=301,L]

# 2) http -> https
RewriteCond %{{HTTP_HOST}} ^{re.escape(DOMINIO)}$ [NC]
RewriteCond %{{HTTPS}} !=on
RewriteCond %{{HTTP:X-Forwarded-Proto}} !https
RewriteCond %{{REQUEST_URI}} !^/\\.well-known/
RewriteRule ^ {BASE}%{{REQUEST_URI}} [R=301,L]

# 3) URLs del WordPress anterior -> página equivalente
{redir}

# 4) Sin barra final (las páginas usan rutas relativas): /contacto/ -> /contacto
{SOLO_DOMINIO}
RewriteCond %{{REQUEST_FILENAME}} !-d
RewriteRule ^(.+)/$ /$1 [R=301,L]

# 5) /index.html y /pagina.html -> URL limpia
{SOLO_DOMINIO}
RewriteCond %{{THE_REQUEST}} \\s/index\\.html[\\s?] [NC]
RewriteRule ^ / [R=301,L]
{SOLO_DOMINIO}
RewriteCond %{{THE_REQUEST}} \\s/([A-Za-z0-9-]+)\\.html[\\s?] [NC]
RewriteRule ^ /%1 [R=301,L]

# 6) /pagina -> pagina.html (sirve la página sin mostrar la extensión)
RewriteCond %{{REQUEST_FILENAME}} !-f
RewriteCond %{{REQUEST_FILENAME}} !-d
RewriteCond %{{REQUEST_FILENAME}}.html -f
RewriteRule ^([A-Za-z0-9-]+)$ $1.html [L]
</IfModule>

<IfModule mod_headers.c>
Header always set X-Content-Type-Options "nosniff"
Header always set X-Frame-Options "SAMEORIGIN"
Header always set Referrer-Policy "strict-origin-when-cross-origin"
Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
# Cuando el sitio esté estable con https, se puede activar HSTS:
# Header always set Strict-Transport-Security "max-age=31536000"
</IfModule>

<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css application/javascript image/svg+xml application/json text/xml application/xml
</IfModule>

<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType text/html "access plus 0 seconds"
ExpiresByType text/css "access plus 7 days"
ExpiresByType application/javascript "access plus 7 days"
ExpiresByType text/javascript "access plus 7 days"
ExpiresByType image/webp "access plus 30 days"
ExpiresByType image/png "access plus 30 days"
ExpiresByType image/jpeg "access plus 30 days"
ExpiresByType image/svg+xml "access plus 30 days"
ExpiresByType image/x-icon "access plus 30 days"
ExpiresByType font/woff2 "access plus 1 year"
ExpiresByType application/pdf "access plus 7 days"
</IfModule>
'''


def parse():
    p = argparse.ArgumentParser()
    p.add_argument('--destino', default='mercadeo@sio.com.co', help='correo(s) que reciben el formulario, separados por coma')
    p.add_argument('--remitente', default=f'formulario@{DOMINIO}', help='remitente del correo (una cuenta @sio.com.co)')
    return p.parse_args()


def slug_de(nombre):
    return '' if nombre == 'index.html' else nombre[:-5]


def inyectar_head(html, nombre):
    url = f'{BASE}/{slug_de(nombre)}'
    titulo = re.search(r'<title>(.*?)</title>', html, re.S).group(1)
    desc = re.search(r'<meta name="description" content="(.*?)">', html, re.S).group(1)
    extra = (f'<link rel="canonical" href="{url}">\n'
             f'<meta property="og:type" content="website">\n<meta property="og:locale" content="es_CO">\n'
             f'<meta property="og:site_name" content="SIO · Soluciones Integrales de Oficina">\n'
             f'<meta property="og:title" content="{titulo}">\n<meta property="og:description" content="{desc}">\n'
             f'<meta property="og:url" content="{url}">\n')
    if nombre == '404.html':
        extra = '<meta name="robots" content="noindex">\n'
    if nombre == 'index.html':
        ld = {
            '@context': 'https://schema.org', '@type': 'Organization',
            'name': 'Soluciones Integrales de Oficina S.A.S.', 'alternateName': 'SIO', 'url': BASE + '/',
            'logo': BASE + '/assets/img/favicon-192.png', 'telephone': '+57 300 677 0106', 'taxID': '800157786-7',
            'address': {'@type': 'PostalAddress', 'streetAddress': 'Calle 22 Norte # 3N-15, piso 4, Edificio Centro Empresarial Versalles, barrio San Vicente',
                        'addressLocality': 'Cali', 'addressCountry': 'CO'},
        }
        extra += '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>\n'
    return html.replace('<meta name="theme-color"', extra + '<meta name="theme-color"', 1)


TRAMPA = ('<div aria-hidden="true" style="position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden">'
          '<label>No llenar este campo<input type="text" name="web" tabindex="-1" autocomplete="off"></label></div>')


def conectar_formularios(html):
    def fix(m):
        tag = m.group(1)
        return tag.replace('data-form', 'data-form data-endpoint="enviar.php"', 1) + TRAMPA
    return re.sub(r'(<form class="form-card"[^>]*data-form[^>]*>)', fix, html)


def rutas_absolutas(html):
    """404.html se sirve en cualquier ruta: los enlaces relativos se vuelven absolutos."""
    def fix(m):
        attr, url = m.group(1), m.group(2)
        if re.match(r'(https?:|mailto:|tel:|data:|javascript:|//|/|#)', url):
            return m.group(0)
        return f'{attr}="/{"" if url == "./" else url}"'
    return re.sub(r'\b(href|src)="([^"]*)"', fix, html)


def sitemap(paginas):
    hoy = datetime.date.today().isoformat()
    filas = ''.join(f'  <url><loc>{BASE}/{slug_de(p)}</loc><lastmod>{hoy}</lastmod></url>\n' for p in paginas)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{filas}</urlset>\n'


def main():
    a = parse()
    subprocess.run([sys.executable, '-I', '-X', 'utf8', os.path.join(ROOT, 'build.py')], check=True, stdout=subprocess.DEVNULL)
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)

    paginas = sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT, '*.html')))
    for nombre in paginas:
        with open(os.path.join(ROOT, nombre), encoding='utf-8') as f:
            html = f.read()
        html = inyectar_head(html, nombre)
        html = conectar_formularios(html)
        if nombre == '404.html':
            html = rutas_absolutas(html)
        with open(os.path.join(DIST, nombre), 'w', encoding='utf-8', newline='\n') as f:
            f.write(html)
    shutil.copytree(os.path.join(ROOT, 'assets'), os.path.join(DIST, 'assets'))

    with open(os.path.join(HERE, 'enviar.php'), encoding='utf-8') as f:
        php = f.read().replace('__DESTINO__', a.destino).replace('__REMITENTE__', a.remitente)
    for nombre, contenido in (
        ('enviar.php', php),
        ('.htaccess', htaccess()),
        ('robots.txt', f'User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n'),
        ('sitemap.xml', sitemap([p for p in paginas if p != '404.html'])),
    ):
        with open(os.path.join(DIST, nombre), 'w', encoding='utf-8', newline='\n') as f:
            f.write(contenido)

    if os.path.exists(ZIP):
        os.remove(ZIP)
    n = 0
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
        for base, _, files in os.walk(DIST):
            for fn in files:
                full = os.path.join(base, fn)
                z.write(full, os.path.relpath(full, DIST).replace(os.sep, '/'))
                n += 1
    print(f'dist/: {len(paginas)} páginas · {n} archivos en el zip · {os.path.getsize(ZIP) / 1e6:.1f} MB')
    print(f'formulario -> {a.destino} (remitente {a.remitente})')
    print(ZIP)


if __name__ == '__main__':
    main()
