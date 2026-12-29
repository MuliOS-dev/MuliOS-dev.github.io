# MuliOS website

Source for https://mulios-dev.github.io/. Plain HTML, CSS and JavaScript. There is no build step: push to `main` and GitHub Pages serves the files.

## Layout

- `index.html`, `styles.css`, `script.js`: English home page. The download panel and recent commits are loaded live from the public GitHub API.
- `assets/screenshots/`: the three plates in the hero screenshot viewer, named after the version they show.
- `favicon.png`, `assets/apple-touch-icon.png`: small icons made from `ArchMuli-nobg.png`.
- `fr-FR/`, `nb-NB/`, `ru-RU/`, `sv-SE/`, `vi-VN/`: translated pages. They still use older HTML that does not match the current stylesheets, so the new home page does not link to them yet. They need their own update.
- `arch-a26.html`: first stable release page from September 2026 (older layout, not linked from the new home page).

## Changing the showcase screenshots

1. Save new screenshots to `assets/screenshots/` as WebP, 16:9 (1600x900 is ideal). Put the version in the file name, for example `desktop-26.12.07-stable.webp`, so browsers do not keep an old copy.
2. In `index.html`, search for `26.12.06-stable`. Replace it in the hero line, in the viewer label (`aria-label`), and in the plate strip. Each `.plate-panel` also has `data-title` and `data-note` for the caption strip.
3. Update the `src` and `alt` text of the three `<img>` tags. Keep the first plate as the default (no `hidden` attribute).

## Changing text

All home page copy is plain HTML in `index.html`. Fonts come from Google Fonts: Anybody (headlines), Hanken Grotesk (text) and DM Mono (version stamps, repo data).
