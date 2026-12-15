# LoneForge Engine / Windows x64 release candidate

Source used to build this candidate: 9a03e9797f821c6ddfdec0a6ba01be821e60dafe.
Base: GDevelop 5.6.289. Local Windows verification: Obaid-VM.

- Installer Cancel on scope and destination, and a clean fresh per-user install.
- Upgrade from the previous per-user build: scratch project, assets, Light theme, same path and Start shortcut preserved.
- All-users: reject UAC without changes, then approve and verify Program Files registration and shared Start shortcut.
- Themed uninstall from Windows Settings: both scopes; installed files, shortcuts and registrations removed. Scratch projects were not changed.

The candidate is unsigned and privately tested. No publication is implied by this checklist.
Test build uses Switzer typography. Review distribution terms and the release packaging/signing decision before distribution outside private testing.

Installer EXE SHA-256: e6141e40824b47017c02c779c6b9cf3a4f569023bc8bad399e446df5d9f23f01
Test installer ZIP SHA-256: 5923a63895af0b88df92c6f41f2e04829083e2c783afd16333740ba18f3981b5
