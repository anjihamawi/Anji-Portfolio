# Anji Ayman Hamwi — LEGO AI Portfolio

> Life is LEGO. Technology is LEGO. Intelligence is LEGO.

Personal research portfolio unified under the **LEGO** philosophy: **LEGO Security** (FL-TWIN, *Scientific Reports* 2026), **LEGO Language**, **LEGO Task**, **LEGO Knowledge**, **LEGO Inference & Compression** (QIRA & Quantum Compression), **LEGO FlyMind** (S(AI)), and **LEGO Physical AI**.

## Automatic Live Publications Sync
Every research section automatically checks live academic indexes (**OpenAlex** Author ID `A5139009053` + **Crossref**) directly in the browser via `scholar-sync.js`, AND `.github/workflows/sync-publications.yml` runs daily on GitHub to sync OpenAlex, Crossref, and arXiv into `data/publications.json`. Any newly published paper is automatically classified and placed under its matching LEGO section with zero manual edits.

To point every **Google Scholar ↗** button to your exact personal profile URL, set `googleScholarUrl` at the top of `scholar-sync.js` (e.g., `https://scholar.google.com/citations?user=YOUR_ID`).

## Publish on GitHub Pages
1. Create a repository named `<your-username>.github.io` (or any name).
2. Upload `index.html`, `motion.js`, `scholar-sync.js`, `data/`, `assets/`, `.github/`, and `README.md`.
3. Go to **Settings → Pages → Build and deployment**, set Source to **Deploy from a branch**, choose `main` / `root`, and save.
4. Your site will be live at `https://<your-username>.github.io/` and will keep its publications updated automatically.
