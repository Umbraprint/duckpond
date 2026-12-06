DuckPond v0.1.24 — Seasonal UI integration

Replace DuckPond.css and js/DuckPond.user.js in Umbraprint/duckpond. Keep all existing wallpaper, cloud and effect folders.
Use the same GitHub Pages CSS URL. Update the installed Tampermonkey script with the new userscript if automatic updating has not happened.
Season selector: Automatic follows meteorological seasons (Northern Hemisphere); existing explicit saved seasons are preserved. Select Automatic to restore calendar switching.
Without Tampermonkey the CSS falls back to winter daytime.
All palette colors are defined in CSS; the script sets the existing dp2 season and period attributes.
