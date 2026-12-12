(function () {
  let settings = Object.assign({}, XNS.DEFAULTS);
  let hiddenCount = 0;

  function load(cb) {
    chrome.storage.sync.get(XNS.DEFAULTS, s => { settings = s; cb && cb(); });
  }

  function authorHandle(article) {
    const box = article.querySelector('[data-testid="User-Name"]');
    if (!box) return null;
    for (const a of box.querySelectorAll('a[href^="/"]')) {
      const m = a.getAttribute("href").match(/^\/([A-Za-z0-9_]{1,15})$/);
      if (m) return m[1];
    }
    return null;
  }

  function tweetText(article) {
    const parts = [];
    article.querySelectorAll('[data-testid="User-Name"], [data-testid="tweetText"], [data-testid="card.wrapper"]')
      .forEach(el => parts.push(el.innerText || el.textContent || ""));
    article.querySelectorAll('[data-testid="User-Name"] img[alt]').forEach(img => parts.push(img.alt));
    return parts.join(" \n ");
  }

  function restore(cell) {
    cell.classList.remove("xns-hidden", "xns-collapsed", "xns-pending");
    cell.querySelectorAll(":scope > .xns-bar").forEach(b => b.remove());
    delete cell.dataset.xnsHidden;
    delete cell.dataset.xnsPending;
  }

  function hide(cell, reason) {
    if (cell.dataset.xnsHidden) return;
    cell.classList.remove("xns-pending");
    delete cell.dataset.xnsPending;
    cell.dataset.xnsHidden = "1";
    hiddenCount++;
    try { chrome.storage.local.set({ hiddenCount }); } catch (e) {}
    if (settings.mode === "collapse") {
      // keep the cell (X positions cells itself) and swap its content for a small bar
      cell.classList.add("xns-collapsed");
      const bar = document.createElement("div");
      bar.className = "xns-bar";
      bar.dir = "rtl";
      bar.textContent = "🚫 تغريدة مخفية (" + reason + ") — اضغط للعرض";
      bar.addEventListener("click", e => {
        e.preventDefault(); e.stopPropagation();
        cell.dataset.xnsShown = "1"; restore(cell);
      }, true);
      cell.appendChild(bar);
    } else {
      cell.classList.add("xns-hidden");
    }
  }

  function decide(cell, article) {
    if (cell.dataset.xnsShown || cell.dataset.xnsHidden) return;
    const handle = authorHandle(article);
    if (handle) cell.dataset.xnsHandle = handle.toLowerCase();

    if (settings.useLocation && handle) {
      const c = XNSLoc.get(handle);
      if (c && XNS.countryMatch(c, settings.countries)) return hide(cell, "الحساب من " + c);
      if (c === undefined && settings.hidePending) {
        cell.dataset.xnsPending = "1";
        cell.classList.add("xns-pending");
      } else if (cell.dataset.xnsPending) {
        restore(cell);
      }
    }
    if (settings.useKeywords) {
      const reason = XNS.check(tweetText(article), settings);
      if (reason) hide(cell, reason);
    }
  }

  function scan() {
    if (!settings.enabled) return;
    document.querySelectorAll('article[data-testid="tweet"]').forEach(article => {
      const cell = article.closest('[data-testid="cellInnerDiv"]') || article;
      const key = (authorHandle(article) || "") + ":" + (article.textContent || "").length;
      if (cell.dataset.xnsChecked === key) return;
      cell.dataset.xnsChecked = key;
      decide(cell, article);
    });
    if (settings.hideTrends && settings.useKeywords) {
      document.querySelectorAll('[data-testid="trend"]').forEach(tr => {
        if (tr.dataset.xnsHidden) return;
        if (XNS.check(tr.innerText || tr.textContent, settings)) { tr.dataset.xnsHidden = "1"; tr.classList.add("xns-hidden"); }
      });
    }
  }

  // when a country arrives, re-check every visible tweet from that account
  XNSLoc.onResult(handle => {
    document.querySelectorAll('[data-xns-handle="' + handle + '"]').forEach(cell => {
      const article = cell.querySelector('article[data-testid="tweet"]') || cell;
      decide(cell, article);
    });
  });

  function resetAll() {
    document.querySelectorAll("[data-xns-hidden], [data-xns-pending]").forEach(restore);
    document.querySelectorAll("[data-xns-checked]").forEach(el => delete el.dataset.xnsChecked);
    document.querySelectorAll(".xns-bar").forEach(b => b.remove());
    document.querySelectorAll(".xns-hidden").forEach(el => el.classList.remove("xns-hidden"));
    hiddenCount = 0;
    scan();
  }

  let pending = false;
  const obs = new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; scan(); });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync") load(resetAll);
    if (area === "local" && changes.xnsClearCache) { XNSLoc.clearCache(); resetAll(); }
  });

  load(async () => {
    await XNSLoc.load();
    scan();
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
