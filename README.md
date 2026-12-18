# Marketplace Chat Cleanup

A quick, AI-generated Firefox add-on for bulk-deleting chats from the
English-language Messenger Marketplace inbox. It is available as a manually
loaded temporary add-on only.

## Load and use

1. Download and extract the repository ZIP, or clone the repository.
2. In Firefox, open `about:debugging#/runtime/this-firefox`. Click
   **Load Temporary Add-on** and select `extension/manifest.json`.
3. Open [Messenger Marketplace](https://www.messenger.com/marketplace) and click
   **Bulk delete chats**, or open the add-on from Firefox’s **Extensions** menu.
4. Pick chats individually, select every loaded chat with **Select all listed**,
   or use **Select top** for the first 1–20. Click **Delete selected** and confirm.

Keep the tab open during deletion. Scroll Messenger and click **Refresh list**
to find more chats. Firefox removes the add-on when it restarts.

Deletion is permanent. The add-on uses Messenger’s own controls and stops if it
can’t verify a deletion.

Released under [CC0 1.0 Universal](LICENSE).
