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
 *
 * AJ's sign-in is one account, AJ's, and nobody can sign up to it. (The sketchbook login, further down, is a
 * separate thing, by invite word only.) A visitor never gets a cookie: only signing in sets one,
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
 * A forgotten password: in 20i's File Manager, delete password.php and signins.php from the private folder.
 * The next visit to the sign-in page asks for a new password. Hidden pieces stay hidden.
 *
 *
 * THE SKETCHBOOK LOGIN, "the locker" (8 Dec 2026, Clive's yes, leg 1 of 3: sign up, sign in, sign out).
 * A second, separate sign-in, so that later a sketchbook can follow its owner from one device to another.
 * A login is a sketchbook name and a password. No email, nothing else about the person.
 *   GET  ?a=locker         is sign-up open, is this device signed in to a sketchbook, and under which name
 *   POST ?a=invite         set the invite word, or shut sign-up with an empty one (AJ's sign-in only)
 *   POST ?a=locker-join    sign up: the invite word, a sketchbook name and a password
 *   POST ?a=locker-in      sign in with the name and the password
 *   POST ?a=locker-out     sign out on this device
 * NOBODY CAN SIGN UP WITHOUT THE INVITE WORD. It is set on the sign-in page by whoever is signed in as AJ,
 * kept scrambled, and never in the project. With no word set, sign-up is shut. One word makes one sketchbook
 * login and is then used up. Five wrong invite words rest sign-up for 15 minutes.
 * Five wrong passwords for one sketchbook name rest that name for 15 minutes, and forty across all names rest
 * every sketchbook sign-in. A name that does not exist is answered exactly like a wrong password.
 * A sketchbook login has no power over the site: it cannot hide or show a piece or set the invite word.
 * Its cookie (qa_locker) is a second one, with the same rules as the first, and only signing in sets it.
 * Nothing about a login is ever shown to another visitor. In this leg nothing a person draws is sent or kept.
 * What it keeps, in the same private folder:
 *   invite.php          the invite word, scrambled one way
 *   invite-tries.php    the times of recent wrong invite words
 *   lockers.php         each sketchbook login: its name, its password scrambled one way, the day it was made
 *   locker-signins.php  the sketchbook sign-ins in use, scrambled, each with the day it runs out (30 days)
 *   locker-tries.php    the times of recent wrong passwords, with a fingerprint of the name tried
 * A forgotten sketchbook password: there is no email, so no reset link. While AJ's is the only login, delete
 * lockers.php and locker-signins.php from the private folder, set a new invite word and sign up again.
 */
declare(strict_types=1);

const COOKIE = 'qa_aj';
const LOCKER_COOKIE = 'qa_locker';
const NAME_MAX = 24;         // the longest sketchbook name (the shortest is 2)
const INVITE_MIN = 6;        // the shortest invite word
const INVITE_MAX = 60;
const MAX_LOCKERS = 50;      // sketchbook logins at most
const ALL_TRIES = 40;        // wrong passwords across all sketchbook names before every sketchbook sign-in rests
const DAYS = 30;        // a sign-in lasts this long on a device
const MAX_TRIES = 5;    // wrong passwords before the pause
const PAUSE = 900;      // the pause, in seconds (15 minutes)
const MIN_LEN = 8;      // the shortest password
const MAX_LEN = 200;
const KINDS = ['art', 'paper'];
const MAX_HIDDEN = 1000;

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

// The one place a cookie is ever set. Both cookies (AJ's and a sketchbook's) get the same rules.
function sendCookie(string $value, int $until, string $name = COOKIE): void
{
    setcookie($name, $value, [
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

// ---------------------------------------------------------------- the sketchbook login (the locker)
// Every name here starts with locker or invite, so it cannot clash with another part of this file.

// The invite word as it is compared: spaces tidied, capitals ignored.
function lockerWord($w): string
{
    if (!is_string($w)) return '';
    $w = (string) preg_replace('/\s+/', ' ', trim($w));
    return function_exists('mb_strtolower') ? mb_strtolower($w, 'UTF-8') : strtolower($w);
}

// A sketchbook name, tidied: 2 to 24 letters, numbers, spaces, dashes or underscores. '' if it will not do.
function lockerName($n): string
{
    if (!is_string($n)) return '';
    $n = (string) preg_replace('/\s+/', ' ', trim($n));
    if (strlen($n) > NAME_MAX) return '';
    return preg_match('/^[A-Za-z0-9][A-Za-z0-9 _-]*[A-Za-z0-9]$/', $n) ? $n : '';
}

// "AJ" and "aj" are the same sketchbook.
function lockerKey(string $name): string
{
    return strtolower($name);
}

function lockers(): array
{
    $all = readData('lockers', []);
    $out = [];
    foreach (is_array($all) ? $all : [] as $k => $acct) {
        if (is_string($k) && is_array($acct) && isset($acct['name'], $acct['hash']) && is_string($acct['name']) && is_string($acct['hash'])) $out[$k] = $acct;
    }
    return $out;
}

function inviteOpen(): bool
{
    $w = readData('invite', null);
    return is_array($w) && isset($w['hash']) && is_string($w['hash']) && $w['hash'] !== '';
}

function inviteTries(): array
{
    $all = readData('invite-tries', []);
    $since = time() - PAUSE;
    return array_values(array_filter(is_array($all) ? $all : [], function ($t) use ($since) { return is_int($t) && $t > $since; }));
}

function lockerSignins(): array
{
    $all = readData('locker-signins', []);
    $now = time();
    $known = lockers();
    return array_values(array_filter(is_array($all) ? $all : [], function ($s) use ($now, $known) {
        return is_array($s) && isset($s['h'], $s['until'], $s['k']) && is_string($s['h']) && is_string($s['k'])
            && (int) $s['until'] > $now && isset($known[$s['k']]);
    }));
}

function lockerToken(): string
{
    $t = $_COOKIE[LOCKER_COOKIE] ?? '';
    return is_string($t) && preg_match('/^[a-f0-9]{64}$/', $t) ? $t : '';
}

// The name of the sketchbook this device is signed in to, or '' if it is not.
function lockerOwner(): string
{
    $t = lockerToken();
    if ($t === '') return '';
    $h = hash('sha256', $t);
    foreach (lockerSignins() as $s) {
        if (hash_equals($s['h'], $h)) return (string) lockers()[$s['k']]['name'];
    }
    return '';
}

function lockerStart(string $k): void
{
    $t = bin2hex(random_bytes(32));
    $until = time() + DAYS * 86400;
    $mine = [];
    $others = [];
    foreach (lockerSignins() as $s) {
        if ($s['k'] === $k) $mine[] = $s; else $others[] = $s;
    }
    $mine[] = ['h' => hash('sha256', $t), 'until' => $until, 'k' => $k];
    writeData('locker-signins', array_merge($others, array_slice($mine, -5)));   // at most five devices for one sketchbook
    sendCookie($t, $until, LOCKER_COOKIE);
}

// Wrong passwords in the last 15 minutes: each is the time and a fingerprint of the name that was tried.
function lockerTries(): array
{
    $all = readData('locker-tries', []);
    $since = time() - PAUSE;
    return array_values(array_filter(is_array($all) ? $all : [], function ($t) use ($since) {
        return is_array($t) && isset($t['t'], $t['k']) && is_int($t['t']) && is_string($t['k']) && $t['t'] > $since;
    }));
}

function lockerTryKey(string $tried): string
{
    return substr(hash('sha256', strtolower(substr($tried, 0, 200))), 0, 16);
}

// How long this name must wait, in seconds: 0 if it may try now.
function lockerPause(array $tries, string $tk): int
{
    $all = [];
    $mine = [];
    foreach ($tries as $t) {
        $all[] = $t['t'];
        if ($t['k'] === $tk) $mine[] = $t['t'];
    }
    $everyone = 0;
    if (count($all) >= ALL_TRIES) {
        sort($all);
        $everyone = max(1, $all[count($all) - ALL_TRIES] + PAUSE - time());
    }
    return max(pausedFor($mine), $everyone);
}

function lockerState(): array
{
    $name = lockerOwner();
    return ['signedIn' => $name !== '', 'name' => $name === '' ? null : $name, 'open' => inviteOpen()];
}

// ---------------------------------------------------------------- the questions
$method = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');
$a = isset($_GET['a']) && is_string($_GET['a']) ? $_GET['a'] : '';

if ($method === 'GET' || $method === 'HEAD') {
    if ($a === 'ping') out(200, ['ok' => true, 'app' => 'qriousart']);
    if ($a === 'locker') {
        $state = lockerState();
        if (signedIn()) $state['count'] = count(lockers());   // how many logins exist: only AJ's sign-in is told
        out(200, ['ok' => true, 'locker' => $state]);
    }
    if ($a === 'state') out(200, ['ok' => true, 'ready' => hasPassword(), 'signedIn' => signedIn(), 'hidden' => hiddenList()]);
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

    // ------------------------------------------------------------ the sketchbook login (the locker)
    case 'invite':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $w = lockerWord($in['word'] ?? '');
        if ($w === '') {
            @unlink(privateDir() . '/invite.php');
            out(200, ['ok' => true, 'locker' => lockerState() + ['count' => count(lockers())]]);
        }
        if (length($w) < INVITE_MIN || length($w) > INVITE_MAX) out(400, ['error' => 'length', 'min' => INVITE_MIN]);
        writeData('invite', ['hash' => password_hash($w, PASSWORD_DEFAULT), 'set' => time()]);
        writeData('invite-tries', []);
        out(200, ['ok' => true, 'locker' => lockerState() + ['count' => count(lockers())]]);

    case 'locker-join':
        if (!inviteOpen()) out(403, ['error' => 'shut']);
        $tries = inviteTries();
        $wait = pausedFor($tries);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        // The invite word first. Until it is right, nothing is said about names: taken, free or badly shaped.
        $word = lockerWord($in['invite'] ?? '');
        $saved = readData('invite', []);
        if ($word === '' || length($word) > INVITE_MAX || !password_verify($word, (string) $saved['hash'])) {
            $tries[] = time();
            writeData('invite-tries', $tries);
            sleep(1);
            $wait = pausedFor($tries);
            if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
            out(401, ['error' => 'invite', 'left' => MAX_TRIES - count($tries)]);
        }
        $name = lockerName($in['name'] ?? '');
        if ($name === '') out(400, ['error' => 'name', 'max' => NAME_MAX]);
        $k = lockerKey($name);
        $pw = passwordFrom($in);
        if (length($pw) < MIN_LEN || length($pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => MIN_LEN]);
        if (lockerWord($pw) === $word || lockerWord($pw) === $k) out(400, ['error' => 'same']);
        $all = lockers();
        if (isset($all[$k])) out(409, ['error' => 'taken']);
        if (count($all) >= MAX_LOCKERS) out(409, ['error' => 'full']);
        $all[$k] = ['name' => $name, 'hash' => password_hash($pw, PASSWORD_DEFAULT), 'made' => time()];
        writeData('lockers', $all);
        @unlink(privateDir() . '/invite.php');   // one word, one sketchbook: the word is used up
        writeData('invite-tries', []);
        lockerStart($k);
        out(200, ['ok' => true, 'locker' => ['signedIn' => true, 'name' => $name, 'open' => false]]);

    case 'locker-in':
        $raw = isset($in['name']) && is_string($in['name']) ? $in['name'] : '';
        $name = lockerName($raw);
        $k = $name === '' ? '' : lockerKey($name);
        $tk = lockerTryKey($k === '' ? trim($raw) : $k);
        $tries = lockerTries();
        $wait = lockerPause($tries, $tk);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        $all = lockers();
        $acct = $k !== '' && isset($all[$k]) ? $all[$k] : null;
        $pw = passwordFrom($in);
        $good = false;
        if ($pw !== '' && length($pw) <= MAX_LEN) {
            // A name that does not exist costs the same time as a wrong password, so the two cannot be told apart.
            if ($acct !== null) $good = password_verify($pw, $acct['hash']);
            else password_hash($pw, PASSWORD_DEFAULT);
        }
        if (!$good) {
            $tries[] = ['t' => time(), 'k' => $tk];
            writeData('locker-tries', array_slice($tries, -200));
            sleep(1);
            $wait = lockerPause($tries, $tk);
            if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
            $mine = count(array_filter($tries, function ($t) use ($tk) { return $t['k'] === $tk; }));
            out(401, ['error' => 'wrong', 'left' => MAX_TRIES - $mine]);
        }
        if (password_needs_rehash($acct['hash'], PASSWORD_DEFAULT)) {
            $all[$k]['hash'] = password_hash($pw, PASSWORD_DEFAULT);
            writeData('lockers', $all);
        }
        writeData('locker-tries', array_values(array_filter($tries, function ($t) use ($tk) { return $t['k'] !== $tk; })));
        lockerStart($k);
        out(200, ['ok' => true, 'locker' => ['signedIn' => true, 'name' => $acct['name'], 'open' => inviteOpen()]]);

    case 'locker-out':
        $t = lockerToken();
        if ($t !== '') {
            $h = hash('sha256', $t);
            writeData('locker-signins', array_values(array_filter(lockerSignins(), function ($s) use ($h) { return !hash_equals($s['h'], $h); })));
        }
        sendCookie('', time() - 3600, LOCKER_COOKIE);
        out(200, ['ok' => true, 'locker' => ['signedIn' => false, 'name' => null, 'open' => inviteOpen()]]);
}
out(404, ['error' => 'unknown']);
