# DuckPond winter beta 0.1.6

Merge these paths into the root of Umbraprint/duckpond; retain all other files and existing cloud/celestial assets. The ZIP is an update, not a full repository.

- DuckPond.css
- js/DuckPond.user.js
- wallpapers/winter/{morning,twilight,midnight}.webp (sky corrections), sky-mask.png
- effects/winter/snowman-{morning,day,twilight,midnight}.png, snowman-position.json

After GitHub Pages deploys, use https://umbraprint.github.io/duckpond/DuckPond.css?v=0.1.6 in LST. Replace the existing Tampermonkey script with the packaged script, do not install a second copy. Refresh LST. The v0.1.5 chat module and saved settings are unchanged.

The cloud engine uses the exact six-sprite configuration from the approved moving cloud preview at 1x natural speed. The new snowman remains an independent overlay with a faded foot and contact shadow, matching the approved reference position rather than baking the reference into the wallpaper. Morning and midnight use their original sky palettes with the repaired mask. Fine mask edges may still be visible.
