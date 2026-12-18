## Downloads

| File | What it is |
|---|---|
| `Sorrel-Setup.exe` | Installer (per user, no admin rights). Lets you make Sorrel your default browser. |
| `Sorrel.exe` | Portable version, no installation needed. |
| `SHA256SUMS.txt` | Checksums to verify the downloads. |

The files are built automatically by GitHub Actions from this exact tag and appear here a few minutes after publishing. They are not code signed, so Windows SmartScreen may warn the first time: click **More info** and **Run anyway**.

## New in 1.4

- **Browser lock** with its own password (Settings → Browser lock). Asked at start, after inactivity and when Windows locks. History, bookmarks, notes, settings and My pages are then encrypted with it. A recovery code helps if you forget the password
- **Popup blocker**: ad tabs that open when you click anywhere on a page are blocked, real links still open. A bar lets you open it anyway or allow the site
- **Strict mode** like uBlock's hard mode: all third party scripts and frames are blocked. Switch it off for one site in the shield menu
- **Better against "please disable your ad blocker"**: the uBlock Origin lists now come fresh from uBlock Origin every day, and their fixes now also reach embedded video players (before they only worked in the top frame)
- **Pause per site**: click the shield and pause the ad blocker for a site and its embedded players, popups stay blocked
- **Panels as tabs**: settings, history, downloads and the other panels can also open as their own full page tab (button next to close, or Ctrl+,)
- **Drag and drop**: drop images, files or links on the + button, the tab strip or the start page to open them
- **My pages**: keep your own HTML files inside the browser and open them any time
- **Chrome shortcuts**: Ctrl+S, Ctrl+P, Ctrl+O, Ctrl+U, F12, Ctrl+Shift+T, Ctrl+1 to 9, Ctrl+Shift+R, Esc
- **Liquid scrollbar** with a little delay and jiggle physics, also on websites (can be switched off)
- When the window is maximised, the very top edge of the screen still hits the tabs and window buttons
- Closed tabs are now muted, stopped and destroyed immediately
- Also from 1.3: tab preview, duplicate tab hint, QR code, colour picker, password generator, reverse image search, download sorter

---

**Deutsch:** Neu in 1.4 sind die Browser Sperre mit eigenem Passwort und verschlüsselten Daten, Popup Blocker und strenger Modus wie bei uBlock, bessere Umgehung von „Bitte Adblocker ausschalten“ auch in eingebetteten Video Playern, Adblocker pro Seite pausieren, alle Panels auch als eigener Tab, Drag and Drop aufs Plus, Meine Seiten für eigene HTML Dateien, Chrome Tastenkürzel, die flüssige Scrollleiste und klickbare Tabs am oberen Bildschirmrand im Vollbild. Geschlossene Tabs werden jetzt sofort komplett beendet.
