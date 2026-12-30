<?php
/* SIO · recibe el formulario del sitio y lo envía por correo. Compatible con PHP 7.4 a 8.4 (sin avisos de
   funciones obsoletas en 8.1–8.4). Es el único archivo PHP del sitio: el resto es HTML, CSS y JS estáticos.
   package.py reemplaza __DESTINO__ y __REMITENTE__ al empaquetar. */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$DESTINO   = '__DESTINO__';    // uno o varios correos separados por coma
$REMITENTE = '__REMITENTE__';  // cuenta @sio.com.co del propio hosting

function responder($codigo, $datos)
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function limpiar($valor, $max, $multilinea = false)
{
    $valor = trim((string) $valor);
    $valor = (string) ($multilinea ? preg_replace("/\r\n?/", "\n", $valor) : preg_replace('/\s+/', ' ', $valor));
    $valor = (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $valor);
    // mbstring viene activo en casi todos los hosting; si faltara, se recorta por bytes en vez de fallar
    return function_exists('mb_substr') ? mb_substr($valor, 0, $max, 'UTF-8') : substr($valor, 0, $max);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    responder(405, ['ok' => false, 'error' => 'metodo']);
}

// Trampa anti-spam: los bots llenan este campo oculto; se les responde "ok" sin enviar nada.
if (!empty($_POST['web'])) {
    responder(200, ['ok' => true]);
}

// Solo se acepta el formulario enviado desde el propio sitio.
$origen = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
if ($origen !== '' && parse_url($origen, PHP_URL_HOST) !== ($_SERVER['HTTP_HOST'] ?? '')) {
    responder(403, ['ok' => false, 'error' => 'origen']);
}

$nombre      = limpiar($_POST['nombre'] ?? '', 120);
$institucion = limpiar($_POST['institucion'] ?? '', 160);
$correo      = limpiar($_POST['correo'] ?? '', 160);
$telefono    = limpiar($_POST['telefono'] ?? '', 40);
$interes     = limpiar($_POST['interes'] ?? '', 120);
$mensaje     = limpiar($_POST['mensaje'] ?? '', 2000, true);

if ($nombre === '' || $institucion === '' || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
    responder(422, ['ok' => false, 'error' => 'datos']);
}

// Límite por dirección IP: 5 envíos cada 15 minutos.
$ip      = $_SERVER['REMOTE_ADDR'] ?? '0';
$archivo = sys_get_temp_dir() . '/sio_form_' . md5($ip);
$ahora   = time();
$marcas  = [];
if (is_file($archivo)) {
    $previas = array_map('intval', explode(',', (string) @file_get_contents($archivo)));
    $marcas  = array_values(array_filter($previas, function ($t) use ($ahora) {
        return $t > $ahora - 900;
    }));
}
if (count($marcas) >= 5) {
    responder(429, ['ok' => false, 'error' => 'limite']);
}
$marcas[] = $ahora;
@file_put_contents($archivo, implode(',', $marcas), LOCK_EX);

$asunto = 'Nueva solicitud desde sio.com.co — ' . $nombre;
$cuerpo = "Nueva solicitud recibida desde el formulario de sio.com.co\n\n"
    . "Nombre: $nombre\n"
    . "Institución: $institucion\n"
    . "Correo: $correo\n"
    . 'Teléfono: ' . ($telefono !== '' ? $telefono : '—') . "\n"
    . 'Me interesa: ' . ($interes !== '' ? $interes : '—') . "\n\n"
    . "Mensaje:\n" . ($mensaje !== '' ? $mensaje : '(sin mensaje)') . "\n\n"
    . '— Enviado el ' . date('d/m/Y H:i') . ' (hora del servidor) desde la IP ' . $ip . "\n";

$cabeceras = implode("\r\n", [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'From: Sitio web SIO <' . $REMITENTE . '>',
    'Reply-To: ' . $correo,
    'X-Mailer: SIO-web',
]);

$enviado = mail($DESTINO, '=?UTF-8?B?' . base64_encode($asunto) . '?=', $cuerpo, $cabeceras, '-f' . $REMITENTE);

if (!$enviado) {
    responder(500, ['ok' => false, 'error' => 'envio']);
}
responder(200, ['ok' => true]);
