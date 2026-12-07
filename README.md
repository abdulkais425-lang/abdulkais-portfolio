# ABDULKAIS — Personal Portfolio Website

Personal portfolio website for **Abdul Kais** (`https://abdulkais.com`), a Web Designer & Digital Marketing Specialist based in Kumbala, Kasaragod, Kerala, India.

## Pages & Structure

- `/` (`index.html`) — Home page with hero, introduction, selected projects, skills, experience timeline, services overview, FAQ, and contact CTA.
- `/about/` (`about/index.html`) — Background, design approach, work experience, education, and full skills matrix.
- `/projects/` (`projects/index.html`) — Filterable project gallery (`All Projects`, `WordPress`, `Shopify`, `Website Design`, `Digital Marketing`).
- `/projects/<slug>/` — Dedicated case studies for PA Graphics, Al-Furqan Educational Trust, Zaatar Restaurant, MY12 Creations, BNN Chartered Accountants, and Meera Animation.
- `/services/` (`services/index.html`) — Service scopes and 4-step workflow.
- `/contact/` (`contact/index.html`) — Validated contact form (Email / WhatsApp handoff, Formspree-ready via `data-endpoint`) and direct contact links.

## SEO & Performance Features

- Unique `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph, and JSON-LD structured data (`WebSite`, `Person`, `AboutPage`, `Service`, `ContactPage`, `CreativeWork`).
- `sitemap.xml` and `robots.txt`.
- Zero framework bloat, explicit image dimensions, `fetchpriority="high"` on LCP portrait, and automatic OS light/dark + manual FOUC-free toggle.

## Deploying to GitHub & Render

1. Create a new empty repository on GitHub (e.g., `abdulkais-portfolio`).
2. Push this repository:
   ```bash
   git remote add origin https://github.com/<your-username>/abdulkais-portfolio.git
   git push -u origin main
   ```
3. On [Render](https://render.com):
   - Click **New +** -> **Blueprint** (or **Static Site**), connect your GitHub repository.
   - `render.yaml` automatically configures the Static Site (`staticPublishPath: .`), security headers, and caching.
   - Optionally point your custom domain `abdulkais.com` in Render's **Settings -> Custom Domains**.
