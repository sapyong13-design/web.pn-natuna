<?php
defined('_JEXEC') or die;

function pn_natuna_sipp_text(string $html): string
{
    return trim(html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
}

function pn_natuna_sipp_fetch(string $url, string $referer = ''): string
{
    static $cookieFile = null;
    if ($cookieFile === null) {
        $cookieFile = tempnam(sys_get_temp_dir(), 'pn-sipp-');
        if (is_string($cookieFile)) {
            register_shutdown_function(static function () use ($cookieFile): void {
                @unlink($cookieFile);
            });
        }
    }
    if (function_exists('curl_init')) {
        $handle = curl_init($url);
        $headers = ['User-Agent: PN-Natuna-Website/1.0'];
        if ($referer !== '') {
            $headers[] = 'Referer: ' . $referer;
            $headers[] = 'X-Requested-With: XMLHttpRequest';
        }
        curl_setopt_array($handle, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 3,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_COOKIEFILE => $cookieFile ?: '',
            CURLOPT_COOKIEJAR => $cookieFile ?: '',
        ]);
        $html = curl_exec($handle);
        $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
        curl_close($handle);
        return is_string($html) && $status >= 200 && $status < 300 ? $html : '';
    }

    $headers = "User-Agent: PN-Natuna-Website/1.0\r\n";
    if ($referer !== '') {
        $headers .= "Referer: {$referer}\r\nX-Requested-With: XMLHttpRequest\r\n";
    }
    $context = stream_context_create([
        'http' => ['timeout' => 8, 'header' => $headers],
        'ssl' => ['verify_peer' => true, 'verify_peer_name' => true],
    ]);
    $html = @file_get_contents($url, false, $context);
    return is_string($html) ? $html : '';
}

function pn_natuna_sipp_cache_file(): string
{
    return (defined('JPATH_ROOT') ? JPATH_ROOT : dirname(__DIR__, 2)) . '/cache/pn_natuna_sipp_schedule.json';
}

function pn_natuna_sipp_load_cache(): array
{
    $empty = ['date_label' => '', 'updated' => 'tanggal gagal dimuat', 'total' => '0', 'rows' => []];
    $file = pn_natuna_sipp_cache_file();
    if (!is_file($file)) {
        return ['days' => ['today' => $empty, 'tomorrow' => $empty]];
    }
    $data = json_decode((string) @file_get_contents($file), true);
    if (!is_array($data)) {
        return ['days' => ['today' => $empty, 'tomorrow' => $empty]];
    }
    if (is_array($data['days']['today']['rows'] ?? null) && is_array($data['days']['tomorrow']['rows'] ?? null)) {
        return $data;
    }
    if (is_array($data['rows'] ?? null)) {
        return ['days' => ['today' => $data, 'tomorrow' => $empty], '_cached_at' => $data['_cached_at'] ?? null];
    }
    return ['days' => ['today' => $empty, 'tomorrow' => $empty]];
}
function pn_natuna_sipp_case_category(string $caseNumber): array
{
    $normalized = strtolower(trim($caseNumber));

    if (preg_match('/(?:pid\.sus-(?:prk|prl|perikanan)|perikanan)/i', $caseNumber)) {
        return ['key' => 'fishery', 'label' => 'Perikanan'];
    }
    if (preg_match('/(?:pdt\.[^\/]*eks|\beks(?:ekusi)?\b)/i', $caseNumber)) {
        return ['key' => 'execution', 'label' => 'Eksekusi'];
    }
    if (preg_match('/(?:\/phi\/|\/niaga(?:\.|\/)|pdt\.sus-(?:phi|niaga))/i', $caseNumber)) {
        return ['key' => 'special-civil', 'label' => 'Perdata Khusus'];
    }
    if (preg_match('/\/pdt\.(?:g|p|g\.s|bth|plw|kons)[^\/]*\//i', $caseNumber)) {
        return ['key' => 'civil', 'label' => 'Perdata'];
    }
    if (str_contains($normalized, '/pid.') || preg_match('/\/(?:tipikor)\//i', $caseNumber)) {
        return ['key' => 'criminal', 'label' => 'Pidana'];
    }

    return ['key' => 'other', 'label' => 'Perkara'];
}

function pn_natuna_sipp_may_fetch_party(array $row): bool
{
    return ($row['detail'] ?? '') !== '' && stripos((string) ($row['case'] ?? ''), 'Pid.Sus-Anak') === false;
}


function pn_natuna_sipp_write_cache(array $cache): bool
{
    $file = pn_natuna_sipp_cache_file();
    @mkdir(dirname($file), 0775, true);
    $temporary = $file . '.' . bin2hex(random_bytes(6)) . '.tmp';
    if (@file_put_contents($temporary, json_encode($cache, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX) === false) {
        @unlink($temporary);
        return false;
    }
    $written = @rename($temporary, $file);
    if (!$written) {
        @unlink($temporary);
    }

    return (bool) $written;
}

/**
 * Koneksi ke database SIPP lokal. Hanya CLI: runtime website tidak boleh membaca
 * kredensial SIPP, dan jalur ini hanya dipakai cron saat endpoint publik diblokir WAF.
 */
function pn_natuna_sipp_db(): ?mysqli
{
    if (PHP_SAPI !== 'cli' || !function_exists('mysqli_connect')) {
        return null;
    }

    $configFile = (string) (getenv('PN_NATUNA_SIPP_DB_CONFIG') ?: '');
    if ($configFile === '' || !is_file($configFile)) {
        return null;
    }

    try {
        $config = (static function (string $path): array {
            // database.php milik CodeIgniter keluar dengan "No direct script
            // access allowed" bila BASEPATH belum ada.
            if (!defined('BASEPATH')) {
                define('BASEPATH', dirname($path) . '/');
            }
            $db = [];
            include $path;
            return $db;
        })($configFile);
    } catch (Throwable $error) {
        return null;
    }

    $default = $config['default'] ?? null;
    if (!is_array($default)) {
        return null;
    }

    $link = @mysqli_connect(
        (string) ($default['hostname'] ?? ''),
        (string) ($default['username'] ?? ''),
        (string) ($default['password'] ?? ''),
        (string) ($default['database'] ?? '')
    );
    if (!$link instanceof mysqli) {
        return null;
    }
    @mysqli_set_charset($link, 'utf8');

    return $link;
}

function pn_natuna_sipp_format_date_id(DateTimeImmutable $date): string
{
    $days = [
        'Sunday' => 'Minggu', 'Monday' => 'Senin', 'Tuesday' => 'Selasa', 'Wednesday' => 'Rabu',
        'Thursday' => 'Kamis', 'Friday' => 'Jumat', 'Saturday' => 'Sabtu',
    ];
    $months = [
        1 => 'Jan.', 2 => 'Feb.', 3 => 'Mar.', 4 => 'Apr.', 5 => 'Mei', 6 => 'Jun.',
        7 => 'Jul.', 8 => 'Agu.', 9 => 'Sep.', 10 => 'Okt.', 11 => 'Nov.', 12 => 'Des.',
    ];

    return sprintf(
        '%s, %s %s %s',
        $days[$date->format('l')] ?? $date->format('l'),
        $date->format('d'),
        $months[(int) $date->format('n')] ?? '',
        $date->format('Y')
    );
}

function pn_natuna_sipp_db_party(string $case, array $row): array
{
    $clean = static function ($value): string {
        return pn_natuna_sipp_text(str_replace(['<br />', '<br/>', '<br>'], ', ', (string) $value));
    };

    if ($case === '' || stripos($case, 'Pid.Sus-Anak') !== false) {
        return ['label' => '', 'name' => ''];
    }
    if (stripos($case, '/Pid.') !== false) {
        return ['label' => 'Terdakwa', 'name' => $clean($row['pihakKedua'] ?? '')];
    }
    if (preg_match('#/Pdt\.P#i', $case)) {
        return ['label' => 'Pemohon', 'name' => $clean($row['pihakPertama'] ?? '')];
    }
    if (stripos($case, '/Pdt.') !== false) {
        return ['label' => 'Penggugat', 'name' => $clean($row['pihakPertama'] ?? '')];
    }

    return ['label' => 'Pihak', 'name' => $clean($row['pihakPertama'] ?? '')];
}

function pn_natuna_sipp_db_day(mysqli $link, DateTimeImmutable $date): array
{
    $day = [
        'date_label' => pn_natuna_sipp_format_date_id($date),
        'updated' => '',
        'total' => '0',
        'rows' => [],
    ];

    $iso = $date->format('Y-m-d');
    $sql = 'SELECT j.jamSidang, j.agenda, j.ruangan, j.sidangKeliling, d.noPerkara, d.pihakPertama, d.pihakKedua'
        . ' FROM jadwalsidangweb j'
        . ' LEFT JOIN dataumumweb d ON d.IDPerkara = j.IDPerkara'
        . " WHERE j.tglSidang = '{$iso}'"
        . ' ORDER BY j.jamSidang, j.ID';
    $result = @mysqli_query($link, $sql);
    if (!$result instanceof mysqli_result) {
        return $day;
    }

    $number = 0;
    while ($row = mysqli_fetch_assoc($result)) {
        $number++;
        $case = trim((string) ($row['noPerkara'] ?? ''));
        $party = pn_natuna_sipp_db_party($case, $row);
        $day['rows'][] = [
            'no' => (string) $number,
            'date' => $day['date_label'],
            'case' => $case,
            'circuit' => strtoupper(trim((string) ($row['sidangKeliling'] ?? ''))) === 'Y' ? 'YA' : 'TIDAK',
            'room' => pn_natuna_sipp_text((string) ($row['ruangan'] ?? '')),
            'agenda' => pn_natuna_sipp_text((string) ($row['agenda'] ?? '')),
            'detail' => '',
            'party_label' => $party['label'],
            'party' => $party['name'],
        ];
    }
    mysqli_free_result($result);
    $day['total'] = (string) $number;

    return $day;
}

function pn_natuna_sipp_db_updated(mysqli $link): string
{
    $result = @mysqli_query($link, 'SELECT time_stamp FROM sys_sinkronisasi ORDER BY id LIMIT 1');
    if (!$result instanceof mysqli_result) {
        return '';
    }
    $row = mysqli_fetch_assoc($result);
    mysqli_free_result($result);

    $stamp = trim((string) ($row['time_stamp'] ?? ''));
    if ($stamp === '') {
        return '';
    }
    $date = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $stamp, new DateTimeZone('Asia/Jakarta'));

    return $date instanceof DateTimeImmutable ? pn_natuna_sipp_format_date_id($date) . ' ' . $date->format('H:i:s') . ' WIB' : '';
}

/**
 * Cadangan saat sipp.pn-natuna.go.id menolak permintaan server (SafeLine WAF
 * membalas HTTP 468 "Confirm You Are Human" untuk setiap path). Data dibaca dari
 * database SIPP lokal yang dipakai instalasi /sipp315, bukan dari HTML publik.
 * Null berarti database tidak tersedia; baris kosong tetap data yang sah.
 */
function pn_natuna_sipp_refresh_from_db(): ?array
{
    $link = pn_natuna_sipp_db();
    if ($link === null) {
        return null;
    }

    $total = @mysqli_query($link, 'SELECT COUNT(*) AS n FROM jadwalsidangweb');
    $rows = $total instanceof mysqli_result ? (int) (mysqli_fetch_assoc($total)['n'] ?? 0) : 0;
    if ($total instanceof mysqli_result) {
        mysqli_free_result($total);
    }
    if ($rows === 0) {
        return null;
    }

    $timezone = new DateTimeZone('Asia/Jakarta');
    $today = new DateTimeImmutable('today', $timezone);
    $days = [
        'today' => pn_natuna_sipp_db_day($link, $today),
        'tomorrow' => pn_natuna_sipp_db_day($link, $today->modify('+1 day')),
    ];
    $updated = pn_natuna_sipp_db_updated($link);
    foreach ($days as &$schedule) {
        $schedule['updated'] = $updated !== '' ? $updated : 'tanggal gagal dimuat';
    }
    unset($schedule);
    mysqli_close($link);

    return [
        'days' => $days,
        '_cached_at' => gmdate(DATE_ATOM),
        '_source' => 'db',
    ];
}

function pn_natuna_sipp_refresh_cache(): array
{
    $baseUrl = 'https://sipp.pn-natuna.go.id/list_jadwal_sidang';
    $timezone = new DateTimeZone('Asia/Jakarta');
    $today = new DateTimeImmutable('today', $timezone);
    $days = [
        'today' => pn_natuna_sipp_parse_schedule(pn_natuna_sipp_fetch($baseUrl)),
        'tomorrow' => pn_natuna_sipp_parse_schedule(pn_natuna_sipp_fetch(
            $baseUrl . '/search/1/' . $today->modify('+1 day')->format('d/m/Y')
        )),
    ];

    if ($days['today']['date_label'] === '' && !$days['today']['rows']) {
        $fallback = pn_natuna_sipp_refresh_from_db();
        if ($fallback === null) {
            $retained = pn_natuna_sipp_load_cache();
            $retained['_source'] = 'cache';

            return $retained;
        }
        pn_natuna_sipp_write_cache($fallback);

        return $fallback;
    }

    foreach ($days as &$schedule) {
        foreach ($schedule['rows'] as &$row) {
            $row['party_label'] = '';
            $row['party'] = '';
            if (!pn_natuna_sipp_may_fetch_party($row)) {
                continue;
            }
            $party = pn_natuna_sipp_parse_party(pn_natuna_sipp_fetch($row['detail'], $baseUrl));
            $row['party_label'] = $party['label'];
            $row['party'] = $party['name'];
        }
        unset($row);
    }
    unset($schedule);

    $cache = [
        'days' => $days,
        '_cached_at' => gmdate(DATE_ATOM),
        '_source' => 'http',
    ];
    pn_natuna_sipp_write_cache($cache);

    return $cache;
}

function pn_natuna_sipp_parse_schedule(string $html): array
{
    $data = [
        'date_label' => '',
        'updated' => 'tanggal gagal dimuat',
        'total' => '0',
        'rows' => [],
    ];

    if (preg_match('/JADWAL\s+SIDANG\s*-\s*([^<]+)/i', $html, $match)) {
        $data['date_label'] = pn_natuna_sipp_text($match[1]);
    }

    if (preg_match('/Pembaharuan\s+Data\s*:\s*(.*?)\s*,\s*Total\s*:\s*(\d+)\s*Perkara/is', $html, $match)) {
        $data['updated'] = pn_natuna_sipp_text($match[1]);
        $data['total'] = $match[2];
    }

    if (preg_match_all('/<tr><td>(\d+)<\/td><td[^>]*>(.*?)<\/td><td>(.*?)<\/td><td>(.*?)<\/td><td>(.*?)<\/td><td>(.*?)<\/td><td[^>]*>(.*?)<\/td><\/tr>/is', $html, $matches, PREG_SET_ORDER)) {
        foreach ($matches as $row) {
            $detail = '';
            if (preg_match("/detilSidang\('([^']+)'\)/", $row[7], $detailMatch)) {
                $detail = 'https://sipp.pn-natuna.go.id/detil_jadwal_sidang/' . $detailMatch[1];
            }

            $data['rows'][] = [
                'no' => pn_natuna_sipp_text($row[1]),
                'date' => pn_natuna_sipp_text($row[2]),
                'case' => pn_natuna_sipp_text($row[3]),
                'circuit' => pn_natuna_sipp_text($row[4]),
                'room' => pn_natuna_sipp_text($row[5]),
                'agenda' => pn_natuna_sipp_text($row[6]),
                'detail' => $detail,
            ];
        }
    }

    return $data;
}

function pn_natuna_sipp_parse_party(string $html): array
{
    if (preg_match('/<td[^>]*>\s*(Terdakwa|Pemohon|Penggugat|Pihak)\s*<\/td>\s*<td[^>]*>(.*?)<td\b/is', $html, $match)) {
        return [
            'label' => pn_natuna_sipp_text($match[1]),
            'name' => pn_natuna_sipp_text($match[2]),
        ];
    }
    return ['label' => '', 'name' => ''];
}
function pn_natuna_sipp_label_date(string $label): string
{
    if (!preg_match('/^\s*(?:[^,]+,\s*)?(\d{1,2})\s+([[:alpha:]]+)\.?\s+(\d{4})\s*$/u', $label, $match)) {
        return '';
    }

    $months = [
        'jan' => 1, 'januari' => 1, 'feb' => 2, 'februari' => 2,
        'mar' => 3, 'maret' => 3, 'apr' => 4, 'april' => 4,
        'mei' => 5, 'jun' => 6, 'juni' => 6, 'jul' => 7, 'juli' => 7,
        'agu' => 8, 'ags' => 8, 'agustus' => 8, 'sep' => 9, 'september' => 9,
        'okt' => 10, 'oktober' => 10, 'nov' => 11, 'november' => 11,
        'des' => 12, 'desember' => 12,
    ];
    $month = strtolower($match[2]);
    $day = (int) $match[1];
    $year = (int) $match[3];

    if (!isset($months[$month]) || !checkdate($months[$month], $day, $year)) {
        return '';
    }

    return sprintf('%04d-%02d-%02d', $year, $months[$month], $day);
}

function pn_natuna_sipp_day_status(string $key): array
{
    return pn_natuna_sipp_schedule_status(
        pn_natuna_sipp_load_cache()['days'][$key] ?? [],
        new DateTimeImmutable($key === 'tomorrow' ? 'tomorrow' : 'today', new DateTimeZone('Asia/Jakarta'))
    );
}

function pn_natuna_sipp_schedule_status(array $schedule, DateTimeImmutable $date): array
{
    $expected = $date->format('Y-m-d');
    $labelDate = pn_natuna_sipp_label_date((string) ($schedule['date_label'] ?? ''));
    $updated = (string) ($schedule['updated'] ?? '');

    return [
        'stale' => $labelDate === '' || $labelDate !== $expected,
        'label_date' => $labelDate,
        'expected' => $expected,
        'updated' => $updated === 'tanggal gagal dimuat' ? '' : $updated,
    ];
}

function pn_natuna_sipp_render_schedule(?array $cache = null, ?DateTimeImmutable $today = null): void
{
    $cache ??= pn_natuna_sipp_load_cache();
    $today ??= new DateTimeImmutable('today', new DateTimeZone('Asia/Jakarta'));
    $url = 'https://sipp.pn-natuna.go.id/list_jadwal_sidang';
    $logoPath = '/images/brand/logo-pn-natuna.webp';
    $logoUrl = $logoPath . '?v=' . filemtime(JPATH_ROOT . $logoPath);
    $statuses = [
        'today' => pn_natuna_sipp_schedule_status($cache['days']['today'], $today),
        'tomorrow' => pn_natuna_sipp_schedule_status($cache['days']['tomorrow'], $today->modify('+1 day')),
    ];
    $active = array_filter($statuses, static fn(array $status): bool => !$status['stale']);
    $selected = array_key_first($active);
    $updated = $statuses['today']['updated'];
    if ($statuses['today']['stale'] && $updated === '' && !empty($cache['_cached_at'])) {
        $cachedAt = DateTimeImmutable::createFromFormat(DATE_ATOM, $cache['_cached_at']);
        if ($cachedAt) {
            $updated = $cachedAt->setTimezone($today->getTimezone())->format('d/m/Y H:i') . ' WIB';
        }
    }
    $days = [
        'today' => ['title' => 'Hari Ini', 'empty' => 'Tidak ada sidang hari ini'],
        'tomorrow' => ['title' => 'Besok', 'empty' => 'Tidak ada sidang besok'],
    ];
    ?>
    <section class="sipp-schedule-board" aria-labelledby="sipp-schedule-title">
      <div class="sipp-schedule-head sipp-schedule-head-simple">
        <div>
          <p class="section-kicker">Informasi Perkara</p>
          <h2 id="sipp-schedule-title" tabindex="-1"><?php echo $statuses['today']['stale'] ? 'Jadwal hari ini belum tersedia' : 'Jadwal Sidang Hari Ini' . (isset($active['tomorrow']) ? ' &amp; Besok' : ''); ?></h2>
          <p class="section-desc"><?php if ($statuses['today']['stale']) : ?><?php if ($updated !== '') : ?>Pembaruan terakhir: <?php echo htmlspecialchars($updated, ENT_QUOTES, 'UTF-8'); ?>. <?php endif; ?>Periksa jadwal langsung di SIPP.<?php elseif ($statuses['tomorrow']['stale']) : ?>Jadwal besok belum tersedia.<?php else : ?>Agenda persidangan resmi yang diperbarui otomatis dari SIPP.<?php endif; ?></p>
        </div>
        <a class="section-action" href="<?php echo $url; ?>" target="_blank" rel="noopener">Buka jadwal lengkap di SIPP</a>
      </div>
      <?php if ($active) : ?>
      <div class="sipp-day-tabs" role="tablist" aria-label="Pilih hari jadwal sidang">
        <?php
        foreach ($active as $key => $status) :
            $schedule = $cache['days'][$key];
        ?>
          <button type="button" role="tab" id="sipp-tab-<?php echo $key; ?>" aria-controls="sipp-panel-<?php echo $key; ?>" aria-selected="<?php echo $key === $selected ? 'true' : 'false'; ?>" tabindex="<?php echo $key === $selected ? '0' : '-1'; ?>">
            <strong><?php echo $days[$key]['title']; ?></strong>
            <span><?php echo htmlspecialchars($schedule['date_label'], ENT_QUOTES, 'UTF-8'); ?></span>
            <b><?php echo count($schedule['rows']); ?> perkara</b>
          </button>
        <?php endforeach; ?>
      </div>
      <?php endif; ?>
      <?php foreach ($days as $key => $day) :
          $schedule = $cache['days'][$key];
          $status = $statuses[$key];
          if ($status['stale'] && $status['label_date'] === '') continue;
          if ($status['stale']) : ?>
        <details class="sipp-archive">
          <summary>Arsip jadwal: <?php echo htmlspecialchars($schedule['date_label'], ENT_QUOTES, 'UTF-8'); ?></summary>
      <?php else : ?>
        <div class="sipp-day-panel" role="tabpanel" id="sipp-panel-<?php echo $key; ?>" aria-labelledby="sipp-tab-<?php echo $key; ?>"<?php echo $key === $selected ? '' : ' hidden'; ?>>
          <?php
          $rooms = [];
          foreach ($schedule['rows'] as $scheduleRow) {
              $roomName = trim((string) ($scheduleRow['room'] ?? ''));
              if ($roomName !== '') {
                  $rooms[$roomName] = true;
              }
          }
          ?>
          <div class="sipp-day-toolbar">
            <p class="sipp-day-toolbar__meta">
              <span><?php echo count($schedule['rows']); ?> perkara</span>
              <?php if ($rooms) : ?><span><?php echo count($rooms); ?> ruang sidang</span><?php endif; ?>
              <?php if ($status['updated'] !== '') : ?><span>Diperbarui <?php echo htmlspecialchars($status['updated'], ENT_QUOTES, 'UTF-8'); ?></span><?php endif; ?>
            </p>
            <button type="button" class="sipp-export" data-sipp-export="<?php echo $key; ?>" aria-haspopup="dialog" aria-controls="sipp-stage" hidden>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M12 3v10m0 0 3.5-3.5M12 13 8.5 9.5M5 15v4h14v-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>Ekspor jadwal</span>
            </button>
          </div>
          <?php endif; ?>
          <?php if ($schedule['rows']) : ?>
            <div class="sipp-cards">
              <?php foreach ($schedule['rows'] as $index => $row) : ?>
                <?php $category = pn_natuna_sipp_case_category((string) ($row['case'] ?? '')); ?>
                <article class="sipp-card sipp-card--<?php echo htmlspecialchars($category['key'], ENT_QUOTES, 'UTF-8'); ?>" data-case-category="<?php echo htmlspecialchars($category['key'], ENT_QUOTES, 'UTF-8'); ?>" data-no="<?php echo $index + 1; ?>" data-category="<?php echo htmlspecialchars($category['label'], ENT_QUOTES, 'UTF-8'); ?>" data-case="<?php echo htmlspecialchars($row['case'], ENT_QUOTES, 'UTF-8'); ?>" data-room="<?php echo htmlspecialchars($row['room'], ENT_QUOTES, 'UTF-8'); ?>" data-agenda="<?php echo htmlspecialchars($row['agenda'], ENT_QUOTES, 'UTF-8'); ?>" data-party-label="<?php echo htmlspecialchars((string) ($row['party_label'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" data-party="<?php echo htmlspecialchars((string) ($row['party'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" data-circuit="<?php echo strtoupper(trim((string) $row['circuit'])) !== 'TIDAK' ? '1' : '0'; ?>">
                  <span class="sipp-card-number" aria-label="Nomor <?php echo $index + 1; ?>, kategori <?php echo htmlspecialchars($category['label'], ENT_QUOTES, 'UTF-8'); ?>"><?php echo str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT); ?></span>
                  <div class="sipp-card-main">
                    <span class="sipp-card-category"><?php echo htmlspecialchars($category['label'], ENT_QUOTES, 'UTF-8'); ?></span>
                    <strong class="sipp-card-case"><?php echo htmlspecialchars($row['case'], ENT_QUOTES, 'UTF-8'); ?></strong>
                    <?php if (($row['party'] ?? '') !== '') : ?>
                      <p class="sipp-card-party"><span><?php echo htmlspecialchars($row['party_label'], ENT_QUOTES, 'UTF-8'); ?></span><?php echo htmlspecialchars($row['party'], ENT_QUOTES, 'UTF-8'); ?></p>
                    <?php endif; ?>
                    <div class="sipp-card-footer">
                    <div class="sipp-card-meta">
                      <span class="sipp-chip sipp-chip-room"><?php echo htmlspecialchars($row['room'], ENT_QUOTES, 'UTF-8'); ?></span>
                      <span class="sipp-chip"><?php echo htmlspecialchars($row['agenda'], ENT_QUOTES, 'UTF-8'); ?></span>
                      <?php if (strtoupper(trim($row['circuit'])) !== 'TIDAK') : ?><span class="sipp-chip sipp-chip-circuit">Sidang Keliling</span><?php endif; ?>
                    </div>
                      <a class="sipp-card-link" href="<?php echo htmlspecialchars($row['detail'] ?: $url, ENT_QUOTES, 'UTF-8'); ?>" target="_blank" rel="noopener" aria-label="Lihat detail perkara <?php echo htmlspecialchars($row['case'], ENT_QUOTES, 'UTF-8'); ?> — buka SIPP di tab baru">Lihat detail <span aria-hidden="true">&rarr;</span></a>
                    </div>
                  </div>
                </article>
              <?php endforeach; ?>
            </div>
          <?php else : ?>
            <div class="sipp-empty">
              <span class="sipp-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14h18V6a2 2 0 0 0-2-2zm0 16H5V10h14z" fill="currentColor"/></svg></span>
              <strong><?php echo $status['stale'] ? 'Tidak ada sidang pada tanggal ini' : $day['empty']; ?></strong>
              <span>Hubungi <a href="tel:07733211203">0773-3211203</a> atau <a href="<?php echo htmlspecialchars($url, ENT_QUOTES, 'UTF-8'); ?>" target="_blank" rel="noopener">buka jadwal SIPP</a>.</span>
            </div>
          <?php endif; ?>
        <?php if ($status['stale']) : ?></details><?php else : ?></div><?php endif; ?>
      <?php endforeach; ?>
      <?php if ($active) : ?>
      <div class="sipp-stage" id="sipp-stage" role="dialog" aria-modal="true" aria-labelledby="sipp-stage-title" hidden>
        <figure class="sipp-poster" id="sipp-poster">
          <img class="sipp-poster__watermark" src="<?php echo $logoUrl; ?>" alt="" aria-hidden="true">
          <div class="sipp-poster__top">
            <div class="sipp-poster__identity">
              <img class="sipp-poster__logo" src="<?php echo $logoUrl; ?>" alt="" width="316" height="420" aria-hidden="true">
              <div class="sipp-poster__brand">
                <span class="sipp-poster__mahkamah">Mahkamah Agung RI</span>
                <span class="sipp-poster__court">Pengadilan Negeri Natuna</span>
                <span class="sipp-poster__class">Kelas II</span>
              </div>
            </div>
            <span class="sipp-poster__asn-badge">
              <img class="sipp-poster__asn sipp-poster__asn--light" src="/images/brand/logo-asn-berakhlak-light.webp" alt="BerAKHLAK — Bangga Melayani Bangsa" width="547" height="140" aria-hidden="true">
              <img class="sipp-poster__asn sipp-poster__asn--dark" src="/images/brand/logo-asn-berakhlak.webp" alt="" width="547" height="140" aria-hidden="true">
            </span>
          </div>
          <header class="sipp-poster__head">
            <p class="sipp-poster__kicker" id="sipp-stage-title">Jadwal Sidang</p>
            <div class="sipp-poster__dateline">
              <span class="sipp-poster__day" id="sipp-poster-day" aria-hidden="true"></span>
              <span class="sipp-poster__side">
                <span class="sipp-poster__weekday" id="sipp-poster-weekday"></span>
                <span class="sipp-poster__month" id="sipp-poster-month"></span>
                <span class="sipp-poster__year" id="sipp-poster-year"></span>
              </span>
            </div>
            <p class="sipp-poster__meta" id="sipp-poster-meta"></p>
            <p class="sipp-poster__date" id="sipp-poster-date" hidden></p>
          </header>
          <ol class="sipp-poster__list" id="sipp-poster-list"></ol>
          <p class="sipp-poster__note" id="sipp-poster-note" hidden></p>
          <figcaption class="sipp-poster__foot">
            <span class="sipp-poster__source">
              <span>Sumber: SIPP PN Natuna</span>
              <span id="sipp-poster-updated"></span>
            </span>
            <span class="sipp-poster__credit">
              <strong>@pn.natuna</strong>
              <span>pn-natuna.go.id</span>
            </span>
            <img class="sipp-poster__qr" src="/images/brand/qr-sipp.png" alt="QR jadwal SIPP" width="640" height="640">
          </figcaption>
        </figure>
        <div class="sipp-stage__actions">
          <div class="sipp-stage__themes" role="group" aria-label="Warna latar poster">
            <button type="button" data-sipp-theme="maroon" aria-pressed="true">Marun</button>
            <button type="button" data-sipp-theme="navy" aria-pressed="false">Navy</button>
            <button type="button" data-sipp-theme="cream" aria-pressed="false">Krem</button>
            <button type="button" data-sipp-theme="emerald" aria-pressed="false">Emerald</button>
            <button type="button" data-sipp-theme="graphite" aria-pressed="false">Grafit</button>
            <button type="button" data-sipp-theme="royal" aria-pressed="false">Royal</button>
            <button type="button" data-sipp-theme="obsidian" aria-pressed="false">Hitam-Emas</button>
            <button type="button" data-sipp-theme="batik" aria-pressed="false">Batik</button>
          </div>
          <label class="sipp-stage__toggle">
            <input type="checkbox" data-sipp-effects>
            <span>Efek lengkap (cover + progress)</span>
          </label>
          <button type="button" data-sipp-stage-png>Unduh PNG 1080&times;1920</button>
          <button type="button" data-sipp-stage-video>Unduh video</button>
          <button type="button" data-sipp-stage-print>Cetak / PDF</button>
          <button type="button" data-sipp-stage-fullscreen>Layar penuh</button>
          <button type="button" data-sipp-stage-close>Tutup</button>
        </div>
      </div>
      <?php endif; ?>
    </section>
    <?php if ($active) : ?>
    <script src="/templates/pn_natuna_2026/js/sipp-tabs.js" defer></script>
    <script src="/templates/pn_natuna_2026/js/sipp-export.js?v=<?php echo @filemtime(__DIR__ . '/js/sipp-export.js') ?: '1'; ?>" defer></script>
    <?php endif; ?>
    <?php
}
