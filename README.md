# PublicitySites.com

Marketing site for PublicitySites.com — a single static page, no build step.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The entire page: hero, style carousel, pricing, portfolio, FAQ, CTAs |
| `styles.css` | All styling |
| `logo-light.png` | Logo for dark surfaces (nav, hero, footer) |
| `logo.png` | Logo for light surfaces |
| `og-image.png` | Social share card (1200×630) |
| `404.html` | Branded not-found page |

Edit and open `index.html` in a browser — that's the whole workflow.

## Deployment

Pushing to `master` publishes the site through `.github/workflows/deploy.yml`
(GitHub Pages). Two one-time setup steps are required before the first deploy:

1. **Enable Pages** — repo Settings → Pages → Source: **GitHub Actions**.
2. **Point the domain** — at the registrar for `publicitysites.com`, create:

   | Type | Name | Value |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `firwtr.github.io` |

   The `CNAME` file in this repo tells Pages to serve the custom domain. Once DNS
   resolves, tick **Enforce HTTPS** in Settings → Pages.

DNS can take a few hours to propagate. Until then the site is live at
`https://firwtr.github.io/publicitysites-website/`.

## Contact details in the page

Phone `(360) 605-0692` and email `firwtroffice@gmail.com` appear in several
places (nav, hero, pricing cards, bottom CTA, footer, and the JSON-LD block at
the end of `index.html`). Update all of them together if either changes.
