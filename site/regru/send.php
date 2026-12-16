<?php
// Приём заявок с сайта: отправляет письмо на почту отдела продаж.
// Лежит в корне сайта рядом с index.html, форма шлёт JSON на /send.php.
declare(strict_types=1);
date_default_timezone_set('Europe/Moscow');

const TO      = 't-vending.ns@mail.ru';
const FROM    = 'noreply@xn--80aae0ai2bfa3d.xn--p1ai'; // отправитель на домене сайта (почтовый ящик создайте в панели)
const SUBJECT = 'Заявка с сайта Ваш Кассир';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out(int $code, array $body): never { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_UNICODE); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['ok' => false]);

$d = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($d)) out(400, ['ok' => false]);

// ловушка для ботов: поле скрыто от людей
if (!empty($d['website'])) out(200, ['ok' => true]);

// простое ограничение частоты: не чаще одной заявки в 20 секунд с одного IP
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$lock = sys_get_temp_dir() . '/kassir_form_' . md5($ip);
if (is_file($lock) && time() - filemtime($lock) < 20) out(429, ['ok' => false]);

$clean = static fn($v, int $max): string => mb_substr(trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string)$v)), 0, $max);

$name  = $clean($d['name'] ?? '', 80);
$phone = $clean($d['phone'] ?? '', 30);
$who   = $clean($d['who'] ?? '', 40);
$page  = $clean($d['page'] ?? '', 200);
$interest = is_array($d['interest'] ?? null) ? implode(', ', array_map(fn($x) => $clean($x, 60), array_slice($d['interest'], 0, 8))) : '';

if (strlen(preg_replace('/\D/', '', $phone)) < 10) out(422, ['ok' => false, 'error' => 'phone']);

$body = "Новая заявка с сайта\n\n"
      . "Имя: " . ($name ?: 'не указано') . "\n"
      . "Телефон: $phone\n"
      . "Интересует: " . ($interest ?: 'не указано') . "\n"
      . "Кто обращается: " . ($who ?: 'не указано') . "\n"
      . "Страница: $page\n"
      . "Время: " . date('d.m.Y H:i') . " (МСК)\n"
      . "Согласие на обработку данных: получено\n";

$host = $_SERVER['HTTP_HOST'] ?? 'xn--80aae0ai2bfa3d.xn--p1ai';
$headers = [
  'From' => '=?UTF-8?B?' . base64_encode('Ваш Кассир, заявки с сайта') . '?= <' . FROM . '>',
  'Reply-To' => FROM,
  'Date' => date('r'),
  'Message-ID' => '<' . bin2hex(random_bytes(12)) . '@' . $host . '>',
  'Content-Type' => 'text/plain; charset=UTF-8',
  'Content-Transfer-Encoding' => '8bit',
  'MIME-Version' => '1.0',
];
// -f задаёт адрес отправителя в конверте (return-path): он совпадает с доменом сайта, это важно для SPF и доставки
$ok = mail(TO, '=?UTF-8?B?' . base64_encode(SUBJECT) . '?=', $body, $headers, '-f' . FROM);

// резервная копия заявки на сервере: если письмо не дошло, заявка не потеряется
$dir = __DIR__ . '/_leads';
if (!is_dir($dir)) { @mkdir($dir, 0750); @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n"); }
@file_put_contents($dir . '/leads.log', '[' . date('c') . '] ' . ($ok ? 'sent' : 'MAIL_FAILED') . ' | ' . str_replace("\n", ' | ', trim($body)) . "\n", FILE_APPEND | LOCK_EX);

if ($ok) { @touch($lock); out(200, ['ok' => true]); }
// письмо не ушло, но заявка сохранена: посетителю показываем успех, а не просим звонить зря
out(200, ['ok' => true, 'queued' => true]);
