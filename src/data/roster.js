// The Mams Club Members' Tournament roster (ARCHITECTURE.md §2, §4.7). Fighter defs for src/lib/fighter2d.js plus presentation
// data { name, title, bio, home, color, model, height, unlock? }. Every move name is original (warehouse-store / pharmacy parody).
// Units: cm and frames. Normals are built from one template per fighter (speed / reach / power knobs); specials are hand-tuned.

const round = Math.round;
// Gameplay hurtbox height (cm): real heights span 1.1 m .. 2.6 m, so the play height compresses them to keep every matchup sane.
export const playHeight = (m) => round(110 + (m * 100 - 110) * 0.45);

const STR = {
  light: { hitstun: 14, blockstun: 10, pushback: 18 },
  medium: { hitstun: 18, blockstun: 14, pushback: 26 },
  heavy: { hitstun: 22, blockstun: 17, pushback: 36 },
};
function mv(id, name, pose, startup, active, recovery, damage, o = {}) {
  const strength = o.strength ?? (damage >= 85 ? 'heavy' : damage >= 50 ? 'medium' : 'light');
  const base = STR[strength === 'super' ? 'heavy' : strength];
  return {
    id, name, pose, startup, active, recovery, damage,
    chip: o.chip ?? 0, hitstun: o.hitstun ?? base.hitstun, blockstun: o.blockstun ?? base.blockstun, level: o.level ?? 'mid',
    pushback: o.pushback ?? base.pushback, cancel: o.cancel === undefined ? null : o.cancel, meterGain: o.meterGain ?? round(damage * 0.8) + 10,
    ...(o.hitbox ? { hitbox: o.hitbox } : {}),
    ...Object.fromEntries(Object.entries(o).filter(([k]) => ['knockdown', 'launch', 'motion', 'invuln', 'projectile', 'hits', 'grab', 'air', 'variance', 'stun', 'strength'].includes(k))),
  };
}
const box = (x, y, w, h) => ({ x: round(x), y: round(y), w: round(w), h: round(h) });

// Normals template. k: { speed (frames added to startup, may be negative), reach (hitbox width mult), power (damage mult), names }
function normals(id, H, k = {}) {
  const sp = k.speed ?? 0, R = k.reach ?? 1, P = k.power ?? 1, N = k.names ?? {};
  const s = (n) => Math.max(2, n + sp), d = (n) => round(n * P);
  const nm = (key, dflt) => N[key] ?? dflt;
  return {
    stand: {
      lp: mv(`${id}.5lp`, nm('5lp', 'Standing Light Punch'), 'jab', s(4), 2, 7, d(30), { level: 'high', cancel: 'special', hitbox: box(15, 0.58 * H, 55 * R, 0.26 * H) }),
      mp: mv(`${id}.5mp`, nm('5mp', 'Standing Medium Punch'), 'straight', s(6), 3, 12, d(55), { cancel: 'special', hitbox: box(15, 0.48 * H, 70 * R, 0.3 * H) }),
      hp: mv(`${id}.5hp`, nm('5hp', 'Standing Heavy Punch'), 'hook', s(9), 4, 19, d(90), { cancel: 'special', hitbox: box(15, 0.45 * H, 80 * R, 0.38 * H) }),
      lk: mv(`${id}.5lk`, nm('5lk', 'Standing Light Kick'), 'midKick', s(5), 3, 9, d(35), { cancel: 'special', hitbox: box(10, 0.25 * H, 65 * R, 0.3 * H) }),
      mk: mv(`${id}.5mk`, nm('5mk', 'Standing Medium Kick'), 'highKick', s(8), 3, 15, d(60), { level: 'high', hitbox: box(10, 0.52 * H, 88 * R, 0.32 * H) }),
      hk: mv(`${id}.5hk`, nm('5hk', 'Standing Heavy Kick'), 'roundhouse', s(11), 4, 22, d(100), { hitbox: box(10, 0.38 * H, 98 * R, 0.36 * H) }),
    },
    crouch: {
      lp: mv(`${id}.2lp`, nm('2lp', 'Crouching Light Punch'), 'crouchJab', s(4), 2, 7, d(25), { cancel: 'special', hitbox: box(15, 0.28 * H, 55 * R, 0.22 * H) }),
      mp: mv(`${id}.2mp`, nm('2mp', 'Crouching Medium Punch'), 'crouchPunch', s(6), 3, 12, d(50), { cancel: 'special', hitbox: box(15, 0.28 * H, 66 * R, 0.26 * H) }),
      hp: mv(`${id}.2hp`, nm('2hp', 'Crouching Heavy Punch'), 'uppercut', s(7), 5, 22, d(85), { launch: { vx: 2, vy: 9 }, hitbox: box(0, 0.4 * H, 58 * R, 0.85 * H) }),
      lk: mv(`${id}.2lk`, nm('2lk', 'Crouching Light Kick'), 'crouchKick', s(5), 2, 9, d(25), { level: 'low', cancel: 'special', hitbox: box(10, 0, 70 * R, 0.2 * H) }),
      mk: mv(`${id}.2mk`, nm('2mk', 'Crouching Medium Kick'), 'lowKick', s(7), 3, 14, d(50), { level: 'low', cancel: 'special', hitbox: box(10, 0, 86 * R, 0.2 * H) }),
      hk: mv(`${id}.2hk`, nm('2hk', 'Crouching Heavy Kick'), 'sweep', s(10), 4, 24, d(80), { level: 'low', knockdown: true, launch: { vx: 1, vy: 4 }, hitbox: box(10, 0, 102 * R, 0.18 * H) }),
    },
    air: {
      lp: mv(`${id}.jlp`, nm('jlp', 'Jumping Light Punch'), 'airPunch', s(4), 6, 4, d(30), { level: 'overhead', hitbox: box(5, 0.1 * H, 55 * R, 0.4 * H) }),
      mp: mv(`${id}.jmp`, nm('jmp', 'Jumping Medium Punch'), 'airPunch', s(6), 5, 6, d(55), { level: 'overhead', hitbox: box(5, 0, 65 * R, 0.42 * H) }),
      hp: mv(`${id}.jhp`, nm('jhp', 'Jumping Heavy Punch'), 'airPunch', s(8), 5, 8, d(80), { level: 'overhead', strength: 'heavy', hitbox: box(5, -0.1 * H, 70 * R, 0.45 * H) }),
      lk: mv(`${id}.jlk`, nm('jlk', 'Jumping Light Kick'), 'airKick', s(4), 7, 4, d(32), { level: 'overhead', hitbox: box(5, -0.05 * H, 60 * R, 0.36 * H) }),
      mk: mv(`${id}.jmk`, nm('jmk', 'Jumping Medium Kick'), 'airKick', s(6), 6, 6, d(55), { level: 'overhead', hitbox: box(5, -0.15 * H, 70 * R, 0.4 * H) }),
      hk: mv(`${id}.jhk`, nm('jhk', 'Jumping Heavy Kick'), 'divekick', s(9), 5, 8, d(85), { level: 'overhead', hitbox: box(5, -0.2 * H, 76 * R, 0.45 * H) }),
    },
  };
}

function fighter(p) {
  const H = playHeight(p.height), w = p.width;
  const def = {
    id: p.id, name: p.name, title: p.title, bio: p.bio, home: p.home, color: p.color, model: p.id, height: p.height,
    ...(p.unlock ? { unlock: p.unlock } : {}),
    style: p.style,
    health: p.health ?? 1000, walkF: p.walkF ?? 3.2, walkB: p.walkB ?? 2.6, jumpV: p.jumpV ?? 13.5, jumpH: p.jumpH ?? 3.6,
    gravity: p.gravity ?? 0.72, weight: p.weight ?? 1, stunMax: p.stunMax ?? 500,
    pushbox: { w, h: H, crouchH: round(H * 0.62) },
    hurtbox: {
      stand: [box(-w / 2, 0, w, H)],
      crouch: [box(-w / 2, 0, w, H * 0.62)],
      air: [box(-w / 2, H * 0.15, w, H * 0.75)],
    },
    normals: normals(p.id, H, p.normals),
    specials: p.specials(H),
    super: p.super(H),
    throw: { range: p.throwRange ?? 35, damage: p.throwDamage ?? 120, pose: 'grab' },
  };
  if (p.tweak) p.tweak(def, H); // per-fighter matchup tuning on top of the template
  return def;
}
const proj = (speed, kind, H, o = {}) => ({ speed, life: o.life ?? 110, w: o.w ?? 36, h: o.h ?? 30, y: o.y ?? round(H * 0.6), kind, x: o.x ?? 50, ...(o.vy ? { vy: o.vy } : {}), ...(o.gravity ? { gravity: o.gravity } : {}), ...(o.hits ? { hits: o.hits } : {}) });
const rise = (from, to, vy, vx = 1.5) => [{ from, to, vx, vy }];
const dash = (from, to, vx) => [{ from, to, vx }];

const DEFS = [
  fighter({
    id: 'ned', name: 'Ned the Pharmacist', title: 'Keeper of the Counter', color: '#2f6fd6', height: 1.78, width: 70, home: 'pharmacy-counter',
    style: 'all-rounder',
    bio: 'Has counted pills since the pills were the size of grapes. Fights to keep the pharmacy\'s honour and the line moving.',
    normals: { power: 1.06, names: { '5hp': 'Childproof Cap Twist', '2hp': 'Prescription Pop-Up', '2hk': 'Wet Floor Sign' } },
    specials: (H) => [
      { command: '236P', move: mv('ned.pilltoss', 'Pill Toss', 'projectile', 12, 2, 26, 60, { chip: 12, projectile: proj(7, 'pill', H) }) },
      { command: '623P', move: mv('ned.refill', 'Refill Rising', 'risingAttack', 3, 10, 24, 110, { chip: 18, invuln: [1, 6], motion: rise(3, 6, 11), launch: { vx: 2, vy: 9 }, cancel: 'super', hitbox: box(0, 0.3 * H, 62, H) }) },
      { command: '214K', move: mv('ned.mortar', 'Mortar and Pestle Mixer', 'spinAttack', 10, 12, 14, 40, { chip: 8, hits: 3, motion: dash(8, 22, 5), strength: 'medium', hitbox: box(-10, 0.3 * H, 85, 0.42 * H) }) },
    ],
    super: (H) => ({ command: '236236P', move: mv('ned.closingtime', 'Pharmacy Closing Time', 'super', 5, 20, 30, 64, { chip: 12, hits: 5, invuln: [1, 8], motion: dash(5, 25, 9), strength: 'super', hitbox: box(0, 0.2 * H, 90, 0.7 * H) }) }),
  }),
  fighter({
    id: 'pete', name: 'Perring Parkway Pete', title: 'The Toll Road Rat', color: '#8a7f73', height: 1.6, width: 62, home: 'loading-docks',
    style: 'rushdown', health: 1040, walkF: 4.3, walkB: 3.0, jumpV: 13, jumpH: 4.0,
    bio: 'Lives behind the loading docks and knows every shortcut, including several through the walls. Never pays tolls.',
    normals: { speed: -1, reach: 0.92, power: 1.02, names: { '5hp': 'Cheese Rind Haymaker', '2mk': 'Tail Trip' } },
    specials: (H) => [
      { command: '236K', move: mv('pete.pounce', 'Parkway Pounce', 'dashAttack', 8, 6, 18, 80, { chip: 14, motion: dash(3, 14, 9), cancel: 'super', hitbox: box(5, 0.3 * H, 70, 0.4 * H) }) },
      { command: '214P', move: mv('pete.gnaw', 'Gutter Gnaw', 'headbutt', 16, 4, 14, 70, { level: 'overhead', chip: 10, motion: [{ from: 3, to: 16, vx: 3, vy: 7 }], hitbox: box(5, 0.2 * H, 60, 0.6 * H) }) },
      { command: '623K', move: mv('pete.twister', 'Toll Booth Twister', 'risingAttack', 4, 9, 22, 100, { chip: 16, invuln: [1, 5], motion: rise(3, 6, 12), launch: { vx: 2, vy: 9 }, hitbox: box(0, 0.3 * H, 60, H) }) },
    ],
    super: (H) => ({ command: '236236K', move: mv('pete.gridlock', 'Rush Hour Gridlock', 'super', 4, 24, 28, 52, { chip: 10, hits: 6, invuln: [1, 6], motion: dash(4, 26, 10), strength: 'super', hitbox: box(0, 0.15 * H, 85, 0.7 * H) }) }),
  }),
  fighter({
    id: 'super-colby', name: 'Super Colby', title: 'The Top-Shelf Tabby', color: '#e8a23a', height: 1.25, width: 58, home: 'rafters-rooftop',
    style: 'aerial', health: 1000,
    tweak: (d, H) => { d.hurtbox.air = [box(-d.pushbox.w / 2, H * 0.2, d.pushbox.w, H * 0.6)]; }, walkF: 3.4, jumpV: 15.5, gravity: 0.78, jumpH: 4.2,
    bio: 'Insists he can fly. Technically he falls with great confidence. Sleeps on the highest pallet in the store.',
    normals: { speed: -1, reach: 1.0, names: { 'jhk': 'Pallet Pounce', '2hp': 'Scratching Post' } },
    specials: (H) => [
      { command: '236P', move: mv('colby.hairball', 'Hairball Hover', 'projectile', 14, 2, 24, 55, { chip: 11, projectile: proj(5, 'hairball', H, { life: 140 }) }) },
      { command: '214K', move: mv('colby.ceiling', 'Ceiling Cat Drop', 'divekick', 5, 24, 6, 75, { air: true, level: 'overhead', chip: 10, motion: [{ from: 5, to: 5, vx: 7, vy: -8 }, { from: 6, to: 30, vx: 7 }], hitbox: box(0, -0.25 * H, 60, 0.5 * H) }) },
      { command: '623P', move: mv('colby.ninelives', 'Nine Lives Spiral', 'risingAttack', 4, 12, 24, 45, { chip: 9, hits: 2, invuln: [1, 5], motion: rise(3, 6, 13), launch: { vx: 2, vy: 9 }, hitbox: box(-5, 0.3 * H, 62, H) }) },
    ],
    super: (H) => ({ command: '236236K', move: mv('colby.cyclone', 'Catnip Cyclone', 'super', 6, 24, 26, 54, { chip: 10, hits: 6, invuln: [1, 12], motion: [{ from: 6, to: 10, vx: 4, vy: 10 }], strength: 'super', hitbox: box(-20, 0, 100, 1.2 * H) }) }),
  }),
  fighter({
    id: 'lady-melanie', name: 'Lady Melanie', title: 'Queen of the Coupon Book', color: '#c2417a', height: 1.6, width: 64, home: 'food-court',
    style: 'zoner', health: 880, walkF: 2.8, walkB: 2.8,
    bio: 'Has never paid full price for anything, including this fight. Her purse holds forty pill bottles and a grudge.',
    normals: { reach: 1.05, names: { '5hp': 'Purse Swing', '5hk': 'Sensible Shoe', '2mk': 'Shopping Cart Nudge' } },
    specials: (H) => [
      { command: '236P', move: mv('melanie.lob', 'Pill Bottle Lob', 'projectile', 13, 2, 24, 50, { chip: 12, projectile: proj(6.5, 'pillBottle', H) }) },
      { command: '214P', move: mv('melanie.coupon', 'Coupon Cutter', 'projectile', 15, 2, 26, 35, { level: 'low', chip: 7, projectile: proj(8, 'coupon', H, { y: 15, h: 22, w: 44 }) }) },
      { command: '623K', move: mv('melanie.pivot', 'Purse Pivot', 'risingAttack', 5, 8, 24, 95, { chip: 14, invuln: [1, 5], motion: rise(3, 6, 10), launch: { vx: 2, vy: 9 }, hitbox: box(-5, 0.3 * H, 70, H) }) },
    ],
    super: (H) => ({ command: '236236P', move: mv('melanie.barrage', 'Clearance Rack Barrage', 'super', 8, 3, 30, 60, { chip: 10, strength: 'super', invuln: [1, 8], projectile: proj(8, 'purse', H, { hits: 5, w: 80, h: 80, y: round(H * 0.5) }) }) }),
  }),
  fighter({
    id: 'dumb-bunny', name: 'Dumb Bunny', title: 'Lost in Aisle Twelve', color: '#f2f2f2', height: 1.1, width: 55, home: 'christmas-trees',
    style: 'unpredictable', health: 1000, walkF: 3.6, walkB: 3.0, jumpV: 14.5, jumpH: 4.0,
    bio: 'Came in for carrots in 2019 and never found the exit. Every punch is a surprise, mostly to the bunny.',
    normals: { speed: -1, reach: 0.9, power: 1.0, names: { '2hk': 'Floppy Ear Sweep', '5hk': 'Thumper' } },
    specials: (H) => [
      { command: '236P', move: mv('bunny.carrot', 'Carrot Catapult', 'projectile', 12, 2, 24, 60, { chip: 12, variance: 0.5, projectile: proj(6, 'carrot', H, { vy: 6, gravity: 0.14, life: 120 }) }) },
      { command: '22K', move: mv('bunny.hop', 'Hop To It', 'headbutt', 14, 6, 12, 70, { level: 'overhead', chip: 10, variance: 0.4, motion: [{ from: 3, to: 18, vx: 4, vy: 8 }], hitbox: box(0, 0, 55, 0.7 * H) }) },
      { command: '623P', move: mv('bunny.helicopter', 'Ear Helicopter', 'spinAttack', 4, 12, 20, 40, { chip: 8, hits: 3, invuln: [1, 5], motion: rise(3, 6, 12, 2), launch: { vx: 2, vy: 9 }, hitbox: box(-15, 0.2 * H, 80, H) }) },
      { command: '214K', move: mv('bunny.lottery', 'Bunny Lottery', 'dashAttack', 9, 6, 18, 75, { chip: 12, variance: 0.6, motion: dash(3, 14, 8), hitbox: box(5, 0.1 * H, 65, 0.5 * H) }) },
    ],
    super: (H) => ({ command: '236236K', move: mv('bunny.scheme', 'Hare-Brained Scheme', 'super', 5, 22, 28, 60, { chip: 10, hits: 5, variance: 0.3, invuln: [1, 8], motion: dash(5, 24, 9), strength: 'super', hitbox: box(0, 0, 85, 0.9 * H) }) }),
  }),
  fighter({
    id: 'fatniss', name: 'Fatniss Colberdeen', title: 'The Cheese-Aisle Archer', color: '#d6a84a', height: 1.15, width: 60, home: 'food-court',
    style: 'archer', health: 990, walkF: 2.9, walkB: 2.8,
    bio: 'Volunteered as tribute for the free-sample line. Never misses a target or a snack, in that order.',
    normals: { reach: 1.05, power: 1.08, names: { '5mp': 'Bowstring Snap', '2hp': 'Quiver Upper' } },
    specials: (H) => [
      { command: '236P', move: mv('fatniss.arrow', 'Bulk-Aisle Arrow', 'projectile', 11, 2, 24, 55, { chip: 11, projectile: proj(11, 'arrow', H, { w: 50, h: 24 }) }) },
      { command: '623P', move: mv('fatniss.skyarrow', 'Skylight Arrow', 'projectile', 6, 2, 24, 70, { chip: 12, invuln: [1, 4], projectile: proj(6, 'arrow', H, { vy: 7, w: 30, h: 30, y: round(H * 0.8), x: 30, life: 50 }) }) },
      { command: '214K', move: mv('fatniss.cheese', 'Cheese Wheel Trap', 'projectile', 14, 2, 22, 50, { level: 'low', chip: 10, projectile: proj(5, 'cheese', H, { y: 14, h: 28, w: 40, life: 100 }) }) },
    ],
    super: (H) => ({ command: '236236P', move: mv('fatniss.volley', 'Volley of the Bulk Aisle', 'super', 7, 3, 30, 60, { chip: 10, strength: 'super', invuln: [1, 8], projectile: proj(12, 'arrowVolley', H, { hits: 5, w: 90, h: 70, y: round(H * 0.5) }) }) }),
  }),
  fighter({
    id: 'toilet-hat', name: 'Toilet Hat', title: 'Sovereign of Aisle Two-Ply', color: '#e9eef2', height: 1.8, width: 84, home: 'tire-shop',
    style: 'grappler', health: 1190, walkF: 2.6, walkB: 2.2, jumpV: 12.5, jumpH: 3.3, gravity: 0.74, weight: 1.3, throwRange: 45, throwDamage: 110, stunMax: 600,
    bio: 'Wears the bulk 48-pack as a crown and the plunger as a sceptre. Will not be flushed. Will flush you.',
    normals: { speed: 1, power: 1.08, names: { '5hp': 'Porcelain Palm', '2hk': 'Bath Mat Slide', '5hk': 'Bowl Brush Boot' } },
    specials: (H) => [
      { command: '63214P', move: mv('toilet.plunger', 'Plunger Pull', 'grab', 4, 2, 34, 0, { grab: { range: 35, damage: 155, hold: 20 }, meterGain: 60 }) },
      { command: '41236K', move: mv('toilet.flush', 'Flush Rush', 'dashAttack', 10, 8, 22, 110, { chip: 18, knockdown: true, motion: dash(4, 18, 7.5), hitbox: box(5, 0.2 * H, 75, 0.6 * H) }) },
      { command: '22P', move: mv('toilet.press', 'Porcelain Press', 'slam', 20, 4, 22, 100, { level: 'overhead', chip: 16, knockdown: true, motion: [{ from: 3, to: 18, vx: 3, vy: 8 }], hitbox: box(0, -10, 80, 0.6 * H) }) },
      { command: '623P', move: mv('toilet.lid', 'Lid Flip', 'risingAttack', 5, 8, 26, 105, { chip: 16, invuln: [1, 6], motion: rise(3, 6, 10), launch: { vx: 2, vy: 9 }, hitbox: box(0, 0.3 * H, 70, H) }) },
    ],
    super: () => ({ command: '236236P', move: mv('toilet.royalflush', 'Royal Flush', 'super', 5, 3, 40, 0, { strength: 'super', invuln: [1, 6], grab: { range: 70, damage: 320, hold: 40 }, meterGain: 0 }) }),
  }),
  fighter({
    id: 'fencing-ferret', name: 'Fencing Ferret', title: 'The Price-Tag Duelist', color: '#9b6b43', height: 1.2, width: 54, home: 'christmas-trees',
    style: 'poker', health: 950, walkF: 3.8, walkB: 3.2, jumpV: 13.5, jumpH: 3.9,
    bio: 'Trained in the noble art of the price-gun duel. Every jab comes with a sticker you cannot peel off.',
    normals: { speed: -1, reach: 1.3, power: 0.9, names: { '5mp': 'Price-Gun Poke', '5hp': 'Markdown Thrust', '2mk': 'Low Price Lunge' } },
    specials: (H) => [
      { command: '236P', move: mv('ferret.lunge', 'Aisle Nine Lunge', 'dashAttack', 9, 5, 18, 75, { chip: 13, motion: dash(2, 13, 11), cancel: 'super', hitbox: box(5, 0.35 * H, 95, 0.3 * H) }) },
      { command: '214P', move: mv('ferret.flurry', 'Sticker Flurry', 'jab', 7, 12, 16, 28, { chip: 6, hits: 4, strength: 'light', hitbox: box(10, 0.35 * H, 100, 0.35 * H) }) },
      { command: '623K', move: mv('ferret.riposte', 'Riposte Rise', 'risingAttack', 4, 8, 22, 95, { chip: 14, invuln: [1, 5], motion: rise(3, 6, 11), launch: { vx: 2, vy: 9 }, hitbox: box(0, 0.3 * H, 65, H) }) },
    ],
    super: (H) => ({ command: '236236P', move: mv('ferret.touche', 'Touche Clearance', 'super', 4, 20, 26, 54, { chip: 10, hits: 6, invuln: [1, 6], motion: dash(4, 22, 12), strength: 'super', hitbox: box(0, 0.2 * H, 100, 0.6 * H) }) }),
  }),
  fighter({
    id: 'cujo', name: 'Cujo', title: 'The Caped Bulk Buyer', color: '#c23b2b', height: 1.9, width: 82, home: 'loading-docks',
    style: 'power', health: 1050, walkF: 2.8, walkB: 2.4, jumpV: 13, jumpH: 3.4, weight: 1.3, stunMax: 600,
    bio: 'A good boy in a red cape who buys dog biscuits by the pallet. Hits like a forklift, apologises like a puppy.',
    normals: { speed: 1, reach: 1.05, power: 1.05, names: { '5hp': 'Paw of Justice', '5hk': 'Tail Wag Whack', '2hp': 'Fetch Uppercut' } },
    specials: (H) => [
      { command: '41236P', move: mv('cujo.maul', 'Mastiff Maul', 'dashAttack', 14, 6, 22, 140, { chip: 22, knockdown: true, motion: dash(4, 19, 8), hitbox: box(5, 0.25 * H, 80, 0.5 * H) }) },
      { command: '236P', move: mv('cujo.bark', 'Bark Blast', 'projectile', 14, 2, 26, 70, { chip: 14, projectile: proj(5.5, 'bark', H, { w: 50, h: 50 }) }) },
      { command: '623P', move: mv('cujo.swoop', 'Cape Swoop', 'risingAttack', 5, 10, 26, 130, { chip: 20, invuln: [1, 6], motion: rise(3, 6, 11), launch: { vx: 2, vy: 9 }, hitbox: box(0, 0.3 * H, 72, H) }) },
    ],
    super: (H) => ({ command: '236236P', move: mv('cujo.avalanche', 'Good Boy Avalanche', 'super', 6, 18, 30, 90, { chip: 14, hits: 4, invuln: [1, 8], motion: dash(6, 22, 8), strength: 'super', hitbox: box(0, 0.15 * H, 95, 0.75 * H) }) }),
  }),
  fighter({
    id: 'tripper-dipper', name: 'Tripper Dipper', title: 'The Glow-Ring Avenger', color: '#2fa84f', height: 1.3, width: 58, home: 'rafters-rooftop',
    style: 'charge', health: 1000, walkF: 3.3, walkB: 3.0,
    tweak: (d) => { const k = d.normals.stand.hk; k.damage = 90; k.recovery += 4; k.meterGain = 80; }, // the spin kick carried too many matchups
    bio: 'A masked tabby who patrols the rafters with a glowing ring he swears he did not buy in the toy aisle.',
    normals: { reach: 1.05, power: 1.02, names: { '5hk': 'Mask Spin Kick', '2hk': 'Domino Drop' } },
    specials: (H) => [
      { command: '[4]6P', move: mv('tripper.ring', 'Ring Toss', 'projectile', 10, 2, 20, 65, { chip: 13, projectile: proj(9, 'ring', H) }) },
      { command: '[2]8K', move: mv('tripper.flip', 'Dipper Flip', 'risingAttack', 5, 10, 26, 90, { chip: 14, invuln: [1, 5], motion: rise(3, 6, 12, 2), launch: { vx: 2, vy: 9 }, hitbox: box(-5, 0.3 * H, 70, H) }) },
      { command: '[4]6K', move: mv('tripper.tumble', 'Tabby Tumble', 'dashAttack', 8, 10, 18, 80, { level: 'low', chip: 12, motion: dash(3, 18, 8), hitbox: box(5, 0, 70, 0.4 * H) }) },
    ],
    super: (H) => ({ command: '236236K', move: mv('tripper.overload', 'Glow Ring Overload', 'super', 5, 22, 28, 60, { chip: 10, hits: 5, invuln: [1, 8], motion: dash(5, 24, 9), strength: 'super', hitbox: box(0, 0.1 * H, 90, 0.8 * H) }) }),
  }),
  fighter({
    id: 'jesse', name: 'Jesse', title: 'The Ghost of Aisle Thirteen', color: '#8fd3c8', height: 2.6, width: 92, home: 'christmas-trees', unlock: 'boss',
    style: 'boss', health: 1050, walkF: 2.8,
    tweak: (d) => { for (const m of Object.values(d.normals.stand)) m.hitbox.y = Math.min(m.hitbox.y, 55); }, walkB: 2.4, jumpV: 13, jumpH: 3.4, gravity: 0.66, weight: 1.5, stunMax: 650,
    bio: 'A giant spectral cat who haunts the seasonal aisle. Knocks things off shelves from the other side.',
    normals: { reach: 1.1, power: 0.92, names: { '5hp': 'Shelf Swipe', '5hk': 'Ectoplasm Stomp', '2hk': 'Phantom Tail' } },
    specials: (H) => [
      { command: '236P', move: mv('jesse.hairball', 'Spectral Hairball', 'projectile', 13, 2, 24, 75, { chip: 15, projectile: proj(6, 'ghostball', H, { w: 60, h: 60, y: round(H * 0.45) }) }) },
      { command: '214K', move: mv('jesse.pounce', 'Phantom Pounce', 'dashAttack', 12, 6, 24, 90, { chip: 14, invuln: [1, 4], motion: dash(3, 17, 10), hitbox: box(5, 0.2 * H, 80, 0.5 * H) }) },
      { command: '623P', move: mv('jesse.swipe', 'Nine-Story Swipe', 'risingAttack', 5, 10, 30, 100, { chip: 15, invuln: [1, 5], motion: rise(3, 6, 10), launch: { vx: 2, vy: 9 }, hitbox: box(0, 0.25 * H, 80, H) }) },
      { command: '22P', move: mv('jesse.purr', 'Poltergeist Purr', 'slam', 18, 4, 22, 115, { level: 'overhead', chip: 18, knockdown: true, hitbox: box(0, 0, 95, 0.9 * H) }) },
    ],
    super: (H) => ({ command: '236236P', move: mv('jesse.haunted', 'Haunted Clearance', 'super', 6, 24, 30, 62, { chip: 10, hits: 6, invuln: [1, 10], motion: dash(6, 28, 8), strength: 'super', hitbox: box(0, 0, 110, 0.9 * H) }) }),
  }),
  fighter({
    id: 'kujo', name: 'Kujo', title: 'The Bracket Rigger', color: '#5a1414', height: 1.95, width: 84, home: 'rafters-rooftop', unlock: 'boss',
    style: 'boss', health: 1000, walkF: 3.0, walkB: 2.6, jumpV: 13.2, jumpH: 3.6, weight: 1.4, throwRange: 40, throwDamage: 140, stunMax: 650,
    bio: 'Cujo\'s evil twin. Rigged the tournament bracket, the raffle and the free-sample rotation. Spiked collar, zero refunds.',
    normals: { reach: 1.05, power: 0.95, names: { '5hp': 'No-Refund Hook', '2hk': 'Fine Print Sweep', '5hk': 'Brindle Boot' } },
    specials: (H) => [
      { command: '63214P', move: mv('kujo.rigged', 'Rigged Bracket', 'grab', 5, 2, 34, 0, { grab: { range: 30, damage: 170, hold: 22 }, meterGain: 60 }) },
      { command: '236K', move: mv('kujo.barrage', 'Brindle Barrage', 'dashAttack', 10, 10, 20, 42, { chip: 8, hits: 3, motion: dash(3, 18, 8), strength: 'medium', hitbox: box(5, 0.2 * H, 80, 0.55 * H) }) },
      { command: '623P', move: mv('kujo.collar', 'Spiked Collar Rise', 'risingAttack', 4, 10, 26, 125, { chip: 18, invuln: [1, 6], motion: rise(3, 6, 11), launch: { vx: 2, vy: 9 }, hitbox: box(0, 0.3 * H, 72, H) }) },
      { command: '236P', move: mv('kujo.bark', 'Hostile Howl', 'projectile', 13, 2, 26, 70, { chip: 14, projectile: proj(7, 'evilBark', H, { w: 50, h: 50 }) }) },
    ],
    super: (H) => ({ command: '236236P', move: mv('kujo.takeover', 'Hostile Takeover', 'super', 5, 20, 28, 76, { chip: 12, hits: 5, invuln: [1, 8], motion: dash(5, 24, 9), strength: 'super', hitbox: box(0, 0.15 * H, 95, 0.75 * H) }) }),
  }),
];

/** Fighter defs keyed by id (ARCHITECTURE.md §2 ids). */
export const ROSTER = Object.freeze(Object.fromEntries(DEFS.map((d) => [d.id, d])));
/** Ids in select-screen order: the ten regulars, then the two bosses. */
export const ROSTER_IDS = Object.freeze(DEFS.map((d) => d.id));
export const REGULAR_IDS = Object.freeze(DEFS.filter((d) => !d.unlock).map((d) => d.id));
export const BOSS_IDS = Object.freeze(DEFS.filter((d) => d.unlock === 'boss').map((d) => d.id));
export function getFighter(id) {
  const d = ROSTER[id];
  if (!d) throw new Error(`unknown fighter "${id}" (have: ${ROSTER_IDS.join(', ')})`);
  return d;
}
