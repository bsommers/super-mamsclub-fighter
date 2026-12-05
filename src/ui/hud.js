// Fight HUD (DOM overlay): health bars with delayed red drain, round pips, timer, super meters with level flash, combo
// counters, names, announcer text, and the training input display. Pure logic lives in hud-format.js.
import { el } from './dom.js';
import { formatTimer, hpFraction, createDrain, stepDrain, meterInfo, roundPips, hudName, announce, comboFromHit } from './hud-format.js';
import { NUMPAD_ARROWS, BUTTON_SHORT } from '../input/display.js';

export function createHud(parent = document.body) {
  const side = (i) => {
    const red = el('div', { class: 'hp-red' }), fill = el('div', { class: 'hp-fill' });
    const bar = el('div', { class: 'hp' }, el('div', { class: 'hp-back' }), red, fill);
    const name = el('div', { class: 'name' }), pips = el('div', { class: 'pips' });
    const mfill = el('div', { class: 'meter-fill' }), mlvl = el('div', { class: 'meter-lvl', textContent: '0' });
    const meter = el('div', { class: 'meter' }, el('div', { class: 'meter-bar' }, mfill), mlvl);
    const combo = el('div', { class: 'combo' });
    const tag = el('div', { class: 'ptag', textContent: i ? '2P' : '1P' });
    const box = el('div', { class: `side p${i + 1}` }, bar, el('div', { class: 'nameplate' }, tag, name, pips));
    return { box, red, fill, name, pips, meter, mfill, mlvl, combo, tag, drain: createDrain(), comboT: 0, pipKey: '' };
  };
  const S = [side(0), side(1)];
  const timer = el('div', { class: 'timer', textContent: '99' });
  const ann = el('div', { class: 'announce', 'aria-live': 'polite' });
  const inputs = [el('ol', { class: 'inputlog p1' }), el('ol', { class: 'inputlog p2' })];
  const tip = el('div', { class: 'hud-tip' });
  const root = el('div', { id: 'hud', hidden: true },
    el('div', { class: 'hud-top' }, S[0].box, timer, S[1].box),
    el('div', { class: 'hud-bottom' }, el('div', { class: 'meter-slot p1' }, S[0].meter), el('div', { class: 'meter-slot p2' }, S[1].meter)),
    S[0].combo, S[1].combo, ann, inputs[0], inputs[1], tip);
  S[0].combo.classList.add('p1'); S[1].combo.classList.add('p2');
  parent.appendChild(root);

  let cfg = { rounds: 2, names: ['', ''], training: false, tags: ['1P', '2P'] };
  let annT = 0, annQueue = [], last = null;

  function showAnn(a) {
    ann.textContent = a.text; ann.className = 'announce show ' + (a.cls ?? '');
    void ann.offsetWidth; // restart the CSS animation
    annT = (a.ms ?? 1200) / 1000;
  }

  return {
    root,
    show(v) { root.hidden = !v; },
    /** New match: names, wins needed, training flag, side tags (1P/2P/CPU). */
    setup({ names = ['', ''], rounds = 2, training = false, tags = ['1P', '2P'] } = {}) {
      cfg = { names, rounds, training, tags };
      S.forEach((s, i) => {
        s.name.textContent = hudName(names[i]); s.tag.textContent = tags[i] ?? ''; s.drain = createDrain(); s.pipKey = '';
        s.combo.textContent = ''; s.combo.classList.remove('show'); s.box.classList.remove('danger');
      });
      root.classList.toggle('training', !!training);
      inputs.forEach((l, i) => { l.replaceChildren(); l.hidden = !training || i > 0; });
      ann.textContent = ''; ann.className = 'announce'; annQueue = []; annT = 0;
      tip.textContent = training ? 'TRAINING  -  Esc: menu / dummy settings' : '';
    },
    update(snap, dt) {
      if (!snap) return;
      last = snap;
      timer.textContent = cfg.training ? '∞' : formatTimer(snap.timer);
      timer.classList.toggle('low', !cfg.training && Number.isFinite(snap.timer) && snap.timer <= 10 && snap.phase === 'fight');
      (snap.fighters ?? []).slice(0, 2).forEach((f, i) => {
        const s = S[i];
        const frac = hpFraction(f.hp, f.maxHp ?? 1000);
        stepDrain(s.drain, frac, dt);
        s.fill.style.transform = `scaleX(${s.drain.shown})`;
        s.red.style.transform = `scaleX(${s.drain.red})`;
        s.box.classList.toggle('danger', frac > 0 && frac < 0.25);
        const m = meterInfo(f.meter ?? 0);
        s.mfill.style.transform = `scaleX(${m.frac})`;
        s.mlvl.textContent = m.full ? 'MAX' : String(m.level);
        s.meter.classList.toggle('full', m.full);
        const key = (snap.wins?.[i] ?? 0) + '/' + cfg.rounds;
        if (key !== s.pipKey) {
          s.pipKey = key;
          s.pips.replaceChildren(...roundPips(snap.wins?.[i] ?? 0, cfg.rounds).map((w) => el('span', { class: 'pip' + (w ? ' won' : '') })));
        }
        if (s.comboT > 0) { s.comboT -= dt; if (s.comboT <= 0) s.combo.classList.remove('show'); }
      });
      if (annT > 0) { annT -= dt; if (annT <= 0) { ann.className = 'announce'; if (annQueue.length) showAnn(annQueue.shift()); } }
    },
    /** Bus event (already drained from the frame's queue). */
    event(type, p) {
      if (type === 'hit') {
        const c = comboFromHit(p);
        if (c) { const s = S[c.side]; s.combo.textContent = c.text; s.combo.classList.remove('show'); void s.combo.offsetWidth; s.combo.classList.add('show'); s.comboT = 1.3; }
        return;
      }
      const hp = (last?.fighters ?? []).map((f) => hpFraction(f.hp, f.maxHp ?? 1000));
      const a = announce(type, p, { rounds: cfg.rounds, wins: last?.wins, names: cfg.names, hp });
      if (!a || (cfg.training && type !== 'dizzy' && type !== 'tech')) return;
      if (annT > 0 && a.cls !== 'go' && a.cls !== 'small') annQueue.push(a); else showAnn(a);
    },
    /** Training input display: entries newest-first from createInputHistory().entries(). */
    inputLog(i, entries) {
      const l = inputs[i];
      if (!l || l.hidden) return;
      l.replaceChildren(...entries.slice(0, 12).map((e) => el('li', {},
        el('span', { class: 'dir', textContent: NUMPAD_ARROWS[e.dir] ?? e.arrow }),
        el('span', { class: 'btns', textContent: e.buttons.map((b) => BUTTON_SHORT[b]).join(' ') }),
        el('span', { class: 'fr', textContent: String(e.frames) }))));
    },
    say(text, cls = 'round', ms = 1200) { showAnn({ text, cls, ms }); },
  };
}
