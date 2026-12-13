# Privacy Policy: Design Inspector

_Last updated: 13 December 2026. Applies to version 0.1.1._

> Page analysis and saved references stay on your device. The extension has no analysis
> server and sends no inspected content or telemetry to us. Asset downloads may contact the
> resource's original host. You control what you export.

There are no accounts, no sign-in, no analytics, and no backend. Nothing you inspect is
uploaded anywhere.

## What leaves your device, and when

Four things reach the network, and only when you open the view or press the action:

| Action | What happens | Who receives it |
| --- | --- | --- |
| **Open the Assets tab** in the side panel | The browser renders lazy thumbnails for discovered image assets using the URLs already referenced by the page (from cache when available). | The host that already serves that image to the page you are on. |
| **Fetch file details** on the Assets tab | One credential-less `HEAD` request per listed asset, to read its size and MIME type. File size and content type are only knowable from a request, so they are blank until you press the button. | The host that already serves that asset to the page you are on. |
| **Identify font file** on a pinned element, or **Identify** on the Fonts section | Requests that font file (and additional weight files for the specimen preview in the side panel) without credentials so its name table and specimens can be read. The file is read and discarded, and the result is remembered for the browsing session so a second press costs no request. | The host that already serves those font files to the page you are on. |
| **Download** an asset, a font file, or an asset ZIP | The asset is requested without credentials so it can be saved. | The same host. |

All requests go to hosts the page you are inspecting already uses. Extension `fetch` requests are sent without credentials. Nothing is sent on hover, and nothing is sent in the background.

Everything else, including hovering, pinning, reading typography and colour, scanning a
page summary, detecting the stack, and every export, is computed in your browser from the
page that is already loaded. Copying to the clipboard and downloading a Markdown, JSON or
ZIP export are local operations.

## What is stored on your device

| Data | Where | Why |
| --- | --- | --- |
| Settings (theme, hover card, scan cap, outline colouring, semantic parents) | `chrome.storage.local` | So the extension opens the way you left it. |
| Saved references and page summaries, with your titles and notes | IndexedDB | Your research collection. |
| Screenshots attached to a saved reference | IndexedDB | The crop you captured when you saved it. |
| Mockup overlay images, per site origin | IndexedDB | So a comp is still in place when you come back. |

None of this is synchronised. Settings are written to `storage.local`, never
`storage.sync`, so private research does not travel to other devices through your browser
profile.

## How to delete it

- **One reference:** Saved tab, Delete on the card. It asks first.
- **Everything saved:** Saved tab, Clear all. It asks first, and it is not undoable.
- **A mockup overlay:** Tools tab, Remove.
- **All of it, including settings:** remove the extension at `chrome://extensions`.
  Uninstalling deletes the extension's local storage.

Before clearing, you can take your research with you: Copy Markdown, Download JSON, Copy
taste ledger, or Export bundle (ZIP) on the Saved tab.

## Permissions

| Permission | Why it is requested |
| --- | --- |
| `activeTab` | Temporary access to the tab you activated the inspector on, granted by your click or keyboard shortcut and revoked when you leave. |
| `scripting` | Injects the inspector into that tab on activation and removes it when you stop. |
| `sidePanel` | Shows the page summary, assets, stack and saved research beside the page. |
| `downloads` | Saves the files you ask for: assets, fonts and exports. |
| `storage` | Keeps settings and saved research on this device. |

There is no host permission for every site, no `webRequest`, no `debugger`, and no
persistent background access. Without your activation on a specific tab, the extension can
read nothing.

All code ships inside the package. No script is fetched and executed at runtime. Page text,
URLs and SVG markup are treated as untrusted input and are rendered as data, never executed.

## Changes

Any change to what leaves the device will be described here and in `CHANGELOG.md` before it
ships. If browser settings sync is ever offered it will be optional, limited to settings,
disclosed as using Chrome Sync, and the absolute wording above will be corrected.

## Contact

Piyush Gambhir, https://piyushgambhir.com
