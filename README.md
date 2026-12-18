<p align="center">
  <img src="brands/sorrel/logo.png" width="96" alt="Sorrel logo">
</p>

<h1 align="center">Sorrel Browser</h1>

<p align="center">
  A small, privacy friendly desktop browser for Windows with a built in ad blocker,<br>
  an encrypted password vault and colours you can make your own.
</p>

<p align="center">
  <a href="LICENSE">MIT License</a> · <a href="#deutsch">Deutsch</a>
</p>

![Sorrel with split view, reader view, a tab group, the sidebar and statistics](docs/overview-features.png)

## Features

* **Tabs** with drag and drop reordering, middle click to close, double click to duplicate
* **Ad and tracker blocking** powered by the open source [Ghostery adblocker](https://github.com/ghostery/adblocker), with a live counter
* **Custom start page** (built in page, current page or any URL) and an option to restore the last session
* **Choose your search engine**: DuckDuckGo, Google, Startpage, Bing, Ecosia or Brave Search
* **Bookmarks, history and downloads** in one side panel with search, sorting, multi select, swipe to delete and undo
* **Encrypted password vault**: offers to save logins, fills them on the matching site, password generator and strength meter, change master password, recovery with recovery code **plus** security question, brute force lockout, auto lock (also when Windows locks), CSV import from other browsers, encrypted backup
* **Your colours**: pick any accent colour, the whole palette (background, panels, text) is derived from it. Dark and light mode, optional tinted background
* **Frameless window** with its own title bar, rounded corners on Windows 11. Maximise button, F11 or video for fullscreen, drag the title bar to leave fullscreen
* **Privacy and security settings**: HTTPS first, ask before sites use camera, microphone, location or notifications (with a list to manage them), Global Privacy Control, private tabs (Ctrl+Shift+N), clear history or cookies on close, stay signed in
* **System**: start with Windows, optionally minimised
* **6 languages**: English (default), Deutsch, Español, Français, 中文, 日本語. Switch any time in the settings, no restart needed
* **Light on resources**: background tabs are throttled, unused tabs fall asleep after 20 minutes and free their memory, optional *Reduce animations* mode (also follows the Windows setting), no spell check dictionary downloads
* **Find on page** (Ctrl+F) with match counter, **zoom per site** that is remembered, **mute tabs** from the tab strip
* **Reader view** (Alt+R) based on Mozilla Readability, shown in a sandboxed frame without scripts
* **Picture in picture** for any video, **full page screenshots**, **cookie banner** filter lists
* **Tab groups** with name and colour, **workspaces** with their own tab sets, **split view** with two tabs side by side
* **Container tabs**: separate cookie jars, e.g. log into a second account in another tab
* **Sidebar web apps** (WhatsApp, Discord, Spotify and more) with unread badges
* **Focus mode**: blocks distracting sites for 25, 50 or 90 minutes
* **Notes per site** and private **time statistics** (stays on your PC)
* **Tracking parameters** like utm_source or fbclid are removed from links
* **Volume per tab**: scroll over the speaker icon on a tab, or pick a level in the tab menu
* **Video speed on every site** (Ctrl+Shift+. and Ctrl+Shift+,)
* **Force dark mode per site** for pages that have no dark theme
* **Link preview**: Shift + click on a link opens it in a floating preview
* **Watch pages**: get a Windows notification when a page changes, e.g. a price drop
* **Search all open tabs** at once (Ctrl+Shift+F) with highlighted snippets
* **Dead links**: for 404 pages Sorrel offers the archived copy from the Internet Archive
* **Tab archive**: tabs you did not look at for a set number of days close and wait in History
* **Tab preview**: hover over a tab to see a small picture of the page
* **Duplicate tabs**: Sorrel tells you when a page is already open and can close all duplicates at once
* **QR code** for the current page, to open it on your phone without any sync
* **Colour picker**: take any colour from a web page, the hex code goes to the clipboard and the last colours are kept
* **Password generator** with length and character options, also by right clicking a password field
* **Reverse image search**: right click an image and search it with Google Lens, Bing, TinEye or Yandex
* **Download sorter**: images, videos, music, documents, archives and programs land in their own subfolders
* **Browser lock**: its own password, asked at start, after inactivity and when Windows locks. History, bookmarks, notes, settings and *My pages* are then encrypted with it, with a recovery code if you forget it
* **Pause the ad blocker per site** from the shield menu, for sites that say "please disable your ad blocker". Embedded video players are paused with it, popups stay blocked
* **Popup blocker** against ad tabs that open when you click anywhere, and an optional **strict mode** like uBlock's hard mode (blocks all third party scripts and frames, can be turned off per site from the shield menu)
* **Settings, history, downloads and all other panels** open on the side or as their own tab (button next to close, or Ctrl+,)
* **Drag and drop**: drop images, files or links on the + button or the tab strip to open them
* **My pages**: drop HTML files from your PC into the browser and keep them there, open them any time
* **Chrome shortcuts**: Ctrl+S save page, Ctrl+P print, Ctrl+O open file, Ctrl+U source, Ctrl+Shift+T reopen closed tab, Ctrl+1 to 9 switch tabs, F12 developer tools, Ctrl+Shift+R hard reload
* **Liquid scrollbar** with a little delay and jiggle physics, also on websites
* When maximised, the very top screen edge still hits the tabs and window buttons
* **Installer** with registration as default browser, optional **update check** against GitHub releases
* Lots of small interruptible animations (tab indicator, morphing icons, hold to confirm, number counters …)

<table>
  <tr>
    <td width="50%"><img src="docs/vault-dark.png" alt="Encrypted password vault"><br><sub>Encrypted password vault</sub></td>
    <td width="50%"><img src="docs/history-light.png" alt="Light mode with history panel"><br><sub>Light mode, history with swipe to delete</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/permission-light.png" alt="Permission prompt"><br><sub>Sites have to ask before using camera or microphone</sub></td>
    <td width="50%"><img src="docs/newtab-dark.png" alt="Start page"><br><sub>Start page with private tab</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center"><img src="docs/overview-dark.png" alt="Settings"><br><sub>Languages, colours and start page</sub></td>
    <td align="center" width="26%"><img src="docs/security-settings.png" alt="Security and privacy settings"><br><sub>Security and privacy</sub></td>
    <td align="center" width="26%"><img src="docs/stats.png" alt="Time statistics"><br><sub>Private time statistics</sub></td>
  </tr>
</table>

## Privacy

* No telemetry, no accounts, no analytics.
* Network requests Sorrel makes on its own: downloading the filter lists (EasyList via Ghostery's GitHub mirror, uBlock Origin's lists from its GitHub repository) on first start and once a day and, if enabled, one update check against the GitHub releases API at startup. Watched pages are loaded in the background at the interval you choose. Everything else is the websites you open and the search engine you choose.
* QR codes, generated passwords and colour picks are made locally. Reverse image search only sends the image address to the service you pick, and only when you click it.
* Favicons are taken from the pages you visit. No third party favicon service is used.
* History, bookmarks and settings are encrypted at rest with Windows DPAPI. Details in [SECURITY.md](SECURITY.md).

## Download and run

Grab a file from the [Releases](../../releases) page:

* `Sorrel-Setup.exe`: installer (per user, no admin rights). Lets you make Sorrel your default browser.
* `Sorrel.exe`: portable build, no installation needed.

> The exe is not code signed, so Windows SmartScreen may warn you the first time. Click **More info** and **Run anyway**, or build it yourself from source.

## Build from source

Requirements: Node.js 20 or newer. Python 3 with Pillow is only needed if you change the logo.

```bash
git clone https://github.com/plscallmemoon/sorrel-browser.git
cd sorrel-browser
npm install
npm start          # run in development
npm run dist       # build dist/Sorrel.exe (portable)
npm run dist:installer   # installer: dist/Sorrel-Setup.exe (NSIS, no wine needed)
```

The Windows build also works from Linux or macOS (no wine needed).

## Make it your own

Sorrel supports **brands**: a name, a logo and default colours. See [brands/README.md](brands/README.md).

```bash
node scripts/apply-brand.js path/to/your-brand
npm run dist
```

## Translations

All strings live in [`ui/i18n.js`](ui/i18n.js) (copied to `pages/i18n.js`). To add a language, add its code to `LANGS` and one more column to every entry. Pull requests with fixes are welcome.

## Keyboard shortcuts

| Keys | Action |
|---|---|
| Ctrl+T / Ctrl+W | New tab / close tab |
| Ctrl+Shift+N | Private tab |
| Ctrl+Tab / Ctrl+Shift+Tab | Next / previous tab |
| Ctrl+L | Focus address bar |
| Ctrl+R or F5 | Reload |
| Ctrl+D | Bookmark page |
| Ctrl+F | Find on page |
| Ctrl+Plus / Ctrl+Minus / Ctrl+0 | Zoom in / out / reset |
| Alt+R | Reader view |
| Ctrl+Shift+F | Search all tabs |
| Ctrl+Shift+. / Ctrl+Shift+, | Video faster / slower |
| Shift + click | Link preview |
| Ctrl+H / Ctrl+J | History / downloads |
| Alt+← / Alt+→ | Back / forward |
| F11 | Fullscreen |
| Ctrl+S / Ctrl+P / Ctrl+O | Save page / print / open a file |
| Ctrl+U / F12 | Page source / developer tools |
| Ctrl+Shift+T | Reopen closed tab |
| Ctrl+1 … Ctrl+8 / Ctrl+9 | Go to tab 1 to 8 / last tab |
| Ctrl+Shift+R | Reload without cache |
| Ctrl+, | Settings as a tab |
| Ctrl+Shift+L | Lock the browser |
| Esc | Stop loading |

## Project layout

```
main.js          Electron main process: window, tabs, ad blocker, vault, storage
preload-ui.js    Bridge between the browser UI and main
preload-tab.js   Runs in web pages: login capture and autofill, start page API
ui/              Browser chrome (tabs, toolbar, side panel), i18n.js (translations), palette.js (colours)
pages/           Internal pages (start page, error page)
brands/          Name, logo and default colours
scripts/         Helper scripts
```

## Disclaimer

Sorrel is a hobby project and comes without any warranty (see [LICENSE](LICENSE)).
The password vault has not been audited. Ad blocking may break some websites; you can switch it off with one click.
Google, Bing, DuckDuckGo, Startpage, Ecosia and Brave are trademarks of their respective owners. Sorrel is not affiliated with any of them.
Third party licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

## Deutsch

Sorrel ist ein kleiner Desktop Browser für Windows mit eingebautem Werbeblocker, verschlüsseltem Passwort Tresor und frei wählbaren Farben. Die Oberfläche startet auf Englisch und kann in den Einstellungen auf Deutsch, Spanisch, Französisch, Chinesisch oder Japanisch umgestellt werden.

**Funktionen:** Tabs mit Drag and Drop, Werbe und Tracker Blocker, eigene Startseite, Suchmaschine wählbar, Lesezeichen, Verlauf und Downloads im Seitenpanel, Strg+F Suche, Leseansicht, Bild in Bild, Screenshots der ganzen Seite, Tab Gruppen, Arbeitsbereiche, Split View, Container Tabs, Web Apps in der Seitenleiste, Fokus Modus, Notizen pro Seite, Zeit Statistik, Installer als Standardbrowser, Lautstärke pro Tab, Video Tempo überall, Dunkelmodus pro Seite, Link Vorschau mit Shift Klick, Seiten beobachten mit Benachrichtigung, Suche über alle Tabs, Internet Archive bei toten Links, Tab Archiv, Tab Vorschau beim Hovern, Hinweis bei doppelten Tabs, QR Code fürs Handy, Farbpipette, Passwort Generator, Bild rückwärts suchen, automatisch sortierte Downloads, Browser Sperre mit eigenem Passwort und verschlüsselten Daten, Popup Blocker und strenger Modus wie uBlock, Einstellungen und Verlauf auch als eigener Tab, Drag and Drop aufs Plus, Meine Seiten für eigene HTML Dateien, Chrome Tastenkürzel, flüssige Scrollleiste, Passwort Tresor mit AES 256, Master Passwort, Wiederherstellung per Code plus Sicherheitsfrage, CSV Import und Backup, Website Berechtigungen nur nach Nachfrage, HTTPS zuerst, private Tabs, Autostart, eigene Akzentfarbe mit automatisch passender Palette, Dunkel und Hell Modus, schlafende Tabs und ein Modus mit weniger Animationen für schwächere PCs.

**Datenschutz:** Keine Telemetrie, keine Konten. Verlauf, Lesezeichen und Einstellungen werden lokal mit Windows DPAPI verschlüsselt. Der Tresor ist mit deinem Master Passwort verschlüsselt und kann ohne dieses Passwort nicht wiederhergestellt werden.

**Starten:** `Sorrel.exe` unter Releases herunterladen und starten. Da die Datei nicht signiert ist, kann Windows beim ersten Start warnen („Weitere Informationen“ und dann „Trotzdem ausführen“).

**Selbst bauen:** `npm install`, dann `npm run dist`.

Hobbyprojekt ohne Gewähr, Lizenz: MIT.
