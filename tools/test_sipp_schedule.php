<?php
/** Behavioral contract for SIPP schedule parsing and rendering. */
define('_JEXEC', true);
define('JPATH_ROOT', dirname(__DIR__));
require JPATH_ROOT . '/templates/pn_natuna_2026/sipp-schedule.php';

$failures = [];
$expect = static function (bool $condition, string $message) use (&$failures): void {
    if (!$condition) $failures[] = $message;
};

$list = <<<'HTML'
<div id="pageTitle"><b>JADWAL SIDANG - Kamis, 23 Jul. 2026</b></div>
Pembaharuan Data : tanggal gagal dimuat, Total : 1 Perkara
<tr><td>1</td><td align="center">Kamis, 23 Jul. 2026</td><td>41/Pid.Sus/2026/PN Ntn</td><td>TIDAK</td><td>CAKRA</td><td>Dakwaan</td><td align="center"><a onClick="detilSidang('token')">Detil</a></td></tr>
HTML;
$schedule = pn_natuna_sipp_parse_schedule($list);
$expect($schedule['date_label'] === 'Kamis, 23 Jul. 2026', 'Date label must be parsed.');
$expect(($schedule['rows'][0]['no'] ?? '') === '1', 'Source row number must be parsed.');
$expect(($schedule['rows'][0]['case'] ?? '') === '41/Pid.Sus/2026/PN Ntn', 'Case number must be parsed.');

foreach ([
    'Terdakwa' => 'TRI YADI Bin ZULPADLI',
    'Pemohon' => 'SITI AMINAH',
    'Penggugat' => 'BUDI, dkk.',
    'Pihak' => 'ROSITA',
] as $label => $name) {
    $party = pn_natuna_sipp_parse_party("<tr><td id=\"first-child\">{$label} </td><td>{$name}<td></tr>");
    $expect($party === ['label' => $label, 'name' => $name], "{$label} must be parsed.");
}
$expect(pn_natuna_sipp_parse_party('') === ['label' => '', 'name' => ''], 'Failed detail fetch must return empty party fallback.');

$expect(pn_natuna_sipp_may_fetch_party(['case' => '41/Pid.Sus/2026/PN Ntn', 'detail' => 'https://example.test']) === true, 'Adult case may fetch public party detail.');
$expect(pn_natuna_sipp_may_fetch_party(['case' => '3/Pid.Sus-Anak/2026/PN Ntn', 'detail' => 'https://example.test']) === false, 'Juvenile case must never fetch party detail.');
$expect(pn_natuna_sipp_may_fetch_party(['case' => '4/Pdt.G/2026/PN Ntn', 'detail' => '']) === false, 'Missing detail URL must use party fallback.');

foreach ([
    '41/Pid.Sus/2026/PN Ntn' => ['criminal', 'Pidana'],
    '3/Pid.Sus-Anak/2026/PN Ntn' => ['criminal', 'Pidana'],
    '4/Pid.Sus-PRK/2019/PN Ran' => ['fishery', 'Perikanan'],
    '4/Pdt.G/2026/PN Ntn' => ['civil', 'Perdata'],
    '5/Pdt.P/2026/PN Ntn' => ['civil', 'Perdata'],
    '2/Pdt.G.S/2026/PN Ntn' => ['civil', 'Perdata'],
    '1/Pdt.Eks/2026/PN Ntn' => ['execution', 'Eksekusi'],
    '1/Pdt.Sus-PHI/2026/PN Ntn' => ['special-civil', 'Perdata Khusus'],
    'tanpa-format' => ['other', 'Perkara'],
] as $caseNumber => [$expectedKey, $expectedLabel]) {
    $category = pn_natuna_sipp_case_category($caseNumber);
    $expect($category === ['key' => $expectedKey, 'label' => $expectedLabel], "{$caseNumber} category must be {$expectedKey}.");
}

$render = static function (array $cache, string $date): string {
    ob_start();
    pn_natuna_sipp_render_schedule($cache, new DateTimeImmutable($date, new DateTimeZone('Asia/Jakarta')));
    return ob_get_clean();
};

$fixture = [
    'days' => [
        'today' => ['date_label' => 'Kamis, 23 Jul. 2026', 'updated' => '', 'total' => '2', 'rows' => [
            ['case' => '41/Pid.Sus/2026/PN Ntn', 'party_label' => 'Terdakwa', 'party' => 'TRI YADI', 'room' => 'CAKRA', 'agenda' => 'Dakwaan', 'circuit' => 'TIDAK', 'detail' => 'https://example.test/detail/1'],
            ['case' => '3/Pid.Sus-Anak/2026/PN Ntn', 'party_label' => '', 'party' => '', 'room' => 'SARI', 'agenda' => 'Pembuktian', 'circuit' => 'TIDAK', 'detail' => 'https://example.test/detail/2'],
        ]],
        'tomorrow' => ['date_label' => 'Jumat, 24 Jul. 2026', 'updated' => '', 'total' => '0', 'rows' => []],
    ],
];
$output = $render($fixture, '2026-07-23');
$expect(str_contains($output, 'Jadwal Sidang Hari Ini &amp; Besok'), 'Renderer must announce both days.');
$expect(str_contains($output, '>01<') && str_contains($output, '>02<'), 'Cards must show numbered sequence.');
$expect(str_contains($output, 'Terdakwa</span>TRI YADI'), 'Card must show public primary party.');
$expect(substr_count($output, 'class="sipp-card-party"') === 1, 'Only eligible adult card may render party identity.');
$expect(substr_count($output, 'sipp-card--criminal') === 2, 'Fixture cards must render criminal category classes.');
$expect(substr_count($output, '>Pidana<') === 2, 'Fixture cards must render visible Pidana labels.');
$expect(str_contains($output, 'data-case-category="criminal"'), 'Rendered cards must expose machine-readable category.');
$expect(str_contains($output, 'Tidak ada sidang besok'), 'Tomorrow empty state must remain visible in its panel.');
$expect(str_contains($output, 'role="tablist"') && str_contains($output, 'role="tabpanel"'), 'Day switcher must use accessible tab semantics.');
$expect(str_contains($output, 'data-sipp-export="today"') && str_contains($output, 'data-sipp-export="tomorrow"'), 'Each day must expose its own export trigger.');
$expect(substr_count($output, 'class="sipp-day-toolbar"') === 2, 'Every day panel must render exactly one export toolbar.');
$expect(str_contains($output, '>2 perkara<'), 'Toolbar must report the number of cases for the day.');
$expect(str_contains($output, 'id="sipp-stage"') && str_contains($output, 'aria-modal="true"'), 'Export stage must be an accessible modal dialog.');
$expect(str_contains($output, 'class="sipp-poster"'), 'Export stage must render the 9:16 poster.');
$expect(str_contains($output, 'id="sipp-poster-date"'), 'Poster must expose a dedicated full-date slot.');
$expect(str_contains($output, 'class="sipp-poster__meta"'), 'Poster must expose the context badge slot.');
$expect(str_contains($output, 'data-sipp-stage-png') && str_contains($output, 'data-sipp-stage-print') && str_contains($output, 'data-sipp-stage-close'), 'Export stage must expose PNG, print and close controls.');
$expect(str_contains($output, 'sipp-export.js'), 'Export stage behaviour script must be loaded.');
$expect(substr_count($output, 'data-case="') >= 2, 'Cards must carry machine-readable data for the poster and PNG export.');

// The same snapshot becomes an archive at midnight in Jakarta, even though
// yesterday's tomorrow bucket now bears today's date.
$fixture['_cached_at'] = '2026-07-23T16:59:00+00:00';
$stale = $render($fixture, '2026-07-24');
$visible = preg_replace('~<details\b[^>]*>.*?</details>~s', '', $stale);
$expect(str_contains($visible, 'id="sipp-schedule-title" tabindex="-1">Jadwal hari ini belum tersedia'), 'Stale heading must be a focusable fragment destination.');
$expect(str_contains($visible, '23/07/2026 23:59 WIB') && str_contains($visible, 'href="https://sipp.pn-natuna.go.id/list_jadwal_sidang"'), 'Stale recovery must show last update and direct schedule link.');
$expect(!str_contains($visible, '41/Pid.Sus') && !str_contains($stale, 'role="tab"') && !str_contains($stale, 'data-sipp-export'), 'Archives must never leak into active cards, tabs or exports.');
$expect(substr_count($stale, '<details') === 2 && !preg_match('~<details\b[^>]*\sopen\b~i', $stale), 'Both archive days must start collapsed.');
$expect((bool) preg_match('~<summary>Arsip jadwal: Kamis, 23 Jul\. 2026</summary>.*?41/Pid\.Sus.*?</details>~s', $stale), 'Archived cases must be grouped under the actual hearing date.');
$expect(!str_contains($stale, 'Tidak ada sidang besok'), 'An archived empty day is not tomorrow.');

$emptyDay = pn_natuna_sipp_parse_schedule('');
$missing = $render(['days' => ['today' => $emptyDay, 'tomorrow' => $emptyDay]], '2026-07-23');
$expect(str_contains($missing, 'Jadwal hari ini belum tersedia') && !str_contains($missing, '<details') && !str_contains($missing, 'Tidak ada sidang') && !str_contains($missing, 'Pembaruan terakhir'), 'Missing data is neither an archive nor a confirmed empty day.');
$fixture['days']['today'] = $emptyDay;
$partial = $render($fixture, '2026-07-23');
$expect(!str_contains($partial, 'id="sipp-tab-today"') && str_contains($partial, 'aria-controls="sipp-panel-tomorrow" aria-selected="true"') && str_contains($partial, 'aria-labelledby="sipp-tab-tomorrow">'), 'A fresh tomorrow remains accessible when today is unavailable.');

// Kontrak ekspor video/PNG: badge konteks, varian hari kosong, dan pipeline
// rekaman yang cukup ringan untuk 1080x1920.
$exportScript = file_get_contents(__DIR__ . '/../templates/pn_natuna_2026/js/sipp-export.js');
foreach ([
    "'Besok'" => 'badge konteks hari esok',
    'Tidak ada sidang besok' => 'varian hari kosong',
    'easeOutBack' => 'animasi spring',
    'captureStream(' => 'stream kanvas',
    'videoBitsPerSecond' => 'bitrate rekaman',
    'COVER_HOLD' => 'frame cover',
    'drawGridMode' => 'mode dua kolom',
    'cardBitmaps' => 'cache bitmap kartu',
    'SAFE_BOTTOM' => 'safe zone Reels',
] as $needle => $label) {
    $expect(str_contains($exportScript, $needle), 'Export script must keep ' . $label . '.');
}

// Kontrak cadangan database: saat sipp.pn-natuna.go.id menolak fetch server-side
// (SafeLine WAF, HTTP 468), label tanggal dan label pihak dibentuk lokal, bukan
// diambil dari HTML. Salah label akan menampilkan nama terdakwa sebagai pemohon.
$expect(
    pn_natuna_sipp_format_date_id(new DateTimeImmutable('2026-11-09', new DateTimeZone('Asia/Jakarta'))) === 'Senin, 09 Nov. 2026',
    'Fallback date label must match the public SIPP wording.'
);
$expect(
    pn_natuna_sipp_format_date_id(new DateTimeImmutable('2026-08-01', new DateTimeZone('Asia/Jakarta'))) === 'Sabtu, 01 Agu. 2026',
    'Fallback date label must use Indonesian month abbreviations.'
);
$dbRow = ['pihakPertama' => 'PENUNTUT UMUM', 'pihakKedua' => 'TERDAKWA SATU'];
$expect(pn_natuna_sipp_db_party('57/Pid.Sus/2026/PN Ntn', $dbRow) === ['label' => 'Terdakwa', 'name' => 'TERDAKWA SATU'], 'Criminal fallback must label the second party as Terdakwa.');
$expect(pn_natuna_sipp_db_party('22/Pdt.P/2026/PN Ntn', $dbRow) === ['label' => 'Pemohon', 'name' => 'PENUNTUT UMUM'], 'Voluntary petition fallback must label the first party as Pemohon.');
$expect(pn_natuna_sipp_db_party('19/Pdt.G/2026/PN Ntn', ['pihakPertama' => '1.NURHADIJAH<br />2.MARDIANA']) === ['label' => 'Penggugat', 'name' => '1.NURHADIJAH, 2.MARDIANA'], 'Civil fallback must flatten <br /> party lists.');
$expect(pn_natuna_sipp_db_party('6/Pid.Sus-Anak/2026/PN Ntn', $dbRow) === ['label' => '', 'name' => ''], 'Juvenile case must stay anonymous in fallback.');
$fallbackProbe = pn_natuna_sipp_refresh_from_db();
$expect($fallbackProbe === null || is_array($fallbackProbe), 'Database fallback must return data or null, never throw.');
if (is_array($fallbackProbe)) {
    $expect(isset($fallbackProbe['days']['today']['rows'], $fallbackProbe['days']['tomorrow']['rows']), 'Database fallback must expose both day buckets.');
    $expect(($fallbackProbe['_source'] ?? '') === 'db', 'Database fallback must be tagged so cron can report its origin.');
}

if ($failures) {
    fwrite(STDERR, implode(PHP_EOL, $failures) . PHP_EOL);
    exit(1);
}
echo "SIPP schedule contract: ok\n";
