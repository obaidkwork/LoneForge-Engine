# LoneForge Engine

LoneForge Engine is a Windows-first game editor fork of [GDevelop](https://github.com/4ian/GDevelop), focused on offline, single-player development.

**Official website:** [engine.loneforge.games](https://engine.loneforge.games/) · [GitHub Releases](https://github.com/obaidkwork/LoneForge-Engine/releases)

## Current status

LoneForge is based on **GDevelop v5.7.290** (upstream commit 44a4bb6120f1501efd8540518d428a0139fad88c). The scratch Windows build opened Stillwarm, switched between real-time 2D and 3D, and supported resizing and docking panels. Both Single HTML File and Portable Windows exports completed an offline playthrough with no outbound requests.

Local projects, preview, and exports do not require an account. The public community asset and extension catalogs remain intentionally online. Upstream attribution stays in About and in the source license notices.

[Preview.9](https://github.com/obaidkwork/LoneForge-Engine/releases/tag/v0.1.0-preview.9) is the current public Windows prerelease. It replaces the old empty-sprite logo in both editor and real-time renderer, restores visible icons and switches, distinguishes the Object Groups, Edit Grid and Tiled Sprite glyphs, polishes document tabs, and includes attributable integrated upstream engine notes in What's New. The native Dark and Light regressions and disposable Preview.8 upgrade passed with project, artwork and saved theme preserved.

[Download the Windows x64 installer ZIP](https://github.com/obaidkwork/LoneForge-Engine/releases/download/v0.1.0-preview.9/LoneForge-Engine-v0.1.0-preview.9-Windows-x64.zip). Preview.8 and later can automatically download newer verified LoneForge releases and install only after choosing Install Update. Earlier previews require a manual installation. The installer is unsigned; this remains a prerelease, not a stable release.

## Planned direction

- Preserve the upstream editor layout, tabs, and panel drag/docking.
- Apply the LoneForge identity and two English-only UI themes: Graphite + Amber **Dark** and warm-white + Amber **Light**. Both share subtle rounding, filled Phosphor icons, and thin visual insets on docked panels.
- Make local creation, editing, preview, and local exports work without sign-in or subscription. Keep built-in multiplayer disabled and remove remaining hosted-only features. The community library can stay online for compatible, appropriately licensed content.
- Keep LoneForge changes separated so stable upstream versions can be integrated and tested on Obaid-VM before publishing.

See [LoneForge documentation](docs/loneforge/README.md) and the [upstream sync guide](docs/loneforge/upstream.md). When a Windows build is validated and published, it will appear in [GitHub Releases](https://github.com/obaidkwork/LoneForge-Engine/releases).

## Upstream and licensing

Upstream copyright and license notices are retained. See [LICENSE.md](LICENSE.md). External assets and extensions may have their own licenses.
