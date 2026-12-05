// Full-screen DOM overlays: character select, stage select, VS splash, results, continue, arcade ending, credits.
// Every screen renders into one #screen root and exposes menu(ev) for keyboard/gamepad menu events
// ({player, action:'up'|'down'|'left'|'right'|'confirm'|'back'|'alt'|'start'}); mouse/touch work through click handlers.
import { el } from './dom.js';
import { gridMove, silhouetteURL, GRID_COLS, randomPick } from './roster-view.js';
import { isSelectable } from './progress.js';
import { endingFor, CREDITS } from './endings.js';

export function createScreens({ parent = document.body, sound = () => {} } = {}) {
  const root = el('div', { id: 'screen', hidden: true });
  parent.appendChild(root);
  let active = null;

  function mount(kind, node, handler) {
    active?.dispose?.();
    root.replaceChildren(node);
    root.hidden = false;
    root.setAttribute('data-screen', kind);
    active = { kind, ...handler };
    return active;
  }
  function close() { active?.dispose?.(); active = null; root.hidden = true; root.replaceChildren(); root.removeAttribute('data-screen'); }

  /** Portrait <img> that starts as a silhouette and swaps to the 3D portrait when it resolves. */
  function portraitImg(entry, getPortrait, { locked = false, cls = '' } = {}) {
    const img = el('img', { class: 'portrait ' + cls, alt: locked ? 'Locked' : entry?.name ?? '', src: silhouetteURL(entry, { locked }), draggable: false });
    if (!locked && entry && getPortrait) {
      Promise.resolve().then(() => getPortrait(entry.id)).then((url) => { if (url && img.isConnected !== false) img.src = url; }).catch(() => {});
    }
    return img;
  }

  // ---------------------------------------------------------------------------------------------------------------
  /**
   * sides: [{ controller: 0|1, label:'1P'|'2P'|'CPU' }, ...]. Sides sharing a controller pick one after another.
   * onDone([idA, idB]); onBack().
   */
  function charSelect({ roster, sides, getPortrait, unlocked = false, devUnlock = false, title = 'SELECT YOUR MEMBER', subtitle = '', preset = [], onDone, onBack }) {
    const n = roster.length;
    const ok = (e) => isSelectable(e, { unlocked, devUnlock });
    const firstFree = (from) => { for (let k = 0; k < n; k++) { const j = (from + k) % n; if (ok(roster[j])) return j; } return 0; };
    const st = sides.map((s, i) => {
      const pre = preset[i] ? roster.findIndex((e) => e.id === preset[i]) : -1;
      return { ...s, cur: pre >= 0 ? pre : firstFree(i === 0 ? 0 : Math.min(n - 1, GRID_COLS - 1)), picked: null };
    });
    const pickingSide = (controller) => st.findIndex((s) => s.controller === controller && !s.picked);
    const panels = st.map((s, i) => {
      const img = el('div', { class: 'cs-big' });
      const name = el('div', { class: 'cs-name' }), ttl = el('div', { class: 'cs-title' }), bio = el('p', { class: 'cs-bio' });
      const tag = el('div', { class: 'cs-tag', textContent: s.label });
      const box = el('div', { class: `cs-panel p${i + 1}` }, tag, img, name, ttl, bio);
      return { box, img, name, ttl, bio, tag, shown: null };
    });
    const cells = roster.map((e, j) => {
      const locked = !ok(e);
      const cell = el('button', { type: 'button', class: 'cs-cell' + (locked ? ' locked' : ''), 'aria-label': locked ? 'Locked fighter' : e.name, 'data-id': e.id },
        portraitImg(e, getPortrait, { locked }), el('span', { class: 'cs-cell-name', textContent: locked ? 'LOCKED' : e.name.split(' ')[0] }),
        el('span', { class: 'cs-cursor c1' }), el('span', { class: 'cs-cursor c2' }));
      cell.style.setProperty('--fc', e.color ?? '#c8102e');
      cell.addEventListener('click', () => {
        const si = pickingSide(0) >= 0 ? pickingSide(0) : pickingSide(1);
        if (si < 0 || !st[si]) return;
        st[si].cur = j; confirm(si);
      });
      cell.addEventListener('pointerenter', () => { const si = pickingSide(0); if (si >= 0 && !locked) { st[si].cur = j; paint(); } });
      return cell;
    });
    const grid = el('div', { class: 'cs-grid' }, cells);
    const hint = el('div', { class: 'cs-hint', textContent: 'Move: stick / WASD / arrows  ·  Select: punch / Enter  ·  Random: LK / MK  ·  Back: Esc' });
    const node = el('div', { class: 'cs' },
      el('div', { class: 'cs-head' }, el('h2', { textContent: title }), subtitle ? el('div', { class: 'cs-sub', textContent: subtitle }) : null),
      el('div', { class: 'cs-body' }, panels[0].box, grid, panels[1]?.box ?? el('div', { class: 'cs-panel empty' })),
      hint);

    function paint() {
      cells.forEach((c, j) => {
        c.classList.toggle('on1', st[0] && st[0].cur === j && (!st[0].picked || st[0].picked === roster[j].id));
        c.classList.toggle('on2', !!st[1] && st[1].cur === j && (!st[1].picked || st[1].picked === roster[j].id) && !(st[0].controller === st[1].controller && !st[0].picked));
        c.classList.toggle('picked', st.some((s) => s.picked === roster[j].id));
      });
      st.forEach((s, i) => {
        const p = panels[i]; if (!p) return;
        const e = roster[s.cur];
        const waiting = i > 0 && st[0].controller === s.controller && !st[0].picked;
        p.box.classList.toggle('waiting', waiting);
        p.box.classList.toggle('locked-in', !!s.picked);
        const showId = waiting ? null : e?.id;
        if (p.shown !== showId) {
          p.shown = showId;
          p.img.replaceChildren(waiting ? el('div', { class: 'cs-wait', textContent: 'NEXT' }) : portraitImg(e, getPortrait, { locked: !ok(e), cls: 'big' }));
          p.name.textContent = waiting ? '' : ok(e) ? e.name : '???';
          p.ttl.textContent = waiting ? '' : ok(e) ? (e.title ?? '') : 'Clear Arcade mode to unlock';
          p.bio.textContent = waiting ? '' : ok(e) ? (e.bio ?? '') : '';
        }
      });
    }
    function confirm(si, random = false) {
      const s = st[si];
      if (random) { const ids = roster.map((e, j) => (ok(e) ? j : -1)).filter((j) => j >= 0); s.cur = randomPick(ids) ?? s.cur; }
      if (!ok(roster[s.cur])) { sound('uiBack'); return; }
      s.picked = roster[s.cur].id; sound('uiLock');
      paint();
      if (st.every((x) => x.picked)) { const ids = st.map((x) => x.picked); setTimeout(() => { if (active === h && st.every((x) => x.picked)) onDone?.(ids); }, 450); }
    }
    const h = mount('charselect', node, {
      menu(ev) {
        const si = pickingSide(ev.player);
        if (ev.action === 'back') {
          const prev = st.map((_, i) => i).filter((i) => st[i].controller === ev.player && st[i].picked);
          if (prev.length) { st[prev.pop()].picked = null; sound('uiBack'); paint(); return true; }
          if (!sides.some((x) => x.controller === ev.player)) return false;
          sound('uiBack'); onBack?.(); return true;
        }
        if (si < 0) return false;
        if (['up', 'down', 'left', 'right'].includes(ev.action)) { st[si].cur = gridMove(st[si].cur, ev.action, n); sound('uiMove'); paint(); return true; }
        if (ev.action === 'confirm' || ev.action === 'start') { confirm(si); return true; }
        if (ev.action === 'alt') { confirm(si, true); return true; }
        return false;
      },
    });
    paint();
    return h;
  }

  // ---------------------------------------------------------------------------------------------------------------
  function stageSelect({ stages, current, onDone, onBack }) {
    let cur = Math.max(0, stages.findIndex((s) => s.id === current));
    const total = stages.length + 1; // + random
    const cards = [...stages, { id: '__random', name: 'Random' }].map((s, i) => {
      const b = el('button', { type: 'button', class: 'ss-card ss-' + s.id, 'data-id': s.id },
        el('span', { class: 'ss-art' }), el('span', { class: 'ss-name', textContent: s.name ?? s.id }));
      b.addEventListener('click', () => { cur = i; pick(); });
      b.addEventListener('pointerenter', () => { cur = i; paint(); });
      return b;
    });
    const node = el('div', { class: 'ss' }, el('h2', { textContent: 'CHOOSE A STAGE' }), el('div', { class: 'ss-grid' }, cards),
      el('div', { class: 'cs-hint', textContent: 'Left / Right to choose  ·  punch or Enter to fight  ·  Esc to go back' }));
    const paint = () => cards.forEach((c, i) => c.classList.toggle('on', i === cur));
    const pick = () => {
      sound('uiLock');
      const id = cur >= stages.length ? stages[Math.floor(Math.random() * stages.length)]?.id : stages[cur].id;
      onDone?.(id);
    };
    const h = mount('stageselect', node, {
      menu(ev) {
        if (ev.action === 'left' || ev.action === 'up') { cur = (cur - 1 + total) % total; sound('uiMove'); paint(); return true; }
        if (ev.action === 'right' || ev.action === 'down') { cur = (cur + 1) % total; sound('uiMove'); paint(); return true; }
        if (ev.action === 'confirm' || ev.action === 'start') { pick(); return true; }
        if (ev.action === 'back') { sound('uiBack'); onBack?.(); return true; }
        return false;
      },
    });
    paint();
    return h;
  }

  // ---------------------------------------------------------------------------------------------------------------
  /** VS splash: resolves `ready` (a Promise, e.g. model loading) and a minimum time, then calls onDone. */
  function vsSplash({ a, b, stageName = '', caption = '', getPortrait, ready = Promise.resolve(), minMs = 2200, onDone }) {
    let done = false, loaded = false, minPassed = false;
    const finish = () => { if (done || !loaded || !minPassed) return; done = true; onDone?.(); };
    const node = el('div', { class: 'vs' },
      el('div', { class: 'vs-side p1' }, portraitImg(a, getPortrait, { cls: 'vs-img' }), el('div', { class: 'vs-name', textContent: a?.name ?? '' }), el('div', { class: 'vs-title', textContent: a?.title ?? '' })),
      el('div', { class: 'vs-mid' }, el('div', { class: 'vs-vs', textContent: 'VS' }), el('div', { class: 'vs-stage', textContent: stageName }), caption ? el('div', { class: 'vs-cap', textContent: caption }) : null,
        el('div', { class: 'vs-load', textContent: 'LOADING' })),
      el('div', { class: 'vs-side p2' }, portraitImg(b, getPortrait, { cls: 'vs-img' }), el('div', { class: 'vs-name', textContent: b?.name ?? '' }), el('div', { class: 'vs-title', textContent: b?.title ?? '' })));
    const t = setTimeout(() => { minPassed = true; finish(); }, minMs);
    Promise.resolve(ready).catch(() => {}).then(() => { loaded = true; node.classList.add('loaded'); finish(); });
    return mount('vs', node, {
      menu(ev) { if (ev.action === 'confirm' || ev.action === 'start') { minPassed = true; finish(); return true; } return false; },
      dispose() { clearTimeout(t); },
    });
  }

  // ---------------------------------------------------------------------------------------------------------------
  /** Results: headline + buttons [{label, fn, primary}]. */
  function results({ headline, sub = '', winner, getPortrait, buttons = [], quote = '' }) {
    const btns = buttons.map((b) => el('button', { type: 'button', class: 'mbtn' + (b.primary ? ' primary' : ''), textContent: b.label, onclick: () => { sound('uiSelect'); b.fn(); } }));
    const node = el('div', { class: 'res' },
      winner ? el('div', { class: 'res-art' }, portraitImg(winner, getPortrait, { cls: 'res-img' })) : null,
      el('div', { class: 'res-body' }, el('h2', { textContent: headline }), sub ? el('div', { class: 'res-sub', textContent: sub }) : null,
        quote ? el('p', { class: 'res-quote', textContent: quote }) : null, el('div', { class: 'res-btns' }, btns)));
    const h = mount('results', node, {
      menu(ev) {
        const items = btns, i = items.indexOf(document.activeElement);
        if (['up', 'left'].includes(ev.action)) { items[(i - 1 + items.length) % items.length]?.focus(); sound('uiMove'); return true; }
        if (['down', 'right'].includes(ev.action)) { items[(i + 1) % items.length]?.focus(); sound('uiMove'); return true; }
        if (ev.action === 'confirm' || ev.action === 'start') { (items[i] ?? items[0])?.click(); return true; }
        return false;
      },
    });
    setTimeout(() => btns[0]?.focus(), 0);
    return h;
  }

  /** Continue countdown (arcade loss). */
  function continueScreen({ fighter, getPortrait, seconds = 10, onYes, onNo }) {
    let n = seconds, done = false;
    const num = el('div', { class: 'cont-n', textContent: String(n) });
    const end = (yes) => { if (done) return; done = true; clearInterval(iv); (yes ? onYes : onNo)?.(); };
    const yes = el('button', { type: 'button', class: 'mbtn primary', textContent: 'Continue', onclick: () => { sound('uiSelect'); end(true); } });
    const no = el('button', { type: 'button', class: 'mbtn', textContent: 'Give up', onclick: () => { sound('uiBack'); end(false); } });
    const node = el('div', { class: 'cont' }, portraitImg(fighter, getPortrait, { cls: 'cont-img' }), el('h2', { textContent: 'CONTINUE?' }), num,
      el('div', { class: 'res-btns' }, yes, no));
    const iv = setInterval(() => { n--; num.textContent = String(Math.max(0, n)); sound('uiTick'); if (n <= 0) end(false); }, 1000);
    setTimeout(() => yes.focus(), 0);
    return mount('continue', node, {
      menu(ev) {
        if (ev.action === 'confirm' || ev.action === 'start') { (document.activeElement === no ? no : yes).click(); return true; }
        if (ev.action === 'back') { no.click(); return true; }
        if (['left', 'right', 'up', 'down'].includes(ev.action)) { (document.activeElement === yes ? no : yes).focus(); return true; }
        if (ev.action === 'alt') { n = Math.max(1, n - 1); num.textContent = String(n); return true; } // mash to speed up
        return false;
      },
      dispose() { clearInterval(iv); },
    });
  }

  function ending({ fighter, getPortrait, onDone }) {
    const [p1, p2] = endingFor(fighter?.id);
    const btn = el('button', { type: 'button', class: 'mbtn primary', textContent: 'Credits', onclick: () => onDone?.() });
    const node = el('div', { class: 'ending' }, el('div', { class: 'end-card' },
      portraitImg(fighter, getPortrait, { cls: 'end-img' }),
      el('div', { class: 'end-text' }, el('div', { class: 'end-kicker', textContent: 'MEMBERS\' TOURNAMENT CHAMPION' }), el('h2', { textContent: fighter?.name ?? '' }),
        el('p', { textContent: p1 }), el('p', { textContent: p2 }), el('div', { class: 'end-unlock', textContent: 'New challengers unlocked: Jesse and Kujo are now selectable!' }), btn)));
    setTimeout(() => btn.focus(), 0);
    return mount('ending', node, { menu(ev) { if (ev.action === 'confirm' || ev.action === 'start' || ev.action === 'back') { btn.click(); return true; } return false; } });
  }

  function credits({ onDone }) {
    let t = null;
    const roll = el('div', { class: 'cr-roll' }, CREDITS.map(([a, b]) => el('div', { class: 'cr-line' }, el('div', { class: 'cr-a', textContent: a }), b ? el('div', { class: 'cr-b', textContent: b }) : null)));
    const node = el('div', { class: 'credits' }, roll, el('div', { class: 'cs-hint', textContent: 'Press any button' }));
    const finish = () => { clearTimeout(t); onDone?.(); };
    node.addEventListener('click', finish);
    t = setTimeout(finish, 22000);
    return mount('credits', node, { menu(ev) { if (['confirm', 'back', 'start'].includes(ev.action)) { finish(); return true; } return false; }, dispose() { clearTimeout(t); } });
  }

  return {
    root, charSelect, stageSelect, vsSplash, results, continueScreen, ending, credits, close,
    get active() { return active; },
    menu(ev) { return active?.menu?.(ev) ?? false; },
  };
}
