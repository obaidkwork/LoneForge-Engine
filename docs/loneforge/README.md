# LoneForge Engine documentation

## What is available now

The repository contains the clean upstream application baseline. The staged changes below are goals, not features of this source snapshot. No Windows package or new release is part of the first source push.

## Editor language

The editor uses English for the interface and built-in labels, even when the operating system uses a different language or an existing editor profile carries a different UI locale. Home, Preferences, and the application menu no longer offer a language selector. Project text and imported content are not restricted. The upstream language sources remain in the repository for now; the editor only loads the English editor and extension catalogs.

On Obaid-VM, the focused locale tests passed for non-English browser settings and for older profiles. This change is not a Windows release.

## Editor appearance

The editor theme menu offers Dark and Light only. Dark uses graphite and amber; Light uses a warm neutral base and the same amber for primary actions. Both use upstream theme infrastructure with local token overrides, the supplied LoneForge logo variants, and a code editor appearance that follows the app theme. Older Light selections migrate to Light; unsupported themes fall back to Dark.

This first skin pass squares the main controls, tabs, and Mosaic panels, and adds a small inset to the docked 2D panels without changing their drag or dock behavior. A full icon replacement, native packaging, and a screen-by-screen corner audit are not part of this commit.

## Development direction

1. **Baseline:** Pin a stable upstream tag, retain its tag and history locally, and verify a clean Windows baseline on Obaid-VM.
2. **Offline authoring:** Test a new project, save/reopen, preview, and local export without network access. Remove multiplayer and account/subscription checks from eligible local capabilities without unlocking paid third-party content or hosted services.
3. **Community library:** Evaluate permitted sources for extensions, behaviours, and assets. Keep local import available and test downloaded compatible content with the network disconnected.
4. **Identity:** English-only interface; two approved themes named Dark and Light; square corners, refreshed UI icons, and LoneForge branding. Preserve the editor layout and docked panel drag behavior. The thin inset around panels is visual, not a new overlay system.
5. **Distribution:** Build and test on Obaid-VM; publish only validated Windows builds through GitHub Releases. No GitHub Actions or cloud builds.

The [upstream sync guide](upstream.md) records the baseline and the update routine. Update this documentation and the root README when a capability is verified or a release is published.
