(() => {
  "use strict";

  const inbox = '[role="grid"][aria-label="Chats"]';
  const threadLink = 'a[href^="/marketplace/t/"]';
  const optionsPrefix = "More options for ";
  const optionsButton = `[role="button"][aria-label^="${optionsPrefix}"]`;
  const dialogSelector = '[role="dialog"], [role="alertdialog"]';

  function inMarketplace() {
    return location.origin === "https://www.messenger.com"
      && /^\/marketplace(?:\/|$)/.test(location.pathname);
  }

  if (!inMarketplace() || globalThis.marketplaceCleanupLoaded) return;
  globalThis.marketplaceCleanupLoaded = true;

  function rendered(element) {
    return Boolean(element?.getClientRects().length);
  }

  function visibleMatches(root, selector) {
    return [...root.querySelectorAll(selector)].filter(rendered);
  }

  function inboxGrid() {
    const grids = visibleMatches(document, inbox);
    return grids.length === 1 ? grids[0] : null;
  }

  function readThreads(grid) {
    const threads = new Map();
    for (const link of visibleMatches(grid, threadLink)) {
      const path = new URL(link.href).pathname;
      const id = /^\/marketplace\/t\/(\d+)\/?$/.exec(path)?.[1];
      const row = link.closest('[role="row"]');
      const options = row?.querySelector(optionsButton);
      if (id && options) {
        const name = options.getAttribute("aria-label").slice(optionsPrefix.length);
        threads.set(id, { name, options });
      }
    }
    return threads;
  }

  async function waitFor(check, message) {
    const deadline = performance.now() + 8000;
    do {
      if (!inMarketplace()) throw new Error("The tab left Messenger Marketplace.");
      const result = check();
      if (result) return result;
      await new Promise(resolve => setTimeout(resolve, 100));
    } while (performance.now() < deadline);
    throw new Error(message);
  }

  async function deleteThread(id) {
    const grid = inboxGrid();
    const thread = grid && readThreads(grid).get(id);
    if (!inMarketplace() || !thread) {
      throw new Error("The selected conversation is no longer in the Marketplace list.");
    }
    if (visibleMatches(document, `[role="menu"], ${dialogSelector}`).length) {
      throw new Error("Close the open Messenger menu or dialog and try again.");
    }

    thread.options.scrollIntoView({ block: "nearest" });
    thread.options.click();
    const deleteItem = await waitFor(() => {
      if (!thread.options.isConnected || thread.options.getAttribute("aria-expanded") !== "true") {
        return null;
      }
      const menus = visibleMatches(document, '[role="menu"]');
      if (menus.length !== 1) return null;
      const items = visibleMatches(menus[0], '[role="menuitem"]')
        .filter(item => item.innerText.trim() === "Delete chat");
      return items.length === 1 ? items[0] : null;
    }, "Messenger’s Delete chat menu item could not be verified.");
    deleteItem.click();

    const confirm = await waitFor(() => {
      const dialogs = visibleMatches(document, dialogSelector);
      if (dialogs.length !== 1) return null;
      const headings = visibleMatches(dialogs[0], 'h1, h2, h3, [role="heading"]');
      if (!headings.some(heading => heading.innerText.trim() === "Delete chat")) return null;
      const buttons = visibleMatches(dialogs[0], 'button, [role="button"]')
        .filter(button => button.innerText.trim() === "Delete Chat"
          && button.getAttribute("aria-disabled") !== "true" && !button.disabled);
      return buttons.length === 1 ? buttons[0] : null;
    }, "Messenger’s delete confirmation could not be verified.");
    confirm.click();

    let missingSince;
    await waitFor(() => {
      const currentGrid = inboxGrid();
      const present = currentGrid && visibleMatches(currentGrid, threadLink)
        .some(link => new URL(link.href).pathname.replace(/\/$/, "") === `/marketplace/t/${id}`);
      if (!currentGrid || present || visibleMatches(document, dialogSelector).length) {
        missingSince = undefined;
        return false;
      }
      missingSince ??= performance.now();
      return performance.now() - missingSince >= 300;
    }, "Messenger did not confirm that the chat disappeared. Check the inbox before retrying.");
  }

  function make(tag, text, parent) {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  }

  function button(text, parent) {
    const element = make("button", text, parent);
    element.type = "button";
    return element;
  }

  document.getElementById("marketplace-chat-cleanup")?.remove();
  const widget = make("div", "", document.body);
  widget.id = "marketplace-chat-cleanup";
  const launcher = button("Bulk delete chats", widget);
  launcher.setAttribute("aria-expanded", "false");
  const panel = make("section", "", widget);
  panel.hidden = true;
  const heading = make("h2", "Delete Marketplace chats", panel);
  heading.id = "marketplace-chat-cleanup-title";
  panel.setAttribute("aria-labelledby", heading.id);
  const list = make("div", "", panel);
  list.className = "marketplace-chat-list";
  const controls = make("div", "", panel);
  controls.className = "marketplace-chat-controls";
  const selectAll = button("Select all listed", controls);
  const topLabel = make("label", "Top chats", controls);
  const topCount = make("input", "", topLabel);
  topCount.type = "number";
  topCount.min = "1";
  topCount.step = "1";
  topCount.required = true;
  const selectTop = button("Select top", controls);
  const refresh = button("Refresh list", controls);
  const start = button("Delete selected", controls);
  const stop = button("Stop after current chat", controls);
  stop.hidden = true;
  const status = make("p", "", panel);
  status.setAttribute("role", "status");

  let checkboxes = [];
  let running = false;
  let stopRequested = false;

  function updateControls() {
    const selected = checkboxes.filter(box => box.checked).length;
    start.disabled = running || selected === 0;
    start.textContent = selected ? `Delete ${selected} selected` : "Delete selected";
    selectAll.disabled = running || !checkboxes.length;
    selectAll.textContent = selected === checkboxes.length && selected > 0
      ? "Clear selection" : "Select all listed";
    topCount.disabled = running || !checkboxes.length;
    selectTop.disabled = topCount.disabled || !topCount.validity.valid;
    refresh.disabled = running;
    stop.hidden = !running;
    stop.disabled = stopRequested;
    for (const box of checkboxes) box.disabled = running;
  }

  function refreshList() {
    list.replaceChildren();
    const grid = inboxGrid();
    checkboxes = [...(grid ? readThreads(grid) : [])].map(([id, thread]) => {
      const label = make("label", "", list);
      const box = document.createElement("input");
      box.type = "checkbox";
      box.value = id;
      label.append(box);
      make("span", thread.name, label);
      box.addEventListener("change", updateControls);
      return box;
    });
    const topLimit = Math.min(20, checkboxes.length);
    const preferredCount = topCount.validity.valid ? topCount.valueAsNumber : topLimit;
    topCount.max = String(topLimit);
    topCount.value = topLimit ? String(Math.min(preferredCount, topLimit)) : "";
    updateControls();
    status.textContent = checkboxes.length
      ? `${checkboxes.length} chats listed. Scroll the Messenger inbox and refresh to show more.`
      : "No Marketplace chats are currently listed.";
  }

  function showPanel(show) {
    if (show && !inMarketplace()) return false;
    if (show && panel.hidden && !running) refreshList();
    panel.hidden = !show;
    launcher.setAttribute("aria-expanded", String(show));
    return true;
  }

  launcher.addEventListener("click", () => showPanel(panel.hidden));
  browser.runtime.onMessage.addListener(message => {
    if (message === "open-marketplace-cleanup") {
      return Promise.resolve(showPanel(true));
    }
  });
  refresh.addEventListener("click", refreshList);
  selectAll.addEventListener("click", () => {
    const select = checkboxes.some(box => !box.checked);
    for (const box of checkboxes) box.checked = select;
    updateControls();
  });
  topCount.addEventListener("input", updateControls);
  selectTop.addEventListener("click", () => {
    if (selectTop.disabled) return;
    const count = topCount.valueAsNumber;
    checkboxes.forEach((box, index) => { box.checked = index < count; });
    updateControls();
  });
  stop.addEventListener("click", () => {
    stopRequested = true;
    updateControls();
  });
  start.addEventListener("click", async () => {
    if (running || !inMarketplace()) return;
    const selected = checkboxes.filter(box => box.checked).map(box => box.value);
    const noun = selected.length === 1 ? "chat" : "chats";
    if (!selected.length || !window.confirm(`Permanently delete ${selected.length} Marketplace ${noun}?`)) {
      return;
    }

    running = true;
    stopRequested = false;
    updateControls();
    let deleted = 0;
    let error;
    try {
      for (const id of selected) {
        if (deleted > 0 && !stopRequested) {
          const pauseMs = 20 + Math.floor(Math.random() * 61);
          await new Promise(resolve => setTimeout(resolve, pauseMs));
        }
        if (stopRequested) break;
        status.textContent = `Deleting chat ${deleted + 1} of ${selected.length}…`;
        await deleteThread(id);
        deleted++;
      }
    } catch (failure) {
      error = failure.message;
    } finally {
      running = false;
      stopRequested = false;
      refreshList();
    }
    const tally = `Deleted ${deleted} of ${selected.length} selected ${noun}.`;
    status.textContent = error ? `${tally} ${error}` : tally;
  });

  // Messenger can switch inboxes without reloading the document.
  function updateLocation() {
    widget.hidden = !inMarketplace();
    if (widget.hidden && !running) showPanel(false);
  }
  window.navigation?.addEventListener("currententrychange", updateLocation);
})();
