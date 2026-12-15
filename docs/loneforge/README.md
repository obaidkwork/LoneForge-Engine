# LoneForge Engine documentation

## What is available now

This source tree builds on the pinned upstream baseline. The following sections describe the working source; the development direction below is not a release checklist that has already been completed. No Windows installer is included.

## Editor language

The editor uses English for the interface and built-in labels, even when the operating system uses a different language or an existing editor profile carries a different UI locale. Home, Preferences, and the application menu no longer offer a language selector. Project text and imported content are not restricted. The upstream language sources remain in the repository for now; the editor only loads the English editor and extension catalogs.

On Obaid-VM, the focused locale tests passed for non-English browser settings and for older profiles. This change is not a Windows release.

## Editor appearance

The editor theme menu offers Dark and Light only. Dark uses graphite and amber; Light uses a warm neutral base and the same amber for primary actions. Both use upstream theme infrastructure with local token overrides, the supplied LoneForge logo variants, and a code editor appearance that follows the app theme. Older Light selections migrate to Light; unsupported themes fall back to Dark.

The skin squares the main controls, refreshes 66 shared icons, and adds a small inset to the docked 2D panels without changing their drag or dock behavior. Preview, selected toolbar controls, and settings toggles use theme-specific amber tones. The Objects panel uses a compact, labelled add action. A full icon replacement, native packaging, and a screen-by-screen corner audit remain separate.

## Local projects

Home opens on Projects and lists only recent files from the local file provider. On the desktop, Open project goes directly to the native file picker, and new ordinary projects use the local file provider without signing in. The default workspace is LoneForge Projects in the user home folder, outside the usual OneDrive Documents directory. An explicitly chosen custom workspace stays in use. The browser renderer can create an unsaved project in memory when native file access is unavailable.

This pass does not remove every upstream online surface or validate native packaging, all save and reopen workflows, or local export. Such checks are still required before release.

## Development direction

1. **Baseline:** Pin a stable upstream tag, retain its tag and history locally, and verify a clean Windows baseline on Obaid-VM.
2. **Offline authoring:** Test a new project, save/reopen, preview, and local export without network access. Remove multiplayer and account/subscription checks from eligible local capabilities without unlocking paid third-party content or hosted services.
3. **Community library:** Evaluate permitted sources for extensions, behaviours, and assets. Keep local import available and test downloaded compatible content with the network disconnected.
4. **Identity:** English-only interface; two approved themes named Dark and Light; square corners, refreshed UI icons, and LoneForge branding. Preserve the editor layout and docked panel drag behavior. The thin inset around panels is visual, not a new overlay system.
5. **Distribution:** Build and test on Obaid-VM; publish only validated Windows builds through GitHub Releases. No GitHub Actions or cloud builds.

The [upstream sync guide](upstream.md) records the baseline and the update routine. Update this documentation and the root README when a capability is verified or a release is published.
