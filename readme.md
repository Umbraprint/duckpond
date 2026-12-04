# DuckPond 2.0 — Winter beta 0.1.0

This is the first winter-only test build for LST. It preserves the approved v5 UI rules and credits, with a new cool winter palette, centered 1024px Revel-inspired desktop layout and independent winter assets. The other seasons and rubber duck animations are not included yet.

## Install on GitHub Pages

1. Extract the ZIP and merge its `DuckPond-2.0/` folder into the existing `umbraprint/lstcss` repository. Keep the subfolders and filenames intact. The old v5 CSS is not part of this package and should not be overwritten.
2. Once Pages publishes the files, set LST's External CSS Stylesheet to `https://umbraprint.github.io/lstcss/DuckPond-2.0/DuckPond.css`. Use the horizontal navigation layout (the v5 Galactic base is the starting point).
3. Install `https://umbraprint.github.io/lstcss/DuckPond-2.0/js/DuckPond.user.js` in Tampermonkey. Disable the older Duck Sounds script for this beta; its old duck coordinates do not match the winter scene.
4. Reload LST. The new script activates winter scenery only when the new stylesheet is detected. The chat controls can operate independently of the theme.

Without the userscript, the stylesheet shows the static daytime winter background and centered layout. The userscript handles the clock and animated scene, plus chat controls. There is only one CSS file to select in LST.

## Clock

Uses local browser time: midnight 00–06, morning 06–12, day 12–18, twilight 18–00. Winter is forced for this beta. Six independently moving clouds reuse the approved cloud assets; their positions persist across the lighting changes. The solar rays rotate slowly; the moon halo is steady. Snow is a separate CSS animation and the snowman is a separate image.

## Chat

Use the down chevron in the header to minimize, and the bottom dock to restore. The cog lets you choose manual (default) or automatic after five minutes of inactivity. The preference is saved locally. Automatic mode will not minimize if a visible chat editor contains an unsent draft. Manual collapse leaves the real chat DOM and its original page space intact (other panels stay in place). No network requests are made by the chat module. It does not send messages or reconnect the chat itself.

## Testing and limits

Browser mockup tested with Chromium: 1024px desktop width at 1920x1080, independent cloud motion, four clock boundaries with retained cloud nodes, manual collapse/restore, retained draft, simulated inactivity and automatic draft guard. Tests used local embedded assets and a local storage shim because direct local navigation was blocked in the test environment. The actual LST site has not been tested; the private LST HTML, chat lifecycle, CSP/CORS, GitHub Pages publication and navigation fit must be verified there. The selector targets `section.chatV2` and its `.chatV2__header`, with legacy UNIT3D fallback. This is a Revel-inspired layout, not a byte-for-byte copy of the native Revel theme. The 4K images are the approved upscaled winter backgrounds, with existing sky mask imperfections. The old v5 credited footer art links remain. No GitHub changes were made.
