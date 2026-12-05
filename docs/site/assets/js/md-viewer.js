// In-page Markdown viewer: fetches md/<path> (written by tools/build-pages.mjs), renders GFM with vendored marked, sanitizes with
// vendored DOMPurify, deep-links via ?doc=<path>. Images and links are rewritten so they work from the Pages site.
import { marked } from '../vendor/marked/marked.esm.js';
import DOMPurify from '../vendor/dompurify/purify.es.mjs';

const REPO = 'bsommers/super-mamsclub-fighter';
const RAW = `https://raw.githubusercontent.com/${REPO}/main/`;
const BLOB = `https://github.com/${REPO}/blob/main/`;
const MD_ROOT = 'md/';

const dirOf = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');
/** Resolve a repo-relative link against the folder of the current doc; null if it escapes the repo. */
export function resolveRepoPath(base, rel) {
  const out = [];
  for (const s of (dirOf(base) + rel).split('/')) {
    if (s === '' || s === '.') continue;
    if (s === '..') { if (!out.length) return null; out.pop(); } else out.push(s);
  }
  return out.join('/');
}
/** Repo path of an image -> URL on the Pages site (site files and screenshots are published; anything else comes from GitHub). */
export function siteImage(repoPath) {
  if (repoPath.startsWith('docs/site/')) return repoPath.slice('docs/site/'.length);
  if (repoPath.startsWith('docs/screens/')) return 'assets/shots/' + repoPath.slice('docs/screens/'.length);
  return RAW + repoPath;
}
const isExternal = (u) => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(u);
const viewerHref = (path, anchor = '') => `?doc=${encodeURIComponent(path)}${anchor}`;
const safeDocPath = (p) => /^[\w./-]+\.md$/.test(p) && !p.includes('..');
export function currentDoc() { return new URLSearchParams(location.search).get('doc'); }

function rewrite(root, docPath) {
  for (const a of root.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#')) continue;
    if (isExternal(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; continue; }
    const [pathPart, hash = ''] = href.split('#');
    const target = resolveRepoPath(docPath, pathPart);
    if (target === null) continue;
    if (target.endsWith('.md')) a.setAttribute('href', viewerHref(target, hash ? '#' + hash : ''));
    else if (/\.(jpe?g|png|mp4|webm)$/i.test(target) && (target.startsWith('docs/site/') || target.startsWith('docs/screens/'))) a.setAttribute('href', siteImage(target));
    else { a.setAttribute('href', BLOB + target.replace(/\/$/, '')); a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  }
  for (const img of root.querySelectorAll('img[src]')) {
    const src = img.getAttribute('src');
    if (isExternal(src)) continue;
    const target = resolveRepoPath(docPath, src);
    if (target !== null) img.setAttribute('src', siteImage(target));
    img.loading = 'lazy';
  }
}

export function initViewer({ panel, body, title, raw, github, close }) {
  async function open(path, { push = true, anchor = '' } = {}) {
    panel.hidden = false;
    if (!safeDocPath(path)) { body.textContent = 'Unknown document.'; return; }
    title.textContent = path;
    raw.href = MD_ROOT + path; github.href = BLOB + path;
    body.setAttribute('aria-busy', 'true');
    body.textContent = 'Loading...';
    try {
      let res = await fetch(MD_ROOT + path);
      if (!res.ok) res = await fetch(RAW + path); // files the Pages build does not copy (CHANGELOG, CREDITS) come from GitHub
      if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
      const html = DOMPurify.sanitize(marked.parse(await res.text(), { gfm: true }), { ADD_ATTR: ['target', 'align'] });
      const tpl = document.createElement('template');
      tpl.innerHTML = html;
      rewrite(tpl.content, path);
      body.replaceChildren(tpl.content);
    } catch (e) {
      body.textContent = `Could not load ${path}: ${e.message}. Read it on GitHub instead.`;
    }
    body.removeAttribute('aria-busy');
    if (push) history.pushState({ doc: path }, '', viewerHref(path, anchor));
    const el = anchor && document.getElementById(decodeURIComponent(anchor.slice(1)));
    if (el) el.scrollIntoView(); else panel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  close?.addEventListener('click', () => { panel.hidden = true; history.pushState({}, '', location.pathname + '#docs'); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-md], a[href^="?doc="]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const path = a.dataset.md || new URLSearchParams(a.getAttribute('href')).get('doc');
    if (!path) return;
    e.preventDefault();
    const h = a.getAttribute('href') || '';
    open(path, { anchor: h.includes('#') ? h.slice(h.indexOf('#')) : '' });
  });
  addEventListener('popstate', () => { const d = currentDoc(); if (d) open(d, { push: false }); else panel.hidden = true; });
  const d = currentDoc();
  if (d) open(d, { push: false });
  return { open };
}
