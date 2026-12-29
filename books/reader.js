(() => {
  const $ = sel => document.querySelector(sel);
  const catalog = $('#catalog'), drawer = $('dialog'), sidebar = $('aside');
  const open = $('#open'), close = $('#close'), entries = $('#entries');
  const input = $('.search input'), results = $('#results');
  const mobile = matchMedia('(max-width: 960px)');
  const articles = Array.from(document.querySelectorAll('article'));
  const links = Array.from(entries.querySelectorAll('a'));
  const resume = $('#resume'), storageKey = 'books.position.' + location.pathname;
  const controls = $('.controls'), progress = $('#progress'), topLink = $('.top');
  let current, height, inset, queued = false, saveTimer;
  function syncCatalog() {
    const group = current.closest('details');
    if (group) group.open = true;
    if (entries.hidden || (mobile.matches && !drawer.open)) return;
    const rect = current.getBoundingClientRect();
    if (rect.top < controls.getBoundingClientRect().bottom ||
        rect.bottom > catalog.getBoundingClientRect().bottom) {
      catalog.scrollTop += rect.top - catalog.getBoundingClientRect().top - catalog.clientHeight * .48;
    }
  }
  function layout() {
    if (drawer.open) drawer.close();
    (mobile.matches ? drawer : sidebar).append(catalog);
    open.hidden = close.hidden = !mobile.matches;
    if (current) syncCatalog();
  }
  layout();
  mobile.addEventListener('change', layout);
  open.addEventListener('click', () => {
    const y = scrollY;
    drawer.showModal();
    if (scrollY !== y) scrollTo(0, y);
    update();
    syncCatalog();
  });
  close.addEventListener('click', () => drawer.close());
  drawer.addEventListener('click', event => {
    if (event.target === drawer && event.clientX > drawer.getBoundingClientRect().right) drawer.close();
  });
  function go(event) {
    const link = event.target.closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (drawer.open) drawer.close();
    if (link.hash) {
      event.preventDefault();
      if (location.hash !== link.hash) location.hash = link.hash;
      else document.getElementById(link.hash.slice(1))?.scrollIntoView();
    }
  }
  catalog.addEventListener('click', go);
  const blocks = articles.map(article => {
    const items = Array.from(article.querySelectorAll('h2,h3,h4,h5,p:not(.part),li,td,th'));
    items.forEach((item, i) => { if (i) item.id = article.id + '~' + i; });
    return items;
  });
  const index = blocks.map(items => items.map(item => item.textContent.toLowerCase()));
  function search() {
    const query = input.value.trim().toLowerCase();
    results.replaceChildren();
    entries.hidden = Boolean(query);
    results.hidden = !query;
    $('[role=status]').textContent = '';
    catalog.scrollTop = 0;
    if (!query) { syncCatalog(); return; }
    let count = 0;
    index.forEach((texts, i) => {
      const j = texts.findIndex(text => text.includes(query));
      if (j < 0) return;
      count++;
      const block = blocks[i][j], text = block.textContent;
      const link = document.createElement('a');
      link.href = '#' + (j ? block.id : articles[i].id);
      link.textContent = blocks[i][0].textContent;
      const pos = texts[j].indexOf(query), end = pos + query.length;
      const snippet = document.createElement('small'), mark = document.createElement('mark');
      mark.textContent = text.slice(pos, end);
      snippet.append((pos > 15 ? '…' : '') + text.slice(Math.max(0, pos - 15), pos), mark,
        text.slice(end, end + 28) + (text.length > end + 28 ? '…' : ''));
      link.append(snippet);
      results.append(link);
    });
    $('[role=status]').textContent = count ? '在 ' + count + ' 篇中找到' : '没有找到，试试更短的关键词。';
  }
  $('.search').hidden = false;
  input.addEventListener('input', search);
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Enter') results.firstElementChild?.click();
    if (event.key === 'Escape' && input.value) { event.preventDefault(); input.value = ''; search(); }
  });
  function save() {
    if (articles[0].getBoundingClientRect().top > inset + 48) return;
    const i = links.indexOf(current);
    if (i < 0) return;
    let closest = articles[i];
    for (const node of blocks[i]) {
      if (node.getBoundingClientRect().top > inset + 32) break;
      if (node.id) closest = node;
    }
    try { localStorage.setItem(storageKey, closest.id); } catch {}
  }
  function update() {
    queued = false;
    const y = scrollY;
    // Test live positions. The long bilingual text can reflow after a hash jump.
    let i = 0, end = articles.length;
    while (end - i > 1) {
      const mid = (i + end) >> 1;
      if (articles[mid].getBoundingClientRect().top <= inset + 48) i = mid;
      else end = mid;
    }
    if (links[i] !== current) {
      current?.removeAttribute('aria-current');
      current = links[i];
      current.setAttribute('aria-current', 'location');
      syncCatalog();
    }
    progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / height)) + ')';
    topLink.hidden = y < 550;
  }
  function measure() {
    height = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    inset = $('header').offsetHeight;
    update();
  }
  try {
    const saved = document.getElementById(localStorage.getItem(storageKey));
    if (saved?.closest('article')) {
      resume.href = '#' + saved.id;
      resume.textContent = '接着读《' + saved.closest('article').querySelector('h2').textContent + '》';
      resume.hidden = false;
    }
  } catch {}
  measure();
  if (location.hash.includes('~')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  new ResizeObserver(measure).observe($('main'));
  addEventListener('resize', measure);
  addEventListener('hashchange', measure);
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(update); }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 450);
  }, { passive: true });
  addEventListener('pagehide', save);
})();
