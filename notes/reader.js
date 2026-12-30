"use strict";
(() => {
  const endpoint = "https://bear-pocket-journal.kaopubear.workers.dev/public/notes";
  const selection = new URLSearchParams(location.search).get("note");
  const list = document.getElementById("note-list"),
    message = document.getElementById("note-state"),
    more = document.getElementById("notes-more");
  const all = document.getElementById("all-notes");
  const sort = new URLSearchParams(location.search).get("sort") === "updated" ? "updated" : "published";
  const sorting = document.getElementById("note-sort");
  if (selection === null && sorting) {
    sorting.hidden = false;
    sorting.querySelector('[data-mode="' + sort + '"]').setAttribute("aria-current", "page");
  } else if (sort === "updated") all.href = "?sort=updated";
  const dates = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  function add(parent, tag, text, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  // Preserve the original text, inline links and single line breaks. A blank line
  // separates paragraphs without using up a whole line of the collapsed preview.
  function spaceParagraphs(body) {
    for (const child of [...body.childNodes]) {
      if (child.nodeType !== Node.TEXT_NODE) continue;
      const parts = child.data.split(/(\r?\n(?:[ \t]*\r?\n)+)/);
      if (parts.length === 1) continue;
      const fragment = document.createDocumentFragment();
      parts.forEach((part, i) => {
        if (i % 2) add(fragment, "span", part, "note-gap");
        else fragment.append(part);
      });
      child.replaceWith(fragment);
    }
  }
  function article(entry) {
    const card = document.createElement("article");
    card.className = "note";
    const link = add(card, "a");
    link.href = "?note=" + encodeURIComponent(entry.id) + (sort === "updated" ? "&sort=updated" : "");
    link.title = "这条随记的链接";
    const time = add(link, "time", dates.format(entry.published));
    time.dateTime = new Date(entry.published).toISOString();
    if (entry.updated !== entry.published) {
      const edit = add(card, "small", "更新于 " + dates.format(entry.updated));
      edit.className = "note-updated";
    }
    if ((entry.history || entry.images?.length) && window.noteStory)
      window.noteStory.render(
        card,
        entry,
        new URL("/public/picture/" + entry.id + "/", endpoint).href,
        selection === null,
      );
    else if (entry.text) add(card, "p", entry.text, "note-body");
    card.querySelectorAll(".note-body").forEach(spaceParagraphs);
    if (entry.url || entry.summary) {
      const ref = add(card, "div", "", "note-reference");
      if (entry.url) {
        const u = new URL(entry.url);
        if (u.protocol !== "https:" || u.username || u.password) throw Error();
        const a = add(ref, "a", entry.source || u.hostname, "note-source");
        a.href = u.href;
        a.rel = "noopener noreferrer";
        a.target = "_blank";
      }
      if (entry.summary) {
        const p = add(ref, "p");
        add(p, "span", entry.kind);
        p.append(document.createTextNode(entry.summary));
      }
    }
    return card;
  }
  let next = null,
    generation = 0;
  all.hidden = selection === null;
  if (selection !== null) document.getElementById("notebook").classList.add("single-note");
  async function load(append = false) {
    const n = ++generation;
    const url = new URL(endpoint);
    if (selection !== null) url.searchParams.set("id", selection);
    if (selection === null && sort === "updated") url.searchParams.set("sort", sort);
    if (append && next) url.searchParams.set("before", next);
    if (!append) {
      list.replaceChildren();
      next = null;
    }
    more.hidden = true;
    message.textContent = "正在读取随记…";
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 12000);
    try {
      const res = await fetch(url, {
        signal: abort.signal,
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        redirect: "error",
      });
      if (n !== generation) return;
      if (res.status === 404 && selection !== null) {
        message.textContent = "这条随记已撤回或不存在。";
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      if (n !== generation) return;
      const seen = new Set([...list.children].map((c) => c.dataset.slug));
      for (const item of data.items) {
        if (seen.has(item.id)) continue;
        const card = article(item);
        card.dataset.slug = item.id;
        list.append(card);
        seen.add(item.id);
      }
      next = data.next;
      message.textContent = list.childElementCount ? "" : "还没有公开的随记。";
      more.textContent = sort === "updated" ? "查看更多更新" : "更早的随记";
      more.hidden = !next;
    } catch {
      if (n !== generation) return;
      message.textContent = "暂时无法读取随记，请稍后再试。";
      more.textContent = "重新加载";
      more.hidden = false;
    } finally {
      clearTimeout(timer);
    }
  }
  more.onclick = () => load(!!next);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) load();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) load();
  });
  load();
})();
