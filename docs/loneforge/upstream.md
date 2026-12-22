# Updating from upstream

Current baseline: [GDevelop v5.7.290](https://github.com/4ian/GDevelop/releases/tag/v5.7.290) at commit 44a4bb6120f1501efd8540518d428a0139fad88c.

- `upstream` is the source remote: `https://github.com/4ian/GDevelop.git`.
- `origin` is the LoneForge publication remote: `https://github.com/obaidkwork/LoneForge-Engine.git`.
- Keep the official upstream tags and history available locally. The LoneForge repository starts from a source snapshot instead of mirroring the upstream graph. For later updates, create a clean vendor snapshot from the new tag as a child of the previous vendor snapshot, omitting upstream workflows, and merge that snapshot into LoneForge. This gives Git a common base for separating upstream changes from our focused patch commits.
- Integrate a candidate tag locally on Obaid-VM. Reconcile changes to offline policy, catalog integration, branding, themes, and desktop packaging. Do not automatically publish a newly fetched tag.
- Before publishing, check that no upstream workflows are active at the LoneForge branch tip. Build and run the smoke tests on Obaid-VM, including open/save/reopen, 2D and 3D views, events, preview and local export. Verify both themes and the expected offline behavior.
- Update the baseline in the root README and this file after verification. Push source only to the agreed branch; publish a Windows package separately through LoneForge GitHub Releases after it passes testing. LoneForge and upstream versions are independent.

The original upstream README is available in the imported tag. License notices remain in the original source tree.
