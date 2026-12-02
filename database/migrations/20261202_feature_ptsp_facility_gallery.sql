UPDATE #__modules
SET content = REPLACE(REPLACE(REPLACE(
    content,
    'class="facility-card" href="/jenis-layanan-ptsp"',
    'class="facility-card facility-card--featured" href="/jenis-layanan-ptsp"'),
    'Area layanan terpadu satu pintu.',
    'Mulai di sini saat datang ke kantor.'),
    'sizes="(max-width: 760px) calc(100vw - 40px), 280px"',
    'sizes="auto, (max-width: 760px) calc(100vw - 64px), 480px"')
WHERE id = 480 AND module = 'mod_custom' AND position = 'home-facilities';
