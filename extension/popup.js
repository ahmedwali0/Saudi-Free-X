const $ = id => document.getElementById(id);
const lines = t => t.split("\n").map(s => s.trim()).filter(Boolean);
const checks = ["enabled", "useLocation", "hidePending", "useKeywords", "hideTrends"];
const lists = ["countries", "custom", "strong", "weak"];

chrome.storage.sync.get(XNS.DEFAULTS, s => {
  checks.forEach(k => ($(k).checked = s[k]));
  lists.forEach(k => ($(k).value = (s[k] || []).join("\n")));
  $("mode").value = s.mode;
  $("threshold").value = s.threshold;
});

function refreshStats() {
  chrome.storage.local.get({ hiddenCount: 0, xnsLocStats: null }, s => {
    $("count").textContent = s.hiddenCount;
    const st = s.xnsLocStats;
    if (st) {
      $("cached").textContent = st.cached;
      const wait = Math.ceil((st.cooldownUntil - Date.now()) / 60000);
      $("status").textContent = wait > 0 ? "مستني " + wait + " دقيقة (حد X للطلبات)" : st.status;
    }
  });
}
refreshStats();
setInterval(refreshStats, 2000);

$("save").onclick = () => {
  const data = {};
  checks.forEach(k => (data[k] = $(k).checked));
  lists.forEach(k => (data[k] = lines($(k).value)));
  data.mode = $("mode").value;
  data.threshold = Math.max(1, parseInt($("threshold").value, 10) || 2);
  chrome.storage.sync.set(data, () => {
    $("saved").textContent = "اتحفظ ✓";
    setTimeout(() => ($("saved").textContent = ""), 1500);
  });
};

$("clear").onclick = () => {
  chrome.storage.local.set({ xnsClearCache: Date.now(), hiddenCount: 0 }, refreshStats);
};
