# AGENTS.md — CoreBase Solutions Website (`Shaeeg/CoreBase-Website`)

> **MANDATORY AGENT RULE — KEEP THIS FILE UPDATED ON EVERY SIGNIFICANT CHANGE**
>
> Whenever you add pages, change languages/i18n behavior, update the contact/analytics backend, or modify deployment/domain configuration, update this `AGENTS.md` before committing so any machine pulling `master` has complete context.
>
> **SECURITY RULE:** Never commit `backend/.env`, Odoo API keys, database URLs, `ADMIN_PASSWORD`, or `SECRET_KEY` to this repository.

---

## 1. Project Overview

- **Brand / Domain:** **CoreBase Solutions** — `https://corebase.az` (GitHub Pages via `CNAME`)
- **Admin Analytics Subdomain:** `https://admin.corebase.az` (points to the Flask backend on Render; `/` redirects to `/admin`)
- **GitHub Repo:** `https://github.com/Shaeeg/CoreBase-Website` (default branch: **`master`**)
- **Architecture:**
  1. **Static Frontend (repo root):** Pure HTML5 + Tailwind CSS (CDN) + custom CSS design tokens (`static/css/style.css`) + Vanilla JS (`static/js/main.js`) with 4-language i18n (`az`, `en`, `ru`, `tr`), OS-synced dark/light mode, and 20 dedicated IT/Odoo service category pages. Zero build step required.
  2. **Flask API Backend (`backend/`):** Deployed separately on Render (`https://corebase-backend-3wgk.onrender.com`). Handles contact form submissions → Odoo `crm.lead` creation via XML-RPC, anonymous page-view/click analytics stored in PostgreSQL, and a password-protected `/admin` dashboard.

---

## 2. Repository Structure

```text
CoreBase-Website/
├── index.html                  # Homepage (hero, split editorial bands, bento cards, contact form)
├── about.html                  # About CoreBase Solutions
├── services.html               # Services Hub (filterable/searchable 20 categories)
├── ru/
│   └── services.html           # Statically pre-rendered Russian services page (SEO / hreflang)
├── tr/
│   └── services.html           # Statically pre-rendered Turkish services page (SEO / hreflang)
├── services/                   # 20 individual service detail pages (data-root="../")
│   ├── ai-automation.html
│   ├── backup-recovery.html
│   ├── cloud-devops.html
│   ├── corporate-email-hosting.html
│   ├── custom-software.html
│   ├── cybersecurity.html
│   ├── data-analytics-bi.html
│   ├── database-management.html
│   ├── ecommerce.html
│   ├── erp-crm.html
│   ├── it-consulting-audit.html
│   ├── it-outsourcing.html
│   ├── mobile-apps.html
│   ├── qa-testing.html
│   ├── seo-digital-marketing.html
│   ├── server-administration.html
│   ├── system-integration.html
│   ├── ui-ux-design.html
│   ├── virtual-telephony.html
│   └── web-development.html
├── static/
│   ├── css/style.css           # Design tokens, dark/light theme variables, WCAG 2.2 AA focus styles, animations
│   ├── js/main.js              # Theme toggle, i18n loader, typed hero effect, service filter/search, analytics beacons, contact form
│   ├── images/favicon.svg
│   └── translations/           # JSON i18n dictionaries
│       ├── az.json             # Azerbaijani (default)
│       ├── en.json             # English
│       ├── ru.json             # Russian
│       └── tr.json             # Turkish
├── backend/                    # Flask API deployed on Render (Root Directory: backend)
│   ├── app.py                  # Endpoints, CORS, rate limiting, admin auth
│   ├── db.py                   # psycopg3 connection pool + page_view / click_event tables
│   ├── odoo_client.py          # Odoo XML-RPC client (creates crm.lead)
│   ├── templates/              # admin_login.html, admin_dashboard.html
│   ├── requirements.txt        # Flask 3.0.3, flask-cors, Flask-Limiter, python-dotenv, gunicorn, psycopg[binary,pool]
│   ├── Procfile                # web: gunicorn app:app
│   ├── .env.example            # Required backend env vars reference
│   └── README.md               # Backend setup & Render deployment guide
├── CNAME                       # Custom domain: corebase.az
├── .nojekyll                   # Disable Jekyll processing on GitHub Pages
├── robots.txt                  # Points crawlers to https://corebase.az/sitemap.xml
└── sitemap.xml                 # Keep updated whenever pages are added/removed
```

---

## 3. Frontend Conventions & Critical Details

### Localization (i18n)
- **Supported languages:** `SUPPORTED_LANGS = ['az', 'en', 'ru', 'tr']` (default fallback: **`az`**).
- **Resolution order (`resolveInitialLang()` in `static/js/main.js`):**
  1. `?lang=<code>` query parameter
  2. `<html data-static-lang="...">` or pathname prefix (`/ru/...`, `/tr/...`)
  3. `localStorage.getItem('corebase_lang')`
  4. Default `'az'`
- **Relative asset prefix (`rootPrefix`):** Pages in subdirectories (`services/*.html`, `ru/*.html`, `tr/*.html`) must set `<html data-root="../">`; `main.js` also includes a pathname fallback for `/ru/*`, `/tr/*`, and `/services/*`.
- **Pre-rendered static language pages (`ru/services.html`, `tr/services.html`):** When `staticLang === currentLang`, `main.js` skips the redundant translation JSON fetch to avoid overwriting pre-rendered HTML. When editing `services.html` structure or service entries, keep `ru/services.html`, `tr/services.html`, and all 4 translation files in `static/translations/` in sync.
- **Typed hero words:** Maintained inline in `wordsByLang` inside `static/js/main.js` across all 4 languages.
- **Branding rule:** Use "Odoo Specialists" (not "Odoo Partner") per copy guidelines (`ee2b5f7`).

### Theme, Styling & Accessibility
- **Design tokens (`static/css/style.css`):** Brand palette uses Odoo Purple (`#714B67`), Deep Navy (`#0B1120`), and Accent Orange (`#FF6600`), with Display font `Plus Jakarta Sans` and body font `Inter`.
- **Dark / Light Mode:** Follows OS `prefers-color-scheme` automatically, with manual `.theme-toggle-btn` toggle persisted in `localStorage` (`corebase_theme`) and applied early via an inline `<head>` script to prevent flash of wrong theme.
- **Accessibility:** Maintain WCAG 2.2 AA contrast, `.skip-link`, `:focus-visible` outlines, `aria-expanded` / `Escape` handling on mobile menu, and `prefers-reduced-motion` guards.

### Contact Form, Analytics & GTM
- **API endpoints in `static/js/main.js`:**
  - `CONTACT_API_URL = 'https://corebase-backend-3wgk.onrender.com/api/contact'`
  - `TRACK_API_BASE = 'https://corebase-backend-3wgk.onrender.com'`
- **Honeypot:** Contact form includes a hidden `#website` field; bots that fill it receive a silent fake success without touching Odoo.
- **GTM & Google Ads conversion tracking:** All public HTML pages include the Google tag (`gtag.js`) for `AW-18567471707` inside `<head>` while keeping `window.dataLayer` intact. Successful `#contactForm` submissions (`response.ok && result.success`) push `{ event: 'contact_form_success' }` to `window.dataLayer` and fire a guarded `window.gtag('event', 'conversion', { send_to: 'AW-18567471707/--xCCJq_4rUdENvE1JVF', value: 1.0, currency: 'USD' })`.
- **Anonymous tracking:** Uses a random UUID in `localStorage` (`corebase_vid`) with `navigator.sendBeacon` to `/api/track/pageview` and `/api/track/click` (auto-tracks `tel:`, `mailto:`, and `[data-track]` clicks).

---

## 4. Backend (`backend/`) Summary

- **Endpoints:**
  - `GET /` — redirects `admin.corebase.az` to `/admin`; otherwise returns `{"status": "ok"}`.
  - `GET /healthz` — health check.
  - `POST /api/contact` (rate limit: `10/hour`) — validates `name`, `company`, `phone` (plus honeypot `website`) and creates a `crm.lead` in Odoo via XML-RPC (`odoo_client.py`).
  - `POST /api/track/pageview` (`60/min`) & `POST /api/track/click` (`120/min`) — writes to PostgreSQL (`page_view`, `click_event`; schema auto-created in `db.py`). Gracefully no-ops if `DATABASE_URL` is unset.
  - `GET/POST /admin`, `GET /admin/dashboard`, `GET /admin/logout` — cookie-session analytics dashboard (`ADMIN_PASSWORD` checked via `secrets.compare_digest`, 14-day `HttpOnly`/`SameSite=Lax` cookie signed with `SECRET_KEY`).
- **Required Render Environment Variables:** `ODOO_URL`, `ODOO_DB`, `ODOO_USERNAME`, `ODOO_API_KEY`, `ALLOWED_ORIGINS`, `DATABASE_URL`, `ADMIN_PASSWORD`, `SECRET_KEY` (see `backend/.env.example`).

---

## 5. Local Development & Verification

### Frontend (Static Site)
```bash
# Serve from repository root (no build step)
python3 -m http.server 8000
# Open http://127.0.0.1:8000 (test ?lang=az, ?lang=en, ?lang=ru, ?lang=tr, /ru/services.html, /tr/services.html)
```

### Backend (Flask API)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill local credentials; never commit .env
python3 app.py         # runs on http://127.0.0.1:5000
```

### Pre-Push Checklist
- Verify all 4 translation JSON files (`static/translations/{az,en,ru,tr}.json`) parse as valid JSON with matching keys when adding copy.
- Check dark/light mode and mobile viewport widths when editing CSS/HTML.
- Update `sitemap.xml` (`<lastmod>` and URLs) if pages are added or changed.
- Confirm `git status` does not include `backend/.env` or local virtualenv files.
- Push to `origin/master` (GitHub Pages deploys the static site automatically; Render auto-deploys `backend/`).
