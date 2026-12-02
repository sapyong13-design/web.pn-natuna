document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.main-menu-list');
  const close = document.querySelector('.menu-close');
  const backdrop = document.querySelector('.menu-backdrop');
  setupAmpuhDirectory();
  setupCourtDesk();
  setupFacilityGallery();
  setupMobileMenuFilter();
  setupMobileRailStatus();
  setupTransparencyArchives();
  setupIntegrityNotice();
  const mobileQuery = window.matchMedia('(max-width: 1100px)');

  if (!toggle || !menu) {
    setupAccessibilityTools();
    setupEditorialArticleShare();
    setupEditorialArticleToc();
    return;
  }

  let trigger = toggle;
  let lockedScrollY = 0;
  const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const parents = Array.from(menu.querySelectorAll('li.parent, li.deeper')).filter((item) => {
    const child = Array.from(item.children).find((element) => element.tagName === 'UL');
    return Boolean(child);
  });
  const normalizeLabel = (value) => value.replace(/\s+/g, ' ').trim();
  parents.forEach((item) => {
    const child = Array.from(item.children).find((element) => element.tagName === 'UL');
    const link = Array.from(item.children).find((element) => element.matches('a[href]'));
    if (!child || !link || child.querySelector(':scope > .mobile-menu-summary-item')) return;
    const summaryItem = document.createElement('li');
    summaryItem.className = 'mobile-menu-summary-item';
    const summaryLink = document.createElement('a');
    summaryLink.className = 'mobile-menu-summary-link';
    summaryLink.href = link.href;
    summaryLink.textContent = `Ringkasan ${normalizeLabel(link.textContent)}`;
    summaryItem.appendChild(summaryLink);
    child.prepend(summaryItem);
  });
  const addMobileGroupLabels = (parentHref, groups) => {
    const parentLink = Array.from(menu.querySelectorAll(':scope a[href]')).find((link) => new URL(link.href).pathname === parentHref);
    const list = parentLink?.parentElement.querySelector(':scope > ul');
    if (!list) return;
    groups.forEach(({ label, before }) => {
      const target = Array.from(list.children).find((item) => {
        const link = item.querySelector(':scope > a[href]');
        return link && new URL(link.href).pathname.endsWith(`/${before}`);
      });
      if (!target || list.querySelector(`[data-mobile-menu-group="${before}"]`)) return;
      const heading = document.createElement('li');
      heading.className = 'mobile-menu-group-label';
      heading.dataset.mobileMenuGroup = before;
      heading.textContent = label;
      target.insertAdjacentElement('beforebegin', heading);
    });
  };
  addMobileGroupLabels('/transparansi', [
    { label: 'Akuntabilitas Kinerja', before: 'ringkasan-lkjip' },
    { label: 'Keuangan', before: 'laporan-realisasi-anggaran' },
    { label: 'Survei & Integritas', before: 'laporan-skm' },
    { label: 'Informasi Publik', before: 'e-brosur' },
  ]);
  addMobileGroupLabels('/informasi-perkara', [
    { label: 'Biaya & Prosedur', before: 'biaya-perkara' },
    { label: 'Data & Administrasi', before: 'data-eksekusi' },
  ]);


  const activeLink = menu.querySelector('a[aria-current="page"], li.current > a, li.active > a');
  if (activeLink && !activeLink.hasAttribute('aria-current')) activeLink.setAttribute('aria-current', 'page');
  const scrollActiveMenuItem = () => {
    if (!activeLink) return;
    const scroller = menu.querySelector('.mobile-menu-scroll');
    if (!scroller) return;
    const linkRect = activeLink.getBoundingClientRect();
    const scrollRect = scroller.getBoundingClientRect();
    if (linkRect.top < scrollRect.top || linkRect.bottom > scrollRect.bottom) {
      activeLink.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  };


  parents.forEach((item, index) => {
    const child = Array.from(item.children).find((element) => element.tagName === 'UL');
    const link = Array.from(item.children).find((element) => element.matches('a, span'));
    if (!child || !link || item.querySelector(':scope > .submenu-toggle')) return;
    child.id ||= `mobile-submenu-${index + 1}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'submenu-toggle';
    button.setAttribute('aria-controls', child.id);
    const currentBranch = item.matches('.active, .current') || Boolean(item.querySelector('.active, .current, [aria-current="page"]'));
    button.setAttribute('aria-label', `${currentBranch ? 'Tutup' : 'Buka'} submenu ${link.textContent.trim()}`);
    button.setAttribute('aria-expanded', String(currentBranch));
    child.hidden = mobileQuery.matches && !currentBranch;
    item.classList.toggle('submenu-open', currentBranch);
    link.insertAdjacentElement('afterend', button);
    button.addEventListener('click', () => {
      const opening = button.getAttribute('aria-expanded') !== 'true';
      if (opening) {
        const level = item.parentElement;
        Array.from(level.children).forEach((sibling) => {
          if (sibling === item) return;
          const siblingButton = sibling.querySelector(':scope > .submenu-toggle');
          const siblingList = siblingButton && sibling.querySelector(':scope > ul');
          if (siblingButton && siblingList) {
            siblingButton.setAttribute('aria-expanded', 'false');
            siblingButton.setAttribute('aria-label', siblingButton.getAttribute('aria-label').replace(/^Tutup/, 'Buka'));
            siblingList.hidden = true;
            sibling.classList.remove('submenu-open');
          }
        });
      }
      button.setAttribute('aria-expanded', String(opening));
      button.setAttribute('aria-label', button.getAttribute('aria-label').replace(opening ? /^Buka/ : /^Tutup/, opening ? 'Tutup' : 'Buka'));
      child.hidden = !opening;
      item.classList.toggle('submenu-open', opening);
    });
  });

  menu.inert = mobileQuery.matches;
  let scrollLocked = false;
  const setMenuOpen = (open, options = {}) => {
    open = Boolean(open && mobileQuery.matches);
    const wasOpen = menu.classList.contains('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    menu.inert = mobileQuery.matches && !open;
    document.body.classList.toggle('menu-drawer-open', open);
    backdrop.hidden = !open;
    if (open) {
      trigger = options.trigger || document.activeElement || toggle;
      lockedScrollY = window.scrollY;
      scrollLocked = true;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${lockedScrollY}px`;
      document.body.style.width = '100%';
      menu.setAttribute('role', 'dialog');
      menu.setAttribute('aria-modal', 'true');
      menu.setAttribute('aria-labelledby', 'mobile-menu-title');
      close?.focus();
      window.requestAnimationFrame(scrollActiveMenuItem);
    } else {
      menu.removeAttribute('role');
      menu.removeAttribute('aria-modal');
      menu.removeAttribute('aria-labelledby');
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      if (scrollLocked && options.restoreScroll !== false) window.scrollTo(0, lockedScrollY);
      scrollLocked = false;
      if (wasOpen && options.restoreFocus !== false && trigger instanceof HTMLElement) trigger.focus();
    }
  };

  toggle.addEventListener('click', () => setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true', { trigger: toggle }));
  close?.addEventListener('click', () => setMenuOpen(false));
  backdrop?.addEventListener('click', () => setMenuOpen(false));
  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (link && !link.hasAttribute('target')) setMenuOpen(false, { restoreFocus: false });
  });
  document.addEventListener('keydown', (event) => {
    if (!menu.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(menu.querySelectorAll(focusableSelector)).filter((element) => !element.closest('[hidden]'));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  const syncMenuBreakpoint = () => {
    if (!mobileQuery.matches) {
      setMenuOpen(false, { restoreScroll: scrollLocked, restoreFocus: false });
      menu.inert = false;
      parents.forEach((item) => {
        const child = item.querySelector(':scope > ul');
        if (child) child.hidden = false;
      });
      return;
    }
    menu.inert = !menu.classList.contains('is-open');
    parents.forEach((item) => {
      const child = item.querySelector(':scope > ul');
      const button = item.querySelector(':scope > .submenu-toggle');
      if (child && button) child.hidden = button.getAttribute('aria-expanded') !== 'true';
    });
  };
  mobileQuery.addEventListener('change', syncMenuBreakpoint);
  window.addEventListener('resize', syncMenuBreakpoint, { passive: true });

  setupAccessibilityTools();
  setupAccessPanelSemantics();
  setupSearchOverlay();
  setupCarousels();
  setupInstagramCarousels();
  setupInstagramPostSliders();
  setupLiveClock();
  setupDynamicServiceHours();
  setupBackToTop();
  setupHeroNewsTabs();
  setupHeroServiceStatus();
  setupMaklumatLightbox();
  setupApparatusDossier();
  setupStickyNav();
  setupInstansiTabs();
  setupDipaPeriods();
  setupSurveyPeriods();
  setupPanjarStage();
  setupPanjarBoard();
  setupScrollReveal();
  setupCountUp();
  setupHeroBackdropPause();
  setupLazyIframes();
  setupEditorialArticleShare();
  setupEditorialArticleToc();
  setupHomePrefetch();
});

/**
 * Widget aksesibilitas bawaan Joomla (media/vendor/accessibility) merender
 * tombol Close dan Reset sebagai <i> di dalam <h3>, sehingga nama aksesibel
 * heading terbaca "XAccessibility Options♲" dan kedua tombol itu tidak bisa
 * dijangkau keyboard. Berkas vendor tidak boleh diedit - akan tertimpa saat
 * Joomla diperbarui - jadi semantiknya diperbaiki dari sini.
 */
function setupAccessPanelSemantics() {
  const repair = (heading) => {
    if (heading.dataset.semanticsFixed) return;
    heading.dataset.semanticsFixed = '1';

    const buttons = Array.from(heading.querySelectorAll('i[title]'));
    const label = Array.from(heading.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent.trim())
      .join(' ')
      .trim();
    if (label) heading.setAttribute('aria-label', label);

    buttons.forEach((button) => {
      button.setAttribute('role', 'button');
      button.setAttribute('aria-label', button.getAttribute('title'));
      button.setAttribute('tabindex', '0');
      button.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        button.click();
      });
    });
  };

  const scan = () => {
    document.querySelectorAll('._access-menu h3, .access-panel h3').forEach(repair);
  };

  scan();
  if (!('MutationObserver' in window)) return;
  // Panel dibangun vendor setelah load dan bisa dibangun ulang; amati sekali.
  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });
}

function setupAmpuhDirectory() {
  const root = document.querySelector('[data-ampuh-directory]');
  if (!root) return;

  const toggles = Array.from(root.querySelectorAll('[data-ampuh-toggle]'));
  const items = Array.from(root.querySelectorAll('[data-search-text]'));
  const resultNodes = Array.from(root.querySelectorAll('[data-ampuh-file-result]'));
  const searchableItems = Array.from(new Set([...items, ...resultNodes]));
  const checklistNodes = Array.from(root.querySelectorAll('[data-ampuh-checklist]'));
  const subchecklistNodes = Array.from(root.querySelectorAll('[data-ampuh-subchecklist]'));
  const search = root.querySelector('[data-ampuh-search]');
  const filter = root.querySelector('[data-ampuh-gobi-filter]');
  const gobiSelect = root.querySelector('[data-ampuh-gobi-select]');
  const filterPrev = root.querySelector('[data-ampuh-filter-prev]');
  const filterNext = root.querySelector('[data-ampuh-filter-next]');
  const closeAll = root.querySelector('[data-ampuh-close-all]');
  const clearSearch = root.querySelector('[data-ampuh-clear-search]');
  const results = root.querySelector('[data-ampuh-results]');
  const tree = root.querySelector('.ampuh-directory__tree');
  let selectedGobi = '';
  const originalFilenames = new WeakMap();
  const highlightedFiles = new Set();

  const setExpanded = (toggle, expanded, animate = true) => {
    const panel = document.getElementById(toggle.getAttribute('aria-controls'));
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.closest('[data-search-text]')?.classList.toggle('is-expanded', expanded);
    if (!panel) return;
    if (!expanded) {
      panel.hidden = true;
      panel.classList.remove('is-revealing');
      return;
    }
    panel.hidden = false;
    if (!animate) return;
    panel.classList.add('is-revealing');
    const reveal = () => panel.classList.remove('is-revealing');
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(() => window.requestAnimationFrame(reveal));
    else reveal();
  };
  const closeEveryPanel = () => toggles.forEach((toggle) => setExpanded(toggle, false));
  const normalize = (value) => value.toLocaleLowerCase('id-ID').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const restoreFilename = (item) => {
    const name = item.querySelector('.ampuh-directory__file-name');
    if (!name) return;
    const original = originalFilenames.get(name);
    if (typeof original !== 'string') return;
    name.textContent = original;
    originalFilenames.delete(name);
  };
  const restoreHighlights = () => {
    highlightedFiles.forEach(restoreFilename);
    highlightedFiles.clear();
  };
  const highlightFilename = (item, rawQuery) => {
    const name = item.querySelector('.ampuh-directory__file-name');
    if (!name || !rawQuery || typeof name.replaceChildren !== 'function') return;
    const original = originalFilenames.get(name) || name.textContent;
    const query = rawQuery.toLocaleLowerCase('id-ID').trim();
    const index = original.toLocaleLowerCase('id-ID').indexOf(query);
    if (index < 0) return;
    originalFilenames.set(name, original);
    const mark = document.createElement('mark');
    mark.className = 'ampuh-directory__match';
    mark.textContent = original.slice(index, index + query.length);
    name.replaceChildren(document.createTextNode(original.slice(0, index)), mark, document.createTextNode(original.slice(index + query.length)));
    highlightedFiles.add(item);
  };
  const syncResults = (count, gobiCount, query, matchingChecklists = [], exactChecklist = null, matchingSubchecklists = []) => {
    if (results) {
      if (!query) results.textContent = '';
      else if (matchingChecklists.length && matchingSubchecklists.length) results.textContent = `${matchingChecklists.length} checklist + ${matchingSubchecklists.length} sub-checklist · ${gobiCount} GOBI`;
      else if (matchingSubchecklists.length) results.textContent = `${matchingSubchecklists.length} sub-checklist · ${gobiCount} GOBI`;
      else if (exactChecklist) results.textContent = `Checklist ${exactChecklist.getAttribute('data-ampuh-checklist')} · GOBI ${exactChecklist.closest('[data-ampuh-gobi]')?.getAttribute('data-ampuh-gobi')}`;
      else if (matchingChecklists.length) results.textContent = `${matchingChecklists.length} checklist · ${gobiCount} GOBI`;
      else results.textContent = count ? `${count} dokumen · ${gobiCount} GOBI` : 'Tidak ada hasil yang cocok.';
    }
    const empty = Boolean(query) && count === 0 && matchingChecklists.length === 0 && matchingSubchecklists.length === 0;
    if (results) results.classList.toggle('ampuh-directory__empty', empty);
    if (clearSearch) clearSearch.hidden = !query;
  };
  const showAncestors = (item) => {
    let parent = item.parentElement;
    while (parent && parent !== root) {
      parent.hidden = false;
      if (parent.matches('[data-ampuh-panel]')) {
        const toggle = toggles.find((candidate) => candidate.getAttribute('aria-controls') === parent.id);
        if (toggle) setExpanded(toggle, true, false);
      }
      parent = parent.parentElement;
    }
  };
  const apply = () => {
    const query = normalize(search?.value || '');
    restoreHighlights();
    closeEveryPanel();
    searchableItems.forEach((item) => { item.hidden = true; });
    const matchingFiles = resultNodes.filter((item) => {
      const gobi = item.closest('[data-ampuh-gobi]');
      const inSelectedGobi = !selectedGobi || gobi?.getAttribute('data-ampuh-gobi') === selectedGobi;
      const filename = item.querySelector('.ampuh-directory__file-name')?.textContent || item.textContent;
      return inSelectedGobi && (!query || normalize(filename).includes(query));
    });
    const hierarchyTokens = query.split(/\s+/).filter(Boolean);
    const numericHierarchyQuery = hierarchyTokens.length > 0 && hierarchyTokens.every((token) => /^\d+(?:\.\d+)*$/.test(token));
    const checklistQuery = query.replace(/^checklist\s+/, '').trim();
    const matchingChecklists = checklistNodes.filter((item) => {
      const gobi = item.closest('[data-ampuh-gobi]');
      const inSelectedGobi = !selectedGobi || gobi?.getAttribute('data-ampuh-gobi') === selectedGobi;
      if (!query || !inSelectedGobi) return false;
      if (numericHierarchyQuery) return hierarchyTokens.includes(item.getAttribute('data-ampuh-checklist'));
      return normalize(item.getAttribute('data-search-text') || item.textContent).includes(query);
    });
    const exactChecklist = matchingChecklists.length === 1 && !numericHierarchyQuery && matchingChecklists[0].getAttribute('data-ampuh-checklist') === checklistQuery ? matchingChecklists[0] : (matchingChecklists.length === 1 && numericHierarchyQuery && hierarchyTokens.length === 1 ? matchingChecklists[0] : null);
    const matchingSubchecklists = subchecklistNodes.filter((item) => {
      const gobi = item.closest('[data-ampuh-gobi]');
      const inSelectedGobi = !selectedGobi || gobi?.getAttribute('data-ampuh-gobi') === selectedGobi;
      if (!query || !inSelectedGobi) return false;
      if (numericHierarchyQuery) return hierarchyTokens.includes(item.getAttribute('data-ampuh-subchecklist'));
      return normalize(item.getAttribute('data-search-text') || item.textContent).includes(query);
    });
    if (!query) {
      searchableItems.forEach((item) => {
        const gobi = item.closest('[data-ampuh-gobi]');
        item.hidden = Boolean(selectedGobi && gobi?.getAttribute('data-ampuh-gobi') !== selectedGobi);
      });
    } else if (matchingSubchecklists.length || matchingChecklists.length) {
      [...matchingChecklists, ...matchingSubchecklists].forEach((item) => {
        item.hidden = false;
        showAncestors(item);
        const toggle = item.querySelector('[data-ampuh-toggle]');
        if (toggle) setExpanded(toggle, true, false);
        item.querySelectorAll('[data-search-text], [data-ampuh-file-result]').forEach((descendant) => { descendant.hidden = false; });
      });
    } else {
      matchingFiles.forEach((item) => {
        item.hidden = false;
        showAncestors(item);
        highlightFilename(item, query);
      });
    }
    const resultItems = matchingChecklists.length || matchingSubchecklists.length ? [...matchingChecklists, ...matchingSubchecklists] : matchingFiles;
    const gobis = new Set(resultItems.map((item) => item.closest('[data-ampuh-gobi]')?.getAttribute('data-ampuh-gobi')).filter(Boolean));
    syncResults(matchingFiles.length, gobis.size, query, matchingChecklists, exactChecklist, matchingSubchecklists);
    if (tree) tree.classList.toggle('ampuh-directory__empty', Boolean(query) && matchingFiles.length === 0 && matchingChecklists.length === 0 && matchingSubchecklists.length === 0);
  };
  const setSelectedGobi = (value) => {
    selectedGobi = value;
    filter?.querySelectorAll('[data-ampuh-filter-value]').forEach((button) => button.setAttribute('aria-pressed', String(value !== '' && button.getAttribute('data-ampuh-filter-value') === value)));
    if (gobiSelect) gobiSelect.value = value;
    apply();
  };

  toggles.forEach((toggle) => toggle.addEventListener('click', () => setExpanded(toggle, toggle.getAttribute('aria-expanded') !== 'true')));
  closeAll?.addEventListener('click', closeEveryPanel);
  search?.addEventListener('input', apply);
  clearSearch?.addEventListener('click', () => {
    search.value = '';
    apply();
    search.focus();
  });
  filter?.querySelectorAll('[data-ampuh-filter-value]').forEach((button) => button.addEventListener('click', () => {
    const value = button.getAttribute('data-ampuh-filter-value');
    setSelectedGobi(selectedGobi === value ? '' : value);
  }));
  const scrollFilter = (direction) => {
    if (!filter || typeof filter.scrollBy !== 'function') return;
    const distance = Math.max(240, Math.round(filter.clientWidth * .72));
    filter.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };
  filterPrev?.addEventListener('click', () => scrollFilter(-1));
  filterNext?.addEventListener('click', () => scrollFilter(1));
  gobiSelect?.addEventListener('change', () => setSelectedGobi(gobiSelect.value));
}

function setupLazyIframes() {
  const frames = document.querySelectorAll('.instagram-profile-card iframe[data-src], .instagram-profile-embed iframe[data-src], .home-map-card iframe[data-src], .kontak-map-card iframe[data-embed-src]');
  if (!frames.length) return;
  const load = (frame) => {
    const source = frame.dataset.src || frame.dataset.embedSrc;
    if (!frame.src && source) {
      frame.src = source;
    }
  };
  if (!('IntersectionObserver' in window)) {
    frames.forEach(load);
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        load(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '400px 0px' });
  frames.forEach((frame) => observer.observe(frame));
}

function setupHomePrefetch() {
  if (document.body.classList.contains('is-home')) return;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return;
  const homeLinks = Array.from(document.querySelectorAll('a[href="/"], a[href$="/index.php"]'));
  if (!homeLinks.length) return;
  let prefetched = false;
  const prefetch = () => {
    if (prefetched) return;
    prefetched = true;
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = '/';
    document.head.appendChild(link);
  };
  homeLinks.forEach((link) => {
    link.addEventListener('pointerenter', prefetch, { once: true, passive: true });
    link.addEventListener('touchstart', prefetch, { once: true, passive: true });
  });
  const schedule = window.requestIdleCallback || ((callback) => window.setTimeout(callback, 1200));
  schedule(prefetch, { timeout: 2500 });
}

function setupHeroBackdropPause() {
  const hero = document.querySelector('.hero.home-slider');
  if (!hero || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      hero.classList.toggle('is-offstage', !entry.isIntersecting);
    });
  }, { threshold: 0 });
  observer.observe(hero);
}

function setupStickyNav() {
  const nav = document.querySelector('.main-menu');
  if (!nav) return;
  const hero = document.querySelector('.hero.home-slider');
  const syncHeight = () => document.documentElement.style.setProperty('--nav-height', nav.offsetHeight + 'px');
  let threshold = 0;
  let scrollFrame = 0;
  let scrollIdleTimer = 0;
  const syncThreshold = () => {
    if (!document.body.classList.contains('nav-stuck')) {
      threshold = nav.getBoundingClientRect().top + window.scrollY;
    }
  };
  const updateScrollState = () => {
    scrollFrame = 0;
    const stuck = window.scrollY > threshold + 8;
    if (stuck !== document.body.classList.contains('nav-stuck')) {
      syncHeight();
      document.body.classList.toggle('nav-stuck', stuck);
    }
    if (hero) {
      hero.classList.add('is-scroll-active');
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => hero.classList.remove('is-scroll-active'), 120);
    }
  };
  const onScroll = () => {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollState);
  };
  syncHeight();
  syncThreshold();
  window.addEventListener('resize', () => { document.body.classList.remove('nav-stuck'); syncThreshold(); syncHeight(); onScroll(); }, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('load', onScroll);
  updateScrollState();
}

function setupFacilityGallery() {
  const gallery = document.querySelector('.facility-grid');
  if (!gallery) return;

  const cards = [...gallery.querySelectorAll('.facility-card')];
  if (cards.length < 2) return;
  const tablist = document.createElement('div');
  tablist.className = 'facility-tabs';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Pilih foto fasilitas');

  const viewer = document.createElement('dialog');
  viewer.className = 'facility-viewer';
  viewer.setAttribute('aria-labelledby', 'facility-viewer-title');
  viewer.innerHTML = '<div class="facility-viewer__head"><h2 id="facility-viewer-title"></h2><form method="dialog"><button type="submit" autofocus>Tutup foto</button></form></div><img alt="">';
  const viewerTitle = viewer.querySelector('h2');
  const viewerImage = viewer.querySelector('img');
  viewer.addEventListener('click', (event) => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
  gallery.append(viewer);

  const guides = cards.map((card, index) => {
    const [photo, title, description] = card.children;
    const panel = document.createElement('div');
    panel.id = `facility-panel-${index}`;
    panel.className = 'facility-panel';
    panel.setAttribute('role', 'tabpanel');

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = `facility-tab-${index}`;
    const image = photo.querySelector('img');
    const thumbnail = document.createElement('img');
    thumbnail.className = 'facility-tabs__thumb';
    thumbnail.alt = '';
    thumbnail.loading = 'lazy';
    thumbnail.decoding = 'async';
    thumbnail.src = image.srcset.split(/\s+/, 1)[0] || image.src;
    const preview = document.createElement('span');
    preview.className = 'facility-tabs__preview';
    const check = document.createElement('span');
    check.className = 'facility-tabs__check';
    check.setAttribute('aria-hidden', 'true');
    check.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>';
    preview.append(thumbnail, check);
    const label = document.createElement('span');
    label.textContent = title.textContent;
    tab.append(preview, label);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    tablist.append(tab);
    panel.setAttribute('aria-labelledby', tab.id);

    const zoom = document.createElement('button');
    zoom.type = 'button';
    zoom.className = 'facility-panel__zoom';
    zoom.setAttribute('aria-haspopup', 'dialog');
    zoom.setAttribute('aria-label', `Perbesar foto ${title.textContent}`);
    const zoomLabel = document.createElement('span');
    zoomLabel.className = 'facility-panel__zoom-label';
    zoomLabel.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg> Perbesar';
    zoom.append(photo, zoomLabel);
    zoom.addEventListener('click', () => {
      viewerTitle.textContent = title.textContent;
      viewerImage.alt = image.alt;
      viewerImage.src = image.src;
      viewer.showModal();
    });

    const caption = document.createElement('div');
    caption.className = 'facility-panel__caption';
    const copy = document.createElement('div');
    copy.append(title, description);
    card.className = 'facility-panel__link';
    card.innerHTML = 'Lihat layanan <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
    card.setAttribute('aria-label', `Lihat layanan: ${title.textContent}`);
    caption.append(copy);
    card.replaceWith(panel);
    caption.append(card);
    panel.append(zoom, caption);
    return { tab, panel };
  });

  const activate = (selected) => {
    guides.forEach(({ tab, panel }, index) => {
      const active = index === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panel.hidden = !active;
    });
  };

  guides.forEach(({ tab }, index) => {
    tab.addEventListener('click', () => activate(index));
    tab.addEventListener('keydown', (event) => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % guides.length;
      else if (event.key === 'ArrowLeft') next = (index + guides.length - 1) % guides.length;
      else if (event.key === 'ArrowDown') next = (index + 2) % guides.length;
      else if (event.key === 'ArrowUp') next = (index + guides.length - 2) % guides.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = guides.length - 1;
      else return;
      event.preventDefault();
      activate(next);
      guides[next].tab.focus();
    });
  });

  activate(0);
  gallery.prepend(tablist);
  gallery.classList.add('facility-grid--interactive');
}

function setupInstansiTabs() {
  document.querySelectorAll('.instansi-tab-board').forEach((board) => {
    const tabs = Array.from(board.querySelectorAll('[data-instansi-tab]'));
    const panels = Array.from(board.querySelectorAll('.instansi-panel'));
    if (!tabs.length) return;
    const activate = (tab, moveFocus = false) => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      panels.forEach((p) => {
        const active = p.id === 'instansi-panel-' + tab.dataset.instansiTab;
        p.classList.toggle('is-active', active);
        p.hidden = !active;
      });
      if (moveFocus) tab.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowLeft') next = tabs[(index + tabs.length - 1) % tabs.length];
        if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
        if (event.key === 'Home') next = tabs[0];
        if (event.key === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        event.preventDefault();
        event.stopPropagation();
        activate(next, true);
      });
    });
    activate(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0]);
  });
}

/**
 * Pemilih periode kartu DIPA. Pola dan perilaku keyboardnya sengaja identik
 * dengan setupInstansiTabs supaya hanya ada satu cara tab bekerja di situs ini.
 *
 * Panel teraktif sudah `is-active` dari server, jadi fungsi ini hanya menangani
 * perpindahan - tanpa JS angkanya tetap tampil, hanya tidak bisa berganti bulan.
 */
function setupDipaPeriods() {
  document.querySelectorAll('[data-dipa-board]').forEach((board) => {
    const tabs = Array.from(board.querySelectorAll('[data-dipa-tab]'));
    const panels = Array.from(board.querySelectorAll('.dipa-panel'));
    if (tabs.length < 2) return;
    const activate = (tab, moveFocus = false) => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      panels.forEach((p) => {
        const active = p.id === 'dipa-panel-' + tab.dataset.dipaTab;
        p.classList.toggle('is-active', active);
        p.hidden = !active;
      });
      if (moveFocus) tab.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowLeft') next = tabs[(index + tabs.length - 1) % tabs.length];
        if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
        if (event.key === 'Home') next = tabs[0];
        if (event.key === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        event.preventDefault();
        event.stopPropagation();
        activate(next, true);
      });
    });
    activate(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0]);
  });
}

/*
 * Pemilih triwulan kartu Kinerja & Akuntabilitas (SKM/IPAK). Polanya sama dengan
 * setupDipaPeriods: panel teraktif sudah `is-active` dari server, jadi tanpa JS
 * angkanya tetap tampil, hanya tidak bisa berganti triwulan.
 */
function setupSurveyPeriods() {
  document.querySelectorAll('[data-survey-board]').forEach((board) => {
    const tabs = Array.from(board.querySelectorAll('[data-survey-tab]'));
    const panels = Array.from(board.querySelectorAll('.survey-panel'));
    if (tabs.length < 2) return;
    const activate = (tab, moveFocus = false) => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      panels.forEach((p) => {
        const active = p.id === 'survey-panel-' + tab.dataset.surveyTab;
        p.classList.toggle('is-active', active);
        p.hidden = !active;
      });
      if (moveFocus) tab.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowLeft') next = tabs[(index + tabs.length - 1) % tabs.length];
        if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
        if (event.key === 'Home') next = tabs[0];
        if (event.key === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        event.preventDefault();
        event.stopPropagation();
        activate(next, true);
      });
    });
    activate(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0]);
  });
}

function setupScrollReveal() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    return;
  }
  // PERF-MOTION 2026-07-11: section-level containers only — one observed
  // element per card/band, never per inner item; pairs reveal as one unit.
  const targets = document.querySelectorAll('.home-juknis-main > *, .home-juknis-sidebar > *');
  if (!targets.length) return;
  const reveal = (el) => {
    el.classList.add('is-revealed');
    observer.unobserve(el);
  };
  // Fast flicks past content-visibility layout shifts can carry a section
  // through the viewport without a rendered frame; whenever anything observed
  // intersects, everything already above the viewport has been scrolled past
  // and must reveal too — nothing may stay stuck at opacity:0.
  const sweepAbove = () => {
    targets.forEach((el) => {
      if (!el.classList.contains('is-revealed') && el.getBoundingClientRect().bottom < 0) reveal(el);
    });
  };
  const observer = new IntersectionObserver((entries) => {
    let hit = false;
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      hit = true;
      if (entry.target.classList.contains('reveal-init')) reveal(entry.target);
      else observer.unobserve(entry.target);
    });
    if (hit) sweepAbove();
  }, { rootMargin: '0px 0px 200px 0px', threshold: 0 });
  targets.forEach((el) => {
    el.classList.add('reveal-init');
    observer.observe(el);
  });
  // Footer sentinel: catches a single mega-jump to page bottom where no
  // reveal target itself gets an intersection frame.
  const sentinel = document.querySelector('.site-footer');
  if (sentinel) observer.observe(sentinel);
}

function setupCountUp() {
  const nums = document.querySelectorAll('.stats-num[data-countup]');
  if (!nums.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    return;
  }
  const animate = (el) => {
    const target = parseInt(el.dataset.countup, 10) || 0;
    const duration = 900;
    const startTime = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString('id-ID');
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animate(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  nums.forEach((el) => observer.observe(el));
}

function setupDynamicServiceHours() {
  const elements = document.querySelectorAll('#dynamic-service-hours, .js-service-hours');
  if (!elements.length) return;

  const day = pnNatunaJakartaNow().getDay();
  const hours = day === 5
    ? '08.00–16.30 WIB'
    : day === 0 || day === 6
      ? 'Tutup (Libur Akhir Pekan)'
      : '08.00–16.00 WIB';
  elements.forEach((element) => {
    element.textContent = hours;
  });
}

function setupLiveClock() {
  const clockDate = document.getElementById('live-clock-date');
  const clockTime = document.getElementById('live-clock-time');

  if (clockDate && clockTime) {
    const formatterDate = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const formatterTime = new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    function updateClock() {
      const now = new Date();
      clockDate.textContent = formatterDate.format(now);
      clockTime.textContent = formatterTime.format(now).replace(/\./g, ':') + ' WIB';
    }

    updateClock();
    // Jam berdetak tiap detik selamanya, termasuk saat tab disembunyikan: satu
    // invalidasi layout per detik yang tidak pernah dilihat siapa pun, dan di
    // ponsel itu baterai. Detaknya kini berhenti saat tab tak terlihat dan
    // langsung menyusul begitu kembali, supaya jam tidak pernah tampil basi.
    let ticker = null;
    const mulai = () => { if (ticker === null) ticker = window.setInterval(updateClock, 1000); };
    const henti = () => { if (ticker !== null) { window.clearInterval(ticker); ticker = null; } };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        henti();
      } else {
        updateClock();
        mulai();
      }
    });
    if (!document.hidden) mulai();
  }
}

const accessStorageKeys = [
  'pnNatunaFontScale',
  'pnNatunaTextSpacing',
  'pnNatunaDark',
  'pnNatunaInvertColours',
  'pnNatunaGreyHues',
  'pnNatunaUnderlineLinks',
  'pnNatunaBigCursor',
  'pnNatunaReadingGuide',
  'pnNatunaVoiceReader',
  'pnNatunaVoiceName',
  'pnNatunaContrast',
  '_accessState'
];

function storageGet(key, fallback = '') {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    // Storage can be blocked by privacy settings; UI state still works for the page session.
  }
}

function storageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    // Storage can be blocked by privacy settings; reset should still update DOM state.
  }
}
function syncBrowserTheme(dark) {
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  const theme = document.getElementById('theme-color-meta');
  if (theme) theme.content = dark ? '#151015' : '#8f1f0b';
}


function clearAccessibilityStorage() {
  accessStorageKeys.forEach(storageRemove);
}

function setupAccessibilityTools() {
  const root = document.documentElement;
  const body = document.body;
  const savedScale = Number(storageGet('pnNatunaFontScale', '0'));
  const savedSpacing = Number(storageGet('pnNatunaTextSpacing', '0'));
  const savedDark = storageGet('pnNatunaDark') === '1';
  const savedInvert = storageGet('pnNatunaInvertColours') === '1';
  const savedGrey = storageGet('pnNatunaGreyHues') === '1';
  const savedUnderline = storageGet('pnNatunaUnderlineLinks') === '1';
  const savedCursor = storageGet('pnNatunaBigCursor') === '1';
  const savedReadingGuide = storageGet('pnNatunaReadingGuide') === '1';
  if (storageGet('_accessState')) {
    storageRemove('_accessState');
    body.style.removeProperty('font-size');
    body.style.removeProperty('word-spacing');
    body.style.removeProperty('letter-spacing');
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const setPressed = (selector, active) => {
    document.querySelectorAll(selector).forEach((button) => button.setAttribute('aria-pressed', String(active)));
  };
  const syncDarkStatus = (active) => {
    document.querySelectorAll('.dark-toggle').forEach((button) => {
      const offStatus = button.querySelector('.dark-status-off');
      const onStatus = button.querySelector('.dark-status-on');
      if (offStatus) offStatus.hidden = active;
      if (onStatus) onStatus.hidden = !active;
    });
  };


  const applyScale = (scale) => {
    const next = clamp(scale, -2, 3);
    root.style.setProperty('--font-scale-adjust', `${next * 0.0625}rem`);
    storageSet('pnNatunaFontScale', String(next));
  };

  const applySpacing = (spacing) => {
    const next = clamp(spacing, 0, 3);
    body.classList.toggle('access-text-spacing', next > 0);
    root.style.setProperty('--access-letter-spacing', next > 0 ? `${next * 0.04}em` : 'normal');
    root.style.setProperty('--access-word-spacing', next > 0 ? `${next * 0.16}em` : 'normal');
    storageSet('pnNatunaTextSpacing', String(next));
  };

  const setReadingGuide = (active) => {
    let guide = document.querySelector('.access-reading-guide');
    if (active && !guide) {
      guide = document.createElement('div');
      guide.className = 'access-reading-guide';
      guide.setAttribute('aria-hidden', 'true');
      document.body.appendChild(guide);
    }
    if (!active) guide?.remove();
    setPressed('[data-access-action="readingGuide"]', active);
    storageSet('pnNatunaReadingGuide', active ? '1' : '0');
  };

  const resetAccessibility = () => {
    clearAccessibilityStorage();
    applyScale(0);
    applySpacing(0);
    syncBrowserTheme(false);
    body.classList.remove('is-dark', 'access-underline-links', 'access-links-highlight');
    root.classList.remove('access-invert', 'access-grey', 'access-big-cursor');
    setReadingGuide(false);
    setPressed('.access-panel-dark, .dark-toggle', false);
    syncDarkStatus(false);
    setPressed('[data-access-action="invertColors"]', false);
    setPressed('[data-access-action="grayHues"]', false);
    setPressed('[data-access-action="underlineLinks"]', false);
    setPressed('[data-access-action="bigCursor"]', false);
    const voiceButton = document.querySelector('.access-panel-voice');
    voiceButton?.setAttribute('aria-pressed', 'false');
    voiceButton?.classList.remove('is-active');
    window.speechSynthesis?.cancel();
    clearAccessibilityStorage();
    document.dispatchEvent(new Event('pnNatunaVoiceReset'));
  };

  applyScale(savedScale);
  applySpacing(savedSpacing);
  body.classList.remove('is-contrast');
  storageRemove('pnNatunaContrast');
  body.classList.toggle('is-dark', savedDark);
  root.classList.toggle('access-invert', savedInvert);
  root.classList.toggle('access-grey', savedGrey);
  syncBrowserTheme(savedDark);
  body.classList.toggle('access-underline-links', savedUnderline);
  body.classList.toggle('access-links-highlight', savedUnderline);
  root.classList.toggle('access-big-cursor', savedCursor);
  setPressed('.access-panel-dark, .dark-toggle', savedDark);
  syncDarkStatus(savedDark);
  setPressed('[data-access-action="invertColors"]', savedInvert);
  setPressed('[data-access-action="grayHues"]', savedGrey);
  setPressed('[data-access-action="underlineLinks"]', savedUnderline);
  setPressed('[data-access-action="bigCursor"]', savedCursor);
  setReadingGuide(savedReadingGuide);

  const panelToggle = document.querySelector('.access-panel-toggle');
  const panelBody = document.querySelector('.access-panel-body');
  const panelClose = document.querySelector('.access-panel-close');
  const darkButtons = document.querySelectorAll('.dark-toggle, .access-panel-dark');

  const setPanelOpen = (open) => {
    if (!panelBody || !panelToggle) return;
    panelBody.hidden = !open;
    panelToggle.classList.toggle('is-active', open);
    panelToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('access-panel-open', open);
  };

  panelToggle?.addEventListener('click', () => setPanelOpen(panelBody?.hidden !== false));
  panelClose?.addEventListener('click', () => setPanelOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setPanelOpen(false);
  });

  document.querySelectorAll('.access-panel-action').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.getAttribute('data-access-action');
      if (action === 'increaseText') applyScale(Number(storageGet('pnNatunaFontScale', '0')) + 1);
      if (action === 'decreaseText') applyScale(Number(storageGet('pnNatunaFontScale', '0')) - 1);
      if (action === 'increaseTextSpacing') applySpacing(Number(storageGet('pnNatunaTextSpacing', '0')) + 1);
      if (action === 'decreaseTextSpacing') applySpacing(Number(storageGet('pnNatunaTextSpacing', '0')) - 1);
      if (action === 'invertColors') {
        const active = !root.classList.contains('access-invert');
        root.classList.toggle('access-invert', active);
        setPressed('[data-access-action="invertColors"]', active);
        storageSet('pnNatunaInvertColours', active ? '1' : '0');
      }
      if (action === 'grayHues') {
        const active = !root.classList.contains('access-grey');
        root.classList.toggle('access-grey', active);
        setPressed('[data-access-action="grayHues"]', active);
        storageSet('pnNatunaGreyHues', active ? '1' : '0');
      }
      if (action === 'underlineLinks') {
        const active = !body.classList.contains('access-underline-links');
        body.classList.toggle('access-underline-links', active);
        body.classList.toggle('access-links-highlight', active);
        setPressed('[data-access-action="underlineLinks"]', active);
        storageSet('pnNatunaUnderlineLinks', active ? '1' : '0');
      }
      if (action === 'bigCursor') {
        const active = !root.classList.contains('access-big-cursor');
        root.classList.toggle('access-big-cursor', active);
        setPressed('[data-access-action="bigCursor"]', active);
        storageSet('pnNatunaBigCursor', active ? '1' : '0');
      }
      if (action === 'readingGuide') setReadingGuide(!document.querySelector('.access-reading-guide'));
      if (action === 'reset') resetAccessibility();
    });
  });

  document.addEventListener('mousemove', (event) => {
    const guide = document.querySelector('.access-reading-guide');
    if (!guide) return;
    guide.style.transform = `translateY(${Math.max(0, event.clientY - 6)}px)`;
  });

  darkButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const active = !body.classList.contains('is-dark');
      body.classList.toggle('is-dark', active);
      setPressed('.access-panel-dark, .dark-toggle', active);
      syncDarkStatus(active);
      syncBrowserTheme(active);
      storageSet('pnNatunaDark', active ? '1' : '0');
    });
  });

  setupVoiceReader();
}

function setupVoiceReader() {
  const button = document.querySelector('.access-panel-voice');
  const selectWrap = document.querySelector('.access-panel-voice-select-wrap');
  const select = document.querySelector('.access-panel-voice-select');
  const note = document.querySelector('.access-panel-voice-note');
  const synth = window.speechSynthesis;

  if (!button) return;

  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    button.disabled = true;
    button.textContent = 'Suara tidak didukung browser ini';
    button.setAttribute('aria-pressed', 'false');
    return;
  }

  let voices = [];
  let selectedVoice = null;
  let enabled = storageGet('pnNatunaVoiceReader') !== '0';
  let lastText = '';
  let hoverTimer = null;
  const welcomeText = 'Selamat datang di Pengadilan Negeri Natuna Kelas II.';
  let welcomePending = enabled;
  let welcomeSpoken = false;
  let welcomeInFlight = false;
  let interactionFallbackBound = false;

  const normalize = (text) => (text || '').replace(/\s+/g, ' ').trim();

  const isVisible = (element) => {
    if (!element || element.closest('[data-access-panel]') || element.closest('script, style, meta, link, template')) return false;
    if (element.closest('[aria-hidden="true"]')) return false;
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
  };

  const getText = (element) => {
    if (!isVisible(element)) return '';
    const text = normalize(
      element.getAttribute('aria-label') ||
      element.getAttribute('title') ||
      element.getAttribute('alt') ||
      element.innerText ||
      element.textContent
    );
    if (!text) return '';
    return text.length > 180 ? `${text.slice(0, 177)}…` : text;
  };

  const voiceIdentity = (voice) => `${voice?.name || ''} ${voice?.voiceURI || ''}`.trim();
  const isIndonesianVoice = (voice) => {
    const lang = (voice?.lang || '').replace('_', '-');
    const identity = voiceIdentity(voice);
    const hasNamedMicrosoftVoice = /\b(?:gadis|andika)\b/i.test(identity) || /indonesian\s*\(indonesia\)/i.test(identity);
    if (/\bundefined\b/i.test(voice?.name || '') && !hasNamedMicrosoftVoice) return false;
    return hasNamedMicrosoftVoice || /^id(?:-|$)/i.test(lang) || /(?:bahasa\s+indonesia|indonesian|\bindonesia\b)/i.test(identity);
  };

  const chooseVoice = () => {
    if (!voices.length) return null;
    const indonesian = voices.filter(isIndonesianVoice);
    const savedVoiceKey = storageGet('pnNatunaVoiceName');
    return indonesian.find((voice) => savedVoiceKey && voiceKey(voice) === savedVoiceKey) ||
      indonesian.find((voice) => /\bgadis\b/i.test(voiceIdentity(voice)) && !voice.localService) ||
      indonesian.find((voice) => /\bandika\b/i.test(voiceIdentity(voice)) && !voice.localService) ||
      indonesian.find((voice) => /microsoft/i.test(voiceIdentity(voice)) && /indonesian\s*\(indonesia\)/i.test(voiceIdentity(voice)) && !voice.localService) ||
      indonesian.find((voice) => /^id-ID$/i.test((voice.lang || '').replace('_', '-')) && !voice.localService) ||
      indonesian.find((voice) => !voice.localService) ||
      indonesian.find((voice) => /\b(?:gadis|andika)\b/i.test(voiceIdentity(voice))) ||
      indonesian.find((voice) => voice.localService) ||
      indonesian[0] ||
      null;
  };

  const voiceKey = (voice) => voice?.voiceURI || `${voice?.name || ''}|${voice?.lang || ''}|${voice?.localService ? 'local' : 'remote'}`;
  const voiceLabel = (voice) => {
    const locale = (voice?.lang || 'id-ID').replace('_', '-');
    const candidates = [voice?.name, voice?.voiceURI].map((value) => (value || '').trim());
    const validName = candidates.find((value) => /\b(?:gadis|andika)\b/i.test(value)) ||
      candidates.find((value) => value && !/\bundefined\b/i.test(value)) ||
      'Suara Bahasa Indonesia';
    return `${validName} · ${voice?.localService ? 'Perangkat' : 'Online'} (${locale})`;
  };

  const renderVoiceOptions = () => {
    if (!select || !selectWrap) return;
    select.innerHTML = '';
    const seenVoices = new Set();
    voices.filter(isIndonesianVoice).forEach((voice) => {
      const label = voiceLabel(voice);
      const duplicateKey = voiceKey(voice).toLocaleLowerCase('id-ID');
      if (seenVoices.has(duplicateKey)) return;
      seenVoices.add(duplicateKey);
      const option = document.createElement('option');
      option.value = voiceKey(voice);
      option.textContent = label;
      option.selected = selectedVoice && voiceKey(voice) === voiceKey(selectedVoice);
      select.appendChild(option);
    });
    selectWrap.hidden = select.options.length === 0;
    const hasIndonesian = voices.some(isIndonesianVoice);
    if (note) {
      note.hidden = hasIndonesian;
      note.textContent = hasIndonesian
        ? ''
        : 'Suara Bahasa Indonesia belum tersedia di browser atau perangkat ini. Pasang suara Indonesia pada pengaturan bahasa perangkat, lalu buka ulang halaman.';
    }
  };

  const loadVoices = () => {
    voices = synth.getVoices ? synth.getVoices() : [];
    selectedVoice = chooseVoice();
    renderVoiceOptions();
    if (enabled) button.textContent = selectedVoice ? 'Suara Aktif' : 'Menunggu Suara Indonesia';
    if (welcomePending && selectedVoice) announceWelcome();
  };

  const speakText = (text, options = {}) => {
    const clean = normalize(text);
    if (!enabled || !clean || (!options.force && clean === lastText)) return false;
    loadVoices();
    if (!selectedVoice || !isIndonesianVoice(selectedVoice)) return false;
    lastText = clean;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.voice = selectedVoice;
    utterance.lang = 'id-ID';
    utterance.rate = 0.94;
    utterance.pitch = 1;
    utterance.volume = 1;
    if (typeof options.onStart === 'function') utterance.addEventListener('start', options.onStart, { once: true });
    if (typeof options.onError === 'function') utterance.addEventListener('error', options.onError, { once: true });
    synth.speak(utterance);
    return true;
  };

  function announceWelcome() {
    if (!enabled || welcomeSpoken || welcomeInFlight) return;
    welcomePending = true;
    welcomeInFlight = true;
    const started = speakText(welcomeText, {
      force: true,
      onStart: () => { welcomeInFlight = false; welcomePending = false; welcomeSpoken = true; },
      onError: () => { welcomeInFlight = false; welcomePending = true; lastText = ''; bindInteractionFallback(); }
    });
    if (!started) welcomeInFlight = false;
  }

  function bindInteractionFallback() {
    if (interactionFallbackBound || welcomeSpoken || !enabled) return;
    interactionFallbackBound = true;
    document.addEventListener('pointerdown', () => {
      interactionFallbackBound = false;
      if (!welcomeSpoken && enabled) announceWelcome();
    }, { once: true, capture: true });
  }

  const disableVoiceSession = () => {
    enabled = false;
    button.classList.remove('is-active');
    button.setAttribute('aria-pressed', 'false');
    button.textContent = 'Suara Mati';
    synth.cancel();
    lastText = '';
    welcomePending = false;
    welcomeSpoken = false;
    welcomeInFlight = false;
  };

  const setEnabled = (active, announce) => {
    if (!active) {
      disableVoiceSession();
      storageSet('pnNatunaVoiceReader', '0');
      return;
    }
    enabled = true;
    button.classList.add('is-active');
    button.setAttribute('aria-pressed', 'true');
    loadVoices();
    button.textContent = selectedVoice ? 'Suara Aktif' : 'Menunggu Suara Indonesia';
    storageSet('pnNatunaVoiceReader', '1');
    if (announce) { welcomePending = true; welcomeSpoken = false; welcomeInFlight = false; announceWelcome(); }
  };

  document.addEventListener('pnNatunaVoiceReset', disableVoiceSession);

  button.addEventListener('click', () => setEnabled(!enabled, true));

  select?.addEventListener('change', (event) => {
    selectedVoice = voices.find((voice) => voiceKey(voice) === event.currentTarget.value && isIndonesianVoice(voice)) || chooseVoice();
    if (selectedVoice) storageSet('pnNatunaVoiceName', voiceKey(selectedVoice));
    lastText = '';
    if (enabled) speakText('Pilihan suara bahasa Indonesia diperbarui.');
  });

  document.addEventListener('pointerover', (event) => {
    if (!enabled) return;
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(() => speakText(getText(event.target)), 250);
  });

  document.addEventListener('focusin', (event) => {
    if (!enabled) return;
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(() => speakText(getText(event.target)), 120);
  });

  if ('onvoiceschanged' in synth) {
    synth.addEventListener('voiceschanged', loadVoices);
  }

  loadVoices();
  setEnabled(enabled, false);

  if (enabled) {
    window.setTimeout(() => {
      loadVoices();
      if (!welcomeSpoken) announceWelcome();
      window.setTimeout(() => { if (!welcomeSpoken) bindInteractionFallback(); }, 900);
    }, voices.length ? 120 : 600);
  }
}

function setupSearchOverlay() {
  const overlay = document.querySelector('.search-overlay');
  const toggles = Array.from(document.querySelectorAll('.search-overlay-toggle'));
  const close = document.querySelector('.search-overlay-close');
  const input = document.querySelector('#site-search-query');
  const searchBackground = Array.from(document.body.children).filter((element) => element !== overlay && element.tagName !== 'SCRIPT');
  let searchReturnFocus = null;

  if (!overlay || !toggles.length) return;

  const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const trapFocus = (event, container) => {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(container.querySelectorAll(focusableSelector)).filter((element) => !element.hidden && element.getClientRects().length);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  const setOpen = (open, trigger = null) => {
    if (open) searchReturnFocus = trigger || document.activeElement;
    overlay.hidden = !open;
    document.body.classList.toggle('search-overlay-open', open);
    toggles.forEach((toggle) => toggle.setAttribute('aria-expanded', String(open)));
    searchBackground.forEach((element) => element.toggleAttribute('inert', open));
    if (open) window.setTimeout(() => input?.focus(), 40);
    else if (searchReturnFocus instanceof HTMLElement) { searchReturnFocus.focus(); searchReturnFocus = null; }
  };

  toggles.forEach((toggle) => toggle.addEventListener('click', () => {
    const insideMobileMenu = Boolean(toggle.closest('.mobile-menu-panel'));
    if (insideMobileMenu) document.querySelector('.menu-close')?.click();
    setOpen(overlay.hidden, insideMobileMenu ? document.querySelector('.menu-toggle') : toggle);
  }));
  close?.addEventListener('click', () => setOpen(false));
  overlay.addEventListener('click', (event) => { if (event.target === overlay) setOpen(false); });
  overlay.addEventListener('keydown', (event) => trapFocus(event, overlay));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !overlay.hidden) setOpen(false); });
}

function initCarousel(root, opts) {
  const slides = Array.from(root.querySelectorAll(opts.slide));
  const dots = Array.from(root.querySelectorAll(opts.dot));
  // `opts.caption` dicabut bersama carousel survei: satu-satunya pemakainya.
  if (slides.length < 2) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const interval = parseInt(root.dataset.interval || opts.interval || '5000', 10);
  root.style.setProperty('--ci', interval + 'ms');
  let activeIndex = 0;
  let timer = null;
  let userInteracted = false;
  // Dibedakan dari `timer`: hover dan focus juga menghentikan timer, tapi itu
  // jeda sementara. Hanya `userPaused` yang mencerminkan niat pengguna, dan
  // hanya itu yang boleh mengubah tampilan tombol jeda.
  let userPaused = false;
  const pauseButton = opts.pause ? root.querySelector(opts.pause) : null;
  const liveRegion = opts.live ? root.querySelector(opts.live) : null;
  const slideCounter = root.querySelector('[data-hero-count]');

  // Tombol jeda harus melaporkan apakah rotasi BENAR-BENAR berhenti, bukan
  // hanya apakah pengguna menekan tombolnya. Sebelumnya ia membaca `userPaused`,
  // sehingga sesudah klik panah/dot rotasi mati permanen lewat `userInteracted`
  // tetapi tombolnya tetap berkata "Jeda" dengan aria-pressed=false — menawarkan
  // menjeda sesuatu yang sudah berhenti.
  const syncControls = () => {
    const halted = reducedMotion || userPaused || userInteracted;
    if (pauseButton) {
      pauseButton.setAttribute('aria-pressed', String(halted));
      pauseButton.setAttribute('aria-label', halted
        ? 'Lanjutkan pergantian slide otomatis'
        : 'Jeda pergantian slide otomatis');
    }
    // Mengumumkan tiap 7 detik justru mengganggu; begitu rotasi berhenti,
    // pergantian adalah hasil tindakan pengguna dan layak diumumkan.
    if (liveRegion) liveRegion.setAttribute('aria-live', halted ? 'polite' : 'off');
  };

  const setActive = (index) => {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === activeIndex;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.toggleAttribute('inert', !active);
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === activeIndex);
      dot.setAttribute('aria-pressed', String(i === activeIndex));
    });
    if (slideCounter) slideCounter.textContent = (activeIndex + 1) + ' dari ' + slides.length;
  };

  const stop = () => {
    if (!timer) return;
    window.clearInterval(timer);
    timer = null;
  };
  const start = () => {
    if (reducedMotion || userPaused) return;
    stop();
    timer = window.setInterval(() => {
      if (root.closest('.is-scroll-active')) return;
      setActive(activeIndex + 1);
    }, interval);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
    } else if (!userPaused && !userInteracted && !reducedMotion) {
      start();
    }
  });

  const stopAfterInteraction = () => { userInteracted = true; stop(); syncControls(); };

  if (pauseButton) {
    // Tanpa prefers-reduced-motion rotasi memang jalan, jadi tombolnya relevan.
    // Dengan reduced-motion rotasi tidak pernah jalan - tombolnya disembunyikan
    // supaya tidak menawarkan kendali atas sesuatu yang tidak bergerak.
    pauseButton.hidden = reducedMotion;
    pauseButton.addEventListener('click', () => {
      userPaused = !userPaused;
      if (userPaused) {
        stop();
      } else {
        userInteracted = false;
        start();
      }
      syncControls();
    });
  }
  dots.forEach((dot, dotIndex) => {
    dot.addEventListener('click', () => {
      setActive(dotIndex);
      stopAfterInteraction();
    });
  });
  if (opts.nav) {
    root.querySelectorAll(opts.nav).forEach((button) => {
      button.addEventListener('click', () => {
        setActive(activeIndex + (parseInt(button.dataset.heroNav, 10) || 1));
        stopAfterInteraction();
      });
    });
  }
  root.addEventListener('keydown', (event) => {
    if (event.target instanceof Element && event.target.closest('a, button, input, select, textarea, [role="tablist"]')) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    setActive(activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
    stopAfterInteraction();
  });

  let touchX = null;
  root.addEventListener('touchstart', (event) => {
    touchX = event.touches[0].clientX;
  }, { passive: true });
  root.addEventListener('touchend', (event) => {
    if (touchX === null) return;
    const delta = event.changedTouches[0].clientX - touchX;
    if (Math.abs(delta) > 40) {
      setActive(activeIndex + (delta < 0 ? 1 : -1));
      stopAfterInteraction();
    }
    touchX = null;
  }, { passive: true });

  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', () => { if (!userInteracted && !root.matches(':focus-within')) start(); });
  // `focusin` tanpa pasangan `focusout` mematikan rotasi selamanya begitu fokus
  // keyboard menyentuh hero. Jeda karena fokus bersifat sementara — sama seperti
  // hover — dan tidak boleh disamakan dengan jeda yang diminta pengguna.
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', () => {
    window.setTimeout(() => {
      if (!userInteracted && !root.matches(':focus-within') && !root.matches(':hover')) start();
    }, 0);
  });
  setActive(0);
  start();
  syncControls();
}

function setupCarousels() {
  document.querySelectorAll('.role-carousel').forEach((el) => {
    initCarousel(el, { slide: '.role-slide', dot: '[data-role-slide]', interval: '5000' });
  });
  document.querySelectorAll('.hero-slider').forEach((el) => {
    initCarousel(el, { slide: '.hero-slide', dot: '[data-hero-slide]', interval: '6000', nav: '[data-hero-nav]', pause: '[data-hero-pause]', live: '.hero-slides' });
  });
}


function setupInstagramCarousels() {
  document.querySelectorAll('[data-instagram-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('.instagram-carousel-track');
    const slides = Array.from(carousel.querySelectorAll('.instagram-carousel-slide'));
    const dots = Array.from(carousel.querySelectorAll('[data-instagram-carousel-dot]'));
    const previous = carousel.querySelector('[data-instagram-carousel-prev]');
    const next = carousel.querySelector('[data-instagram-carousel-next]');
    const count = carousel.querySelector('.instagram-carousel-count');
    const status = carousel.querySelector('.instagram-carousel-status');
    if (!track || slides.length < 2 || !previous || !next) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeIndex = 0;
    let timer = null;
    let pointerStartX = null;
    let hovered = false;
    let focused = false;
    let intersecting = !('IntersectionObserver' in window);

    const canAutoplay = () => !reducedMotion.matches && !document.hidden && !hovered && !focused && intersecting;
    const stop = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };
    const start = () => {
      stop();
      if (canAutoplay()) timer = window.setInterval(() => setActive(activeIndex + 1, false), 5000);
    };
    const reset = () => start();
    const setActive = (index, announce) => {
      activeIndex = (index + slides.length) % slides.length;
      track.style.transform = `translateX(-${activeIndex * 100}%)`;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === activeIndex;
        const link = slide.querySelector('a');
        slide.setAttribute('aria-hidden', String(!active));
        slide.toggleAttribute('inert', !active);
        if (link) link.tabIndex = active ? 0 : -1;
      });
      dots.forEach((dot, dotIndex) => {
        const active = dotIndex === activeIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-current', String(active));
      });
      if (count) {
        const value = `${activeIndex + 1} dari ${slides.length}`;
        count.value = value;
        count.textContent = value;
      }
      if (announce && status) status.textContent = `Posting ${activeIndex + 1} dari ${slides.length}`;
    };
    const move = (offset) => { setActive(activeIndex + offset, true); reset(); };

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    dots.forEach((dot, index) => dot.addEventListener('click', () => { setActive(index, true); reset(); }));
    carousel.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
    });
    carousel.addEventListener('pointerdown', (event) => { pointerStartX = event.clientX; }, { passive: true });
    carousel.addEventListener('pointerup', (event) => {
      if (pointerStartX === null) return;
      const delta = event.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(delta) >= 40) move(delta < 0 ? 1 : -1);
    }, { passive: true });
    carousel.addEventListener('pointercancel', () => { pointerStartX = null; }, { passive: true });
    carousel.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') { hovered = true; stop(); } });
    carousel.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') { hovered = false; start(); } });
    carousel.addEventListener('focusin', () => { focused = true; stop(); });
    carousel.addEventListener('focusout', () => { window.setTimeout(() => { focused = carousel.contains(document.activeElement); start(); }, 0); });
    document.addEventListener('visibilitychange', start);
    reducedMotion.addEventListener('change', start);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        const entry = entries.find((candidate) => candidate.target === carousel);
        intersecting = Boolean(entry?.isIntersecting && entry.intersectionRatio > 0);
        carousel.dataset.instagramIntersecting = String(intersecting);
        start();
      }, { threshold: 0.01 }).observe(carousel);
    }
    setActive(0, false);
    const initialRect = carousel.getBoundingClientRect();
    intersecting = initialRect.right > 0 && initialRect.left < window.innerWidth && initialRect.bottom > 0 && initialRect.top < window.innerHeight;
    carousel.dataset.instagramIntersecting = String(intersecting);
    start();
  });
}

function setupInstagramPostSliders() {
  document.querySelectorAll('.instagram-post-slider').forEach((slider) => {
    const slides = Array.from(slider.querySelectorAll('.instagram-post-slide'));
    const dots = Array.from(slider.querySelectorAll('[data-instagram-slide]'));
    const label = slider.querySelector('.instagram-slide-count');
    const interval = Number(slider.getAttribute('data-interval') || '5000');

    if (slides.length < 2) {
      return;
    }

    let activeIndex = 0;
    let timer = null;
    let embedsEnabled = false;

    const loadFrame = (slide) => {
      const frame = slide.querySelector('iframe');
      if (frame && !frame.src && frame.dataset.src) {
        frame.src = frame.dataset.src;
      }
    };

    const setActive = (index) => {
      activeIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === activeIndex;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
        if (embedsEnabled && active) {
          loadFrame(slide);
        }
      });
      dots.forEach((dot, dotIndex) => {
        dot.classList.toggle('is-active', dotIndex === activeIndex);
        dot.setAttribute('aria-pressed', String(dotIndex === activeIndex));
      });
      if (label) {
        label.textContent = `${activeIndex + 1}/${slides.length}`;
      }
    };

    const start = () => {
      if (!timer) {
        timer = window.setInterval(() => setActive(activeIndex + 1), interval);
      }
    };

    const enableEmbeds = () => {
      if (embedsEnabled) {
        return;
      }
      embedsEnabled = true;
      loadFrame(slides[activeIndex]);
      start();
    };

    dots.forEach((dot, dotIndex) => {
      dot.addEventListener('click', () => {
        if (timer) {
          window.clearInterval(timer);
          timer = null;
        }
        enableEmbeds();
        setActive(dotIndex);
        start();
      });
    });

    setActive(0);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          enableEmbeds();
          observer.disconnect();
        }
      }, { rootMargin: '240px 0px' });
      observer.observe(slider);
    } else {
      window.setTimeout(enableEmbeds, 3000);
    }
  });
}

function setupBackToTop() {
  const btn = document.getElementById('back-to-top');
  if (!btn) return;
  btn.hidden = false;
  const onScroll = () => btn.classList.toggle('is-visible', window.scrollY > 900);
  window.addEventListener('scroll', onScroll, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  onScroll();
}

function setupHeroNewsTabs() {
  const slide = document.querySelector('.hero-slide-news');
  if (!slide) {
    return;
  }
  const tabs = Array.from(slide.querySelectorAll('[data-hero-tab]'));
  const panels = Array.from(slide.querySelectorAll('[data-hero-panel]'));
  const preview = document.getElementById('hero-news-preview');
  const caption = document.getElementById('hero-news-caption');

  const previewFrame = preview ? preview.closest('.hero-news-media') : null;

  // Banner dokumen (portrait) tidak boleh dipotong `object-fit: cover`: kop surat dan
  // tombol ajakan di bagian bawah hilang, dan caption menutupi tombol itu. Kelas ini
  // memindahkan caption ke bawah gambar dan memuat bannernya utuh.
  const setPortrait = (link) => {
    if (previewFrame) {
      previewFrame.classList.toggle('is-portrait', link.dataset.portrait === '1');
    }
  };

  const setPreview = (link) => {
    if (!preview || !link) {
      return;
    }
    slide.querySelectorAll('.hero-tab-list a.is-preview').forEach((a) => a.classList.remove('is-preview'));
    link.classList.add('is-preview');
    setPortrait(link);
    const src = link.dataset.image || '';
    const srcset = link.dataset.srcset || '';
    const cap = link.dataset.caption || '';
    if (!src || (
      preview.getAttribute('src') === src
      && (preview.getAttribute('srcset') || '') === srcset
    )) {

      if (caption && cap) {
        caption.textContent = cap;
      }
      return;
    }
    preview.classList.add('is-swapping');
    window.setTimeout(() => {
      if (srcset) {
        preview.setAttribute('srcset', srcset);
      } else {
        preview.removeAttribute('srcset');
      }
      preview.setAttribute('src', src);
      if (caption) {
        caption.textContent = cap;
      }
      if (cap) {
        preview.alt = cap;
      }
      preview.addEventListener('load', () => preview.classList.remove('is-swapping'), { once: true });
      window.setTimeout(() => preview.classList.remove('is-swapping'), 700);
    }, 180);
  };


  const activateTab = (tab, moveFocus = false) => {
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => {
      const active = panel.dataset.heroPanel === tab.dataset.heroTab;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
    const activePanel = panels.find((panel) => panel.dataset.heroPanel === tab.dataset.heroTab);
    setPreview(activePanel ? activePanel.querySelector('a[data-image]') : null);
    if (moveFocus) tab.focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (event) => {
      let next = null;
      if (event.key === 'ArrowLeft') next = tabs[(index + tabs.length - 1) % tabs.length];
      if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      if (event.key === 'Home') next = tabs[0];
      if (event.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      event.preventDefault();
      event.stopPropagation();
      activateTab(next, true);
    });
  });

  slide.querySelectorAll('.hero-tab-list a[data-image]').forEach((link) => {
    link.addEventListener('mouseenter', () => setPreview(link));
    link.addEventListener('focus', () => setPreview(link));
  });

  activateTab(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0]);
}

function setupMobileMenuFilter() {
  const input = document.querySelector('[data-mobile-menu-filter]');
  const clear = document.querySelector('[data-mobile-menu-clear]');
  const empty = document.querySelector('[data-mobile-menu-empty]');
  const status = document.querySelector('[data-mobile-menu-filter-status]');
  const root = document.querySelector('.mobile-menu-scroll > ul');
  if (!input || !root) return;
  const topItems = Array.from(root.children);
  const normalize = (value) => value.toLocaleLowerCase('id-ID').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const apply = () => {
    const query = normalize(input.value.trim());
    let matches = 0;
    topItems.forEach((item) => {
      const ownMatch = normalize(item.textContent).includes(query);
      item.hidden = Boolean(query && !ownMatch);
      if (!item.hidden) matches += 1;
      if (query && ownMatch) {
        item.querySelectorAll(':scope .submenu-toggle').forEach((button) => button.setAttribute('aria-expanded', 'true'));
        item.querySelectorAll(':scope ul').forEach((list) => { list.hidden = false; });
      }
    });
    if (clear) clear.hidden = query === '';
    if (empty) empty.hidden = matches > 0;
    if (status) status.textContent = query ? `${matches} kelompok menu cocok` : 'Semua menu ditampilkan';
  };
  input.addEventListener('input', apply);
  clear?.addEventListener('click', () => { input.value = ''; apply(); input.focus(); });
}

function setupMobileRailStatus() {
  const bind = (rail, status, itemSelector) => {
    if (!rail || !status) return;
    const items = Array.from(rail.querySelectorAll(itemSelector));
    const output = status.querySelector('output');
    if (!items.length || !output) return;
    const update = () => {
      const center = rail.scrollLeft + rail.clientWidth / 2;
      let active = 0;
      items.forEach((item, index) => { if (Math.abs(item.offsetLeft + item.offsetWidth / 2 - center) < Math.abs(items[active].offsetLeft + items[active].offsetWidth / 2 - center)) active = index; });
      output.textContent = `${active + 1} dari ${items.length}`;
    };
    rail.addEventListener('scroll', update, { passive: true });
    update();
  };
  const sidebar = document.querySelector('.home-juknis-sidebar');
  bind(sidebar, sidebar?.querySelector('[data-sidebar-rail-status]'), ':scope > .module-card, :scope > .instagram-cache');
}


function pnNatunaJakartaNow() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
}

/* setupHeroGreeting dihapus bersama baris salam di hero: tidak ada lagi
   #hero-greeting di markup, dan tanggal hanya hidup di ribbon "Hari ini". */

/* Status publik mengikuti jam pelayanan PTSP, termasuk jeda istirahat. */
function setupHeroServiceStatus() {
  const elements = document.querySelectorAll('#hero-service-status, [data-service-status]');
  if (!elements.length) return;

  const now = pnNatunaJakartaNow();
  const day = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const friday = day === 5;
  const closesAt = friday ? 990 : 960;
  const breakEndsAt = friday ? 810 : 780;
  let open = false;
  let label;

  if (day === 0 || day === 6) {
    label = 'Tutup · buka Senin 08.00 WIB';
  } else if (minutes < 480) {
    label = 'Tutup · buka hari ini 08.00 WIB';
  } else if (minutes < 720) {
    open = true;
    label = 'Buka sekarang · istirahat 12.00 WIB';
  } else if (minutes < breakEndsAt) {
    label = 'Tutup · istirahat hingga ' + (friday ? '13.30' : '13.00') + ' WIB';
  } else if (minutes < closesAt) {
    open = true;
    label = 'Buka sekarang · tutup ' + (friday ? '16.30' : '16.00') + ' WIB';
  } else {
    label = 'Tutup · buka ' + (friday ? 'Senin' : 'besok') + ' 08.00 WIB';
  }

  elements.forEach((element) => {
    const output = element.matches('[data-service-status]') ? element.querySelector('strong') : element;
    if (output) output.textContent = element.matches('[data-service-status]') ? label : 'PTSP ' + label;
    element.classList.remove('is-open', 'is-closed');
    element.classList.add(open ? 'is-open' : 'is-closed');
    element.hidden = false;
  });
}

function setupIntegrityNotice() {
  const overlay = document.querySelector('#integrity-notice');
  if (!overlay) return;

  const dialog = overlay.querySelector('.integrity-notice__dialog');
  const closeButton = overlay.querySelector('.integrity-notice__close');
  if (!dialog || !closeButton) return;

  const storageKey = 'pnNatunaIntegrityNoticeSeenAt';
  const suppressFor = 10 * 60 * 1000;
  const now = Date.now();
  const seenAt = Number(storageGet(storageKey, '0'));
  if (Number.isFinite(seenAt) && seenAt > 0 && now >= seenAt && now - seenAt < suppressFor) return;

  const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const background = Array.from(document.body.children).filter((element) => element !== overlay);
  const previousInert = new Map();
  let returnFocus = null;
  let open = false;

  const close = () => {
    if (!open) return;
    open = false;
    overlay.hidden = true;
    document.body.classList.remove('integrity-notice-open');
    background.forEach((element) => element.inert = previousInert.get(element) || false);
    previousInert.clear();
    if (returnFocus instanceof HTMLElement) returnFocus.focus();
    else closeButton.blur();
  };

  const trapFocus = (event) => {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(dialog.querySelectorAll(focusableSelector)).filter((element) => !element.hidden && !element.closest('[hidden]') && element.getClientRects().length);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const openNotice = () => {
    returnFocus = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement
      : null;
    storageSet(storageKey, String(Date.now()));
    background.forEach((element) => {
      previousInert.set(element, element.inert);
      element.inert = true;
    });
    open = true;
    overlay.hidden = false;
    document.body.classList.add('integrity-notice-open');
    closeButton.focus();
  };

  closeButton.addEventListener('click', close);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });
  dialog.addEventListener('keydown', trapFocus);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) close();
  });
  openNotice();
}

function setupMaklumatLightbox() {
  const triggers = Array.from(document.querySelectorAll('[data-maklumat-zoom]'));
  if (!triggers.length) return;
  let overlay = null;
  let lastFocus = null;

  const close = () => {
    if (!overlay || overlay.hidden) {
      return;
    }
    overlay.hidden = true;
    document.body.classList.remove('maklumat-lightbox-open');
    lastFocus?.focus();
  };

  const build = () => {
    overlay = document.createElement('div');
    overlay.className = 'maklumat-lightbox';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = '<button type="button" class="maklumat-lightbox-close" aria-label="Tutup pratinjau dokumen">×</button><figure><img alt=""><figcaption></figcaption></figure>';
    overlay.querySelector('.maklumat-lightbox-close').addEventListener('click', close);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) {
        close();
      }
    });
    document.body.appendChild(overlay);
  };

  const open = (trigger) => {
    if (!overlay) {
      build();
    }
    const image = overlay.querySelector('img');
    image.src = trigger.dataset.maklumatZoom;
    image.alt = trigger.dataset.maklumatLabel || '';
    overlay.querySelector('figcaption').textContent = trigger.dataset.maklumatLabel || '';
    overlay.hidden = false;
    document.body.classList.add('maklumat-lightbox-open');
    lastFocus = trigger;
    overlay.querySelector('.maklumat-lightbox-close').focus();
  };

  triggers.forEach((trigger) => trigger.addEventListener('click', () => open(trigger)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      close();
    }
  });
}

/**
 * Kartu aparatur dapat dibuka menjadi kartu detail pegawai dengan foto lebih
 * besar. Isi dialog dibangun dari markup kartu yang sudah tayang, sehingga data
 * NIP, pangkat/golongan, jabatan, dan pendidikan tidak pernah digandakan di DB.
 */
function setupApparatusDossier() {
  const cards = Array.from(document.querySelectorAll('.apparatus-editorial .roster-card, .apparatus-editorial .roster-featured'));
  if (!cards.length) {
    return;
  }

  cards.forEach((card) => {
    const body = card.querySelector('.roster-body, .roster-featured-body');
    if (!body) return;
    let meta = body.querySelector('.roster-meta');
    if (!meta) {
      const rows = Array.from(body.children).filter((element) => /^(NIP|Pangkat\/Gol\.)/i.test(element.textContent.trim()));
      meta = document.createElement('dl');
      meta.className = 'roster-meta';
      rows.forEach((row) => {
        const match = row.textContent.trim().match(/^(NIP|Pangkat\/Gol\.)(.*)$/i);
        const group = document.createElement('div');
        const term = document.createElement('dt');
        const detail = document.createElement('dd');
        term.textContent = match[1];
        detail.textContent = match[2].trim() || '-';
        group.append(term, detail);
        meta.appendChild(group);
        row.remove();
      });
      body.appendChild(meta);
    }
    const values = new Map([...meta.querySelectorAll(':scope > div')].map((row) => [
      row.querySelector('dt')?.textContent.trim().toLowerCase(),
      row.querySelector('dd')?.textContent.trim() || '-'
    ]));
    const degree = card.querySelector('.roster-degree')?.textContent.trim() || '-';
    meta.replaceChildren(...[
      ['NIP', values.get('nip') || '-'],
      ['Pangkat/Gol.', values.get('pangkat/gol.') || '-'],
      ['Pendidikan', values.get('pendidikan') || degree]
    ].map(([label, value]) => {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      group.append(term, detail);
      return group;
    }));
  });

  const zoomIcon = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m21 21-4.3-4.3"></path><path d="M11 8v6M8 11h6"></path></svg>';
  let overlay = null;
  let lastFocus = null;

  const close = () => {
    if (!overlay || overlay.hidden) {
      return;
    }
    overlay.hidden = true;
    document.body.classList.remove('dossier-lightbox-open');
    lastFocus?.focus();
  };

  const build = () => {
    overlay = document.createElement('div');
    overlay.className = 'dossier-lightbox';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'dossier-name');
    overlay.innerHTML = '<div class="dossier-card"><button type="button" class="dossier-close" aria-label="Tutup kartu pegawai"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button><figure><img alt=""></figure><div class="dossier-body"><header class="dossier-header"><h2 id="dossier-name"></h2><ul class="dossier-roles"></ul></header><dl class="dossier-meta"></dl><section class="dossier-career"><h3>Riwayat Kedinasan</h3><ol></ol></section></div></div>';
    overlay.querySelector('.dossier-close').addEventListener('click', close);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) {
        close();
      }
    });
    document.body.appendChild(overlay);
  };

  const careers = {
    'Joko Ciptanto, S.H., M.H.': [
      ['06 Agustus 2026', 'Ketua Pengadilan', 'Pengadilan Negeri Natuna', 'Karir'],
      ['21 Januari 2026', 'Wakil Ketua Pengadilan', 'Pengadilan Negeri Natuna', 'Karir'],
      ['17 Mei 2022', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Jepara', 'Karir'],
      ['10 Juni 2019', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Pelalawan', 'Karir'],
      ['07 April 2015', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Kota Agung', 'Karir'],
      ['09 Februari 2012', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Bintuhan', 'Karir'],
      ['02 Juni 2009', 'Pengadministrasi Umum', 'Panitera Sekretaris Pengadilan Negeri Pekanbaru', 'PNS'],
      ['01 Mei 2008', 'Pengadministrasi Umum', 'Panitera Sekretaris Pengadilan Negeri Pekanbaru', 'CPNS']
    ],
    'Sutriyadi, S.H., M.Si.': [
      ['29 April 2025', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna'],
      ['04 Februari 2020', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna']
    ],
    'Sirodjuddin, S.H., M.H.': [
      ['03 Maret 2026', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna'],
      ['28 April 2021', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna']
    ],
    'Endro Basuki Prabowo, A.Pi.': [
      ['03 Maret 2026', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna'],
      ['14 Januari 2021', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna']
    ],
    'Salihin Ardiansyah, S.H., M.H.': [
      ['05 Agustus 2024', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Natuna'],
      ['01 Agustus 2022', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Baturaja'],
      ['01 April 2020', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Baturaja'],
      ['17 Juli 2019', 'Calon Hakim', 'Pengadilan Negeri Baturaja'],
      ['01 Desember 2017', 'Calon Hakim', 'Pengadilan Negeri Baturaja']
    ],
    'Suriadi, S.H.': [
      ['03 Maret 2026', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna'],
      ['08 Maret 2021', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna']
    ],
    'Geraldo Gracelo Mario Situmeang, S.H., M.H.': [
      ['23 Juni 2025', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Natuna'],
      ['02 Februari 2024', 'Klerek - Analis Perkara Peradilan', 'Panitera, Pengadilan Negeri Subang'],
      ['02 Oktober 2023', 'Klerek - Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Bitung'],
      ['01 Maret 2023', 'Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Bitung'],
      ['01 Maret 2022', 'Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Bitung']
    ],
    'Haditio, S.H.': [
      ['23 Juni 2025', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Natuna'],
      ['02 Februari 2024', 'Klerek - Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Slawi'],
      ['02 Februari 2024', 'Klerek - Analis Perkara Peradilan', 'Panitera, Pengadilan Negeri Slawi'],
      ['02 Oktober 2023', 'Klerek - Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Tanjung Selor'],
      ['01 Maret 2023', 'Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Tanjung Selor'],
      ['01 Maret 2022', 'Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Tanjung Selor']
    ],
    'Alfariz Maulana Reza, S.H., M.H.': [
      ['23 Juni 2025', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Natuna'],
      ['02 Februari 2024', 'Klerek - Analis Perkara Peradilan', 'Panitera, Pengadilan Negeri Kendal'],
      ['02 Oktober 2023', 'Klerek - Analis Perkara Peradilan', 'Panitera Muda Gugatan, Pengadilan Agama Padang Panjang'],
      ['01 Maret 2023', 'Analis Perkara Peradilan', 'Panitera Muda Gugatan, Pengadilan Agama Padang Panjang'],
      ['01 Maret 2022', 'Analis Perkara Peradilan', 'Panitera Muda Gugatan, Pengadilan Agama Padang Panjang']
    ],
    'Swandi Hutabarat, S.H.': [
      ['23 Juni 2025', 'Hakim Tingkat Pertama', 'Pengadilan Negeri Natuna'],
      ['02 Februari 2024', 'Klerek - Analis Perkara Peradilan', 'Panitera, Pengadilan Negeri Balikpapan'],
      ['02 Oktober 2023', 'Klerek - Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Sarolangun'],
      ['01 Maret 2023', 'Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Sarolangun'],
      ['01 Maret 2022', 'Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Sarolangun']
    ],
    'Dr. Halomoan Freddy Sitinjak Alexandra, S.H., M.H.': [
      ['11 November 2022', 'Hakim Ad Hoc Perikanan', 'Pengadilan Negeri Natuna']
    ],
    'Hadry B., S.H.': [
      ['19 Desember 2023', 'Panitera Tingkat Pertama', 'Panitera, Pengadilan Negeri Natuna'],
      ['25 Januari 2023', 'Panitera Muda', 'Panitera Muda Perdata, Pengadilan Negeri Natuna'],
      ['02 Maret 2020', 'Panitera Muda', 'Panitera Muda Perdata, Pengadilan Negeri Natuna'],
      ['31 Januari 2018', 'Panitera Muda', 'Panitera Muda Hukum, Pengadilan Negeri Natuna'],
      ['23 November 2015', 'Panitera Pengganti', 'Panitera Sekretaris, Pengadilan Negeri Natuna'],
      ['01 September 2012', 'Calon Panitera Pengganti', 'Sekretaris Mahkamah Agung, Mahkamah Agung'],
      ['01 Juni 2011', 'Staf', 'Wakil Panitera, Pengadilan Negeri Natuna']
    ],
    'Mario Tyson Nadapdap, S.E.': [
      ['28 Agustus 2025', 'Sekretaris', 'Sekretaris, Pengadilan Negeri Natuna'],
      ['06 Oktober 2023', 'Kepala Subbagian', 'Subbagian Rencana Program dan Anggaran, Pengadilan Tinggi Kepulauan Riau'],
      ['02 Oktober 2023', 'Penata Layanan Operasional', 'Subbagian Kepegawaian dan Teknologi Informasi, Pengadilan Tinggi Kepulauan Riau'],
      ['20 September 2023', 'Plh. Kepala Subbagian', 'Subbagian Kepegawaian dan Teknologi Informasi, Pengadilan Tinggi Kepulauan Riau'],
      ['26 Desember 2022', 'Analis Tata Laksana', 'Subbagian Kepegawaian dan Teknologi Informasi, Pengadilan Tinggi Kepulauan Riau'],
      ['27 Juni 2022', 'Analis Tata Laksana', 'Subbagian Kepegawaian, Organisasi, dan Tata Laksana, Pengadilan Negeri Sampit'],
      ['02 Maret 2020', 'Analis Sumber Daya Manusia Aparatur', 'Subbagian Kepegawaian, Organisasi, dan Tata Laksana, Pengadilan Negeri Sampit'],
      ['01 Maret 2019', 'Analis Sumber Daya Manusia Aparatur', 'Sekretaris, Pengadilan Negeri Sampit']
    ],
    'Candra Firmansyah, S.I.Pust.': [
      ['03 Juli 2026', 'Kepala Subbagian', 'Subbagian Kepegawaian, Organisasi, dan Tata Laksana, Pengadilan Negeri Natuna'],
      ['31 Oktober 2025', 'Penata Layanan Operasional', 'Subbagian Kepegawaian, Organisasi, dan Tata Laksana, Pengadilan Negeri Natuna'],
      ['30 Januari 2023', 'Plt. Kepala Subbagian', 'Subbagian Kepegawaian, Organisasi, dan Tata Laksana, Pengadilan Negeri Natuna'],
      ['01 Agustus 2022', 'Arsiparis Terampil', 'Subbagian Kepegawaian, Organisasi, dan Tata Laksana, Pengadilan Negeri Natuna'],
      ['03 Januari 2022', 'Arsiparis Terampil', 'Subbagian Kepegawaian, Organisasi, dan Tata Laksana, Pengadilan Negeri Natuna'],
      ['01 Desember 2020', 'Arsiparis Terampil', 'Sekretaris, Pengadilan Negeri Natuna']
    ],
    'Jhivo Wilanda, S.H.': [
      ['08 Desember 2025', 'Plt. Panitera Muda', 'Panitera Muda Hukum, Pengadilan Negeri Natuna'],
      ['01 Desember 2025', 'Panitera Pengganti', 'Panitera, Pengadilan Negeri Natuna'],
      ['02 Oktober 2023', 'Klerek - Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Calang'],
      ['01 Juli 2022', 'Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Calang'],
      ['01 Desember 2020', 'Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Calang']
    ],
    'Ari Putra Utama, A.Md. A.B.': [
      ['10 Oktober 2025', 'Plt. Panitera Muda', 'Panitera Muda Pidana, Pengadilan Negeri Natuna'],
      ['06 Oktober 2025', 'Plh. Panitera Tingkat Pertama', 'Panitera, Pengadilan Negeri Natuna'],
      ['16 September 2025', 'Panitera Pengganti', 'Panitera, Pengadilan Negeri Natuna'],
      ['02 Januari 2025', 'Plt. Kepala Subbagian', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna'],
      ['11 Januari 2024', 'Plt. Kepala Subbagian', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna'],
      ['02 Oktober 2023', 'Pengelola Penanganan Perkara', 'Panitera Muda Pidana, Pengadilan Negeri Natuna'],
      ['05 Mei 2023', 'Plt. Kepala Subbagian', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna'],
      ['01 Maret 2023', 'Pengelola Perkara', 'Panitera Muda Pidana, Pengadilan Negeri Natuna'],
      ['01 Maret 2022', 'Pengelola Perkara', 'Panitera Muda Pidana, Pengadilan Negeri Natuna']
    ],
    'Marihod Tua Lubis, S.H.': [
      ['02 Mei 2025', 'Klerek - Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Natuna'],
      ['01 Mei 2024', 'Klerek - Analis Perkara Peradilan', 'Panitera Muda Pidana, Pengadilan Negeri Natuna']
    ],
    'Frans Alberto Siregar, S.T.': [
      ['03 Juni 2026', 'Plt. Teknisi Sarana dan Prasarana', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna'],
      ['01 Juni 2026', 'Teknisi Sarana dan Prasarana', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna'],
      ['01 Juni 2025', 'Teknisi Sarana dan Prasarana', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna']
    ],
    'Muhammad Faris Akbar, A.Md.': [
      ['03 Juni 2026', 'Plt. Kepala Subbagian', 'Subbagian Perencanaan, Teknologi Informasi, dan Pelaporan, Pengadilan Negeri Natuna'],
      ['01 Juni 2026', 'Dokumentalis Hukum', 'Panitera Muda Pidana, Pengadilan Negeri Natuna'],
      ['01 Juni 2025', 'Dokumentalis Hukum', 'Panitera Muda Pidana, Pengadilan Negeri Natuna']
    ],
    'Asturi Periyadi, A.Md. A.B.': [
      ['01 Juni 2026', 'Dokumentalis Hukum', 'Panitera Muda Perdata, Pengadilan Negeri Natuna'],
      ['01 Juni 2025', 'Dokumentalis Hukum', 'Panitera Muda Perdata, Pengadilan Negeri Natuna']
    ],
    'Dion Boy Ardita, A.Md. A.B.': [
      ['01 Juni 2026', 'Dokumentalis Hukum', 'Panitera Muda Khusus Hak Asasi Manusia, Pengadilan Negeri Natuna'],
      ['01 Juni 2025', 'Dokumentalis Hukum', 'Panitera Muda Khusus Hak Asasi Manusia, Pengadilan Negeri Natuna']
    ],
    'Juprizal, A.Md., A.B.': [
      ['01 Juni 2026', 'Dokumentalis Hukum', 'Panitera Muda Khusus Perikanan, Pengadilan Negeri Natuna'],
      ['01 Juni 2025', 'Dokumentalis Hukum', 'Panitera Muda Khusus Perikanan, Pengadilan Negeri Natuna']
    ],
    'Bait, S.H.': [
      ['01 September 2025', 'Penata Layanan Operasional', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna']
    ],
    'Rati Pusita, S.Pd.I.': [
      ['01 September 2025', 'Penata Layanan Operasional', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna']
    ],
    'Yuningsih': [
      ['01 September 2025', 'Operator Layanan Operasional', 'Panitera Muda Pidana, Pengadilan Negeri Natuna']
    ],
    'Kartina': [
      ['01 September 2025', 'Operator Layanan Operasional', 'Panitera Muda Perdata, Pengadilan Negeri Natuna']
    ],
    'Kusnaidi': [
      ['01 September 2025', 'Operator Layanan Operasional', 'Subbagian Perencanaan, Teknologi Informasi, dan Pelaporan, Pengadilan Negeri Natuna']
    ],
    'Noki Suryatno': [
      ['01 September 2025', 'Operator Layanan Operasional', 'Subbagian Kepegawaian, Organisasi, dan Tata Laksana, Pengadilan Negeri Natuna']
    ],
    'Ardiansyah': [
      ['01 September 2025', 'Operator Layanan Operasional', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna']
    ],
    'Riko Gustianto': [
      ['01 September 2025', 'Operator Layanan Operasional', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna']
    ],
    'Ria Angelina Sitompul': [
      ['01 September 2025', 'Operator Layanan Operasional', 'Subbagian Umum dan Keuangan, Pengadilan Negeri Natuna']
    ]
  };

  const open = (card) => {
    if (!overlay) {
      build();
    }
    const photo = card.querySelector('img');
    const name = card.querySelector('.roster-name, .roster-featured-name');
    const image = overlay.querySelector('.dossier-card img');
    image.src = photo?.currentSrc || photo?.src || '';
    image.alt = photo?.alt || name?.textContent.trim() || '';
    overlay.querySelector('#dossier-name').textContent = name?.textContent.trim() || '';

    const figure = overlay.querySelector('.dossier-card figure');
    figure.querySelector('.dossier-degree')?.remove();
    const degree = card.querySelector('.roster-degree')?.textContent.trim();
    if (degree) {
      const badge = document.createElement('span');
      badge.className = 'dossier-degree';
      badge.textContent = degree;
      figure.appendChild(badge);
    }

    const roles = overlay.querySelector('.dossier-roles');
    roles.textContent = '';
    card.querySelectorAll('.roster-eyebrow, .roster-role').forEach((role) => {
      const item = document.createElement('li');
      item.textContent = role.textContent.trim();
      if (role.classList.contains('roster-role-status')) {
        item.className = 'dossier-role-status';
      }
      roles.appendChild(item);
    });

    const meta = overlay.querySelector('.dossier-meta');
    const metadata = new Map();
    card.querySelectorAll('.roster-meta > div').forEach((row) => {
      const label = row.querySelector('dt')?.textContent.trim();
      const value = row.querySelector('dd')?.textContent.trim();
      if (label) metadata.set(label, value || '-');
    });
    const hasLabel = (prefix) => [...metadata.keys()].some((label) => label.toLowerCase().startsWith(prefix));
    if (!hasLabel('nip')) metadata.set('NIP', '-');
    if (!hasLabel('pangkat')) metadata.set('Pangkat/Gol.', '-');
    if (!hasLabel('pendidikan')) metadata.set('Pendidikan', degree || '-');
    const orderedMetadata = ['NIP', 'Pangkat/Gol.', 'Pendidikan'].map((wanted) => {
      const entry = [...metadata].find(([label]) => label.toLowerCase().startsWith(wanted.toLowerCase().split('/')[0]));
      return [wanted, entry?.[1] || '-'];
    });
    meta.replaceChildren(...orderedMetadata.map(([label, value]) => {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      group.append(term, detail);
      return group;
    }));
    meta.hidden = !meta.children.length;

    overlay.hidden = false;
    document.body.classList.add('dossier-lightbox-open');
    lastFocus = card;
    const career = careers[name?.textContent.trim()] || [];
    const careerSection = overlay.querySelector('.dossier-career');
    const careerList = careerSection.querySelector('ol');
    careerList.replaceChildren();
    career.forEach(([date, role, unit]) => {
      const item = document.createElement('li');
      item.innerHTML = `<time>${date}</time><strong>${role}</strong><span>${unit}</span>`;
      careerList.appendChild(item);
    });
    careerSection.hidden = !career.length;
    overlay.querySelector('.dossier-close').focus();
  };

  cards.forEach((card) => {
    const name = card.querySelector('.roster-name, .roster-featured-name')?.textContent.trim() || 'pegawai';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `Lihat kartu pegawai ${name}`);

    const host = card.querySelector('.roster-photo, .roster-featured-photo');
    if (host && !host.querySelector('.roster-open-hint')) {
      const hint = document.createElement('span');
      hint.className = 'roster-open-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.innerHTML = zoomIcon;
      host.appendChild(hint);
    }

    card.addEventListener('click', () => open(card));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        open(card);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      close();
    }
  });
}



function setupCourtDesk() {
  const desk = document.querySelector('[data-court-desk]');
  if (!desk) return;

  const dialog = desk.querySelector('[data-desk-dialog]');
  if (typeof dialog.showModal !== 'function') return;
  const media = dialog.querySelector('[data-desk-media]');
  const title = dialog.querySelector('h3');
  const source = dialog.querySelector('[data-desk-source]');
  let opener;

  desk.addEventListener('click', (event) => {
    const link = event.target.closest('[data-desk-poster], [data-desk-video]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = link.dataset.deskVideo;
    if (id !== undefined && !/^[A-Za-z0-9_-]{11}$/.test(id)) return;

    event.preventDefault();
    opener = link;
    source.href = link.href;
    if (id !== undefined) {
      title.textContent = link.dataset.videoTitle;
      source.textContent = 'Tonton di YouTube';
      const frame = document.createElement('iframe');
      frame.className = 'court-desk__iframe';
      frame.title = `Video YouTube: ${title.textContent}`;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      media.replaceChildren(frame);
    } else {
      title.textContent = desk.querySelector('#court-desk-story-title').textContent;
      source.textContent = 'Buka poster di tab baru';
      const image = document.createElement('img');
      image.alt = `Poster ${title.textContent}`;
      image.src = link.href;
      media.replaceChildren(image);
    }
    dialog.showModal();
  });

  dialog.addEventListener('close', () => {
    media.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
}

function setupTransparencyArchives() {
  const initialLimit = 10;
  const familyByPath = [
    [/ringkasan-lkjip|sakip|laporan-tahunan/, 'performance'],
    [/anggaran|keuangan|lhkpn|lelang/, 'finance'],
    [/laporan-skm|laporan-spak|survei/, 'survey'],
    [/e-brosur|peraturan|pelayanan-informasi/, 'information'],
  ];
  const family = familyByPath.find(([pattern]) => pattern.test(window.location.pathname))?.[1] || 'performance';

  document.querySelectorAll('.transparency-archive').forEach((archive, archiveIndex) => {
    const documents = Array.from(archive.querySelectorAll(':scope > .transparency-document'));
    if (!documents.length) return;
    archive.dataset.documentFamily = family;


    documents.forEach((documentLink) => {
      const copy = documentLink.querySelector(':scope > span');
      const title = copy?.querySelector('strong')?.textContent.trim() || 'Dokumen resmi';
      const meta = copy?.querySelector('small');
      const year = title.match(/(?:Tahun\s+)?(20\d{2})/i)?.[1] || '';

      const icon = document.createElement('span');
      icon.className = 'transparency-document__icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 2h8l4 4v16H6zM14 2v5h5M9 12h6M9 16h6"/></svg>';
      documentLink.prepend(icon);

      if (meta) {
        meta.className = 'transparency-document__meta';
        meta.innerHTML = '<span>Dokumen resmi</span><b>Google Drive</b>';
      }
      if (year && copy) {
        const badge = document.createElement('em');
        badge.className = 'transparency-document__year';
        badge.textContent = year;
        copy.append(badge);
      }
      documentLink.setAttribute('aria-label', `${title} — buka dokumen Google Drive di tab baru`);
    });

    if (documents.length <= initialLimit) return;
    const hiddenDocuments = documents.slice(initialLimit);
    hiddenDocuments.forEach((documentLink) => { documentLink.hidden = true; });

    const archiveId = archive.id || `transparency-archive-${archiveIndex}`;
    archive.id = archiveId;
    const hiddenYears = hiddenDocuments
      .map((link) => link.querySelector('.transparency-document__year')?.textContent)
      .filter(Boolean);
    const olderPeriods = hiddenYears.length === hiddenDocuments.length;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'transparency-archive__toggle';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', archiveId);
    const collapsedText = olderPeriods
      ? `Lihat ${hiddenDocuments.length} dokumen tahun sebelumnya`
      : `Tampilkan ${hiddenDocuments.length} dokumen lainnya`;
    button.textContent = collapsedText;
    archive.append(button);

    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      hiddenDocuments.forEach((documentLink) => { documentLink.hidden = expanded; });
      button.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      button.textContent = expanded ? collapsedText : 'Sembunyikan dokumen tambahan';
      if (expanded) archive.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  });
}

function setupEditorialArticleShare() {
  document.querySelectorAll('[data-editorial-share]').forEach((share) => {
    const title = share.dataset.title || document.title;
    const url = share.dataset.url || window.location.href;
    const status = share.querySelector('[data-share-status]');
    const announce = (message) => {
      if (status) status.textContent = message;
    };
    const copy = async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(url);
        } else {
          const input = document.createElement('textarea');
          input.value = url;
          input.setAttribute('readonly', '');
          input.style.position = 'fixed';
          input.style.opacity = '0';
          document.body.appendChild(input);
          input.select();
          if (!document.execCommand('copy')) throw new Error('copy failed');
          input.remove();
        }
        announce('Tautan berhasil disalin.');
      } catch (error) {
        announce('Tautan tidak dapat disalin.');
      }
    };
    share.querySelector('[data-share-copy]')?.addEventListener('click', copy);
    const nativeButton = share.querySelector('[data-share-native]');
    if (!nativeButton) return;
    if (!navigator.share) {
      nativeButton.hidden = true;
      return;
    }
    nativeButton.addEventListener('click', async () => {
      try {
        await navigator.share({ title, url });
        announce('Artikel berhasil dibagikan.');
      } catch (error) {
        if (error?.name !== 'AbortError') announce('Artikel tidak dapat dibagikan.');
      }
    });
  });
}

/**
 * Daftar isi artikel: terbuka apa adanya tanpa JavaScript, dilipat pada layar
 * sempit begitu skrip hadir, lalu menandai bagian yang sedang dibaca.
 */
function setupEditorialArticleToc() {
  const toc = document.querySelector('.editorial-article__toc');
  if (!toc) return;
  const wide = window.matchMedia('(min-width: 1200px)');
  // Peristiwa `toggle` juga terpicu saat skrip yang mengubahnya, jadi keadaan
  // terakhir yang diset skrip dibandingkan dulu sebelum dianggap aksi pengguna.
  let scripted = null;
  toc.addEventListener('toggle', () => {
    if (toc.open !== scripted) toc.dataset.userToggled = '1';
  });
  const syncDisclosure = () => {
    if (toc.dataset.userToggled) return;
    scripted = wide.matches;
    toc.open = wide.matches;
  };
  syncDisclosure();
  wide.addEventListener('change', syncDisclosure);
  if (!('IntersectionObserver' in window)) return;
  const links = new Map();
  toc.querySelectorAll('a[href^="#"]').forEach((link) => {
    const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (heading) links.set(heading, link);
  });
  if (!links.size) return;
  const mark = (heading) => {
    links.forEach((link, key) => {
      if (key === heading) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };
  let active = null;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) active = entry.target;
    });
    const visible = Array.from(links.keys()).filter((heading) => {
      const box = heading.getBoundingClientRect();
      return box.top < window.innerHeight * 0.5 && box.bottom > 0;
    });
    mark(visible.length ? visible[visible.length - 1] : active);
  }, { rootMargin: '-88px 0px -55% 0px', threshold: 0 });
  links.forEach((_, heading) => observer.observe(heading));
}
/*
 * Panel panjar biaya perkara: peta radius, saringan, dan daftar desa membaca satu
 * set data yang sama dari DOM. Tanpa JS daftar tetap tampil utuh - semua 135 desa
 * sudah dirender server - jadi panel ini hanya menambah cara mempersempitnya,
 * bukan menjadi satu-satunya cara membacanya.
 *
 * Cincin pada peta radius bukan gambar geografis: ia deret jarak dari kantor
 * pengadilan, karena jarak itulah yang menentukan biaya dalam SK. Mengklik cincin
 * menyalakan saringan zona yang sama dengan chip di daftar.
 */
/*
 * Panggung peta bertab: satu peta tampil, sisanya menunggu di belakang. Perpindahan
 * dianimasikan sebagai geser-fokus - peta lama menyusut ke arah tab asalnya, peta baru
 * masuk dari sisi tab yang dituju - supaya terasa seperti berpindah tempat, bukan
 * memuat ulang.
 *
 * Tanpa JavaScript peta pertama dari server yang tampil (class `is-active` sudah ada di
 * markup), jadi tidak ada panggung kosong.
 */
function setupPanjarStage() {
  const stage = document.querySelector('[data-panjar-stage]');
  if (!stage) return;

  const scenes = Array.from(stage.querySelectorAll('[data-scene]'));
  // tombol pulau ada di luar kotak panggung (di bawah legenda panggung), jadi cari
  // dari wadah panel - bukan dari induk langsung stage
  const scope = stage.closest('[data-panjar]') || document;
  const tabs = Array.from(scope.querySelectorAll('[data-island]'));
  if (scenes.length < 2 || !tabs.length) return;

  let current = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
  if (current < 0) current = 0;

  const wrap = stage.parentElement;
  const mapcol = wrap.parentElement;

  /* Tinggi panggung dikunci CSS; lebarnya harus mengikuti bentuk peta. Tanpa ini
     panggung selalu selebar kolom, sehingga peta ramping (Subi) tampil sebagai garis
     tipis di tengah lautan kosong. Lebar dihitung dari rasio viewBox dan tinggi wadah,
     lalu dibatasi lebar kolom. */
  scenes.forEach((scene, i) => {
    if (i !== current) scene.inert = true;
  });

  const fitStage = (scene) => {
    const svg = scene && scene.querySelector('svg');
    const box = svg && svg.viewBox.baseVal;
    if (!box || !box.width || !box.height) return;
    const ratio = box.width / box.height;
    // tinggi acuan: peta lebar dibatasi lebar kolom, peta ramping dibatasi tinggi ini.
    // Kedua sisi diset eksplisit supaya wadah tidak menyisakan pita kosong di bawah
    // peta lebar (Serasan) atau di samping peta ramping (Subi).
    const ceiling = Math.round(Math.min(560, Math.max(300, mapcol.clientWidth * 0.9)));
    const avail = mapcol.clientWidth;
    const width = Math.min(avail, Math.round(ceiling * ratio));
    const height = Math.round(width / ratio);
    stage.style.setProperty('--stage-ratio', `${box.width} / ${box.height}`);
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
  };

  if (typeof ResizeObserver === 'function') {
    let raf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => fitStage(scenes[current]));
    }).observe(wrap);
  }

  const show = (index, moveFocus) => {
    if (index === current && scenes[index].classList.contains('is-active')) {
      if (moveFocus) tabs[index].focus();
      return;
    }
    const forward = index > current;

    fitStage(scenes[index]);

    scenes.forEach((scene, i) => {
      scene.classList.remove('is-leaving-left', 'is-leaving-right');
      if (i === index) {
        scene.classList.add('is-active');
        scene.removeAttribute('aria-hidden');
        scene.inert = false;
      } else {
        if (i === current) {
          scene.classList.add(forward ? 'is-leaving-left' : 'is-leaving-right');
        }
        scene.classList.remove('is-active');
        scene.setAttribute('aria-hidden', 'true');
        // Titik desa di dalam peta lain masih punya tabindex=0. Tanpa `inert`, Tab
        // membawa fokus ke tombol yang tidak terlihat di peta yang sedang disembunyikan.
        scene.inert = true;
      }
    });

    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });

    const caption = scope.querySelector('[data-stage-caption]');
    if (caption) {
      caption.innerHTML = tabs[index].dataset.caption || '';
    }

    current = index;
    if (moveFocus) tabs[index].focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(index));
    tab.addEventListener('keydown', (event) => {
      let next = null;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      show(next, true);
    });
  });

  // peta pertama sudah aktif dari server, jadi show() akan langsung kembali;
  // lebarnya disetel di sini supaya kotak tidak sempat memakai 13/10 bawaan
  fitStage(scenes[current]);

  show(current);
}

function setupPanjarBoard() {
  document.querySelectorAll('[data-panjar]').forEach((board) => {
    // baris daftar juga membawa data-panjar-zone (untuk saringan), jadi selektor harus
    // dibatasi ke chip legenda. Tanpa ini mengklik satu baris memasang saringan zona
    // sebesar zona baris itu.
    const chips = Array.from(board.querySelectorAll('.panjar-legend-chip[data-panjar-zone]'));
    const dots = Array.from(board.querySelectorAll('[data-panjar-dot]'));
    const rows = Array.from(board.querySelectorAll('[data-panjar-row]'));
    const groups = Array.from(board.querySelectorAll('[data-panjar-group]'));
    const search = board.querySelector('[data-panjar-search]');
    const select = board.querySelector('[data-panjar-select]');
    const reset = board.querySelector('[data-panjar-reset]');
    const count = board.querySelector('[data-panjar-count]');
    const countTotal = board.querySelector('[data-panjar-total]');
    const empty = board.querySelector('[data-panjar-empty]');
    if (!rows.length || !count) return;

    const total = rows.length;
    let zone = null;
    // Penyaring "belum punya titik peta". Delapan desa hanya ada di daftar karena
    // koordinatnya tidak bisa dipastikan; tombol di catatan peta menyaring ke desa-desa
    // itu supaya pembaca bisa menemukannya tanpa membaca daftar 135 baris.
    let unmappedOnly = false;
    const unmappedBtn = board.querySelector('[data-panjar-unmapped]');

    const norm = (value) => (value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const apply = () => {
      const term = norm(search ? search.value.trim() : '');
      const kec = select ? select.value : '';
      let shown = 0;

      rows.forEach((row) => {
        const haystack = norm(row.dataset.panjarName + ' ' + row.dataset.panjarKec);
        const matchText = !term || haystack.indexOf(term) !== -1;
        const matchZone = !zone || row.dataset.panjarZone === zone;
        const matchKec = !kec || row.dataset.panjarKec === kec;
        const matchMapped = !unmappedOnly || row.dataset.panjarMapped === '0';
        const visible = matchText && matchZone && matchKec && matchMapped;
        row.hidden = !visible;
        if (visible) shown += 1;
      });

      // the map follows the same filter: highlighted dots stay, the rest recede
      dots.forEach((dot) => {
        const matchZone = !zone || dot.dataset.zone === zone;
        dot.classList.toggle('is-on', Boolean(zone) && matchZone);
        dot.classList.toggle('is-off', Boolean(zone) && !matchZone);
        // "antar pulau" is the only zone spread across the whole archipelago with no
        // radius figure; a pulse makes those dots findable instead of just recoloured
        dot.classList.toggle('is-pulsing', zone === 'antar' && matchZone);
      });

      // pastikan selalu ada tepat satu titik yang bisa dijangkau Tab per peta, dan
      // bahwa titik itu bukan titik yang sedang dipudarkan saringan zona
      scenes.forEach((scene) => {
        const all = Array.from(scene.querySelectorAll('[data-panjar-dot]'));
        const usable = all.filter((dot) => !dot.classList.contains('is-off'));
        const keep = Math.max(0, usable.findIndex((dot) => dot.tabIndex === 0));
        all.forEach((dot) => { dot.tabIndex = -1; });
        usable.forEach((dot, i) => { dot.tabIndex = i === keep ? 0 : -1; });
      });

      groups.forEach((group) => {
        group.hidden = !Array.from(group.querySelectorAll('[data-panjar-row]'))
          .some((row) => !row.hidden);
      });

      chips.forEach((chip) => {
        chip.setAttribute('aria-pressed',
          String(Boolean(zone) && chip.dataset.panjarZone === zone));
      });

      if (countTotal) countTotal.textContent = String(shown);
      count.hidden = shown === total && !term && !zone && !kec && !unmappedOnly;
      if (empty) empty.hidden = shown !== 0;
      if (reset) reset.hidden = !term && !zone && !kec && !unmappedOnly;
      if (unmappedBtn) unmappedBtn.setAttribute('aria-pressed', String(unmappedOnly));
    };

    const setZone = (next) => {
      zone = zone === next ? null : next;
      apply();
    };

    chips.forEach((chip) => {
      chip.addEventListener('click', () => setZone(chip.dataset.panjarZone));
    });

    const gapNames = board.querySelector('[data-panjar-gap-names]');

    if (unmappedBtn) {
      unmappedBtn.addEventListener('click', () => {
        unmappedOnly = !unmappedOnly;
        apply();
        // Nama kedelapan desa juga dibuka: pembaca yang menyaring ingin tahu desa mana
        // saja, dan daftar itu satu-satunya tempat namanya tertulis lengkap.
        if (gapNames) gapNames.hidden = !unmappedOnly;
        if (unmappedOnly) {
          const first = rows.find((row) => !row.hidden);
          if (first) first.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    // Clicking a dot looks that village up: the point on the map and the row in the
    // list are the same record, so the map becomes a second way to reach it.
    const pickDot = (dot) => {
      if (!search) return;
      zone = null;
      search.value = dot.dataset.desa;
      apply();
      const hit = rows.find((row) => row.dataset.panjarName === dot.dataset.desa
        && !row.hidden);
      if (hit) {
        hit.scrollIntoView({ block: 'nearest' });
        hit.classList.add('is-found');
        window.setTimeout(() => hit.classList.remove('is-found'), 1600);
      }
    };

    // stagger the pulse so the archipelago lights up like a ripple from west to east
    // instead of every dot beating in unison
    dots.forEach((dot, i) => {
      const halo = dot.querySelector('.panjar-halo');
      if (halo) halo.style.animationDelay = ((i % 12) * 90) + 'ms';
    });

    /* Roving tabindex: satu titik per peta masuk urutan Tab, sisanya dijangkau dengan
       panah. Tanpa ini peta Bunguran sendiri menyumbang 38 perhentian Tab sebelum
       kotak pencarian - pengguna keyboard harus menekan Tab puluhan kali untuk melewati
       satu ilustrasi. */
    const scenes = Array.from(new Set(dots.map((dot) => dot.closest('[data-scene]'))));
    const dotsOf = (scene) => Array.from(scene.querySelectorAll('[data-panjar-dot]'))
      .filter((dot) => !dot.classList.contains('is-off'));

    const setRoving = (list, index) => {
      list.forEach((dot, i) => { dot.tabIndex = i === index ? 0 : -1; });
    };

    dots.forEach((dot) => {
      dot.style.cursor = 'pointer';
      dot.addEventListener('click', () => pickDot(dot));

      dot.addEventListener('focus', () => {
        const scene = dot.closest('[data-scene]');
        if (scene) setRoving(dotsOf(scene), dotsOf(scene).indexOf(dot));
      });

      dot.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          pickDot(dot);
          return;
        }

        const scene = dot.closest('[data-scene]');
        if (!scene) return;
        const list = dotsOf(scene);
        if (list.length < 2) return;

        const here = list.indexOf(dot);
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (here + 1) % list.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (here + list.length - 1) % list.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = list.length - 1;
        if (next === null) return;

        event.preventDefault();
        setRoving(list, next);
        list[next].focus();
      });
    });

    if (search) {
      search.addEventListener('input', apply);
      search.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && search.value) {
          event.stopPropagation();
          search.value = '';
          apply();
        }
      });
    }
    // the list is 6 000 px tall inside a fixed box; hide the bottom fade at the end
    const scroller = board.querySelector('.panjar-groups');
    const wrap = board.querySelector('[data-panjar-scroll]');
    if (scroller && wrap) {
      const syncFade = () => {
        const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
        wrap.classList.toggle('is-bottom', atEnd);
      };
      scroller.addEventListener('scroll', syncFade, { passive: true });
      window.addEventListener('resize', syncFade);
      syncFade();
      board.__panjarSyncFade = syncFade;
    }

    if (select) select.addEventListener('change', apply);
    if (reset) {
      reset.addEventListener('click', () => {
        zone = null;
        unmappedOnly = false;
        if (search) search.value = '';
        if (select) select.value = '';
        if (gapNames) gapNames.hidden = true;
        apply();
        if (search) search.focus();
      });
    }

    apply();
  });
}
