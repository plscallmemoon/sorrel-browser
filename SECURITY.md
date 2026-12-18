# Security

Sorrel is a hobby project. The password vault uses well known primitives, but it has **not been audited**.
Please do not rely on it as your only password manager for critical accounts.

## How data is stored

* **Password vault** (`vault.json` in the app data folder, format v2):
  * A random 256 bit data key encrypts all entries with AES-256-GCM.
  * The data key is stored wrapped with a key derived from your master password using scrypt (N = 2^16, r = 8, p = 1, random 16 byte salt).
  * Optional recovery: the data key is wrapped a second time with a key derived from a random 120 bit recovery code **and** the normalised answer to a security question. Both are required, so the security question alone can never open the vault.
  * After 5 wrong attempts the vault refuses further tries for 30 seconds, doubling up to 30 minutes.
  * The data key only lives in memory while the vault is unlocked. It locks itself after a configurable time, when Windows is locked or goes to sleep, and when the browser closes.
  * The file is written atomically, so a crash can not leave a half written vault. Old v1 vaults are migrated on the next unlock.
  * Backups are copies of the encrypted file. CSV import (Chrome, Edge, Firefox, Bitwarden style) happens in memory, the CSV file is not kept.
* **History, bookmarks, settings and kept session cookies**: encrypted at rest with Electron `safeStorage` (Windows DPAPI, bound to your Windows account).
* Copied passwords are cleared from the clipboard after 30 seconds if they were not replaced in the meantime.

## Browser hardening

* Every tab runs sandboxed with context isolation, no Node.js access.
* Website permissions (camera, microphone, location, notifications, clipboard read, screen sharing, …) are never granted silently. Sorrel asks, and only on HTTPS pages.
* HTTPS first: plain http navigations are upgraded to https, with a fallback only when the site has no https.
* Global Privacy Control and Do Not Track headers are sent (can be switched off).
* Private tabs use an in memory session that is wiped when the last private tab closes.
* Spell check dictionaries are not downloaded, no telemetry.

## Reporting a vulnerability

Please open a GitHub issue **without** exploit details and ask for a private contact, or use GitHub's private vulnerability reporting if it is enabled for this repository.
