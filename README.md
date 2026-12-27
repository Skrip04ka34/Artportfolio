# dariadraws.com

Static site served by GitHub Pages.

- `data/works.json`, `data/about.json`, `data/home.json`: all content
- `assets/build.js`: turns the data into the HTML pages. Run `node assets/build.js` after editing data or templates by hand. The admin center does this itself.
- `studio/`: admin center. The password decrypts a GitHub access key in the browser (`studio/vault.json`), and each save is one commit to `main`.
- `images/w/`: web-sized pictures only, 1400 px at most, 2400 px for long canvases. Do not add originals: this repository is public.

HTML files in the root and in `works/` are generated, so edits made there by hand are lost.
