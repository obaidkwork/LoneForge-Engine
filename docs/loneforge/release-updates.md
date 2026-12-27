# LoneForge release updates (Windows x64)

LoneForge's release version is independent of the upstream compatibility version. Set the `loneforgeVersion` in `newIDE/electron-app/app/package.json` for a new release, regenerate renderer metadata, and package the exact source. The upstream version continues to describe file/runtime compatibility.

The Windows packaged editor checks the public LoneForge GitHub Releases API at startup and periodically while running. Check for Updates in Project Manager performs a manual check. Preview builds receive newer previews and stable builds; stable builds do not opt into previews automatically. No downgrade is offered.

Publish a tag matching `v<loneforgeVersion>` and either:
- `LoneForge-Engine-v<version>-Windows-x64-Setup.exe`, or
- `LoneForge-Engine-v<version>-Windows-x64.zip` containing that exact branded installer at archive root.

The asset must have the GitHub-provided SHA-256 digest and completed upload state. The application checks the expected byte count and digest, follows only HTTPS GitHub release-asset redirects, extracts only the exact installer entry, and caches the verified installer for later installation. Installer launch requires a user action in the update dialog. Normal close/quit never installs an update. The branded installer retains its own scope, destination and UAC checks. Updates and release notes use only the LoneForge repository.

Current public Preview.7 does not include this updater; install the first updater-enabled build manually. Never publish a release solely to test the updater; mock newer releases or test an older-version updater instance against an already public artifact.