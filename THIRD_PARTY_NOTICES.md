# Third party notices

Sorrel itself is released under the MIT License (see `LICENSE`).
It builds on the following third party software and assets. All of them keep their own licenses.

## Runtime and libraries

| Component | License | Notes |
|---|---|---|
| [Electron](https://github.com/electron/electron) | MIT | Bundles Chromium and Node.js. Their licenses ship with every build as `LICENSE.electron.txt` and `LICENSES.chromium.html`. |
| [@ghostery/adblocker-electron](https://github.com/ghostery/adblocker) and related `@ghostery/*`, `@remusao/*` packages | MPL-2.0 | Used unmodified as npm dependencies. Source: https://github.com/ghostery/adblocker |
| [cross-fetch](https://github.com/lquixada/cross-fetch) | MIT | |
| [@mozilla/readability](https://github.com/mozilla/readability) | Apache-2.0 | Used unmodified for the reader view. |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | MIT | By Kazuhiko Arase. Used unmodified to draw QR codes locally. "QR Code" is a registered trademark of DENSO WAVE INCORPORATED. |
| [tldts](https://github.com/remusao/tldts) | MIT | |
| Other transitive npm dependencies | MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, BlueOak-1.0.0 | Full license texts are included inside `node_modules` and the packaged app. Run `npm ls --omit=dev --all` to list them. |

Build time only (not shipped): electron-builder (MIT), resedit (MIT), NSIS (zlib/libpng license) for the installer.

## Fonts

| Font | License | File |
|---|---|---|
| [Space Grotesk](https://github.com/floriankarsten/space-grotesk) | SIL Open Font License 1.1 | `ui/fonts/OFL-SpaceGrotesk.txt` |
| [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) | SIL Open Font License 1.1 | `ui/fonts/OFL-JetBrainsMono.txt` |

The fonts are redistributed unmodified as subsets in WOFF2 format, as allowed by the OFL.

## Filter lists

Sorrel does not ship any ad block filter lists. On first start and once a day it downloads public lists and
compiles them locally: EasyList, EasyPrivacy and Peter Lowe's list (from Ghostery's GitHub mirror) and the
uBlock Origin lists (from the uBlockOrigin/uAssets GitHub repository, with Ghostery's mirror as fallback).
Those lists are maintained by their respective authors and are subject to their own licenses
(EasyList: GPLv3 / CC BY-SA 3.0, uBlock Origin filters: GPLv3).

## Logo

The Sorrel leaf logo (`brands/sorrel/logo.svg`) was made for this project and is covered by the MIT License of this repository.

## Trademarks

Google, Google Lens, Bing, DuckDuckGo, Startpage, Ecosia, Brave, TinEye and Yandex are trademarks of their respective owners.
Sorrel is an independent project and is not affiliated with, endorsed by or sponsored by any of them.
Their names are only used to let you pick a search engine. No logos of these companies are included.
