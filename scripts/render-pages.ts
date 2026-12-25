import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { argv } from "node:process";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

interface Locale {
  lang: string;
  source: string;
  output: string;
  title: string;
  description: string;
  purpose: string;
  example: string;
  line: string;
  sampleLabel: string;
  skip: string;
  brandLabel: string;
  navLabel: string;
  nav: [label: string, id: string][];
  assetPrefix: string;
  currentLanguage: string;
  languageLabel: string;
  englishHref: string;
  japaneseHref: string;
  footer: string;
}

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const docsRoot = resolve(projectRoot, "docs");
const sectionIds = [
  "requirements",
  "portrait",
  "text-style",
  "bubble-style",
  "lifecycle",
  "animation-modes",
  "say-think",
  "clones",
  "reference",
  "troubleshooting",
  "cleanup",
  "regeneration",
];

const locales: Locale[] = [
  {
    lang: "en",
    purpose: "Show speech bubbles.",
    example: "The line Hi! appears inside a speech bubble.",
    line: "Hi!",
    sampleLabel: "Open the speech bubble sample in the editor",
    source: resolve(docsRoot, "block-manual.md"),
    output: resolve(docsRoot, "index.html"),
    title: "TurboWarp-Bubble Block Manual",
    description:
      "Block manual for TurboWarp Bubble, including shapes, placement, portraits, blinking, lip-sync, and the animated continue indicator.",
    skip: "Skip to the manual",
    brandLabel: "Bubble manual home",
    navLabel: "Manual sections",
    nav: [
      ["Get started", "requirements"],
      ["Styles", "bubble-style"],
      ["Display & wait", "lifecycle"],
      ["Block reference", "reference"],
    ],
    languageLabel: "Language",
    englishHref: "./",
    japaneseHref: "./ja/",
    currentLanguage: "en",
    assetPrefix: "./assets/",
    footer: "Source code is available under MPL-2.0.",
  },
  {
    lang: "ja",
    purpose: "せりふを吹き出しにする",
    example: "「やあ！」というせりふが吹き出しに入る。",
    line: "やあ！",
    sampleLabel: "吹き出しのサンプルをエディターで開く",
    source: resolve(docsRoot, "block-manual.ja.md"),
    output: resolve(docsRoot, "ja", "index.html"),
    title: "TurboWarp Bubble ブロック利用マニュアル",
    description:
      "TurboWarp Bubble機能拡張のブロック利用マニュアル。吹き出し形状、配置、表情、目パチ、口パク、入力待ちアイコンを図解します。",
    skip: "マニュアル本文へ移動",
    brandLabel: "Bubble日本語マニュアルの先頭",
    navLabel: "マニュアルの章",
    nav: [
      ["使い始める", "requirements"],
      ["スタイル", "bubble-style"],
      ["表示と待機", "lifecycle"],
      ["ブロック一覧", "reference"],
    ],
    languageLabel: "言語",
    englishHref: "../",
    japaneseHref: "./",
    currentLanguage: "ja",
    assetPrefix: "../assets/",
    footer: "ソースコードはMPL-2.0で公開されています。",
  },
];

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function addSectionIds(content: string): string {
  let index = 0;
  return content.replaceAll("<h2>", () => {
    const id = sectionIds[index];
    index += 1;
    return id === undefined ? "<h2>" : `<h2 id="${id}">`;
  });
}

async function renderPage(locale: Locale): Promise<string> {
  const markdown = await readFile(locale.source, "utf8");
  const blockReference = await readFile(
    resolve(docsRoot, "block-reference.html"),
    "utf8",
  );
  let content = await marked.parse(markdown, { gfm: true });
  content = addSectionIds(content).replaceAll(
    'src="./assets/',
    `src="${locale.assetPrefix}`,
  );
  content = content.replace(/^<h1>(.*?)<\/h1>/, "<h2>$1</h2>");
  const nav = locale.nav
    .map(([label, id]) => `<a href="#${id}">${escapeHtml(label)}</a>`)
    .join("\n          ");

  return `<!doctype html>
<html lang="${locale.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(locale.description)}">
  <title>${escapeHtml(locale.title)}</title>
  <link rel="alternate" hreflang="en" href="https://kubohiroya.github.io/turbowarp-bubble/">
  <link rel="alternate" hreflang="ja" href="https://kubohiroya.github.io/turbowarp-bubble/ja/">
  <link rel="stylesheet" href="${locale.assetPrefix}package-overview.css">
  <style>
    :root { color-scheme: light dark; --ink: #25283a; --muted: #667085; --accent: #d94b68; --accent-strong: #b83255; --accent-soft: #fff0f4; --line: #d9deea; --panel: #fff; --page: #f2f4f8; --code: #25283a; }
    @media (prefers-color-scheme: dark) { :root { --ink: #f7edf1; --muted: #c8bcc2; --accent: #ff8ca3; --accent-strong: #ffb2c1; --accent-soft: #48252f; --line: #50434a; --panel: #211c20; --page: #151215; --code: #100d10; } }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; scroll-padding-top: 6rem; }
    body { margin: 0; overflow-wrap: break-word; color: var(--ink); background: radial-gradient(circle at 12% 0%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 28rem), var(--page); font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif; line-height: 1.75; }
    a { color: var(--accent-strong); text-underline-offset: .18em; }
    a:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; border-radius: .2rem; }
    .skip-link { position: absolute; top: -5rem; left: 1rem; z-index: 20; padding: .65rem .9rem; color: var(--ink); background: var(--panel); border-radius: .5rem; }
    .skip-link:focus { top: 1rem; }
    .site-header { position: sticky; top: 0; z-index: 10; border-bottom: 1px solid color-mix(in srgb, var(--line) 80%, transparent); background: color-mix(in srgb, var(--page) 86%, transparent); backdrop-filter: blur(16px); box-shadow: 0 2px 10px #25283a14; }
    .header-inner { display: flex; width: min(70rem, calc(100% - 2rem)); min-height: 4.25rem; margin-inline: auto; align-items: center; gap: 1rem; }
    .brand { display: inline-flex; align-items: center; gap: .65rem; color: var(--ink); font-weight: 800; text-decoration: none; white-space: nowrap; }
    .brand-mark { display: grid; width: 2rem; height: 2rem; place-items: center; color: #fff; background: linear-gradient(145deg, #ff6680, #b83255); border-radius: .7rem .7rem .7rem .25rem; box-shadow: 0 7px 18px #b8325559; }
    .primary-nav a { color: var(--muted); text-decoration: none; }
    .primary-nav a:hover { color: var(--ink); }
    .primary-nav { display: flex; align-items: center; gap: 1rem; margin-left: auto; font-size: .9rem; }
    .manual { width: min(1080px, calc(100% - 2rem)); margin: 2rem auto 4rem; padding: clamp(1rem, 4vw, 3.5rem); background: var(--panel); border: 1px solid var(--line); border-radius: 20px; box-shadow: 0 12px 36px #25283a12; }
    h1, h2, h3 { line-height: 1.35; scroll-margin-top: 5rem; }
    h1 { margin-top: 0; font-size: clamp(1.9rem, 4vw, 2.8rem); }
    h2 { margin-top: 2.8rem; padding-bottom: .4rem; border-bottom: 2px solid var(--accent); font-size: clamp(1.45rem, 3vw, 2rem); }
    h3 { margin-top: 2rem; font-size: 1.25rem; }
    img { display: block; max-width: 100%; height: auto; margin: 1.5rem auto; border-radius: 12px; }
    table { display: block; width: 100%; overflow-x: auto; border-collapse: collapse; margin: 1.2rem 0; }
    th, td { padding: .65rem .8rem; border: 1px solid var(--line); text-align: left; vertical-align: top; }
    th { background: var(--accent-soft); }
    pre { overflow-x: auto; padding: 1rem 1.1rem; color: #f8fafc; background: var(--code); border-radius: 12px; line-height: 1.55; }
    code { padding: .12em .35em; background: var(--accent-soft); border-radius: 5px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .92em; }
    pre code { padding: 0; color: inherit; background: transparent; }
    blockquote { margin-left: 0; padding: .25rem 1rem; color: var(--muted); border-left: 4px solid var(--accent); }
    .site-footer { padding: 0 1rem 3rem; color: var(--muted); text-align: center; font-size: .9rem; }
    @media (max-width: 850px) { .primary-nav { display: none; } }
    @media (max-width: 620px) { .brand-text { display: none; } .header-inner { gap: .4rem; } .manual { width: 100%; margin-top: 0; border-width: 0; border-radius: 0; box-shadow: none; } }
    @media print { .site-header, .skip-link { display: none; } body { background: #fff; } }
  </style>
</head>
<body>
  <a class="skip-link" href="#manual">${escapeHtml(locale.skip)}</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="./" aria-label="${escapeHtml(locale.brandLabel)}">
        <span class="brand-mark" aria-hidden="true">B</span>
        <span class="brand-text">TurboWarp Bubble</span>
      </a>
      <nav class="primary-nav" aria-label="${escapeHtml(locale.navLabel)}">
        ${nav}
      </nav>
    </div>
  </header>
  <main id="manual" class="manual">
    <section class="package-overview" data-package-overview aria-labelledby="overview-purpose">
      <div class="overview-panel">
        <p class="overview-name">Bubble</p>
        <h1 class="overview-purpose" id="overview-purpose">${escapeHtml(locale.purpose)}</h1>
        <div class="overview-example" role="img" aria-label="${escapeHtml(locale.example)}">
          <span class="overview-value">${escapeHtml(locale.line)}</span>
          <span aria-hidden="true">→</span>
          <span class="overview-speech">${escapeHtml(locale.line)}</span>
        </div>
      </div>
    </section>
    <p><a href="https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=${locale.lang}&amp;project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-bubble%2Fsamples%2Fsay-and-close-bubble.sb3">${escapeHtml(locale.sampleLabel)}</a></p>
${content}  </main>
  <footer class="site-footer">${escapeHtml(locale.footer)}</footer>
${blockReference}
<!-- The shared TurboWarp Plus header. It inserts itself at the top of the
     page in a shadow root, so it cannot disturb the styles below. -->
<script type="module"
        src="https://cdn.jsdelivr.net/npm/@kubohiroya/turbowarp-plus-site-header@0.4.0/dist/auto.js"></script>
</body>
</html>
`;
}

const renderedPages = await Promise.all(
  locales.map(async (locale) => ({
    locale,
    html: await renderPage(locale),
  })),
);

if (argv.includes("--check")) {
  for (const { locale, html } of renderedPages) {
    const current = await readFile(locale.output, "utf8").catch(() => "");
    if (current !== html) {
      throw new Error(`${locale.output} is stale. Run pnpm docs:pages.`);
    }
  }
} else {
  for (const { locale, html } of renderedPages) {
    await mkdir(dirname(locale.output), { recursive: true });
    await writeFile(locale.output, html, "utf8");
  }
}
