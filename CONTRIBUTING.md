# Contributing to Awesome Rattle

Thank you for helping curate resources for Anthropic's Rattle programming language (`anthropics/rattle`), the AnTT cubical proof assistant, and the formal `x86-model`.

## Scope

Submissions must relate directly to Anthropic's Rattle language, AnTT proof assistant, formal x86-64/Linux execution model, agent skills, benchmarks, tooling, or directly cited verification foundations. Unrelated projects named Rattle (such as Trail of Bits' EVM analyzer, `comprna/RATTLE`, or CRAN's R data-mining GUI) are out of scope.

## Submission Guidelines

- Search existing entries before opening a pull request to avoid duplicates.
- Open one pull request per cohesive addition.
- Format every entry strictly as:
  ```markdown
  - [Resource Name](https://example.com) - Objective one-sentence description ending with a period.
  ```
- Use an ASCII space-hyphen-space (` - `) separator, start the description with a capital letter, and end with a period.
- Keep descriptions factual and neutral without promotional hype.
- Do not repeat the resource name or `Awesome Rattle` inside the description.
- Use direct, canonical HTTPS URLs without trailing slashes on bare domains or `utm_*` tracking parameters.
- Ensure every submitted link returns HTTP 200 and is not behind a paywall.

## Local Verification

Run `awesome-lint` and verify the static GitHub Pages build before opening a pull request:

```bash
npx awesome-lint
node .github/pages/build.mjs
```

Keep `README.md` pure Markdown without YAML frontmatter, raw HTML, CI badges, or a `## License` section. GitHub Actions rebuilds and deploys GitHub Pages automatically from `README.md`.
