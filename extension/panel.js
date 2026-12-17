const el = (s) => document.querySelector(s);
el("#read").onclick = async () => {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        title: document.title,
        text: getSelection().toString().slice(0, 1300),
        source: location.origin,
      }),
    });
    el("#title").value = result.title.slice(0, 180);
    el("#excerpt").value = result.source + "\n" + result.text;
    el("p[role]").textContent = result.text
      ? "Review your selection."
      : "No text selected. Only the page title and origin were captured.";
  } catch {
    el("p[role]").textContent =
      "Open a regular web page and click the toolbar icon again to grant access.";
  }
};
el("#open").onclick = () => {
  const data = { title: el("#title").value, notes: el("#excerpt").value };
  chrome.tabs.create({
    url:
      "http://127.0.0.1:4178/#capture/" +
      encodeURIComponent(JSON.stringify(data)),
  });
};
