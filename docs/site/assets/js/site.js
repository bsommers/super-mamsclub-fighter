// Site behaviour: roster profile panel (data from assets/data/roster.json), screenshot lightbox, copy buttons, md viewer boot.
import { initViewer } from './md-viewer.js';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// --- roster -------------------------------------------------------------------------------------------------------
async function roster() {
  const panel = $('#profile');
  if (!panel) return;
  let data;
  try { data = await (await fetch('assets/data/roster.json')).json(); } catch { return; }
  const byId = Object.fromEntries(data.fighters.map((f) => [f.id, f]));
  const show = (id) => {
    const f = byId[id];
    if (!f) return;
    for (const c of $$('.grid12 .card')) c.setAttribute('aria-pressed', String(c.dataset.id === id));
    const other = data.fighters.find((x) => x.id !== id && !x.boss && x.home === f.home)?.id ?? (id === 'ned' ? 'pete' : 'ned');
    panel.innerHTML = `
      <img src="assets/portraits/${esc(f.id)}.png" alt="${esc(f.name)}" width="220" height="220">
      <h3>${esc(f.name)}</h3><div class="ttl">${esc(f.title)}</div>
      <ul class="chips"><li>${esc(f.style)}</li><li>health ${f.health}</li><li>${f.height} m</li><li>home: ${esc(f.homeName)}</li>${f.boss ? '<li>boss: clear Arcade to unlock</li>' : ''}</ul>
      <p>${esc(f.bio)}</p>
      <table class="movelist"><tbody>
        ${f.specials.map((s) => `<tr><td>${esc(s.input)}</td><td>${esc(s.name)}</td></tr>`).join('')}
        <tr class="super"><td>${esc(f.super.input)}</td><td>${esc(f.super.name)} (super)</td></tr>
      </tbody></table>
      <p><a class="btn sm go" href="play/?autostart=1&amp;p1=${encodeURIComponent(f.id)}&amp;p2=${encodeURIComponent(other)}&amp;stage=${encodeURIComponent(f.home)}${f.boss ? '&amp;unlock=1' : ''}">Play as ${esc(f.name)}</a>
         <a class="btn sm ghost" href="?doc=docs/CHARACTERS.md#${encodeURIComponent(f.id)}" data-md="docs/CHARACTERS.md">Move list</a></p>
      <div class="src">Model: ${esc(f.model)}</div>`;
  };
  for (const c of $$('.grid12 .card')) c.addEventListener('click', () => show(c.dataset.id));
  show('ned');
}

// --- lightbox -----------------------------------------------------------------------------------------------------
function lightbox() {
  const dlg = $('#lightbox');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const img = $('img', dlg), cap = $('p', dlg);
  for (const b of $$('.shots button')) b.addEventListener('click', () => {
    const i = $('img', b);
    img.src = i.dataset.full || i.src; img.alt = i.alt; cap.textContent = b.closest('figure')?.querySelector('figcaption')?.textContent ?? '';
    dlg.showModal();
  });
  $('button', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

// --- copy buttons -------------------------------------------------------------------------------------------------
function copy() {
  for (const b of $$('[data-copy]')) b.addEventListener('click', async () => {
    const t = $(b.dataset.copy)?.innerText ?? '';
    const text = t.split('\n').map((l) => l.replace(/\s+#.*$/, '')).join('\n').trim();
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Select and copy'; }
    setTimeout(() => (b.textContent = 'Copy'), 1500);
  });
}

roster(); lightbox(); copy();
initViewer({ panel: $('#md-viewer'), body: $('#md-body'), title: $('#md-title'), raw: $('#md-raw'), github: $('#md-github'), close: $('#md-close') });
