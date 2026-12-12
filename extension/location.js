// Looks up X's "Account based in" value (About this account) for each handle,
// using the user's own logged-in session. Paced + cached to avoid X rate limits.
var XNSLoc = (function () {
  const BEARER = "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA";
  // Known operation IDs (X rotates them; we also sniff the live one from the page and from X's JS)
  const FALLBACK_IDS = ["zs_jFPFT78rBpXv9Z3U2YQ", "XRqGa7EeokUU5kppkh13EA", "zUnx-DLN9dkwOkNhTLySjg", "TzOG2twZEfhr9KmClvVVqA"];
  const CACHE_KEY = "xnsLocCache";
  const TTL_FOUND = 30 * 24 * 3600e3;   // country found: 30 days
  const TTL_EMPTY = 2 * 24 * 3600e3;    // X shows no country: 2 days
  const GAP_MS = 3000;                  // one lookup every 3 s
  const COOLDOWN_429 = 5 * 60e3;        // rate-limited: wait 5 min

  let cache = {};          // handle -> {c: "Saudi Arabia" | "", t: timestamp}
  let loaded = false;
  const queue = [];        // handles waiting, newest first
  const queued = new Set();
  const listeners = [];
  let busy = false, cooldownUntil = 0, preferredId = null, scannedBundles = false, bundleIds = [];
  let saveTimer = null;
  const stats = { lookups: 0, errors: 0, status: "جاهز" };

  function load() {
    return new Promise(res => chrome.storage.local.get({ [CACHE_KEY]: {} }, s => {
      cache = s[CACHE_KEY] || {}; loaded = true; res();
    }));
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const keys = Object.keys(cache);
      if (keys.length > 8000) { // trim oldest
        keys.sort((a, b) => cache[a].t - cache[b].t).slice(0, keys.length - 8000).forEach(k => delete cache[k]);
      }
      try { chrome.storage.local.set({ [CACHE_KEY]: cache, xnsLocStats: Object.assign({ cached: Object.keys(cache).length, cooldownUntil }, stats) }); } catch (e) {}
    }, 1500);
  }

  function fresh(e) { return e && Date.now() - e.t < (e.c ? TTL_FOUND : TTL_EMPTY); }

  // returns country string, "" (X shows none), or undefined (unknown yet → queued)
  function get(handle) {
    handle = handle.toLowerCase();
    const e = cache[handle];
    if (fresh(e)) return e.c;
    if (!queued.has(handle)) { queued.add(handle); queue.unshift(handle); }
    pump();
    return undefined;
  }

  function onResult(fn) { listeners.push(fn); }

  function csrf() { const m = document.cookie.match(/(?:^|;\s*)ct0=([^;]+)/); return m ? m[1] : null; }

  function observedIds() {
    const ids = [];
    try {
      for (const en of performance.getEntriesByType("resource")) {
        const m = String(en.name).match(/\/i\/api\/graphql\/([A-Za-z0-9_-]{8,})\/AboutAccountQuery/);
        if (m && !ids.includes(m[1])) ids.push(m[1]);
      }
    } catch (e) {}
    return ids;
  }

  async function scanBundles() {
    if (scannedBundles) return;
    scannedBundles = true;
    const urls = new Set();
    document.querySelectorAll("script[src]").forEach(s => urls.add(s.src));
    try { performance.getEntriesByType("resource").forEach(en => { if (/\.js(\?|$)/.test(en.name) && /twimg\.com/.test(en.name)) urls.add(en.name); }); } catch (e) {}
    try {
      const r = await chrome.runtime.sendMessage({ type: "findQueryId", urls: [...urls].filter(u => /twimg\.com/.test(u)) });
      if (r && r.ids) bundleIds = r.ids;
    } catch (e) {}
  }

  function candidates() {
    return [...new Set([preferredId, ...observedIds(), ...bundleIds, ...FALLBACK_IDS].filter(Boolean))];
  }

  function extract(body) {
    const r = body && body.data && body.data.user_result_by_screen_name && body.data.user_result_by_screen_name.result;
    const a = r && r.about_profile;
    return (a && typeof a.account_based_in === "string") ? a.account_based_in : "";
  }

  async function lookup(handle) {
    const token = csrf();
    if (!token) { stats.status = "لازم تكون عامل تسجيل دخول"; return { retry: true }; }
    const headers = { authorization: "Bearer " + BEARER, "x-csrf-token": token, "x-twitter-auth-type": "OAuth2Session", "x-twitter-active-user": "yes" };
    const params = new URLSearchParams({ variables: JSON.stringify({ screenName: handle }) });
    let tried = candidates();
    for (let pass = 0; pass < 2; pass++) {
      for (const id of tried) {
        let res;
        try { res = await fetch("/i/api/graphql/" + id + "/AboutAccountQuery?" + params, { headers, credentials: "include" }); }
        catch (e) { return { retry: true }; }
        if (res.status === 429) { cooldownUntil = Date.now() + COOLDOWN_429; stats.status = "X طلب تهدئة — هكمّل بعد 5 دقايق"; return { retry: true }; }
        if (res.status === 400 || res.status === 404) continue; // rotated ID
        if (!res.ok) { cooldownUntil = Date.now() + 30e3; return { retry: true }; }
        const body = await res.json().catch(() => null);
        if (body && body.errors && !body.data) continue;
        preferredId = id;
        stats.status = "شغّال";
        return { value: extract(body) };
      }
      if (pass === 0) { await scanBundles(); const more = candidates().filter(i => !tried.includes(i)); if (!more.length) break; tried = more; }
    }
    stats.status = "مش لاقي رقم الاستعلام الحالي من X — افتح بروفايل أي حد واضغط على تاريخ الانضمام مرة";
    scannedBundles = false; // look again next time (new X chunks may have loaded)
    cooldownUntil = Date.now() + 60e3;
    return { retry: true };
  }

  async function pump() {
    if (busy || !loaded) return;
    busy = true;
    while (queue.length) {
      const wait = cooldownUntil - Date.now();
      if (wait > 0) { save(); await new Promise(r => setTimeout(r, wait)); continue; }
      if (document.hidden) { await new Promise(r => setTimeout(r, 2000)); continue; }
      const handle = queue.shift();
      const r = await lookup(handle);
      if (r.retry) { queue.push(handle); }
      else {
        queued.delete(handle);
        cache[handle] = { c: r.value, t: Date.now() };
        stats.lookups++;
        listeners.forEach(fn => fn(handle, r.value));
      }
      if (queue.length > 300) queue.splice(300).forEach(h => queued.delete(h)); // drop stale off-screen ones
      save();
      await new Promise(r => setTimeout(r, GAP_MS));
    }
    busy = false;
  }

  function clearCache() { cache = {}; chrome.storage.local.remove(CACHE_KEY); }

  return { load, get, onResult, clearCache, pump };
})();
