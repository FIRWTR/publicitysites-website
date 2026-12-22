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

Hosted on **Vercel**. `publicitysites.com` already has its DNS pointed there
(A records on `76.76.21.21`, nameservers at TopDNS), so no DNS changes are
needed — the domain just has to be attached to the Vercel project.

One-time setup:

1. In Vercel, **Add New → Project** and import `FIRWTR/publicitysites-website`.
2. Framework preset: **Other**. No build command, no output directory — the
   repo root is the site.
3. Project **Settings → Domains** → add `publicitysites.com` and
   `www.publicitysites.com`.

After that, every push to `master` deploys automatically, and pull requests get
their own preview URL.

`vercel.json` sets clean URLs, a day of image caching, and two security headers.
`404.html` is served for unknown paths automatically.

> If Vercel says the domain is already in use by another project, it's attached
> to a different Vercel account — the one whose DNS records are live now. Either
> remove it from that account, or repoint the A records at the registrar.

## Contact details in the page

Phone `(360) 605-0692` and email `firwtroffice@gmail.com` appear in several
places (nav, hero, pricing cards, bottom CTA, footer, and the JSON-LD block at
the end of `index.html`). Update all of them together if either changes.

## Video pipeline

`video-pipeline/` holds the short-form video production pipeline (Remotion,
ElevenLabs, FFmpeg) used to make client shorts. It is separate from the
website and excluded from the Vercel deploy by `.vercelignore`. See
`video-pipeline/README.md`.
