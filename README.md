# LoneForge Engine

LoneForge Engine is a Windows-first game editor fork of [GDevelop](https://github.com/4ian/GDevelop), focused on offline, single-player development.

## Current status

LoneForge starts from GDevelop **v5.6.289** (`678ab1a526bcbabd00219f162746b1a5a8945bbc`). This source includes English-only editor UI, the Dark and Light themes, and a local-first Projects screen.

An unpackaged Windows build on Obaid-VM passed a scratch-project test with external web requests blocked: create and save to disk, relaunch and reopen from Projects, run the native Preview, and export and run an HTML5 build from a local server. A private, unsigned Windows x64 test installer passed per-user install, packaged launch, Preview, offline HTML5 export, and uninstall on Obaid-VM. No GitHub release has been published. The editor starts without an upstream account and does not enable upstream analytics, preview crash uploads, or automatic updates. Public community downloads remain available, and upstream attribution stays in About and the source license notices.

On Windows, the editor uses **Export** instead of Share. It offers HTML5 plus Electron and Cordova source exports, without an account. The free community asset catalog and project extension browser are available without sign-in. The free asset picker does not request commercial pack, template, or bundle listings. On Obaid-VM, the picker imported a CC0 Bronze Coin sprite and retained it through offline reopen, preview, HTML5 export, and playback.

## Planned direction

- Preserve the upstream editor layout, tabs, and panel drag/docking.
- Apply the LoneForge identity and two English-only UI themes: Graphite + Amber **Dark** and warm-white + Amber **Light**. Both share square corners, refreshed outline icons, and thin visual insets on docked panels.
- Make local creation, editing, preview, and local exports work without sign-in or subscription. Keep built-in multiplayer disabled and remove remaining hosted-only features. The community library can stay online for compatible, appropriately licensed content.
- Keep LoneForge changes separated so stable upstream versions can be integrated and tested on Obaid-VM before publishing.

See [LoneForge documentation](docs/loneforge/README.md) and the [upstream sync guide](docs/loneforge/upstream.md). When a Windows build is validated and published, it will appear in [GitHub Releases](https://github.com/obaidkwork/LoneForge-Engine/releases).

## Upstream and licensing

Upstream copyright and license notices are retained. See [LICENSE.md](LICENSE.md). External assets and extensions may have their own licenses.
