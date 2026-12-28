(() => {
  const field = document.querySelector('input[type=search]');
  const status = document.getElementById('status');
  const matches = document.getElementById('matches');
  const index = fetch(document.currentScript.dataset.index).then(r => {
    if (!r.ok) throw new Error();
    return r.json();
  }).catch(() => null);
  const normalize = value => value.toLowerCase().normalize('NFKC');
  async function show() {
    const data = await index;
    const q = normalize(field.value.trim());
    matches.replaceChildren();
    if (!data) {status.textContent = '暂时无法读取搜索索引，请刷新或浏览归档。';return;}
    if (!q) {status.textContent = '输入标题、标签或正文中的关键词。';return;}
    const hits = data.filter(p => q.split(/\s+/).every(w => normalize([p.title,...(p.tags || []),p.text].join(' ')).includes(w)));
    status.textContent = hits.length ? '找到 '+hits.length+' 篇文章' : '没有找到相关文章，换个关键词试试。';
    for (const p of hits) {
      const article = document.createElement('article');
      article.className = 'summary';
      const heading = document.createElement('h2');
      const link = document.createElement('a');
      link.href = p.url;
      link.textContent = p.title+(p.draft?'　〔草稿〕':'');
      heading.append(link);
      const snippet = document.createElement('p');
      const start = Math.max(0,normalize(p.text).indexOf(q)-26);
      snippet.textContent = (start?'…':'')+p.text.slice(start,start+125)+(p.text.length>start+125?'…':'');
      const time = document.createElement('time');
      time.textContent=p.date;
      article.append(heading,snippet,time);
      matches.append(article);
    }
  }
  field.value = new URLSearchParams(location.search).get('q') || '';
  field.addEventListener('input',show);
  if (!field.value) field.focus();
  show();
})();
