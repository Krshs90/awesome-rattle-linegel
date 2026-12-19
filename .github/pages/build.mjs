import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(SCRIPT_DIR, '../..');
const DIST_DIR = resolve(ROOT_DIR, 'dist');
const ASSETS_DIR = resolve(ROOT_DIR, 'assets');
const README_PATH = resolve(ROOT_DIR, 'README.md');

const SITE_URL = 'https://linegel.github.io/awesome-rattle/';
const REPO_URL = 'https://github.com/linegel/awesome-rattle';
const UPSTREAM_URL = 'https://github.com/anthropics/rattle';
const PAGE_TITLE = 'Awesome Rattle — Anthropic Rattle Language & AnTT Resources';
const PAGE_DESCRIPTION =
  "Curated resources, docs, examples, and research for Anthropic's Rattle programming language, AnTT cubical proof assistant, and verified x86-64 model.";

const STATIC_ASSETS = [
  ['hero-banner.jpg', 'hero-banner.jpg'],
  ['social-preview.jpg', 'og-image.jpg'],
  ['icon-192.png', 'icon-192.png'],
  ['apple-touch-icon.png', 'apple-touch-icon.png'],
  ['favicon-48.png', 'favicon-48.png'],
  ['favicon-32.png', 'favicon-32.png'],
  ['favicon-16.png', 'favicon-16.png'],
];

/**
 * Escapes HTML special characters for safe interpolation inside HTML text and attributes.
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Converts a Markdown heading string into a GitHub-compatible anchor slug.
 * @param {string} heading
 * @returns {string}
 */
function slugify(heading) {
  return heading
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s/g, '-');
}

/**
 * Extracts hostname display label for a resource URL.
 * @param {string} rawUrl
 * @returns {string}
 */
function formatDomain(rawUrl) {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'github.com';
  }
}

/**
 * Resolves repo-relative Markdown links to canonical GitHub blob URLs.
 * @param {string} rawUrl
 * @returns {string}
 */
function resolveResourceUrl(rawUrl) {
  if (/^https?:\/\//i.test(rawUrl)) {
    return rawUrl;
  }
  return `${REPO_URL}/blob/main/${rawUrl.replace(/^\.?\//, '')}`;
}

/**
 * Converts inline Markdown code spans into safe HTML `<code>` tags.
 * @param {string} text
 * @returns {string}
 */
function renderInlineCode(text) {
  const escaped = escapeHtml(text);
  return escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
}

/**
 * Parses pure Awesome List Markdown from README.md into structured metadata and sections.
 * Strips HTML/lint directives before extraction so lint comments never leak into HTML or llms.txt.
 * @param {string} rawMarkdown
 * @returns {{ summary: string, note: string, sections: Array<{ title: string, slug: string, items: Array<{ name: string, url: string, description: string }> }> }}
 */
function parseReadme(rawMarkdown) {
  const cleaned = rawMarkdown.replace(/<!--[\s\S]*?-->/g, '').trim();
  const lines = cleaned.split(/\r?\n/);

  let summary = '';
  let note = '';
  const sections = [];
  let currentSection = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('> ') && !summary) {
      summary = line.slice(2).trim();
      continue;
    }

    if (line.startsWith('*Note:') && line.endsWith('*') && !note) {
      note = line.slice(1, -1).trim();
      continue;
    }

    if (line.startsWith('## ')) {
      const title = line.slice(3).trim();
      if (title === 'Contents' || title === 'Contributing') {
        currentSection = null;
        continue;
      }
      currentSection = { title, slug: slugify(title), items: [] };
      sections.push(currentSection);
      continue;
    }

    if (currentSection && line.startsWith('- [')) {
      const match = line.match(/^- \[([^\]]+)\]\(([^)]+)\)\s+-\s+(.+)$/);
      if (match) {
        currentSection.items.push({
          name: match[1].trim(),
          url: resolveResourceUrl(match[2].trim()),
          description: match[3].trim(),
        });
      }
    }
  }

  return { summary, note, sections };
}

/**
 * Reads the latest commit date touching README.md for sitemap `<lastmod>` and page metadata.
 * @returns {string}
 */
function getLastModifiedDate() {
  try {
    const output = execFileSync('git', ['log', '-1', '--format=%cs', 'README.md'], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(output)) {
      return output;
    }
  } catch {
    // Fallback to current UTC date when git metadata is unavailable.
  }
  return new Date().toISOString().slice(0, 10);
}

/**
 * Returns FAQ entries shared between visible HTML and JSON-LD `FAQPage` schema.
 * @returns {Array<{ question: string, answer: string }>}
 */
function getFaqItems() {
  return [
    {
      question: 'What is Anthropic Rattle?',
      answer:
        "Anthropic's Rattle (github.com/anthropics/rattle, released December 17, 2026 under Apache-2.0) is an experimental, Rust-like, dependently-typed systems programming language designed for end-to-end formal verification down to x86-64 Linux ELF machine bytes.",
    },
    {
      question: 'What is the AnTT proof assistant?',
      answer:
        'AnTT (antt/) is a parallel, opaque-by-default Cartesian cubical dependent type theory proof assistant written in Rust with a minimal Aeneas-verified kernel (antt-core). It checks Rattle requires/ensures contracts and has been demonstrated on 230,940 translated Lean Mathlib theorems.',
    },
    {
      question: 'How does Rattle differ from Rust and Verus?',
      answer:
        'Rust checks memory safety without functional-correctness proofs, and Verus verifies Rust source via Z3/SMT while trusting rustc and LLVM. Rattle integrates contracts directly with AnTT and pairs a self-hosted verified O3 backend with a formal x86-64 Linux model (x86-model/) so proofs reach emitted machine code.',
    },
    {
      question: 'Is Anthropic Rattle ready for production use?',
      answer:
        'No. Anthropic released Rattle as an unmaintained, unaudited research preview targeting x86-64-v3 Linux only. Its source-to-MIR frontend, build environment, and hardware/OS assumptions remain inside the trusted computing base.',
    },
  ];
}

/**
 * Builds the Schema.org JSON-LD `@graph` combining WebSite, Organization, ComputerLanguage,
 * SoftwareSourceCode, CollectionPage, dynamic ItemList, and FAQPage entities.
 * @param {Array<{ title: string, slug: string, items: Array<{ name: string, url: string, description: string }> }>} sections
 * @param {string} lastMod
 * @param {Array<{ question: string, answer: string }>} faqs
 * @returns {string}
 */
function buildJsonLd(sections, lastMod, faqs) {
  const allItems = sections.flatMap((section) => section.items);

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}#website`,
        url: SITE_URL,
        name: 'Awesome Rattle',
        description: PAGE_DESCRIPTION,
        inLanguage: 'en',
      },
      {
        '@type': 'Organization',
        '@id': 'https://www.anthropic.com/#organization',
        name: 'Anthropic',
        url: 'https://www.anthropic.com',
        sameAs: ['https://github.com/anthropics'],
      },
      {
        '@type': 'ComputerLanguage',
        '@id': `${UPSTREAM_URL}#language`,
        name: 'Rattle',
        alternateName: ['Anthropic Rattle', 'Rattle programming language'],
        description:
          "Anthropic's Rust-like, dependently-typed systems programming language with end-to-end formal verification down to x86-64 Linux machine code.",
        url: UPSTREAM_URL,
        sameAs: [UPSTREAM_URL],
      },
      {
        '@type': 'SoftwareSourceCode',
        '@id': `${UPSTREAM_URL}#software`,
        name: 'anthropics/rattle',
        description:
          'Open-source research preview containing the Rattle compiler, AnTT Cartesian cubical proof assistant, and formal x86-64 Linux model.',
        codeRepository: UPSTREAM_URL,
        url: UPSTREAM_URL,
        license: 'https://www.apache.org/licenses/LICENSE-2.0',
        runtimePlatform: 'x86-64 Linux',
        programmingLanguage: { '@id': `${UPSTREAM_URL}#language` },
        creator: { '@id': 'https://www.anthropic.com/#organization' },
      },
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}#webpage`,
        url: SITE_URL,
        name: PAGE_TITLE,
        description: PAGE_DESCRIPTION,
        image: `${SITE_URL}og-image.jpg`,
        inLanguage: 'en',
        datePublished: '2026-12-19',
        dateModified: lastMod,
        isPartOf: { '@id': `${SITE_URL}#website` },
        about: [
          { '@id': `${UPSTREAM_URL}#language` },
          { '@id': `${UPSTREAM_URL}#software` },
        ],
        mainEntity: { '@id': `${SITE_URL}#itemlist` },
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}#itemlist`,
        name: 'Curated Anthropic Rattle & AnTT Resources',
        itemListOrder: 'https://schema.org/ItemListUnordered',
        numberOfItems: allItems.length,
        itemListElement: allItems.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'WebPage',
            name: item.name,
            url: item.url,
            description: item.description.replace(/`/g, ''),
          },
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}#faq`,
        mainEntity: faqs.map((entry) => ({
          '@type': 'Question',
          name: entry.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: entry.answer,
          },
        })),
      },
    ],
  };

  return JSON.stringify(schema, null, 2).replace(/</g, '\\u003c');
}

/**
 * Generates the static SEO/GEO-optimized HTML document from parsed README sections.
 * Guarantees every div, span, and section tag includes a globally unique class identifier.
 * @param {{ summary: string, note: string, sections: Array<{ title: string, slug: string, items: Array<{ name: string, url: string, description: string }> }> }} parsed
 * @param {string} lastMod
 * @returns {string}
 */
function buildHtml(parsed, lastMod) {
  const faqs = getFaqItems();
  const jsonLd = buildJsonLd(parsed.sections, lastMod, faqs);

  const navLinksHtml = parsed.sections
    .map(
      (section) =>
        `<a class="nav-tab" href="#${escapeHtml(section.slug)}">${escapeHtml(section.title)}</a>`
    )
    .join('\n          ');

  let itemCounter = 0;
  const sectionsHtml = parsed.sections
    .map((section) => {
      const cardsHtml = section.items
        .map((item) => {
          itemCounter += 1;
          const domain = formatDomain(item.url);
          const searchBlob = escapeHtml(
            `${item.name} ${item.description} ${section.title} ${domain}`.toLowerCase()
          );
          return `            <li class="resource-item" data-search="${searchBlob}">
              <article class="resource-card">
                <div class="resource-top resource-top-${itemCounter}">
                  <a class="resource-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.name)}</a>
                  <span class="resource-domain resource-domain-${itemCounter}">${escapeHtml(domain)}</span>
                </div>
                <p class="resource-desc">${renderInlineCode(item.description)}</p>
              </article>
            </li>`;
        })
        .join('\n');

      return `        <section class="category-section category-section-${escapeHtml(section.slug)}" id="${escapeHtml(section.slug)}" aria-labelledby="heading-${escapeHtml(section.slug)}">
          <div class="section-header section-header-${escapeHtml(section.slug)}">
            <h2 id="heading-${escapeHtml(section.slug)}">${escapeHtml(section.title)}</h2>
          </div>
          <ul class="resource-grid">
${cardsHtml}
          </ul>
        </section>`;
    })
    .join('\n\n');

  const faqHtml = faqs
    .map(
      (entry) => `          <article class="faq-card">
            <h3 class="faq-question">${escapeHtml(entry.question)}</h3>
            <p class="faq-answer">${escapeHtml(entry.answer)}</p>
          </article>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${escapeHtml(PAGE_TITLE)}</title>
  <meta name="description" content="${escapeHtml(PAGE_DESCRIPTION)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="canonical" href="${SITE_URL}">
  <link rel="alternate" type="text/markdown" href="${SITE_URL}llms.txt" title="Awesome Rattle LLM Index">
  <link rel="icon" type="image/png" sizes="48x48" href="favicon-48.png">
  <link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="favicon-16.png">
  <link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">
  <link rel="manifest" href="site.webmanifest">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Awesome Rattle">
  <meta property="og:locale" content="en_US">
  <meta property="og:url" content="${SITE_URL}">
  <meta property="og:title" content="${escapeHtml(PAGE_TITLE)}">
  <meta property="og:description" content="Curated docs, formal verification demos, agent skills, benchmarks, and papers for Anthropic's Rattle dependently-typed systems language and AnTT proof assistant.">
  <meta property="og:image" content="${SITE_URL}og-image.jpg">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta property="og:image:alt" content="Awesome Rattle architectural gouache illustration showing an automaton ant seating a Cartesian proof cube">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(PAGE_TITLE)}">
  <meta name="twitter:description" content="Curated docs, formal verification demos, benchmarks, and agent skills for Anthropic's Rattle programming language and AnTT cubical proof assistant.">
  <meta name="twitter:image" content="${SITE_URL}og-image.jpg">
  <meta name="twitter:image:alt" content="Awesome Rattle architectural gouache illustration showing an automaton ant seating a Cartesian proof cube">

  <script type="application/ld+json">
${jsonLd}
  </script>

  <style>
    :root {
      color-scheme: light dark;
      --bg: light-dark(oklch(0.955 0.018 82), oklch(0.165 0.018 254));
      --surface: light-dark(oklch(0.985 0.01 82), oklch(0.205 0.02 254));
      --surface-recessed: light-dark(oklch(0.925 0.022 82), oklch(0.145 0.016 254));
      --border: light-dark(oklch(0.80 0.024 80), oklch(0.32 0.026 252));
      --text: light-dark(oklch(0.20 0.02 255), oklch(0.94 0.008 82));
      --muted: light-dark(oklch(0.42 0.022 255), oklch(0.75 0.016 82));
      --accent: light-dark(oklch(0.54 0.145 36), oklch(0.71 0.14 42));
      --link: light-dark(oklch(0.41 0.13 252), oklch(0.74 0.115 225));
      --verdigris: light-dark(oklch(0.44 0.075 182), oklch(0.72 0.085 182));
      --accent-wash: color-mix(in oklch, var(--accent) 11%, var(--surface));
      --link-wash: color-mix(in oklch, var(--link) 12%, var(--surface));
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      --sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      --text-body: clamp(1.0625rem, 1rem + 0.18vw, 1.125rem);
      --text-h1: clamp(2rem, 1.45rem + 2.2vw, 2.9rem);
      --text-h2: clamp(1.35rem, 1.15rem + 0.8vw, 1.65rem);
      --space-section: clamp(1.75rem, 1.25rem + 1.8vw, 2.5rem);
      --radius: 0.25rem;
      scrollbar-gutter: stable;
      text-wrap: pretty;
      overflow-wrap: break-word;
      font-synthesis: none;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      -webkit-text-size-adjust: 100%;
      -webkit-tap-highlight-color: transparent;
    }

    *, *::before, *::after {
      box-sizing: border-box;
      min-width: 0;
    }

    body {
      margin: 0;
      min-block-size: 100svh;
      font-family: var(--sans);
      font-size: var(--text-body);
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.6;
    }

    h1, h2, h3 {
      text-wrap: balance;
    }

    img {
      display: block;
      max-inline-size: 100%;
      block-size: auto;
    }

    a, button {
      touch-action: manipulation;
    }

    :focus-visible {
      outline: max(2px, 0.08em) solid currentColor;
      outline-offset: 0.25em;
    }

    .skip-link {
      position: absolute;
      inset-inline-start: 1rem;
      inset-block-start: -4rem;
      background-color: var(--accent);
      color: oklch(0.99 0 none);
      padding-block: 0.55rem;
      padding-inline: 1rem;
      border-radius: var(--radius);
      font-weight: 600;
      text-decoration: none;
      z-index: 100;
    }

    .skip-link:focus {
      inset-block-start: 1rem;
    }

    .page-shell {
      max-inline-size: 74rem;
      margin-inline: auto;
      padding-inline: clamp(1rem, 3vw, 2rem);
      padding-block-start: clamp(1.25rem, 2.5vw, 2.25rem);
      padding-block-end: 4rem;
    }

    .hero-header {
      background-color: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding-block: clamp(1.25rem, 2.8vw, 2rem);
      padding-inline: clamp(1.25rem, 2.8vw, 2rem);
      margin-block-end: 1.25rem;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
      gap: clamp(1.25rem, 3vw, 2rem);
      align-items: center;
    }

    .hero-copy {
      display: grid;
      gap: 0.9rem;
      align-content: start;
    }

    .brand-lockup {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .brand-emblem {
      flex: none;
      inline-size: 2.75rem;
      block-size: 2.75rem;
      border-radius: var(--radius);
      border: 1px solid var(--border);
    }

    h1 {
      margin: 0;
      font-size: var(--text-h1);
      line-height: 1.1;
      letter-spacing: -0.02em;
    }

    .answer-nugget {
      margin: 0;
      max-inline-size: 62ch;
      color: var(--text);
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .action-btn {
      display: inline-flex;
      align-items: center;
      min-block-size: 2.5rem;
      font-size: 0.92rem;
      font-weight: 600;
      color: var(--text);
      background-color: var(--surface-recessed);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding-block: 0.4rem;
      padding-inline: 0.85rem;
      text-decoration: none;
    }

    .hero-artwork {
      margin: 0;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: clip;
      background-color: var(--surface-recessed);
    }

    .hero-artwork img {
      inline-size: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
    }

    .fact-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .fact-plate {
      font-family: var(--mono);
      font-size: 0.82rem;
      background-color: var(--surface-recessed);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding-block: 0.25rem;
      padding-inline: 0.6rem;
      color: var(--muted);
    }

    .disambiguation-aside {
      background-color: var(--accent-wash);
      border: 1px solid color-mix(in oklch, var(--accent) 42%, var(--border));
      border-radius: var(--radius);
      padding-block: 0.85rem;
      padding-inline: 1.1rem;
      margin-block-end: 1.25rem;
      font-size: 0.95rem;
    }

    .disambiguation-aside p {
      margin: 0;
    }

    .controls-bar {
      position: sticky;
      inset-block-start: 0.5rem;
      z-index: 20;
      background-color: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding-block: 0.85rem;
      padding-inline: 0.95rem;
      margin-block-end: 1.5rem;
      display: grid;
      gap: 0.75rem;
    }

    .search-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.65rem;
    }

    .search-label {
      font-weight: 600;
      font-size: 0.92rem;
    }

    .search-input {
      flex: 1 1 16rem;
      font: inherit;
      font-size: max(16px, 0.95rem);
      min-block-size: 2.5rem;
      padding-block: 0.45rem;
      padding-inline: 0.8rem;
      border-radius: var(--radius);
      border: 1px solid var(--border);
      background-color: var(--bg);
      color: var(--text);
    }

    .search-status {
      font-family: var(--mono);
      font-size: 0.85rem;
      color: var(--muted);
    }

    .category-nav {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .nav-tab {
      display: inline-flex;
      align-items: center;
      min-block-size: 2.5rem;
      font-size: 0.88rem;
      font-weight: 500;
      text-decoration: none;
      color: var(--text);
      background-color: var(--surface-recessed);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding-block: 0.3rem;
      padding-inline: 0.7rem;
    }

    .category-section, .reference-section {
      margin-block-end: var(--space-section);
      scroll-margin-block-start: 7.5rem;
    }

    .section-header {
      border-block-end: 1px solid var(--border);
      padding-block-end: 0.5rem;
      margin-block-end: 1rem;
    }

    h2 {
      margin: 0;
      font-size: var(--text-h2);
      letter-spacing: -0.01em;
    }

    .resource-grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 20.5rem), 1fr));
      gap: 0.85rem;
    }

    .resource-item[hidden] {
      display: none;
    }

    .resource-card {
      position: relative;
      block-size: 100%;
      background-color: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding-block: 0.95rem;
      padding-inline: 1.05rem;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }

    .resource-top {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.65rem;
    }

    .resource-link {
      font-weight: 650;
      color: var(--link);
      text-decoration: none;
    }

    .resource-link::after {
      content: "";
      position: absolute;
      inset: 0;
    }

    .resource-link:focus-visible {
      outline: 2px solid transparent;
    }

    .resource-card:has(.resource-link:focus-visible) {
      outline: max(2px, 0.08em) solid var(--link);
      outline-offset: 2px;
    }

    .resource-domain {
      font-family: var(--mono);
      font-size: 0.78rem;
      color: var(--verdigris);
      white-space: nowrap;
    }

    .resource-desc {
      margin: 0;
      font-size: 0.94rem;
      color: var(--muted);
    }

    code {
      font-family: var(--mono);
      font-size: 0.86em;
      background-color: var(--surface-recessed);
      padding-block: 0.1rem;
      padding-inline: 0.3rem;
      border-radius: var(--radius);
    }

    .code-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
      gap: 1rem;
    }

    .code-panel {
      background-color: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding-block: 1rem;
      padding-inline: 1.05rem;
      overflow-inline: auto;
    }

    .code-panel h3 {
      margin-block: 0 0.65rem;
      font-size: 1rem;
    }

    pre {
      margin: 0;
      font-family: var(--mono);
      font-size: 0.86rem;
      line-height: 1.5;
      overflow-inline: auto;
    }

    .table-wrap {
      overflow-inline: auto;
      background-color: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
    }

    table {
      inline-size: 100%;
      border-collapse: collapse;
      font-size: 0.93rem;
    }

    th, td {
      padding-block: 0.75rem;
      padding-inline: 0.9rem;
      text-align: start;
      border-block-end: 1px solid var(--border);
    }

    th {
      background-color: var(--surface-recessed);
      font-weight: 650;
    }

    tr:last-child td {
      border-block-end: 0;
    }

    .faq-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
      gap: 0.9rem;
    }

    .faq-card {
      background-color: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding-block: 1rem;
      padding-inline: 1.1rem;
    }

    .faq-question {
      margin-block: 0 0.45rem;
      font-size: 1.02rem;
    }

    .faq-answer {
      margin: 0;
      font-size: 0.94rem;
      color: var(--muted);
    }

    .site-footer {
      border-block-start: 1px solid var(--border);
      padding-block-start: 1.25rem;
      margin-block-start: 2rem;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem 1.5rem;
      font-size: 0.9rem;
      color: var(--muted);
    }

    .footer-meta, .footer-links {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 1.1rem;
    }

    .site-footer a {
      color: var(--link);
      text-decoration: none;
    }

    @media (hover: hover) and (pointer: fine) {
      .action-btn:hover,
      .nav-tab:hover {
        border-color: var(--link);
        background-color: var(--link-wash);
        color: var(--link);
      }

      .resource-card:hover {
        border-color: var(--link);
        background-color: var(--link-wash);
      }

      .site-footer a:hover {
        color: var(--accent);
      }
    }

    .action-btn:active,
    .nav-tab:active,
    .resource-card:active {
      transform: scale(0.985);
    }

    @media (prefers-reduced-motion: no-preference) {
      .action-btn,
      .nav-tab,
      .resource-card {
        transition: transform 140ms ease-out, border-color 140ms ease-out, background-color 140ms ease-out;
      }
    }
  </style>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <div class="page-shell page-shell-root">
    <header class="hero-header">
      <div class="hero-copy hero-copy-main">
        <div class="brand-lockup brand-lockup-header">
          <img class="brand-emblem" src="icon-192.png" width="44" height="44" alt="Awesome Rattle Cartesian proof cube emblem">
          <h1>Awesome Rattle</h1>
        </div>
        <p class="answer-nugget">
          Curated hub for <strong>Anthropic's Rattle programming language</strong> (<code>anthropics/rattle</code>, released December 17, 2026 under Apache-2.0) — a Rust-like, dependently-typed systems language targeting <code>x86-64-v3</code> Linux across three pillars: <code>rattle/</code> (self-hosted O3 compiler, MIR logic, stdlib), <code>antt/</code> (Cartesian cubical proof assistant checking 230,940 Mathlib theorems and a 1.4 GB GRH proof), and <code>x86-model/</code> (formal CPU and Linux semantics).
        </p>

        <div class="hero-actions hero-actions-group">
          <a class="action-btn" href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub Repo</a>
          <a class="action-btn" href="${UPSTREAM_URL}" target="_blank" rel="noopener noreferrer">anthropics/rattle</a>
          <a class="action-btn" href="${SITE_URL}llms.txt">llms.txt</a>
          <a class="action-btn" href="${REPO_URL}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Contribute</a>
        </div>

        <div class="fact-strip fact-strip-summary">
          <span class="fact-plate fact-plate-kernel">AnTT cubical kernel</span>
          <span class="fact-plate fact-plate-target">x86-64-v3 Linux</span>
          <span class="fact-plate fact-plate-license">Apache-2.0 upstream</span>
          <span class="fact-plate fact-plate-status">Unaudited research preview</span>
        </div>
      </div>

      <figure class="hero-artwork">
        <img src="hero-banner.jpg" width="1600" height="900" fetchpriority="high" decoding="async" alt="Architectural gouache illustration of a brass automaton ant seating an interlocking terracotta and verdigris Cartesian proof cube onto machined plinth strata">
      </figure>
    </header>

    <aside class="disambiguation-aside" aria-label="Entity disambiguation and status">
      <p><strong>Disambiguation and Status:</strong> ${renderInlineCode(parsed.note.replace(/^Note:\s*/i, ''))}</p>
    </aside>

    <div class="controls-bar controls-bar-sticky">
      <div class="search-row search-row-filter">
        <label for="resource-filter" class="search-label">Filter resources</label>
        <input id="resource-filter" class="search-input" type="search" placeholder="Filter Rattle docs, AnTT, x86-model, zlib, Verus, papers…" autocomplete="off">
        <span id="filter-status" class="search-status search-status-counter" aria-live="polite"></span>
      </div>
      <nav class="category-nav" aria-label="Resource categories">
          ${navLinksHtml}
          <a class="nav-tab" href="#canonical-example">Code Example</a>
          <a class="nav-tab" href="#comparison-matrix">Comparisons</a>
          <a class="nav-tab" href="#faq">FAQ</a>
      </nav>
    </div>

    <main id="main-content">
${sectionsHtml}

      <section class="reference-section reference-section-example" id="canonical-example" aria-labelledby="heading-canonical-example">
        <div class="section-header section-header-example">
          <h2 id="heading-canonical-example">Canonical Rattle Contract Example and Crate Layout</h2>
        </div>
        <div class="code-grid code-grid-showcase">
          <div class="code-panel code-panel-vec">
            <h3><code>rattle/tests/programs/vec/vec/src/lib.rt</code></h3>
            <pre><code>#[total]
pub fn at(&amp;self, index: usize) -&gt; &amp;T
requires {
    index &lt; length self.now
}
ensures {
    specs.IsAt self.now index result.now
}
{
    unsafe { &amp;*self.buffer.as_ptr().add(index) }
}</code></pre>
          </div>
          <div class="code-panel code-panel-crate">
            <h3>Verified Rattle Crate Layout and AnTT CLI</h3>
            <pre><code>my_crate/
├── BUILD.bazel     # rattle_library / rattle_binary
├── src/            # .rt implementation files
├── specs/          # AnTT functional specifications
├── proofs/         # Proof obligations &amp; Lib.antt
└── lemmas/         # Reusable AnTT helper lemmas

# AnTT proof checker loop
antt check --allow-holes src/Foo.antt
antt info src/Foo.antt:12:7
antt type src/Foo.antt NAME</code></pre>
          </div>
        </div>
      </section>

      <section class="reference-section reference-section-comparison" id="comparison-matrix" aria-labelledby="heading-comparison-matrix">
        <div class="section-header section-header-comparison">
          <h2 id="heading-comparison-matrix">Rattle vs Rust, Verus, Lean 4, and CompCert</h2>
        </div>
        <div class="table-wrap table-wrap-matrix">
          <table>
            <thead>
              <tr>
                <th scope="col">System</th>
                <th scope="col">Proof Engine</th>
                <th scope="col">Verification Boundary</th>
                <th scope="col">Production Maturity</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Anthropic Rattle</strong></td>
                <td>AnTT (Cartesian cubical type theory)</td>
                <td>MIR contracts down to x86-64 ELF bytes (trusted frontend and x86/Linux model)</td>
                <td>Unmaintained research preview (x86-64-v3 Linux)</td>
              </tr>
              <tr>
                <td><strong>Rust</strong></td>
                <td>Borrow checker (memory safety only)</td>
                <td>Type and alias safety in safe subset (no functional-correctness proofs)</td>
                <td>Production standard</td>
              </tr>
              <tr>
                <td><strong>Verus</strong></td>
                <td>Automated SMT (Z3)</td>
                <td>Rust source proofs (trusts <code>rustc</code> and LLVM backend)</td>
                <td>Active research and production-adjacent systems</td>
              </tr>
              <tr>
                <td><strong>Lean 4</strong></td>
                <td>Dependent type theory (CIC)</td>
                <td>Mathematical and functional proofs; hosts Rattle's <code>x86-model</code> and <code>antt-core</code> proofs</td>
                <td>Mature proof assistant</td>
              </tr>
              <tr>
                <td><strong>CompCert</strong></td>
                <td>Rocq / Coq</td>
                <td>Verified optimizing C compiler preserving semantics to assembly</td>
                <td>Production safety-critical C compiler</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="reference-section reference-section-faq" id="faq" aria-labelledby="heading-faq">
        <div class="section-header section-header-faq">
          <h2 id="heading-faq">Frequently Asked Questions</h2>
        </div>
        <div class="faq-grid faq-grid-list">
${faqHtml}
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="footer-meta footer-meta-left">
        <span class="footer-license footer-license-label">Public domain under <a href="${REPO_URL}/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">CC0-1.0</a></span>
        <span class="footer-updated footer-updated-date">Updated <time datetime="${lastMod}">${lastMod}</time></span>
      </div>
      <div class="footer-links footer-links-right">
        <a href="${REPO_URL}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Contributing</a>
        <a href="${REPO_URL}/blob/main/CODE_OF_CONDUCT.md" target="_blank" rel="noopener noreferrer">Code of Conduct</a>
        <a href="${SITE_URL}llms-full.txt">llms-full.txt</a>
        <a href="${SITE_URL}sitemap.xml">sitemap.xml</a>
      </div>
    </footer>
  </div>

  <script>
    (() => {
      const input = document.getElementById('resource-filter');
      const status = document.getElementById('filter-status');
      const items = Array.from(document.querySelectorAll('.resource-item'));
      const sections = Array.from(document.querySelectorAll('.category-section'));
      if (!input || !status) return;

      const applyFilter = () => {
        const query = input.value.trim().toLowerCase();
        let visible = 0;
        for (const item of items) {
          const match = !query || (item.dataset.search || '').includes(query);
          item.hidden = !match;
          if (match) visible += 1;
        }
        for (const section of sections) {
          const hasVisible = section.querySelector('.resource-item:not([hidden])') !== null;
          section.hidden = !hasVisible;
        }
        if (!query) {
          status.textContent = '';
        } else if (visible === 0) {
          status.textContent = 'No matching resources';
        } else {
          status.textContent = visible + ' matching';
        }
      };

      input.addEventListener('input', applyFilter);
    })();
  </script>
</body>
</html>
`;
}

/**
 * Generates Web App Manifest pointing browsers and crawlers to the site icons.
 * @returns {string}
 */
function buildWebManifest() {
  return JSON.stringify(
    {
      name: 'Awesome Rattle',
      short_name: 'Awesome Rattle',
      description: PAGE_DESCRIPTION,
      start_url: SITE_URL,
      display: 'standalone',
      background_color: '#f3ebd8',
      theme_color: '#1b273a',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'favicon-48.png', sizes: '48x48', type: 'image/png' },
      ],
    },
    null,
    2
  );
}

/**
 * Generates an llmstxt.org v2.1 compliant llms.txt index for AI agents and answer engines.
 * @param {{ summary: string, note: string, sections: Array<{ title: string, slug: string, items: Array<{ name: string, url: string, description: string }> }> }} parsed
 * @returns {string}
 */
function buildLlmsTxt(parsed) {
  const lines = [
    '# Awesome Rattle',
    '',
    `> ${parsed.summary}`,
    '',
    `Base URL: ${SITE_URL}`,
    '',
    `Anthropic's Rattle (${UPSTREAM_URL}, released December 17, 2026 under Apache-2.0) is unrelated to Trail of Bits' crytic/rattle EVM analyzer, the comprna/RATTLE bioinformatics tool, or CRAN's rattle R data-mining GUI. It targets x86-64-v3 Linux across three pillars: rattle/ (self-hosted O3 compiler, MIR logic, stdlib), antt/ (Cartesian cubical proof assistant demonstrated on 230,940 Mathlib theorems and a 1.4 GB GRH proof), and x86-model/ (formal x86-64 and Linux semantics in Lean 4 and AnTT). It is an unmaintained, unaudited research preview not intended for production use.`,
    '',
    '## Hub and Mirrors',
    `- [Awesome Rattle Web Hub](${SITE_URL}): Searchable HTML catalog with entity disambiguation, Vec::at contract example, Rattle vs. Rust/Verus/Lean/CompCert comparison table, and FAQ.`,
    '- [Full Content Mirror](llms-full.txt): Single-file Markdown reference combining all curated links, architecture overview, code example, and FAQ.',
    `- [Source Repository](${REPO_URL}): Awesome-lint validated Markdown list and contribution guidelines.`,
    '',
  ];

  for (const section of parsed.sections) {
    lines.push(`## ${section.title}`);
    for (const item of section.items) {
      lines.push(`- [${item.name}](${item.url}): ${item.description}`);
    }
    lines.push('');
  }

  return `${lines.join('\n').trim()}\n`;
}

/**
 * Generates a single-file concatenated Markdown reference (`llms-full.txt`) for single-fetch AI ingestion.
 * @param {{ summary: string, note: string, sections: Array<{ title: string, slug: string, items: Array<{ name: string, url: string, description: string }> }> }} parsed
 * @param {string} lastMod
 * @returns {string}
 */
function buildLlmsFullTxt(parsed, lastMod) {
  const faqs = getFaqItems();
  const base = buildLlmsTxt(parsed).trim();

  const extra = [
    '',
    '## Canonical Code Example (Zero-Bounds-Check Vector)',
    '',
    'Source: `rattle/tests/programs/vec/vec/src/lib.rt`',
    '',
    '```rust',
    '#[total]',
    'pub fn at(&self, index: usize) -> &T',
    'requires {',
    '    index < length self.now',
    '}',
    'ensures {',
    '    specs.IsAt self.now index result.now',
    '}',
    '{',
    '    unsafe { &*self.buffer.as_ptr().add(index) }',
    '}',
    '```',
    '',
    '## Comparison: Rattle vs. Rust, Verus, Lean 4, and CompCert',
    '',
    '| System | Proof Engine | Verification Boundary | Production Maturity |',
    '| --- | --- | --- | --- |',
    '| Anthropic Rattle | AnTT (Cartesian cubical type theory) | MIR contracts to x86-64 ELF bytes (trusted frontend & x86/Linux model) | Unmaintained research preview (x86-64-v3 Linux) |',
    '| Rust | Borrow checker | Memory safety in safe subset (no functional-correctness proofs) | Production standard |',
    '| Verus | SMT (Z3) | Rust source proofs (trusts rustc and LLVM) | Active research / production-adjacent |',
    '| Lean 4 | Dependent type theory (CIC) | Mathematical and functional proofs; hosts Rattle x86-model and antt-core proofs | Mature proof assistant |',
    '| CompCert | Rocq / Coq | Verified optimizing C compiler to assembly | Production safety-critical C compiler |',
    '',
    '## Frequently Asked Questions',
    '',
    ...faqs.flatMap((entry) => [`### ${entry.question}`, entry.answer, '']),
    `Last updated: ${lastMod}`,
    '',
  ].join('\n');

  return `${base}\n${extra}`;
}

/**
 * Generates sitemap.xml pointing strictly to the canonical GitHub Pages root URL.
 * @param {string} lastMod
 * @returns {string}
 */
function buildSitemapXml(lastMod) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}</loc>
    <lastmod>${lastMod}</lastmod>
  </url>
</urlset>
`;
}

/**
 * Generates robots.txt welcoming search engines and AI crawlers and advertising sitemap.xml.
 * @returns {string}
 */
function buildRobotsTxt() {
  return `User-agent: Googlebot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: *
Allow: /

Sitemap: ${SITE_URL}sitemap.xml
`;
}

/**
 * Copies pre-rendered hero art, Open Graph social preview, and favicon assets into dist/.
 */
function copyStaticAssets() {
  for (const [srcName, destName] of STATIC_ASSETS) {
    copyFileSync(resolve(ASSETS_DIR, srcName), resolve(DIST_DIR, destName));
  }
}

function main() {
  mkdirSync(DIST_DIR, { recursive: true });
  const rawReadme = readFileSync(README_PATH, 'utf8');
  const parsed = parseReadme(rawReadme);
  const lastMod = getLastModifiedDate();

  writeFileSync(resolve(DIST_DIR, 'index.html'), buildHtml(parsed, lastMod), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'site.webmanifest'), buildWebManifest(), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'sitemap.xml'), buildSitemapXml(lastMod), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'robots.txt'), buildRobotsTxt(), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'llms.txt'), buildLlmsTxt(parsed), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'llms-full.txt'), buildLlmsFullTxt(parsed, lastMod), 'utf8');
  copyStaticAssets();

  const totalItems = parsed.sections.reduce((acc, section) => acc + section.items.length, 0);
  console.log(`Built GitHub Pages dist/ (${parsed.sections.length} categories, ${totalItems} resources, lastmod ${lastMod}).`);
}

main();
