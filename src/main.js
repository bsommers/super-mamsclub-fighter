// Super Mams Club Fighter shell: screens, fixed-step loop, input, audio and wiring (ARCHITECTURE.md §7).
//   input (src/input) -> sim (createMatchFromSelection, 60 Hz fixed step) -> snapshot + drained bus events -> view.render + HUD + audio.
// Smoke convention (docs/BOTPLAY.md, §7): ?autostart=1&seed=N&bot=1&p1=<id>&p2=<id>&stage=<id> starts a match at once,
// ?attract=1 runs CPU vs CPU, ?unlock=1 unlocks the bosses. Every running match is published as window.__game
// = { seed, snapshot(), t, ticks, outcome } (live getters).
import { createStartMenu, DEFAULT_OPTIONS } from './ui/startmenu.js';
import { loadSettings, saveSettings, extendSettings } from './core/settings.js';
import { createBus } from './core/events.js';
import { DT } from './core/defs.js';
import { createMatchFromSelection } from './sim/game.js';
import { ROSTER } from './data/roster.js';
import { STAGES } from './data/stages.js';
import { ladderFor } from './data/ladder.js';
import { createView } from './render/view.js';
import { createInput } from './input/index.js';
import { ACTIONS, ACTION_LABELS, BUTTONS, keyLabel, rebind, describeKeymap, neutralInput } from './input/keymap.js';
import { PAD_BUTTON_NAMES, rebindPad, DEFAULT_PADMAP } from './input/gamepad.js';
import { createInputHistory } from './input/display.js';
import { createAudio } from './audio/engine.js';
import { EVENT_TYPES } from './audio/sfx.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { navigateFocus } from './ui/dom.js';
import { asList, byId, arcadeMatch, randomPick } from './ui/roster-view.js';
import { loadProgress, recordClear, isSelectable } from './ui/progress.js';

// ---- boot ---------------------------------------------------------------------------------------------------------
const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const P = (k) => params.get(k);
const autostart = P('autostart') === '1';
const attractOnly = P('attract') === '1';
const devUnlock = P('unlock') === '1';

extendSettings({ difficulty: 4, rounds: 2, roundTime: 99, quality: 'medium', trainDummy: 'stand', trainInfHp: true, trainInfMeter: true, trainInputs: true });
let settings = loadSettings();
// Dev/smoke overrides (not persisted): ?rounds=1&time=30&cpu=8
if (P('rounds')) settings = { ...settings, rounds: Math.max(1, Math.min(3, Number(P('rounds')) || 2)) };
if (P('time')) settings = { ...settings, roundTime: Math.max(5, Math.min(99, Number(P('time')) || 99)) };
if (P('cpu')) settings = { ...settings, difficulty: Math.max(1, Math.min(8, Number(P('cpu')) || 4)) };
const setSettings = (s) => { settings = s; saveSettings(s); audio.applySettings(); view?.setQuality?.(s.quality); };

const ROS = asList(ROSTER);
const STG = asList(STAGES);
const rosterIds = ROS.map((e) => e.id);
const stageIds = STG.map((s) => s.id);
const fighterOf = (id) => byId(ROS, id) ?? ROS[0];
const stageOf = (id) => byId(STG, id) ?? STG[0];
let progress = loadProgress();
const selectableIds = () => ROS.filter((e) => isSelectable(e, { unlocked: progress.unlocked, devUnlock })).map((e) => e.id);
const normalIds = () => ROS.filter((e) => !e.unlock).map((e) => e.id);

const canvas = document.getElementById('game');
const audio = createAudio({ getSettings: () => settings });
const input = createInput({ target: window });
const hud = createHud(document.body);
const screens = createScreens({ parent: document.body, sound: (n) => audio.play(n) });
const history = [createInputHistory(), createInputHistory()];

let view = null, viewReady = Promise.resolve();
try {
  view = createView(canvas, { quality: { low: 'low', medium: 'med', high: 'high' }[settings.quality] ?? 'med' });
  viewReady = Promise.resolve(view?.ready).catch((e) => console.warn('view not ready:', e?.message ?? e));
} catch (e) { console.warn('view unavailable:', e?.message ?? e); view = null; }
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  try { view?.resize(w, h); } catch (e) { console.warn(e); }
}
addEventListener('resize', resize); resize();

// View work is serialized: loads run in request order and a superseded load is skipped, so a slow attract load can never
// overwrite the fighters of the match the player just started. Portraits run one at a time on their own queue.
let viewQueue = Promise.resolve(), loadToken = 0;
const enqueue = (fn) => (viewQueue = viewQueue.then(fn, fn));
function loadIntoView(p1, p2, stage) {
  if (!view) return Promise.resolve();
  const token = ++loadToken;
  return enqueue(async () => {
    if (token !== loadToken) return; // superseded
    try { await Promise.all([view.loadFighters([p1, p2]), view.setStage(stage)]); } catch (e) { console.warn('view load failed:', e?.message ?? e); }
  });
}
const portraits = new Map();
let portraitQueue = Promise.resolve();
function getPortrait(id) {
  if (!view?.portrait) return Promise.resolve(null);
  if (!portraits.has(id)) {
    const run = () => viewQueue.then(() => view.portrait(id, 256)); // one at a time, after any pending fight load
    portraits.set(id, (portraitQueue = portraitQueue.then(run, run)).catch(() => null));
  }
  return portraits.get(id);
}

// ---- match state --------------------------------------------------------------------------------------------------
/**
 * match = { game, bus, sel:{p1,p2,stage}, mode:'attract'|'arcade'|'versus'|'training'|'quick'|'smoke', human:[bool,bool],
 *           controllers:[0|1|null, ...], cpu:[lvl|null, lvl|null], rounds, roundTime, seed, ticking, endT, done, onEnd }
 */
let match = null;
let pending = [];
let acc = 0, last = 0;
let arcade = null; // { player, index, continues }
let versusKind = 'pvc';

const clampLvl = (n) => Math.max(1, Math.min(8, Math.round(Number(n) || 4)));
const newSeed = () => (Date.now() % 100000) + 1;

function publish(m) {
  const handle = { seed: m.seed, mode: m.mode, p1: m.sel.p1, p2: m.sel.p2, stage: m.sel.stage, snapshot: () => m.game.snapshot() };
  for (const k of ['t', 'ticks', 'outcome']) Object.defineProperty(handle, k, { get: () => m.game[k], enumerable: true });
  window.__game = handle;
}

/** Build a match (sim + bus) and load its fighters/stage into the view. Returns { match, ready }. */
function buildMatch({ p1, p2, stage, mode, human = [true, false], cpu = [null, null], seed = newSeed(), rounds, roundTime, controllers }) {
  const bus = createBus();
  const training = mode === 'training';
  const sel = { p1, p2, stage };
  const opts = {
    seed, p1, p2, stage, cpu, bus,
    rounds: rounds ?? settings.rounds, roundTime: training ? 99 : roundTime ?? settings.roundTime,
    training: training ? { infiniteHealth: !!settings.trainInfHp, infiniteMeter: !!settings.trainInfMeter } : undefined,
  };
  const game = createMatchFromSelection(opts);
  const m = { game, bus, sel, mode, human, cpu, seed, rounds: opts.rounds, roundTime: opts.roundTime, controllers: controllers ?? human.map((h, i) => (h ? i : null)), ticking: false, endT: 0, done: false, onEnd: null };
  for (const t of EVENT_TYPES) bus.on(t, (p) => { if (match === m) pending.push({ type: t, ...(p ?? {}) }); });
  return { m, ready: loadIntoView(p1, p2, stage) };
}

function activate(m, { hudOn = true } = {}) {
  match = m; pending = []; acc = 0; m.ticking = true;
  history.forEach((h) => h.clear());
  hud.setup({
    names: [fighterOf(m.sel.p1)?.name ?? m.sel.p1, fighterOf(m.sel.p2)?.name ?? m.sel.p2], rounds: m.rounds, training: m.mode === 'training' && settings.trainInputs,
    tags: m.human.map((h, i) => (m.mode === 'training' && i === 1 ? 'DUMMY' : h ? (m.mode === 'versus' && versusKind === 'pvp' ? `${i + 1}P` : '1P') : 'CPU')),
  });
  hud.show(hudOn);
  input.touch.show(m.human[0] && m.mode !== 'attract');
  audio.music(m.sel.stage);
  if (m.mode !== 'attract' || attractOnly) publish(m);
  menu?.refresh();
}

/** Match over but keep its last frame on screen behind the results overlay. */
function freezeMatch() {
  if (match) match.ticking = false;
  hud.show(false); input.touch.show(false);
  menu?.refresh();
}
function stopMatch() {
  match = null; pending = []; hud.show(false); input.touch.show(false);
  delete window.__game;
  menu?.refresh();
}

// ---- inputs per side ------------------------------------------------------------------------------------------------
function dummyInput(snap) {
  const me = snap?.fighters?.[1], foe = snap?.fighters?.[0];
  const out = neutralInput();
  const away = me && foe ? Math.sign(me.x - foe.x) || 1 : 1;
  switch (settings.trainDummy) {
    case 'crouch': out.y = -1; break;
    case 'jump': out.y = 1; break;
    case 'block': out.x = away; break;
    case 'crouchBlock': out.x = away; out.y = -1; break;
    default: break;
  }
  return out;
}
function sideInputs(m) {
  const single = m.human.filter(Boolean).length === 1;
  const snap = m.mode === 'training' ? m.game.snapshot() : null;
  return [0, 1].map((i) => {
    if (m.mode === 'training' && i === 1) return settings.trainDummy === 'cpu' ? null : dummyInput(snap);
    if (!m.human[i]) return null;
    return input.sample(m.controllers[i] ?? i, { mergeOther: single, touch: (m.controllers[i] ?? i) === 0 });
  });
}

// ---- loop -----------------------------------------------------------------------------------------------------------
const paused = () => !!(menu && menu.isOpen && match && match.mode !== 'attract');
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  input.poll();
  const ig = inGame();
  if (ig !== frame.ig) { frame.ig = ig; menu.refresh(); }
  const m = match;
  if (m && m.ticking && !paused()) {
    acc = Math.min(acc + dt, 0.25); // clamp: a background tab must not fast-forward the sim
    while (acc >= DT) {
      const ins = sideInputs(m);
      if (m.mode === 'training' && settings.trainInputs) {
        const s = m.game.snapshot();
        ins.forEach((inp, i) => { if (inp) history[i].push(inp, s.fighters?.[i]?.face ?? (i ? -1 : 1)); });
      }
      m.game.update(DT, ins.map((x) => x ?? neutralInput()));
      acc -= DT;
    }
  }
  if (m) {
    const snap = m.game.snapshot();
    const evs = pending; pending = [];
    try { view?.render(snap, evs, paused() ? 0 : dt); } catch (e) { if (!frame.warned) { frame.warned = true; console.warn('view.render failed:', e); } }
    if (!paused()) {
      hud.update(snap, dt);
      for (const ev of evs) {
        hud.event(ev.type, ev);
        if (m.mode !== 'attract' || attractOnly) audio.event(ev.type, ev, { human: m.human });
      }
    }
    if (m.mode === 'training' && settings.trainInputs) { hud.inputLog(0, history[0].entries()); }
    checkEnd(m, snap, dt);
  } else {
    try { view?.render(null, [], dt); } catch { /* idle frame */ }
  }
  requestAnimationFrame(frame);
}

function winnerOf(m, snap) {
  const o = m.game.outcome ?? snap.outcome;
  if (!o) return undefined;
  if ('winner' in o) return o.winner;
  if ('win' in o) return o.win ? 0 : 1;
  return null;
}
function checkEnd(m, snap, dt) {
  if (m.done || paused()) return;
  if (m.mode === 'training') {
    if (snap.phase === 'matchEnd' || m.game.outcome) { m.done = true; setTimeout(() => { if (match === m) restartMatch(); }, 1200); }
    return;
  }
  if (snap.phase !== 'matchEnd' && !m.game.outcome) return;
  m.endT += dt;
  if (m.endT < 3.0) return; // let the KO / win poses play
  m.done = true;
  const w = winnerOf(m, snap);
  if (m.mode === 'attract') { startAttract(); return; }
  if (autostart) return; // smoke runs stay on the final frame
  m.ticking = false;
  onMatchEnd(m, w);
}

// ---- flows ----------------------------------------------------------------------------------------------------------
function cpuLevel() { return clampLvl(settings.difficulty); }

let attractLoading = false;
function startAttract() {
  const ids = normalIds().length ? normalIds() : rosterIds;
  const a = randomPick(ids), b = randomPick(ids.filter((x) => x !== a)) ?? a;
  const st = randomPick(stageIds);
  const { m, ready } = buildMatch({ p1: a, p2: b, stage: st, mode: 'attract', human: [false, false], cpu: [clampLvl(5 + Math.random() * 3), clampLvl(5 + Math.random() * 3)], rounds: 2, roundTime: 99 });
  attractLoading = true;
  ready.then(() => { attractLoading = false; if (!match || match.mode === 'attract') { activate(m, { hudOn: attractOnly }); } });
}

/** Start a fight with a VS splash (or immediately). */
function fight({ p1, p2, stage, mode, human, cpu, controllers, caption = '', splash = true, onEnd, seed }) {
  screens.close();
  const { m, ready } = buildMatch({ p1, p2, stage, mode, human, cpu, controllers, seed });
  m.onEnd = onEnd;
  lastFight = { p1, p2, stage, mode, human, cpu, controllers, caption, onEnd };
  if (!splash) { activate(m); return m; }
  hud.show(false);
  audio.music('select');
  screens.vsSplash({ a: fighterOf(p1), b: fighterOf(p2), stageName: stageOf(stage)?.name ?? stage, caption, getPortrait, ready, onDone: () => { screens.close(); activate(m); } });
  return m;
}
let lastFight = null;
function restartMatch() {
  if (!lastFight) return;
  fight({ ...lastFight, splash: false });
}

function onMatchEnd(m, w) {
  m.onEnd?.(w);
}

function toTitle() {
  screens.close();
  arcade = null; lastFight = null;
  stopMatch();
  hud.show(false);
  audio.music('title');
  startAttract();
  menu.open('main');
}

// Arcade -------------------------------------------------------------------------------------------------------------
function startArcade() {
  menu.close(false);
  audio.music('select');
  screens.charSelect({
    roster: ROS, sides: [{ controller: 0, label: '1P' }], getPortrait, unlocked: progress.unlocked, devUnlock, title: 'ARCADE  -  SELECT YOUR MEMBER',
    subtitle: 'Win the Members\' Tournament: 10 opponents stand between you and the Executive Membership.',
    onBack: toTitle,
    onDone: ([id]) => { arcade = { player: id, ladder: ladderFor(id), index: 0, continues: 0 }; arcadeNext(); },
  });
}
function arcadeNext() {
  const e = arcadeMatch(arcade.ladder, arcade.index, arcade.player, { difficulty: settings.difficulty });
  if (!e) { arcadeCleared(); return; }
  const opp = e.p2 ?? e.opponent;
  fight({
    p1: arcade.player, p2: opp, stage: e.stage ?? fighterOf(opp)?.home ?? stageIds[0], mode: 'arcade', human: [true, false], cpu: [null, e.cpuLevel],
    caption: e.last ? 'FINAL MATCH' : `MATCH ${e.index + 1} / ${e.total}`,
    onEnd: (w) => {
      if (w === 0) {
        if (e.last) { arcadeCleared(); return; }
        freezeMatch();
        screens.results({ headline: 'YOU WIN!', sub: `Next: ${fighterOf(arcadeMatch(arcade.ladder, arcade.index + 1, arcade.player)?.p2)?.name ?? '???'}`, winner: fighterOf(arcade.player), getPortrait,
          buttons: [{ label: 'Next Match', primary: true, fn: () => { arcade.index++; arcadeNext(); } }, { label: 'Main Menu', fn: toTitle }] });
      } else {
        freezeMatch();
        screens.continueScreen({ fighter: fighterOf(arcade.player), getPortrait, onYes: () => { arcade.continues++; arcadeNext(); }, onNo: () => gameOver() });
      }
    },
  });
}
function gameOver() {
  screens.results({ headline: 'GAME OVER', sub: `You reached match ${arcade.index + 1}.`, buttons: [{ label: 'Main Menu', primary: true, fn: toTitle }] });
}
function arcadeCleared() {
  freezeMatch();
  progress = recordClear(arcade.player);
  audio.music('title');
  screens.ending({ fighter: fighterOf(arcade.player), getPortrait, onDone: () => screens.credits({ onDone: toTitle }) });
}

// Versus -------------------------------------------------------------------------------------------------------------
function startVersus(kind) {
  versusKind = kind;
  menu.close(false);
  audio.music('select');
  const human = kind === 'pvp' ? [true, true] : kind === 'pvc' ? [true, false] : [false, false];
  const sides = kind === 'pvp' ? [{ controller: 0, label: '1P' }, { controller: 1, label: '2P' }]
    : kind === 'pvc' ? [{ controller: 0, label: '1P' }, { controller: 0, label: 'CPU' }] : [{ controller: 0, label: 'CPU 1' }, { controller: 0, label: 'CPU 2' }];
  const title = kind === 'pvp' ? 'VERSUS  -  1P vs 2P' : kind === 'pvc' ? 'VERSUS  -  1P vs CPU' : 'VERSUS  -  CPU vs CPU';
  screens.charSelect({
    roster: ROS, sides, getPortrait, unlocked: progress.unlocked, devUnlock, title, onBack: toTitle,
    onDone: ([a, b]) => screens.stageSelect({
      stages: STG, current: fighterOf(b)?.home, onBack: () => startVersus(kind),
      onDone: (stage) => versusFight({ a, b, stage, human }),
    }),
  });
}
function versusFight({ a, b, stage, human }) {
  const lvl = cpuLevel();
  fight({
    p1: a, p2: b, stage, mode: 'versus', human, cpu: human.map((h) => (h ? null : lvl)), controllers: human.map((h, i) => (h ? i : null)),
    caption: human.every(Boolean) ? '1P  vs  2P' : human.some(Boolean) ? '1P  vs  CPU' : 'CPU  vs  CPU',
    onEnd: (w) => {
      freezeMatch();
      const win = w == null ? null : fighterOf(w === 0 ? a : b);
      screens.results({
        headline: w == null ? 'DRAW GAME' : `${w === 0 ? (human[0] ? '1P' : 'CPU 1') : (human[1] ? '2P' : human[0] ? 'CPU' : 'CPU 2')} WINS`, sub: win?.name ?? '', winner: win, getPortrait,
        buttons: [{ label: 'Rematch', primary: true, fn: () => versusFight({ a, b, stage, human }) }, { label: 'Character Select', fn: () => startVersus(versusKind) }, { label: 'Main Menu', fn: toTitle }],
      });
    },
  });
}

// Training -----------------------------------------------------------------------------------------------------------
function startTraining() {
  menu.close(false);
  audio.music('select');
  screens.charSelect({
    roster: ROS, sides: [{ controller: 0, label: '1P' }, { controller: 0, label: 'DUMMY' }], getPortrait, unlocked: progress.unlocked, devUnlock,
    title: 'TRAINING  -  PICK YOU, THEN THE DUMMY', onBack: toTitle,
    onDone: ([a, b]) => fight({ p1: a, p2: b, stage: fighterOf(a)?.home ?? stageIds[0], mode: 'training', human: [true, false], cpu: [null, settings.trainDummy === 'cpu' ? cpuLevel() : null], splash: false }),
  });
}

// Quick match (title "Play"): random fighters, P1 vs CPU, no splash ---------------------------------------------------------
function quickMatch() {
  menu.close(false);
  const ids = selectableIds();
  const a = randomPick(ids), b = randomPick(ids.filter((x) => x !== a)) ?? a;
  versusKind = 'pvc';
  const human = [true, false];
  const go = () => fight({ p1: a, p2: b, stage: fighterOf(b)?.home ?? randomPick(stageIds), mode: 'quick', human, cpu: [null, cpuLevel()], splash: false,
    onEnd: (w) => { freezeMatch(); screens.results({ headline: w === 0 ? 'YOU WIN!' : w == null ? 'DRAW GAME' : 'YOU LOSE', sub: `${fighterOf(w === 1 ? b : a)?.name ?? ''} wins`, winner: fighterOf(w === 1 ? b : a), getPortrait, buttons: [{ label: 'Play Again', primary: true, fn: () => quickMatch() }, { label: 'Main Menu', fn: toTitle }] }); } });
  return go();
}

// ---- menus ----------------------------------------------------------------------------------------------------------
const controlsRows = () => {
  const k1 = describeKeymap(input.keymap.p1), k2 = describeKeymap(input.keymap.p2);
  return [
    ['1P move (up left down right)', k1.move], ['1P punches LP MP HP', k1.punches], ['1P kicks LK MK HK', k1.kicks],
    ['2P move', k2.move], ['2P punches', k2.punches], ['2P kicks', k2.kicks],
    ['Gamepad', 'D-pad/stick move, X Y RB punches, A B RT kicks, LB = LP+LK, LT = MP+MK, Start = pause'],
    ['Touch', 'left half = stick, right buttons = LP MP HP / LK MK HK'],
    ['Specials', 'motions like 236 (down, down-forward, forward) + punch; see the move list'],
    ['Block', 'hold back (away from the opponent); crouch-block lows'],
    ['Throw', 'forward or back + HP up close; tech with LP+LK'],
    ['Esc / P / Start', 'Pause'],
  ];
};

let remapPlayer = 'p1';
let capturing = null; // { player, action } | { pad: action }
const views = {
  versus: (api) => [
    api.el('h2', { textContent: 'Versus' }),
    api.btn('1P vs 2P', () => startVersus('pvp'), 'primary'),
    api.btn('1P vs CPU', () => startVersus('pvc')),
    api.btn('CPU vs CPU', () => startVersus('cvc')),
    api.back(),
  ],
  training: (api) => [
    api.el('h2', { textContent: 'Training' }),
    api.optionRow({ type: 'choice', key: 'trainDummy', label: 'Dummy', values: [['stand', 'Stand'], ['crouch', 'Crouch'], ['jump', 'Jump'], ['block', 'Block'], ['crouchBlock', 'Crouch block'], ['cpu', 'CPU']] }),
    api.optionRow({ type: 'toggle', key: 'trainInfHp', label: 'Infinite health' }),
    api.optionRow({ type: 'toggle', key: 'trainInfMeter', label: 'Infinite meter' }),
    api.optionRow({ type: 'toggle', key: 'trainInputs', label: 'Input display' }),
    api.btn('Apply & reset positions', () => { menu.close(false); restartMatch(); }, 'primary'),
    api.back(),
  ],
  remap: (api) => {
    const pm = input.keymap[remapPlayer];
    const rows = ACTIONS.map((a) => {
      const wait = capturing && capturing.player === remapPlayer && capturing.action === a;
      const b = api.el('button', { class: 'mbtn small key', type: 'button', textContent: wait ? 'press a key...' : pm[a].map(keyLabel).join(' / '), 'aria-label': `Rebind ${ACTION_LABELS[a]}` });
      b.addEventListener('click', () => beginCapture({ player: remapPlayer, action: a }));
      return api.el('div', { class: 'krow' }, api.el('span', { textContent: ACTION_LABELS[a] }), b);
    });
    const padRows = BUTTONS.map((a) => {
      const wait = capturing && capturing.pad === a;
      const b = api.el('button', { class: 'mbtn small key', type: 'button', textContent: wait ? 'press a pad button...' : PAD_BUTTON_NAMES[input.padmap[a]] ?? '?', 'aria-label': `Rebind pad ${ACTION_LABELS[a]}` });
      b.addEventListener('click', () => beginCapture({ pad: a }));
      return api.el('div', { class: 'krow' }, api.el('span', { textContent: 'Pad ' + ACTION_LABELS[a] }), b);
    });
    return [
      api.el('h2', { textContent: 'Remap controls' }),
      api.el('div', { class: 'tabs' },
        api.btn('Player 1', () => { remapPlayer = 'p1'; api.render(); }, remapPlayer === 'p1' ? 'primary small' : 'small'),
        api.btn('Player 2', () => { remapPlayer = 'p2'; api.render(); }, remapPlayer === 'p2' ? 'primary small' : 'small')),
      api.el('div', { class: 'kgrid' }, ...rows),
      api.el('h3', { textContent: 'Gamepad (both pads)' }),
      api.el('div', { class: 'kgrid' }, ...padRows),
      api.btn('Reset to defaults', () => { input.resetKeymap(); input.setPadmap(DEFAULT_PADMAP); api.render(); }, 'sub'),
      api.btn('« Back', () => api.go('options'), 'sub'),
    ];
  },
};
function beginCapture(target) {
  capturing = target;
  menu.render();
  input.capture((res) => {
    if (res?.kind === 'key' && target.action) { try { input.setKeymap(rebind(input.keymap, target.player, target.action, res.code)); } catch { /* reserved */ } }
    if (res?.kind === 'pad' && target.pad) input.setPadmap(rebindPad(input.padmap, target.pad, res.button));
    capturing = null;
    menu.render();
  }, { pads: !!target.pad });
}

const inGame = () => !!match && match.mode !== 'attract' && !screens.active;
const menu = createStartMenu({
  title: 'Super Mams Club Fighter',
  tagline: 'The Members\' Tournament',
  labels: { play: 'Play Quick Match', quit: 'Exit to Main Menu' },
  playPrimary: false,
  items: [
    'resume',
    { label: 'Arcade', when: 'title', primary: true, onClick: () => startArcade() },
    { label: 'Versus', when: 'title', onClick: (api) => api.go('versus') },
    { label: 'Training', when: 'title', onClick: () => startTraining() },
    'play',
    { label: 'Training Settings', when: 'game', onClick: (api) => (match?.mode === 'training' ? api.go('training') : null), cls: 'train-only' },
    'controls', 'options',
    { label: 'Credits', when: 'title', onClick: () => { menu.close(false); screens.credits({ onDone: () => { screens.close(); menu.open('main'); } }); } },
    'quit',
  ],
  options: [
    { type: 'choice', key: 'difficulty', label: 'CPU difficulty', values: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, `${n} / 8`]) },
    { type: 'choice', key: 'rounds', label: 'Rounds to win', values: [[1, '1 (single)'], [2, '2 (best of 3)'], [3, '3 (best of 5)']] },
    { type: 'choice', key: 'roundTime', label: 'Round time', values: [[30, '30 s'], [60, '60 s'], [99, '99 s']] },
    { type: 'choice', key: 'quality', label: 'Graphics quality', values: [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']] },
    ...DEFAULT_OPTIONS,
    { type: 'button', label: 'Remap controls', onClick: (api) => api.go('remap') },
  ],
  views,
  controls: controlsRows,
  getSettings: () => settings,
  onSettings: setSettings,
  onPlay: () => { if (inGame()) { menu.close(false); restartMatch(); } else quickMatch(); },
  onResume: () => audio.duck(false),
  canResume: inGame,
  onQuit: () => toTitle(),
});
// Hide "Training Settings" outside training (the startmenu item list is static).
new MutationObserver(() => {
  for (const b of document.querySelectorAll('#startmenu .train-only')) b.hidden = match?.mode !== 'training';
}).observe(document.getElementById('startmenu'), { childList: true, subtree: true });

// ---- menu events (keyboard / gamepad) -------------------------------------------------------------------------------
const NATIVE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'NumpadEnter', 'Space', 'Escape', 'Backspace', 'Tab']);
input.onMenu((ev) => {
  audio.unlock();
  if (capturing || input.capturing) return;
  if (ev.source === 'key' && (ev.code === 'Enter' || ev.code === 'Space' || ev.code === 'NumpadEnter') && document.activeElement?.tagName === 'BUTTON') return; // native click
  if (menu.isOpen) {
    const root = document.getElementById('startmenu');
    if (ev.source === 'key' && NATIVE_KEYS.has(ev.code)) return; // startmenu.handleKey / native focus handle these
    if (ev.action === 'back') { if (menu.view !== 'main') menu.go(menu.view === 'remap' ? 'options' : 'main'); else if (inGame()) menu.close(true); return; }
    if (ev.action === 'start') { if (inGame()) menu.close(true); return; }
    if (ev.action === 'alt') return;
    navigateFocus(root, ev.action);
    if (ev.action !== 'confirm') audio.play('uiMove');
    return;
  }
  if (screens.active) { screens.menu(ev); return; }
  if (inGame() && ev.action === 'start' && ev.source === 'pad') { openPause(); return; }
  if (!match || match.mode === 'attract') { if (ev.action === 'confirm' || ev.action === 'start') menu.open('main'); }
});
function openPause() { audio.duck(true); audio.play('uiSelect'); menu.open('main'); }

addEventListener('keydown', (e) => {
  audio.unlock();
  if (capturing) return;
  if (e.key === 'Escape') {
    if (menu.isOpen || inGame()) { if (!menu.isOpen) audio.duck(true); if (menu.handleKey(e)) e.preventDefault(); }
  } else if ((e.key === 'p' || e.key === 'P') && inGame()) { menu.isOpen ? menu.close(true) : openPause(); }
  else if (menu.isOpen && menu.handleKey(e)) e.preventDefault();
});
addEventListener('pointerdown', () => audio.unlock(), { passive: true });

// ---- dev hooks (?dev=1): jump straight to a screen for QA screenshots ------------------------------------------------
if (P('dev') === '1') {
  window.__shell = {
    ending: (id = 'ned') => { menu.close(false); arcade = { player: id, ladder: ladderFor(id), index: 9, continues: 0 }; arcadeCleared(); },
    continue: (id = 'ned') => { menu.close(false); arcade = { player: id, ladder: ladderFor(id), index: 3, continues: 0 }; screens.continueScreen({ fighter: fighterOf(id), getPortrait, onYes: arcadeNext, onNo: gameOver }); },
    credits: () => { menu.close(false); screens.credits({ onDone: toTitle }); },
    arcade: (id = 'ned', index = 0) => { menu.close(false); arcade = { player: id, ladder: ladderFor(id), index, continues: 0 }; arcadeNext(); },
  };
}

// ---- start ----------------------------------------------------------------------------------------------------------
function pickParam(k, list, fallback) { const v = P(k); return v && list.includes(v) ? v : fallback; }
if (autostart) {
  const seed = Number(P('seed')) > 0 ? Number(P('seed')) : 1;
  const bot = P('bot') === '1';
  const p1 = pickParam('p1', rosterIds, rosterIds[0]), p2 = pickParam('p2', rosterIds, rosterIds.find((x) => x !== p1) ?? p1);
  const stage = pickParam('stage', stageIds, fighterOf(p2)?.home ?? stageIds[0]);
  const lvl = P('diff') ? clampLvl(P('diff')) : cpuLevel();
  const { m } = buildMatch({ p1, p2, stage, mode: 'smoke', human: [!bot, false], cpu: [bot ? 8 : null, lvl], seed });
  lastFight = { p1, p2, stage, mode: 'smoke', human: [!bot, false], cpu: [bot ? 8 : null, lvl] };
  activate(m); // the sim ticks at once (intro phase covers model loading); smoke asserts window.__game.t > 0
} else if (attractOnly) {
  startAttract();
} else {
  audio.music('title');
  startAttract();
  menu.open('main');
}
requestAnimationFrame((t) => { last = t; frame(t); });
