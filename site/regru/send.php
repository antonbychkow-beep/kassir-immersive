<?php
// Приём заявок с сайта: отправляет письмо на почту отдела продаж.
// Лежит в корне сайта рядом с index.html, форма шлёт JSON на /send.php.
declare(strict_types=1);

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

$headers = [
  'From' => FROM,
  'Content-Type' => 'text/plain; charset=UTF-8',
  'MIME-Version' => '1.0',
  'X-Mailer' => 'kassir-form',
];
$ok = mail(TO, '=?UTF-8?B?' . base64_encode(SUBJECT) . '?=', $body, $headers);

if ($ok) { @touch($lock); out(200, ['ok' => true]); }
out(500, ['ok' => false]);
