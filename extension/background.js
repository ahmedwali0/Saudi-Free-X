// Finds X's current AboutAccountQuery operation ID inside X's own JavaScript bundles.
chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (!msg || msg.type !== "findQueryId") return;
  (async () => {
    const ids = [];
    const re = /queryId:\s*"([A-Za-z0-9_-]{8,})"\s*,\s*operationName:\s*"AboutAccountQuery"/g;
    for (const url of (msg.urls || []).slice(0, 40)) {
      try {
        const txt = await (await fetch(url)).text();
        let m;
        while ((m = re.exec(txt))) if (!ids.includes(m[1])) ids.push(m[1]);
        if (ids.length) break;
      } catch (e) {}
    }
    respond({ ids });
  })();
  return true;
});
