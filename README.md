# Sairam Web Studio - Client Websites Live Preview Showcase

A lightweight, Google SEO optimized business portfolio showcasing **live interactive previews** of client websites across Desktop, Tablet, and Mobile viewports.

## Features
- **Clean Public Agency View**: Admin/CMS controls (`Manage Clients`, `+ Add Client Site`) are hidden from public visitors by default for a clean, trustworthy client presentation on GitHub Pages.
- **Hidden Owner Shortcut**: Press **`Ctrl + Shift + M`** (or `Cmd + Shift + M` on Mac) anytime to open Studio CMS, add/remove client websites, test them live, and click **Export `clients-data.js`** to download the updated config file for GitHub commit.
- **On-Demand Fast PageSpeed Architecture**: Showcase cards render zero-network CSS wireframe previews initially and only mount live `<iframe>`s when **Load Live** or **Live Preview** is clicked.
- **Multi-Device Studio Modal**: Switch live between **Desktop**, **Tablet (`768px`)**, and **Mobile (`390px`)**, read the full case study drawer, and message directly via **`wa.me/917504541161`**.
- **Google SEO Ready**: Includes `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `assets/og-cover.svg`, canonical link, Open Graph / Twitter metadata, semantic HTML5 landmarks, and Schema.org JSON-LD (`WebSite`, `ProfessionalService`, `CollectionPage`, `FAQPage`).

## Deploying to GitHub Pages
1. Create a repository on GitHub (e.g., `sairam-web-developer-portfolio`).
2. Upload all files from this folder (`index.html`, `styles.css`, `app.js`, `clients-data.js`, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `assets/`, `clients/`).
3. Go to **Repository Settings → Pages → Deploy from a branch (`main` / `root`)** and click **Save**.
4. If your GitHub Pages repository name differs from `sairam-web-developer-portfolio`, update the URL in `index.html` (`canonical` / `og:url` / JSON-LD), `robots.txt`, and `sitemap.xml`.

## Adding Future Client Websites
- **Option A (Via Code):** Add a new entry to `window.SAIRAM_PORTFOLIO_CONFIG.clients` inside `clients-data.js` and push to GitHub.
- **Option B (Via Admin UI):** Press `Ctrl + Shift + M`, add your client entry, click **Export `clients-data.js`**, replace `clients-data.js`, and push to GitHub.
