<?php
/** Focused contract check for latest announcements showcase. */
define('_JEXEC', 1);
define('JPATH_BASE', dirname(__DIR__));
require_once JPATH_BASE . '/includes/defines.php';
require_once JPATH_BASE . '/includes/framework.php';
require_once JPATH_BASE . '/templates/pn_natuna_2026/youtube-feed.php';
require_once JPATH_BASE . '/templates/pn_natuna_2026/hero-slider.php';

$failures = [];
$expect = static function (bool $condition, string $message) use (&$failures): void {
    if (!$condition) {
        $failures[] = $message;
    }
};

$expect(function_exists('pn_natuna_render_latest_announcements'), 'Announcement renderer is missing.');

if (function_exists('pn_natuna_render_latest_announcements')) {
    $fixture = static function (int $id, string $title, string $date, array $images = [], string $intro = ''): object {
        return (object) [
            'id' => $id,
            'title' => $title,
            'alias' => 'pengumuman-' . $id,
            'catid' => 13,
            'created' => $date,
            'publish_up' => $date,
            'images' => json_encode($images, JSON_UNESCAPED_SLASHES),
            'introtext' => $intro,
        ];
    };
    $fixtures = [
        $fixture(901, 'Pengumuman 901', '2026-07-16 09:00:00', ['image_fulltext' => 'images/full-901.webp', 'image_intro' => 'images/intro-901.webp'], 'Ringkasan pertama.'),
        $fixture(902, 'Pengumuman 902', '2026-07-15 09:00:00', ['image_fulltext' => '', 'image_intro' => 'images/intro-902.webp']),
    ];
    $videos = array_merge(pn_natuna_youtube_pinned(), [
        ['id' => 'abcdefghijk', 'title' => 'Sidang keliling Natuna', 'published' => '2026-07-15T09:00:00+00:00', 'url' => 'https://www.youtube.com/watch?v=abcdefghijk', 'thumbnail' => 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg', 'source' => 'terbaru'],
        ['id' => 'lmnopqrstuv', 'title' => 'Pelayanan PTSP', 'published' => '2026-07-14T09:00:00+00:00', 'url' => 'https://www.youtube.com/watch?v=lmnopqrstuv', 'thumbnail' => 'https://i.ytimg.com/vi/lmnopqrstuv/hqdefault.jpg', 'source' => 'terbaru'],
        ['id' => 'wxyzABCDEFG', 'title' => 'Kegiatan pengadilan', 'published' => '2026-07-13T09:00:00+00:00', 'url' => 'https://www.youtube.com/watch?v=wxyzABCDEFG', 'thumbnail' => 'https://i.ytimg.com/vi/wxyzABCDEFG/hqdefault.jpg', 'source' => 'terbaru'],
        ['id' => 'HIJKLMNOPQR', 'title' => 'Video keenam', 'published' => '2026-07-12T09:00:00+00:00', 'url' => 'https://www.youtube.com/watch?v=HIJKLMNOPQR', 'thumbnail' => 'https://i.ytimg.com/vi/HIJKLMNOPQR/hqdefault.jpg', 'source' => 'terbaru'],
    ]);
    $render = static function (array $items, array $videoItems, ?DateTimeImmutable $now = null) : string {
        ob_start();
        pn_natuna_render_latest_announcements($items, $videoItems, $now);
        return (string) ob_get_clean();
    };

    $html = $render($fixtures, $videos);
    $expect(str_contains($html, '<h2 id="announcement-showcase-title">Pengumuman &amp; Video Terbaru</h2>'), 'Showcase heading is missing.');
    $expect(str_contains($html, 'href="/pengumuman"'), 'Archive action must target /pengumuman.');
    $expect(str_contains($html, 'youtube.com/channel/UCuPb35OggK2PKdW7Ed0qszA'), 'Official channel action is missing.');
    $expect(str_contains($html, 'Pengumuman 901') && !str_contains($html, 'Pengumuman 902'), 'Only the latest eligible article must lead the showcase.');
    $expect(substr_count($html, 'data-desk-video=') === 2, 'Only two videos are visible on the homepage.');
    $expect(str_contains($html, 'data-desk-video="-Di2t-yUZ1I"') && str_contains($html, 'data-desk-video="kQ0dMRp1W_g"'), 'The two pinned videos must be retained.');
    $expect(!str_contains($html, 'Sidang keliling Natuna') && str_contains($html, '/videos" target="_blank" rel="noopener noreferrer">Lihat semua video'), 'Extra videos must be available through the channel instead of crowding the homepage.');
    $pinnedOnly = $render($fixtures, pn_natuna_youtube_pinned());
    $expect(!str_contains($pinnedOnly, 'Lihat semua video') && str_contains($pinnedOnly, 'Kanal YouTube'), 'When only two videos are available, the official channel remains reachable.');
    $expect(!str_contains($html, '<iframe'), 'Initial markup must not contain an iframe.');
    $expect(strpos($html, 'Pengumuman 901') < strpos($html, 'Video PN Natuna'), 'The announcement must precede the video section in reading order.');
    $expect((bool) preg_match('/<a [^>]*href="https:\/\/www\.youtube\.com\/watch\?v=-Di2t-yUZ1I"[^>]*data-desk-video/s', $html), 'Video selection must link to YouTube without JavaScript.');
    $expect($render([], $videos) === '', 'Zero announcements must produce no markup.');

    $timed = clone $fixtures[0];
    $timed->metadata = '{"homepage_deadline":"2026-12-21","homepage_cta":"Baca syarat dan formasi","homepage_title":"Judul ringkas"}';
    $deadline = $render([$timed], $videos, new DateTimeImmutable('2026-12-21T16:59:59Z'));
    $expect(str_contains($deadline, '<time datetime="2026-12-21">21 Desember 2026</time>'), 'Deadline remains visible through the last second of its Jakarta date.');
    $expect(str_contains($deadline, 'Baca syarat dan formasi') && str_contains($deadline, 'Perbesar poster Judul ringkas'), 'Timed feature must offer distinct article and poster actions.');
    $expect(str_contains($deadline, '>Judul ringkas</h3>') && $timed->title === 'Pengumuman 901', 'Only the homepage display title is shortened.');
    $expired = $render([$timed], $videos, new DateTimeImmutable('2026-12-21T17:00:00Z'));
    $expect(!str_contains($expired, 'Batas pendaftaran') && !str_contains($expired, 'Baca syarat dan formasi'), 'Expired deadline must not be presented as active at Jakarta midnight.');
    $timed->metadata = '{"homepage_deadline":"2026-02-31"}';
    $invalid = $render([$timed], $videos, new DateTimeImmutable('2026-02-01T12:00:00+07:00'));
    $expect(!str_contains($invalid, 'Batas pendaftaran'), 'Invalid calendar dates must not roll over into a misleading deadline.');

    $expect(pn_natuna_announcement_image($fixtures[0]) === '/images/full-901.webp', 'Showcase image must prefer fulltext.');
    $expect(pn_natuna_announcement_image($fixtures[1]) === '/images/intro-902.webp', 'Showcase image must fall back to intro.');
    $expect(pn_natuna_hero_article_image($fixtures[0]) === '/images/intro-901.webp', 'Hero image precedence must remain intro-first.');
    $bodyOnly = (object) [
        'catid' => 12,
        'images' => '{}',
        'introtext' => '<p><img src="images/berita/foto-pertama.jpg" alt=""></p>',
        'fulltext' => '',
    ];
    $expect(pn_natuna_hero_article_image($bodyOnly) === '/images/berita/foto-pertama.jpg', 'Hero must fall back to the first body image when Joomla image fields are empty.');
}

$source = (string) file_get_contents(JPATH_BASE . '/templates/pn_natuna_2026/hero-slider.php');
$index = (string) file_get_contents(JPATH_BASE . '/templates/pn_natuna_2026/index.php');
$expect(str_contains($source, 'pn_natuna_hero_latest_articles(13, 1, $today)'), 'Renderer default must request a category 13 feature eligible on the Jakarta date.');
$expect(str_contains($index, "'/youtube-feed.php'"), 'Template bootstrap must include youtube-feed.php.');
if ($failures) {
    fwrite(STDERR, implode(PHP_EOL, $failures) . PHP_EOL);
    exit(1);
}
echo "latest announcements showcase contract: ok\n";
