# LoneForge Engine

LoneForge Engine is a Windows-first game editor fork of [GDevelop](https://github.com/4ian/GDevelop), focused on offline, single-player development.

## Current status

LoneForge is based on **GDevelop v5.7.290** (upstream commit 44a4bb6120f1501efd8540518d428a0139fad88c). The scratch Windows build opened Stillwarm, switched between real-time 2D and 3D, and supported resizing and docking panels. Both Single HTML File and Portable Windows exports completed an offline playthrough with no outbound requests.

Local projects, preview, and exports do not require an account. The public community asset and extension catalogs remain intentionally online. Upstream attribution stays in About and in the source license notices.

[Preview.7](https://github.com/obaidkwork/LoneForge-Engine/releases/tag/v0.1.0-preview.7) is the current public Windows prerelease. It updates built-in behavior and extension-editor symbols, stock object thumbnails, resource icons, layer-lighting controls, variable types and other panel controls to filled Phosphor glyphs while preserving actual project and community artwork. Clean install, Preview.6 upgrade, Dark and Light editor checks and project/artwork preservation passed.

The next source version adds a LoneForge-only GitHub Releases updater: automatic checksum-verified Windows downloads, a manual Check for Updates button, and installation only after choosing Install Update. Existing Preview.7 installations need to install the first updater-enabled release manually.

## Planned direction

- Preserve the upstream editor layout, tabs, and panel drag/docking.
- Apply the LoneForge identity and two English-only UI themes: Graphite + Amber **Dark** and warm-white + Amber **Light**. Both share subtle rounding, filled Phosphor icons, and thin visual insets on docked panels.
- Make local creation, editing, preview, and local exports work without sign-in or subscription. Keep built-in multiplayer disabled and remove remaining hosted-only features. The community library can stay online for compatible, appropriately licensed content.
- Keep LoneForge changes separated so stable upstream versions can be integrated and tested on Obaid-VM before publishing.

See [LoneForge documentation](docs/loneforge/README.md) and the [upstream sync guide](docs/loneforge/upstream.md). When a Windows build is validated and published, it will appear in [GitHub Releases](https://github.com/obaidkwork/LoneForge-Engine/releases).

## Upstream and licensing

Upstream copyright and license notices are retained. See [LICENSE.md](LICENSE.md). External assets and extensions may have their own licenses.
