# MSH Prime – Static Website (v4.3.16)

## GitHub Pages
1. Extract the ZIP and upload all files and folders from its root to a GitHub repository (including `index.html`, `assets/`, and `.nojekyll`).
2. In Settings → Pages, select Deploy from a branch, branch `main`, folder `/ (root)`, and Save.
3. The site works on a repository subpath or a custom domain. No WordPress, PHP, npm or build process is needed.

All ten HTML pages are located directly in the repository root. Images, videos and gallery scripts remain in `assets/`.

## Local preview
Open `index.html` in a browser, or run `python -m http.server 8000` from this folder.

The original contact forms use `mailto:` and open the visitor's email application; they do not send through a backend. The contact email has been set to `info@msh-prime.de`. This export uses the defaults from the provided plugin, not any separate live Elementor database edits. Original Google Fonts integration and legal text are retained; review privacy information for the new hosting provider before publication.
