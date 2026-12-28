"use strict";
// The writer previews the same DOM as the public reader. No HTML from the archive.
window.noteStory = (() => {
  function node(parent, name, cls, label) {
    const el = document.createElement(name);
    if (cls) el.className = cls;
    if (label) el.textContent = label;
    parent.append(el);
    return el;
  }
  function external(parent, label, href) {
    const u = new URL(href);
    if (!["https:", "http:"].includes(u.protocol) || u.username || u.password) {
      parent.append(label);
      return;
    }
    const a = node(parent, "a", "", label);
    a.href = u.href;
    a.target = "_blank";
    a.rel = "noreferrer noopener";
  }
  function parts(text) {
    return [...text.trim().matchAll(/[^\n]+(?:\n(?![ \t]*\n)[^\n]+)*/g)].filter((m) => m[0].trim());
  }
  function viewer(images, index, path) {
    const box = node(document.body, "dialog", "photo-view");
    box.setAttribute("aria-label", "随记图片");
    const bar = node(box, "div", "photo-tools");
    const prev = node(bar, "button", "", "上一张"),
      count = node(bar, "span"),
      next = node(bar, "button", "", "下一张"),
      original = node(bar, "a", "", "原图"),
      close = node(bar, "button", "", "关闭");
    count.setAttribute("aria-live", "polite");
    original.target = "_blank";
    original.rel = "noopener noreferrer";
    const stage = node(box, "div", "photo-stage"),
      img = node(stage, "img");
    img.referrerPolicy = "no-referrer";
    function change(step) {
      index = (index + step + images.length) % images.length;
      img.src = original.href = path + images[index].hash;
      img.alt = images[index].cover ? "视频封面" : "随记配图 " + (index + 1);
      count.textContent = index + 1 + " / " + images.length;
      stage.scrollTo(0, 0);
    }
    if (images.length === 1) {
      prev.hidden = next.hidden = true;
    }
    prev.onclick = () => change(-1);
    next.onclick = () => change(1);
    close.onclick = () => box.close();
    box.onclose = () => box.remove();
    box.onkeydown = (e) => {
      if (e.key === "ArrowRight") change(1);
      if (e.key === "ArrowLeft") change(-1);
    };
    let x, y;
    stage.ontouchstart = (e) => {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    };
    stage.ontouchend = (e) => {
      const touch = e.changedTouches[0],
        dx = touch.clientX - x,
        dy = touch.clientY - y;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && window.visualViewport?.scale === 1)
        change(dx > 0 ? -1 : 1);
    };
    change(0);
    box.showModal();
    close.focus();
  }
  function render(card, item, path, compact = false) {
    const h = item.history || { images: item.images, links: [] },
      text = item.text.trim();
    const blocks = parts(text),
      total = blocks.length;
    const pos = (pic) => (pic.after < 0 ? total : Math.min(total, pic.after));
    const images = [...h.images].sort((a, b) => pos(a) - pos(b));
    const content = node(card, "div", "story");
    if (h.by) {
      const via = node(content, "div", "story-by", "转自 ");
      external(via, h.by.name, h.by.url);
    }
    function group(at) {
      const pictures = images.filter((i) => pos(i) === at);
      if (!pictures.length) return;
      const grid = node(content, "div", "story-gallery");
      grid.dataset.count = String(pictures.length);
      for (const pic of pictures) {
        const index = images.indexOf(pic);
        const b = node(grid, "button", "story-photo");
        b.type = "button";
        b.setAttribute("aria-label", "查看第 " + (index + 1) + " 张图，共 " + images.length + " 张");
        const img = node(b, "img");
        img.loading = "lazy";
        img.decoding = "async";
        img.referrerPolicy = "no-referrer";
        img.width = pic.w;
        img.height = pic.h;
        img.alt = pic.cover ? "视频封面" : "随记配图 " + (index + 1);
        img.src = path + pic.hash;
        b.onclick = () => viewer(images, index, path);
        if (pic.cover) node(b, "span", "poster-label", "视频封面");
      }
    }
    group(0);
    let start = 0;
    function body(end) {
      const p = node(content, "p", "note-body");
      let last = start;
      for (const a of h.links) {
        if (a.start < last || a.start + a.text.length > end || !text.startsWith(a.text, a.start)) continue;
        p.append(text.slice(last, a.start));
        external(p, a.text, a.url);
        last = a.start + a.text.length;
      }
      p.append(text.slice(last, end));
      if (
        compact &&
        total &&
        start === 0 &&
        end === text.length &&
        (text.length > 310 || text.split("\n").length > 9)
      ) {
        p.classList.add("story-closed");
        const toggle = node(content, "button", "story-expand", "展开全文");
        toggle.setAttribute("aria-expanded", "false");
        toggle.onclick = () => {
          const closed = p.classList.toggle("story-closed");
          toggle.textContent = closed ? "展开全文" : "收起全文";
          toggle.setAttribute("aria-expanded", String(!closed));
          if (closed && p.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start" });
        };
      }
    }
    for (let i = 1; i <= total; i++) {
      if (i !== total && !images.some((img) => pos(img) === i)) continue;
      const m = blocks[i - 1];
      body(m.index + m[0].length);
      group(i);
      start = blocks[i]?.index;
    }
    if (!item.history) return;
    const foot = node(content, "div", "story-credit");
    external(
      foot,
      images.some((i) => i.cover) ? "在 Telegram 查看原视频" : "Telegram 原帖",
      "https://t.me/kaopubear/" + h.id,
    );
  }
  return { render, parts };
})();
