-- Use a shorter headline in the homepage showcase, not in the article itself.
UPDATE #__content
SET metadata = JSON_SET(
    CASE WHEN JSON_VALID(metadata) THEN metadata ELSE '{}' END,
    '$.homepage_title', 'Seleksi CPNS Mahkamah Agung 2026'
)
WHERE catid = 13 AND alias = 'seleksi-cpns-mahkamah-agung-2026';
