<?php
/* QriousArt: AJ's sign-in. The only code that runs on the server (Clive said yes on 8 Dec 2026).
 *
 * It does these things and nothing else:
 *   GET  ?a=ping     says the server runs this code (the upload's live check reads it)
 *   GET  ?a=state    is a password chosen yet, is this device signed in, which pieces are hidden
 *   POST ?a=setup    the very first time only: choose AJ's password, and sign in
 *   POST ?a=signin   sign in with the password
 *   POST ?a=signout  sign out on this device
 *   POST ?a=hide     hide one of AJ's published pieces (signed in only)
 *   POST ?a=show     show it again (signed in only)
 *   POST ?a=friendword  set or change the friend word for wishes (signed in only); an empty word closes wishes
 *   POST ?a=wish     anyone who knows the friend word sends a wish (8 Dec 2026, Clive's yes)
 *
 * There is one account, AJ's. Nobody can sign up. A visitor never gets a cookie: only signing in sets one,
 * and the browser only ever sends it back to this folder (api/), never to the pages.
 * Five wrong passwords in a row pause the sign-in for 15 minutes.
 *
 * What it keeps, in a private folder beside the site's own folder where the server allows it
 * (qriousart-private), otherwise in api/private/, which nobody can open from a browser:
 *   password.php  the password, scrambled one way (password_hash): the password itself is never kept
 *   signins.php   the sign-ins in use, scrambled, each with the day it runs out (30 days)
 *   tries.php     the times of recent wrong passwords, for the pause
 *   hidden.php    the hidden pieces
 * Each file starts with a line that makes the server show nothing if someone asks for it by its address.
 * It also writes one public file beside this one, hidden.json: the list every visitor's page reads, so a
 * hidden piece is left out for everyone. That file is the server's own and is never in the project.
 *
 *
 * WISHES. A wish is a sentence or two from AJ or a friend: what QriousArt should have next. It needs the friend
 * word, which AJ chooses and tells her friends. Nothing about the sender is asked or kept: no name, no address,
 * no cookie, not even where it came from. Each wish waits as its own file in api/private/wishes/ (shut to
 * browsers), until GitHub collects it every hour (.github/workflows/wishes.yml, by the upload's own login),
 * turns it into a to-do card in Clive's PRIVATE project qrious-art-wishes, and deletes it here.
 * A wish is never shown on the site and never goes into this public project.
 * Limits: 3 to 300 characters, no web addresses, 30 wishes an hour across the whole site, 200 waiting at most,
 * and ten wrong friend words in 15 minutes rest the wish box for 15 minutes.
 *
 * A forgotten password: in 20i's File Manager, delete password.php and signins.php from the private folder.
 * The next visit to the sign-in page asks for a new password. Hidden pieces stay hidden.
 */
declare(strict_types=1);

const COOKIE = 'qa_aj';
const DAYS = 30;        // a sign-in lasts this long on a device
const MAX_TRIES = 5;    // wrong passwords before the pause
const PAUSE = 900;      // the pause, in seconds (15 minutes)
const MIN_LEN = 8;      // the shortest password
const MAX_LEN = 200;
const KINDS = ['art', 'paper'];
const MAX_HIDDEN = 1000;
const WISH_MIN = 3;
const WISH_MAX = 300;
const WISHES_AN_HOUR = 30;
const WISHES_WAITING = 200;
const WORD_TRIES = 10;  // wrong friend words before the wish box rests

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function out(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}

// ---------------------------------------------------------------- the private folder
function privateDir(): string
{
    static $dir = null;
    if ($dir !== null) return $dir;
    $outside = dirname(__DIR__, 2) . '/qriousart-private';
    if ((is_dir($outside) || @mkdir($outside, 0700, true)) && is_writable($outside)) return $dir = $outside;
    $inside = __DIR__ . '/private';
    if (!is_dir($inside)) @mkdir($inside, 0700, true);
    if (!is_file($inside . '/.htaccess')) @file_put_contents($inside . '/.htaccess', "Require all denied\n");
    if (!is_dir($inside) || !is_writable($inside)) out(500, ['error' => 'store']);
    return $dir = $inside;
}

function readData(string $name, $fallback)
{
    $file = privateDir() . '/' . $name . '.php';
    if (!is_file($file)) return $fallback;
    $raw = (string) @file_get_contents($file);
    $at = strpos($raw, "\n");
    $value = $at === false ? null : json_decode(substr($raw, $at + 1), true);
    return $value === null ? $fallback : $value;
}

function putFile(string $file, string $body): bool
{
    // Written beside the real file first, then swapped in, so a half-written file is never read.
    // The spare's name ends in .php too, so even it shows nothing if asked for.
    $spare = $file . '.' . bin2hex(random_bytes(4)) . '.tmp.php';
    if (@file_put_contents($spare, $body, LOCK_EX) === false || !@rename($spare, $file)) {
        @unlink($spare);
        return false;
    }
    return true;
}

function writeData(string $name, $value): void
{
    $file = privateDir() . '/' . $name . '.php';
    if (!putFile($file, "<?php http_response_code(404); exit; ?>\n" . json_encode($value, JSON_UNESCAPED_SLASHES))) out(500, ['error' => 'store']);
    @chmod($file, 0600);
}

function hasPassword(): bool
{
    $p = readData('password', null);
    return is_array($p) && isset($p['hash']) && is_string($p['hash']) && $p['hash'] !== '';
}

// ---------------------------------------------------------------- signing in
function isHttps(): bool
{
    return (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off')
        || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https'
        || (string) ($_SERVER['SERVER_PORT'] ?? '') === '443';
}

function sendCookie(string $value, int $until): void
{
    setcookie(COOKIE, $value, [
        'expires' => $until,
        'path' => '/api/',
        'secure' => isHttps(),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
}

function signins(): array
{
    $all = readData('signins', []);
    $now = time();
    return array_values(array_filter(is_array($all) ? $all : [], function ($s) use ($now) {
        return is_array($s) && isset($s['h'], $s['until']) && is_string($s['h']) && (int) $s['until'] > $now;
    }));
}

function myToken(): string
{
    $t = $_COOKIE[COOKIE] ?? '';
    return is_string($t) && preg_match('/^[a-f0-9]{64}$/', $t) ? $t : '';
}

function signedIn(): bool
{
    $t = myToken();
    if ($t === '') return false;
    $h = hash('sha256', $t);
    foreach (signins() as $s) if (hash_equals($s['h'], $h)) return true;
    return false;
}

function startSignin(): void
{
    $t = bin2hex(random_bytes(32));
    $until = time() + DAYS * 86400;
    $all = signins();
    $all[] = ['h' => hash('sha256', $t), 'until' => $until];
    writeData('signins', array_slice($all, -5));   // at most five devices at once
    sendCookie($t, $until);
}

function recentTries(): array
{
    $all = readData('tries', []);
    $since = time() - PAUSE;
    return array_values(array_filter(is_array($all) ? $all : [], function ($t) use ($since) { return is_int($t) && $t > $since; }));
}

function pausedFor(array $tries): int
{
    if (count($tries) < MAX_TRIES) return 0;
    sort($tries);
    return max(1, $tries[count($tries) - MAX_TRIES] + PAUSE - time());
}

function passwordFrom(array $in): string
{
    $p = $in['password'] ?? '';
    return is_string($p) ? $p : '';
}

function length(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
}

// ---------------------------------------------------------------- hidden pieces
function okFile($f): bool
{
    return is_string($f) && (bool) preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{0,150}\.json$/', $f);
}

function hiddenList(): array
{
    $h = readData('hidden', []);
    $out = [];
    foreach (KINDS as $k) {
        $list = is_array($h) && isset($h[$k]) && is_array($h[$k]) ? $h[$k] : [];
        $out[$k] = array_values(array_unique(array_filter($list, 'okFile')));
    }
    return $out;
}

function saveHidden(array $h): void
{
    writeData('hidden', $h);
    if (!putFile(__DIR__ . '/hidden.json', json_encode($h, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n")) out(500, ['error' => 'store']);
}

// ---------------------------------------------------------------- wishes
// Always inside the site's folder, at api/private/wishes/, so GitHub can collect them with the upload's login.
function outbox(): string
{
    $dir = __DIR__ . '/private/wishes';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    if (!is_file(__DIR__ . '/private/.htaccess')) @file_put_contents(__DIR__ . '/private/.htaccess', "Require all denied\n");
    if (!is_dir($dir) || !is_writable($dir)) out(500, ['error' => 'store']);
    return $dir;
}

function hasFriendWord(): bool
{
    $w = readData('friendword', null);
    return is_array($w) && isset($w['hash']) && is_string($w['hash']) && $w['hash'] !== '';
}

function normWord($w): string
{
    if (!is_string($w)) return '';
    $w = preg_replace('/\s+/u', ' ', trim($w));
    return function_exists('mb_strtolower') ? mb_strtolower((string) $w, 'UTF-8') : strtolower((string) $w);
}

function cleanWish($t): string
{
    if (!is_string($t) || !preg_match('//u', $t)) return '';
    $t = preg_replace('/[\x{0000}-\x{0009}\x{000B}-\x{001F}\x{007F}\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2066}-\x{2069}]/u', '', $t);
    $t = preg_replace('/[ \t]+/u', ' ', (string) $t);
    $t = preg_replace('/\n{3,}/u', "\n\n", (string) $t);
    return trim((string) $t);
}

function recentTimes(string $name, int $within): array
{
    $all = readData($name, []);
    $since = time() - $within;
    return array_values(array_filter(is_array($all) ? $all : [], function ($t) use ($since) { return is_int($t) && $t > $since; }));
}

// ---------------------------------------------------------------- the questions
$method = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');
$a = isset($_GET['a']) && is_string($_GET['a']) ? $_GET['a'] : '';

if ($method === 'GET' || $method === 'HEAD') {
    if ($a === 'ping') out(200, ['ok' => true, 'app' => 'qriousart']);
    if ($a === 'state') out(200, ['ok' => true, 'ready' => hasPassword(), 'signedIn' => signedIn(), 'hidden' => hiddenList(), 'wishes' => hasFriendWord()]);
    out(404, ['error' => 'unknown']);
}
if ($method !== 'POST') out(405, ['error' => 'method']);

// Only the site's own pages may ask. Another site cannot send this header without the server's leave,
// which is never given, and the cookie is never sent from another site (SameSite=Strict).
if (($_SERVER['HTTP_X_QRIOUSART'] ?? '') !== '1') out(403, ['error' => 'forbidden']);
$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origin !== '') {
    $host = parse_url('//' . (string) ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
    if (!$host || strcasecmp((string) parse_url($origin, PHP_URL_HOST), (string) $host) !== 0) out(403, ['error' => 'forbidden']);
}

$in = json_decode((string) file_get_contents('php://input', false, null, 0, 8192), true);
if (!is_array($in)) $in = [];

// One change at a time.
$lock = @fopen(privateDir() . '/lock', 'c');
if ($lock) flock($lock, LOCK_EX);

switch ($a) {
    case 'setup':
        if (hasPassword()) out(409, ['error' => 'ready']);
        $pw = passwordFrom($in);
        if (length($pw) < MIN_LEN || length($pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => MIN_LEN]);
        writeData('password', ['hash' => password_hash($pw, PASSWORD_DEFAULT), 'set' => time()]);
        writeData('tries', []);
        startSignin();
        out(200, ['ok' => true, 'signedIn' => true]);

    case 'signin':
        if (!hasPassword()) out(409, ['error' => 'not-ready']);
        $tries = recentTries();
        $wait = pausedFor($tries);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        $saved = readData('password', []);
        $pw = passwordFrom($in);
        if ($pw === '' || length($pw) > MAX_LEN || !password_verify($pw, (string) $saved['hash'])) {
            $tries[] = time();
            writeData('tries', $tries);
            sleep(1);
            $wait = pausedFor($tries);
            if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
            out(401, ['error' => 'wrong', 'left' => MAX_TRIES - count($tries)]);
        }
        if (password_needs_rehash((string) $saved['hash'], PASSWORD_DEFAULT)) {
            $saved['hash'] = password_hash($pw, PASSWORD_DEFAULT);
            writeData('password', $saved);
        }
        writeData('tries', []);
        startSignin();
        out(200, ['ok' => true, 'signedIn' => true]);

    case 'signout':
        $t = myToken();
        if ($t !== '') {
            $h = hash('sha256', $t);
            writeData('signins', array_values(array_filter(signins(), function ($s) use ($h) { return !hash_equals($s['h'], $h); })));
        }
        sendCookie('', time() - 3600);
        out(200, ['ok' => true, 'signedIn' => false]);

    case 'hide':
    case 'show':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $kind = $in['kind'] ?? '';
        $file = $in['file'] ?? '';
        if (!in_array($kind, KINDS, true) || !okFile($file)) out(400, ['error' => 'piece']);
        $h = hiddenList();
        if ($a === 'hide') {
            if (!in_array($file, $h[$kind], true)) {
                if (count($h[$kind]) >= MAX_HIDDEN) out(400, ['error' => 'full']);
                $h[$kind][] = $file;
            }
        } else {
            $h[$kind] = array_values(array_filter($h[$kind], function ($f) use ($file) { return $f !== $file; }));
        }
        saveHidden($h);
        out(200, ['ok' => true, 'hidden' => $h]);

    case 'friendword':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $w = normWord($in['word'] ?? '');
        if ($w === '') {
            @unlink(privateDir() . '/friendword.php');
            out(200, ['ok' => true, 'wishes' => false]);
        }
        if (length($w) < 3 || length($w) > 40) out(400, ['error' => 'length']);
        writeData('friendword', ['hash' => password_hash($w, PASSWORD_DEFAULT), 'set' => time()]);
        writeData('wordtries', []);
        out(200, ['ok' => true, 'wishes' => true]);

    case 'wish':
        // A box that people cannot see but robots fill in. If it has anything in it, say thank you and keep nothing.
        if (isset($in['website']) && $in['website'] !== '') out(200, ['ok' => true]);
        if (!hasFriendWord()) out(409, ['error' => 'closed']);
        $tries = recentTimes('wordtries', PAUSE);
        if (count($tries) >= WORD_TRIES) out(429, ['error' => 'resting', 'wait' => max(1, min($tries) + PAUSE - time())]);
        $saved = readData('friendword', []);
        if (!password_verify(normWord($in['word'] ?? ''), (string) $saved['hash'])) {
            $tries[] = time();
            writeData('wordtries', $tries);
            sleep(1);
            out(401, ['error' => 'word']);
        }
        $text = cleanWish($in['text'] ?? '');
        if (length($text) < WISH_MIN || length($text) > WISH_MAX) out(400, ['error' => 'length', 'min' => WISH_MIN, 'max' => WISH_MAX]);
        if (preg_match('~(https?:|www\.|\b[a-z0-9-]+\.(com|net|org|uk|io|co|me|xyz|ly|gg|app|dev|info|biz|tv)\b|@[a-z0-9_-]{2,})~i', $text)) out(400, ['error' => 'link']);
        $times = recentTimes('wishtimes', 3600);
        $waiting = glob(outbox() . '/*.php') ?: [];
        if (count($times) >= WISHES_AN_HOUR || count($waiting) >= WISHES_WAITING) out(429, ['error' => 'busy']);
        $name = gmdate('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.php';
        if (!putFile(outbox() . '/' . $name, "<?php http_response_code(404); exit; ?>\n" . json_encode(['at' => time(), 'text' => $text], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE))) out(500, ['error' => 'store']);
        $times[] = time();
        writeData('wishtimes', $times);
        out(200, ['ok' => true]);
}
out(404, ['error' => 'unknown']);
