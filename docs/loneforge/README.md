# LoneForge Engine documentation

Official website: [engine.loneforge.games](https://engine.loneforge.games/).

## What is available now

This source tree builds on the pinned upstream baseline. The following sections describe the working source; the development direction below is not a release checklist that has already been completed. No Windows installer is included.

## Editor language

The editor uses English for the interface and built-in labels, even when the operating system uses a different language or an existing editor profile carries a different UI locale. Home, Preferences, and the application menu no longer offer a language selector. Project text and imported content are not restricted. The upstream language sources remain in the repository for now; the editor only loads the English editor and extension catalogs.

On Obaid-VM, the focused locale tests passed for non-English browser settings and for older profiles. This change is not a Windows release.

## Editor appearance

The editor theme menu offers Dark and Light only. Dark uses graphite and amber; Light uses a warm neutral base and the same amber for primary actions. Both use upstream theme infrastructure with local token overrides, the supplied LoneForge logo variants, and a code editor appearance that follows the app theme. Older Light selections migrate to Light; unsupported themes fall back to Dark.

The skin uses a subtle 4 px corner radius on main controls and surfaces, uses filled Phosphor icons on shared editor controls and built-in picker glyphs, and adds a small inset to the docked 2D panels without changing their drag or dock behavior. Preview, selected toolbar controls, and settings toggles use theme-specific amber tones. The Objects panel uses a compact, labelled add action. The selected SVGs come from @phosphor-icons/core 2.1.1 and are bundled locally under the MIT license (see newIDE/app/public/res/loneforge-glyphs/LICENSE.phosphor.txt). Existing project art, third-party object art, and LoneForge branding remain unchanged.

## Local projects

Home opens on Projects and lists only recent files from the local file provider. On the desktop, Open project goes directly to the native file picker, and new ordinary projects use the local file provider without signing in. The default workspace is LoneForge Projects in the user home folder, outside the usual OneDrive Documents directory. An explicitly chosen custom workspace stays in use. The browser renderer can create an unsaved project in memory when native file access is unavailable.

### Windows verification

Tested source revision `9796d9649` on December 15, 2026, in an unpackaged Electron 45.2.3 app on Obaid-VM. The test used an isolated profile and scratch project, with external HTTP(S) requests blocked and no account signed in.

- Created a project from Home using the default local workspace.
- Added an event and saved. After closing and relaunching the editor, reopened the project from Projects and verified the event was still present.
- Ran Preview in a separate native window and verified the game canvas started.
- Exported HTML5 to a local folder, then served it on localhost and verified it played at 1280 × 720 with external requests blocked.

This verifies the scratch-project workflow, not the native file picker interaction, a signed installer, packaged Windows game exports, or compatibility with existing asset-heavy projects. Upstream online surfaces remain; the editor is not yet offline-only.

## Offline-first editor controls

The Windows editor no longer advertises account sign-up, Ask AI, hosted collaboration or version history, or the online Game Dashboard from its main editor surfaces. Home keeps Projects and Community Assets. The desktop storage picker excludes the cloud provider; existing files are not migrated or deleted.

Export now opens the local HTML5, Electron source, and Cordova source options directly. Electron and Cordova output is source for manual packaging, not a Windows installer or a signed mobile app. The community browser and extension finder are separate from authoring and may require internet access for downloads. Third-party licenses still apply.

In a final account-free, network-blocked Windows run, the Projects and Community Assets entry points remained available, while the main hosted controls were absent. The scratch project saved, reopened from Recents after a normal window close, and ran in Preview. The desktop shell persists pending preferences and recent projects when the window closes. The Export dialog generated HTML5, an Electron source package, and a Cordova source package; HTML5 played from localhost. The focused regression suite passed 14 tests. No installer or release was produced.

This pass leaves upstream service implementations in source to simplify future merges. Deeper service removal and catalog download/import verification remain separate.

## Single HTML File export

In the Windows editor, choose **Export → Single HTML File**, pick an existing folder on a Windows drive, and click **Export HTML File**. Double-click Play.html in a desktop browser: no ZIP, editor, local server, or internet is required. If a file with that name exists, the editor creates Play (2).html or the next available number instead of replacing it.

This option is for small offline games with local PNG, JPEG, WebP, GIF, WAV, MP3, or Ogg resources. It embeds the game and its media, sets a 32 MiB input limit, and blocks external requests from the exported page. It rejects linked files, custom JavaScript events, network actions, external links, and separate dependencies it cannot embed. Use the unchanged standard HTML5 export for games that need multiple files or unsupported resources.

## Portable Windows x64 export

In the Windows x64 editor, choose **Export → Portable Windows**, select an existing folder on a Windows drive, and click **Export Windows ZIP**. Extract the entire ZIP and start Play.exe. The game does not need the editor, a web server, an account, or a separate Node.js install. Names already in use are preserved; subsequent exports receive a numbered suffix.

The editor includes the pinned x64 Electron distribution for building these ZIPs locally. Portable games use the local HTML5 runtime in a separate sandboxed window without Node.js access, external web requests, or remote navigation. Use local assets. The export refuses linked online resources; keep using the existing manual Desktop exporter for games that need native Node.js extensions. The portable package is unsigned and is not an installer or a single-file executable.

## Single-player compatibility

LoneForge leaves the upstream Multiplayer and P2P definitions readable so older projects can open without losing their existing events or behaviors. Those features are hidden from new authoring and excluded from matching community extension entries. Copying an example no longer configures hosted lobbies.

Preview, gameplay tests, and export refuse to run projects that still use either built-in extension. Remove the multiplayer events and behaviors from a copy before running it in LoneForge. This is a feature restriction, not a network sandbox for arbitrary game scripts or community add-ons.

On Obaid-VM, the offline scratch project still saved, reopened, previewed, and exported to HTML5, Electron source, and Cordova source. A legacy copy containing Multiplayer and P2P actions opened in the Event Sheet. Preview and Export showed the single-player warning and left the file unchanged. The HTML5 export played from localhost.

## Community catalog and offline use

On December 15, 2026, Obaid-VM reached the live extension, behavior, and asset listings without an account. The two samples were the reviewed Flash object extension (including its Flash visibility behavior) and the CC0 Bronze Coin sprite.

The public files were downloaded directly and used in a disposable project with the sprite stored locally, the Flash behavior attached, and an event that calls Flash. The project round-tripped through the engine. With external requests blocked, the native Windows command-line exporter built HTML5; the export included the byte-identical sprite and generated Flash code. Playing the export from localhost loaded both locally and rendered a 1280 x 720 canvas.

This verifies offline use of these downloaded samples, not every catalog item. The native catalog install buttons were not verified in this run: the isolated Windows editor stalled during startup. The exported project was assembled from the public payloads, not from a successful click-through import. Background analytics and account/store requests were blocked during the test and were not needed for export or playback.

### Windows startup and catalog follow-up

On Obaid-VM, the offline trace reached the Projects screen in 472 seconds while older headless QA browser sessions were running. Eighteen abandoned QA profiles were identified and their verified browser processes targeted for cleanup; available memory rose from about 0.9 GiB to 2.7 GiB. Repeating the same offline trace in a fresh profile reached Projects in 6.3 seconds without a source change. This was a VM/test-environment result, not a production performance guarantee. Future browser tests should close their own disposable browser sessions after every run.

A separate fresh native session reached Projects in 6.1 seconds before opening public catalog access. Without signing in, the editor's extension picker installed the reviewed Flash extension. The object editor attached its Flash visibility behavior to a blank Sprite, and the scratch project's saved JSON contained both the extension and the behavior. This verifies the native extension and behavior path, not every catalog item.

The Bronze Coin could not be installed through the asset picker in the public-downloads-only test. The asset search showed an error with shop requests blocked, and the asset provider currently waits for commercial pack listings before it publishes free asset results. Treat public assets as a separate load path in a later pass and then retest an actual free asset import. The earlier direct-download and offline-export results remain valid. No installer was built or released in this pass.

### Free asset import verified on Windows

LoneForge requests public catalog data, authors, and licenses without requesting the commercial listings for asset packs, paid templates, and bundles. Disabled listings are empty rather than failed or pending queries. This does not grant access to paid content; existing author and license information is preserved. Free discovery and new downloads still require internet access.

In the unpackaged Obaid-VM build, the native Asset Store imported GentleCatStudio's **Bronze Coin** (CC0) into a new local project without signing in. The exact public PNG was copied into the project's assets folder, and the three commercial listing endpoints were neither allowed nor requested. Other upstream background service calls are a separate cleanup.

With external requests blocked, the project reopened from Recents and the imported sprite was still listed. Native Preview started, and native HTML5 export retained the object and the byte-identical PNG. The exported game played from localhost and loaded the local sprite. This verifies one free sprite, not every catalog item. The production renderer output check and nine focused tests passed; no installer was built or released.

### Recovery after starting offline

If the initial public catalog load fails, opening the Asset Store picker retries once. If it still fails, the explicit Retry button remains available. An already loaded catalog does not fetch again just because the picker opens.

On December 18, 2026, an isolated Windows build on Obaid-VM started with the catalog blocked. After connectivity was restored, opening the picker initiated the catalog request without clicking Retry. The picker downloaded GentleCatStudio's CC0 Bronze Coin into a saved scratch copy of Stillwarm. The saved resource referenced a project-relative PNG that matched the public asset byte for byte. With external requests blocked again, the coin rendered in native Preview and the localhost HTML5 export, which contained the same PNG. The full exported playthrough attempted no external HTTP(S) requests. This checks the source change; it does not update the preview.2 installer.

## Editor branding and hosted-service cleanup

The Windows app identity, window title, startup artwork, manifest, and Windows icon are branded LoneForge Engine. The project tree labels the built-in extension folder Community Extensions without changing the name stored in compatible project files. New blank games start without the legacy splash or watermark; existing projects retain their saved choices. Loading-screen background and progress controls remain local, without the subscription prompt. Upstream credits and legal notices are retained.

The offline edition does not initialize the upstream account provider, analytics transport, preview crash uploads, or background credit, course, product-license, announcement and AI providers. Local tools remain available. The optional public catalog still uses its upstream public endpoints; this change is not a network sandbox for third-party game code. Automatic updates are disabled until a LoneForge feed can be configured and tested. About links to LoneForge Releases for manual access.

On Obaid-VM, the unpackaged Electron build verified the native app name and window title, Preferences, About and credits, the community extension folder label, and the loading-screen settings for a scratch project. The CC0 Bronze Coin imported without sign-in. The project reopened, previewed and exported to HTML5 with external requests blocked. The monitored workflow did not attempt the targeted analytics, account, AI, or commercial listing endpoints. The production build check and 18 focused tests passed. Packaging, installer verification, and publication remain separate.

## Windows installer checkpoint

The first local Windows x64 NSIS installer was built from source revision `2261934483feb004a1918b14113dc890f717107c` and the already verified production renderer. It is an unsigned QA artifact, not a release. Its display version is the pinned upstream 5.6.289; the filename identifies the exact LoneForge source revision. Automatic updates and publishing were off.

- On Obaid-VM, a silent per-user install in a dedicated folder registered the app and supplied the packaged renderer, GDJS files, preview dependencies, and upstream notices.
- The installed app opened a scratch project with the free Bronze Coin sprite, ran native Preview, and exported HTML5 offline. The export contained the byte-identical local PNG.
- Uninstall removed the temporary executable and its Windows registration. No existing projects were modified.
- Installer SHA-256: `763a051d8567f0321220503ab248a982fcc9721c7293cdd28f54cec324f3e9f0`. The interactive wizard, Authenticode signing, and the update path were not verified in this pass.

Packaging used Electron 45.2.3 and electron-builder 26.4.0 with publishing disabled. On a standard Windows account, the vendor resource tool archive tried to extract irrelevant macOS symbolic links. Populating a separate cache with the Windows files from the same pinned archive allowed packaging without changing Windows privileges. Review the pinned dependency warnings and validate signing before a release.

## Development direction

1. **Baseline:** Pin a stable upstream tag, retain its tag and history locally, and verify a clean Windows baseline on Obaid-VM.
2. **Offline authoring:** Extend the verified scratch-project workflow to representative projects and resources. Remove multiplayer and account/subscription checks from eligible local capabilities without unlocking paid third-party content or hosted services.
3. **Community library:** Evaluate permitted sources for extensions, behaviours, and assets. Keep local import available and test downloaded compatible content with the network disconnected.
4. **Identity:** English-only interface; two approved themes named Dark and Light; subtle 4 px corners, refreshed UI icons, and LoneForge branding. Preserve the editor layout and docked panel drag behavior. The thin inset around panels is visual, not a new overlay system.
5. **Distribution:** Build and test on Obaid-VM; publish only validated Windows builds through GitHub Releases. No GitHub Actions or cloud builds.

The [upstream sync guide](upstream.md) records the baseline and the update routine. Update this documentation and the root README when a capability is verified or a release is published.

### Local UI fonts and project covers

LoneForge uses Switzer Light for normal UI text and Switzer Bold for emphasis.
For a personal offline build, download the official Switzer archive from
[Fontshare](https://www.fontshare.com/fonts/switzer), and copy the unmodified
`Fonts/WEB/fonts/Switzer-Light.woff2` and `Switzer-Bold.woff2` into
`newIDE/app/public/res/loneforge-fonts/` before building. Keep the accompanying
ITF Free Font License with your local copy. The font binaries are not stored in
this repository, are not offered as game-project fonts, and are not fetched
over the network by LoneForge. When neither provisioned nor installed, the UI
falls back to Segoe UI.

Recent projects use landscape cards. To give a local project a custom cover,
place a PNG of up to 2 MiB next to the project (e.g.,
`MyGame.json.thumbnail.png` for `MyGame.json`). A project without a cover
shows a theme-matched placeholder. The editor never uploads these images.

### Windows UI review

- Renderer source: 2a91c0d3f1ccd81392196b6821544529b86e3960.
- 27 focused tests passed. Native Windows checks covered square Preview menus,
  Switzer Light/Bold loading locally, blank-project setup without AI, the grey
  scene default, filled Sprite/Tiled Sprite and event picker icons, and a custom
  local project cover. Dark and Light layout checks retained draggable panels at
  desktop and compact sizes.
- The packaged x64 app passed offline Preview and HTML5 export using a scratch
  project with a transparent sprite asset. The existing projects were untouched.
- The first assisted Setup build crashed in an NSIS helper. A retry using the
  standard wizard artwork, LoneForge Setup/uninstall icons, and the same packed
  application passed scratch per-user install and clean uninstall. Setup SHA-256:
  26be3ee2dbe33daa36ea8a34148f8b12f31f4013f31a96fc5457bf696f6a5d3a. This is an unsigned private review build, not a GitHub release.

### Windows project folders and UI audit

Renderer and app source: 4ccb10a9934398b04f2eaef07ff46c9a0b697169.

- New local projects use a dedicated subfolder beneath the selected parent,
  with a matching project JSON name. Name collisions create a numbered
  folder instead of overwriting. A marker is written only after a successful
  first save; old projects and ordinary Save As do not acquire ownership.
- The trash icon now deletes a managed folder and all its files permanently
  after the user types the lowercase word **delete** and clicks **Delete**.
  The confirmation shows the exact folder. Open, shared/unmanaged, linked,
  and synced folders are refused. The recent entry is removed only on success.
- Verified both approved themes and desktop/compact project-card widths.
  Template images and selected popup tabs are square, expand/collapse icons
  no longer crop their paths, and startup shows the complete LoneForge logo.
- Native Windows testing verified named-folder creation, refusal while open,
  rejection of uppercase confirmation, cancellation and retyping, complete
  removal of a scratch game folder and its cover, and an untouched neighbor.
  Six filesystem cases included changed identity and links to other folders.
- Windows x64 Setup passed a clean install and an in-place upgrade from the
  previous UI Review ZIP. Both produced the correct Start menu shortcut icon
  using the supplied LoneForge artwork; both scratch installs were uninstalled.
  The upgraded editor passed Preview and offline HTML5 export.
  Setup SHA-256: 7e49f8cfba1f9e07392ce44445ed3c61cfc61852430ed19cf5654feb17f5633e
  Private installer ZIP SHA-256: 72e59a91e089c6e86dace3bc1559be2f229252eb2d7d75a6b384ef27ddd4bcfb

## Windows setup wizard

The assisted Windows setup is a graphite and amber wizard. It starts without elevation. Selecting **Everyone on this PC** from a non-elevated process immediately opens Windows UAC; cancelling returns to the scope page with **Just me** selected. All-user installations require a local, administrator-controlled NTFS folder. The default is under Program Files; the current-user default is under that user's local Programs folder.

Choose an existing parent folder. The destination preview appends `LoneForge Engine` exactly once. Setup does not install over unrelated nonempty folders or follow junctions and symbolic links. An upgrade keeps a registered folder named `LoneForge Engine`.

Finish offers independent controls for the desktop shortcut, Start pin help, and launching the app. Only launch defaults to selected. The current unpackaged Win32 build explains how to pin from Windows Start instead of modifying Start policy or using unsupported shell verbs. The editor is launched through the original Windows shell, not with installer elevation.

The existing payload, app identity, Start menu entry, and upgrade and uninstall registry formats remain unchanged. The Windows build customizes the pinned electron-builder templates at build time; unsupported template changes stop the build for review. There is no cloud build or automatic release publication.

Private test builds may set `LF_SETUP_SWITZER_DIR` to a local directory containing the approved `Switzer-Light.otf`, `Switzer-Bold.otf`, and `FFL.txt`. Setup registers these fonts privately for the life of its process and does not install them system-wide. The repository does not distribute font files. Without the local fonts, setup uses Segoe UI. Check the Switzer license before publishing any installer that embeds it.
### Themed Windows setup shell

The downloadable Windows test installer is the WPF shell in `newIDE/electron-app/setup-wizard`, not the internal NSIS payload. It implements the approved 666 × 368 four-step layout and bundles the byte-verified offline installer as a private resource. The backend still handles extraction, registration, upgrades, and uninstall. Run the local `scripts/build-loneforge-wizard.ps1` after producing the NSIS payload. For a private Switzer build pass `-SwitzerDirectory`; do not distribute the font files separately or publish an embedding without checking its terms.

`Everyone on this PC` starts a separate Windows-elevated wizard only after the user selects it. The elevated process uses a private Administrators/System directory under Program Files for the verified backend, and the original unelevated launcher opens the editor after a successful finish if requested. Progress shows actual setup phases, not fabricated file-copy percentages. Finish offers a desktop shortcut and launching the editor. The installer still adds the normal Start menu shortcut under All apps; it does not pin the app or change Start policies.

### Matched Windows uninstaller

The installer offers Cancel on scope and destination, before it writes files. It cannot be closed mid-copy.

Build the small Windows uninstall frontend with build-loneforge-wizard.ps1 -Uninstaller -Output <scratch>\LoneForge Uninstall.exe. For private test builds, use the same optional Switzer directory as Setup. Set LF_UNINSTALL_WIZARD to that executable and LF_PACKAGED_APP to the exact win-unpacked directory passed as electron-builder's prepackaged input. Then wrap the resulting NSIS payload with the normal WPF installer build. Keep Windows builds local to Obaid-VM.

Windows Settings opens the themed Review, Uninstalling, and Finish screens. Cancel does not remove anything. The backend removes paths from the packaged app inventory, skips untracked files and preferences, and refuses redirected package directories. The quiet uninstall command remains separate for unattended upgrades.

On Obaid-VM, the private per-user verification build passed both pre-install Cancel buttons, fresh install into a previously nonexistent LoneForge Engine folder, cancellation of the registered uninstall, and complete uninstall. The Windows Installed Apps entry and Start shortcut were removed; a scratch project inside the install tree, a neighboring project, and an AppData preference fixture retained their hashes. An in-place upgrade from the previous private per-user build to this candidate also passed on Obaid-VM: the installed editor reopened the scratch project, the project and sprite hashes matched, the isolated Light preference was still saved and applied, and the existing location and Start shortcut were retained. Windows Installed Apps switched to the themed uninstaller. The same candidate passed the interactive all-users flow on Obaid-VM. Declining the Windows admin prompt returned to setup without creating machine files or registration. Approving it installed to Program Files with a machine-wide Windows Apps entry and shared Start shortcut and no per-user registration. Uninstall from Windows Settings removed the machine entry, app files and shared shortcut; the external scratch project and asset still matched their original checksums.
