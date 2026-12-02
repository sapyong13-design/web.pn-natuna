<?php

/**
 * Hero Slider PN Natuna.
 * Slide 1: Selamat datang (sapaan dinamis + status layanan) + foto gedung.
 * Slide 2: Berita & Pengumuman interaktif (tab + preview gambar + excerpt).
 */

defined('_JEXEC') or die;

use Joomla\CMS\Factory;
use Joomla\CMS\Router\Route;

function pn_natuna_hero_latest_articles(int $catId, int $limit = 4, ?string $highlightDate = null): array
{
    try {
        $db = Factory::getDbo();
        $now = Factory::getDate()->toSql();
        $levels = array_map('intval', Factory::getUser()->getAuthorisedViewLevels());
        $query = $db->getQuery(true)
            // `metadata` ikut dipilih: kartu pengumuman membaca `metadata.card_image`
            // untuk memutuskan apakah klik langsung menuju laman instansi pengirim.
            ->select($db->quoteName(['a.id', 'a.title', 'a.alias', 'a.catid', 'a.created', 'a.publish_up', 'a.images', 'a.introtext', 'a.fulltext', 'a.metadesc', 'a.metadata']))
            ->from($db->quoteName('#__content', 'a'))
            ->innerJoin($db->quoteName('#__categories', 'c') . ' ON ' . $db->quoteName('c.id') . ' = ' . $db->quoteName('a.catid'))
            ->where($db->quoteName('a.state') . ' = 1')
            ->where($db->quoteName('c.published') . ' = 1')
            ->whereIn($db->quoteName('a.access'), $levels)
            ->whereIn($db->quoteName('c.access'), $levels)
            ->where($db->quoteName('a.catid') . ' = ' . (int) $catId)
            ->where($db->quoteName('a.alias') . ' NOT LIKE ' . $db->quote('%berita-dan-pengumuman%'))
            ->where('(' . $db->quoteName('a.publish_up') . ' IS NULL OR ' . $db->quoteName('a.publish_up') . ' = ' . $db->quote($db->getNullDate()) . ' OR ' . $db->quoteName('a.publish_up') . ' <= ' . $db->quote($now) . ')')
            ->where('(' . $db->quoteName('a.publish_down') . ' IS NULL OR ' . $db->quoteName('a.publish_down') . ' = ' . $db->quote($db->getNullDate()) . ' OR ' . $db->quoteName('a.publish_down') . ' >= ' . $db->quote($now) . ')')
            ->order('CASE WHEN ' . $db->quoteName('a.publish_up') . ' > ' . $db->quote('2000-01-02 00:00:00') . ' THEN ' . $db->quoteName('a.publish_up') . ' ELSE ' . $db->quoteName('a.created') . ' END DESC')
            ->setLimit($limit);
        if ($highlightDate !== null) {
            $metadata = 'CASE WHEN JSON_VALID(a.metadata) THEN a.metadata ELSE ' . $db->quote('{}') . ' END';
            $deadline = 'REPLACE(JSON_EXTRACT(' . $metadata . ', ' . $db->quote('$.homepage_deadline') . '), ' . $db->quote('"') . ', ' . $db->quote('') . ')';
            $query->where('(' . $deadline . ' IS NULL OR ' . $deadline . ' NOT LIKE ' . $db->quote('____-__-__') . ' OR ' . $deadline . ' >= ' . $db->quote($highlightDate) . ')');
        }
        $db->setQuery($query);
        $items = $db->loadObjectList() ?: [];
        foreach ($items as $item) {
            if (!empty($item->publish_up) && $item->publish_up > '2000-01-02 00:00:00') {
                $item->created = $item->publish_up;
            }
        }
        return $items;
    } catch (Throwable $e) {
        return [];
    }
}

function pn_natuna_hero_date(string $created): string
{
    $months = [1 => 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    $ts = strtotime($created);
    if (!$ts) {
        return '';
    }
    return date('j', $ts) . ' ' . $months[(int) date('n', $ts)];
}

function pn_natuna_hero_is_new(string $created): bool
{
    $ts = strtotime($created);
    return $ts && (time() - $ts) < 7 * 86400;
}

function pn_natuna_hero_excerpt(?string $introtext, int $length = 90): string
{
    $text = trim(preg_replace('/\s+/u', ' ', strip_tags((string) $introtext)));
    if ($text === '' || mb_strlen($text) <= $length) {
        return $text;
    }
    // Potong di batas kata, bukan di tengah kata. Pemotongan per karakter
    // menghasilkan "upay..." dan "membe..." yang terbaca seperti teks rusak.
    $cut = mb_substr($text, 0, $length + 1);
    $lastSpace = mb_strrpos($cut, ' ');
    if ($lastSpace !== false && $lastSpace >= (int) ($length * 0.6)) {
        $cut = mb_substr($cut, 0, $lastSpace);
    } else {
        $cut = mb_substr($cut, 0, $length);
    }
    return rtrim($cut, " \t\n\r\0\x0B.,;:-") . '&hellip;';
}

function pn_natuna_hero_article_url(object $article, int $catId): string
{
    try {
        return Route::_('index.php?option=com_content&view=article&id=' . (int) $article->id . ':' . $article->alias . '&catid=' . (int) $catId);
    } catch (Throwable $e) {
        return '/berita-dan-pengumuman';
    }
}

function pn_natuna_hero_article_image(object $article): string
{
    $fallback = (int) ($article->catid ?? 0) === 13
        ? '/images/brand/pengumuman-resmi-pn-natuna.webp?v=20261120-logo'
        : '/images/sejarah/sejarah-pn-natuna.jpg';
    $decoded = json_decode((string) ($article->images ?? ''), true) ?: [];
    $img = trim((string) ($decoded['image_intro'] ?? '')) ?: trim((string) ($decoded['image_fulltext'] ?? ''));
    if ($img === '') {
        $helper = JPATH_SITE . '/plugins/content/pnnatunaimagevariants/src/Helper/VariantMaker.php';
        if (is_file($helper)) {
            require_once $helper;
        }
        if (class_exists(\Joomla\Plugin\Content\Pnnatunaimagevariants\Helper\VariantMaker::class)) {
            $img = \Joomla\Plugin\Content\Pnnatunaimagevariants\Helper\VariantMaker::firstImage(
                (string) ($article->introtext ?? ''),
                (string) ($article->fulltext ?? '')
            );
        }
    }
    if ($img === '') {
        return $fallback;
    }

    return '/' . ltrim(explode('#', $img)[0], '/');
}

function pn_natuna_hero_article_srcset(string $image): string
{
    $helper = JPATH_SITE . '/plugins/content/pnnatunaimagevariants/src/Helper/VariantMaker.php';
    if (is_file($helper)) {
        require_once $helper;
    }
    if (!class_exists(\Joomla\Plugin\Content\Pnnatunaimagevariants\Helper\VariantMaker::class)) {
        return '';
    }

    return \Joomla\Plugin\Content\Pnnatunaimagevariants\Helper\VariantMaker::srcset(JPATH_SITE, $image);
}

function pn_natuna_announcement_image(object $article): string
{
    // `metadata.card_image` didahulukan: pengumuman yang bannernya sudah ditanam di
    // badan artikel tidak mengisi `images.*`, karena templat artikel merender gambar
    // intro sebagai bingkai 16:9 dan banner portrait akan tampil gepeng.
    $metadata = json_decode((string) ($article->metadata ?? ''), true) ?: [];
    $img = trim((string) ($metadata['card_image'] ?? ''));
    if ($img === '') {
        $decoded = json_decode((string) ($article->images ?? ''), true) ?: [];
        $img = trim((string) ($decoded['image_fulltext'] ?? ''));
        if ($img === '') {
            $img = trim((string) ($decoded['image_intro'] ?? ''));
        }
    }
    if ($img === '') {
        return '/images/brand/pengumuman-resmi-pn-natuna.webp?v=20261120-logo';
    }
    return '/' . ltrim(explode('#', $img)[0], '/');
}

/**
 * Gambar pengumuman berbentuk dokumen (portrait) tidak boleh dipotong `object-fit:
 * cover`: kop surat dan blok tanda tangan hilang. Fungsi ini memeriksa rasio berkas
 * supaya template bisa menampilkannya utuh di dalam kartu.
 */
function pn_natuna_announcement_is_portrait(string $image): bool
{
    $path = JPATH_SITE . parse_url($image, PHP_URL_PATH);
    if (!is_file($path)) {
        return false;
    }
    $size = @getimagesize($path);

    return $size !== false && $size[1] > $size[0] * 1.05;
}

function pn_natuna_announcement_date(string $created): string
{
    $months = [1 => 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    $ts = strtotime($created);
    return $ts ? date('j', $ts) . ' ' . $months[(int) date('n', $ts)] . ' ' . date('Y', $ts) : '';
}
function pn_natuna_render_latest_announcements(?array $articles = null, ?array $videos = null, ?DateTimeImmutable $now = null): void
{
    $jakarta = new DateTimeZone('Asia/Jakarta');
    $today = ($now ?? new DateTimeImmutable('now', $jakarta))->setTimezone($jakarta)->format('Y-m-d');
    $articles ??= pn_natuna_hero_latest_articles(13, 1, $today);
    if (!$articles) {
        return;
    }
    $videos ??= function_exists('pn_natuna_youtube_load_cache') ? pn_natuna_youtube_load_cache() : [];
    $moreVideos = count($videos) > 2;
    $videos = array_slice(array_values($videos), 0, 2);
    if (!$videos && function_exists('pn_natuna_youtube_pinned')) {
        $videos = pn_natuna_youtube_pinned();
    }
    $feature = array_values($articles)[0];
    $metadata = json_decode((string) ($feature->metadata ?? ''), true) ?: [];
    $date = $metadata['homepage_deadline'] ?? '';
    $deadline = is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date)
        ? DateTimeImmutable::createFromFormat('!Y-m-d', $date, $jakarta)
        : false;
    $timed = $deadline !== false && $deadline->format('Y-m-d') === $date && $date >= $today;
    $image = pn_natuna_announcement_image($feature);
    $srcset = pn_natuna_hero_article_srcset($image);
    $size = is_file(JPATH_ROOT . $image) ? getimagesize(JPATH_ROOT . $image) : false;
    $href = pn_natuna_hero_article_url($feature, 13);
    $cta = $timed ? (trim((string) ($metadata['homepage_cta'] ?? '')) ?: 'Baca pengumuman') : 'Baca pengumuman';
    $shortTitle = trim((string) ($metadata['homepage_title'] ?? '')) ?: $feature->title;
    $excerpt = $timed ? '' : pn_natuna_hero_excerpt($feature->introtext ?: ($feature->metadesc ?? '') ?: ($feature->fulltext ?? ''), 180);
    $escape = static fn(string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
    $arrow = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
    ?>
    <section class="court-desk" aria-labelledby="announcement-showcase-title" data-court-desk>
      <header class="court-desk__head">
        <h2 id="announcement-showcase-title">Pengumuman &amp; Video Terbaru</h2>
        <a href="/pengumuman">Arsip pengumuman <?php echo $arrow; ?></a>
      </header>
      <div class="court-desk__body">
      <article class="court-desk__story" aria-labelledby="court-desk-story-title">
        <a class="court-desk__poster" href="<?php echo $escape($image); ?>" target="_blank" rel="noopener" data-desk-poster aria-label="Perbesar poster <?php echo $escape($shortTitle); ?>">
          <img src="<?php echo $escape($image); ?>"<?php if ($srcset !== '') : ?> srcset="<?php echo $escape($srcset); ?>" sizes="auto, 180px"<?php endif; ?><?php if ($size !== false) : ?> width="<?php echo (int) $size[0]; ?>" height="<?php echo (int) $size[1]; ?>"<?php endif; ?> alt="" loading="lazy" decoding="async">
          <span>Perbesar</span>
        </a>
        <div class="court-desk__story-copy">
          <h3 id="court-desk-story-title"><?php echo $escape($shortTitle); ?></h3>
          <?php if ($timed) : ?>
            <dl class="court-desk__deadline">
              <dt>Batas pendaftaran</dt>
              <dd><time datetime="<?php echo $date; ?>"><?php echo $escape(pn_natuna_announcement_date($date)); ?></time></dd>
            </dl>
          <?php else : ?>
            <p class="court-desk__date"><?php echo $escape(pn_natuna_announcement_date($feature->created)); ?></p>
            <?php if ($excerpt !== '') : ?><p class="court-desk__excerpt"><?php echo $excerpt; ?></p><?php endif; ?>
          <?php endif; ?>
          <a class="court-desk__article-link is-primary" href="<?php echo $escape($href); ?>"><?php echo $escape($cta); ?> <?php echo $arrow; ?></a>
        </div>
      </article>
      <?php if ($videos) : ?>
        <section class="court-desk__screening" aria-labelledby="court-desk-videos">
          <h3 id="court-desk-videos">Video PN Natuna</h3>
          <ul class="court-desk__playlist">
            <?php foreach ($videos as $video) : ?>
              <?php $videoLabel = match ($video['id']) {
                  '-Di2t-yUZ1I' => 'Profil Pengadilan',
                  'kQ0dMRp1W_g' => 'Panduan e-Berpadu',
                  default => $video['title'],
              }; ?>
              <li>
                <a class="court-desk__video" href="<?php echo $escape($video['url']); ?>" data-desk-video="<?php echo $escape($video['id']); ?>" data-video-title="<?php echo $escape($video['title']); ?>" aria-label="Putar video: <?php echo $escape($videoLabel); ?>">
                  <img src="<?php echo $escape($video['thumbnail']); ?>" alt="" width="120" height="68" loading="lazy" decoding="async">
                  <strong><?php echo $escape($videoLabel); ?></strong>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 11 7-11 7z"/></svg>
                </a>
              </li>
            <?php endforeach; ?>
          </ul>
          <a class="court-desk__channel" href="https://www.youtube.com/channel/UCuPb35OggK2PKdW7Ed0qszA/videos" target="_blank" rel="noopener noreferrer"><?php echo $moreVideos ? 'Lihat semua video' : 'Kanal YouTube'; ?> <?php echo $arrow; ?></a>
        </section>
      <?php endif; ?>
      </div>
      <dialog class="court-desk__dialog" aria-labelledby="court-desk-dialog-title" data-desk-dialog>
        <header>
          <h3 id="court-desk-dialog-title"></h3>
          <form method="dialog"><button type="submit" autofocus>Tutup</button></form>
        </header>
        <div class="court-desk__dialog-media" data-desk-media></div>
        <footer><a data-desk-source target="_blank" rel="noopener noreferrer"></a></footer>
      </dialog>
    </section>
    <?php
}

function pn_natuna_hero_render_tab_list(array $items, int $catId, string $panel, bool $active): void
{
    ?>
    <ul id="hero-panel-<?php echo $panel; ?>" class="hero-tab-list<?php echo $active ? ' is-active' : ''; ?>" data-hero-panel="<?php echo $panel; ?>" role="tabpanel" aria-labelledby="hero-tab-<?php echo $panel; ?>" <?php echo $active ? '' : 'hidden'; ?>>
      <?php if ($items) : foreach ($items as $item) :
          $itemImage = pn_natuna_hero_article_image($item);
          $itemSrcset = pn_natuna_hero_article_srcset($itemImage);
      ?>
        <li>
          <a href="<?php echo htmlspecialchars(pn_natuna_hero_article_url($item, $catId), ENT_QUOTES, 'UTF-8'); ?>"
             data-image="<?php echo htmlspecialchars($itemImage, ENT_QUOTES, 'UTF-8'); ?>"
             data-srcset="<?php echo htmlspecialchars($itemSrcset, ENT_QUOTES, 'UTF-8'); ?>"
             data-caption="<?php echo htmlspecialchars($item->title, ENT_QUOTES, 'UTF-8'); ?>"<?php echo pn_natuna_announcement_is_portrait($itemImage) ? ' data-portrait="1"' : ''; ?>>
            <time><?php echo pn_natuna_hero_date($item->created); ?></time>
            <?php /* Hanya tampil di mobile: di sana panel pratinjau besar disembunyikan,
                      jadi tanpa ini daftar berita jadi teks polos tanpa satu gambar pun. */ ?>
            <span class="hero-item-thumb" aria-hidden="true">
              <img src="<?php echo htmlspecialchars($itemImage, ENT_QUOTES, 'UTF-8'); ?>"
                   <?php if ($itemSrcset !== '') : ?>srcset="<?php echo htmlspecialchars($itemSrcset, ENT_QUOTES, 'UTF-8'); ?>" sizes="(max-width: 900px) 68px, 1px"<?php endif; ?>
                   alt="" width="160" height="120" loading="lazy" decoding="async">
            </span>
            <span class="hero-item-body">
              <span class="hero-item-title">
                <?php echo htmlspecialchars($item->title, ENT_QUOTES, 'UTF-8'); ?>
                <?php if (pn_natuna_hero_is_new($item->created)) : ?><span class="hero-badge-new">Baru</span><?php endif; ?>
              </span>
              <?php $excerpt = pn_natuna_hero_excerpt($item->introtext ?? ''); ?>
              <em class="hero-item-excerpt"><?php echo $excerpt; ?></em>
            </span>
          </a>
        </li>
      <?php endforeach; else : ?>
        <li class="hero-tab-empty"><a href="/berita-dan-pengumuman">Belum ada data terbaru &mdash; lihat arsip</a></li>
      <?php endif; ?>
    </ul>
    <?php
}

/** Jumlah agenda sidang hari ini dari cache SIPP; 0 bila cache belum tersedia. */
function pn_natuna_hero_agenda_today(): int
{
    if (!function_exists('pn_natuna_sipp_load_cache')) {
        return 0;
    }
    try {
        $rows = pn_natuna_sipp_load_cache()['days']['today']['rows'] ?? [];
        return is_array($rows) ? count($rows) : 0;
    } catch (Throwable $e) {
        return 0;
    }
}


function pn_natuna_render_hero_slider(): void
{
    $berita = pn_natuna_hero_latest_articles(12, 4);
    $pengumuman = pn_natuna_hero_latest_articles(13, 4, (new DateTimeImmutable('today', new DateTimeZone('Asia/Jakarta')))->format('Y-m-d'));

    $agendaToday = pn_natuna_hero_agenda_today();
    $sippStatus = function_exists('pn_natuna_sipp_day_status')
        ? pn_natuna_sipp_day_status('today')
        : ['stale' => false, 'updated' => ''];
    $sippStale = (bool) ($sippStatus['stale'] ?? false);
    $previewImg = $berita ? pn_natuna_hero_article_image($berita[0]) : '/images/sejarah/sejarah-pn-natuna.jpg';
    $previewSrcset = pn_natuna_hero_article_srcset($previewImg);
    $previewCaption = $berita ? $berita[0]->title : 'Berita Pengadilan Negeri Natuna';
    ?>
    <div class="hero-slider hero-cinema" data-interval="7000">
      <div class="hero-backdrop" aria-hidden="true">
        <span class="hero-backdrop-image"><img src="/images/hero/gedung-pn-natuna-2026-graded.webp" srcset="/images/hero/gedung-pn-natuna-2026-graded-480.webp 480w, /images/hero/gedung-pn-natuna-2026-graded-768-q68.webp 768w, /images/hero/gedung-pn-natuna-2026-graded-1200.webp 1200w, /images/hero/gedung-pn-natuna-2026-graded.webp 1536w" sizes="100vw" alt="" width="1536" height="1024" fetchpriority="high" decoding="async"></span>
      </div>
      <span class="hero-photo-chip">Gedung Pengadilan Negeri Natuna &middot; Ranai, Kepulauan Riau</span>

      <!-- aria-live diatur JS: "off" selama rotasi otomatis supaya pembaca layar
           tidak diinterupsi tiap 7 detik, "polite" begitu dijeda atau dikendalikan
           manual - saat itu pergantian memang hasil tindakan pengguna. -->
      <div class="hero-slides" aria-live="off">

        <div class="hero-slide hero-slide-welcome is-active" role="group" aria-label="Selamat datang">
          <div class="hero-copy hero-welcome-copy">
            <!-- Status PTSP pindah ke ribbon operasional di bawah. Satu fakta
                 tidak boleh muncul dua kali dalam hero yang sama. -->
            <h2><span class="hero-welcome-label">Selamat Datang di</span>Pengadilan Negeri Natuna Kelas II</h2>
            <p class="hero-intro hero-intro-desktop">Memberikan layanan peradilan yang cepat, transparan, dan mudah diakses bagi masyarakat di seluruh wilayah hukum Pengadilan Negeri Natuna.</p>
            <p class="hero-intro hero-intro-mobile">Layanan peradilan yang cepat, transparan, dan mudah diakses di seluruh wilayah hukum Pengadilan Negeri Natuna.</p>
            <div class="hero-service-ribbon" role="group" aria-label="Status operasional pengadilan">
              <p class="hero-ribbon-status" data-service-status hidden>
                <span>Status PTSP</span>
                <strong>Memuat status layanan&hellip;</strong>
              </p>
              <p class="hero-ribbon-status<?php echo $sippStale ? ' is-stale' : ''; ?>">
                <span>Jadwal sidang</span>
                <?php if ($sippStale) : ?>
                  <strong>Perlu diperbarui</strong>
                  <small>Cek SIPP melalui tombol di bawah</small>
                <?php else : ?>
                  <strong><?php echo (int) $agendaToday; ?> perkara hari ini</strong>
                  <small>Data terbaru dari SIPP</small>
                <?php endif; ?>
              </p>
            </div>
            <div class="hero-actions hero-actions-primary">
              <a class="is-primary" href="/layanan-publik">Layanan Pengadilan</a>
              <a href="https://sipp.pn-natuna.go.id/" target="_blank" rel="noopener">Telusuri Perkara</a>
            </div>
          </div>
        </div>


        <div class="hero-slide hero-slide-news" role="group" aria-label="Berita dan pengumuman terbaru">
          <div class="hero-copy hero-news-panel">
            <h2>Berita &amp; Pengumuman</h2>
            <div class="hero-tabs" role="tablist" aria-label="Pilih jenis informasi">
              <button id="hero-tab-berita" type="button" class="is-active" data-hero-tab="berita" role="tab" aria-controls="hero-panel-berita" aria-selected="true" tabindex="0">Berita</button>
              <button id="hero-tab-pengumuman" type="button" data-hero-tab="pengumuman" role="tab" aria-controls="hero-panel-pengumuman" aria-selected="false" tabindex="-1">Pengumuman</button>
            </div>
            <div class="hero-tab-panels">
            <?php pn_natuna_hero_render_tab_list($berita, 12, 'berita', true); ?>
            <?php pn_natuna_hero_render_tab_list($pengumuman, 13, 'pengumuman', false); ?>
            </div>
            <div class="hero-actions">
              <a class="is-primary" href="/berita-dan-pengumuman">Lihat Semua Berita &amp; Pengumuman</a>
            </div>
          </div>
          <figure class="hero-media hero-news-media<?php echo pn_natuna_announcement_is_portrait($previewImg) ? ' is-portrait' : ''; ?>">
            <img id="hero-news-preview"
                 src="<?php echo htmlspecialchars($previewImg, ENT_QUOTES, 'UTF-8'); ?>"
                 <?php if ($previewSrcset !== '') : ?>srcset="<?php echo htmlspecialchars($previewSrcset, ENT_QUOTES, 'UTF-8'); ?>" sizes="(max-width: 900px) 1px, 50vw"<?php endif; ?>
                 alt="<?php echo htmlspecialchars($previewCaption, ENT_QUOTES, 'UTF-8'); ?>" width="800" height="600" loading="lazy" decoding="async">
            <figcaption id="hero-news-caption"><?php echo htmlspecialchars($previewCaption, ENT_QUOTES, 'UTF-8'); ?></figcaption>
          </figure>
        </div>

      </div>

      <div class="hero-slider-controls">
        <button type="button" class="hero-nav hero-nav-prev" data-hero-nav="-1" aria-label="Slide sebelumnya">&#8249;</button>
        <div class="hero-slider-dots">
          <button type="button" data-hero-slide="0" class="is-active" aria-label="Slide selamat datang" aria-pressed="true"></button>
          <button type="button" data-hero-slide="1" aria-label="Slide berita dan pengumuman" aria-pressed="false"></button>
        </div>
        <button type="button" class="hero-nav hero-nav-next" data-hero-nav="1" aria-label="Slide berikutnya">&#8250;</button>
        <p class="hero-slider-count" data-hero-count aria-hidden="true">1 dari 2</p>
        <button type="button" class="hero-pause" data-hero-pause aria-pressed="false" aria-label="Jeda pergantian slide otomatis">
          <span class="hero-pause__glyph" aria-hidden="true"></span>
        </button>
      </div>
    </div>
    <?php
}
