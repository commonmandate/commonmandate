# Translating Common Mandate

Common Mandate should be readable in every language. Translating needs no coding: every page is a plain Markdown text file.

## Steps

1. Find your language code in `config.json` (for example `es`, `fr`, `ro`). If your language is missing, add it, with `"dir": "rtl"` for right-to-left scripts.
2. Create the folder `content/<code>/`.
3. Copy `content/en/strings.json` into it and translate the **values** (keep the keys unchanged).
4. Copy any page from `content/en/` and translate it. **Start with `manifesto.md`**, the most important page. Pages you haven't translated yet are shown in English automatically, with a notice inviting readers to help.
5. In each page's header block (between the `---` lines), translate `title` and `description` but keep `layout` unchanged.
6. Keep HTML tags and their `class` attributes as they are. Translate only the visible text between them.
7. In `presentation.md`, keep the `---` lines that separate slides and the `<!-- class: ... -->` markers.
8. Run `npm run build` and check your pages with `npm run serve`, then open a pull request.

## AI-assisted first drafts

Some pages start as AI-assisted translations. They carry `machine: true` in their header block, which shows readers a notice that the page hasn't been checked by a native speaker yet. If you review such a page and are satisfied with it, remove the `machine: true` line in your pull request.

## Guidelines

- **Meaning over words.** Translate for a citizen of your country, not word for word.
- **Keep it neutral.** Don't add examples about specific politicians or parties.
- **Examples may be localised** in the manifesto (for example, currency in the Proposal Card), as long as the substance stays the same.
- **Ask for review.** A second native speaker should review each page before it's merged.

## Priority order

1. `manifesto.md` and `strings.json`
2. `index.md`
3. `presentation.md`
4. `about.md` and `contribute.md`
5. `library.md`
6. `white-paper.md`
