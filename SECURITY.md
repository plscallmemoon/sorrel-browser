# Security

Sorrel is a hobby project. The password vault uses well known primitives, but it has **not been audited**.
Please do not rely on it as your only password manager for critical accounts.

## How data is stored

* **Password vault** (`vault.json` in the app data folder): AES-256-GCM. The key is derived from your master password with scrypt (N = 2^15, r = 8, p = 1) and a random 16 byte salt. The key only lives in memory while the vault is unlocked and the vault locks itself after 15 minutes. There is no recovery: if you forget the master password, the data is gone.
* **History, bookmarks, settings**: encrypted at rest with Electron `safeStorage` (Windows DPAPI, bound to your Windows account).
* Copied passwords are cleared from the clipboard after 30 seconds if they were not replaced in the meantime.

## Reporting a vulnerability

Please open a GitHub issue **without** exploit details and ask for a private contact, or use GitHub's private vulnerability reporting if it is enabled for this repository.
