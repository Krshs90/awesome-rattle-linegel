import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(SCRIPT_DIR, '../..');
const DIST_DIR = resolve(ROOT_DIR, 'dist');
const README_PATH = resolve(ROOT_DIR, 'README.md');
const BANNER_SVG_PATH = resolve(SCRIPT_DIR, 'og-banner.svg');
const OG_PNG_PATH = resolve(DIST_DIR, 'og-image.png');

const SITE_URL = 'https://linegel.github.io/awesome-rattle/';
const REPO_URL = 'https://github.com/linegel/awesome-rattle';
const UPSTREAM_URL = 'https://github.com/anthropics/rattle';
const PAGE_TITLE = 'Awesome Rattle — Anthropic Rattle Language & AnTT Resources';
const PAGE_DESCRIPTION =
  "Curated resources, docs, examples, and research for Anthropic's Rattle programming language, AnTT cubical proof assistant, and verified x86-64 model.";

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
    .replace(/\s+/g, '-');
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
 * Guarantees every div, span, and section tag includes a unique class identifier.
 * @param {{ summary: string, note: string, sections: Array<{ title: string, slug: string, items: Array<{ name: string, url: string, description: string }> }> }} parsed
 * @param {string} lastMod
 * @returns {string}
 */
function buildHtml(parsed, lastMod) {
  const faqs = getFaqItems();
  const totalResources = parsed.sections.reduce((acc, s) => acc + s.items.length, 0);
  const jsonLd = buildJsonLd(parsed.sections, lastMod, faqs);

  const navLinksHtml = parsed.sections
    .map(
      (section, index) =>
        `<a class="nav-pill" href="#${escapeHtml(section.slug)}">${escapeHtml(section.title)} <span class="nav-count nav-count-${index + 1}">${section.items.length}</span></a>`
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
              <div class="resource-card resource-card-${itemCounter}">
                <div class="resource-top resource-top-${itemCounter}">
                  <a class="resource-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.name)}</a>
                  <span class="resource-domain resource-domain-${itemCounter}">${escapeHtml(domain)}</span>
                </div>
                <p class="resource-desc">${renderInlineCode(item.description)}</p>
              </div>
            </li>`;
        })
        .join('\n');

      return `        <section class="category-section category-section-${escapeHtml(section.slug)}" id="${escapeHtml(section.slug)}" aria-labelledby="heading-${escapeHtml(section.slug)}">
          <div class="section-header section-header-${escapeHtml(section.slug)}">
            <h2 id="heading-${escapeHtml(section.slug)}">${escapeHtml(section.title)}</h2>
            <span class="section-badge section-badge-${escapeHtml(section.slug)}">${section.items.length} links</span>
          </div>
          <ul class="resource-grid">
${cardsHtml}
          </ul>
        </section>`;
    })
    .join('\n\n');

  const faqHtml = faqs
    .map(
      (entry, index) => `          <article class="faq-card">
            <h3 class="faq-question">${escapeHtml(entry.question)}</h3>
            <p class="faq-answer">${escapeHtml(entry.answer)}</p>
            <span class="faq-index faq-index-${index + 1}" aria-hidden="true">0${index + 1}</span>
          </article>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(PAGE_TITLE)}</title>
  <meta name="description" content="${escapeHtml(PAGE_DESCRIPTION)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="canonical" href="${SITE_URL}">
  <link rel="alternate" type="text/markdown" href="${SITE_URL}llms.txt" title="Awesome Rattle LLM Index">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Awesome Rattle">
  <meta property="og:locale" content="en_US">
  <meta property="og:url" content="${SITE_URL}">
  <meta property="og:title" content="${escapeHtml(PAGE_TITLE)}">
  <meta property="og:description" content="Curated docs, formal verification demos, agent skills, benchmarks, and papers for Anthropic's Rattle dependently-typed systems language and AnTT proof assistant.">
  <meta property="og:image" content="${SITE_URL}og-image.png">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Awesome Rattle — Curated resources for Anthropic's Rattle programming language and AnTT proof assistant">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(PAGE_TITLE)}">
  <meta name="twitter:description" content="Curated docs, formal verification demos, benchmarks, and agent skills for Anthropic's Rattle programming language and AnTT cubical proof assistant.">
  <meta name="twitter:image" content="${SITE_URL}og-image.png">
  <meta name="twitter:image:alt" content="Awesome Rattle — Curated resources for Anthropic's Rattle programming language and AnTT proof assistant">

  <script type="application/ld+json">
${jsonLd}
  </script>

  <style>
    :root {
      color-scheme: light dark;
      --bg: light-dark(#f8fafc, #0b1020);
      --surface: light-dark(#ffffff, #111936);
      --surface-alt: light-dark(#f1f5f9, #0f172a);
      --border: light-dark(#cbd5e1, #26334d);
      --text: light-dark(#0f172a, #f1f5f9);
      --muted: light-dark(#475569, #94a3b8);
      --accent: light-dark(#c2410c, #fb923c);
      --accent-soft: light-dark(#fff7ed, #2a1912);
      --link: light-dark(#0369a1, #38bdf8);
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      --sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    *, *::before, *::after { box-sizing: border-box; }

    body {
      margin: 0;
      font-family: var(--sans);
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }

    .skip-link {
      position: absolute;
      inset-inline-start: 1rem;
      inset-block-start: -4rem;
      background: var(--accent);
      color: #fff;
      padding: 0.5rem 0.9rem;
      border-radius: 0.4rem;
      font-weight: 600;
      text-decoration: none;
      z-index: 100;
    }
    .skip-link:focus { inset-block-start: 1rem; }

    .page-shell {
      max-width: 72rem;
      margin-inline: auto;
      padding-inline: clamp(1rem, 3vw, 2rem);
      padding-block: clamp(1.25rem, 3vw, 2.5rem) 4rem;
    }

    .hero-header {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 1rem;
      padding: clamp(1.25rem, 3vw, 2.25rem);
      margin-block-end: 1.25rem;
    }

    .hero-topline {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-block-end: 0.9rem;
    }

    .hero-kicker {
      font-family: var(--mono);
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent);
      background: var(--accent-soft);
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .action-btn {
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--text);
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 0.5rem;
      padding: 0.35rem 0.75rem;
      text-decoration: none;
    }
    .action-btn:hover { border-color: var(--link); color: var(--link); }

    h1 {
      margin: 0 0 0.75rem;
      font-size: clamp(1.9rem, 4vw, 2.9rem);
      line-height: 1.15;
      letter-spacing: -0.02em;
    }

    .answer-nugget {
      margin: 0 0 1rem;
      font-size: clamp(1rem, 1.4vw, 1.12rem);
      max-width: 68ch;
      color: var(--text);
    }

    .fact-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-block-start: 0.75rem;
    }

    .fact-chip {
      font-family: var(--mono);
      font-size: 0.8rem;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 0.45rem;
      padding: 0.25rem 0.55rem;
      color: var(--muted);
    }

    .disambiguation-aside {
      background: var(--accent-soft);
      border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
      border-radius: 0.75rem;
      padding: 0.9rem 1.1rem;
      margin-block-end: 1.25rem;
      font-size: 0.93rem;
    }
    .disambiguation-aside p { margin: 0; }

    .controls-bar {
      position: sticky;
      inset-block-start: 0.5rem;
      z-index: 20;
      background: color-mix(in srgb, var(--surface) 92%, transparent);
      backdrop-filter: blur(8px);
      border: 1px solid var(--border);
      border-radius: 0.85rem;
      padding: 0.85rem;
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

    .search-input {
      flex: 1 1 16rem;
      font: inherit;
      padding: 0.55rem 0.85rem;
      border-radius: 0.5rem;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
    }
    .search-input:focus { outline: 2px solid var(--link); outline-offset: 1px; }

    .search-status {
      font-family: var(--mono);
      font-size: 0.82rem;
      color: var(--muted);
    }

    .category-nav {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .nav-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.84rem;
      font-weight: 500;
      text-decoration: none;
      color: var(--text);
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 0.25rem 0.7rem;
    }
    .nav-pill:hover { border-color: var(--link); color: var(--link); }

    .nav-count {
      font-family: var(--mono);
      font-size: 0.74rem;
      color: var(--muted);
    }

    .category-section, .reference-section {
      margin-block-end: 2rem;
      scroll-margin-top: 7rem;
    }

    .section-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.75rem;
      border-bottom: 1px solid var(--border);
      padding-block-end: 0.45rem;
      margin-block-end: 1rem;
    }

    h2 {
      margin: 0;
      font-size: clamp(1.3rem, 2.2vw, 1.65rem);
      letter-spacing: -0.01em;
    }

    .section-badge {
      font-family: var(--mono);
      font-size: 0.8rem;
      color: var(--muted);
    }

    .resource-grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
      gap: 0.85rem;
    }

    .resource-item[hidden] { display: none; }

    .resource-card {
      height: 100%;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 0.95rem 1.05rem;
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .resource-card:hover { border-color: var(--link); }

    .resource-top {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .resource-link {
      font-weight: 650;
      color: var(--link);
      text-decoration: none;
    }
    .resource-link:hover { text-decoration: underline; }

    .resource-domain {
      font-family: var(--mono);
      font-size: 0.73rem;
      color: var(--muted);
      white-space: nowrap;
    }

    .resource-desc {
      margin: 0;
      font-size: 0.92rem;
      color: var(--muted);
    }

    code {
      font-family: var(--mono);
      font-size: 0.86em;
      background: var(--surface-alt);
      padding: 0.1rem 0.3rem;
      border-radius: 0.25rem;
    }

    .code-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
      gap: 1rem;
    }

    .code-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1rem;
      overflow-x: auto;
    }

    .code-panel h3 {
      margin: 0 0 0.6rem;
      font-size: 1rem;
    }

    pre {
      margin: 0;
      font-family: var(--mono);
      font-size: 0.84rem;
      line-height: 1.5;
      overflow-x: auto;
    }

    .table-wrap {
      overflow-x: auto;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.75rem;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
    }

    th, td {
      padding: 0.7rem 0.85rem;
      text-align: left;
      border-bottom: 1px solid var(--border);
    }
    th {
      background: var(--surface-alt);
      font-weight: 650;
    }
    tr:last-child td { border-bottom: 0; }

    .faq-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
      gap: 0.9rem;
    }

    .faq-card {
      position: relative;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1rem 1.1rem;
    }

    .faq-question {
      margin: 0 0 0.45rem;
      font-size: 1rem;
      padding-inline-end: 2rem;
    }

    .faq-answer {
      margin: 0;
      font-size: 0.92rem;
      color: var(--muted);
    }

    .faq-index {
      position: absolute;
      inset-inline-end: 0.9rem;
      inset-block-start: 0.9rem;
      font-family: var(--mono);
      font-size: 0.78rem;
      color: var(--accent);
    }

    .site-footer {
      border-top: 1px solid var(--border);
      padding-block-start: 1.25rem;
      margin-block-start: 2rem;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.75rem;
      font-size: 0.88rem;
      color: var(--muted);
    }

    .site-footer a { color: var(--link); text-decoration: none; }
    .site-footer a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <div class="page-shell page-shell-root">
    <header class="hero-header">
      <div class="hero-topline hero-topline-bar">
        <span class="hero-kicker hero-kicker-label">Awesome List • Formal Verification</span>
        <div class="hero-actions hero-actions-group">
          <a class="action-btn" href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub Repo</a>
          <a class="action-btn" href="${UPSTREAM_URL}" target="_blank" rel="noopener noreferrer">anthropics/rattle</a>
          <a class="action-btn" href="${SITE_URL}llms.txt">llms.txt</a>
          <a class="action-btn" href="${REPO_URL}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Contribute</a>
        </div>
      </div>

      <h1>Awesome Rattle</h1>
      <p class="answer-nugget">
        Curated hub for <strong>Anthropic's Rattle programming language</strong> (<code>anthropics/rattle</code>, released December 17, 2026 under Apache-2.0) — a Rust-like, dependently-typed systems language targeting <code>x86-64-v3</code> Linux across three pillars: <code>rattle/</code> (self-hosted O3 compiler, MIR logic, stdlib), <code>antt/</code> (Cartesian cubical proof assistant checking 230,940 Mathlib theorems and a 1.4 GB GRH proof), and <code>x86-model/</code> (formal CPU and Linux semantics).
      </p>

      <div class="fact-strip fact-strip-summary">
        <span class="fact-chip fact-chip-links">${totalResources} verified links</span>
        <span class="fact-chip fact-chip-release">Released Dec 17, 2026</span>
        <span class="fact-chip fact-chip-license">Apache-2.0 Upstream</span>
        <span class="fact-chip fact-chip-target">Target: x86-64-v3 Linux</span>
        <span class="fact-chip fact-chip-status">Research Preview (Unaudited)</span>
      </div>
    </header>

    <aside class="disambiguation-aside" aria-label="Entity disambiguation and status">
      <p><strong>Disambiguation &amp; Status:</strong> ${escapeHtml(parsed.note)}</p>
    </aside>

    <div class="controls-bar controls-bar-sticky">
      <div class="search-row search-row-filter">
        <label for="resource-filter" class="search-label">Filter resources</label>
        <input id="resource-filter" class="search-input" type="search" placeholder="Search Rattle docs, AnTT, zlib, Verus, parser bugs... (press /)" autocomplete="off">
        <span id="filter-status" class="search-status search-status-counter" aria-live="polite">Showing ${totalResources} of ${totalResources} resources</span>
      </div>
      <nav class="category-nav" aria-label="Resource categories">
          ${navLinksHtml}
          <a class="nav-pill" href="#canonical-example">Code Example</a>
          <a class="nav-pill" href="#comparison-matrix">Comparisons</a>
          <a class="nav-pill" href="#faq">FAQ</a>
      </nav>
    </div>

    <main id="main-content">
${sectionsHtml}

      <section class="reference-section reference-section-example" id="canonical-example" aria-labelledby="heading-canonical-example">
        <div class="section-header section-header-example">
          <h2 id="heading-canonical-example">Canonical Rattle Contract Example &amp; Crate Layout</h2>
          <span class="section-badge section-badge-example">Zero-bounds-check indexing</span>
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
            <h3>Verified Rattle Crate Layout &amp; AnTT CLI</h3>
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
          <h2 id="heading-comparison-matrix">Rattle vs. Rust, Verus, Lean 4, and CompCert</h2>
          <span class="section-badge section-badge-comparison">Verification scope</span>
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
                <td>MIR contracts down to x86-64 ELF bytes (trusted frontend &amp; x86/Linux model)</td>
                <td>Unmaintained research preview (x86-64-v3 Linux)</td>
              </tr>
              <tr>
                <td><strong>Rust</strong></td>
                <td>Borrow checker (memory safety only)</td>
                <td>Type &amp; alias safety in safe subset (no functional-correctness proofs)</td>
                <td>Production standard</td>
              </tr>
              <tr>
                <td><strong>Verus</strong></td>
                <td>Automated SMT (Z3)</td>
                <td>Rust source proofs (trusts <code>rustc</code> and LLVM backend)</td>
                <td>Active research &amp; production-adjacent systems</td>
              </tr>
              <tr>
                <td><strong>Lean 4</strong></td>
                <td>Dependent type theory (CIC)</td>
                <td>Mathematical &amp; functional proofs; hosts Rattle's <code>x86-model</code> and <code>antt-core</code> proofs</td>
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
          <span class="section-badge section-badge-faq">${faqs.length} answers</span>
        </div>
        <div class="faq-grid faq-grid-list">
${faqHtml}
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="footer-meta footer-meta-left">
        Dedicated to the public domain under <a href="${REPO_URL}/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">CC0-1.0</a> • Last updated <time datetime="${lastMod}">${lastMod}</time>
      </div>
      <div class="footer-links footer-links-right">
        <a href="${REPO_URL}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Contributing</a> •
        <a href="${REPO_URL}/blob/main/CODE_OF_CONDUCT.md" target="_blank" rel="noopener noreferrer">Code of Conduct</a> •
        <a href="${SITE_URL}llms-full.txt">llms-full.txt</a> •
        <a href="${SITE_URL}sitemap.xml">sitemap.xml</a>
      </div>
    </footer>
  </div>

  <script defer>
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
        status.textContent = 'Showing ' + visible + ' of ' + items.length + ' resources';
      };

      input.addEventListener('input', applyFilter);
      window.addEventListener('keydown', (event) => {
        if (event.key === '/' && document.activeElement !== input) {
          event.preventDefault();
          input.focus();
        }
      });
    })();
  </script>
</body>
</html>
`;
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
    `Anthropic's Rattle (${UPSTREAM_URL}, released December 17, 2026 under Apache-2.0) is unrelated to Trail of Bits' crytic/rattle EVM analyzer or CRAN's R data-mining GUI. It targets x86-64-v3 Linux across three pillars: rattle/ (self-hosted O3 compiler, MIR logic, stdlib), antt/ (Cartesian cubical proof assistant demonstrated on 230,940 Mathlib theorems and a 1.4 GB GRH proof), and x86-model/ (formal x86-64 and Linux semantics in Lean 4 and AnTT). It is an unmaintained, unaudited research preview not intended for production use.`,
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
 * Renders the SVG social preview banner to a 1200x630 PNG using rsvg-convert.
 */
function renderOgBanner() {
  execFileSync('rsvg-convert', [BANNER_SVG_PATH, '-o', OG_PNG_PATH, '-w', '1200', '-h', '630'], {
    stdio: 'inherit',
  });
}

function main() {
  mkdirSync(DIST_DIR, { recursive: true });
  const rawReadme = readFileSync(README_PATH, 'utf8');
  const parsed = parseReadme(rawReadme);
  const lastMod = getLastModifiedDate();

  writeFileSync(resolve(DIST_DIR, 'index.html'), buildHtml(parsed, lastMod), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'sitemap.xml'), buildSitemapXml(lastMod), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'robots.txt'), buildRobotsTxt(), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'llms.txt'), buildLlmsTxt(parsed), 'utf8');
  writeFileSync(resolve(DIST_DIR, 'llms-full.txt'), buildLlmsFullTxt(parsed, lastMod), 'utf8');
  renderOgBanner();

  const totalItems = parsed.sections.reduce((acc, section) => acc + section.items.length, 0);
  console.log(`Built GitHub Pages dist/ (${parsed.sections.length} categories, ${totalItems} resources, lastmod ${lastMod}).`);
}

main();
