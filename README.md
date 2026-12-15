# HA Device Notebook

**Alpha preview — v0.1.1. Device Notes card confirmed working on desktop and mobile by the maintainer. Persistence and Marketplace installation still need explicit verification.**

Add persistent device notes directly to the native Home Assistant device information page. Record battery changes, pairing instructions, installation locations, maintenance details, and troubleshooting tips without creating helpers or editing core files.

## Features

- Always-visible Device Notes card below Activity (or at the end of the last column if Activity is unavailable).
- Pencil button, multiline editing, Save and Cancel.
- Independent notes per device ID, with basic Markdown and last-modified timestamps.
- Local persistent storage, administrator-only read/write access, and conflicting-edit detection.
- Native theme colors; no external services or dependencies.

## Compatibility

Initial target: Home Assistant OS, Core 2026.12.2, frontend 20261125.5. The frontend card uses internal DOM structures; later releases may require adjustments. Live testing is required before stable release.

<!-- ha-marketplace:exclude-start -->
## Install from Home Assistant Marketplace

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=jnksr2004&repository=ha-device-notebook&category=integration)

For Home Assistant 2026.11 and later, the built-in Marketplace replaces HACS. Open the badge above, or go to **Settings > Marketplace > Add from link** and enter `jnksr2004/ha-device-notebook`. Connect GitHub in Home Assistant if prompted, select Integration if asked, and open the repository page. Select Install, then restart Core if requested. If you already installed manually, back up first and keep the existing integration entry and note storage; use Install if offered. Do not delete notes to migrate. If the Marketplace refuses to adopt the manual installation, report the exact message before removing any files.

The repository is not yet in the default catalog; this is a custom repository installation test. The default branch contains the working alpha. A versioned GitHub release and passing distribution checks are still required before catalog submission.

## Manual installation

1. Make a configuration backup.
2. Download the repository using **Code > Download ZIP**. Extract it and copy `custom_components/device_notebook` into `/config/custom_components/` (some add-ons use `/homeassistant`). Confirm `/config/custom_components/device_notebook/manifest.json` exists.
3. Restart Home Assistant Core.
4. Open **Settings > Devices & services > Add integration**, search for **Device Notebook**, and submit the setup form.
5. Hard-refresh your browser (Ctrl+Shift+R on Windows).
6. Open a device from Settings > Devices & services > Devices. Find Device Notes below Activity; click the pencil, enter a note and save. Save an empty note to clear it.

Manual installation remains available as a fallback.
<!-- ha-marketplace:exclude-end -->


## Troubleshooting

If the integration is missing, verify the directory and restart Core. Check Settings > System > Logs for `device_notebook`. If the integration loads but the card is missing, use an admin account, hard-refresh, and open a device page (not an entity dialog). F12 > Console should show `[Device Notebook] 0.1.1 loaded`. The Network tab should show `/device_notebook/device-notebook.js?v=0.1.1` loading successfully. Enable Verbose messages in the console to see attachment status, such as `Waiting for native device page` or `Device Notes card attached`.

Report errors using the issue tracker, but remove private URLs, device identifiers, access tokens and notes from logs or screenshots.

## Storage and privacy

Notes are stored in `/config/.storage/device_notebook.notes`, keyed by internal device ID. Renaming a device retains its notes; removing and re-pairing may produce a different ID. Notes are shared by HA administrators. Storage is local, not encrypted; do not store secrets. Include configuration in backups. Unsaved edits are discarded on navigation. Basic Markdown supports headings, lists, bold, italic, inline code and HTTP(S) links; HTML is treated as text. The limit is 20,000 characters per note.

## Remove or roll back

Remove the integration from Settings > Devices & services, restart Core, and hard-refresh browsers. Delete the integration directory and restart Core again to remove its code. Stored notes remain for reinstalling. To erase notes deliberately, back up first, stop Core and remove the note storage file. Never edit it while Core is running.

## Developer notes

The backend uses Home Assistant Store and administrator-only WebSocket commands `device_notebook/get` and `device_notebook/set`. An extra frontend module attaches a custom element to the device page without patching core files or prototypes. Syntax checks do not replace live integration testing.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for proposed maintenance features. See [CHANGELOG.md](CHANGELOG.md) for changes and [SECURITY.md](SECURITY.md) for vulnerability reporting.

Licensed under MIT.
