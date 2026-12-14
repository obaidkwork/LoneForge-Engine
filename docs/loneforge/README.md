# LoneForge Engine documentation

## What is available now

The repository contains the clean upstream application baseline. The staged changes below are goals, not features of this source snapshot. No Windows package or new release is part of the first source push.

## Development direction

1. **Baseline:** Pin a stable upstream tag, retain its tag and history locally, and verify a clean Windows baseline on Obaid-VM.
2. **Offline authoring:** Test a new project, save/reopen, preview, and local export without network access. Remove multiplayer and account/subscription checks from eligible local capabilities without unlocking paid third-party content or hosted services.
3. **Community library:** Evaluate permitted sources for extensions, behaviours, and assets. Keep local import available and test downloaded compatible content with the network disconnected.
4. **Identity:** English-only interface; two approved themes named Dark and Light; square corners, refreshed UI icons, and LoneForge branding. Preserve the editor layout and docked panel drag behavior. The thin inset around panels is visual, not a new overlay system.
5. **Distribution:** Build and test on Obaid-VM; publish only validated Windows builds through GitHub Releases. No GitHub Actions or cloud builds.

The [upstream sync guide](upstream.md) records the baseline and the update routine. Update this documentation and the root README when a capability is verified or a release is published.
