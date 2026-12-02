-- Publikasi kategori Pengumuman. Replay tidak menimpa suntingan redaksi.
INSERT INTO #__content (
    asset_id, title, alias, introtext, `fulltext`, state, catid, created, created_by,
    created_by_alias, modified, modified_by, images, urls, attribs, version, ordering,
    metakey, metadesc, access, hits, metadata, featured, language, note, publish_up
)
SELECT 0,
    'Seleksi CPNS Mahkamah Agung RI Tahun Anggaran 2026',
    'seleksi-cpns-mahkamah-agung-2026',
    '<p>Mahkamah Agung Republik Indonesia membuka seleksi CPNS Tahun Anggaran 2026 untuk <strong>4.430 formasi secara nasional</strong>. Pendaftaran berlangsung pada <strong>27 November hingga 21 Desember 2026</strong> melalui portal SSCASN BKN. Pendaftaran dan seluruh tahapan seleksi tidak dipungut biaya.</p>',
    '<p>Seleksi ini diumumkan melalui Pengumuman Mahkamah Agung RI Nomor <strong>34/SEK/PENG.KP1.1.2/XI/2026</strong> tanggal 27 November 2026.</p>
<p><a href="https://sscasn.bkn.go.id/">Daftar melalui SSCASN BKN</a> · <a href="https://www.mahkamahagung.go.id/cms/media/15387">Unduh pengumuman resmi Mahkamah Agung (PDF)</a></p>
<h2>Formasi dan kualifikasi pendidikan</h2>
<p>Formasi tersebar di satuan kerja Mahkamah Agung dan badan peradilan di bawahnya. Jenis kebutuhan terdiri dari Umum, Penyandang Disabilitas, dan Putra/Putri Papua. Periksa program studi yang diterima, jenis kebutuhan yang tersedia, dan satuan kerja penempatan sebelum memilih jabatan.</p>
<table>
<caption>Jumlah kebutuhan nasional menurut kode formasi</caption>
<thead><tr><th scope="col">Kode</th><th scope="col">Jabatan dan jenjang pendidikan</th><th scope="col">Jumlah</th></tr></thead>
<tbody>
<tr><th scope="row">CHU</th><td>Analis Perkara Peradilan/Calon Hakim Peradilan Umum (S-1)</td><td>850</td></tr>
<tr><th scope="row">CHG</th><td>Analis Perkara Peradilan/Calon Hakim Peradilan Agama (S-1)</td><td>600</td></tr>
<tr><th scope="row">CHT</th><td>Analis Perkara Peradilan/Calon Hakim Peradilan Tata Usaha Negara (S-1)</td><td>150</td></tr>
<tr><th scope="row">KSD</th><td>Konselor SDM (S-1)</td><td>45</td></tr>
<tr><th scope="row">PKPT</th><td>Penata Keprotokolan (S-1)</td><td>120</td></tr>
<tr><th scope="row">PSTI</th><td>Penata Kelola Sistem dan Teknologi Informasi (S-1)</td><td>716</td></tr>
<tr><th scope="row">PTK</th><td>Penelaah Teknis Kebijakan (S-1, rumpun hukum)</td><td>510</td></tr>
<tr><th scope="row">PTKA</th><td>Penelaah Teknis Kebijakan (S-1 Akuntansi)</td><td>70</td></tr>
<tr><th scope="row">PTKS</th><td>Penelaah Teknis Kebijakan (S-1 Teknik Sipil)</td><td>20</td></tr>
<tr><th scope="row">PTKB</th><td>Penelaah Teknis Kebijakan (S-1 Ekonomi, Akuntansi, atau Manajemen)</td><td>100</td></tr>
<tr><th scope="row">PTKR</th><td>Penelaah Teknis Kebijakan (S-1 Arsitektur)</td><td>5</td></tr>
<tr><th scope="row">PBJ</th><td>Pengelola Pengadaan Barang/Jasa Ahli Pertama (S-1)</td><td>80</td></tr>
<tr><th scope="row">PHM</th><td>Pranata Hubungan Masyarakat Ahli Pertama (S-1)</td><td>3</td></tr>
<tr><th scope="row">ASDM</th><td>Asesor SDMA Ahli Pertama (S-1)</td><td>5</td></tr>
<tr><th scope="row">PWT</th><td>Perawat Terampil (D-III)</td><td>5</td></tr>
<tr><th scope="row">PNP</th><td>Pengelola Penanganan Perkara (D-III)</td><td>100</td></tr>
<tr><th scope="row">PDDI</th><td>Pengolah Data dan Informasi (D-III)</td><td>145</td></tr>
<tr><th scope="row">PTP</th><td>Pengadministrasi Perkantoran/Petugas Pengamanan Persidangan (SLTA sederajat)</td><td>906</td></tr>
</tbody>
<tfoot><tr><th scope="row" colspan="2">Total</th><td>4.430</td></tr></tfoot>
</table>
<h2>Persyaratan utama</h2>
<ul>
<li>Pelamar adalah Warga Negara Indonesia dengan pendidikan yang sesuai. Usia saat melamar 18–35 tahun, kecuali untuk Pengadministrasi Perkantoran/Petugas Pengamanan Persidangan: 18–25 tahun. Batas usia maksimum dihitung tepat pada 0 bulan dan 0 hari.</li>
<li>IPK minimal 3,00 dari 4,00 untuk calon hakim dan 2,75 dari 4,00 untuk jabatan S-1/D-III lainnya. Untuk SLTA sederajat, rata-rata nilai minimal 7,0 dari 10,0.</li>
<li>Sertifikat kemampuan bahasa Inggris diwajibkan untuk semua jabatan kecuali Pengadministrasi Perkantoran/Petugas Pengamanan Persidangan. Ambang skor berbeda menurut jabatan; sertifikat dilengkapi setelah lulus SKD sesuai petunjuk pengumuman resmi.</li>
<li>Pelamar Perawat Terampil wajib memiliki STR yang masih berlaku. Jabatan Pengadministrasi Perkantoran/Petugas Pengamanan Persidangan mensyaratkan tinggi badan minimal 165 cm untuk pria dan 158 cm untuk wanita serta status belum atau tidak pernah menikah selama proses seleksi sampai dengan pendidikan.</li>
<li>Untuk kebutuhan Penyandang Disabilitas, siapkan surat keterangan dokter Rumah Sakit Pemerintah/Puskesmas dan tautan video aktivitas mandiri. Untuk kebutuhan Putra/Putri Papua, siapkan akta kelahiran atau surat keterangan lahir serta surat keterangan dari Kepala Desa/Kepala Suku.</li>
</ul>
<h2>Cara mendaftar</h2>
<ol>
<li>Buat akun di <a href="https://sscasn.bkn.go.id/">SSCASN BKN</a> menggunakan NIK dan nomor KK atau NIK kepala keluarga sesuai ketentuan portal.</li>
<li>Pilih instansi <strong>Mahkamah Agung</strong>, jenis kebutuhan, dan jabatan yang sesuai. Lengkapi data serta unggah hasil pindai dokumen asli berwarna yang jelas dan dapat dibuka.</li>
<li>Periksa kembali isian dan dokumen, selesaikan pendaftaran, lalu cetak Kartu Pendaftaran. Baca Bab V pengumuman resmi untuk daftar dokumen dan format yang berlaku.</li>
</ol>
<h2>Tahapan dan jadwal utama</h2>
<p>Seleksi terdiri dari seleksi administrasi, Seleksi Kompetensi Dasar (SKD) berbobot 40%, dan Seleksi Kompetensi Bidang (SKB) berbobot 60%. Pelamar yang ingin menggunakan nilai SKD tahun anggaran 2024 harus memenuhi ketentuan Bab VI pengumuman resmi.</p>
<table>
<caption>Jadwal utama menurut pengumuman 27 November 2026</caption>
<thead><tr><th scope="col">Tahap</th><th scope="col">Jadwal</th></tr></thead>
<tbody>
<tr><th scope="row">Pendaftaran</th><td>27 November–21 Desember 2026</td></tr>
<tr><th scope="row">Seleksi administrasi</th><td>30 November 2026–4 Januari 2027</td></tr>
<tr><th scope="row">Hasil seleksi administrasi</th><td>5–8 Januari 2027</td></tr>
<tr><th scope="row">Masa sanggah administrasi</th><td>9–11 Januari 2027</td></tr>
<tr><th scope="row">Pelaksanaan SKD</th><td>2–21 Februari 2027</td></tr>
<tr><th scope="row">Pelaksanaan SKB</th><td>30 Maret–6 April 2027</td></tr>
<tr><th scope="row">Pelaksanaan SKB Non-CAT</th><td>3–12 April 2027</td></tr>
<tr><th scope="row">Pengumuman hasil CPNS</th><td>15–20 April 2027</td></tr>
</tbody>
</table>
<p>Jadwal dapat berubah. Pantau <a href="https://sscasn.bkn.go.id/">SSCASN BKN</a> dan <a href="https://www.mahkamahagung.go.id/id/pengumuman/7671/ma-umumkan-seleksi-pengadaan-pegawai-negeri-sipil-di-lingkungan-mahkamah-agung-republik-indonesia-tahun-anggaran-2026">halaman pengumuman Mahkamah Agung</a> untuk informasi resmi. Jangan membayar pihak yang menjanjikan kelulusan.</p>
<p>Helpdesk seleksi Mahkamah Agung: <a href="mailto:rekrutmen.casn@mahkamahagung.go.id">rekrutmen.casn@mahkamahagung.go.id</a> atau WhatsApp 0822-11011-667 pada hari kerja pukul 09.00–15.00 WIB.</p>',
    1, 13, UTC_TIMESTAMP(), 0, '', UTC_TIMESTAMP(), 0,
    JSON_OBJECT(
        'image_intro', 'images/pengumuman/seleksi-cpns-mahkamah-agung-2026.webp',
        'image_intro_alt', 'Poster seleksi CPNS Mahkamah Agung RI 2026: 4.430 formasi nasional, pendaftaran 27 November–21 Desember 2026 melalui SSCASN BKN.',
        'image_fulltext', 'images/pengumuman/seleksi-cpns-mahkamah-agung-2026.webp',
        'image_fulltext_caption', 'Infografik ringkasan pengumuman seleksi CPNS Mahkamah Agung RI Tahun Anggaran 2026.'
    ),
    '{}', '{}', 1, 0,
    'cpns 2026, mahkamah agung, sscasn, formasi, pengumuman',
    'Seleksi CPNS Mahkamah Agung RI Tahun Anggaran 2026: 4.430 formasi nasional. Pendaftaran 27 November–21 Desember 2026 melalui SSCASN BKN.',
    1, 0, '{}', 0, '*', '', UTC_TIMESTAMP()
WHERE NOT EXISTS (
    SELECT 1 FROM #__content WHERE catid = 13 AND alias = 'seleksi-cpns-mahkamah-agung-2026'
);
