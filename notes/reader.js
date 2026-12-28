"use strict";
(() => {
  const endpoint = "https://bear-pocket-journal.kaopubear.workers.dev/public/notes";
  const selection = new URLSearchParams(location.search).get("note");
  const list = document.getElementById("note-list"),
    message = document.getElementById("note-state"),
    more = document.getElementById("notes-more");
  const all = document.getElementById("all-notes");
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
  function article(entry) {
    const card = document.createElement("article");
    card.className = "note";
    const link = add(card, "a");
    link.href = "?note=" + encodeURIComponent(entry.id);
    link.title = "这条随记的链接";
    const time = add(link, "time", dates.format(entry.published));
    time.dateTime = new Date(entry.published).toISOString();
    if (entry.updated !== entry.published) add(card, "small", "已编辑");
    if (entry.text) add(card, "p", entry.text, "note-body");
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
  async function load(append = false) {
    const n = ++generation;
    const url = new URL(endpoint);
    if (selection !== null) url.searchParams.set("id", selection);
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
      list.append(...data.items.map(article));
      next = data.next;
      message.textContent = list.childElementCount ? "" : "还没有公开的随记。";
      more.textContent = "更早的随记";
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
