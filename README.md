# Marketplace Chat Cleanup

[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](LICENSE)
[![Firefox](https://img.shields.io/badge/Firefox-extension-orange.svg)](https://addons.mozilla.org/)
[![Platform](https://img.shields.io/badge/Platform-Messenger_Marketplace-blue.svg)](https://www.messenger.com/marketplace)

A temporary Firefox extension for bulk-deleting Facebook Messenger
Marketplace chats. It adds a small selection panel to the English-language
Messenger Marketplace inbox so you can select individual chats or batches and
delete them with confirmation.

## Features

- Select Marketplace conversations individually.
- Select all currently loaded chats or the top 1–20 listed chats.
- Delete selected chats one at a time using Messenger's own controls.
- Refresh the panel after scrolling to load and find more chats.
- Stop a batch after the current chat without leaving jobs running.
- Verify each deletion before continuing to the next chat.

## Install as a temporary Firefox add-on

This project is not currently listed on Mozilla Add-ons. Firefox removes
temporary extensions when the browser restarts.

1. [Download this repository](https://github.com/adivardhan1000/facebook-messenger-delete-chat/archive/refs/heads/main.zip),
   then extract the ZIP.
2. In Firefox, open [`about:debugging#/runtime/this-firefox`](about:debugging#/runtime/this-firefox).
3. Click **Load Temporary Add-on**.
4. Select `extension/manifest.json` from the extracted folder.
5. Open [Messenger Marketplace](https://www.messenger.com/marketplace).

## Use

Open the **Bulk delete chats** panel on the Marketplace page, or open the
**Marketplace Chat Cleanup** action from Firefox’s Extensions menu.

- Pick chats individually.
- Use **Select all listed** to choose every loaded chat.
- Use **Top chats** and **Select top** for the first 1–20 listed chats.
- Click **Delete selected**, review the confirmation, and keep the tab open.
- Scroll Messenger and click **Refresh list** to find additional chats.

## Privacy and safety

- The extension runs only on `https://www.messenger.com/marketplace*`.
- It does not collect analytics, track users, or send chat data to a server.
- It changes no account or inbox data until you confirm a deletion.
- Deletion is permanent and the extension is not a recovery or backup tool.
- The extension stops when it cannot verify that Messenger completed a deletion.

Read the source under [`extension/`](extension/) before installing. Messenger
and Facebook interface text or layouts may change, so the add-on may require
updates.

## Troubleshooting

- **Temporary add-on disappeared:** Firefox removed it after a restart. Load
  `extension/manifest.json` again.
- **Panel does not open:** Reload Messenger Marketplace, then reopen the action.
- **No chats are listed:** Scroll the inbox and select **Refresh list**.
- **Deletion cannot be verified:** Close any open menu or dialog, review the
  inbox, and retry.

## Development

No build step or package manager is required. Edit the files in `extension/` and
reload the temporary add-on from `about:debugging`.

Released under [CC0 1.0 Universal](LICENSE).

## Releases

GitHub Actions runs Firefox lint on pull requests, main, and version tags.
To release, update the manifest version, merge to main, then push the matching
tag (for example, `git tag v0.1.4 && git push origin v0.1.4`). The workflow
also picks up an existing tag on main if its extension files match and it
has no GitHub release yet.

The workflow publishes an unsigned ZIP on GitHub, then submits the extension
for public listing on Mozilla Add-ons. Mozilla controls review and signing.
Configure [Mozilla API credentials](https://addons.mozilla.org/en-US/developers/addon/api/key/)
as Actions secrets `AMO_API_KEY` (JWT issuer) and `AMO_API_SECRET` (JWT secret).
If credentials are missing, add them and re-run the failed Mozilla job.
Manual dispatch on main retries submission for the matching tag. Check the
Mozilla dashboard first to avoid resubmitting an accepted version.
