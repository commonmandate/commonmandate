# Common Mandate

*Open Governance: by all, for all*

Common Mandate is an open, step-by-step model for democracies in which citizens decide *what* their country needs and *how* to achieve it, every proposal shows its full cost and consequences, and every coin of public money is visible. It builds on mechanisms tried around the world, is honest about which parts are untested, and can be adopted step by step by any town, region or country on the strength of results. It is a first draft, and it needs people who know more to challenge and improve it.

This repository contains the whole project: the texts, the website and the tooling.

## What's here

| Path | What it is |
|---|---|
| `content/en/manifesto.md` | The citizen manifesto: short and plain-language |
| `content/en/white-paper.md` | The white paper for policymakers and researchers |
| `content/en/presentation.md` | The slide deck (each `---` starts a new slide) |
| `content/en/*.md` | The other website pages |
| `content/<lang>/` | Translations (see `TRANSLATING.md`) |
| `library/` | The Library of what works: template and entries |
| `assets/` | Styles, scripts and icons for the website |
| `build.js` | Builds the static website into `dist/` |
| `config.json` | Site name, URLs and language list |

## Build the website

Requires Node.js 18 or newer.

```bash
npm install
npm run build      # writes the site to dist/
npm run serve      # previews it at http://localhost:8080
```

The site is fully static: no cookies, no trackers, no third-party requests. It can be hosted anywhere, including GitHub Pages (a workflow is included in `.github/workflows/deploy.yml`).

To present the slides, open `/en/presentation.html`. Use the arrow keys, press F for fullscreen, or print to PDF for one slide per page. The manifesto and white paper also print cleanly to PDF from the browser.

## Publish it

1. Create a GitHub organisation (suggested: `commonmandate`) and a repository named `commonmandate`, then push this folder.
2. In the repository settings, under **Pages**, set the source to **GitHub Actions**. The included workflow then builds and publishes the site on every push to `main`.
3. Register the domain (suggested: `commonmandate.org`, with `commonmandate.com` as a redirect), point its DNS at GitHub Pages, and set the custom domain in the repository's **Pages** settings. With the GitHub Actions workflow, no `CNAME` file is needed.
4. Update `config.json` if the domain, repository URL or contact address differ from the defaults.

## Contribute

Read `CONTRIBUTING.md`. In short: open a discussion or pull request, cite evidence, declare interests, attack ideas and never people.

## Licence

- Texts (`content/`, `library/`): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Code (`build.js`, `assets/*.js`, `assets/*.css`): MIT

See `LICENSE.md`.
