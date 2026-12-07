# Autosloperij J. Weber website

Static brochure site, Astro 7 on Node 24 (`.nvmrc`; run `nvm use 24` before npm commands).

## Deployment: main auto-deploys

Every push to `main` triggers the GitHub Pages deploy workflow and rebuilds the live site. Therefore:

- Work on a feature branch, never directly on `main`.
- Merge and push to `main` only when the change is meant to go live.
- Dev-only changes (tooling, docs, tests) still trigger a rebuild when they land on `main`, so batch them with content changes where possible.
- Dependabot minor and patch pull requests merge themselves once the `Build and test` check passes (`dependabot-auto-merge.yml`, plus a ruleset on `main` that requires the check; admins bypass it, so a direct push still works). Those merges go through `GITHUB_TOKEN` and therefore do not start the deploy: the bumped dependencies go live with the next push to `main`. Majors wait for a manual review.

## Commands

- `npm run build && npm test` is the verification pair; tests assert dist invariants (tel: links, zero client JS, JSON-LD, sitemap).
- `npm run dev` serves the site at http://localhost:4321/ for local preview.

## Conventions

- Company facts (phone, address, hours, KvK) live only in `src/data/bedrijf.json`; page copy lives in `src/content/`. Never hardcode these in components.
- `design/` is the design agent's frozen deliverable; never edit it. `src/styles/global.css` started as a byte-identical copy and now evolves from it (UI-feedback changes are marked with dated comments).
- Branding: always "Autosloperij J. Weber" or "Sloperij Weber", never a bare "Weber" (protected trademark of the barbecue brand).
- Internal links go through `pad()` from `src/lib/pad.ts` (GitHub Pages base-path handling).
