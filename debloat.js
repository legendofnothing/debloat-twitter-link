(() => {
  // regex to match that palantir stuff
  const TRACKED_LINK = /https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/[^\s?#]+\?[^\s#]*/g;

  function removeTracking(text) {
    if (typeof text !== "string") return text;
    return text.replace(TRACKED_LINK, (url) => url.split("?")[0]);
  }

  const clipboard = navigator.clipboard;

  if (clipboard && clipboard.writeText) {
    const originalWriteText = clipboard.writeText.bind(clipboard);

    clipboard.writeText = (text) => originalWriteText(removeTracking(text));
  }

  if (clipboard && clipboard.write && window.ClipboardItem) {
    const originalWrite = clipboard.write.bind(clipboard);

    clipboard.write = async (items) => {
      const cleanedItems = await Promise.all(items.map(cleanClipboardItem));
      return originalWrite(cleanedItems);
    };
  }

  async function cleanClipboardItem(item) {
    if (!item.types.includes("text/plain")) return item;

    const parts = {};
    for (const type of item.types) {
      const blob = await item.getType(type);
      const isText = type === "text/plain" || type === "text/html";

      parts[type] = isText
        ? new Blob([removeTracking(await blob.text())], { type })
        : blob;
    }
    return new ClipboardItem(parts);
  }

  // fallback
  function onCopy(event) {
    const clipboardData = event.clipboardData;

    const original =
      (clipboardData && clipboardData.getData("text/plain")) ||
      String(window.getSelection());
    if (!original) return;

    const cleaned = removeTracking(original);
    if (cleaned === original) return;

    clipboardData.setData("text/plain", cleaned);
    event.preventDefault();
  }

  document.addEventListener("copy", onCopy, true);
})();
