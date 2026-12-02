-- Dates are calendar dates in Asia/Jakarta; retain the article after registration ends.
UPDATE #__content
SET metadata = JSON_SET(
    CASE WHEN JSON_VALID(metadata) THEN metadata ELSE '{}' END,
    '$.homepage_deadline', '2026-12-21',
    '$.homepage_cta', 'Baca syarat dan formasi'
)
WHERE catid = 13 AND alias = 'seleksi-cpns-mahkamah-agung-2026';
