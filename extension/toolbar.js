"use strict";

browser.action.onClicked.addListener(async tab => {
  const tabId = tab.id;
  const openPanel = () => browser.tabs.sendMessage(tabId, "open-marketplace-cleanup");
  let error;

  if (!/^https:\/\/www\.messenger\.com\/marketplace(?:[/?#]|$)/.test(tab.url)) {
    error = "Open messenger.com/marketplace to use Marketplace Chat Cleanup";
  } else {
    try {
      let opened = await openPanel().catch(() => false);
      if (!opened) {
        // Loading a temporary add-on does not inject content scripts into existing tabs.
        const target = { tabId };
        await browser.scripting.insertCSS({ target, files: ["marketplace.css"] });
        await browser.scripting.executeScript({ target, files: ["marketplace.js"] });
        opened = await openPanel();
      }
      if (!opened) throw new Error("The Marketplace panel could not be opened.");
    } catch {
      error = "Could not open Chat Cleanup. Reload Messenger Marketplace and try again.";
    }
  }

  await browser.action.setBadgeText({ tabId, text: error ? "!" : "" });
  await browser.action.setTitle({ tabId, title: error ?? "Open Marketplace Chat Cleanup" });
});
