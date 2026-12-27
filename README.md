# LoneForge Engine

LoneForge Engine is a Windows-first game editor fork of [GDevelop](https://github.com/4ian/GDevelop), focused on offline, single-player development.

## Current status

LoneForge is based on **GDevelop v5.7.290** (upstream commit 44a4bb6120f1501efd8540518d428a0139fad88c). The scratch Windows build opened Stillwarm, switched between real-time 2D and 3D, and supported resizing and docking panels. Both Single HTML File and Portable Windows exports completed an offline playthrough with no outbound requests.

Local projects, preview, and exports do not require an account. The public community asset and extension catalogs remain intentionally online. Upstream attribution stays in About and in the source license notices.

[Preview.8](https://github.com/obaidkwork/LoneForge-Engine/releases/tag/v0.1.0-preview.8) is the current public Windows prerelease. It brings orange-tinted glass to the Dark and Light editor themes, installer and uninstaller while retaining the upstream layout and Phosphor icon system. The exact packaged build passed both themes, updater checks and a Preview.7 upgrade preserving the test project, artwork and Light theme.

[Download the Windows x64 installer ZIP](https://github.com/obaidkwork/LoneForge-Engine/releases/download/v0.1.0-preview.8/LoneForge-Engine-v0.1.0-preview.8-Windows-x64.zip). Preview.7 and earlier need to install this release manually once. Preview.8 introduces the LoneForge-only GitHub Releases updater: automatic checksum-verified Windows downloads, a manual Check for Updates button above Preferences, and installation only after choosing Install Update. The installer is unsigned and this is a prerelease, not a stable release.

## Planned direction

- Preserve the upstream editor layout, tabs, and panel drag/docking.
- Apply the LoneForge identity and two English-only UI themes: Graphite + Amber **Dark** and warm-white + Amber **Light**. Both share subtle rounding, filled Phosphor icons, and thin visual insets on docked panels.
- Make local creation, editing, preview, and local exports work without sign-in or subscription. Keep built-in multiplayer disabled and remove remaining hosted-only features. The community library can stay online for compatible, appropriately licensed content.
- Keep LoneForge changes separated so stable upstream versions can be integrated and tested on Obaid-VM before publishing.

See [LoneForge documentation](docs/loneforge/README.md) and the [upstream sync guide](docs/loneforge/upstream.md). When a Windows build is validated and published, it will appear in [GitHub Releases](https://github.com/obaidkwork/LoneForge-Engine/releases).

## Upstream and licensing

Upstream copyright and license notices are retained. See [LICENSE.md](LICENSE.md). External assets and extensions may have their own licenses.
