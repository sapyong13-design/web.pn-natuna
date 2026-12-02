UPDATE #__modules
SET content = REPLACE(
    content,
    'href="https://www.youtube.com/@pengadilannegeriranai9849"',
    'href="https://www.youtube.com/channel/UCuPb35OggK2PKdW7Ed0qszA"'
)
WHERE id = 813 AND module = 'mod_custom' AND position = 'footer-social';
